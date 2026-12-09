import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { playbackEvidence, playbackRanks } from '../cn-evidence.js';
import { buildCatalog, lightsCatalog, openingCatalog } from '../cn-catalog.js';
import { listeningCatalog, listeningLights, sameLights, carryOver } from '../src/region.js';
import { pickOpening, pickSearchChannel, pickAnywhere, pickAlongGroove, pickRandom } from '../src/choose.js';
import worker from '../../worker/index.js';
import { fip, editorialSources, regionalSources } from '../../worker/relay-sources.js';
import { relayRadio } from '../../worker/relay.js';
import { createHash } from 'node:crypto';

function fixture(ranks, edgeRegion, override) {
  const rows = ['a', 'b', 'c', 'd'].map(id => [id]);
  return listeningCatalog({ fields: ['id'], rows, picks: ['b', 'a', 'c'], cnPlayback: ranks },
    ['b', 'a'], { edgeRegion, override });
}

test('a mainland exit is automatic, explicit modes win, invalid overrides use the edge', () => {
  const ids = (...args) => fixture('1306', ...args).stations.map(s => s.id);
  assert.deepEqual(ids('cn'), ['a', 'b', 'd']);
  assert.deepEqual(ids('global', 'cn'), ids('cn'));
  assert.deepEqual(ids('cn', 'global'), ['a', 'b', 'c', 'd']);
  assert.deepEqual(ids('cn', 'unknown'), ids('cn'));
});

test('absent, malformed or all-zero evidence leaves the mainland directory empty', () => {
  for (const ranks of [undefined, '', '0000', '660', '6607', '0 03', '600\n']) {
    const { stations, selection } = fixture(ranks, 'cn');
    assert.deepEqual(stations, []);
    assert.deepEqual(selection, { candidates: [], picks: new Set(), openers: [], ranks: [] });
    assert.equal(fixture(ranks, 'global').stations.length, 4);
  }
});

test('local indices preserve ID, evidence and editorial membership after removing a row', () => {
  const { stations, selection, byId } = fixture('0366', 'cn');
  assert.deepEqual(stations.map(s => s.id), ['b', 'c', 'd']);
  assert.equal(byId.has('a'), false);
  assert.deepEqual(selection, { ranks: [3, 6, 6], candidates: [0, 1, 2], openers: [0], picks: new Set([0, 1]) });
  assert.equal(pickSearchChannel([0, 1], selection.ranks, () => 0), 1);
});

test('postcard descriptions use only public notes for editorial picks', () => {
  const catalog = JSON.parse(buildCatalog());
  const editorial = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
  const expected = {};
  for (const pick of editorial.picks) {
    const note = (pick.note ?? pick.why)?.trim();
    if (catalog.picks.includes(pick.id) && note) expected[pick.id] = note;
  }
  assert.deepEqual(catalog.notes, expected);
});

test('the edge returns a private country hint on the same catalog response', async () => {
  for (const [country, flag, expected] of [['CN','on','cn'],['US','on','global'],['HK','on','global'],
    [undefined,'on','global'], ['CN','off','global']]) {
    const req = new Request('https://strayhum.com/stations.json');
    req.cf = { country };
    const response = await worker.fetch(req, { CN_AUTOMATIC: flag, ASSETS: {
      fetch: async request => { assert.equal(request, req); return Response.json({ rows: [] }); },
    } });
    assert.equal(response.headers.get('X-Strayhum-Region'), expected);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-cache');
    assert.equal(response.headers.get('Vary'), 'Accept-Encoding');
    assert.deepEqual(await response.json(), { rows: [] });
  }
});

