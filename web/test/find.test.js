// Find's matching and order (src/find.js). Run: pnpm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold, placeAliases, regionName, brandName, matchScore, findHits, groupByBrand } from '../src/find.js';

test('fold drops case and accents', () => {
  assert.equal(fold('São Paulo'), 'sao paulo');
  assert.equal(fold('Zürich'), 'zurich');
});

test('brandName drops the channel', () => {
  assert.equal(brandName('M80 Rádio – 60s'), 'M80 Rádio');
  assert.equal(brandName('Fip'), 'Fip');
});

test('place beats country beats station name', () => {
  const f = (place, country, name) => ({ place, country, name });
  assert.equal(matchScore(f('paris', 'france', 'x'), 'par'), 0);
  assert.equal(matchScore(f('lyon', 'france', 'x'), 'fra'), 1);
  assert.equal(matchScore(f('saint-paris', 'france', 'x'), 'paris'), 2);
  assert.equal(matchScore(f('lyon', 'france', 'radio paris'), 'paris'), 3);
  assert.equal(matchScore(f('lyon', 'south africa', 'x'), 'africa'), 4);
  assert.equal(matchScore(f('lyon', 'france', 'x'), 'tokyo'), -1);
});

test('picks lead only among equal matches', () => {
  const rows = [
    { place: 'London', name: 'A' },
    { place: 'London', name: 'B' },
    { place: 'Londonderry', name: 'C' },
    { place: 'New London', name: 'D' },
  ];
  const labels = (i) => ({ place: rows[i].place, folded: { place: fold(rows[i].place), country: 'uk', name: fold(rows[i].name) } });
  const order = (picks) => findHits(rows.length, 'london', labels, new Set(picks)).map((h) => h[2]);
  assert.deepEqual(order([]), [0, 1, 2, 3]);
  assert.deepEqual(order([1]), [1, 0, 2, 3]);
  assert.deepEqual(order([3]), [0, 1, 2, 3]); // a weaker match stays below
});

test('one row per broadcaster at a place', () => {
  const names = ['M80 Rádio – 60s', 'M80 Rádio – Dance', 'Rádio Comercial', 'M80 Rádio'];
  const hits = [[0, 'Lisbon', 0], [0, 'Lisbon', 1], [0, 'Lisbon', 2], [0, 'Porto', 3]];
  assert.deepEqual(groupByBrand(hits, (i) => names[i]), [[0, 1], [2], [3]]);
});

test('place aliases share ranking, keep native station names searchable and ignore empty country codes', () => {
  const stations = [
    { city: 'Tokyo', cc: 'JP', name: 'A' },
    { city: 'Osaka', cc: 'JP', name: '東京音楽' },
    { city: '', cc: '', name: 'Radio Tokyo' },
    { city: 'Paris', cc: 'FR', name: 'B' },
  ];
  const aliases = placeAliases(stations);
  const labels = stations.map(s => ({
    place: s.city, folded: { place: fold(s.city), country: fold(regionName(s.cc)), name: fold(s.name) },
  }));
  const matches = q => findHits(stations.length, fold(q), i => labels[i], new Set(), aliases).map(h => h[2]);
  for (const q of ['东京', '東京', 'Tokyo']) assert.deepEqual(matches(q), [0, 2, 1]);
  for (const q of ['日本', 'Japan']) assert.deepEqual(matches(q), [1, 0]);
  for (const q of ['法国', '法國', 'France']) assert.deepEqual(matches(q), [3]);
  assert.deepEqual(matches('東京音楽'), [1]);
  assert.deepEqual(matches('Radio Tokyo'), [2]);
  assert.deepEqual(matches('无此地名'), []);
});
