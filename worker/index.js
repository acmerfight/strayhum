// Put the routing hint on the catalog request the player already makes.
export default {
  async fetch(request, env) {
    const asset = await env.ASSETS.fetch(request);
    if (new URL(request.url).pathname !== '/stations.json') return asset;
    const response = new Response(asset.body, asset);
    response.headers.set('X-Strayhum-Region', env.CN_AUTOMATIC === 'on' && request.cf?.country === 'CN' ? 'cn' : 'global');
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  },
};
