import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { verifyGpuLifecycle } from './gpu-smoke.js';

// Read the real trail shader's pixels on black, with other scene elements
// excluded. Only this test advances listening time in large steps.
async function readTrail() {
  const { Record } = await import('/src/record.js');
  const record = new Record(document.querySelector('canvas'), { reducedMotion: true, still: true });
  record.renderer.setAnimationLoop(null);
  await record.setStations([{ lat: 0, lon: 0 }, { lat: 50, lon: 120 }]);
  const renderer = record.renderer;
  const scene = record.scene.clone(false);
  scene.add(record.trails);
  renderer.setPixelRatio(1);
  renderer.setSize(800, 800);
  Object.assign(record.camera, { left: -1, right: 1, top: 1, bottom: -1 });
  record.camera.updateProjectionMatrix();
  const gl = renderer.getContext();
  const frame = () => {
    renderer.render(scene, record.camera);
    const pixels = new Uint8Array(800 * 800 * 4);
    gl.readPixels(0, 0, 800, 800, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return pixels;
  };
  const base = frame();
  const signal = pixels => {
    let sum = 0, redPixels = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const red = pixels[i] - base[i];
      sum += red;
      if (red > 1) redPixels++;
    }
    return { sum, redPixels };
  };
  const attr = record.trails.geometry.getAttribute('aEmber');
  const geometry = record.trails.geometry.getAttribute('position');
  record.addListening(0, 0.000001);
  const landing = frame();
  const initialVersion = attr.version;
  record.addListening(0, 180 - 0.000001);
  const three = signal(frame());
  record.addListening(0, 120);
  const five = signal(frame());
  // Choose two endpoints inside ONE line segment beyond the native star.
  const fades = record.trails.geometry.getAttribute('aFade');
  const segment = 22;
  const start = fades.getX(segment), span = fades.getX(segment + 1) - start;
  const expose = fraction => record.addListening(0, -360 * Math.log1p(-fraction) - record.listenSeconds[0]);
  expose(start + span * 0.38);
  const inside1 = signal(frame());
  expose(start + span * 0.74);
  const inside2 = signal(frame());
  record.addListening(0, 1800 - record.listenSeconds[0]);
  const hot = frame();
  record.lightUniforms.uEmberNow.value += 3600;
  const staysWarm = frame().every((value, i) => value === hot[i]);
  const uniformOnly = attr.version === initialVersion && geometry.version === 0;
  record.endListening(0);
  const range = { ...attr.updateRanges[0] };
  const leftAt = attr.getY(0);
  record.lightUniforms.uEmberNow.value = leftAt;
  const left = signal(frame());
  const decay = [240, 3600, 12 * 3600, 24 * 3600, 44 * 3600].map(seconds => {
    record.lightUniforms.uEmberNow.value = leftAt + seconds;
    return { seconds, sum: signal(frame()).sum };
  });
  record.lightUniforms.uEmberNow.value = leftAt + 48 * 3600;
  const expired = signal(frame());
  record.addListening(1, 90);
  record.endListening(1);
  record.addListening(0, 12);
  const totals = Array.from(record.listenSeconds);
  const result = { hasStar: base.some((v, i) => i % 4 === 0 && v > 0),
    noJump: landing.every((value, i) => value === base[i]), three, five, inside1, inside2,
    staysWarm, hot: signal(hot), uniformOnly, range, left, decay, expired, totals,
    resumed: record.lightUniforms.uListenProgress.value, floatsPerStation: attr.array.length / record.stations.length };
  record.endListening(0);
  record.restoreEmbers([{ id: 'paris', seconds: 1800, at: Date.now() - 12 * 3600 * 1000 }],
    new Map([['paris', 0]]));
  record.lightUniforms.uEmberNow.value = (Date.now() - record.emberOrigin) / 1000;
  result.restoredProgress = attr.getX(0);
  result.restoredAge = record.lightUniforms.uEmberNow.value - attr.getY(0);
  renderer.dispose();
  return result;
}

