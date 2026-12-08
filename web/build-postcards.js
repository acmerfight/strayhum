// Typeset at release time so edge requests need neither fonts nor a browser.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { formatCoord, toDisc, RADIUS_SCALE } from './src/geo.js';
import { regionName } from './src/find.js';
import { WIDTH, HEIGHT, CX, CY, R, SIZE, LABEL, printCard } from '../worker/postcard.js';

const require = createRequire(import.meta.url);
const read = path => readFileSync(new URL(path, import.meta.url));
const dir = new URL('./dist/prints/', import.meta.url);
mkdirSync(dir, { recursive: true });
const write = (name, bytes) => writeFileSync(new URL(name, dir), bytes);
const catalog = JSON.parse(read('./public/stations.json'));
const stations = catalog.rows.map(row => Object.fromEntries(catalog.fields.map((f, i) => [f, row[i]])));
const notes = new Map(JSON.parse(read('../scripts/picks.json')).picks.map(pick => [pick.id, pick.why]));
for (const [family, name, style] of [
  ['cormorant-garamond', 'PrintItalic', 'italic'], ['cormorant-garamond', 'PrintRoman', 'normal'],
  ['ibm-plex-mono', 'PrintMono', 'normal'],
]) {
  for (const subset of ['latin', 'latin-ext']) {
    const font = require.resolve(`@fontsource/${family}/files/${family}-${subset}-400-${style}.woff2`);
    if (!GlobalFonts.registerFromPath(font, name)) throw Error('Cannot load ' + font);
  }
}

function stock() {
  const paper = new Uint8Array((WIDTH + 1) * HEIGHT);
  const mark = createCanvas(210, 90).getContext('2d');
  mark.font = 'italic 33px PrintItalic'; mark.fillStyle = '#fff'; mark.fillText('strayhum', 58, 72);
  const ink = mark.getImageData(0, 0, 210, 90).data;
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const d = Math.hypot(x - CX, y - CY);
      let tone = 6 + 10 * Math.max(0, 1 - d / 830);
      if (d < R) {
        const grain = Math.sin(d * 2.47) * 1.1 + Math.sin(d * 0.35);
        tone = 3 + grain + 4 * Math.max(0, 1 - Math.abs(x - CX + 80) / 170);
        if (d < R * 0.075) tone = 0;
      }
      for (const ring of [R, R * 0.075]) {
        const delta = Math.abs(d - ring);
        if (delta < 1.5) tone += 38 * (1 - delta / 1.5);
      }
      if (d < 1.6) tone = 62;
      const a = x < 210 && y < 90 && ink[(y * 210 + x) * 4 + 3];
      paper[y * (WIDTH + 1) + x + 1] = a ? 64 + Math.round(a * 0.40) : Math.max(0, Math.round(tone));
    }
  }
  return paper;
}

function geography() {
  const width = 1440, height = 720;
  const ctx = createCanvas(width, height).getContext('2d');
  const topo = JSON.parse(readFileSync(require.resolve('world-atlas/land-50m.json')));
  const project = geoEquirectangular().scale(width / (2 * Math.PI)).translate([width / 2, height / 2]);
  ctx.beginPath(); geoPath(project, ctx)(feature(topo, topo.objects.land)); ctx.fill();
  const world = ctx.getImageData(0, 0, width, height).data;
  const disc = new Uint8Array(SIZE * SIZE);
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const d = Math.hypot(x, y) / R;
    if (d > 0.994 || d < 0.077) continue;
    const lon = Math.atan2(-y, x), colat = 2 * Math.asin(d / RADIUS_SCALE);
    const px = Math.floor((lon / (2 * Math.PI) + 0.5) * width) % width;
    const py = Math.floor(colat / Math.PI * height);
    disc[(y + R) * SIZE + x + R] = Math.round(world[(py * width + px) * 4 + 3] * 0.065);
  }
  // Faint drypoint marks from real station locations, with only the shared station gilded.
  for (const { lat, lon } of stations) {
    const [u, v] = toDisc(lat, lon);
    const x = R + Math.round(u * R), y = R - Math.round(v * R);
    if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) disc[y * SIZE + x] = 35;
  }
  return disc;
}

const ctx = createCanvas(LABEL.width, LABEL.height).getContext('2d');
function text(value, face, size, min, y, strength) {
  const font = () => { ctx.font = (face === 'PrintItalic' ? 'italic ' : '') + size + 'px ' + face + ', sans-serif'; };
  font();
  while (size > min && ctx.measureText(value).width > LABEL.width - 12) { size--; font(); }
  const chars = Array.from(value);
  while (chars.length && ctx.measureText(value).width > LABEL.width - 12) { chars.pop(); value = chars.join('') + '…'; }
  ctx.fillStyle = `rgba(255,255,255,${strength})`; ctx.fillText(value, 4, y);
}
function label(station) {
  ctx.clearRect(0, 0, LABEL.width, LABEL.height);
  if (station) {
    const { lat, lon, cc, prec, city, name } = station;
    const country = regionName(cc).toUpperCase();
    const location = prec === 'r' ? 'REGIONAL LOCATION' : prec === 'c' ? 'CITY LOCATION' : '';
    const coordinates = location ? '≈ ' + formatCoord(lat, lon) + '  ·  ' + country + '  ·  ' + location : formatCoord(lat, lon) + '  ·  ' + country;
    text(coordinates, 'PrintMono', 14, 10, 32, 0.71);
    text(city || regionName(cc), 'PrintItalic', 82, 33, 128, 1);
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(4, 161, 296, 1);
    text(name, 'PrintRoman', 32, 17, 210, 0.89);
  } else {
    text('Somewhere,', 'PrintItalic', 78, 48, 94, 1);
    text('a song is playing.', 'PrintItalic', 65, 40, 169, 0.94);
  }
  const rgba = ctx.getImageData(0, 0, LABEL.width, LABEL.height).data;
  const mask = new Uint8Array(LABEL.width * LABEL.height);
  for (let i = 0; i < mask.length; i++) mask[i] = rgba[i * 4 + 3];
  return mask;
}

const paper = stock(), land = geography();
write('stock.bin', paper); write('geography.bin', land);
write('record.png', new Uint8Array(await (await printCard(paper, land, label(null), null)).arrayBuffer()));
const template = createHash('sha256').update(paper).update(land).update(read('../worker/postcard.js')).update(read('./src/geo.js')).digest();
const buckets = Map.groupBy(stations, s => s.id.slice(0, 2));
for (const [prefix, rows] of buckets) {
  const index = {}, blocks = [];
  let offset = 0;
  for (const s of rows) {
    const block = deflateSync(label(s), { level: 3 });
    const meta = { name: s.name, place: s.city || regionName(s.cc), lat: s.lat, lon: s.lon, note: notes.get(s.id) };
    const version = createHash('sha256').update(template).update(JSON.stringify(meta)).update(block).digest('hex').slice(0, 16);
    index[s.id] = { ...meta, version, offset, size: block.length };
    blocks.push(block); offset += block.length;
  }
  write(prefix + '.bin', Buffer.concat(blocks));
  write(prefix + '.json', JSON.stringify(index));
}
console.log(`Typeset ${stations.length} station postcards in ${buckets.size} sheets.`);
