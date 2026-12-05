// Find: how a typed query matches stations and in what order they are listed.
// Pure, like choose.js, and checked by `pnpm test`.

// Lower case without accents: "São Paulo" -> "sao paulo".
export const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// A broadcaster's name without its channel: "M80 Rádio – 60s" -> "M80 Rádio".
const BRAND_SPLIT = /\s+[-–—|:•·(]\s*/;
export const brandName = (name) => name.split(BRAND_SPLIT)[0].trim() || name;

// How well a station matches (lower is better), or -1 for no match.
// f: the station's folded { place, country, name }; q: the folded query.
export function matchScore(f, q) {
  if (f.place.startsWith(q)) return 0;
  if (f.country.startsWith(q)) return 1;
  if (f.place.includes(q)) return 2;
  if (f.name.includes(q)) return 3;
  if (f.country.includes(q)) return 4;
  return -1;
}

// Matching stations as [score, place, index], best first. Match quality
// decides; among equal matches, picks come first, then by place name.
// labels(i) -> { place, folded: { place, country, name } }
export function findHits(count, q, labels, picks) {
  const hits = [];
  for (let i = 0; i < count; i++) {
    const l = labels(i);
    const sc = matchScore(l.folded, q);
    if (sc >= 0) hits.push([sc, l.place, i]);
  }
  return hits.sort((a, b) => a[0] - b[0] || picks.has(b[2]) - picks.has(a[2]) || a[1].localeCompare(b[1]));
}

// One row per broadcaster at a place: "M80 Rádio – 60s / Ballads / Dance" is
// one station with channels. Keeps the order of the hits.
export function groupByBrand(hits, nameOf) {
  const groups = new Map();
  for (const [, place, i] of hits) {
    const key = `${place}|${fold(brandName(nameOf(i)))}`;
    if (groups.has(key)) groups.get(key).push(i);
    else groups.set(key, [i]);
  }
  return [...groups.values()];
}
