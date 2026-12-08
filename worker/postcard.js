// One indexed-colour print. The stock and unlit geography are engraved at build
// time. Only the land rotates; the live needle always contacts the same ray.
import { radiusOf } from '../web/src/geo.js';

export const WIDTH = 1200, HEIGHT = 630;
export const CX = 837, CY = 310, R = 274, SIZE = 2 * R + 1;
export const LABEL = { x: 56, y: 314, width: 479, height: 244 };
const ANGLE = 0.62;
const stride = WIDTH + 1; // PNG filter byte (None) at the start of every row

const palette = [];
function ramp(start, end, steps) {
  for (let i = 0; i < steps; i++)
    palette.push(...start.map((v, k) => Math.round(v + (end[k] - v) * i / (steps - 1))));
}
ramp([7, 9, 12], [45, 52, 59], 64);       // midnight stock and graphite
ramp([11, 15, 20], [226, 219, 202], 128); // letterpress ivory
ramp([20, 22, 25], [255, 211, 157], 64);  // brass and needle light

const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let n = 0; n < 8; n++) i = i & 1 ? 0xedb88320 ^ (i >>> 1) : i >>> 1;
  return i >>> 0;
});
function chunk(name, data) {
  const bytes = new Uint8Array(data.length + 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, data.length);
  bytes.set(new TextEncoder().encode(name), 4);
  bytes.set(data, 8);
  let crc = -1;
  for (let i = 4; i < bytes.length - 4; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  view.setUint32(bytes.length - 4, ~crc);
  return bytes;
}

export async function printCard(stock, geography, label, station) {
  const pixels = stock.slice();
  const radius = station ? R * radiusOf(station.lat) : 0;
  const rotation = ANGLE + (station?.lon ?? 0) * Math.PI / 180;
  const cos = Math.cos(rotation), sin = Math.sin(rotation);
  for (let y = -R; y <= R; y++) {
    const span = Math.floor(Math.sqrt(R * R - y * y));
    let u = R - span * cos + y * sin, v = R + span * sin + y * cos;
    let at = (CY + y) * stride + CX - span + 1;
    for (let x = -span; x <= span; x++, at++, u += cos, v -= sin) {
      pixels[at] += geography[Math.round(v) * SIZE + Math.round(u)];
    }
  }
  // The mask contains ink coverage, with zero for transparent paper.
  for (let y = 0; y < LABEL.height; y++) {
    const row = (LABEL.y + y) * stride + LABEL.x + 1;
    for (let x = 0; x < LABEL.width; x++) {
      const ink = label[y * LABEL.width + x];
      if (ink) pixels[row + x] = 64 + (ink >> 1);
    }
  }
  if (station) {
    const tipX = CX + radius * Math.cos(ANGLE), tipY = CY + radius * Math.sin(ANGLE);
    const gold = (x, y, intensity) => {
      if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT || intensity <= 0) return;
      pixels[y * stride + x + 1] = 192 + Math.min(63, Math.round(intensity * 63));
    };
    for (let y = -Math.ceil(radius + 3); y <= radius + 3; y++) {
      // Visit just the left and right arcs on each scanline.
      const outer = Math.sqrt(Math.max(0, (radius + 3) ** 2 - y * y));
      const inner = Math.sqrt(Math.max(0, (radius - 3) ** 2 - y * y));
      for (let x = Math.floor(inner); x <= outer; x++) {
        const d = Math.abs(Math.hypot(x, y) - radius);
        const intensity = 0.50 * Math.exp(-2.0 * d * d) + 0.09 * Math.exp(-0.28 * d * d);
        gold(CX + x, CY + y, intensity);
        gold(CX - x, CY + y, intensity);
      }
    }
    for (let x = Math.ceil(tipX); x < WIDTH; x++) {
      const line = tipY + (x - tipX) * Math.tan(ANGLE);
      for (let y = Math.floor(line); y <= Math.ceil(line); y++)
        gold(x, y, (1 - Math.abs(y - line)) * 0.50 * (WIDTH - x) / (WIDTH - tipX));
    }
    for (let y = Math.floor(tipY - 8); y <= tipY + 8; y++)
      for (let x = Math.floor(tipX - 8); x <= tipX + 8; x++) {
        const d = Math.hypot(x - tipX, y - tipY);
        if (d <= 7) gold(x, y, Math.exp(-0.065 * d * d));
      }
  }
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, WIDTH); view.setUint32(4, HEIGHT); header.set([8, 3], 8);
  const zipped = new Blob([pixels]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
    chunk('PLTE', new Uint8Array(palette)), chunk('IDAT', new Uint8Array(await new Response(zipped).arrayBuffer())),
    chunk('IEND', new Uint8Array())], { type: 'image/png' });
}
