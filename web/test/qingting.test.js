import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { qingting } from '../../worker/qingting.js';
import { relayRadio } from '../../worker/relay.js';

function request(url, country = 'CN', method = 'GET') {
  return Object.assign(new Request(url, { method }), { cf: { country } });
}
const file = '20261209/13/0247-324-1742396.aac';
const list = '#EXTM3U\n#EXT-X-TARGETDURATION:8\n#EXT-X-MEDIA-SEQUENCE:10\n#EXTINF:7.04, no desc\n';
for (const { channel, url, upstream } of qingting) {
  test('Qingting ' + channel + ' serves only its own AAC playlist and fragments', async () => {
    const hash = createHash('sha256').update(upstream).digest('hex').slice(0, 10);
    assert.ok(url.endsWith('-' + hash + '/index.m3u8'));
    const segment = '//ls-hw-ot.qtfm.cn/live/' + channel + '/64k/' + file;
    const media = new Uint8Array([255,241,80,128,1,31,252,0]);
    const origin = async (u, opts) => {
      assert.equal(opts.redirect, 'error');
      if (u === upstream) return new Response(list + segment);
      assert.equal(u, 'https:' + segment);
      return new Response(media);
    };
    const response = await relayRadio(request(url), origin);
    assert.equal(await response.text(), list + file);
    const fragment = new URL(file, url);
    const audio = await relayRadio(request(fragment), origin);
    assert.equal(audio.headers.get('content-type'), 'audio/aac');
    assert.deepEqual(new Uint8Array(await audio.arrayBuffer()), media);
    assert.equal((await relayRadio(request(url, 'CN', 'HEAD'), origin)).body, null);
    let calls = 0;
    for (const [req, status] of [[request(url, 'TW'),403], [request(fragment,'US'),403],
      [request(url + '?url=evil'),400], [request(url,'CN','POST'),405], [request(new URL('x.aac',url)),404]]) {
      assert.equal((await relayRadio(req, () => calls++)).status, status);
    }
    assert.equal(calls, 0);
    for (const bad of [list + '//other.test/a.aac', list + segment.replace('/live/', '/live/999/'),
      '#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="https://other.test"\n' + list + segment,
      list + segment + '?x=1', 'x'.repeat(16385)]) {
      assert.equal((await relayRadio(request(url), () => new Response(bad))).status, 502);
    }
    assert.equal((await relayRadio(request(fragment), () => new Response('<html>'))).status, 502);
  });
}
