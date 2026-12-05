import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';

const target = process.argv[2];
const server = target ? null : await preview({ root: fileURLToPath(new URL('../', import.meta.url)), preview: { port: 0 } });
const base = target ?? server.resolvedUrls.local[0];
const catalog = JSON.parse(readFileSync(new URL('../public/stations.json', import.meta.url)));
const byUrl = new Map(catalog.rows.map(row => [row[catalog.fields.indexOf('url')], row]));
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  const seen = [];
  await page.route(u => byUrl.has(u.href), async route => {
    const row = byUrl.get(route.request().url());
    if (seen.at(-1) !== row[1]) seen.push(row[1]);
    await route.abort('failed');
  });
  await page.goto(new URL('?region=cn', base).href);
  await page.locator('body.ready').waitFor();
  await page.locator('#drop').click();
  const until = Date.now() + 30000;
  while (seen.length < 3 && Date.now() < until) await page.waitForTimeout(100);
  assert.deepEqual(new Set(seen.slice(0, 2)), new Set(['EthiOldies', 'La 2x4']));
  assert.equal(seen[2], 'Oroko Radio');

  const fip = catalog.rows.find(row => row[1] === 'Fip');
  await page.goto('about:blank');
  await page.goto(new URL('?region=cn#kept=' + fip[0], base).href);
  await page.locator('body.ready').waitFor();
  const request = page.waitForRequest(r => r.url() === fip[8]);
  await page.locator('#kept-list button.pick').click();
  await request;
  console.log('Mainland opening, two failed streams, fallback and explicit selection verified.');
} finally {
  await browser.close();
  await server?.close();
}
