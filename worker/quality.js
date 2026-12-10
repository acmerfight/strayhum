// Keep the column order stable for historical queries. No arbitrary client text.
const common = {
  build: /^(?:[a-f0-9]{12}|local)$/,
  id: /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/,
  catalog: ['cn', 'global'], tier: ['opener', 'pick', 'other'],
};
const connection = {
  ...common,
  entry: ['opening', 'anywhere', 'west', 'manual', 'share', 'resume', 'replacement', 'back', 'hedge', 'reconnect'],
  result: ['ok', 'lookup', 'media', 'timeout', 'blocked', 'offline', 'early', 'cancel'],
  first: ['main', 'backup'], winner: ['main', 'backup', 'none'],
  repeat: ['none', '15s', '60s', '180s', '600s'],
  firstError: ['none', 'offline', 'blocked', 'timeout', 'media'],
  elapsed: [0, 86400000], connected: [-1, 86400000], lookup: [-1, 86400000],
  lines: [0, 2], attempts: [0, 6], renewed: [0, 1],
};
const playback = {
  ...common, entry: ['play'], winner: ['main', 'backup'],
  result: ['window', 'handoff', 'stop', 'offline', 'error', 'ended', 'stall', 'rebuffer', 'silence'],
  observed: [0, 602000], stalled: [0, 602000], stops: [0, 602], total: [0, 2147483647],
};

function valid(row) {
  if (!row || typeof row !== 'object') return false;
  const schema = row.entry === 'play' ? playback : connection;
  if (Object.keys(row).length !== Object.keys(schema).length) return false;
  for (const [key, rule] of Object.entries(schema)) {
    const value = row[key];
    if (rule instanceof RegExp) {
      if (typeof value !== 'string' || !rule.test(value)) return false;
    } else if (typeof rule[0] === 'string') {
      if (!rule.includes(value)) return false;
    } else if (!Number.isSafeInteger(value) || value < rule[0] || value > rule[1]) return false;
  }
  return schema === playback ? row.stalled <= row.observed && row.observed <= row.total
    : row.connected <= row.elapsed && (row.result !== 'ok' || (row.winner !== 'none' && row.connected >= 0));
}

export async function quality(request, env, url) {
  const reply = status => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST' || url.search) return reply(404);
  const h = request.headers;
  if (h.get('Origin') !== url.origin || h.get('Content-Type') !== 'application/json') return reply(403);
  if (env.QUALITY_ENABLED !== 'on' || h.get('Sec-GPC') === '1') return reply(204);
  const size = Number(h.get('Content-Length'));
  if (!(size > 0 && size <= 1024) || h.has('Content-Encoding')) return reply(413);
  try {
    const { success } = await env.QUALITY_LIMIT.limit({ key: h.get('CF-Connecting-IP') || 'unknown' });
    if (!success) return reply(429);
    const row = await request.json().catch(() => null);
    if (!valid(row)) return reply(400);
    const { country, regionCode, asn } = request.cf ?? {};
    env.QUALITY.writeDataPoint({
      indexes: [row.id],
      blobs: [row.entry, row.result, row.catalog, row.tier, country || 'XX', regionCode || '',
        row.first || '', row.winner, row.repeat || '', row.firstError || '', row.build],
      doubles: [asn || 0, row.elapsed ?? 0, row.connected ?? -1, row.lookup ?? -1,
        row.lines ?? 0, row.attempts ?? 0, row.renewed ?? 0,
        row.observed ?? 0, row.stalled ?? 0, row.stops ?? 0, row.total ?? 0],
    });
    return reply(204);
  } catch {
    console.error('Playback reporting unavailable');
    return reply(503);
  }
}
