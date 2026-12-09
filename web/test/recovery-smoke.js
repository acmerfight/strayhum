// Exercise the published player's loss watchdog and retry loop with controlled
// media. A small regional catalog lets one outage reach all three tiers.
import assert from 'node:assert/strict';

async function openKept(page, base, ids) {
  await page.addInitScript(saved => localStorage.setItem('strayhum.kept', JSON.stringify(saved)), ids);
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.locator('#index-toggle').click();
}

export async function verifyRecovery(browser, base, region, { openers, tone }, scenario) {
  const brokenBackup = scenario === 'failed backup';
  const endedWithBackup = scenario === 'ended with backup';
  const backupTest = scenario === 'same programme' || brokenBackup || endedWithBackup;
  const drift = scenario === 'drift';
  const repeatedLoss = scenario === 'repeated loss';
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 720, height: 480 } });
  try {
    const ids = [...openers.slice(0, 3), ...Array.from({ length: 9 }, (_, i) => 'recovery-' + i)];
    const [original, recent, nextOpener, editorial, regionalPick, west] = ids;
    const fields = ['id', 'name', 'city', 'cc', 'lat', 'lon', 'tz', 'genre', 'url'];
    // The closest ordinary station is 5° west; the closest editorial pick is 7° west.
    const longitude = new Map([[west, -5], [editorial, -7]]);
    const rows = ids.map((id, i) => [id, id, 'Test', 'GB', 45, longitude.get(id) ?? -10 * i,
      'UTC', 'music', 'https://audio.example.test/' + id]);
    const cnPlayback = ids.map(id => id === regionalPick ? '2' : '3').join('');
    const catalog = { fields, rows, picks: ids.slice(0, 5), cnPlayback };
    const backupUrl = 'https://audio.example.test/backup-' + region;
    if (backupTest) catalog.backups = { [region]: { [original]: { primary: rows[0].at(-1), url: backupUrl } } };
    await page.route('**/stations.json', route => route.fulfill({ json: catalog,
      headers: { 'X-Strayhum-Region': region } }));
    let originalRequests = 0;
    let backupRequests = 0;
    await page.route('https://audio.example.test/**', route => {
      const id = new URL(route.request().url()).pathname.slice(1);
      if (id === original) originalRequests++;
      if (route.request().url() === backupUrl) backupRequests++;
      const playOriginal = id === original && (repeatedLoss || originalRequests === 1);
      const playReplacement = drift ? id === editorial : !repeatedLoss && id === nextOpener;
      if (playOriginal || playReplacement || (!brokenBackup && route.request().url() === backupUrl)) {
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
    await openKept(page, base, [original]);
    await page.locator('#kept-list button.pick').click();
    const now = page.locator('#now:not(.arriving) #now-station');
    await now.getByText(original, { exact: true }).waitFor();
    if (endedWithBackup) {
      await page.evaluate(() => window.stationAudio.dispatchEvent(new Event('ended')));
      await page.waitForFunction(url => window.stationAudio.currentSrc === url && window.stationAudio.currentTime > 0, backupUrl);
      assert.equal(await now.textContent(), original);
      assert.equal(originalRequests, 1);
      return;
    }
    if (backupTest) {
      // Freeze just the observed media clock. Duplicate waiting notifications
      // and two recovered stalls must leave the primary connection alone.
      await page.evaluate(async () => {
        const audio = window.stationAudio;
        window.primaryAudio = audio;
        const clock = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime').get;
        const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
        for (let n = 0; n < 2; n++) {
          Object.defineProperty(audio, 'currentTime', { configurable: true, value: clock.call(audio) });
          audio.dispatchEvent(new Event('waiting'));
          audio.dispatchEvent(new Event('waiting'));
          await sleep(1600);
          delete audio.currentTime;
          audio.dispatchEvent(new Event('playing'));
          await sleep(650);
        }
      });
      assert.equal(backupRequests, 0);
      await page.evaluate(() => {
        const audio = window.primaryAudio;
        Object.defineProperty(audio, 'currentTime', { value: audio.currentTime, configurable: true });
      });
      if (brokenBackup) {
        await now.getByText(nextOpener, { exact: true }).waitFor();
        assert.ok(backupRequests > 0);
        assert.deepEqual(await page.evaluate(() => JSON.parse(sessionStorage.getItem('strayhum.anywhereHistory'))),
          [recent, original, nextOpener]);
        return;
      }
      await page.waitForFunction(url => window.stationAudio.currentSrc === url && window.stationAudio.currentTime > 0 &&
        !window.primaryAudio.hasAttribute('src'), backupUrl);
      assert.equal(await now.textContent(), original);
      assert.equal(originalRequests, 1);
      assert.equal(backupRequests, 1);
      assert.deepEqual(await page.evaluate(() => JSON.parse(sessionStorage.getItem('strayhum.anywhereHistory'))), [recent, original]);
      return;
    }
    const end = () => page.evaluate(() => window.stationAudio.dispatchEvent(new Event('ended')));
    const reconnect = page.waitForRequest(req => req.url() === rows[0].at(-1));
    await end();
    await reconnect;
    if (!repeatedLoss) {
      // Drift should pass the closer ordinary station for the western pick. Default recovery
      // should be back on air at the available opener after the reconnect fails.
      await now.getByText(drift ? editorial : nextOpener, { exact: true }).waitFor();
      assert.equal(await page.locator('#status').textContent(), '', 'automatic recovery has no manual journey hint');
      await page.waitForFunction(() => !window.stationAudio.paused && window.stationAudio.currentTime > 0);
    } else {
      await page.waitForFunction(() => !document.querySelector('#status').textContent &&
        window.stationAudio.currentTime > 0);
      await end();
      await page.getByText('The air is quiet everywhere we tried.', { exact: false }).waitFor({ timeout: 60000 });
      assert.equal(originalRequests, 2, 'one successful reconnect before the second loss');
    }
    const history = await page.evaluate(() => JSON.parse(sessionStorage.getItem('strayhum.anywhereHistory')));
    if (!repeatedLoss) assert.deepEqual(history, [recent, original, drift ? editorial : nextOpener]);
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

// End B's first connection after it starts but before the needle lands.
// A must remain the displayed station until B's backup is ready to publish.
export async function verifyLandingRecovery(browser, base, region, tone) {
  const page = await browser.newPage({ viewport: { width: 720, height: 480 } });
  try {
    const ids = ['Alpha', 'Bravo'];
    const host = 'https://audio.example.test/';
    const backup = host + 'Bravo-backup-' + region;
    const fields = ['id', 'name', 'city', 'cc', 'lat', 'lon', 'tz', 'genre', 'url'];
    const catalog = {
      fields, rows: ids.map((id, i) => [id, id, 'Test', 'GB', 45, 30 * i, 'UTC', 'music', host + id]),
      picks: ids, cnPlayback: '33', backups: { [region]: { Bravo: { primary: host + 'Bravo', url: backup } } },
    };
    await page.route('**/stations.json', r => r.fulfill({ json: catalog, headers: { 'X-Strayhum-Region': region } }));
    const requests = [];
    await page.route(host + '**', r => {
      requests.push(r.request().url());
      return r.fulfill({ contentType: 'audio/wav', headers: { 'Access-Control-Allow-Origin': '*' }, body: tone });
    });
    await page.addInitScript(primary => {
      window.Audio = class extends Audio {
        constructor(...args) {
          super(...args);
          this.addEventListener('playing', () => {
            window.stationAudio = this;
            if (this.currentSrc !== primary) return;
            setTimeout(() => {
              window.labelAtLoss = document.querySelector('#now.arriving #now-station')?.textContent;
              this.dispatchEvent(new Event('ended'));
            }, 0);
          }, { once: true });
        }
      };
    }, host + 'Bravo');
    await openKept(page, base, ids);
    const button = name => page.locator('#kept-list button.pick').filter({ hasText: name });
    await button('Alpha').click();
    const now = page.locator('#now:not(.arriving) #now-station');
    await now.getByText('Alpha', { exact: true }).waitFor();
    await page.locator('#index-toggle').click();
    await button('Bravo').click();
    await page.waitForFunction(url => window.stationAudio.currentSrc === url && window.stationAudio.currentTime > 0, backup);
    assert.equal(await page.evaluate(() => window.labelAtLoss), 'Alpha');
    await now.getByText('Bravo', { exact: true }).waitFor({ timeout: 10000 });
    assert.equal(new URL(page.url()).pathname, '/s/Bravo');
    assert.deepEqual(requests, [host + 'Alpha', host + 'Bravo', backup]);
    const history = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('strayhum.anywhereHistory')));
    assert.deepEqual(await history(), ids);

    // An early recovery already used B's one retry. Both IDs are recent,
    // so a second loss should exhaust this directory without another dial.
    await page.evaluate(() => window.stationAudio.dispatchEvent(new Event('ended')));
    await page.getByText('The air is quiet everywhere we tried.', { exact: false }).waitFor();
    assert.deepEqual(requests, [host + 'Alpha', host + 'Bravo', backup]);
    assert.deepEqual(await history(), ids);

    // Supersede another Bravo drop while the backup request is pending.
    // Releasing its response later cannot take ownership back from Alpha.
    let releaseBackup;
    const held = new Promise(resolve => { releaseBackup = resolve; });
    await page.route(backup, async route => { await held; await route.fallback(); });
    try {
      await page.locator('#index-toggle').click();
      const backupRequested = page.waitForRequest(backup);
      await button('Bravo').click();
      await backupRequested;
      await page.locator('#index-toggle').click();
      await button('Alpha').click();
    } finally {
      releaseBackup();
    }
    await now.getByText('Alpha', { exact: true }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/s/Alpha');
    assert.equal(await page.evaluate(() => window.stationAudio.currentSrc), host + 'Alpha');
    assert.deepEqual(await history(), [...ids, 'Bravo', 'Alpha']);
  } finally {
    await page.close();
  }
}
