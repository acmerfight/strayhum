import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const tone = readFileSync(new URL('./fixtures/tone.wav', import.meta.url));
const ids = ['A', 'B', 'C', 'D'];
const cities = ['East', 'East', 'Middle', 'West'];
const host = 'https://radio.example.test/';
const catalog = {
  fields: ['id', 'name', 'city', 'cc', 'lat', 'lon', 'tz', 'genre', 'url'],
  rows: ids.map((id, i) => [id, id + ' - 256Kbps MP3', cities[i], 'GB', 45, -10 * i, 'UTC', 'music', host + id]),
  picks: ids, cnPlayback: '3333',
};

// Observe the disc shader itself, including on the native-element audio path.
function watchIgnition() {
  const gl = WebGL2RenderingContext.prototype;
  const locate = gl.getUniformLocation, send = gl.uniform1f;
  const locations = new WeakSet();
  window.ignition = [];
  gl.getUniformLocation = function (program, name) {
    const location = locate.call(this, program, name);
    if (location && name === 'uIgnite') locations.add(location);
    return location;
  };
  gl.uniform1f = function (location, value) {
    if (locations.has(location)) window.ignition.push(value);
    return send.call(this, location, value);
  };
}

export async function verifyOnAir(browser, base, region) {
  const reduced = region === 'cn';
  const page = await browser.newPage({ viewport: { width: 720, height: 480 },
    reducedMotion: reduced ? 'reduce' : 'no-preference' });
  let release;
  try {
    await page.addInitScript(watchIgnition);
    // Isolate reduced motion from the persisted Hold still setting.
    await page.addInitScript(() => localStorage.setItem('strayhum.still', 'false'));
    await page.route('**/stations.json', route => route.fulfill({ json: catalog }));
    await page.route(host + '**', route => route.fulfill({ contentType: 'audio/wav', body: tone }));
    const pending = new Promise(resolve => { release = resolve; });
    await page.route(host + 'A', async route => { await pending; await route.fallback(); });
    await page.goto(new URL('?region=' + region + '#s=A', base).href);
    await page.locator('body.ready').waitFor();
    const firstRequest = page.waitForRequest(host + 'A');
    await page.locator('#drop').click();
    await firstRequest;
    const status = page.locator('#status');
    // Cover both orders: media arrives under the full turn, or after the short landing.
    if (reduced) await status.getByText('Listening for the music…', { exact: true }).waitFor();
    assert.deepEqual(await page.evaluate(() => [...new Set(window.ignition)]), [0]);
    release();
    const playing = id => page.locator('#now:not(.arriving) #now-station').getByText(id, { exact: true }).waitFor();
    await playing('A');
    if (!reduced) {
      await page.waitForFunction(() => window.ignition.some(v => v > 0.5) && window.ignition.at(-1) === 0);
      const values = await page.evaluate(() => window.ignition.filter(v => v > 0));
      assert.ok(values.every((v, i) => !i || v <= values[i - 1]));
    }
    const label = page.locator('#now-station');
    assert.equal(await label.evaluate(el => el.tagName), 'SPAN');
    await page.locator('#keep').click();
    assert.equal(await page.locator('#kept-list .k-meta').textContent(), 'A · United Kingdom');
    const departure = page.evaluate(() => new Promise(resolve => {
      document.querySelector('#groove').addEventListener('click', () => {
        resolve(document.querySelector('#status').textContent);
      }, { once: true });
    }));
    await page.locator('#groove').click();
    assert.equal(await departure, 'West from East…');
    await playing('B');
    assert.equal(await page.locator('#now-station').evaluate(el => el.tagName), 'SPAN');
    assert.equal(await status.textContent(), '', 'same place keeps the first journey available');
    if (reduced) {
      // A mouse click leaves Westward focused. Wait for the real fade and
      // check the rendered layers, since the idle class alone can be misleading.
      await page.waitForFunction(() => document.body.classList.contains('idle') &&
        getComputedStyle(document.querySelector('.stage')).opacity === '0' &&
        Number(getComputedStyle(document.querySelector('.inscription')).opacity) > 0, null, { timeout: 18000 });
      await page.keyboard.press('Tab');
      assert.equal(await page.locator('body.idle').count(), 0);
      await page.keyboard.press('ArrowRight');
    } else await page.locator('#groove').click();
    await playing('C');
    assert.equal(await status.textContent(), 'West from East to Middle.');
    if (!reduced) {
      await page.waitForFunction(() => !document.querySelector('#status').textContent, null, { timeout: 6000 });
      await page.locator('#index-toggle').click();
      await page.locator('#still').check();
      await page.locator('#index-toggle').click();
      await page.evaluate(() => { window.ignition.length = 0; });
    }
    const held = new Promise(resolve => { release = resolve; });
    await page.route(host + 'D', async route => { await held; await route.fallback(); });
    await page.keyboard.press('n');
    await status.getByText('Listening for the music…', { exact: true }).waitFor();
    if (reduced) {
      await page.waitForTimeout(3600);
      assert.equal(await status.textContent(), 'Listening for the music…', 'a later connection owns the status');
    }
    release();
    await playing('D');
    assert.equal(await status.textContent(), '', 'the explanation is shown only once');
    assert.ok(await page.evaluate(() => window.ignition.every(v => v === 0)), 'no flare with reduced motion or Hold still');
  } finally {
    release?.();
    await page.close();
  }
}
