import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tingStations } from '../src/radio-sources.js';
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

const station = { id: 'one', url: 'https://radio.test/main', backupUrl: 'https://radio.test/backup' };

function controlledPlayer(t, PlayerClass = Player) {
  const player = new PlayerClass();
  const elements = [];
  const original = globalThis.Audio;
  globalThis.Audio = class extends EventTarget {
    constructor() {
      super();
      elements.push(this);
    }
    play() { return Promise.resolve(); }
    pause() { this.paused = true; }
    removeAttribute(key) { delete this[key]; }
    load() { this.released = true; }
  };
  const node = () => ({
    gain: {}, connect(target) { return target; }, disconnect() { this.disconnected = true; },
  });
  player.ctx = Object.assign(new EventTarget(), {
    state: 'running', createMediaElementSource: node, createGain: node, createAnalyser: node,
  });
  t.after(() => {
    player.stop();
    if (original) globalThis.Audio = original;
    else delete globalThis.Audio;
  });
  return { player, elements };
}

async function controlledIOSPlayer(t) {
  // The platform is detected at module load. Keep the ordinary player tests on their original path.
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'iPhone' } });
  let IOSPlayer;
  try {
    ({ Player: IOSPlayer } = await import('../src/player.js?ios'));
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original);
    else delete globalThis.navigator;
  }
  t.mock.timers.enable({ apis: ['setTimeout'] });
  return controlledPlayer(t, IOSPlayer);
}

test('native HLS gets one bounded attempt on iOS, even without progress', async t => {
  const { player, elements } = await controlledIOSPlayer(t);
  const stream = { id: 'live', url: 'https://cdn.example.test/radio.M3U8?token=abc' };
  const attempts = t.mock.method(player, 'attempt');
  const slow = player.connect(stream);
  const [el] = elements;
  t.mock.timers.tick(7200);
  assert.equal(el.src, stream.url);
  el.dispatchEvent(new Event('playing'));
  assert.equal((await slow).el, el);
  assert.equal(attempts.mock.callCount(), 1);

  const silent = player.connect(stream);
  t.mock.timers.tick(10999);
  el.dispatchEvent(new Event('progress'));
  assert.equal(el.src, stream.url);
  t.mock.timers.tick(1);
  assert.equal(await silent, null);
  assert.equal(el.src, undefined);
  assert.equal(attempts.mock.callCount(), 2);

  const failed = player.connect(stream);
  el.dispatchEvent(new Event('error'));
  assert.equal(await failed, null);
  assert.equal(el.src, undefined);

  const cancelled = player.connect(stream);
  t.mock.timers.tick(7000);
  const other = { id: 'other', url: 'https://radio.test/live.aac?next=station.m3u8' };
  const next = player.connect(other);
  assert.equal(await cancelled, null);
  t.mock.timers.tick(6499);
  assert.equal(el.src, other.url);
  t.mock.timers.tick(1);
  assert.equal(await next, null);
  assert.equal(el.src, undefined);
  assert.equal(elements.length, 1);
  assert.equal(player.pending, null);
});

test('iOS applies the HLS budget after resolving a playlist and cancels on stop', async t => {
  const { sbsPowerApi } = await import('../src/station-playlists.js');
  const { player, elements } = await controlledIOSPlayer(t);
  const playlist = 'https://radiolive.sbs.co.kr/powerpc/powerfm.stream/playlist.m3u8?key=abc';
  t.mock.method(globalThis, 'fetch', async () => new Response(playlist));
  const connecting = player.connect({ id: 'lookup', url: sbsPowerApi });
  await new Promise(resolve => setImmediate(resolve));
  t.mock.timers.tick(10999);
  assert.equal(elements[0].src, playlist);
  player.stop();
  assert.equal(await connecting, null);
  assert.equal(elements[0].src, undefined);
  assert.equal(player.pending, null);
});

