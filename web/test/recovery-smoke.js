// Exercise the published player's loss watchdog and retry loop with controlled
// media. A small regional catalog lets one outage reach all three tiers.
import assert from 'node:assert/strict';

export async function verifyRecovery(browser, base, region, { openers, tone }, scenario) {
  const drift = scenario === 'drift';
  const repeatedLoss = scenario === 'repeated loss';
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 720, height: 480 } });
  try {
    const ids = [...openers.slice(0, 3), ...Array.from({ length: 9 }, (_, i) => 'recovery-' + i)];
    const [original, recent, nextOpener, editorial, regionalPick, west] = ids;
    const fields = ['id', 'name', 'city', 'cc', 'lat', 'lon', 'tz', 'genre', 'url'];
    const rows = ids.map((id, i) => [id, id, 'Test', 'GB', 45, id === west ? -5 : -10 * i,
      'UTC', 'music', 'https://audio.example.test/' + id]);
    const cnPlayback = ids.map(id => id === regionalPick ? '2' : '3').join('');
    const catalog = { fields, rows, picks: ids.slice(0, 5), cnPlayback };
    await page.route('**/stations.json', route => route.fulfill({ json: catalog,
      headers: { 'X-Strayhum-Region': region } }));
    let originalRequests = 0;
    await page.route('https://audio.example.test/**', route => {
      const id = new URL(route.request().url()).pathname.slice(1);
      if (id === original) originalRequests++;
      const playOriginal = id === original && (repeatedLoss || originalRequests === 1);
      const playReplacement = drift ? id === west : !repeatedLoss && id === nextOpener;
      if (playOriginal || playReplacement) {
        return route.fulfill({ contentType: 'audio/wav', headers: { 'Access-Control-Allow-Origin': '*' }, body: tone });
      }
      return route.abort('failed');
    });
    await page.addInitScript(({ drift, recent }) => {
      sessionStorage.setItem('strayhum.anywhereHistory', JSON.stringify([recent]));
      localStorage.setItem('strayhum.drift', JSON.stringify(drift));
      window.Audio = class extends Audio {
        constructor(...args) { super(...args); window.stationAudio = this; }
      };
    }, { drift, recent });
    const url = new URL(base);
    url.hash = 'kept=' + original;
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.locator('#kept-list button.pick').click();
    const now = page.locator('#now:not(.arriving) #now-station');
    await now.getByText(original, { exact: true }).waitFor();
    const end = () => page.evaluate(() => window.stationAudio.dispatchEvent(new Event('ended')));
    const reconnect = page.waitForRequest(req => req.url() === rows[0].at(-1));
    await end();
    await reconnect;
    if (!repeatedLoss) {
      // Drift should reach the ordinary station immediately west. Default recovery
      // should be back on air at the available opener after the reconnect fails.
      await now.getByText(drift ? west : nextOpener, { exact: true }).waitFor();
      await page.waitForFunction(() => !window.stationAudio.paused && window.stationAudio.currentTime > 0);
    } else {
      await page.waitForFunction(() => !document.querySelector('#status').textContent &&
        window.stationAudio.currentTime > 0);
      await end();
      await page.getByText('The air is quiet everywhere we tried.', { exact: false }).waitFor({ timeout: 60000 });
      assert.equal(originalRequests, 2, 'one successful reconnect before the second loss');
    }
    const history = await page.evaluate(() => JSON.parse(sessionStorage.getItem('strayhum.anywhereHistory')));
    if (!repeatedLoss) assert.deepEqual(history, [recent, original, drift ? west : nextOpener]);
    else {
      assert.deepEqual(history.slice(0, 3), [recent, original, nextOpener]);
      const picks = region === 'cn' ? [editorial] : [editorial, regionalPick];
      assert.deepEqual(new Set(history.slice(3, 3 + picks.length)), new Set(picks));
      const others = history.slice(3 + picks.length);
      assert.ok(others.every(id => ids.includes(id) && ![...picks, original, recent, nextOpener].includes(id)));
      assert.equal(history.length, 8, 'stop after six replacement starts');
      assert.equal(new Set(history).size, history.length);
      assert.equal(await page.locator('#toggle').getAttribute('aria-label'), 'Play');
    }
  } finally {
    await page.close();
  }
}
