// Only bounded categories and counters leave this page. Never serialize player
// objects, errors, media addresses, or an identifier for the listener.
function post(row) {
  return fetch('/quality', {
    method: 'POST', mode: 'same-origin', credentials: 'omit', redirect: 'error',
    // WebKit sends Origin: null with no-referrer. Send only the site origin.
    referrerPolicy: 'origin', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...row, build: import.meta.env?.VITE_RELEASE || 'local' }),
  }).catch(() => {});
}

function reason(error) {
  if (navigator.onLine === false) return 'offline';
  if (error?.name === 'NotAllowedError') return 'blocked';
  if (error?.message === 'timeout' || error?.name === 'TimeoutError') return 'timeout';
  return 'media';
}

export function monitorPlayback(player, describe, send = post, now = () => performance.now()) {
  const failures = new Map();
  let batch, active;
  // A diagnostic failure must never escape into a player callback.
  function on(name, fn) {
    player.on(name, (...args) => {
      try { fn(...args); } catch { /* best effort */ }
    });
  }

  function finish(result) {
    if (!batch) return;
    const { row, started, kind } = batch;
    batch = null;
    if (kind === 'selection') {
      if (result === 'ok') failures.delete(row.id);
      else if (!['cancel', 'offline', 'blocked'].includes(result)) {
        failures.set(row.id, now());
        if (failures.size > 50) failures.delete(failures.keys().next().value);
      }
    }
    send({ ...row, result, elapsed: Math.round(now() - started) });
  }

  on('connecting', (token, station, entry, first) => {
    const started = now();
    const gap = started - failures.get(station.id);
    const repeat = ['manual', 'back'].includes(entry) && gap < 600000
      ? gap < 15000 ? '15s' : gap < 60000 ? '60s' : gap < 180000 ? '180s' : '600s'
      : 'none';
    const kind = ['hedge', 'reconnect'].includes(entry) ? entry : 'selection';
    batch = { token, started, first, kind, row: {
      id: station.id, ...describe(station.id), entry, repeat,
      first: first === station.url ? 'main' : 'backup', winner: 'none',
      lines: 0, attempts: 0, renewed: 0, lookup: -1, connected: -1, firstError: 'none',
    } };
  });
  on('line', (token, endpoint, lookup) => {
    if (batch?.token !== token) return;
    batch.row.lines++;
    if (lookup && batch.first === endpoint) batch.lookupStart = now();
  });
  on('resolved', (token, endpoint) => {
    if (batch?.token === token && batch.first === endpoint) batch.row.lookup = Math.round(now() - batch.lookupStart);
  });
  on('renew', token => { if (batch?.token === token) batch.row.renewed = 1; });
  on('attempt', token => { if (batch?.token === token) batch.row.attempts++; });
  on('attemptError', (token, error) => {
    if (batch?.token === token && batch.row.firstError === 'none') batch.row.firstError = reason(error);
  });
  on('failed', (token, error) => {
    if (batch?.token !== token) return;
    const failure = reason(error);
    finish(failure === 'media' && !batch.row.attempts ? 'lookup' : failure);
  });
  on('abandoned', token => { if (batch?.token === token) finish('cancel'); });
  on('connected', (token, c) => {
    if (batch?.token !== token) return;
    batch.connection = c;
    batch.row.connected = Math.round(now() - batch.started);
    batch.row.winner = c.endpoint === c.station.url ? 'main' : 'backup';
    if (batch.kind === 'hedge') {
      flush('handoff');
      begin(c);
      finish('ok');
    }
  });

  function begin(c) {
    active = { c, observed: 0, stalled: 0, stops: 0, frozen: false, total: 0, checkpoint: 60000 };
  }
  function flush(result) {
    if (!active) return;
    const { c, observed, stalled, stops, total } = active;
    active.observed = active.stalled = active.stops = 0;
    if (result !== 'window') active = null;
    else if (!observed) return;
    send({ id: c.station.id, ...describe(c.station.id), entry: 'play', result,
      winner: c.endpoint === c.station.url ? 'main' : 'backup',
      observed: Math.round(observed), stalled: Math.round(stalled), stops, total: Math.round(total) });
  }
  on('air', c => {
    begin(c);
    if (batch?.connection === c) finish('ok');
  });
  on('observation', (c, delta, interrupted, frozenMs) => {
    if (active?.c !== c) return;
    if (interrupted) { active.frozen = false; return; }
    active.observed += delta;
    active.total += delta;
    if (frozenMs >= 1000) {
      if (!active.frozen) active.stops++;
      active.stalled += active.frozen ? delta : Math.min(frozenMs, active.observed);
      active.frozen = true;
    } else active.frozen = false;
    if (active.total >= active.checkpoint) {
      active.checkpoint += 600000;
      flush('window');
    }
  });
  on('lost', (why, c) => {
    if (batch?.connection === c) finish('early');
    if (active?.c === c) flush(navigator.onLine === false ? 'offline' : why);
  });
  on('stopped', c => {
    if (batch?.connection === c) finish('cancel');
    if (active?.c === c) flush('stop');
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      try { flush('window'); } catch { /* a hidden page may already be terminating */ }
    }
  });
}
