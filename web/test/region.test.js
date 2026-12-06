import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCatalog } from '../cn-catalog.js';
import { stationSelection } from '../src/region.js';
import { pickOpening, pickSearchChannel, pickAnywhere, pickAlongGroove, pickRandom } from '../src/choose.js';
import worker from '../../worker/index.js';

function profile(override, edgeRegion, ranks, count) {
  return stationSelection({ override, edgeRegion, ranks, count, openers: [0], picks: new Set([0]) });
}

test('a mainland exit is automatic, overrides win, invalid or old data falls back', () => {
  const select = (override, edge) => profile(override, edge, '106453', 6);
  assert.deepEqual(select(null, 'cn').openers, []);
  assert.deepEqual(select('cn', 'global').candidates, [0, 2, 3, 4, 5]);
  const global = select(null, 'global');
  assert.deepEqual(global, { openers: [0], picks: new Set([0]), candidates: [0, 1, 2, 3, 4, 5], ranks: null });
  assert.deepEqual(select('global', 'cn'), global);
  assert.deepEqual(select('unknown', 'cn'), select(null, 'cn'));
  for (const ranks of [undefined, '', '00', '7x', ' 6', '6\n']) {
    assert.deepEqual(profile('cn', null, ranks, 2), profile('global', null, ranks, 2));
  }
});

test('a clean minute qualifies a station only for the editorial lists it belongs to', () => {
  // 0 is an unverified opener, 1 a verified opener, 2 a pick only, 3 neither.
  const selection = stationSelection({ edgeRegion: 'cn', count: 4, ranks: '2366',
    openers: [0, 1], picks: new Set([0, 1, 2]) });
  assert.deepEqual(selection.openers, [1]);
  assert.deepEqual([...selection.picks], [1, 2]);
  assert.deepEqual(selection.candidates, [0, 1, 2, 3]);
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
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    assert.deepEqual(await response.json(), { rows: [] });
  }
});

test('CN opening, retries, Anywhere and groove draw from verified streams', () => {
  const region = profile('cn', null, '6654310', 7);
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
  assert.equal(pickAnywhere(ctx, 1, new Set(['4'])), 5);
  assert.equal(pickAlongGroove(ctx, 0), 5);
  ctx.eligible = () => false;
  assert.equal(pickRandom(ctx), -1);
});

// Give both modes the same stations. Every automatic action must then make
// the same choice, including under restrictive settings and after failures.
for (const edgeRegion of ['cn', 'global']) {
  test(`${edgeRegion}: opening, discovery and groove respect night, failures and recent history`, () => {
    const selection = stationSelection({ edgeRegion, count: 3, ranks: '611', openers: [0], picks: new Set([0]) });
    const ctx = { ...selection, stations: ['day', 'failed', 'night'].map((id, i) => ({ id, r: .5, a: i })),
      history: [], heard: new Set(), dead: new Set([1]), eligible: s => s.id !== 'day', random: () => 0 };
    assert.equal(pickOpening(ctx), 2);
    assert.equal(pickAnywhere(ctx, 1), 2);
    assert.equal(pickAlongGroove(ctx, 0), 2);
    ctx.history.push(2);
    assert.equal(pickRandom(ctx), 2);
    assert.equal(pickAnywhere(ctx, 1), -1);
    ctx.dead.add(2);
    assert.equal(pickOpening(ctx), -1);
    assert.equal(pickAlongGroove(ctx, 0), -1);
  });
}

test('build joins exact stream evidence to current catalog order', () => {
  const {rows, fields, cnPlayback, picks} = JSON.parse(buildCatalog());
  const editorial = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
  const byId = new Map(rows.map((row, i) => [row[fields.indexOf('id')], i]));
  const indices = ids => ids.map(id => byId.get(id));
  const selection = stationSelection({ edgeRegion: 'cn', count: rows.length, ranks: cnPlayback,
    openers: indices(editorial.openers), picks: new Set(indices(picks)) });
  const verified = ids => indices(ids).filter(i => Number(cnPlayback[i]) >= 3);
  const openers = verified(editorial.openers);
  assert.deepEqual(selection.openers, openers);
  assert.deepEqual([...selection.picks], verified(picks));
  assert.ok(openers.length > 0 && openers.every(i => selection.picks.has(i)));
  const ctx = { ...selection, stations: rows, history: [], dead: new Set(), eligible: () => true };
  for (const [i, expected] of openers.entries()) {
    for (const fraction of [0, 0.5, 0.999]) {
      assert.equal(pickOpening({ ...ctx, random: () => (i + fraction) / openers.length }), expected);
    }
  }
  assert.ok(selection.candidates.length > rows.length/2);
  assert.ok(rows.every((r, i) => !['stream.zeno.fm','listen.radioking.com'].includes(new URL(r[fields.indexOf('url')]).hostname) || cnPlayback[i]==='0'));
});

test('a grouped result prefers proven channels and a direct choice always works', () => {
  const selection = profile('cn', null, '0133', 4);
  assert.equal(pickSearchChannel([0, 1, 2, 3], selection.ranks, () => 0.9), 3);
  assert.equal(pickSearchChannel([0], selection.ranks, () => 0), 0);
  assert.equal(pickSearchChannel([0, 1], null, () => 0), 0);
});
