import test from 'node:test';
import assert from 'node:assert/strict';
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

test('TingFM lookup is fresh, anonymous and limited to the selected cloud radio programme', async () => {
  const { tingStations } = await import('../src/station-playlists.js');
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
    for (const invalid of [playlist, playlist + '?key=sample', playlist.replace('https:', 'http:') + '?key=a&time=b',
      playlist.replace('ytcast.', 'untrusted.') + '?key=a&time=b', playlist + '/other?key=a&time=b']) {
      await assert.rejects(stationPlaylist(url, async () => reply([stream(invalid)])));
    }
    await assert.rejects(stationPlaylist(url, async () => reply([stream(playlist + '?key=a&time=b')], post + 1)));
    await assert.rejects(stationPlaylist(url + '&unexpected=true', lookup));
    await assert.rejects(stationPlaylist(url, async () => Response.json({ status: 0, msg: 'unavailable' })));
    assert.equal(calls, 2);
  }
});

test('both catalogs and the opening bundle resolve the same reviewed directory entry', async () => {
  const { readFileSync } = await import('node:fs');
  const { buildCatalog, openingCatalog } = await import('../cn-catalog.js');
  const { listeningCatalog } = await import('../src/region.js');
  const { tingStations } = await import('../src/station-playlists.js');
  const facts = JSON.parse(readFileSync(new URL('../../scripts/station_facts.json', import.meta.url)));
  const ids = tingStations.map(s => s.id);
  for (const catalog of [JSON.parse(buildCatalog()), openingCatalog()]) {
    for (const edgeRegion of ['cn', 'global']) {
      const view = listeningCatalog(catalog, ids, { edgeRegion });
      for (const { id, url } of tingStations) {
        assert.equal(facts[id].url, url);
        assert.equal(view.stations[view.byId.get(id)].url, url);
        assert.equal(catalog.cnSources?.[id], undefined);
      }
    }
  }
});