test('brotli clients get the precompressed catalog, revalidated by its ETag', async () => {
  const seen = [];
  const env = { CN_AUTOMATIC: 'on', ASSETS: { fetch: async request => {
    seen.push(request);
    const fresh = request.headers.get('If-None-Match') === '"b1"';
    return new Response(fresh ? null : 'BR', { status: fresh ? 304 : 200,
      headers: { ETag: '"b1"', 'Content-Type': 'application/octet-stream' } });
  } } };
  const ask = etag => {
    const req = new Request('https://strayhum.com/stations.json', { headers: etag ? { 'If-None-Match': etag } : {} });
    req.cf = { country: 'CN', clientAcceptEncoding: 'gzip, deflate, br, zstd' };
    return worker.fetch(req, env);
  };
  const full = await ask();
  assert.equal(seen[0].url, 'https://strayhum.com/stations.json.br');
  assert.equal(full.status, 200);
  assert.equal(full.headers.get('Content-Encoding'), 'br');
  assert.equal(full.headers.get('Content-Type'), 'application/json');
  assert.equal(full.headers.get('ETag'), '"b1"');
  assert.equal(full.headers.get('X-Strayhum-Region'), 'cn');
  assert.equal(await full.text(), 'BR');
  const again = await ask('"b1"');
  assert.equal(again.status, 304);
  assert.equal(again.headers.get('X-Strayhum-Region'), 'cn');
  assert.equal(again.headers.get('Cache-Control'), 'private, no-cache');
  assert.equal(again.headers.get('Content-Encoding'), null);
});

test('CN opening, retries, Anywhere and groove draw from verified streams', () => {
  const ids = Array.from({ length: 7 }, (_, i) => String(i));
  const { selection: region } = listeningCatalog({ fields: ['id'], rows: ids.map(id => [id]), picks: ids, cnPlayback: '6654310' }, ids, { edgeRegion: 'cn' });
  const ctx = { ...region, history: [], heard: new Set(), dead: new Set(), random: () => 0,
    stations: Array.from({length:7}, (_, i) => ({id:String(i),r:.5,a:i/7})), eligible: () => true };
  for (const expected of [0,1,2,3,4,5]) {
    assert.equal(pickOpening(ctx), expected);
    ctx.dead.add(expected);
  }
  assert.equal(pickOpening(ctx), -1);
  ctx.dead.clear();
  ctx.eligible = s => Number(s.id) > 3;
  assert.equal(pickOpening(ctx), 4);
  assert.equal(pickAnywhere(ctx, new Set(['4'])), 5);
  assert.equal(pickAlongGroove(ctx, 0), 5);
  ctx.eligible = () => false;
  assert.equal(pickRandom(ctx), -1);
});

// Give both modes the same stations. Every automatic action must then make
// the same choice, including under restrictive settings and after failures.
for (const edgeRegion of ['cn', 'global']) {
  test(`${edgeRegion}: opening, discovery and groove respect night, failures and recent history`, () => {
    const { selection } = listeningCatalog({ fields: ['id'], rows: [['a'], ['b'], ['c']], picks: ['a'], cnPlayback: '611' }, ['a'], { edgeRegion });
    const ctx = { ...selection, stations: ['day', 'failed', 'night'].map((id, i) => ({ id, r: .5, a: i })),
      history: [], heard: new Set(), dead: new Set([1]), eligible: s => s.id !== 'day', random: () => 0 };
    assert.equal(pickOpening(ctx), 2);
    assert.equal(pickAnywhere(ctx), 2);
    assert.equal(pickAlongGroove(ctx, 0), 2);
    ctx.history.push(2);
    assert.equal(pickRandom(ctx), 2);
    assert.equal(pickAnywhere(ctx, new Set(['night'])), -1);
    ctx.dead.add(2);
    assert.equal(pickOpening(ctx), -1);
    assert.equal(pickAlongGroove(ctx, 0), -1);
  });
}

