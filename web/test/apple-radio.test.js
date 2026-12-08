import test from 'node:test';
import assert from 'node:assert/strict';
import { appleMusicOne } from '../../worker/apple-radio.js';

const request = new Request('https://strayhum.com/live/apple-music-1.m3u8');
const manifest = 'https://itsliveradio.apple.com/3p-tune-in/tune_in/978194965-ts/index-ts.m3u8';
const entry = url => Response.json({ body: [{ element: 'audio', url }] });

test('each Apple Music 1 tune obtains a fresh, uncached redirect', async () => {
  let calls = 0;
  const directory = async (endpoint, options) => {
    assert.equal(new URL(endpoint).searchParams.get('id'), 's345732');
    assert.equal(options.cache, 'no-store');
    return entry(manifest + '?accessKey=test' + ++calls);
  };
  for (const serial of [1, 2]) {
    const result = await appleMusicOne(request, directory);
    assert.equal(result.status, 302);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.equal(result.headers.get('location'), manifest + '?accessKey=test' + serial);
  }
});

test('an unsigned feed, TuneIn compatibility message or directory failure signals an unavailable station', async () => {
  for (const get of [
    () => entry(manifest),
    () => entry('https://cdn-cms.tunein.com/service/Audio/notcompatible.enUS.mp3'),
    () => new Response(null, { status: 503 }),
    () => { throw new Error('timeout'); },
  ]) {
    const response = await appleMusicOne(request, get);
    assert.equal(response.status, 502);
    assert.equal(response.headers.get('location'), null);
  }
});
