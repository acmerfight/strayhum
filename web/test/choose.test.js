// The record's own choices (src/choose.js). Run: pnpm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placeOnDisc } from '../src/geo.js';
import { buildCatalog } from '../cn-catalog.js';
import { listeningCatalog } from '../src/region.js';
import {
  pickOpening,
  pickAnywhere,
  recentSelections,
  pickAlongGroove,
  westGap,
  MIN_STEP,
} from '../src/choose.js';

// A repeatable random source (mulberry32).
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stations on one ring (r), spread round the record by angle a.
const ring = (n, r = 0.5) => Array.from({ length: n }, (_, i) => ({ id: String(i), a: (i / n) * Math.PI * 2, r, night: i % 2 === 0 }));
const ctxOf = (stations, more = {}) => ({
  stations,
  candidates: stations.map((_, i) => i),
  picks: new Set(),
  heard: new Set(),
  history: [],
  dead: new Set(),
  eligible: () => true,
  random: seeded(1),
  ...more,
});

test('the intro offers each opening station an equal interval of the random draw', () => {
  const catalog = JSON.parse(readFileSync(new URL('../public/stations.json', import.meta.url)));
  const { openers } = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
  const byId = new Map(catalog.rows.map((row, i) => [row[0], i]));
  const pool = openers.map(id => byId.get(id));
  assert.ok(pool.length > 0);
  assert.equal(new Set(pool).size, pool.length);
  assert.ok(openers.every(id => byId.has(id) && catalog.picks.includes(id)));
  const ctx = ctxOf(catalog.rows, { openers: pool });
  pool.forEach((expected, i) => {
    // Sample inside the interval: an exact i / n can round below its boundary.
    for (const fraction of [0.001, 0.5, 0.999]) {
      ctx.random = () => (i + fraction) / pool.length;
      assert.equal(pickOpening(ctx), expected);
    }
  });
});

test('opening retries stay among eligible openers, before falling back to other candidates', () => {
  const pool = [1, 2, 4];
  const ctx = ctxOf(ring(10), { openers: pool, candidates: [...pool, 6], eligible: s => s.night });
  ctx.dead.add(2);
  assert.equal(pickOpening(ctx), 4);
  ctx.dead.add(4);
  assert.equal(pickOpening(ctx, new Set(), { openersOnly: true }), -1);
  assert.equal(pickOpening(ctx), 6);
  ctx.dead.add(6);
  assert.equal(pickOpening(ctx), -1);
});

test('the resting needle lands on a pick, never one just heard or dead', () => {
  const ctx = ctxOf(ring(200), { openers: [3, 5, 7], dead: new Set([5]) });
  for (let k = 0; k < 200; k++) assert.equal(pickOpening(ctx, new Set(['3'])), 7);
});

test('the resting needle keeps Night only, and falls back to any night station', () => {
  const stations = ring(200);
  const night = (s) => s.night;
  const ctx = ctxOf(stations, { openers: [1, 3, 4], eligible: night });
  for (let k = 0; k < 100; k++) assert.equal(pickOpening(ctx), 4);
  const none = ctxOf(stations, { openers: [1, 3], eligible: night });
  for (let k = 0; k < 100; k++) {
    const i = pickOpening(none);
    assert.ok(stations[i].night);
  }
});

test('the homepage, Anywhere and recovery share the same rolling 50-selection exclusion', () => {
  const ids = Array.from({ length: 51 }, (_, i) => String(i));
  const indices = ids.map(Number);
  const ctx = ctxOf(ring(51), { picks: new Set(indices), openers: indices });
  const recent = ids.slice(0, 50);
  for (const draw of [pickOpening, pickAnywhere]) {
    assert.equal(draw(ctx, new Set(recent)), 50);
    assert.equal(draw(ctx, new Set(recentSelections([...recent, '50']))), 0);
  }
});

test('opening and recovery draw uniformly from the best available tier in the regional catalog', () => {
  const ctx = ctxOf(ring(11), {
    candidates: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    openers: [0, 1, 2], picks: new Set([0, 1, 2, 3, 4, 5]),
    dead: new Set([3]), eligible: s => s.id !== '9',
  });
  const recent = new Set(['1', '6']);
  for (const tier of [[0, 2], [4, 5], [7, 8]]) {
    tier.forEach((expected, i) => {
      for (const edge of [0, 0.999]) {
        ctx.random = () => (i + edge) / tier.length;
        assert.equal(pickOpening(ctx, recent), expected);
      }
    });
    tier.forEach(i => ctx.dead.add(i));
  }
  assert.equal(pickOpening(ctx, recent), -1);
});

test('Anywhere assigns 5:4:1 to disjoint tiers and equal intervals within each tier', () => {
  const stations = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(id => ({ id }));
  const ctx = ctxOf(stations, { openers: [0, 1], picks: new Set([0, 1, 2, 3, 4]) });
  // Every nonempty combination of tiers, including both sides of each boundary.
  for (let mask = 1; mask < 8; mask++) {
    const tiers = [[0, 1], [2, 3, 4], [5, 6]];
    const slots = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2].filter(t => mask & (1 << t));
    const excluded = new Set(tiers.flatMap((tier, t) => mask & (1 << t) ? [] : tier.map(i => stations[i].id)));
    slots.forEach((t, slot) => {
      for (const edge of [0.000001, 0.999999]) {
        tiers[t].forEach((expected, member) => {
          const draws = [(slot + edge) / slots.length, (member + 0.5) / tiers[t].length];
          ctx.random = () => draws.shift();
          assert.equal(pickAnywhere(ctx, excluded), expected);
        });
      }
    });
  }
});

