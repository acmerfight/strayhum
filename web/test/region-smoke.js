import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';
import { preview } from 'vite';
import { verifyOnAir } from './on-air-smoke.js';
import { verifyLandingRecovery, verifyRecovery } from './recovery-smoke.js';
import { stationLabel } from '../src/station-label.js';
import { buildCatalog } from '../cn-catalog.js';

const { fields, rows, picks, cnPlayback, cnDeferred = [], cnSources = {}, backups = {} } = JSON.parse(buildCatalog());
const { openers } = JSON.parse(readFileSync(new URL('../../scripts/picks.json', import.meta.url)));
const stations = rows.map(row => Object.fromEntries(fields.map((f, i) => [f, row[i]])));
const streams = new Map(stations.map(s => [s.url, s]));
for (const station of stations) {
  if (cnSources[station.id]) streams.set(cnSources[station.id], station);
}
const verifiedIds = new Set(stations.filter((_, i) => Number(cnPlayback[i]) >= 3).map(s => s.id));
const cnOpeners = openers.filter(id => verifiedIds.has(id) && !cnDeferred.includes(id));
const unavailable = stations.filter((_, i) => cnPlayback[i] === '0');
const hidden = unavailable.find(s => s.name.length > 20 &&
  stations.filter(other => other.name.toLowerCase().includes(s.name.toLowerCase())).length === 1);
const saved = stations.find(s => s.name === 'EthiOldies');
// A generated 20-second, 200 Hz tone lets Chromium decode, pause and resume
// the same stream in both modes, even when a broadcaster is offline.
const tone = readFileSync(new URL('./fixtures/tone.wav', import.meta.url));
const { values, positionals: [target] } = parseArgs({
  options: { region: { type: 'string' }, suite: { type: 'string' }, live: { type: 'boolean' } }, allowPositionals: true,
});
assert.ok(!values.region || ['cn', 'global'].includes(values.region), 'unknown region');
assert.ok(!values.suite || ['stations', 'recovery'].includes(values.suite), 'unknown suite');
assert.ok(!values.live || (target && !values.suite), '--live requires a site URL and selects its own suite');
const server = target ? null : await preview({ root: fileURLToPath(new URL('../', import.meta.url)), preview: { port: 0 } });
const base = target ?? server.resolvedUrls.local[0];

