// Find: how a typed query matches stations and in what order they are listed.
// Pure, like choose.js, and checked by `pnpm test`.

import places from './place-aliases.js';

// Lower case without accents: "São Paulo" -> "sao paulo".
export const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

// Country labels and their translations use the same browser locale data.
// Keep English labels on screen regardless of the language used to search.
const englishNames = typeof Intl.DisplayNames === 'function' && new Intl.DisplayNames('en', { type: 'region' });
export function regionName(code) {
  return englishNames && /^[A-Z]{2}$/.test(code) ? englishNames.of(code) : code;
}

// Expand whole place queries in either language. A longer station name still
// uses literal matching, even when it contains one of these aliases.
export function placeAliases(stations) {
  const groups = new Map();
  function add(name, aliases) {
    const key = fold(name);
    const terms = groups.get(key) ?? new Set([key]);
    for (const alias of aliases) terms.add(fold(alias));
    groups.set(key, terms);
  }
  for (const [name, aliases] of Object.entries(places)) add(name, aliases);
  if (englishNames) {
    const territoryNames = { HK: 'Hong Kong', MO: 'Macao' };
    const formats = ['zh-Hans', 'zh-Hant', 'zh-HK'].flatMap(locale =>
      ['long', 'short'].map(style => new Intl.DisplayNames(locale, { type: 'region', style })));
    const codes = new Set(stations.map(s => s.cc));
    for (const code of codes) {
      if (!/^[A-Z]{2}$/.test(code)) continue;
      const name = regionName(code);
      // The directory uses both the city and the full territory name for Hong Kong and Macao.
      const key = territoryNames[code] ?? name;
      add(key, [name, ...formats.map(format => format.of(code)).filter(term => /\p{Script=Han}/u.test(term))]);
    }
  }
  const byTerm = new Map();
  for (const terms of groups.values()) {
    for (const term of terms) byTerm.set(term, terms);
  }
  return byTerm;
}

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
export function findHits(count, q, labels, picks, aliases) {
  const terms = aliases?.get(q) ?? [q];
  const hits = [];
  for (let i = 0; i < count; i++) {
    const l = labels(i);
    let best = Infinity;
    for (const term of terms) {
      const score = matchScore(l.folded, term);
      if (score >= 0) best = Math.min(best, score);
      if (best === 0) break;
    }
    if (Number.isFinite(best)) hits.push([best, l.place, i]);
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
