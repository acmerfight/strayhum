import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { buildCatalog } from '../cn-catalog.js';

const { fields, rows, picks, cnPlayback } = JSON.parse(buildCatalog());
const { openers } = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
const stations = rows.map(row => Object.fromEntries(fields.map((f, i) => [f, row[i]])));
const streams = new Map(stations.map(s => [s.url, s]));
const idsAtRank = rank => stations.filter((_, i) => Number(cnPlayback[i]) === rank).map(s => s.id);
const mainlandPicks = [6, 5, 4, 3].flatMap(idsAtRank);
const fip = stations.find(s => s.name === 'Fip');
// A generated 20-second, 200 Hz tone lets Chromium decode, pause and resume
// the same stream in both modes, even when a broadcaster is offline.
const tone = readFileSync(new URL('./fixtures/tone.wav', import.meta.url));
const target = process.argv[2];
const server = target ? null : await preview({ root: fileURLToPath(new URL('../', import.meta.url)), preview: { port: 0 } });
const base = target ?? server.resolvedUrls.local[0];

async function verify(page, region, tiers, preferred) {
  const url = new URL(base);
  if (target) {
    url.searchParams.set('region', region);
  } else {
    await page.route('**/stations.json', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), 'X-Strayhum-Region': region } });
    });
  }
  const firstTier = tiers[0];
  const seen = [];
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(u => streams.has(u.href), route => route.abort('failed'));
  await page.goto(url.href);
  await page.locator('body.ready').waitFor();
  // Choose interval 1 of the opening tier, then let actual retries run.
  await page.locator('#drop').evaluate((button, draw) => {
    button.addEventListener('click', () => {
      const original = Math.random;
      Math.random = () => { Math.random = original; return draw; };
    }, { capture: true, once: true });
  }, 1.5 / firstTier.length);
  const thirdRequest = page.waitForRequest(req => {
    const station = streams.get(req.url());
    if (station && seen.at(-1) !== station.id) seen.push(station.id);
    return seen.length === 3;
  });
  await page.locator('#drop').click();
  await thirdRequest;
  assert.equal(seen[0], firstTier[1]);
  const failed = new Set();
  for (const id of seen) {
    const nextTier = tiers.find(tier => tier.some(candidate => !failed.has(candidate)));
    assert.ok(nextTier.includes(id) && !failed.has(id), 'retry the highest remaining opening tier');
    failed.add(id);
  }

  // Both the keyboard and the button honor the last 50 presses, including
  // the oldest entry becoming eligible again on the second draw.
  const otherIds = stations.map(s => s.id).filter(id => !preferred.includes(id)).slice(0, 49);
  await page.evaluate(ids => sessionStorage.setItem('strayhum.anywhereHistory', JSON.stringify(ids.map(id => [id]))),
    [preferred[0], ...otherIds]);
  await page.reload();
  await page.locator('body.ready').waitFor();
  const keyboardStart = page.waitForRequest(req => streams.has(req.url()));
  await page.evaluate(draw => {
    const original = Math.random;
    Math.random = () => draw;
    try { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'n', bubbles: true })); }
    finally { Math.random = original; }
  }, 1.5 / firstTier.length);
  assert.equal(streams.get((await keyboardStart).url()).id, firstTier[1]);
  await page.reload();
  await page.locator('body.ready').waitFor();
  const draws = await page.evaluate(() => {
    const draw = action => {
      const original = Math.random;
      Math.random = () => 0;
      try { action(); } finally { Math.random = original; }
      return JSON.parse(sessionStorage.getItem('strayhum.anywhereHistory')).at(-1)[0];
    };
    return [
      draw(() => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))),
      draw(() => document.querySelector('#anywhere').click()),
    ];
  });
  assert.deepEqual(draws, [preferred[1], preferred[0]]);

  // Cold navigation cancels pending draws. A shared saved station is always playable.
  await page.goto('about:blank');
  url.hash = 'kept=' + fip.id;
  await page.addInitScript(() => {
    window.Audio = class extends Audio {
      constructor(...args) { super(...args); window.stationAudio = this; }
    };
  });
  await page.route(fip.url, route => route.fulfill({ contentType: 'audio/wav',
    headers: { 'Access-Control-Allow-Origin': '*' }, body: tone }));
  await page.goto(url.href);
  await page.locator('body.ready').waitFor();
  await page.locator('#kept-list button.pick').click();
  await page.locator('#now-station').getByText(fip.name, { exact: true }).waitFor();
  await page.locator('#toggle').click();
  assert.equal(await page.locator('#toggle').getAttribute('aria-label'), 'Play');
  const resume = page.waitForRequest(req => req.url() === fip.url);
  await page.locator('#toggle').click();
  await resume;
  await page.locator('#now:not(.arriving) #now-station').waitFor();
  assert.equal(await page.locator('#toggle').getAttribute('aria-label'), 'Pause');
  await page.locator('#keep').click();
  assert.equal(await page.locator('#keep').getAttribute('aria-pressed'), 'false');
  // Once a playing stream ends, try the same URL once. If that connection
  // fails, the groove must advance without any user input.
  await page.unroute(fip.url);
  const reconnect = page.waitForRequest(req => req.url() === fip.url);
  const advance = page.waitForRequest(req => streams.has(req.url()) && req.url() !== fip.url);
  await page.evaluate(() => window.stationAudio.dispatchEvent(new Event('ended')));
  await reconnect;
  await advance;
  assert.deepEqual(errors, []);
}

let browser;
try {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  for (const [region, tiers, preferred] of [
    ['global', [openers], picks],
    ['cn', [6, 5, 4, 3].map(idsAtRank), mainlandPicks],
  ]) {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await verify(page, region, tiers, preferred);
    await page.close();
    console.log(`${region}: opening, retries, Anywhere, keyboard start, saved station, pause, resume, Keep and stream loss passed.`);
  }
} finally {
  await browser?.close();
  await server?.close();
}
