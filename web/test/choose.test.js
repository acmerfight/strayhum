// The record's own choices (src/choose.js). Run: pnpm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toDisc } from '../src/geo.js';
import {
  pickOpening,
  pickAnywhere,
  pickAlongGroove,
  westGap,
  SAME_PLACE,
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
const ring = (n, r = 0.5) => Array.from({ length: n }, (_, i) => ({ a: (i / n) * Math.PI * 2, r, night: i % 2 === 0 }));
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
  assert.equal(pool.length, 20);
  assert.equal(new Set(pool).size, 20);
  assert.ok(openers.every(id => byId.has(id) && catalog.picks.includes(id)));
  const ctx = ctxOf(catalog.rows, { openingTiers: [pool] });
  pool.forEach((expected, i) => {
    for (const fraction of [0, 0.5, 0.999]) {
      ctx.random = () => (i + fraction) / pool.length;
      assert.equal(pickOpening(ctx), expected);
    }
  });
});

test('opening retries stay among eligible openers, before falling back to other candidates', () => {
  const pool = [1, 2, 4];
  const ctx = ctxOf(ring(10), { openingTiers: [pool], candidates: [...pool, 6], eligible: s => s.night });
  ctx.dead.add(2);
  assert.equal(pickOpening(ctx), 4);
  ctx.dead.add(4);
  assert.equal(pickOpening(ctx), 6);
  ctx.dead.add(6);
  assert.equal(pickOpening(ctx), -1);
});

test('the resting needle lands on a pick, never one just heard or dead', () => {
  const ctx = ctxOf(ring(200), { openingTiers: [[3, 5, 7]], history: [3], dead: new Set([5]) });
  for (let k = 0; k < 200; k++) assert.equal(pickOpening(ctx), 7);
});

test('the resting needle keeps Night only, and falls back to any night station', () => {
  const stations = ring(200);
  const night = (s) => s.night;
  const ctx = ctxOf(stations, { openingTiers: [[1, 3, 4]], eligible: night });
  for (let k = 0; k < 100; k++) assert.equal(pickOpening(ctx), 4);
  const none = ctxOf(stations, { openingTiers: [[1, 3]], eligible: night });
  for (let k = 0; k < 100; k++) {
    const i = pickOpening(none);
    assert.ok(stations[i].night);
  }
});

test('the resting needle avoids the last 30 stations heard', () => {
  const picks = new Set(Array.from({ length: 31 }, (_, i) => i));
  const ctx = ctxOf(ring(500), { openingTiers: [picks], history: [...picks].slice(0, 30) });
  assert.equal(pickOpening(ctx), 30);
});

// The agreed rule, written out so a change to it is a change to this test too.
test('Anywhere: 80% picks-first for the first 3 presses, then 50%', () => {
  const N = 1000;
  const picks = new Set(Array.from({ length: 50 }, (_, i) => i * 20));
  const share = (nth) => {
    const ctx = ctxOf(ring(N), { picks, random: seeded(nth) });
    let hit = 0;
    const T = 20000;
    for (let k = 0; k < T; k++) hit += picks.has(pickAnywhere(ctx, nth));
    return hit / T;
  };
  // A press that goes to the whole Earth can land on a pick by chance.
  const expect = (s) => s + (1 - s) * (picks.size / N);
  for (const nth of [1, 2, 3]) assert.ok(Math.abs(share(nth) - expect(0.80)) < 0.02, `press ${nth}`);
  for (const nth of [4, 10, 100]) assert.ok(Math.abs(share(nth) - expect(0.50)) < 0.02, `press ${nth}`);
});

test('Anywhere exclusions apply to both pools, including when picks are exhausted', () => {
  const stations = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ id }));
  const ctx = ctxOf(stations, {
    picks: new Set([0, 1, 2]), history: [3], dead: new Set([2]), eligible: s => s.id !== 'e',
  });
  const excluded = new Set(['a', 'b']);
  for (const chance of [0, 0.99]) {
    ctx.random = () => chance;
    assert.equal(pickAnywhere(ctx, 1, excluded), 5);
    assert.equal(pickAnywhere(ctx, 4, new Set([...excluded, 'f'])), -1);
  }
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

test('groove: an unheard pick goes first only among stations at one place', () => {
  const s = [
    { a: 1.0, r: 0.5 },
    { a: 0.9, r: 0.5 }, // nearest
    { a: 0.9 - SAME_PLACE / 2, r: 0.5 }, // same place, a pick
    { a: 0.9 - SAME_PLACE * 2, r: 0.5 }, // further on, a pick
  ];
  assert.equal(pickAlongGroove(ctxOf(s, { picks: new Set([2, 3]) }), 0), 2);
  assert.equal(pickAlongGroove(ctxOf(s, { picks: new Set([3]) }), 0), 1);
  assert.equal(pickAlongGroove(ctxOf(s, { picks: new Set([2]), heard: new Set([2]) }), 0), 1);
});

// On the real record: the picks change only a few next stations, by no more
// than SAME_PLACE of longitude, and every change lands on a pick.
test('groove on the real record barely moves for the picks', () => {
  const cat = JSON.parse(readFileSync(new URL('../public/stations.json', import.meta.url)));
  const stations = cat.rows.map((row) => Object.fromEntries(cat.fields.map((f, i) => [f, row[i]])));
  // Placed on the record as Record.setStations places them.
  for (const s of stations) {
    const [x, y] = toDisc(s.lat, s.lon);
    Object.assign(s, { r: Math.hypot(x, y), a: Math.atan2(y, x) });
  }
  const byId = new Map(stations.map((s, i) => [s.id, i]));
  const picks = new Set(cat.picks.map((id) => byId.get(id)));
  assert.equal(picks.size, cat.picks.length, 'every pick is on the record');
  const plain = ctxOf(stations);
  const steered = ctxOf(stations, { picks });
  let changed = 0;
  for (let from = 0; from < stations.length; from += 25) {
    const a = pickAlongGroove(plain, from);
    const b = pickAlongGroove(steered, from);
    if (a === b) continue;
    changed++;
    assert.ok(picks.has(b));
    assert.ok(westGap(stations[from], stations[b]) - westGap(stations[from], stations[a]) <= SAME_PLACE + 1e-9);
  }
  assert.ok(changed / (stations.length / 25) < 0.05, `${changed} changed`);
});
