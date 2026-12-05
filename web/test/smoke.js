import assert from 'node:assert/strict';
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
  assert.deepEqual(errors, []);
  console.log('Station catalog loaded and station search returned a Paris result.');
} finally {
  await browser?.close();
  await server?.close();
}
