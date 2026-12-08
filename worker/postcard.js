import { radiusOf } from '../web/src/geo.js';

export const WIDTH = 1600,
  HEIGHT = 840;
export const SCALE = WIDTH / 1200;
export const CX = 600 * SCALE,
  CY = 315 * SCALE,
  R = Math.round(248 * SCALE),
  SIZE = 2 * R + 1;
export const LABEL = {
  x: Math.round(56 * SCALE),
  y: Math.round(412 * SCALE),
  width: Math.ceil(312 * SCALE),
  height: Math.ceil(182 * SCALE),
};
const ANGLE = 0.62; // Screen y increases downward.
const amber = [1, 0.706, 0.42];
const ivory = [236, 230, 217];
const stride = 1 + WIDTH * 3;
const smooth = (x) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};

function radiance(pixels, i, r, g, b) {
  const m = Math.max(r, g, b);
  if (m > 204) {
    const k = 204 + 51 * (1 - Math.exp(-(m - 204) / 51));
    const white = Math.min(0.55, Math.max(0, (m / 255 - 1) * 0.3));
    const scale = ((1 - white) * k) / m;
    r = r * scale + white * k;
    g = g * scale + white * k;
    b = b * scale + white * k;
  }
  pixels[i] = Math.round(r);
  pixels[i + 1] = Math.round(g);
  pixels[i + 2] = Math.round(b);
}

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

export async function printCard(stock, disc, label, station) {
  const pixels = stock.slice();
  const radius = station ? R * radiusOf(station.lat) : R * 1.1;
  const rot = station ? ANGLE + (station.lon * Math.PI) / 180 : -0.8;
  const c = Math.cos(rot),
    s = Math.sin(rot);
  for (let y = -R; y <= R; y++) {
    const span = Math.floor(Math.sqrt(R * R - y * y));
    for (let x = -span; x <= span; x++) {
      const u = Math.min(SIZE - 1.001, Math.max(0, R + c * x + s * y)),
        v = Math.min(SIZE - 1.001, Math.max(0, R - s * x + c * y));
      const ix = Math.floor(u),
        iy = Math.floor(v),
        j = (iy * SIZE + ix) * 3,
        fx = u - ix,
        fy = v - iy;
      const a = (1 - fx) * (1 - fy),
        b = fx * (1 - fy),
        d = (1 - fx) * fy,
        e = fx * fy;
      const i = (CY + y) * stride + 1 + (CX + x) * 3;
      const distance = Math.sqrt(x * x + y * y),
        edge = Math.min(1, R - distance);
      const off = Math.abs(distance - radius) / SCALE;
      const ring = station && off < 48 ? 122 * (1 - smooth(off / 1.35)) + 18 * Math.exp(-off / 3.9) : 0;

      const red = a * disc[j] + b * disc[j + 3] + d * disc[j + 3 * SIZE] + e * disc[j + 3 * SIZE + 3];
      const green = a * disc[j + 1] + b * disc[j + 4] + d * disc[j + 3 * SIZE + 1] + e * disc[j + 3 * SIZE + 4];
      const blue = a * disc[j + 2] + b * disc[j + 5] + d * disc[j + 3 * SIZE + 2] + e * disc[j + 3 * SIZE + 5];
      radiance(
        pixels,
        i,
        pixels[i] + edge * (red + ring),
        pixels[i + 1] + edge * (green + ring * amber[1]),
        pixels[i + 2] + edge * (blue + ring * amber[2])
      );
    }
  }
  const co = Math.cos(ANGLE),
    si = Math.sin(ANGLE),
    tx = CX + radius * co,
    ty = CY + radius * si;
  for (let x = Math.floor(tx - 23 * SCALE); x < WIDTH; x++) {
    const axisY = ty + ((x - tx) * si) / co;
    const half = x < tx + 24 * SCALE ? 24 * SCALE : 3 * SCALE;
    for (let y = Math.max(0, Math.floor(axisY - half)); y <= Math.min(HEIGHT - 1, Math.ceil(axisY + half)); y++) {
      const dx = (x - tx) / SCALE,
        dy = (y - ty) / SCALE,
        along = dx * co + dy * si,
        across = -dx * si + dy * co,
        d2 = dx * dx + dy * dy;
      const filament =
        along >= 0
          ? (station ? 150 : 72) * Math.exp((-2.2 * along) / (R / SCALE)) * Math.exp((-across * across) / 0.46)
          : 0;
      const halo =
        (station ? 110 : 30) * Math.exp(-d2 / (station ? 58 : 30)) + (station ? 24 : 7) * Math.exp(-d2 / 210);
      const core = (station ? 665 : 130) * Math.exp(-d2 / (station ? 9 : 4));
      const i = y * stride + 1 + 3 * x;
      radiance(
        pixels,
        i,
        pixels[i] + filament + halo + core,
        pixels[i + 1] + 0.71 * filament + 0.56 * halo + 0.9 * core,
        pixels[i + 2] + 0.42 * filament + 0.27 * halo + 0.73 * core
      );
    }
  }
  for (let y = 0; y < LABEL.height; y++)
    for (let x = 0; x < LABEL.width; x++) {
      const alpha = label[y * LABEL.width + x] / 255;
      if (!alpha) continue;
      const i = (LABEL.y + y) * stride + 1 + (LABEL.x + x) * 3;
      for (let k = 0; k < 3; k++) pixels[i + k] = Math.round(pixels[i + k] * (1 - alpha) + ivory[k] * alpha);
    }
  for (let y = 0; y < HEIGHT; y++) {
    const i = y * stride;
    for (let x = stride - 1; x >= 4; x--) pixels[i + x] -= pixels[i + x - 3];
    pixels[i] = 1;
  }
  const header = new Uint8Array(13),
    view = new DataView(header.buffer);
  view.setUint32(0, WIDTH);
  view.setUint32(4, HEIGHT);
  header.set([8, 2], 8);
  const zipped = new Blob([pixels]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Blob(
    [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', header),
      chunk('IDAT', new Uint8Array(await new Response(zipped).arrayBuffer())),
      chunk('IEND', new Uint8Array()),
    ],
    { type: 'image/png' }
  );
}
