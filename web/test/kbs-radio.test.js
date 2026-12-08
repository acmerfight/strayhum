import test from 'node:test';
import assert from 'node:assert/strict';
import { kbsCool, kbsRadio } from '../../worker/kbs-radio.js';

const request = (url, country = 'CN') => Object.assign(new Request(url), { cf: { country } });
const segment = '2fm_ad_192_1_27123456.aac?m=1796678901';
const host = 'https://2fm-ad.gscdn.kbs.co.kr/';
const playlist = host + '2fm_ad_192_1.m3u8?Policy=example';
const metadata = () => Response.json({ channel_item: [
  { media_type: 'bora', channel_code: '25', service_url: 'https://example.com/studio' },
  { media_type: 'radio', channel_code: '25', service_url: playlist },
] });

test('relay the live Cool FM radio playlist and same-programme AAC segments', async () => {
  const manifest = '#EXTM3U\n#EXTINF:4,\n' + segment + '\n';
  const result = await kbsRadio(request(kbsCool.url), async url => {
    if (url === 'https://pwwwapi.kbs.co.kr/api/v1/landing/live/channel_code/25') return metadata();
    assert.equal(url, playlist);
    return new Response(manifest);
  });
  assert.equal(await result.text(), manifest);
  const audio = await kbsRadio(request(new URL(segment, kbsCool.url)), async url => {
    assert.equal(url, host + segment);
    return new Response('audio');
  });
  assert.equal(await audio.text(), 'audio');
});

test('exclude other regions, unrelated paths and external playlist URIs', async () => {
  const unused = () => assert.fail('should not fetch');
  assert.equal((await kbsRadio(request(kbsCool.url, 'JP'), unused)).status, 403);
  assert.equal((await kbsRadio(request(kbsCool.url + '?url=x'), unused)).status, 404);
  for (const media of ['https://other.example/track', '#EXT-X-KEY:METHOD=AES-128,URI="https://other.example/key"\n' + segment]) {
    const bad = await kbsRadio(request(kbsCool.url), async url =>
      url === playlist ? new Response('#EXTM3U\n' + media) : metadata());
    assert.equal(bad.status, 502);
  }
});
