import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stations, playlist, inspect } from './yunting-origin.js';

test('Yunting directory keys and stream paths are individually reviewed and unique', () => {
  const catalog = JSON.parse(readFileSync(new URL('../public/stations.json', import.meta.url)));
  const ids = new Set(catalog.rows.filter(r => r[3] === 'CN').map(r => r[0]));
  for (const key of ['id', 'channel', 'path']) {
    assert.equal(new Set(stations.map(s => s[key])).size, stations.length);
  }
  for (const s of stations) {
    assert.ok(ids.has(s.id));
    assert.match(s.province, /^\d{6}$/);
    assert.match(s.channel, /^\d+$/);
    assert.match(s.path, /^\/[a-zA-Z0-9/_-]+\.m3u8$/);
  }
});

test('programme identity and path are independent of the numeric channel suffix', () => {
  const s = stations.find(s => s.channel === '925');
  assert.equal(s.title, '嘉兴音乐广播');
  const base = 'http://ytcast.radio.cn/84/radios/10929/index_10929.m3u8';
  const row = {contentId:925, title:s.title, playUrlLow:base + '?time=sample&key=test'};
  assert.equal(playlist(s, [row]).href, row.playUrlLow.replace('http:', 'https:'));
  for (const list of [[], null, [row,row], [{...row, contentId:929}], [{...row, title:'嘉兴交通经济广播'}]]) {
    assert.equal(playlist(s, list), null);
  }
  for (const playUrlLow of [base, row.playUrlLow.replaceAll('10929','10925'),
    row.playUrlLow.replace('radio.cn','radio.cn.example.org'), row.playUrlLow + '&key=other',
    row.playUrlLow + '#fragment', row.playUrlLow.replace('ytcast','user@ytcast')]) {
    assert.equal(playlist(s, [{...row, playUrlLow}]), null);
  }
});

test('empty, ended or unnumbered HLS manifests are inconclusive even at HTTP 200', async () => {
  const valid = '#EXTM3U\n#EXT-X-MEDIA-SEQUENCE:0\n#EXTINF:10,\na.ts';
  for (const [text,expected] of [[valid,0],['',null],[valid+'\n#EXT-X-ENDLIST',null],
    ['#EXTM3U\n#EXTINF:10,\na.ts',null],['#EXTM3U\n#EXT-X-MEDIA-SEQUENCE:1',null]]) {
    let disposed = false;
    const request = {get:async (_, options) => {
      assert.equal(options.maxRedirects,0);
      return {ok:()=>true, text:async()=>text, dispose:async()=>{disposed=true;}};
    }};
    assert.equal(await inspect(request, new URL('https://example.org/')),expected);
    assert.ok(disposed);
  }
});
