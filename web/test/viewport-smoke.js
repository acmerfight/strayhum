import assert from 'node:assert/strict';

// Exercise the same rule used by installed apps via the real Fullscreen API.
// Chromium can emulate the insets, but only an iPhone can verify the OS window.
export async function verifyViewport(browser, url) {
  const page = await browser.newPage({ viewport: { width: 430, height: 873 }, reducedMotion: 'reduce' });
  const cdp = await page.context().newCDPSession(page);
  const insets = (top, bottom) => cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom } });
  async function check(height, top, bottom) {
    await page.waitForFunction(({ height, top }) => {
      const body = document.body;
      const poster = document.querySelector('.poster').getBoundingClientRect();
      const canvas = document.querySelector('#record');
      const cy = parseFloat(body.style.getPropertyValue('--glow-y'));
      return canvas.clientHeight === height && Math.abs(canvas.height - height * canvas.width / canvas.clientWidth) < 2 &&
        Math.abs(poster.top - top) < 1 && Math.abs(cy - poster.top - poster.width / 2) < 1;
    }, { height, top });
    const layout = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const poster = rect('.poster'), foot = rect('.foot');
      return {
        diameter: poster.width,
        clearance: poster.top - rect('.top').bottom,
        labelGap: rect('.stage').top - poster.bottom,
        footerBottom: foot.bottom,
        lines: foot.height / parseFloat(getComputedStyle(document.querySelector('.foot')).lineHeight),
        buttonGap: foot.top - rect('#drop').bottom,
        privacy: rect('.foot a[href="/privacy"]').right <= foot.right + 1,
      };
    });
    assert.ok(layout.clearance >= 18 && layout.labelGap > 0 && layout.buttonGap > 0);
    assert.ok(Math.abs(layout.footerBottom - (height - bottom - 28)) < 1);
    assert.ok(layout.lines < 1.1 && layout.privacy, JSON.stringify(layout));
    return layout;
  }
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.locator('body.ready').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await check(873, 74.205, 0);
    await page.evaluate(() => document.documentElement.requestFullscreen());
    await insets(59, 34);
    await check(873, 171.455, 34);
    // The CSS room can grow without a matching window.resize at startup.
    await page.evaluate(() => document.documentElement.style.setProperty('--room-h', '932px'));
    const tall = await check(932, 186.22, 34);
    assert.ok(Math.abs(tall.diameter - 430 * 0.86) < 1);
    assert.ok(Math.abs(tall.buttonGap - tall.clearance) <= 40, JSON.stringify(tall));
    await insets(47, 34);
    await check(932, 174.22, 34);
    await insets(0, 0);
    await page.evaluate(() => document.documentElement.style.setProperty('--room-h', '720px'));
    await check(720, 74, 0);
    await page.evaluate(() => {
      document.documentElement.style.removeProperty('--room-h');
      return document.exitFullscreen();
    });
    await page.setViewportSize({ width: 430, height: 932 });
    await check(932, 79.22, 0);
    await page.setViewportSize({ width: 320, height: 568 });
    await check(568, 74, 0);
  } finally {
    await page.close();
  }
}
