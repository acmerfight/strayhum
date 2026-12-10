import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { verifyViewport } from './viewport-smoke.js';
import { verifyEmbers } from './ember-smoke.js';
import { verifyLateLights, verifyLights } from './lights-smoke.js';

const target = process.argv[2];
const server = target ? null : await preview({
  root: fileURLToPath(new URL('../', import.meta.url)),
  preview: { host: '127.0.0.1', port: 0 },
});
let browser;
try {
  const url = target ?? server.resolvedUrls.local[0];
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  for (const region of ['global', 'cn']) {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(new URL(`?region=${region}`, url).href, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    await page.locator('body.ready canvas#record').waitFor();
    await page.getByRole('button', { name: 'Index' }).click();
    await page.getByRole('searchbox').fill('Paris');
    await page.locator('#find-list button').filter({ hasText: /Paris/i }).first().waitFor();
    // Check the new layout in the build. A remote target can be a restored older release.
    if (!target) {
      // Rotating a compact landscape deck must restore portrait control sizing.
      await page.setViewportSize({ width: 1024, height: 700 });
      await page.locator('body.deck-snug').waitFor();
      await page.setViewportSize({ width: 380, height: 844 });
      await page.locator('body:not(.deck-tight):not(.deck-snug)').waitFor();
      const layers = [page.locator('.stage'), page.locator('.foot')];
      for (const layer of layers) await layer.waitFor({ state: 'hidden' });
      await page.getByRole('button', { name: 'Index' }).click();
      for (const layer of layers) await layer.waitFor({ state: 'visible' });
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('Station search verified in both network modes.');
  if (!target) {
    await verifyViewport(browser, url);
    await verifyEmbers(browser);
    await verifyLights(browser, url);
    await verifyLateLights(browser, url);
  }
} finally {
  await browser?.close();
  await server?.close();
}
