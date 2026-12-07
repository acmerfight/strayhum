import assert from 'node:assert/strict';
import test from 'node:test';
import { kbsCoolApi, sbsPowerApi, playlistAddress } from '../../worker/korean-radio.js';
import { kbsCoolRelay } from '../../worker/relay-sources.js';
import { relayRadio } from '../../worker/relay.js';

const master = 'https://2fm-ad.gscdn.kbs.co.kr/2fm_ad_192_1.m3u8?Policy=example';
const api = () => Response.json({ channel_item: [
  { media_type: 'bora', channel_code: '25', service_url: 'https://invalid.example/video' },
  { media_type: 'radio', channel_code: '25', service_url: master },
] });
const request = (url, country = 'CN') => Object.assign(new Request(url), { cf: { country } });

test('resolve the broadcaster’s audio channel and preserve its fresh signature', async () => {
  assert.equal(await playlistAddress(kbsCoolApi, api()), master);
  const sbs = 'https://radiolive.sbs.co.kr/powerpc/powerfm.stream/playlist.m3u8?token=example';
  assert.equal(await playlistAddress(sbsPowerApi, new Response(sbs)), sbs);
  await assert.rejects(playlistAddress(sbsPowerApi, new Response('https://other.example/playlist.m3u8')));
});

test('mainland KBS playlist and relative segments stay on their fixed channel', async () => {
  const segment = '2fm_ad_192_1_12345.aac?m=123';
  const get = async url => {
    if (url === kbsCoolApi) return api();
    if (url === master) return new Response('#EXTM3U\n' + segment);
    assert.equal(url, 'https://2fm-ad.gscdn.kbs.co.kr/' + segment);
    return new Response('audio');
  };
  const entry = kbsCoolRelay.url;
  assert.equal(await (await relayRadio(request(entry), get)).text(), '#EXTM3U\n' + segment);
  assert.equal(await (await relayRadio(request(new URL(segment, entry)), get)).text(), 'audio');
  const denied = () => assert.fail('Unexpected upstream connection');
  assert.equal((await relayRadio(request(entry, 'TW'), denied)).status, 403);
  assert.equal((await relayRadio(request(new URL('other.aac', entry)), denied)).status, 404);
  assert.equal((await relayRadio(request(entry + '?url=other', 'CN'), denied)).status, 404);
});
