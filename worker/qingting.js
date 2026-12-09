// Two fixed mainland trial routes. Serving a route does not select it in the catalog.
export const qingting = [
  { id: '2a196f5e-1a14-4f97-b1e3-c4b67d092cfe', channel: '1260', hash: 'ec35442b46' },
  { id: '5b9133a9-2fc6-4b96-ab0f-a6338a7938ad', channel: '274', hash: '0d9010783d' },
].map(({ id, channel, hash }) => ({
  id, channel, upstream: `https://ls.qingting.fm/live/${channel}.m3u8`,
  url: `https://strayhum.com/live/radio/${id}-${hash}/index.m3u8`,
}));

const segment = /^\d{8}\/\d{2}\/\d{4}-\d{3}-\d{1,12}\.aac$/;
const tag = /^#(?:EXTM3U|EXT-X-VERSION:\d+|EXT-X-ALLOW-CACHE:(?:YES|NO)|EXT-X-MEDIA-SEQUENCE:\d+|EXT-X-TARGETDURATION:\d+|EXTINF:\d+(?:\.\d+)?,[\w ]*)$/;

// Accept only the clear AAC media playlist we verified. Never forward an
// upstream URL, arbitrary URI-bearing tag, key or cross-channel segment.
function playlist(text, prefix) {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== '#EXTM3U') return null;
  let count = 0, pending = false;
  for (const [i, line] of lines.entries()) {
    if (!line) continue;
    if (pending) {
      const path = line.startsWith('https:') ? line.slice(6) : line;
      if (!path.startsWith(prefix) || !segment.test(path.slice(prefix.length))) return null;
      lines[i] = path.slice(prefix.length);
      count++;
      pending = false;
    } else {
      if (!tag.test(line)) return null;
      pending = line.startsWith('#EXTINF:');
    }
  }
  return count && !pending ? lines.join('\n') : null;
}

async function boundedBody(response, limit) {
  const reader = response.body.getReader();
  const bytes = new Uint8Array(limit);
  let used = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return bytes.subarray(0, used);
    if (used + value.length > limit) {
      await reader.cancel();
      throw new Error('oversized upstream response');
    }
    bytes.set(value, used);
    used += value.length;
  }
}

export async function qingtingResponse(source, file, fetchOrigin, signal, headers, head) {
  const manifest = file === 'index.m3u8';
  if (!manifest && !segment.test(file)) return new Response(null, { status: 404, headers });
  const prefix = `//ls-hw-ot.qtfm.cn/live/${source.channel}/64k/`;
  const upstream = manifest ? source.upstream : 'https:' + prefix + file;
  const response = await fetchOrigin(upstream, {
    redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
    cf: { cacheTtl: 0 },
  });
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel();
    throw new Error('upstream unavailable');
  }
  const bytes = await boundedBody(response, manifest ? 16384 : 262144);
  const body = manifest ? playlist(new TextDecoder().decode(bytes), prefix) : bytes;
  if (!body || (!manifest && (bytes.length < 7 || bytes[0] !== 0xff || (bytes[1] & 0xf6) !== 0xf0))) {
    throw new Error('invalid Qingting media');
  }
  return new Response(head ? null : body, {
    headers: { ...headers, 'Content-Type': manifest ? 'application/vnd.apple.mpegurl' : 'audio/aac' },
  });
}