async function verify(page, region, openingPool, preferred) {
  const url = new URL(base);
  if (target) {
    url.searchParams.set('region', region);
  } else {
    await page.route('**/stations.json', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), 'X-Strayhum-Region': region } });
    });
  }
  const seen = [];
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const fallback = backups[region] ?? {};
  const backupUrls = new Set(Object.values(fallback).map(line => line.url));
  await page.route(u => streams.has(u.href) || backupUrls.has(u.href), route => route.abort('failed'));
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.locator('body.ready').waitFor();
  // Select the last opener through the homepage and let actual retries run.
  await page.locator('#drop').evaluate((button, draw) => {
    button.addEventListener('click', () => {
      const original = Math.random;
      Math.random = () => { Math.random = original; return draw; };
    }, { capture: true, once: true });
  }, 1 - 0.5 / openingPool.length);
  const thirdRequest = page.waitForRequest(req => {
    // A retry of the same programme may also be another directory entry
    // (e.g. Radio Paradise AAC). Only count a new station selection.
    if (seen.length && fallback[seen.at(-1)]?.url === req.url()) return false;
    const station = streams.get(req.url());
    if (station && seen.at(-1) !== station.id) seen.push(station.id);
    return seen.length === 3;
  }, { timeout: 60000 });
  await page.locator('#drop').click();
  await thirdRequest;
  assert.equal(new URL(page.url()).hash, '');
  assert.equal(seen[0], openingPool.at(-1));
  const openingAttempts = await page.evaluate(() => JSON.parse(sessionStorage.getItem('strayhum.anywhereHistory')));
  assert.deepEqual(openingAttempts.slice(0, seen.length), seen);
  const failed = new Set();
  for (const id of seen) {
    assert.ok(openingPool.includes(id) && !failed.has(id), 'retry a remaining opener');
    failed.add(id);
  }

  if (!values.live) await verifySelectionHistory(page, openingPool, preferred);

  // Region filtering keeps unavailable favorites stored. An old list link
  // must neither add another station nor open the drawer.
  const favorites = [hidden.id, saved.id];
  await page.evaluate(ids => localStorage.setItem('strayhum.kept', JSON.stringify(ids)), favorites);
  await page.goto('about:blank');
  url.hash = 'kept=' + openingPool.find(id => !favorites.includes(id));
  await page.addInitScript(() => {
    window.Audio = class extends Audio {
      constructor(...args) { super(...args); window.stationAudio = this; }
    };
    // Observe the playing station's exposure where the real scene sends it to WebGL.
    const gl = WebGL2RenderingContext.prototype;
    const locate = gl.getUniformLocation, send = gl.uniform1f;
    const progress = new WeakSet();
    gl.getUniformLocation = function(program, name) {
      const location = locate.call(this, program, name);
      if (location && name === 'uListenProgress') progress.add(location);
      return location;
    };
    gl.uniform1f = function(location, value) {
      if (progress.has(location)) window.emberProgress = value;
      return send.call(this, location, value);
    };
  });
  await page.route(saved.url, route => route.fulfill({ contentType: 'audio/wav',
    headers: { 'Access-Control-Allow-Origin': '*' }, body: tone }));
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  await page.locator('body.ready').waitFor();
  assert.ok(await page.locator('#index').isHidden());
  await page.locator('#index-toggle').click();
  assert.equal(await page.locator('.kept-tools, #kept-hint, .kept input[type=file]').count(), 0);
  const visibleCount = region === 'cn' ? 1 : 2;
  assert.equal(await page.locator('#kept-list button.pick').count(), visibleCount);
  assert.equal(await page.locator('#kept-count').textContent(), String(visibleCount));
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('strayhum.kept')));
  assert.deepEqual(stored, favorites);
  const expectedCount = region === 'cn' ? stations.length - unavailable.length : stations.length;
  assert.equal(await page.locator('#find-hint').textContent(), expectedCount.toLocaleString('en') + ' stations');
  const find = page.getByRole('searchbox');
  const results = page.locator('#find-list button');
  for (const [english, chinese] of [['Paris', '巴黎'], ['Tokyo', '东京'], ['Japan', '日本'], ['Lyon', '里昂']]) {
    await find.fill(english);
    const expected = await results.allTextContents();
    assert.ok(expected.length, english);
    const hint = await page.locator('#find-hint').textContent();
    await find.fill(chinese);
    assert.deepEqual(await results.allTextContents(), expected, chinese);
    assert.equal(await page.locator('#find-hint').textContent(), hint, chinese);
  }
  await find.fill(hidden.name);
  assert.equal(await page.locator('#find-list button').count(), region === 'cn' ? 0 : 1);
  await find.fill('');
  await page.locator('#kept-list button.pick').filter({ hasText: saved.name }).click();
  await page.locator('#now-station').getByText(saved.name, { exact: true }).waitFor();
  await page.waitForFunction(() => window.emberProgress > 0);
  const beforePause = await page.evaluate(() => window.emberProgress);
  await page.locator('#toggle').click();
  assert.equal(await page.locator('#toggle').getAttribute('aria-label'), 'Play');
  await page.waitForFunction(() => window.emberProgress === 0);
  const resume = page.waitForRequest(req => req.url() === saved.url);
  await page.locator('#toggle').click();
  await resume;
  await page.locator('#now:not(.arriving) #now-station').waitFor();
  assert.equal(await page.locator('#toggle').getAttribute('aria-label'), 'Pause');
  await page.waitForFunction(before => window.emberProgress > before, beforePause);
  await page.locator('#keep').click();
  assert.equal(await page.locator('#keep').getAttribute('aria-pressed'), 'false');
  await page.locator('#keep').click();
  assert.equal(await page.locator('#keep').getAttribute('aria-pressed'), 'true');
  await page.locator('#index-toggle').click();
  await page.locator('#kept-list li').filter({ hasText: saved.name }).locator('.remove').click();
  assert.equal(await page.locator('#keep').getAttribute('aria-pressed'), 'false');
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('strayhum.kept'))), [hidden.id]);
  assert.equal(await page.locator('.kept .empty').isVisible(), region === 'cn');
  await page.keyboard.press('Escape');
  // Once a playing stream ends, try the same URL once. If that connection
  // fails in default mode, the player should select a fresh opener.
  await page.unroute(saved.url);
  const reconnect = page.waitForRequest(req => req.url() === saved.url);
  const advance = page.waitForRequest(req => streams.has(req.url()) && req.url() !== saved.url);
  await page.evaluate(() => window.stationAudio.dispatchEvent(new Event('ended')));
  await reconnect;
  const replacement = streams.get((await advance).url()).id;
  assert.ok(openingPool.includes(replacement));
  assert.deepEqual(errors, []);
}

