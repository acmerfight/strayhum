import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Player } from '../src/player.js';
import { monitorPlayback } from '../src/quality.js';
import worker from '../../worker/index.js';

const station = { id: '01234567-89ab-cdef-0123-456789abcdef', url: 'https://radio.test/?secret=a', backupUrl: 'https://alt.test/' };
const describe = () => ({ catalog: 'cn', tier: 'pick' });
const origin = 'https://strayhum.com';

function setup(t, send) {
  const player = new Player();
  const rows = [];
  let time = 0;
  globalThis.document = new EventTarget();
  t.after(() => { delete globalThis.document; });
  monitorPlayback(player, describe, send ?? (row => rows.push(row)), () => time);
  const token = {};
  const emit = player.emit.bind(player);
  const c = { station, endpoint: station.url };
  function start(entry = 'manual') {
    emit('connecting', token, station, entry, station.url);
    emit('line', token, station.url, true);
  }
  start();
  return { emit, rows, token, c, start, advance: n => { time += n; } };
}

function ingest(row, options = {}) {
  const body = JSON.stringify({ build: '0123456789ab', ...row });
  const request = new Request(origin + '/quality', {
    method: 'POST', body, headers: { Origin: origin, 'Content-Type': 'application/json',
      'Content-Length': String(Buffer.byteLength(body)), 'CF-Connecting-IP': '192.0.2.1', ...options.headers },
  });
  request.cf = { country: 'JP', regionCode: '13', asn: 64500 };
  return worker.fetch(request, { QUALITY_ENABLED: 'on', QUALITY_LIMIT: { limit: async () => ({ success: true }) },
    QUALITY: { writeDataPoint: point => options.points.push(point) }, ...options.env });
}

test('first failure, manual retry, backup race and the time until reveal are distinct', async t => {
  const { emit, rows, token, c, start, advance } = setup(t);
  advance(200);
  emit('failed', token, new Error(station.url));
  emit('abandoned', token);
  advance(63000);
  start();
  advance(400);
  emit('resolved', token, station.url);
  emit('attempt', token);
  advance(1800);
  emit('line', token, station.backupUrl, false);
  emit('attempt', token);
  c.endpoint = station.backupUrl;
  advance(100);
  emit('connected', token, c);
  assert.equal(rows.length, 1);
  advance(150);
  emit('air', c);
  assert.equal(rows[0].result, 'lookup');
  assert.deepEqual(rows[1], { ...describe(), id: station.id, entry: 'manual', repeat: '180s', lines: 2,
    attempts: 2, first: 'main', winner: 'backup', connected: 2300, lookup: 400, elapsed: 2450,
    firstError: 'none', result: 'ok', renewed: 0 });
  const points = [];
  for (const row of rows) assert.equal((await ingest(row, { points })).status, 204);
  assert.deepEqual(points[1].blobs.slice(2, 6), ['cn', 'pick', 'JP', '13']);
  assert.equal(points[1].doubles[0], 64500);
  assert.doesNotMatch(JSON.stringify(points), /secret|192\.0|radio\.test/);
});

test('cancellation, pre-reveal loss and recovery do not inflate starts', t => {
  const { emit, rows, token, c, start } = setup(t);
  emit('abandoned', token);
  start();
  emit('connected', token, c);
  emit('lost', 'ended', c);
  start('reconnect');
  emit('connected', token, c);
  emit('air', c);
  assert.deepEqual(rows.map(r => [r.entry, r.result]), [['manual', 'cancel'], ['manual', 'early'], ['reconnect', 'ok']]);
});

test('observation gaps are excluded, stalls count once, windows never double count', async t => {
  const { emit, rows, token, c } = setup(t);
  emit('connected', token, c);
  emit('air', c);
  emit('observation', c, 50000, true, 50000);
  for (let i = 1; i <= 240; i++) emit('observation', c, 250, false, i <= 6 ? i * 250 : 0);
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  emit('observation', c, 250, false, 0);
  emit('lost', 'ended', c);
  emit('stopped', c);
  assert.deepEqual(rows.slice(1).map(r => [r.result, r.observed, r.stops, r.stalled]),
    [['window', 60000, 1, 1500], ['ended', 250, 0, 0]]);
  for (const row of rows) assert.equal((await ingest(row, { points: [] })).status, 204);
});

test('reporting failures cannot stop playback callbacks', t => {
  const { emit, token, c } = setup(t, () => { throw new Error('collector down'); });
  emit('connected', token, c);
  emit('air', c);
  emit('stopped', c);
});

test('collector rejects forged fields and over-limit requests and honors opt-out', async t => {
  const { emit, token, rows } = setup(t);
  emit('abandoned', token);
  const [row] = rows;
  const points = [];
  for (const patch of [{ ip: 'x' }, { id: 'x' }, { elapsed: -1 }, { entry: 'remote' }, { lines: 3 }]) {
    assert.equal((await ingest({ ...row, ...patch }, { points })).status, 400);
  }
  for (const [headers, status] of [[{ Origin: 'https://elsewhere.test' }, 403], [{ 'Content-Length': '2000' }, 413],
    [{ 'Sec-GPC': '1' }, 204], [{ 'Content-Type': 'text/plain' }, 403]]) {
    assert.equal((await ingest(row, { points, headers })).status, status);
  }
  assert.equal((await ingest(row, { points, env: { QUALITY_ENABLED: 'off' } })).status, 204);
  assert.equal((await ingest(row, { points, env: { QUALITY_LIMIT: { limit: () => ({ success: false }) } } })).status, 429);
  assert.deepEqual(points, []);
});
