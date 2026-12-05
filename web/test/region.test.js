import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalog } from '../cn-catalog.js';
import { mainlandSelection, pickSearchChannel } from '../src/region.js';
import { pickOpening, pickAnywhere, pickAlongGroove, pickRandom } from '../src/choose.js';
import worker from '../../worker/index.js';

test('a mainland exit is automatic, overrides win, invalid or old data falls back', () => {
  const profile = (override, edge) => mainlandSelection(override, edge, '106453', 6);
  assert.deepEqual(profile(null, 'cn').openingTiers, [[2], [4], [3], [5]]);
  assert.deepEqual(profile('cn', 'global').candidates, [0, 2, 3, 4, 5]);
  assert.equal(profile('global', 'cn'), null);
  assert.equal(profile(null, 'global'), null);
  assert.deepEqual(profile('unknown', 'cn'), profile(null, 'cn'));
  for (const ranks of [undefined, '', '00', '7x', ' 6']) {
    assert.equal(mainlandSelection('cn', null, ranks, 2), null);
  }
});

test('the edge returns a private country hint on the same catalog response', async () => {
  for (const [country, flag, expected] of [['CN','on','cn'],['US','on','global'],['HK','on','global'],
    [undefined,'on','global'], ['CN','off','global']]) {
    const req = new Request('https://strayhum.com/stations.json');
    req.cf = { country };
    const response = await worker.fetch(req, { CN_AUTOMATIC: flag, ASSETS: {
      fetch: async request => { assert.equal(request, req); return Response.json({ rows: [] }); },
    } });
    assert.equal(response.headers.get('X-Strayhum-Region'), expected);
    assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
    assert.deepEqual(await response.json(), { rows: [] });
  }
});

test('CN opening, retries, Anywhere and groove draw from verified streams', () => {
  const region = mainlandSelection('cn', null, '6654310', 7);
  const ctx = { ...region, history: [], heard: new Set(), dead: new Set(), random: () => 0,
    stations: Array.from({length:7}, (_, i) => ({id:String(i),r:.5,a:i/7})), eligible: () => true };
  for (const expected of [0,1,2,3,4,5]) {
    assert.equal(pickOpening(ctx, [], region.openingTiers), expected);
    ctx.dead.add(expected);
  }
  assert.equal(pickOpening(ctx, [], region.openingTiers), -1);
  ctx.dead.clear();
  ctx.eligible = s => Number(s.id) > 3;
  assert.equal(pickOpening(ctx, [], region.openingTiers), 4);
  assert.equal(pickAnywhere(ctx, 1, new Set(['4'])), 5);
  assert.equal(pickAlongGroove(ctx, 0), 5);
  ctx.eligible = () => false;
  assert.equal(pickRandom(ctx), -1);
});

test('build joins exact stream evidence to current catalog order', () => {
  const {rows,fields,cnPlayback} = JSON.parse(buildCatalog());
  const profile = mainlandSelection('cn', null, cnPlayback, rows.length);
  const names = tier => profile.openingTiers[tier].map(i=>rows[i][fields.indexOf('name')]).sort();
  assert.deepEqual(names(0), ['EthiOldies','La 2x4']);
  assert.deepEqual(names(1), ['Oroko Radio']);
  assert.ok(profile.candidates.length > rows.length/2);
  assert.ok(rows.every((r, i) => !['stream.zeno.fm','listen.radioking.com'].includes(new URL(r[fields.indexOf('url')]).hostname) || cnPlayback[i]==='0'));
});

test('a grouped result prefers proven channels and a direct choice always works', () => {
  const selection = mainlandSelection('cn', null, '0133', 4);
  assert.equal(pickSearchChannel([0, 1, 2, 3], selection, () => 0.9), 3);
  assert.equal(pickSearchChannel([0], selection, () => 0), 0);
  assert.equal(pickSearchChannel([0, 1], null, () => 0), 0);
});
