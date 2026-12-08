import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { buildCatalog } from '../cn-catalog.js';
import { listeningCatalog } from '../src/region.js';

// The lights are drawn while the directory is still on its way. A touch on the
// record turns it at once, and light i plays the directory's station i.
const body = buildCatalog();
const catalog = JSON.parse(body);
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
      // As on a slow network: the headers (and the region) arrive at once, the directory itself later.
      let release;
      const held = new Promise(resolve => (release = resolve));
      const directory = createServer(async (_request, response) => {
        response.writeHead(200, { 'Content-Type': 'application/json', 'X-Strayhum-Region': region });
        response.flushHeaders();
        await held;
        response.end(body);
      });
      await new Promise(resolve => directory.listen(0, '127.0.0.1', resolve));
      page.once('close', () => directory.close());
      await page.route('**/stations.json', route =>
        route.continue({ url: `http://127.0.0.1:${directory.address().port}/stations.json` }));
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

      release();
      const station = stations[light];
      assert.ok(station, 'the touched light is a listed station');
      await page.waitForFunction(id => location.pathname === '/s/' + encodeURIComponent(id), station.id, { timeout: 30000 });
      assert.equal(requested.length, 1);
      assert.equal(requested[0], station.url);
      await page.locator('body.ready').waitFor();
      assert.equal(await page.evaluate(() => window.__lights.playing), light, 'the directory took over the drawn lights');
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  console.log('Lights before the directory: drawn, touched, turned and played in both regions.');
}