test('failed or interrupted minute trials preserve independent short proofs for every URL', () => {
  const url = 'https://radio.example/live';
  const failed = { url, at: '2026-12-05T23:00:00Z', start: 2, media: 4, gap: 0, loud: 0, finished: false };
  const trialRank = (short, trials) => playbackRanks(short, trials).get(url);
  assert.equal(trialRank('1\t' + url, [failed]), 1);
  assert.equal(trialRank('2\t' + url + '\n1\t' + url, [failed]), 2);
  assert.equal(trialRank('', [failed]), 0);
  assert.equal(trialRank('', [{ ...failed, loud: 2 }]), 1);
  assert.equal(trialRank('', [{ ...failed, media: 59.9, loud: 2 }]), 2);
  assert.equal(trialRank('', [{ ...failed, media: 60, loud: 2, gap: 1, finished: true }]), 2);
  assert.equal(trialRank('', [{ ...failed, media: 65, loud: 0, finished: true }]), 0);
});

test('one uninterrupted minute admits a global pick; only distinct verified trials count twice', () => {
  const url = 'https://radio.example/live';
  const clean = { url, at: '2026-12-05T23:00:00Z', start: 8.1, media: 60, gap: 0.99, loud: 4, finished: true };
  const later = { ...clean, at: '2026-12-06T23:00:00Z', start: 7 };
  const interrupted = { ...later, at: '2026-12-07T23:00:00Z', finished: false };
  assert.equal(playbackRanks('', [clean, interrupted]).get(url), 3);
  assert.equal(playbackRanks('', [later, interrupted, clean]).get(url), 5);
  assert.equal(playbackRanks('', [{ ...clean, loud: null }]).get(url), 3); // native media clock
  assert.throws(() => playbackRanks('', [clean, clean]), /duplicate/);
  assert.throws(() => playbackRanks('', [{ ...clean, media: 59 }]), /Invalid/);
});

test('every mainland directory row, pick and opener equals its global list intersected with URL evidence', () => {
  const catalog = JSON.parse(buildCatalog());
  const { openers } = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
  const directory = new Set(readFileSync(new URL('../../scripts/cn-playback.tsv', import.meta.url), 'utf8')
    .split('\n').filter(line => line && !line.startsWith('#')).map(line => line.split('\t')[1]));
  const clean = new Set();
  const exclusions = JSON.parse(readFileSync(new URL('../../scripts/cn-exclusions.json', import.meta.url)));
  const trials = readFileSync(new URL('../../scripts/cn-minute-trials.jsonl', import.meta.url), 'utf8')
    .trim().split('\n').map(line => JSON.parse(line));
  for (const trial of trials) {
    const audible = trial.loud >= 2;
    if (audible || (trial.loud === null && trial.media >= 8)) directory.add(trial.url);
    if (trial.finished && trial.media >= 60 && trial.gap < 1 && (audible || trial.loud === null)) clean.add(trial.url);
  }
  const global = listeningCatalog(catalog, openers, { edgeRegion: 'global' });
  const cn = listeningCatalog(catalog, openers, { edgeRegion: 'cn' });
  const stationIds = (view, indices) => Array.from(indices, i => view.stations[i].id);
  assert.deepEqual(stationIds(global, global.selection.candidates), catalog.rows.map(row => row[catalog.fields.indexOf('id')]));
  assert.deepEqual(stationIds(global, global.selection.picks), catalog.picks);
  assert.deepEqual(stationIds(global, global.selection.openers), openers);
  for (const [list, urls] of [['candidates', directory], ['picks', clean], ['openers', clean]]) {
    const expected = Array.from(global.selection[list], i => global.stations[i])
      .map(s => catalog.cnSources?.[s.id] ? { ...s, url: catalog.cnSources[s.id] } : s)
      .filter(s => urls.has(s.url) && exclusions[s.id] !== s.url)
      .filter(s => {
        if (list === 'candidates' || s.cc !== 'CN') return true;
        const recent = trials.filter(t => t.url === s.url).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 3);
        return recent.filter(t => !t.finished || t.media < 60 || t.wall < 60 || t.gap >= 1 ||
          (t.loud !== null && t.loud < 2) || (list === 'openers' && (t.start === null || t.start > 8))).length < 2;
      });
    assert.deepEqual(stationIds(cn, cn.selection[list]), expected.map(s => s.id), list);
    if (list === 'candidates') {
      assert.deepEqual(cn.stations, expected.map(s => {
        const backup = catalog.backups?.cn?.[s.id];
        return backup ? { ...s, backupUrl: backup.url } : s;
      }));
    }
  }
  assert.ok(cn.selection.openers.every(i => cn.selection.picks.has(i)));
  const ctx = { ...cn.selection, stations: cn.stations, history: [], dead: new Set(), eligible: () => true };
  for (const [i, expected] of ctx.openers.entries()) {
    // An exact i / n may round below the boundary for a 39-station pool.
    for (const fraction of [0.001, 0.5, 0.999]) {
      assert.equal(pickOpening({ ...ctx, random: () => (i + fraction) / ctx.openers.length }), expected);
    }
  }
});

