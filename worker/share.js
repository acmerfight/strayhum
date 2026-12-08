import { printCard } from './postcard.js';

const SITE = 'https://strayhum.com';
const ID = '[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
const PAGE = new RegExp('^/s/(' + ID + ')$');
const IMAGE = new RegExp('^/og/(' + ID + ')\\.png$');
const DESCRIPTION = 'Live music radio, on one record of light.';
const sheets = new Map();
let stock, geography;

async function asset(env, name, headers) {
  const response = await env.ASSETS.fetch(new Request(SITE + '/prints/' + name, { headers }));
  if (!response.ok) throw Error('Missing postcard sheet');
  return response;
}
async function stationFor(env, id) {
  const prefix = id.slice(0, 2);
  if (!sheets.has(prefix)) {
    const response = await env.ASSETS.fetch(SITE + '/prints/' + prefix + '.json');
    if (response.status === 404) return;
    if (!response.ok) throw Error('Missing postcard index');
    const sheet = await response.json();
    if (sheets.size >= 16) sheets.delete(sheets.keys().next().value);
    sheets.set(prefix, sheet);
  }
  return sheets.get(prefix)[id];
}

function stationPage(home, station, id) {
  const { place, name, note, version } = station;
  const title = place + ' — ' + name;
  const url = SITE + '/s/' + id, image = SITE + '/og/' + id + '.png?v=' + version;
  const alt = place + ' · ' + name + ', pressed onto the record of light.';
  const description = note || DESCRIPTION;
  const rewriter = new HTMLRewriter();
  const content = (selector, value) => rewriter.on(selector, { element(el) { el.setInnerContent(value); } });
  const attribute = (selector, key, value) => rewriter.on(selector, { element(el) { el.setAttribute(key, value); } });
  content('title', title);
  attribute('link[rel="canonical"]', 'href', url);
  for (const [selector, value] of [
    ['meta[property="og:url"]', url], ['meta[property="og:title"]', title],
    ['meta[property="og:description"]', description], ['meta[name="description"]', description],
    ['meta[property="og:image"]', image], ['meta[property="og:image:alt"]', alt],
  ]) attribute(selector, 'content', value);
  content('#intro .hero', place); content('#intro .sub', name);
  attribute('#intro', 'class', 'intro shared-intro');
  if (note) {
    content('#share-note', note);
    rewriter.on('#share-note', { element(el) { el.removeAttribute('hidden'); } });
  }
  // These validators belong to the unmodified home document.
  const response = new Response(home.body, home);
  for (const key of ['ETag', 'Last-Modified', 'Content-Length']) response.headers.delete(key);
  response.headers.set('Cache-Control', 'no-cache');
  return rewriter.transform(response);
}

async function stationImage(env, ctx, request, url, station, id) {
  const canonical = new URL('/og/' + id + '.png?v=' + station.version, SITE);
  const version = url.searchParams.get('v');
  if (version !== null && version !== station.version) {
    return new Response(null, { status: 302, headers: { Location: canonical.href, 'Cache-Control': 'no-cache' } });
  }
  const ttl = version ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
  const headers = { 'Content-Type': 'image/png', 'Cache-Control': ttl, 'ETag': '"' + station.version + '"',
    'X-Content-Type-Options': 'nosniff' };
  if (request.headers.get('If-None-Match') === headers.ETag) return new Response(null, { status: 304, headers });
  if (request.method === 'HEAD') return new Response(null, { headers });
  const cache = caches.default, key = new Request(canonical);
  const cached = await cache.match(key);
  if (cached) return new Response(cached.body, { headers });
  const [paper, land, sheet] = await Promise.all([
    stock || asset(env, 'stock.bin').then(r => r.bytes()),
    geography || asset(env, 'geography.bin').then(r => r.bytes()),
    asset(env, id.slice(0, 2) + '.bin', { Range: `bytes=${station.offset}-${station.offset + station.size - 1}` }),
  ]);
  stock = paper; geography = land;
  const compressed = sheet.status === 206 ? sheet.body :
    new Blob([(await sheet.bytes()).subarray(station.offset, station.offset + station.size)]).stream();
  const label = await new Response(compressed.pipeThrough(new DecompressionStream('deflate'))).bytes();
  const png = await printCard(paper, land, label, station);
  const response = new Response(png, { headers });
  const entry = new Response(png, { headers: { ...headers, 'Cache-Control': 'public, max-age=31536000, immutable' } });
  ctx.waitUntil(cache.put(key, entry));
  return response;
}

export async function share(request, env, ctx, url) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const page = PAGE.exec(url.pathname);
  const id = (page || IMAGE.exec(url.pathname))?.[1];
  const station = id && await stationFor(env, id);
  if (!station) return new Response('Station not found.', { status: 404, headers: { 'Cache-Control': 'public, max-age=300' } });
  if (!page) return stationImage(env, ctx, request, url, station, id);
  const home = await env.ASSETS.fetch(SITE + '/');
  if (!home.ok) return home;
  const html = stationPage(home, station, id);
  if (request.method === 'HEAD') return new Response(null, { headers: html.headers });
  return html;
}