async function verifySelectionHistory(page, openingPool, preferred) {
  // Seed an older tab's grouped history. The first opener drops out only
  // after the shortcut selects a different opener and advances the window.
  const firstOpener = stations.find(s => openingPool.includes(s.id)).id;
  const otherIds = stations.filter(s => !preferred.includes(s.id)).slice(0, 49).map(s => s.id);
  await page.evaluate(ids => sessionStorage.setItem('strayhum.anywhereHistory', JSON.stringify(ids.map(id => [id]))),
    [firstOpener, ...otherIds]);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('body.ready').waitFor();
  const historyAfter = (action, tierDraw = 0) => page.evaluate(({ action, tierDraw }) => {
    const original = Math.random;
    const draws = [tierDraw, 0];
    Math.random = () => draws.shift() ?? 0;
    try {
      if (action === 'click') document.querySelector('#anywhere').click();
      else document.body.dispatchEvent(new KeyboardEvent('keydown', { key: action, bubbles: true }));
    } finally { Math.random = original; }
    return JSON.parse(sessionStorage.getItem('strayhum.anywhereHistory'));
  }, { action, tierDraw });
  const afterDrop = await historyAfter('n', 0.999999);
  assert.equal(afterDrop.length, 50);
  assert.deepEqual(afterDrop.slice(0, -1), otherIds);
  assert.ok(openingPool.includes(afterDrop.at(-1)) && afterDrop.at(-1) !== firstOpener);
  // The stored opener survives a reload and cannot be selected by Anywhere.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('body.ready').waitFor();
  const openingDraw = await historyAfter('r');
  assert.equal(openingDraw.at(-1), firstOpener);
  assert.deepEqual(openingDraw.slice(0, -1), afterDrop.slice(1));
  const editorialDraw = await historyAfter('click', 0.5);
  assert.ok(preferred.includes(editorialDraw.at(-1)) && !openingPool.includes(editorialDraw.at(-1)));
  const directoryDraw = await historyAfter('click', 0.9);
  assert.ok(!preferred.includes(directoryDraw.at(-1)));
  assert.ok(!editorialDraw.includes(directoryDraw.at(-1)));
  assert.deepEqual(directoryDraw.slice(0, -1), editorialDraw.slice(1));
}