test('catalog edits rejoin evidence by exact URL and inherit the latest global lists', () => {
  const verified = 'https://www.ethioldies.com/listen/ethioldies/radio.mp3';
  const view = (rows, picks, openers) => listeningCatalog(
    JSON.parse(buildCatalog({ fields: ['id', 'url'], rows, picks })), openers, { edgeRegion: 'cn' });
  const old = ['existing', verified];
  assert.deepEqual(view([old], ['existing'], ['existing']).selection.openers, [0]);
  const changed = view([['existing', verified + '?changed'], ['new', verified + '?new']], ['existing','new'], ['new']);
  assert.deepEqual(changed.stations, []);
  const demoted = view([['new', verified + '?new'], old], [], []);
  assert.deepEqual(demoted.stations.map(s => s.id), ['existing']);
  assert.deepEqual(demoted.selection.openers, []);
  assert.equal(demoted.selection.picks.size, 0);
  assert.deepEqual(view([], ['existing'], ['existing']).stations, []);
});

test('stations removed after playback review stay out of both listener directories', () => {
  const facts = JSON.parse(readFileSync(new URL('../../scripts/station_facts.json', import.meta.url)));
  const removed = Object.keys(facts).filter(id => facts[id].excluded);
  const catalog = JSON.parse(buildCatalog());
  const { openers } = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
  for (const edgeRegion of ['global', 'cn']) {
    const { byId } = listeningCatalog(catalog, openers, { edgeRegion });
    for (const id of removed) assert.ok(!byId.has(id), id);
  }
});

test('a mainland removal applies to the reviewed station and address, including the bundled opening', () => {
  const id = 'reviewed', url = 'https://www.ethioldies.com/listen/ethioldies/radio.mp3';
  function views(exclusions) {
    const full = JSON.parse(buildCatalog({ fields: ['id', 'url'], rows: [[id, url]], picks: [id] }, [], exclusions));
    return [full, openingCatalog(full, [id])];
  }
  for (const catalog of views({ [id]: url })) {
    assert.ok(listeningCatalog(catalog, [id], { edgeRegion: 'global' }).byId.has(id));
    assert.ok(!listeningCatalog(catalog, [id], { edgeRegion: 'cn' }).byId.has(id));
  }
  for (const catalog of views({ [id]: url + '?old', other: url })) {
    assert.deepEqual(listeningCatalog(catalog, [id], { edgeRegion: 'cn' }).selection.openers, [0]);
  }
});

test('the openers bundled with the page give the same opening draw as the whole catalog, in both regions', () => {
  const catalog = JSON.parse(buildCatalog());
  const { picks, openers } = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
  assert.deepEqual(catalog.picks, picks.map(pick => pick.id));
  const opening = openingCatalog(catalog, openers);
  assert.equal(opening.rows.length, openers.length);
  for (const edgeRegion of ['global', 'cn']) {
    const early = listeningCatalog(opening, openers, { edgeRegion });
    const full = listeningCatalog(catalog, openers, { edgeRegion });
    const ids = view => view.selection.openers.map(i => view.stations[i]);
    assert.deepEqual(ids(early), ids(full), edgeRegion);
  }
});