test('Anywhere respects the local catalog, night, failed stations and the selection window', () => {
  const stations = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ id }));
  const ctx = ctxOf(stations, {
    candidates: [0, 1, 2, 3, 4], openers: [0], picks: new Set([0, 1, 2]),
    dead: new Set([2]), eligible: s => s.id !== 'e',
  });
  const excluded = new Set(['a', 'b']);
  assert.equal(pickAnywhere(ctx, excluded), 3);
  excluded.add('d');
  assert.equal(pickAnywhere(ctx, excluded), -1);
  assert.equal(pickOpening(ctx, excluded), -1);
});

test('existing per-press history migrates to the latest 50 individual selections in order', () => {
  const ids = Array.from({ length: 52 }, (_, i) => String(i));
  assert.deepEqual(recentSelections([[ids[0], ids[1], ids[2]], ...ids.slice(3).map(id => [id])]), ids.slice(2));
  assert.deepEqual(recentSelections(ids), ids.slice(2));
  assert.deepEqual(recentSelections({}), []);
});

test('groove: the next station west, in the Earth\'s order', () => {
  const s = [
    { a: 1.0, r: 0.5 },
    { a: 0.9, r: 0.5 }, // next west
    { a: 0.5, r: 0.5 },
    { a: 0.99, r: 0.5 }, // too close (a step of 0.01)
    { a: 0.95, r: 0.7 }, // another ring
  ];
  assert.equal(pickAlongGroove(ctxOf(s), 0), 1);
  assert.equal(pickAlongGroove(ctxOf(s, { history: [1] }), 0), 2);
});

test('groove chooses the nearest unheard pick in the tightest eligible band', () => {
  const stations = [
    { a: 0, r: 0.5 }, { a: -0.04, r: 0.5 }, // origin and nearest ordinary station
    { a: -0.1, r: 0.57 }, { a: -0.2, r: 0.54 }, // outer and middle bands
    { a: -1.4, r: 0.52 }, { a: -1, r: 0.48 }, // inner band
  ];
  const ctx = ctxOf(stations, { picks: new Set([2, 3, 4, 5]) });
  assert.equal(pickAlongGroove(ctx, 0), 5);
  ctx.heard.add(5);
  assert.equal(pickAlongGroove(ctx, 0), 4);
  ctx.history.push(4);
  assert.equal(pickAlongGroove(ctx, 0), 3);
  ctx.dead.add(3);
  assert.equal(pickAlongGroove(ctx, 0), 2);
  ctx.eligible = s => s !== stations[2];
  assert.equal(pickAlongGroove(ctx, 0), 1);
});

test('groove bounds the editorial pass, including across the date line', () => {
  const max = 5 * Math.PI / 6;
  const choose = (angle, radius) => pickAlongGroove(ctxOf([
    { a: 0, r: 0 }, { a: -0.06, r: 0 }, { a: angle, r: radius },
  ], { picks: new Set([2]) }), 0);
  assert.equal(choose(-MIN_STEP, 0), 1);
  assert.equal(choose(-MIN_STEP - 1e-9, 0), 2);
  assert.equal(choose(-max, 0.08), 2);
  assert.equal(choose(-max - 1e-9, 0), 1);
  assert.equal(choose(-1, 0.080001), 1);
  assert.equal(choose(0.1, 0), 1);
  const rad = deg => deg * Math.PI / 180;
  assert.equal(pickAlongGroove(ctxOf([
    { a: rad(-175), r: 0.5 }, { a: rad(-178), r: 0.5 }, { a: rad(170), r: 0.5 },
  ], { picks: new Set([2]) }), 0), 2);
});

test('groove retains the full-directory bands and same-place tie break beyond the editorial reach', () => {
  const stations = [{ a: 0, r: 0.5 }, { a: -2.8, r: 0.5 }, { a: -2.803, r: 0.5 }, { a: -0.1, r: 0.59 }];
  const ctx = ctxOf(stations, { picks: new Set([2]) });
  assert.equal(pickAlongGroove(ctx, 0), 2);
  ctx.heard.add(2);
  assert.equal(pickAlongGroove(ctx, 0), 1);
  ctx.dead.add(1);
  ctx.dead.add(2);
  assert.equal(pickAlongGroove(ctx, 0), 3);
});

test('real regional routes use a reachable pick or fall back after the picks are heard', () => {
  const catalog = JSON.parse(buildCatalog());
  for (const edgeRegion of ['global', 'cn']) {
    const { stations, selection } = listeningCatalog(catalog, [], { edgeRegion });
    stations.forEach(placeOnDisc);
    const ctx = ctxOf(stations, selection);
    const exhausted = { ...ctx, heard: selection.picks };
    const plain = { ...ctx, picks: new Set() };
    for (const from of selection.picks) {
      const matches = [...selection.picks].filter(i => {
        const gap = westGap(stations[from], stations[i]);
        return gap > MIN_STEP && gap <= 5 * Math.PI / 6 && Math.abs(stations[from].r - stations[i].r) <= 0.08;
      });
      const next = pickAlongGroove(ctx, from);
      if (matches.length) assert.ok(matches.includes(next), edgeRegion + ': ' + stations[from].name);
      assert.equal(pickAlongGroove(exhausted, from), pickAlongGroove(plain, from));
    }
  }
});
