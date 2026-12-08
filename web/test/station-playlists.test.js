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