test('indices held before the directory arrives are carried over by station ID', () => {
  const from = [{ id: 'a' }, { id: 'b' }, { id: 'gone' }];
  const to = listeningCatalog({ fields: ['id'], rows: [['x'], ['b'], ['y'], ['a']] }, []);
  const held = { current: 1, target: 2, history: [0, 2, 1], heard: new Set([0, 1]), dead: new Set([2, 0]) };
  assert.deepEqual(carryOver(held, from, to), {
    current: 1, target: -1, history: [3, 1], heard: new Set([3, 1]), dead: new Set([3]),
  });
});


test('FIP keeps its ID and global source, and only the measured mainland URL earns its place', () => {
  const { id, direct, url } = fip;
  const seed = { fields: ['id', 'url'], rows: [[id, direct]], picks: [id] };
  const full = JSON.parse(buildCatalog(seed));
  for (const catalog of [full, openingCatalog(full, [id])]) {
    for (const [edgeRegion, override, expected] of [
      ['cn', undefined, url], ['global', undefined, direct],
      ['cn', 'global', direct], ['global', 'cn', direct], [undefined, 'cn', direct],
    ]) {
      const view = listeningCatalog(catalog, [id], { edgeRegion, override });
      assert.equal(view.stations[view.byId.get(id)].url, expected);
      assert.deepEqual(view.selection.openers, [0]);
      assert.deepEqual([...view.selection.picks], [0]);
    }
  }
  for (const changed of [{ ...fip, direct: 'changed' }, { ...fip, url: 'https://example.org/unverified' }]) {
    assert.equal(JSON.parse(buildCatalog(seed, [changed])).cnSources, undefined);
  }
});

test('the mainland relay accepts only its fixed AAC origin and handles failure without forwarding credentials', async () => {
  const req = (country, method = 'GET', suffix = '') => Object.assign(new Request(fip.url + suffix, {
    method, headers: { Cookie: 'test', Authorization: 'test', 'CF-IPCountry': 'CN' },
  }), { cf: { country } });
  const unreachable = () => assert.fail('unexpected upstream request');
  assert.equal(new URL(fip.url).pathname, '/live/radio/fip.aac');
  const retired = new Request(new URL('/live/fip.aac', fip.url));
  assert.equal((await relayRadio(retired, unreachable)).status, 404);
  for (const country of ['US', 'HK', undefined]) {
    assert.equal((await relayRadio(req(country), unreachable)).status, 403);
  }
  assert.equal((await relayRadio(req('CN', 'POST'), unreachable)).status, 405);
  assert.equal((await relayRadio(req('CN', 'GET', '?url=other'), unreachable)).status, 400);
  const good = await relayRadio(req('CN'), async (url, init) => {
    assert.equal(url, fip.upstream);
    assert.equal(init.headers, undefined);
    assert.equal(init.redirect, 'manual');
    return new Response('audio', { headers: { 'Content-Type': 'audio/aac' } });
  });
  assert.equal(await good.text(), 'audio');
  assert.equal(good.headers.get('Cache-Control'), 'private, no-store');
  for (const fail of [() => Response.redirect('https://example.org/'), () => new Response('html'),
    () => { throw Error('timeout'); }]) assert.equal((await relayRadio(req('CN'), fail)).status, 502);
});

test('a repeatedly clean direct source takes precedence and a short relay trial cannot promote a station', () => {
  const clean = 'https://www.ethioldies.com/listen/ethioldies/radio.mp3';
  const catalog = direct => ({ fields: ['id', 'url'], rows: [['station', direct]], picks: ['station'] });
  const build = (direct, url) => JSON.parse(buildCatalog(catalog(direct), [{ id: 'station', direct, url }]));
  assert.equal(build(clean, fip.url).cnSources, undefined);
  const short = readFileSync(new URL('../../scripts/cn-playback.tsv', import.meta.url), 'utf8')
    .split('\n').find(line => line.startsWith('1\t')).split('\t')[1];
  assert.equal(build(fip.direct, short).cnSources, undefined);
});