test('native HLS without MediaSource keeps one CORS request until its deadline', async t => {
  const { player, elements } = controlledPlayer(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const stream = { id: 'native', url: 'https://radio.test/live.m3u8' };
  const started = new Promise(resolve => player.on('attempt', resolve));
  const connecting = player.connect(stream);
  await started;
  assert.equal(elements[0].crossOrigin, 'anonymous');
  t.mock.timers.tick(10999);
  await Promise.resolve();
  assert.equal(elements[0].src, stream.url);
  t.mock.timers.tick(1);
  assert.equal(await connecting, null);
  assert.equal(elements.length, 1);
  assert.equal(elements[0].src, undefined);
});

test('native HLS shares its deadline with a late CORS fallback', async t => {
  const { player, elements } = controlledPlayer(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let elapsed = 0;
  t.mock.method(performance, 'now', () => elapsed);
  const started = new Promise(resolve => player.on('attempt', resolve));
  const stream = { id: 'fallback', url: 'https://radio.test/live.m3u8' };
  const connecting = player.connect(stream);
  await started;
  elapsed = 8000;
  t.mock.timers.tick(elapsed);
  elements[0].dispatchEvent(new Event('error'));
  await Promise.resolve();
  assert.equal(elements[1].crossOrigin, undefined);
  t.mock.timers.tick(2999);
  assert.equal(elements[1].src, stream.url);
  t.mock.timers.tick(1);
  assert.equal(await connecting, null);
  assert.equal(elements[1].src, undefined);
});

test('a delayed backup can win at 2.2s and becomes the next first choice', async t => {
  const { player, elements } = controlledPlayer(t);
  const connecting = player.connect(station);
  assert.deepEqual(elements.map(el => el.src), [station.url]);
  await new Promise(resolve => setTimeout(resolve, 2250));
  assert.deepEqual(elements.map(el => el.src), [station.url, station.backupUrl]);
  const [primary, backup] = elements;
  backup.dispatchEvent(new Event('playing'));
  assert.equal((await connecting).el, backup);
  assert.ok(primary.paused && primary.released && !primary.src);
  assert.equal(player.pending, null);
  const again = player.connect(station);
  assert.equal(elements[2].src, station.backupUrl);
  elements[2].dispatchEvent(new Event('playing'));
  assert.equal((await again).el, elements[2]);
  assert.equal(elements.length, 3);
});

test('stop cancels both in-flight routes and late events cannot restart them', async t => {
  const { player, elements } = controlledPlayer(t);
  const connecting = player.connect(station);
  await new Promise(resolve => setTimeout(resolve, 2250));
  assert.equal(elements.length, 2);
  const graphs = [...player.pending].map(c => c.graph);
  player.stop();
  for (const el of elements) {
    assert.ok(el.paused && el.released && !el.src);
    el.dispatchEvent(new Event('playing'));
  }
  for (const graph of graphs) assert.ok(Object.values(graph).every(node => node.disconnected));
  assert.equal(await connecting, null);
  assert.equal(player.current, null);
  assert.equal(player.pending, null);
  assert.equal(player.hints.size, 0);
});

test('native playback skips the failed CORS probe on a revisit to this route only', async t => {
  const { player, elements } = controlledPlayer(t);
  const connecting = player.connect(station);
  assert.equal(elements[0].crossOrigin, 'anonymous');
  elements[0].dispatchEvent(new Event('error'));
  await Promise.resolve();
  assert.equal(elements[1].crossOrigin, undefined);
  elements[1].dispatchEvent(new Event('playing'));
  const first = await connecting;
  const again = player.connect(station);
  assert.equal(elements[2].crossOrigin, undefined);
  elements[2].dispatchEvent(new Event('playing'));
  assert.equal((await again).el, elements[2]);
  const retry = player.connect(station, { retryFrom: first.endpoint });
  assert.equal(elements[3].src, station.backupUrl);
  assert.equal(elements[3].crossOrigin, 'anonymous');
  elements[3].dispatchEvent(new Event('playing'));
  assert.equal((await retry).el, elements[3]);
});

test('a healthy primary suppresses the alternate, even after stop and a new selection', async t => {
  const { player, elements } = controlledPlayer(t);
  const first = player.connect(station);
  elements[0].dispatchEvent(new Event('playing'));
  assert.equal((await first).el, elements[0]);
  const pending = player.connect(station);
  const other = player.connect({ id: 'other', url: 'https://radio.test/other' });
  elements[2].dispatchEvent(new Event('playing'));
  assert.equal(await pending, null);
  assert.equal((await other).el, elements[2]);
  assert.ok(elements[0].released && elements[1].released);
  assert.equal(elements.length, 3);
});

test('stop aborts a renewable playlist lookup before it can open media', async t => {
  const { sbsPowerApi } = await import('../src/station-playlists.js');
  const { player, elements } = controlledPlayer(t);
  let signal;
  t.mock.method(globalThis, 'fetch', (_, options) => {
    signal = options.signal;
    return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  });
  const connection = player.connect({ id: 'playlist', url: sbsPowerApi });
  player.stop();
  assert.ok(signal.aborted);
  assert.equal(await connection, null);
  assert.equal(elements.length, 0);
});

test('a buffering CORS stream keeps its bytes across the probe deadline', async t => {
  const { player, elements } = controlledPlayer(t);
  const connecting = player.connect({ id: station.id, url: station.url });
  elements[0].dispatchEvent(new Event('progress'));
  await new Promise(resolve => setTimeout(resolve, 4600));
  assert.equal(elements.length, 1);
  elements[0].dispatchEvent(new Event('playing'));
  const connection = await connecting;
  assert.equal(connection.cors, true);
  assert.equal(player.hints.size, 0);
});

test('slow landings ramp directly to full gain in one second', () => {
  const player = new Player();
  player.ctx = { currentTime: 10 };
  const points = [];
  const gain = {
    value: 0,
    cancelScheduledValues() {},
    setValueAtTime: (...point) => points.push(point),
    linearRampToValueAtTime: (...point) => points.push(point),
  };
  player.current = { el: { currentTime: 0 }, graph: { fade: { gain } } };
  player.fadeIn(1, { quick: true });
  assert.deepEqual(points, [[0, 10], [1, 11]]);
});

test('stopping fades audible audio and cancels a switch queued during the fade', async t => {
  const { player, elements } = controlledPlayer(t);
  const first = player.connect(station);
  elements[0].dispatchEvent(new Event('playing'));
  const c = await first;
  player.ctx.currentTime = 10;
  const points = [];
  c.graph.fade.gain = {
    value: 0.7,
    cancelScheduledValues() {},
    setValueAtTime: (...point) => points.push(point),
    linearRampToValueAtTime: (...point) => points.push(point),
  };
  const switching = player.connect({ id: 'other', url: 'https://radio.test/other' });
  assert.equal(player.current, null);
  assert.ok(c.listen.signal.aborted);
  assert.deepEqual(points, [[0.7, 10], [0, 10.06]]);
  assert.ok(!c.el.released);
  player.stop();
  assert.equal(await switching, null);
  assert.ok(c.el.released && c.graph.source.disconnected);
  assert.equal(elements.length, 1);
});

test('only an unusable cloud manifest gets one fresh lookup, never an access denial', async t => {
  const station = tingStations[0];
  const { player, elements } = controlledPlayer(t);
  const stream = 'https://ytcast.radio.cn' + station.path + '?key=test&time=';
  let status, requests, same;
  t.mock.method(globalThis, 'fetch', async () => {
    requests++;
    return Response.json({ status: 1, data: { ID: station.post,
      streams: [{ type: 'm3u8', url: stream + (same ? 1 : requests) }] } });
  });
  class FakeHls {
    static Events = { ERROR: 'error' };
    static ErrorDetails = { MANIFEST_LOAD_ERROR: 'load', LEVEL_EMPTY_ERROR: 'empty', MANIFEST_PARSING_ERROR: 'parse' };
    on(_, handler) { this.error = handler; }
    loadSource() {}
    attachMedia() {
      queueMicrotask(() => this.error('error', {
        fatal: true, details: status === 200 ? 'empty' : 'load', response: { code: status },
      }));
    }
    destroy() {}
  }
  // Node lacks MediaSource. Supply the same HLS implementation for the
  // browser's CORS decision and for both initial and renewed attachments.
  const openMedia = player.openMedia.bind(player);
  t.mock.method(player, 'openMedia', (url, endpoint, station, token) =>
    openMedia(url, endpoint, station, token, FakeHls));
  const attempt = player.attempt.bind(player);
  t.mock.method(player, 'attempt', (url, cors, token, options) =>
    attempt(url, cors, token, { ...options, Hls: FakeHls }));
  for (const [code, repeat, lookups, opened] of [
    [410, false, 2, 2], [200, false, 2, 2], [410, true, 2, 1], [403, false, 1, 1], [401, false, 1, 1],
  ]) {
    status = code;
    same = repeat;
    requests = 0;
    elements.length = 0;
    assert.equal(await player.connect({ id: station.id, url: station.url }), null);
    assert.equal(requests, lookups);
    assert.equal(elements.length, opened);
    assert.ok(elements.every(el => el.released));
    assert.equal(player.pending, null);
  }
});

test('quality observes a real fallback once and never treats a superseded selection as a failed stream', async t => {
  const { monitorPlayback } = await import('../src/quality.js');
  const { player, elements } = controlledPlayer(t);
  globalThis.document = new EventTarget();
  t.after(() => { delete globalThis.document; });
  const rows = [];
  monitorPlayback(player, () => ({}), row => rows.push(row));
  const primary = { id: station.id, url: station.url };
  const first = player.connect(primary);
  elements[0].dispatchEvent(new Event('error'));
  await Promise.resolve();
  elements[1].dispatchEvent(new Event('playing'));
  await first;
  assert.equal(rows.length, 0);
  player.canSetVolume = false;
  player.fadeIn();
  const second = player.connect(primary);
  player.stop();
  await second;
  assert.deepEqual(rows.map(r => r.result), ['ok', 'stop', 'cancel']);
  assert.equal(rows[0].attempts, 2);
  assert.equal(rows[0].firstError, 'media');
  assert.equal(rows[2].attempts, 1);
});
