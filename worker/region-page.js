// The asset is shared. The HTML sent to the listener belongs to this edge region.
export function regionalPage(home, region, method, rewriter = new HTMLRewriter()) {
  const headers = new Headers(home.headers);
  for (const key of ['ETag', 'Last-Modified', 'Content-Length', 'Accept-Ranges']) headers.delete(key);
  headers.set('Cache-Control', 'private, no-cache');
  if (method === 'HEAD') return new Response(null, { headers });
  rewriter.on('html', { element(el) { el.setAttribute('data-edge-region', region); } });
  return rewriter.transform(new Response(home.body, { headers }));
}