test('each regional alternate matches its global row and has two clean mainland trials', () => {
  const catalog = JSON.parse(buildCatalog());
  const cn = listeningCatalog(catalog, [], { edgeRegion: 'cn' });
  const global = listeningCatalog(catalog, [], { edgeRegion: 'global' });
  const preview = listeningCatalog(catalog, [], { edgeRegion: 'global', override: 'cn' });
  for (const source of regionalSources) {
    // A new global address or two clean direct trials can retire an alternate.
    if (!catalog.cnSources?.[source.id]) continue;
    assert.equal(global.stations[global.byId.get(source.id)].url, source.direct);
    const i = cn.byId.get(source.id);
    const issuedRank = cn.selection.ranks[i];
    if (issuedRank === 2) {
      assert.equal(cn.stations[i].cc, 'CN');
      assert.ok(!cn.selection.picks.has(i));
    } else assert.ok(issuedRank >= 4);
    assert.equal(cn.stations[i].url, source.url);
    assert.equal(preview.stations[preview.byId.get(source.id)].url, source.direct);
  }
});

test('each editorial relay is bound to its tested upstream and accepts only its own requests', async () => {
  const paths = new Set();
  const noFetch = () => { throw new Error('unexpected origin request'); };
  for (const source of editorialSources) {
    const upstream = source.upstream ?? source.direct;
    const fingerprint = createHash('sha256').update(upstream).digest('hex').slice(0, 10);
    const url = new URL(source.url);
    assert.equal(url.origin, 'https://strayhum.com');
    assert.equal(new URL('.', url).pathname, '/live/radio/' + source.id + '-' + fingerprint + '/');
    assert.ok(!paths.has(source.id));
    paths.add(source.id);
    const req = (address, country, method = 'GET') => Object.assign(new Request(address, {
      method, headers: { Cookie: 'test', 'CF-IPCountry': 'CN', Authorization: 'test' },
    }), { cf: { country } });
    assert.equal((await relayRadio(req(url, 'HK'), noFetch)).status, 403);
    assert.equal((await relayRadio(req(url, 'CN', 'POST'), noFetch)).status, 405);
    assert.equal((await relayRadio(req(url + '?url=other', 'CN'), noFetch)).status, 400);
    assert.equal((await relayRadio(req(new URL('unknown', url), 'CN'), noFetch)).status, 404);
    const good = await relayRadio(req(url, 'CN'), async (target, init) => {
      assert.equal(target, upstream);
      assert.equal(init.headers, undefined);
      assert.equal(init.method, 'GET');
      assert.equal(init.cf.cacheTtl, 0);
      return new Response('verified', { headers: { 'Content-Type': url.pathname.endsWith('.m3u8') ? 'application/vnd.apple.mpegurl' : 'audio/mpeg', 'Set-Cookie': 'test' } });
    });
    assert.equal(await good.text(), 'verified');
    assert.equal(good.headers.get('Set-Cookie'), null);
    assert.equal(good.headers.get('Cross-Origin-Resource-Policy'), 'same-origin');
    assert.equal((await relayRadio(req(url, 'CN'), () => new Response('login'))).status, 502);
  }
});


test('a first alternate needs both an observed failure and two clean trials on the exact replacement', () => {
  const direct = 'https://radio.example/main', url = 'https://radio.example/other';
  const clean = { url, start: 4, media: 60, wall: 60, finished: true, gap: 0, loud: 3 };
  const one = { ...clean, at: '2026-12-01T00:00:00Z' };
  const two = { ...clean, at: '2026-12-02T00:00:00Z' };
  const failed = { ...one, url: direct, gap: 1 };
  const allowed = trials => playbackEvidence('', trials).canUseAlternate({ direct, url });
  assert.equal(allowed([one, two]), false);
  assert.equal(allowed([failed, one]), false);
  assert.equal(allowed([failed, one, { ...two, url: url + '?v=2' }]), false);
  assert.equal(allowed([failed, one, two]), true);
});