// Hold only the catalog body: boot can install virtual:opening from the headers.
async function verifyStationLink(browser, region, preferredEditorial) {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  try {
    const shared = stations.find((s, i) => !openers.includes(s.id) && Number(cnPlayback[i]) > 0 &&
      !s.url.includes('.m3u8') && streams.get(s.url)?.id === s.id);
    const url = new URL(base);
    url.search = '?hq&region=' + region;
    url.hash = 's=' + shared.id;
    await page.addInitScript(() => {
      const read = Response.prototype.arrayBuffer;
      Response.prototype.arrayBuffer = async function () {
        if (new URL(this.url).pathname.endsWith('/stations.json')) {
          await new Promise(resolve => { window.releaseCatalog = resolve; });
        }
        return read.call(this);
      };
    });
    const attempts = [];
    await page.route(u => streams.has(u.href), async route => {
      attempts.push(streams.get(route.request().url()).id);
      await route.fulfill({ contentType: 'audio/wav', headers: { 'Access-Control-Allow-Origin': '*' }, body: tone });
    });
    await page.goto('about:blank');
    await page.goto(url.href);
    await page.waitForFunction(() => typeof window.releaseCatalog === 'function');
    const historyLength = await page.evaluate(() => history.length);
    await page.locator('#drop').click();
    assert.deepEqual(attempts, []);
    await page.evaluate(() => window.releaseCatalog());
    await page.locator('#now-station').getByText(stationLabel(shared), { exact: true }).waitFor();
    assert.equal(attempts[0], shared.id);
    assert.equal(await page.locator('#status').textContent(), '');
    url.hash = '';
    url.pathname = '/s/' + shared.id;
    assert.equal(page.url(), url.href);
    await page.locator('#index-toggle').click();
    await page.locator('#find-input').fill(saved.name);
    await page.locator('#find-list button').filter({ hasText: saved.name }).first().click();
    await page.waitForFunction(id => location.pathname === '/s/' + id, saved.id);
    assert.equal(await page.evaluate(() => history.length), historyLength);
    await page.locator('#back').click();
    await page.waitForURL(url.href);
    await page.reload();
    await page.locator('#drop').waitFor();
    assert.ok(await page.locator('#now').isHidden());
    await page.locator('#drop').click();
    await page.waitForFunction(() => typeof window.releaseCatalog === 'function');
    await page.evaluate(() => window.releaseCatalog());
    await page.locator('#now-station').getByText(stationLabel(shared), { exact: true }).waitFor();
    await page.goBack();
    assert.equal(page.url(), 'about:blank');

    // The same link can fail at the stream in global mode, or be absent in CN.
    url.pathname = '/s/' + hidden.id;
    await page.route(hidden.url, route => route.abort('failed'));
    const regionalOpeners = region === 'global' ? openers : cnOpeners;
    // Keep all openers inside the rolling window through the original station's attempt.
    await page.addInitScript(ids => sessionStorage.setItem('strayhum.anywhereHistory', JSON.stringify(ids)), regionalOpeners);
    await page.goto(url.href);
    await page.waitForFunction(() => typeof window.releaseCatalog === 'function');
    await page.evaluate(() => window.releaseCatalog());
    await page.locator('body.ready').waitFor();
    await page.locator('#drop').click();
    await page.locator('#status').getByText('No music reached us from there. Moving on.').waitFor();
    assert.equal(page.url(), url.href);
    await page.waitForFunction(path => location.pathname !== path, url.pathname);
    const replacement = attempts.at(-1);
    assert.equal(new URL(page.url()).pathname, '/s/' + replacement);
    const notice = await page.locator('#status').textContent();
    assert.ok(notice.includes(stationLabel(hidden)) && notice.includes('instead.'));
    assert.ok(preferredEditorial.includes(replacement) && !regionalOpeners.includes(replacement));
  } finally {
    await page.close();
  }
}

const regions = [
  ['global', openers, picks],
  ['cn', cnOpeners, picks.filter(id => verifiedIds.has(id))],
].filter(([region]) => !values.region || region === values.region);

async function verifyRegion(browser, [region, openingPool, preferred]) {
  if (values.suite !== 'recovery') {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 720, height: 480 } });
    try {
      await verify(page, region, openingPool, preferred);
      console.log(`${region}: opening retries, search, saved station, pause, resume and stream loss passed.`);
    } finally {
      await page.close();
    }
  }
  if (values.suite === 'stations') {
    await verifyStationLink(browser, region, preferred);
    await verifyOnAir(browser, base, region);
  }
  if (values.live || values.suite === 'stations') return;
  await verifyLandingRecovery(browser, base, region, tone);
  for (const scenario of ['same programme', 'ended with backup', 'failed backup', 'failed reconnect', 'repeated loss', 'drift']) {
    await verifyRecovery(browser, base, region, { openers, tone }, scenario);
  }
  console.log(`${region}: tiered recovery, six failed starts and drift recovery passed.`);
}

let browser;
try {
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  // Retry transitions animate the turntable. Give each region a foreground page.
  for (const region of regions) await verifyRegion(browser, region);
} finally {
  await browser?.close();
  await server?.close();
}
