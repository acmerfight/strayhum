import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Player } from '../src/player.js';

test('normal drops bring the programme in early and reconnections keep their shorter ramp', () => {
  const player = new Player();
  player.ctx = { currentTime: 10 };
  const points = [];
  const gain = {
    cancelScheduledValues() {},
    setValueAtTime: (...point) => points.push(point),
    exponentialRampToValueAtTime: (...point) => points.push(point),
  };
  player.current = { el: { currentTime: 0 }, graph: { fade: { gain } } };
  player.fadeIn();
  assert.deepEqual(points.splice(0), [[0.0001, 10], [0.05, 10.48], [1, 12.4]]);
  player.fadeIn(1.6, { recovery: true });
  assert.deepEqual(points, [[0.0001, 10], [1, 11.6]]);
});

test('stop cancels an unresolved connection even before any station is current', async () => {
  const original = globalThis.Audio;
  const el = new EventTarget();
  let loaded = 0;
  el.pause = () => {};
  el.load = () => loaded++;
  el.removeAttribute = key => delete el[key];
  el.play = () => Promise.resolve();
  globalThis.Audio = class { constructor() { return el; } };
  try {
    const player = new Player();
    const token = player.token = {};
    const pending = player.attempt('https://radio.example/stream', false, token);
    player.stop();
    await assert.rejects(pending, /superseded/);
    assert.equal(el.src, undefined);
    assert.equal(loaded, 1);
    assert.equal(player.pending, null);
    el.dispatchEvent(new Event('playing'));
    assert.equal(player.current, null);
  } finally {
    if (original) globalThis.Audio = original;
    else delete globalThis.Audio;
  }
});
