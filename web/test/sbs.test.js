import test from 'node:test';
import assert from 'node:assert/strict';
import { powerFmPlaylist, sbsPowerApi } from '../src/sbs.js';

test('resolve a fresh SBS Power FM audio address on each connection', async () => {
  let serial = 0;
  const playlist = 'https://radiolive.sbs.co.kr/powerpc/powerfm.stream/playlist.m3u8';
  const fetchPlaylist = async (url, options) => {
    assert.equal(url, sbsPowerApi);
    assert.equal(options.cache, 'no-store');
    return new Response(playlist + '?token=' + ++serial);
  };
  assert.equal(await powerFmPlaylist(fetchPlaylist), playlist + '?token=1');
  assert.equal(await powerFmPlaylist(fetchPlaylist), playlist + '?token=2');
  await assert.rejects(powerFmPlaylist(async () => new Response('https://other.example/playlist.m3u8')));
  await assert.rejects(powerFmPlaylist(async () => new Response(null, { status: 503 })));
});
