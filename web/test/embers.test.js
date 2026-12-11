import assert from 'node:assert/strict';
import test from 'node:test';
import { RecentEmbers, EMBER_LIFETIME } from '../src/embers.js';

test('restore only the 30 most recent stations, merge elapsed audio once and expire at 48 hours', () => {
  let saved = [null];
  const store = { get: () => saved, set: (_, value) => { saved = structuredClone(value); } };
  const session = new RecentEmbers(store);
  const start = Date.now();
  for (let i = 0; i < 32; i++) session.heard(String(i), 10, start + i);
  session.flush(start + 32);
  const reopened = new RecentEmbers(store);
  const rows = reopened.flush(start + 33, true);
  assert.equal(rows.length, 30);
  assert.equal(rows.at(-1).id, '2');
  reopened.heard('31', 5, start + 40);
  reopened.flush(start + 50);
  assert.equal(saved[0].seconds, 15);
  reopened.flush(start + 60);
  assert.equal(saved[0].seconds, 15);
  assert.deepEqual(reopened.flush(start + 40 + EMBER_LIFETIME * 1000, true), []);
  assert.deepEqual(saved, []);
});
