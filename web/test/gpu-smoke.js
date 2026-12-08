import assert from 'node:assert/strict';

// Exercise the browser's real loss/restore events and the actual HDR targets.
export async function verifyGpuLifecycle(browser, harness) {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(harness);
    await page.evaluate(async () => {
      const { Record } = await import('/src/record.js');
      const r = window.record = new Record(document.querySelector('canvas'), { still: true });
      await r.setStations([{ id: 'west', lat: 40, lon: -75 }, { id: 'east', lat: 35, lon: 140 }]);
      window.gl = r.renderer.getContext();
      window.lose = () => {
        window.loss = gl.getExtension('WEBGL_lose_context');
        loss.loseContext();
      };
    });
    await page.waitForFunction(() => record.post && record.uniforms.uLand.value.image.width > 2);
    await page.evaluate(() => {
      window.firstTurn = record.drop(record.stations[0]);
      lose();
    });
    await page.waitForFunction(() => record.contextLost);
    assert.deepEqual(await page.evaluate(async () => {
      await firstTurn;
      await record.drop(record.stations[1]);
      record.addListening(1, 12);
      return [record.composer, record.mode, record.playing.id];
    }), [null, 'playing', 'east']);

    // Becoming visible while lost cannot restart drawing. Restoring while hidden
    // must also wait for the next visible event. Exercise both event orders.
    await page.evaluate(() => {
      window.drawCount = 0;
      const draw = record.frame.bind(record);
      record.frame = t => { window.drawCount++; draw(t); };
      window.setHidden = hidden => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
        document.dispatchEvent(new Event('visibilitychange'));
      };
      setHidden(true);
      setHidden(false);
    });
    const twoFrames = () => page.evaluate(() => new Promise(done =>
      requestAnimationFrame(() => requestAnimationFrame(done))));
    await twoFrames();
    assert.equal(await page.evaluate(() => drawCount), 0);
    await page.setViewportSize({ width: 360, height: 280 });
    await page.evaluate(() => { setHidden(true); loss.restoreContext(); });
    await page.waitForFunction(() => !record.contextLost);
    await twoFrames();
    assert.deepEqual(await page.evaluate(() => [drawCount, record.post, record.composer.readBuffer.width]), [0, true, 360]);
    await page.evaluate(() => setHidden(false));
    await page.waitForFunction(() => drawCount > 2);

    const released = await page.evaluate(() => {
      const r = record;
      // Render at a known instant and inspect the resources actually allocated by WebGL.
      r.composer.render(0);
      const targets = [r.composer.readBuffer, r.composer.writeBuffer, r.bloom.renderTargetBright,
        ...r.bloom.renderTargetsHorizontal, ...r.bloom.renderTargetsVertical];
      const texture = t => r.renderer.properties.get(t).__webglTexture;
      const live = targets.map(t => texture(t.texture)).filter(t => t && gl.isTexture(t));
      const land = texture(r.uniforms.uLand.value);
      let disposedMaterials = 0;
      for (const material of [r.bloom.materialHighPassFilter, r.finish.material]) {
        material.addEventListener('dispose', () => disposedMaterials++);
      }
      r.perf = { ema: 50, slow: 120, skip: false };
      r.adapt(0.05);
      r.dropPost(); // Repeated cleanup is safe.
      return { disposedMaterials, allocated: live.length, deleted: live.every(t => !gl.isTexture(t)), land: gl.isTexture(land),
        state: [r.composer, r.bloom, r.finish, r.post, r.lightUniforms.uCore.value, r.lightUniforms.uHalo.value] };
    });
    assert.ok(released.allocated >= 11, 'the bloom mip chain and its bright target were allocated');
    assert.equal(released.disposedMaterials, 2);
    assert.ok(released.deleted && released.land, JSON.stringify(released));
    assert.deepEqual(released.state, [null, null, null, false, 1, 1]);

    await page.evaluate(() => lose());
    await page.waitForFunction(() => record.contextLost);
    await page.evaluate(() => loss.restoreContext());
    await page.waitForFunction(() => !record.contextLost && record.renderer.info.render.calls > 0);
    assert.deepEqual(await page.evaluate(() => [record.composer, record.post, record.playing.id, record.listenSeconds[1],
      gl.isTexture(record.renderer.properties.get(record.uniforms.uLand.value).__webglTexture), gl.getError()]),
    [null, false, 'east', 12, true, 0]);
    assert.deepEqual(errors, []);
    console.log('GPU recovery passed in HDR and direct rendering; released %d WebGL textures.', released.allocated);
  } finally { await page.close(); }
}
