// Both directories must match the reviewed CDN path. Only the first-party
// directory may return an HTTP spelling, which we upgrade before any request.
export function verifiedPlaylist(value, path, { upgradeHttp = false } = {}) {
  if (typeof value !== 'string') return null;
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== 'https:' && !(upgradeHttp && url.protocol === 'http:')) return null;
  if (url.hostname !== 'ytcast.radio.cn' || url.port || url.username || url.password ||
      url.hash || url.pathname !== path) return null;
  for (const field of ['key', 'time']) {
    const values = url.searchParams.getAll(field);
    if (values.length !== 1 || !values[0]) return null;
  }
  url.protocol = 'https:';
  return url;
}