test('paired rechecks do not transfer between stations sharing the same alternate', () => {
  const a = 'https://radio.example/a', b = 'https://radio.example/b', url = 'https://radio.example/backup';
  const trial = (url, second, gap = 0) => ({ url, at: new Date(second * 1000).toISOString(),
    start: 2, media: 60, wall: 60, finished: true, gap, loud: 5 });
  const proven = [trial(a, 1), trial(a, 2), trial(b, 1), trial(b, 2)];
  const bad1 = trial(a, 3, 2), bad2 = trial(a, 4, 1);
  const good1 = trial(url, 5), good2 = trial(url, 6);
  const useAlternate = (trials, direct = a) =>
    playbackEvidence('', [...proven, ...trials]).canUseAlternate({ direct, url });
  const paired = [good2, bad1, good1, bad2, trial(b, 3, 2)];
  assert.equal(useAlternate(paired), true);
  assert.equal(useAlternate(paired, b), false);
  assert.equal(useAlternate([good1, good2, bad1]), false);
  assert.equal(useAlternate([bad1, bad2, good2]), false);
  assert.equal(useAlternate([bad1, bad2, good1, trial(url, 0)]), false);
  assert.equal(useAlternate([bad1, bad2, good1, good2, trial(a, 7)]), false);
});

test('a verified relay cannot admit an untested global URL to the mainland directory', () => {
  const direct = 'https://radio.example/never-probed';
  const data = { fields: ['id', 'url'], rows: [[fip.id, direct]], picks: [fip.id] };
  const catalog = JSON.parse(buildCatalog(data, [{ ...fip, direct }]));
  assert.equal(catalog.cnSources, undefined);
  assert.equal(catalog.cnPlayback, '0');
  assert.deepEqual(listeningCatalog(catalog, [fip.id], { edgeRegion: 'cn' }).stations, []);
  assert.equal(listeningCatalog(catalog, [fip.id], { edgeRegion: 'global' }).stations[0].url, direct);
});

test('local evidence filters each global tier without promoting an ordinary station or a pick', () => {
  const data = {
    fields: ['id'], rows: [['opening'], ['pick'], ['ordinary'], ['short'], ['unheard']],
    picks: ['opening', 'pick', 'short', 'unheard'], cnPlayback: '33620',
  };
  const openers = ['opening', 'short', 'unheard'];
  for (const [edgeRegion, expected] of [
    ['global', [openers, data.picks, data.rows.flat()]],
    ['cn', [['opening'], ['opening', 'pick'], ['opening', 'pick', 'ordinary', 'short']]],
  ]) {
    const { stations, selection } = listeningCatalog(data, openers, { edgeRegion });
    const actual = [selection.openers, selection.picks, selection.candidates]
      .map(indices => Array.from(indices, i => stations[i].id));
    assert.deepEqual(actual, expected, edgeRegion);
  }
});

test('Big B Radio keeps its reviewed city, map point and clock in both directories', () => {
  const catalog = JSON.parse(buildCatalog());
  const id = '5a7b01dc-23b1-4d9d-9a04-9476682e3b4f';
  for (const edgeRegion of ['global', 'cn']) {
    const { stations, byId } = listeningCatalog(catalog, [], { edgeRegion });
    const station = stations[byId.get(id)];
    assert.deepEqual(
      [station.city, station.cc, station.lat, station.lon, station.tz, station.prec],
      ['Boston', 'US', 42.358, -71.06, 'America/New_York', 'c'],
    );
  }
});

test('the lights list the same places, in the same order, as the directory in each region', () => {
  const catalog = JSON.parse(buildCatalog());
  const lights = JSON.parse(JSON.stringify(lightsCatalog(catalog)));
  for (const where of [{ edgeRegion: 'global' }, { edgeRegion: 'cn' }, { override: 'cn', edgeRegion: 'global' }]) {
    const { stations } = listeningCatalog(catalog, [], where);
    const drawn = listeningLights(lights, where);
    assert.ok(stations.length > 1000);
    assert.equal(sameLights(drawn, stations), true);
    assert.ok(drawn.every((l, i) => Object.is(l.lat, stations[i].lat) && Object.is(l.lon, stations[i].lon)));
  }
  const global = listeningCatalog(catalog, [], { edgeRegion: 'global' }).stations;
  assert.equal(sameLights(listeningLights(lights, { edgeRegion: 'cn' }), global), false);
  assert.equal(sameLights(listeningLights({ ...lights, cnPlayback: 'x' }, { edgeRegion: 'cn' }), []), true);
});