async function verifyPlayback(page, url, stationId, graph, { silent = false } = {}) {
  await page.evaluate(async ({ url, stationId }) => {
    const { Player } = await import('/src/player.js');
    const player = window.player = new Player();
    window.heard = 0;
    window.left = [];
    player.on('heard', (id, seconds) => {
      if (id !== stationId) throw new Error('Time credited to another station');
      window.heard += seconds;
    });
    player.on('listenend', id => window.left.push(id));
    document.querySelector('button').onclick = () => {
      window.connection = player.connect({ id: stationId, url });
    };
  }, { url, stationId });
  await page.locator('button').click();
  assert.equal(await page.evaluate(async () => !!(await window.connection).graph), graph);
  await page.waitForFunction(() => window.player.current.el.currentTime > 0.3);
  assert.equal(await page.evaluate(() => window.heard), 0, 'pre-roll');
  await page.evaluate(() => window.player.fadeIn(0.1));
  if (silent) {
    await page.waitForFunction(() => window.player.current.el.currentTime > 1.5);
    assert.equal(await page.evaluate(() => window.heard), 0, 'decoded silence');
    await page.evaluate(() => window.player.stop());
    return;
  }
  await page.waitForFunction(() => window.heard > 0.3);
  const muted = await page.evaluate(() => {
    window.player.current.el.muted = true;
    return window.heard;
  });
  const media = await page.evaluate(() => window.player.current.el.currentTime);
  await page.waitForFunction(start => window.player.current.el.currentTime > start + 0.6, media);
  assert.equal(await page.evaluate(() => window.heard), muted, 'muted media still advances');
  await page.evaluate(() => { window.player.current.el.muted = false; });
  await page.waitForFunction(before => window.heard > before + 0.25, muted);
  const paused = await page.evaluate(() => {
    window.player.current.el.pause();
    return window.heard;
  });
  await page.waitForFunction(() => !window.player.current.flowing);
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 350)));
  assert.equal(await page.evaluate(() => window.heard), paused, 'native pause');
  await page.evaluate(() => window.player.stop());
  assert.deepEqual(await page.evaluate(() => window.left), [stationId]);
}

// Exercise the real element, audio graph and watchdog with a frozen media clock.
// First the original recovers, then the alternate must inherit its listening arc.
async function verifyHandoff(page, url) {
  const backupUrl = url + '?alternate';
  // Hold the first alternate until the player cancels it on recovery.
  await page.route(backupUrl, () => {}, { times: 1 });
  await page.evaluate(async ({ url, backupUrl }) => {
    const { Player } = await import('/src/player.js');
    const player = window.player = new Player();
    window.departures = [];
    window.credit = 0;
    player.on('listenend', () => window.departures.push('end'));
    player.on('lost', () => window.departures.push('lost'));
    player.on('heard', (_, seconds) => { window.credit += seconds; });
    document.querySelector('button').onclick = async () => {
      const original = window.original = await player.connect({ id: 'test', url, backupUrl });
      original.onAirSeq = 17;
      player.fadeIn(0.1);
      window.arc = original.clock;
    };
  }, { url, backupUrl });
  await page.locator('button').click();
  await page.waitForFunction(() => window.credit > 0);
  const freeze = () => page.evaluate(() => {
    const el = window.original.el;
    Object.defineProperty(el, 'currentTime', { value: el.currentTime, configurable: true });
    el.dispatchEvent(new Event('waiting'));
  });
  const request = page.waitForRequest(backupUrl);
  await freeze();
  await request;
  await page.evaluate(() => {
    window.cancelled = [...window.player.pending][0].el;
    delete window.original.el.currentTime;
    window.original.el.dispatchEvent(new Event('playing'));
  });
  await page.waitForFunction(() => !window.player.pending);
  assert.ok(await page.evaluate(() => window.player.current === window.original &&
    !window.cancelled.hasAttribute('src')));
  await freeze();
  await page.waitForFunction(() => window.player.current !== window.original && !window.original.el.hasAttribute('src'));
  const gainChange = await page.evaluate(() => {
    const before = window.original.graph.level.gain.value;
    const after = window.player.current.graph.level.gain.value;
    return Math.abs(20 * Math.log10(after / before));
  });
  assert.ok(gainChange < 0.5, 'the same signal keeps its level across a handoff');
  const credit = await page.evaluate(() => window.credit);
  await page.waitForFunction(previous => window.credit > previous, credit);
  assert.ok(await page.evaluate(() => window.player.current.clock === window.arc &&
    window.player.current.onAirSeq === 17 && !window.player.pending));
  assert.deepEqual(await page.evaluate(() => window.departures), []);
  await page.evaluate(() => window.player.stop());
  assert.deepEqual(await page.evaluate(() => window.departures), ['end']);
}

