// How the record chooses a station for you. Your own choices (a touch on the
// record, a hand turning it, a row in Find) never come through here.
//
// Pure functions: each takes what it needs and returns a station index, so the
// rules can be changed and checked with `pnpm test` without a browser.
//
// The picks (scripts/picks.json) are stations with a sound of their place, a
// steady stream and someone choosing the music. Nothing on screen marks them.

// Stations heard this recently are not chosen again (by count, newest last).
export const RECENT = 30;
export const SELECTION_WINDOW = 50;

// Older tabs stored an array of attempted IDs per Anywhere press.
export function recentSelections(saved) {
  return Array.isArray(saved) ? saved.flat().filter(id => typeof id === 'string').slice(-SELECTION_WINDOW) : [];
}
// Bands measure record radius; westward steps measure longitude in radians.
export const GROOVE_RECENT = 40;
const PICK_BANDS = [0.025, 0.05, 0.08];
const MAX_PICK_STEP = 5 * Math.PI / 6; // 150° west
export const GROOVE_BANDS = [0.012, 0.025, 0.05, 0.1];
export const MIN_STEP = 0.035;
export const SAME_PLACE = 0.006; // a few tens of kilometres

const TAU = Math.PI * 2;

// How far west `to` lies from `from`, once round the record (0..2π).
export function westGap(from, to) {
  const gap = (from.a - to.a) % TAU;
  return gap < 0 ? gap + TAU : gap;
}

// ctx: { stations, picks: Set, heard: Set, history: [], dead: Set,
//        candidates, openers, eligible(station) -> bool, random() -> [0, 1) }
const one = (list, random) => list[Math.floor(random() * list.length)];
const fresh = (ctx, recent) => (i) => ctx.eligible(ctx.stations[i]) && !recent.has(i) && !ctx.dead.has(i);
const recentOf = (ctx, n) => new Set(ctx.history.slice(-n));

// Relax recent history only when every eligible working station was heard recently.
export function pickRandom(ctx) {
  const all = ctx.candidates;
  const pool = all.filter(fresh(ctx, recentOf(ctx, RECENT)));
  if (pool.length) return one(pool, ctx.random);
  const fallback = all.filter(fresh(ctx, new Set()));
  return fallback.length ? one(fallback, ctx.random) : -1;
}

function availableSelection(ctx, excludedIds, i) {
  const station = ctx.stations[i];
  return !excludedIds.has(station.id) && !ctx.dead.has(i) && ctx.eligible(station);
}

// Opening and recovery draw uniformly from the first eligible regional tier.
export function pickOpening(ctx, excludedIds = new Set(), { openersOnly = false } = {}) {
  const available = i => availableSelection(ctx, excludedIds, i);
  const opening = ctx.openers.filter(available);
  if (opening.length) return one(opening, ctx.random);
  if (openersOnly) return -1; // Wait for the complete regional tiers.
  const editorial = [...ctx.picks].filter(available);
  if (editorial.length) return one(editorial, ctx.random);
  const fallback = ctx.candidates.filter(available);
  return fallback.length ? one(fallback, ctx.random) : -1;
}

// A search result can represent several channels. Ties have equal weight,
// including when all channels are unranked. A named channel stays selectable.
export function pickSearchChannel(members, ranks, random = Math.random) {
  if (!ranks || members.length <= 1) return one(members, random);
  const best = Math.max(...members.map(i => Number(ranks[i])));
  return one(members.filter(i => Number(ranks[i]) === best), random);
}

function availableTiers(ctx, excludedIds) {
  const openerIndices = new Set(ctx.openers);
  const opening = [], editorial = [], other = [];
  for (const i of ctx.candidates) {
    if (!availableSelection(ctx, excludedIds, i)) continue;
    if (openerIndices.has(i)) opening.push(i);
    else if (ctx.picks.has(i)) editorial.push(i);
    else other.push(i);
  }
  return [opening, editorial, other];
}

// Give each available tier its share regardless of how many stations it has.
export function pickAnywhere(ctx, excludedIds = new Set()) {
  const [opening, editorial, other] = availableTiers(ctx, excludedIds);
  const openingWeight = opening.length ? 5 : 0;
  const editorialWeight = editorial.length ? 4 : 0;
  const total = openingWeight + editorialWeight + (other.length ? 1 : 0);
  if (!total) return -1;
  const draw = ctx.random() * total;
  if (draw < openingWeight) return one(opening, ctx.random);
  if (draw < openingWeight + editorialWeight) return one(editorial, ctx.random);
  return one(other, ctx.random);
}

// Follow the tightest ring with an unheard regional pick, then its shortest step west.
export function pickAlongGroove(ctx, from) {
  const a = ctx.stations[from];
  if (!a) return pickRandom(ctx);
  const ok = fresh(ctx, recentOf(ctx, GROOVE_RECENT));
  for (const band of PICK_BANDS) {
    let nearest = -1;
    let bestGap = Infinity;
    for (const i of ctx.picks) {
      const station = ctx.stations[i];
      if (ctx.heard.has(i) || Math.abs(station.r - a.r) > band || !ok(i)) continue;
      const gap = westGap(a, station);
      if (gap > MIN_STEP && gap <= MAX_PICK_STEP && gap < bestGap) {
        nearest = i;
        bestGap = gap;
      }
    }
    if (nearest !== -1) return nearest;
  }

  // No unheard pick in reach: resume the full directory's nearest-west search.
  const all = ctx.candidates;
  for (const band of GROOVE_BANDS) {
    const next = [];
    let bestGap = Infinity;
    all.forEach((i) => {
      const s = ctx.stations[i];
      if (i === from || Math.abs(s.r - a.r) > band || !ok(i)) return;
      const gap = westGap(a, s);
      if (gap <= MIN_STEP) return;
      next.push([gap, i]);
      bestGap = Math.min(bestGap, gap);
    });
    if (!next.length) continue;
    const here = next.filter(([gap]) => gap <= bestGap + SAME_PLACE).sort((x, y) => x[0] - y[0]);
    const pick = here.find(([, i]) => ctx.picks.has(i) && !ctx.heard.has(i));
    return (pick || here[0])[1];
  }
  return pickRandom(ctx);
}
