import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const target = process.argv[2];
const server = target ? null : await preview({
  root: fileURLToPath(new URL('../', import.meta.url)),
  preview: { host: '127.0.0.1', port: 0 },
});
let browser;
try {
  const url = target ?? server.resolvedUrls.local[0];
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
  assert.equal(response.status(), 200);
  await page.locator('body.ready canvas#record').waitFor();
  await page.getByRole('button', { name: 'Index' }).click();
  await page.getByRole('searchbox').fill('Paris');
  await page.locator('#find-list button').filter({ hasText: /Paris/i }).first().waitFor();
  // Check the new layout in the build. A remote target can be a restored older release.
  if (!target) {
    await page.setViewportSize({ width: 390, height: 844 });
    const layers = [page.locator('.stage'), page.locator('.foot')];
    for (const layer of layers) await layer.waitFor({ state: 'hidden' });
    await page.getByRole('button', { name: 'Index' }).click();
    for (const layer of layers) await layer.waitFor({ state: 'visible' });

    // Exercise the actual intro button and its retry without depending on live broadcasters.
    const { openers } = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
    const catalog = JSON.parse(readFileSync(new URL('../public/stations.json', import.meta.url)));
    const streams = new Map(catalog.rows.map(row => [row[catalog.fields.indexOf('url')], row[0]]));
    const first = openers[1];
    await page.route(u => streams.has(u.href), route => route.abort('failed'));
    await page.locator('#drop').evaluate((button, draw) => {
      button.addEventListener('click', () => {
        const original = Math.random;
        Math.random = () => {
          Math.random = original;
          return draw;
        };
      }, { capture: true, once: true });
    }, 1.5 / openers.length);
    const request = page.waitForRequest(req => streams.has(req.url()));
    await page.locator('#drop').click();
    assert.equal(streams.get((await request).url()), first);
    const retry = await page.waitForRequest(req => streams.has(req.url()) && streams.get(req.url()) !== first);
    assert.ok(openers.includes(streams.get(retry.url())), 'a failed opening stays within the opening pool');

    // Restore a full Anywhere history and exercise the exact 50-press boundary.
    await page.evaluate(ids => {
      sessionStorage.setItem('strayhum.anywhereHistory', JSON.stringify(ids.map(id => [id])));
    }, catalog.picks.slice(0, 50));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('body.ready').waitFor();
    const draws = await page.evaluate(() => {
      const draw = action => {
        const original = Math.random;
        let remaining = 2;
        Math.random = () => {
          if (!--remaining) Math.random = original;
          return 0; // choose the first available editorial pick
        };
        try { action(); } finally { Math.random = original; }
        return JSON.parse(sessionStorage.getItem('strayhum.anywhereHistory')).at(-1)[0];
      };
      return [
        draw(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))),
        draw(() => document.querySelector('#anywhere').click()),
      ];
    });
    assert.deepEqual(draws, [catalog.picks[50], catalog.picks[0]]);
  }
  assert.deepEqual(errors, []);
  console.log('Station catalog loaded and station search returned a Paris result.');
} finally {
  await browser?.close();
  await server?.close();
}