export async function verifyEmbers(browser, { mobile = false } = {}) {
  const wav = readFileSync(new URL('./fixtures/tone.wav', import.meta.url));
  const silence = Buffer.from(wav);
  silence.fill(128, wav.indexOf('data') + 8); // The fixture is unsigned 8-bit PCM.
  const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)),
    plugins: [{ name: 'ember-test-page', configureServer(vite) {
      vite.middlewares.use('/ember-harness.html', (_req, res) => {
        res.setHeader('Content-Type', 'text/html');
        res.end('<meta name="viewport" content="width=device-width"><button>Play</button><canvas></canvas>');
      });
      vite.middlewares.use('/silence.wav', (_req, res) => {
        res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': silence.length });
        res.end(silence);
      });
    } }],
    logLevel: 'error', server: { host: '127.0.0.1', port: 0, cors: false } });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const radio = createHttpServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'audio/wav', 'Content-Length': wav.length });
    res.end(wav);
  });
  await new Promise(resolve => radio.listen(0, '127.0.0.1', resolve));
  const page = await browser.newPage({ viewport: { width: 800, height: 800 },
    ...(mobile && { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', isMobile: true, hasTouch: true }) });
  try {
    const harness = new URL('ember-harness.html', url).href;
    if (!mobile) await verifyGpuLifecycle(browser, harness);
    // Keep departure and departure + 48 h exactly representable in the shader's
    // float32 clock. Media time, performance.now() and animation frames still run.
    await page.clock.setFixedTime(new Date());
    await page.goto(harness);
    const r = await page.evaluate(readTrail);
    assert.ok(r.hasStar && r.noJump && r.staysWarm && r.uniformOnly, JSON.stringify(r));
    assert.ok(r.three.redPixels > 0 && r.five.redPixels > r.three.redPixels);
    assert.ok(r.inside2.redPixels > r.inside1.redPixels, 'the tip moves within one pair of vertices');
    assert.deepEqual(r.range, { start: 0, count: r.floatsPerStation });
    assert.deepEqual(r.left, r.hot);
    // The slow component also cools during the first hour. Compare each
    // frame to the full two-component decay, normalized to the departure.
    const warmth = seconds => 0.30 * 2 ** (-seconds / (12 * 3600)) + 0.16 * Math.exp(-seconds / 240);
    let previous = r.left.sum;
    for (const { seconds, sum } of r.decay) {
      assert.ok(sum > 0 && sum < previous);
      const actual = sum / r.left.sum;
      const expected = warmth(seconds) / warmth(0);
      assert.ok(Math.abs(actual - expected) < 0.01, `After ${seconds}s: ${actual}, expected ${expected}`);
      previous = sum;
    }
    assert.equal(r.expired.sum, 0);
    assert.ok(Math.abs(r.restoredAge - 12 * 3600) < 1);
    assert.ok(Math.abs(r.restoredProgress - (1 - Math.exp(-1800 / 360))) < 1e-6);
    assert.deepEqual(r.totals, [1812, 90]);
    assert.ok(Math.abs(r.resumed - (1 - Math.exp(-1812 / 360))) < 1e-9);
    const tone = new URL('test/fixtures/tone.wav', url);
    await verifyPlayback(page, tone.href, 'local', !mobile);
    if (!mobile) {
      await verifyHandoff(page, tone.href);
      tone.port = radio.address().port; // another origin, serving the WAV without CORS
      await verifyPlayback(page, tone.href, 'direct', false);
      await verifyPlayback(page, new URL('silence.wav', url).href, 'silent', true, { silent: true });
    }
    console.log('Ember pixels, sub-segment growth, departure, revisit and media playback passed.');
  } finally {
    await page.close();
    radio.close();
    await server.close();
  }
}
