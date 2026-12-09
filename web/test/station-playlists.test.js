import test from 'node:test';
import assert from 'node:assert/strict';
import { tingStations, yuntingStations } from '../src/radio-sources.js';
import { kbsCoolApi, sbsPowerApi, stationPlaylist } from '../src/station-playlists.js';

test('resolve a fresh SBS Power FM audio address on each connection', async () => {
  let serial = 0;
  const playlist = 'https://radiolive.sbs.co.kr/powerpc/powerfm.stream/playlist.m3u8';
  const fetchPlaylist = async (url, options) => {
    assert.equal(url, sbsPowerApi);
    assert.equal(options.cache, 'no-store');
    return new Response(playlist + '?token=' + ++serial);
  };
  assert.equal(await stationPlaylist(sbsPowerApi, fetchPlaylist), playlist + '?token=1');
  assert.equal(await stationPlaylist(sbsPowerApi, fetchPlaylist), playlist + '?token=2');
  await assert.rejects(stationPlaylist(sbsPowerApi, async () => new Response('https://other.example/playlist.m3u8')));
  await assert.rejects(stationPlaylist(sbsPowerApi, async () => new Response(null, { status: 503 })));
});

test('select Cool FM radio audio when the KBS response also offers studio video', async () => {
  const url = 'https://2fm-ad.gscdn.kbs.co.kr/2fm_ad_192_1.m3u8?Policy=example';
  const radio = { media_type: 'radio', channel_code: '25', service_url: url };
  const video = { media_type: 'bora', channel_code: '25', service_url: 'https://example.com/video' };
  const response = items => async () => Response.json({ channel_item: items });
  for (const endpoint of [kbsCoolApi, 'https://pwwwapi.kbs.co.kr/api/v1/landing/live/channel_code/25']) {
    assert.equal(await stationPlaylist(endpoint, response([video, radio])), url);
    await assert.rejects(stationPlaylist(endpoint, response([video])));
  }
});

test('reviewed directories have unambiguous programme identities and route roles', () => {
  const all = [...tingStations, ...yuntingStations];
  for (const key of ['url', 'path']) assert.equal(new Set(all.map(s => s[key])).size, all.length);
  assert.equal(new Set(tingStations.map(s => s.id)).size, tingStations.length);
  for (const s of all) {
    assert.match(s.path, /^\/[a-zA-Z0-9/_-]+\.m3u8$/);
    assert.ok(!s.direct || !s.mainlandDirect, s.url);
    assert.equal(new URL(s.url).protocol, 'https:');
    for (const url of [s.direct, s.mainlandDirect].filter(Boolean)) {
      assert.equal(new URL(url).protocol, 'https:');
      assert.notEqual(url, s.url);
    }
  }
});

test('TingFM lookup is fresh, anonymous and limited to the selected cloud radio programme', async () => {
  for (const { url, path, post } of tingStations) {
    const playlist = 'https://ytcast.radio.cn' + path;
    const reply = (streams, ID = post) => Response.json({ status: 1, data: { ID, streams } });
    const stream = url => ({ type: 'm3u8', url });
    let calls = 0;
    const lookup = async (endpoint, options) => {
      assert.equal(endpoint, url);
      assert.equal(options.cache, 'no-store');
      assert.equal(options.credentials, 'omit');
      assert.equal(options.redirect, 'error');
      return reply([null, stream('bad'), stream('https://example.org/elsewhere.m3u8'),
        stream(playlist + '?key=sample&time=' + ++calls)]);
    };
    assert.equal(await stationPlaylist(url, lookup), playlist + '?key=sample&time=1');
    assert.equal(await stationPlaylist(url, lookup), playlist + '?key=sample&time=2');
    for (const invalid of [playlist, playlist + '?key=sample', playlist + '?key=a&key=b&time=1',
      playlist + '?key=a&time=1&time=2', playlist.replace('https:', 'http:') + '?key=a&time=b',
      playlist.replace('ytcast.', 'untrusted.') + '?key=a&time=b', playlist + '/other?key=a&time=b']) {
      await assert.rejects(stationPlaylist(url, async () => reply([stream(invalid)])));
    }
    await assert.rejects(stationPlaylist(url, async () => reply([stream(playlist + '?key=a&time=b')], post + 1)));
    await assert.rejects(stationPlaylist(url + '&unexpected=true', lookup));
    await assert.rejects(stationPlaylist(url, async () => Response.json({ status: 0, msg: 'unavailable' })));
    assert.equal(calls, 2);
  }
});

test('reviewed sources resolve to the right station and backup in each real region', async () => {
  const { readFileSync } = await import('node:fs');
  const { buildCatalog, openingCatalog } = await import('../cn-catalog.js');
  const { listeningCatalog } = await import('../src/region.js');
  const facts = JSON.parse(readFileSync(new URL('../../scripts/station_facts.json', import.meta.url)));
  const { openers } = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
  const exclusions = JSON.parse(readFileSync(new URL('../../scripts/cn-exclusions.json', import.meta.url)));
  const full = JSON.parse(buildCatalog());
  for (const edgeRegion of ['cn', 'global']) {
    for (const catalog of [full, openingCatalog()]) {
      const view = listeningCatalog(catalog, openers, { edgeRegion });
      for (const { id, url, direct, mainlandDirect } of tingStations) {
        if (catalog !== full && !openers.includes(id)) {
          assert.ok(!view.byId.has(id));
          continue;
        }
        assert.equal(facts[id].url, direct ?? url);
        if (edgeRegion === 'cn' && exclusions[id] === facts[id].url) {
          assert.ok(!view.byId.has(id), 'excluded endpoint must stay outside the mainland catalog');
          assert.equal(catalog.cnSources?.[id], undefined);
          continue;
        }
        const station = view.stations[view.byId.get(id)];
        const broadcaster = direct ?? (edgeRegion === 'cn' ? mainlandDirect : undefined);
        assert.equal(station.url, broadcaster ?? url);
        assert.equal(station.backupUrl, broadcaster ? url : undefined);
        assert.equal(catalog.cnSources?.[id], mainlandDirect);
      }
    }
  }
});

test('a changed programme or forced region cannot reuse an old broadcaster and fallback pair', async () => {
  const { buildCatalog } = await import('../cn-catalog.js');
  const { listeningCatalog } = await import('../src/region.js');
  for (const {id, direct, mainlandDirect} of tingStations.filter(s => s.direct || s.mainlandDirect)) {
    const changed = JSON.parse(buildCatalog({fields:['id','url'],rows:[[id,'https://example.org/replacement']],picks:[]}));
    assert.equal(changed.cnSources?.[id], undefined);
    assert.equal(changed.backups?.cn?.[id], undefined);
    assert.equal(changed.backups?.global?.[id], undefined);
  }
  const raw = JSON.parse(buildCatalog());
  const forced = listeningCatalog(raw, [], {edgeRegion:'global', override:'cn'});
  for (const {id, url} of tingStations.filter(s => s.mainlandDirect)) {
    const station = forced.stations[forced.byId.get(id)];
    assert.equal(station.url, url);
    assert.equal(station.backupUrl, undefined);
  }
});
