import assert from 'node:assert/strict';
import test from 'node:test';
import { lightBuffers, transferables, TRAIL_SEGMENTS } from '../src/light-buffers.js';
import { placeOnDisc } from '../src/geo.js';

const seeded = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const lat = Float64Array.of(51.507, -33.869, 35.68, 64.15);
const lon = Float64Array.of(-0.128, 151.209, 139.77, -21.94);

test('the same places and the same randomness give the same lights', () => {
  const a = lightBuffers(lat, lon, 0.012, seeded(7));
  const b = lightBuffers(lat, lon, 0.012, seeded(7));
  for (const group of ['points', 'trails']) {
    for (const name of Object.keys(a[group])) assert.deepEqual(a[group][name], b[group][name], `${group}.${name}`);
  }
});

test('each light sits at its place and its trail starts there, segment by joined segment', () => {
  const { points, trails } = lightBuffers(lat, lon, 0.012, seeded(3));
  const per = TRAIL_SEGMENTS * 2;
  assert.equal(points.position.length, lat.length * 3);
  assert.equal(trails.position.length, lat.length * per * 3);
  for (let i = 0; i < lat.length; i++) {
    const { x, y } = placeOnDisc({ lat: lat[i], lon: lon[i] });
    assert.equal(points.position[i * 3], Math.fround(x));
    assert.equal(points.position[i * 3 + 1], Math.fround(y));
    assert.equal(points.aIndex[i], i);
    assert.equal(trails.position[i * per * 3], points.position[i * 3]);
    assert.equal(trails.position[i * per * 3 + 1], points.position[i * 3 + 1]);
    for (let k = 1; k < TRAIL_SEGMENTS; k++) {
      const end = (i * per + (k - 1) * 2 + 1) * 3, start = (i * per + k * 2) * 3;
      assert.deepEqual(trails.position.slice(end, end + 3), trails.position.slice(start, start + 3));
    }
  }
});

test('every array can move to the page without a copy', () => {
  const buffers = lightBuffers(lat, lon, 0.012);
  const list = transferables(buffers);
  assert.equal(new Set(list).size, 14);
  assert.ok(list.every((b) => b instanceof ArrayBuffer));
});
