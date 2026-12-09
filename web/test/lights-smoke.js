import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCatalog } from '../cn-catalog.js';
import { listeningCatalog } from '../src/region.js';

// The lights are drawn while the directory is still on its way. A touch on the
// record turns it at once, and light i plays the directory's station i.
// Keep all regional indices and coordinates. Give each light a unique WAV
// endpoint so a station needing JSON resolution or HLS never receives WAV as JSON.
const catalog = JSON.parse(buildCatalog());
const urlColumn = catalog.fields.indexOf('url');
const idColumn = catalog.fields.indexOf('id');
for (const row of catalog.rows) row[urlColumn] = 'https://audio.example.test/' + row[idColumn] + '.wav';
for (const id of Object.keys(catalog.cnSources ?? {})) catalog.cnSources[id] = 'https://audio.example.test/cn/' + id + '.wav';
const body = JSON.stringify(catalog);
const { openers } = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
const tone = readFileSync(new URL('./fixtures/tone.wav', import.meta.url));

function watchRecord() {
  const seen = (window.__lights = { drawn: false, playing: -1 });
  const gl = WebGL2RenderingContext.prototype;
  const draw = gl.drawArrays;
  gl.drawArrays = function (mode, first, count) {
    if (mode === this.POINTS && count > 1000) seen.drawn = true;
    return draw.apply(this, arguments);
  };
  const locate = gl.getUniformLocation;
  const send = gl.uniform1f;
  const playing = new WeakSet();
  gl.getUniformLocation = function (program, name) {
    const location = locate.call(this, program, name);
    if (location && name === 'uPlaying') playing.add(location);
    return location;
  };
  gl.uniform1f = function (location, value) {
    if (playing.has(location)) seen.playing = value;
    return send.call(this, location, value);
  };
}

export async function verifyLights(browser, base) {
  for (const region of ['global', 'cn']) {
    const { stations } = listeningCatalog(catalog, openers, { edgeRegion: region });
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
    try {
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(watchRecord);
      // Serve the region hint from HTML and hold even the catalog headers.
      await page.route(base, async route => {
        const home = await route.fetch();
        const html = (await home.text()).replace('data-edge-region=""', `data-edge-region="${region}"`);
        await route.fulfill({ response: home, body: html });
      });
      let hold;
      const pendingCatalog = new Promise(resolve => { hold = resolve; });
      await page.route('**/stations.json', route => { hold(route); });
      const lightsRequests = [];
      page.on('request', request => { if (request.url().includes('/lights-')) lightsRequests.push(request.url()); });
      const requested = [];
      await page.route(u => u.protocol === 'https:' && !u.href.includes('/lights-'), route => {
        requested.push(route.request().url());
        return route.fulfill({ status: 200, contentType: 'audio/wav', body: tone });
      });
      await page.goto(base, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.__lights.drawn, null, { timeout: 30000 });
      assert.equal(await page.locator('body.ready').count(), 0, 'lights before the directory');

      // Hovering a light before the directory names nothing.
      const box = await page.locator('canvas#record').boundingBox();
      const at = { x: box.x + box.width * 0.42, y: box.y + box.height * 0.38 };
      await page.mouse.move(at.x, at.y);
      await page.waitForTimeout(200);
      assert.equal(await page.locator('#caption').isHidden(), true);

      // A touch turns the record toward a light at once; no stream is asked for yet.
      await page.mouse.click(at.x, at.y);
      await page.waitForFunction(() => window.__lights.playing >= 0, null, { timeout: 10000 });
      const light = await page.evaluate(() => window.__lights.playing);
      await page.waitForTimeout(300);
      assert.deepEqual(requested, [], 'the stream waits for the directory');

      const route = await pendingCatalog;
      await route.fulfill({ contentType: 'application/json', body, headers: { 'X-Strayhum-Region': region } });
      const station = stations[light];
      assert.ok(station, 'the touched light is a listed station');
      await page.waitForFunction(id => location.pathname === '/s/' + encodeURIComponent(id), station.id, { timeout: 30000 });
      assert.equal(requested.length, 1);
      assert.equal(requested[0], station.url);
      await page.locator('body.ready').waitFor();
      assert.equal(await page.evaluate(() => window.__lights.playing), light, 'the directory took over the drawn lights');
      assert.equal(lightsRequests.length, 1, 'the announced lights and the page share one download');
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('Lights before the directory: drawn, touched, turned and played in both regions.');
}

// Lights that arrive after the directory are not drawn again: the directory
// has already put every station on the record.
export async function verifyLateLights(browser, base) {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 } });
  try {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      const seen = (window.__uploads = { large: 0 });
      const gl = WebGL2RenderingContext.prototype;
      const upload = gl.bufferData;
      gl.bufferData = function (target, data) {
        if (data?.byteLength > 1e6) seen.large++;
        return upload.apply(this, arguments);
      };
    });
    let hold;
    const pendingLights = new Promise(resolve => { hold = resolve; });
    await page.route('**/assets/lights-*.json', route => { hold(route); });
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('body.ready').waitFor({ timeout: 30000 });
    await page.waitForFunction(() => window.__uploads.large > 0, null, { timeout: 30000 });
    const drawn = await page.evaluate(() => window.__uploads.large);
    await (await pendingLights).continue();
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.__uploads.large), drawn, 'late lights leave the record as the directory drew it');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  console.log('Lights after the directory: the record keeps the directory\'s lights.');
}
