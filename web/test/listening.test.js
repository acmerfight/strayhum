import assert from 'node:assert/strict';
import test from 'node:test';
import { emberProgress, ListeningClock } from '../src/listening.js';

test('exposure follows accumulated listening seconds and approaches one full arc', () => {
  for (const [seconds, percent] of [[0, 0], [15, 4.1], [180, 39.3], [300, 56.5], [1200, 96.4], [1800, 99.3]]) {
    assert.equal(Number((emberProgress(seconds) * 100).toFixed(1)), percent);
  }
  assert.ok(emberProgress(3600) < 1);
});

test('pausing, dead air and muting break the chain of audible samples', () => {
  const clock = new ListeningClock(80, 0, false);
  assert.equal(clock.sample(82, 2, true), 0);
  assert.equal(clock.sample(83, 3, true), 1);
  assert.equal(clock.sample(83, 13, true), 0);
  assert.equal(clock.sample(84, 14, false), 0);
  assert.equal(clock.sample(95, 25, false), 0);
  assert.equal(clock.sample(96, 26, true), 0);
  assert.equal(clock.sample(97, 27, true), 1);
});

test('timer throttling counts only continuous media progress and seeks earn nothing', () => {
  const clock = new ListeningClock(1, 0, true);
  assert.equal(clock.sample(121, 120, true), 120);
  assert.equal(clock.sample(123, 140, true), 2);
  assert.equal(clock.sample(523, 140.25, true), 0);
  assert.equal(clock.sample(2, 140.5, true), 0);
  assert.equal(clock.sample(2.25, 140.75, true), 0.25);
});

test('precision-limited media clocks recover time between consecutive samples', () => {
  const clock = new ListeningClock(0, 0, true);
  let total = 0;
  for (let tick = 1; tick <= 1200; tick++) {
    const elapsed = tick / 4;
    total += clock.sample(Math.floor(10 * elapsed) / 10, elapsed, true);
  }
  assert.equal(total, 300);
});