test('Radio Paradise starts on MP3 and recovers on AAC only for mainland listeners', () => {
  const id = 'e33244cc-4fa9-11e8-a4d1-52543be04c81';
  const primary = 'https://stream-uk1.radioparadise.com/mp3-192';
  const alternate = 'https://stream.radioparadise.com/aac-64';
  for (const catalog of [JSON.parse(buildCatalog()), openingCatalog()]) {
    for (const [edgeRegion, override, backup] of [
      ['cn', undefined, alternate], ['global', undefined, undefined],
      ['cn', 'global', undefined], ['global', 'cn', undefined],
    ]) {
      const { byId, stations } = listeningCatalog(catalog, [id], { edgeRegion, override });
      const station = stations[byId.get(id)];
      assert.equal(station.url, primary);
      assert.equal(station.backupUrl, backup);
    }
  }
});

test('runtime backup lines require the correct exit, editorial membership and exact primary URL', () => {
  const primary = 'https://radio.test/main';
  const url = 'https://radio.test/low';
  const ids = ['valid', 'ordinary', 'changed', 'http', 'same'];
  const lines = Object.fromEntries(ids.map(id => [id, { primary, url }]));
  lines.http = { primary, url: 'http://radio.test/low' };
  lines.same = { primary, url: primary };
  const catalog = {
    fields: ['id', 'url'], rows: ids.map(id => [id, primary]), picks: ids.filter(id => id !== 'ordinary'),
    cnPlayback: '33333', cnSources: { changed: 'https://radio.test/new' }, backups: { cn: lines },
  };
  for (const data of [catalog, openingCatalog(catalog, ids)]) {
    const found = (edgeRegion, override) => listeningCatalog(data, ids, { edgeRegion, override })
      .stations.filter(s => s.backupUrl).map(s => s.id);
    assert.deepEqual(found('cn'), ['valid']);
    assert.deepEqual(found('global', 'cn'), []);
    assert.deepEqual(found('global'), []);
  }
});


test('recent mainland checks follow the selected URL and recover after two good minutes', () => {
  const recentHealth = (trials, url) => playbackEvidence('', trials).recentHealth(url);
  const url = 'https://radio.example/a';
  const check = (hour, start) => ({
    url, at: new Date(hour * 3600000).toISOString(), start,
    finished: start !== null, media: start ? 61 : 0, wall: start ? 61 : 0, gap: 0, loud: start ? 5 : 0,
  });
  const history = [check(1, 1), check(2, 1), check(3, null)];
  assert.equal(recentHealth(history, url), 'unchanged');
  assert.equal(recentHealth([check(4, 9), ...history], url), 'slow');
  history.unshift(check(4, null), check(5, 2));
  assert.equal(recentHealth(history, url), 'unreliable');
  assert.equal(recentHealth(history, url + '?changed'), 'unchanged');
  assert.equal(recentHealth([...history, check(6, 8)], url), 'unchanged');
  assert.equal(recentHealth([check(1, 9), check(2, 12)], url), 'slow');
});

test('a slow pick skips the mainland opening only, including the embedded catalog', () => {
  const full = { fields: ['id'], rows: [['a'], ['b']], picks: ['a','b'], cnPlayback: '56', cnDeferred: ['a'] };
  for (const data of [full, openingCatalog(full, full.picks)]) {
    const cn = listeningCatalog(data, full.picks, { edgeRegion: 'cn' });
    assert.deepEqual([...cn.selection.picks], [0, 1]);
    assert.deepEqual(cn.selection.openers, [1]);
    assert.deepEqual(listeningCatalog(data, full.picks, { edgeRegion: 'global' }).selection.openers, [0, 1]);
  }
});
