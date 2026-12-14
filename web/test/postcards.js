// Exercise the Worker routes as a crawler (without page JavaScript) and as a recipient.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { buildCatalog } from '../cn-catalog.js';
import { stationLabel } from '../src/station-label.js';
import { regionName } from '../src/find.js';

const origin = new URL(process.argv[2]).origin;
const site = 'https://strayhum.com';
const catalog = JSON.parse(buildCatalog());
const stations = catalog.rows.map(row => Object.fromEntries(catalog.fields.map((field, i) => [field, row[i]])));
const editorial = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
const meuh = stations.find(s => s.name === 'Radio Meuh');
const ordinary = stations.find(s => s.name.includes('"') && !catalog.picks.includes(s.id));
const southern = stations.find(s => s.lat < -30 && catalog.notes[s.id]);
const withheldId = editorial.picks.find(p => p.note === '' && catalog.picks.includes(p.id))?.id;
const formatted = stations.find(s => stationLabel(s) !== s.name && s !== ordinary && s !== southern);
const examples = [null, meuh, southern, ordinary, formatted];
if (withheldId) examples.push(stations.find(s => s.id === withheldId));
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const crawler = await browser.newContext({ javaScriptEnabled: false, userAgent: 'Twitterbot/1.0' });
  const page = await crawler.newPage();
  const images = new Set();
  for (const station of examples) {
    const path = station ? '/s/' + station.id : '/';
    const response = await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('link[rel=manifest]').getAttribute('href'), '/manifest.webmanifest');
    assert.match(await page.locator('html').getAttribute('data-edge-region'), /^(global|cn)$/);
    assert.equal(response.headers()['cache-control'], 'private, no-cache');
    const meta = key => page.locator('meta[property="og:' + key + '"]').getAttribute('content');
    assert.equal(await meta('url'), site + path);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), site + path);
    assert.equal(await page.locator('meta[name="twitter:card"]').getAttribute('content'), 'summary_large_image');
    assert.equal(await meta('image:width'), '1600');
    assert.equal(await meta('image:height'), '840');
    const image = new URL(await meta('image'));
    assert.equal(image.origin, site);
    if (station) {
      const place = station.city || regionName(station.cc), title = place + ' — ' + stationLabel(station);
      assert.equal(await meta('title'), title);
      assert.equal(await page.title(), title);
      const description = catalog.notes[station.id] ?? 'Live music radio, on one record of light.';
      assert.equal(await meta('description'), description);
      assert.equal(await page.locator('meta[name="description"]').getAttribute('content'), description);
      assert.equal(await page.locator('#intro .hero').textContent(), place);
      assert.equal(await page.locator('#intro .sub').textContent(), stationLabel(station));
      assert.equal(await page.locator('#intro').getAttribute('data-longitude'), String(station.lon));
      assert.equal(image.pathname, '/og/' + station.id + '.png');
    }
    const target = origin + image.pathname + image.search;
    const png = await page.request.get(target);
    assert.equal(png.status(), 200);
    assert.equal(png.headers()['content-type'], 'image/png');
    const bytes = await png.body();
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1600, 840]);
    assert.equal(bytes[25], 2);
    // Decode the complete image; a valid header alone says nothing about damaged pixels.
    const href = 'data:image/png;base64,' + bytes.toString('base64');
    await page.evaluate(async src => { const img = new Image(); img.src = src; await img.decode(); }, href);
    if (station) {
      assert.match(png.headers()['cache-control'], /immutable/);
      const check = await page.request.get(target, { headers: { 'If-None-Match': png.headers().etag } });
      assert.equal(check.status(), 304);
    }
    images.add(href);
  }
  assert.equal(images.size, examples.length);
  const manifestResponse = await page.request.get(origin + '/manifest.webmanifest');
  assert.equal(manifestResponse.status(), 200);
  const manifest = await manifestResponse.json();
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(icon => icon.sizes === size + 'x' + size);
    const response = await page.request.get(new URL(icon.src, origin).href);
    assert.equal(response.headers()['content-type'], 'image/png');
    const bytes = await response.body();
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [size, size]);
  }
  for (const prefix of ['/s/', '/og/']) {
    const suffix = prefix === '/og/' ? '.png' : '';
    assert.equal((await page.request.get(origin + prefix + '00000000-0000-0000-0000-000000000000' + suffix)).status(), 404);
  }
  await crawler.close();

  // The homepage can play an embedded opener even if the directory never sends headers.
  const early = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    const opener = stations.find(s => s.name === 'EthiOldies');
    const { openers } = editorial;
    await early.addInitScript(ids => sessionStorage.setItem('strayhum.anywhereHistory', JSON.stringify(ids)),
      openers.filter(id => id !== opener.id));
    await early.route('**/stations.json', () => {});
    await early.route(opener.url, route => route.fulfill({ contentType: 'audio/wav',
      headers: { 'Access-Control-Allow-Origin': '*' }, body: readFileSync(new URL('./fixtures/tone.wav', import.meta.url)) }));
    await early.goto(origin, { waitUntil: 'domcontentloaded' });
    await early.locator('#drop').click();
    await early.waitForURL('**/s/' + opener.id, { waitUntil: 'commit' });
    assert.equal(await early.locator('body.ready').count(), 0);
  } finally { await early.close(); }

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', permissions: ['clipboard-read', 'clipboard-write'] });
  const listener = await phone.newPage();
  const tone = readFileSync(new URL('./fixtures/tone.wav', import.meta.url));
  const urls = new Set([meuh.url, catalog.cnSources?.[meuh.id]]);
  const attempts = [];
  await listener.route(url => urls.has(url.href), route => {
    attempts.push(route.request().url());
    return route.fulfill({ contentType: 'audio/wav', headers: { 'Access-Control-Allow-Origin': '*' }, body: tone });
  });
  const path = '/s/' + meuh.id;
  const directory = listener.waitForResponse(r => new URL(r.url()).pathname === '/stations.json');
  const land = listener.waitForResponse(r => /^\/assets\/land-[\w-]+\.webp$/.test(new URL(r.url()).pathname));
  await listener.goto(origin + path);
  assert.equal(Object.hasOwn(await (await directory).json(), 'notes'), false);
  const mask = await land;
  assert.equal(mask.status(), 200);
  assert.equal(mask.headers()['content-type'], 'image/webp');
  assert.match(mask.headers()['cache-control'], /immutable/);
  await listener.locator('body.ready').waitFor();
  assert.deepEqual(attempts, []);
  await listener.locator('#drop').click();
  await listener.locator('#now:not(.arriving) #now-station').getByText(meuh.name, { exact: true }).waitFor();
  assert.equal(listener.url(), origin + path);
  assert.equal(await listener.locator('#status').textContent(), '');
  const label = listener.locator('#now-station');
  assert.deepEqual(await label.evaluate(el => [el.tagName, getComputedStyle(el).textDecorationLine]), ['SPAN', 'none']);
  await listener.locator('#toggle').tap();
  const link = listener.locator('#station-link');
  await listener.evaluate(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: async data => {
      window.sharedStation = data;
      if (window.shareError) throw new DOMException('Share failed', window.shareError);
    } });
  });
  await link.click();
  assert.deepEqual(await listener.evaluate(() => window.sharedStation), { title: meuh.name, url: origin + path });
  await listener.evaluate(() => { window.shareError = 'AbortError'; });
  await link.click();
  assert.equal(await link.textContent(), 'Link');
  await listener.evaluate(() => { window.shareError = 'NotAllowedError'; });
  await link.click();
  await listener.getByRole('button', { name: 'Share station link' }).getByText('Copied').waitFor();
  assert.equal(await listener.evaluate(() => navigator.clipboard.readText()), origin + path);
  await listener.locator('#station-link').getByText('Link', { exact: true }).waitFor();
  console.log('Crawler metadata, decoded prints, cache validation, unknown IDs and mobile station sharing passed.');
} finally { await browser.close(); }
