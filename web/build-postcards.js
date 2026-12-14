// Typeset at release time so edge requests need neither fonts nor a browser.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { toDisc, RADIUS_SCALE, sunVector } from './src/geo.js';
import { stationLabel } from './src/station-label.js';
import { whereOf } from './src/where.js';
import { regionName } from './src/find.js';
import { buildCatalog } from './cn-catalog.js';
import { SCALE, WIDTH, HEIGHT, CX, CY, R, SIZE, LABEL, printCard } from '../worker/postcard.js';

const require = createRequire(import.meta.url);
const read = (path) => readFileSync(new URL(path, import.meta.url));
const dir = new URL('./dist/prints/', import.meta.url);
mkdirSync(dir, { recursive: true });
const write = (name, bytes) => writeFileSync(new URL(name, dir), bytes);
const catalog = JSON.parse(buildCatalog());
const stations = catalog.rows.map((row) => Object.fromEntries(catalog.fields.map((f, i) => [f, row[i]])));
for (const [family, alias, weight, style] of [
  ['cormorant-garamond', 'City', 300, 'italic'],
  ['cormorant-garamond', 'Signature', 400, 'italic'],
  ['cormorant-garamond', 'Roman', 400, 'normal'],
  ['ibm-plex-mono', 'Dial', 400, 'normal'],
]) {
  for (const subset of ['latin', 'latin-ext']) {
    const f = require.resolve(`@fontsource/${family}/files/${family}-${subset}-${weight}-${style}.woff2`);
    if (!GlobalFonts.registerFromPath(f, alias)) throw Error(f);
  }
}
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
function stock() {
  const row = 1 + WIDTH * 3,
    rgb = new Uint8Array(row * HEIGHT);
  const logoWidth = Math.ceil(170 * SCALE),
    logoHeight = Math.ceil(80 * SCALE);
  const logo = createCanvas(logoWidth, logoHeight).getContext('2d');
  logo.scale(SCALE, SCALE);
  logo.fillStyle = '#ece6d9';
  logo.font = 'italic 26px Signature';
  logo.fillText('strayhum', 56, 54);
  const ink = logo.getImageData(0, 0, logoWidth, logoHeight).data;
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const dx = x - CX,
        dy = y - CY,
        r = Math.hypot(dx, dy) / SCALE,
        t = Math.atan2(-dy, dx);
      const i = row * y + 1 + x * 3;
      const glow = Math.exp(-((r / 365) ** 2)),
        warm = Math.exp(-(((x / SCALE + 100) / 430) ** 2 + ((y / SCALE - 780) / 350) ** 2));
      const room = [10 + 9 * glow + 3 * warm, 14 + 12 * glow + 2 * warm, 19 + 16 * glow + warm];
      const labelShade = 1 - 0.14 * Math.exp(-(((x / SCALE - 138) / 205) ** 2 + ((y / SCALE - 508) / 100) ** 2));
      const inside = clamp((R / SCALE + 0.5 - r) * SCALE);
      const sheen = 0.65 * Math.abs(Math.cos(t - 0.95)) ** 8 + 0.35 * Math.abs(Math.cos(t + 0.6)) ** 18;
      const groove = (0.5 + 0.5 * Math.cos(r * 1.86)) ** 8;
      const highlight = sheen * (3 + 10 * groove) * smooth(((r * SCALE) / R - 0.1) / 0.25) + 1.8 * groove;
      const rim = 24 * Math.exp(-((r - R / SCALE + 0.8) ** 2) / 0.62);
      const spindle = 93 * Math.exp((-r * r) / 1.9) + 21 * Math.exp(-((r - (R / SCALE) * 0.075) ** 2) / 0.49);
      const center = r < (R / SCALE) * 0.075 ? 0.46 : 1;
      const plate = [7, 10, 14].map((v, k) => v * center + [0.7, 0.8, 1][k] * highlight + rim + spindle);
      const a = x < logoWidth && y < logoHeight ? (ink[(y * logoWidth + x) * 4 + 3] / 255) * 0.9 : 0;
      for (let k = 0; k < 3; k++)
        rgb[i + k] = Math.round(
          ((1 - inside) * room[k] * labelShade + inside * plate[k]) * (1 - a) + [236, 230, 217][k] * a
        );
    }
  return rgb;
}
function discTexture() {
  const w = 2048,
    h = 1024,
    c = createCanvas(w, h).getContext('2d');
  const topo = JSON.parse(readFileSync(require.resolve('world-atlas/land-50m.json')));
  c.beginPath();
  geoPath(
    geoEquirectangular()
      .scale(w / (2 * Math.PI))
      .translate([w / 2, h / 2]),
    c
  )(feature(topo, topo.objects.land));
  c.fill();
  const world = c.getImageData(0, 0, w, h).data,
    tex = new Float32Array(SIZE * SIZE * 3);
  // Fixed light direction makes the same release render identically on every build.
  const sun = sunVector(new Date('2026-12-08T12:00:00Z'));
  const daylight = (lat, lon) =>
    smooth(
      (Math.cos(lat) * (Math.cos(lon) * sun[0] + Math.sin(lon) * sun[1]) + Math.sin(lat) * sun[2] + 0.18) / 0.36
    );
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const dx = x - R,
        dy = y - R,
        r = Math.hypot(dx, dy) / R;
      if (r >= 1 || r < 0.078) continue;
      const lon = Math.atan2(-dy, dx),
        colat = 2 * Math.asin(r / RADIUS_SCALE);
      const gx = Math.min(w - 1, Math.floor((lon / (2 * Math.PI) + 0.5) * w)),
        gy = Math.min(h - 1, Math.floor((colat / Math.PI) * h));
      const l = world[4 * (gy * w + gx) + 3] / 255,
        d = daylight(Math.PI / 2 - colat, lon);
      const i = 3 * (y * SIZE + x);
      for (let k = 0; k < 3; k++) tex[i + k] = l * ([12, 15, 19][k] + d * [11, 12, 13][k]);
    }
  const cell = (0.6 * 6 * SCALE) / R,
    grid = new Map(),
    key = (x, y) => x * 100003 + y;
  const marks = stations.map((s) => {
    const [u, v] = toDisc(s.lat, s.lon),
      gx = Math.floor(u / cell),
      gy = Math.floor(v / cell);
    grid.set(key(gx, gy), (grid.get(key(gx, gy)) || 0) + 1);
    return { s, u, v, gx, gy };
  });
  function splat(x, y, energy, color) {
    const ix = Math.floor(x),
      iy = Math.floor(y);
    if (ix < 0 || ix + 1 >= SIZE || iy < 0 || iy + 1 >= SIZE) return;
    const fx = x - ix,
      fy = y - iy,
      j = 3 * (iy * SIZE + ix);
    for (const [di, weight] of [
      [0, (1 - fx) * (1 - fy)],
      [3, fx * (1 - fy)],
      [3 * SIZE, (1 - fx) * fy],
      [3 * SIZE + 3, fx * fy],
    ])
      for (let k = 0; k < 3; k++) tex[j + di + k] += energy * weight * color[k];
  }
  for (const { s, u, v, gx, gy } of marks) {
    let n = 0;
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) n += grid.get(key(gx + x, gy + y)) || 0;
    const density = (1 + (n - 1) / 4) ** -0.6,
      r = Math.hypot(u, v),
      ang = Math.atan2(v, u);
    const day = daylight((s.lat * Math.PI) / 180, (s.lon * Math.PI) / 180);
    const color = [1, 0.706, 0.42].map((c, k) => c * (1 - day) + [0.737, 0.784, 0.847][k] * day);
    const seed = parseInt(s.id.slice(0, 8), 16) / 4294967296;
    const len = (0.05 + 0.2 * seed * seed) / Math.max(0.35, r),
      arc = len * r * R,
      steps = Math.max(1, Math.ceil(arc * 1.25));
    for (let p = 0; p < steps; p++) {
      const f = p / steps,
        a = ang - len * f;
      const px = R + r * R * Math.cos(a),
        py = R - r * R * Math.sin(a),
        energy = ((41 - 16 * day) * density * (1 - f) ** 2 * arc) / steps;
      splat(px, py, energy, color);
      splat(px + Math.cos(a), py - Math.sin(a), energy * 0.5, color);
      splat(px - Math.cos(a), py + Math.sin(a), energy * 0.5, color);
    }
    const power = (210 - 63 * day) * density * (0.8 + 0.5 * seed),
      xx = R + u * R,
      yy = R - v * R;
    for (let oy = -2; oy <= 2; oy++)
      for (let ox = -2; ox <= 2; ox++)
        splat(xx + ox, yy + oy, power * Math.exp(-(ox * ox + oy * oy) / 1.65), color);
  }
  return Uint8Array.from(tex, (v) => Math.min(255, Math.round(v)));
}
const ctx = createCanvas(LABEL.width, LABEL.height).getContext('2d');
ctx.scale(SCALE, SCALE);
function label(station) {
  ctx.clearRect(0, 0, LABEL.width / SCALE, LABEL.height / SCALE);
  function text(value, face, size, style, y, opacity, tracking = 0) {
    const available = LABEL.width / SCALE - 4;
    const measure = (str) =>
      tracking
        ? Array.from(str).reduce((width, ch) => width + ctx.measureText(ch).width + tracking, -tracking)
        : ctx.measureText(str).width;
    for (; size >= 10; size--) {
      ctx.font = `${style} ${size}px ${face}, sans-serif`;
      if (measure(value) <= available) break;
    }
    if (measure(value) > available) {
      const chars = Array.from(value);
      while (chars.length && measure(chars.join('') + '…') > available) chars.pop();
      value = chars.join('') + '…';
    }
    ctx.fillStyle = `rgba(255,255,255,${opacity})`;
    if (!tracking) {
      ctx.fillText(value, 1, y);
      return;
    }
    let x = 1;
    for (const ch of value) {
      ctx.fillText(ch, x, y);
      x += ctx.measureText(ch).width + tracking;
    }
  }
  if (station) {
    text(whereOf(station).toUpperCase(), 'Dial', 11, 'normal', 56, 0.72, 1.76);
    text(station.city || regionName(station.cc), 'City', 52, 'italic', 116, 1);
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.fillRect(1, 139, 148, 1);
    text(station.name, 'Roman', 21, 'normal', 169, 0.88);
  } else {
    text('Somewhere,', 'Roman', 46, 'normal', 82, 1);
    text('a song is playing.', 'City', 46, 'italic', 126, 1);
    text('The Earth, pressed onto one record of light.', 'Roman', 16, 'normal', 162, 0.76);
  }
  const rgba = ctx.getImageData(0, 0, LABEL.width, LABEL.height).data;
  const alpha = new Uint8Array(LABEL.width * LABEL.height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[4 * i + 3];
  return alpha;
}
const paper = stock(),
  land = discTexture();
write('stock.rgb', paper);
write('disc.rgb', land);
const cover = new Uint8Array(await (await printCard(paper, land, label(null), null)).arrayBuffer());
write('record-1600.png', cover);
write('record.png', cover); // Existing shared homepage image URL.
const template = createHash('sha256')
  .update(paper)
  .update(land)
  .update(read('../worker/postcard.js'))
  .update(read('./src/geo.js'))
  .digest();
const buckets = Map.groupBy(stations, (s) => s.id.slice(0, 2));
for (const [prefix, rows] of buckets) {
  const index = {},
    blocks = [];
  let offset = 0;
  for (const s of rows) {
    const name = stationLabel(s);
    const block = deflateSync(label({ ...s, name }), { level: 3 });
    const meta = { name, place: s.city || regionName(s.cc), lat: s.lat, lon: s.lon, note: catalog.notes[s.id] };
    const version = createHash('sha256')
      .update(template)
      .update(JSON.stringify(meta))
      .update(block)
      .digest('hex')
      .slice(0, 16);
    index[s.id] = { ...meta, version, offset, size: block.length };
    blocks.push(block);
    offset += block.length;
  }
  write(prefix + '.bin', Buffer.concat(blocks));
  write(prefix + '.json', JSON.stringify(index));
}
console.log(`Typeset ${stations.length} station postcards in ${buckets.size} sheets.`);
