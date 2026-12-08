import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { radiusOf, toDisc } from '../src/geo.js';
import { printCard, WIDTH, HEIGHT, CX, CY, R, SIZE, LABEL } from '../../worker/postcard.js';

test('the same station on the unlit map rotates precisely under the tip on its latitude', async () => {
  const stock = new Uint8Array((3 * WIDTH + 1) * HEIGHT);
  const label = new Uint8Array(LABEL.width * LABEL.height);
  for (const [lat, lon] of [
    [48.85, 2.35],
    [-34.6, -58.38],
  ]) {
    const geography = new Uint8Array(SIZE * SIZE * 3);
    const [x, y] = toDisc(lat, lon);
    // A small map mark a quarter turn from the chosen point tests the globe rotation
    // independently of the ring and needle, which overprint the selected point.
    const markerX = R + Math.round(0.8 * R * y),
      markerY = R + Math.round(0.8 * R * x);
    for (let j = -2; j <= 2; j++)
      for (let i = -2; i <= 2; i++) geography[3 * ((markerY + j) * SIZE + markerX + i)] = 42;
    const png = Buffer.from(await (await printCard(stock, geography, label, { lat, lon })).arrayBuffer());
    const data = [];
    for (let i = 8; i < png.length; ) {
      const length = png.readUInt32BE(i);
      if (png.toString('ascii', i + 4, i + 8) === 'IDAT') data.push(png.subarray(i + 8, i + 8 + length));
      i += length + 12;
    }
    const pixels = inflateSync(Buffer.concat(data));
    assert.equal(png[25], 2);
    const stride = 3 * WIDTH + 1;
    for (let y = 0; y < HEIGHT; y++)
      for (let i = 4; i < stride; i++) pixels[y * stride + i] += pixels[y * stride + i - 3];
    const pixel = (x, y) => pixels[Math.round(y) * stride + 3 * Math.round(x) + 1];
    const r = radiusOf(lat) * R,
      tipX = r * Math.cos(0.62),
      tipY = r * Math.sin(0.62);
    assert.ok(pixel(CX + tipX, CY + tipY) > 245);
    assert.ok(pixel(CX - r, CY) > 85);
    assert.equal(pixel(CX - 0.8 * tipY, CY + 0.8 * tipX), 42);
  }
  assert.ok(stock.every((byte) => byte === 0));
});
