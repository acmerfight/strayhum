// Offline artwork generator. Run from web/ with Google Chrome, ImageMagick and cwebp installed.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { chromium } from 'playwright';
import { feature } from 'topojson-client';

const require = createRequire(import.meta.url);
const topology = JSON.parse(readFileSync(require.resolve('world-atlas/land-50m.json')));
const width = 2048, height = width / 2;
const projection = geoEquirectangular().scale(width / (2 * Math.PI)).translate([width / 2, height / 2]);
const outline = [];
geoPath(projection, {
  moveTo(x, y) { outline.push(['moveTo', x, y]); },
  lineTo(x, y) { outline.push(['lineTo', x, y]); },
  closePath() { outline.push(['closePath']); },
})(feature(topology, topology.objects.land));

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const png = await page.evaluate(({ width, height, outline }) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.filter = 'blur(1.2px)';
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    for (const [command, ...coordinates] of outline) ctx[command](...coordinates);
    ctx.fill();
    return canvas.toDataURL('image/png').split(',')[1];
  }, { width, height, outline });
  const target = fileURLToPath(new URL('../src/assets/land.webp', import.meta.url));
  execFileSync('cwebp', ['-quiet', '-z', '9', '-o', target, '--', '-'], { input: Buffer.from(png, 'base64') });
  const preview = fileURLToPath(new URL('../src/assets/land-preview.webp', import.meta.url));
  const thumbnail = execFileSync('magick', [target, '-resize', '256x128!', '-depth', '8', 'ppm:-']);
  execFileSync('cwebp', ['-quiet', '-q', '45', '-m', '6', '-o', preview, '--', '-'], { input: thumbnail });
} finally {
  await browser.close();
}
