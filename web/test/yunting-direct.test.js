import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createResolver } from '../src/yunting.js';
import { yuntingStations, needsStationPlaylist, stationPlaylist } from '../src/station-playlists.js';

const config = key => new Response("var key = '" + key + "'");
const entry = (s, serial) => ({ contentId: Number(s.channel), title: s.title,
  playUrlLow: 'https://ytcast.radio.cn' + s.path + '?key=test&time=' + serial });

test('first-party directory lookups sign the selected province and renew on each connection', async () => {
  const resolve = createResolver();
  const key = 'a'.repeat(32);
  let configs = 0, requests = 0;
  for (const s of yuntingStations) {
    assert.ok(needsStationPlaylist(s.url));
    const signal = new AbortController().signal;
    const fetcher = async (url, opts) => {
      assert.equal(opts.signal, signal);
      assert.equal(opts.credentials, 'omit');
      assert.equal(opts.redirect, 'error');
      if (new URL(url).hostname === 'www.radio.cn') { configs++; return config(key); }
      assert.equal(url, 'https://ytmsout.radio.cn/web/appBroadcast/list?categoryId=5&provinceCode=' + s.province);
      assert.equal(opts.cache, 'no-store');
      const message = new URL(url).search.slice(1) + '&timestamp=' + opts.headers.timestamp + '&key=' + key;
      assert.equal(opts.headers.sign, createHash('md5').update(message).digest('hex').toUpperCase());
      return Response.json({ data: [entry(s, ++requests)] });
    };
    assert.notEqual(await resolve(s, fetcher, signal), await resolve(s, fetcher, signal));
  }
  assert.equal(configs, 1);
  assert.equal(requests, 2 * yuntingStations.length);
  await assert.rejects(stationPlaylist(yuntingStations[0].url + '0', () => assert.fail('unexpected fetch')), /Unknown/);
});

test('one configuration refresh on signature rejection, no fallback to another programme', async () => {
  const s = yuntingStations[0];
  const attempts = [];
  const resolve = createResolver();
  await assert.rejects(resolve(s, async (url, opts) => {
    attempts.push(opts.cache);
    if (!opts.headers) return config('b'.repeat(32));
    return Response.json({ code: 1001 });
  }), /Missing verified/);
  assert.deepEqual(attempts, ['default','no-store','reload','no-store']);
  await assert.rejects(resolve(s, async () => Response.json({ data: [{ ...entry(s, 1), title: 'other' }] })), /Missing verified/);
  await assert.rejects(createResolver()(s, async () => new Response('unrecognized')), /Unexpected/);
});

test('every direct endpoint has a unique catalog row and matches the reviewed first-party identity', () => {
  const { rows } = JSON.parse(readFileSync(new URL('../public/stations.json', import.meta.url)));
  const reviewed = JSON.parse(readFileSync(new URL('yunting-stations.json', import.meta.url)));
  for (const s of yuntingStations) {
    const found = rows.filter(r => r[8] === s.url);
    assert.equal(found.length, 1);
    assert.deepEqual(reviewed.find(r => r[0] === found[0][0]), [found[0][0], s.province, s.channel, s.title, s.path, '5']);
  }
});

test('a changed configuration is used on the second request without persisting signed media URLs', async () => {
  const s = yuntingStations[0];
  const resolve = createResolver();
  let count = 0;
  const result = await resolve(s, async (url, opts) => {
    if (!opts.headers) return config((++count === 1 ? 'a' : 'b').repeat(32));
    if (count === 1) return Response.json({ code: '1001' });
    const message = new URL(url).search.slice(1) + '&timestamp=' + opts.headers.timestamp + '&key=' + 'b'.repeat(32);
    assert.equal(opts.headers.sign, createHash('md5').update(message).digest('hex').toUpperCase());
    return Response.json({ data: [entry(s, 2)] });
  });
  assert.equal(result, entry(s, 2).playUrlLow);
  assert.equal(count, 2);
});
