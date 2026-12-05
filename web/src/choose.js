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
// Anywhere: the share of presses that go to the picks, at first and after.
export const EARLY_ANYWHERES = 3;
export const PICK_SHARE_EARLY = 0.80;
export const PICK_SHARE_LATER = 0.50;
export const ANYWHERE_RECENT = 50;
// The groove: how far from the station's ring (record radius) the next place
// may lie, tried narrowest first; the least step west (radians); and how close
// in longitude stations count as one place, where an unheard pick goes first.
export const GROOVE_RECENT = 40;
export const GROOVE_BANDS = [0.012, 0.025, 0.05, 0.1];
export const MIN_STEP = 0.035;
export const SAME_PLACE = 0.006; // a few tens of kilometres

const TAU = Math.PI * 2;

// How far west `to` lies from `from`, once round the record (0..2π).
export const westGap = (from, to) => (((from.a - to.a) % TAU) + TAU) % TAU;

// ctx: { stations, picks: Set, heard: Set, history: [], dead: Set,
//        candidates, openingTiers, eligible(station) -> bool, random() -> [0, 1) }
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

// A pick, or -1 when none fits (Night only, all heard lately).
function pickFromPicks(ctx, picks) {
  const list = [...picks].filter(fresh(ctx, recentOf(ctx, RECENT)));
  return list.length ? one(list, ctx.random) : -1;
}

// The intro, resting needle and first keyboard step all try the opening tiers
// in order, then the wider pool. A failed attempt follows the same route.
export function pickOpening(ctx) {
  for (const tier of ctx.openingTiers) {
    const index = pickFromPicks(ctx, tier);
    if (index >= 0) return index;
  }
  return pickRandom(ctx);
}

// A search result can represent several channels. Ties have equal weight,
// including when all channels are unranked. A named channel stays selectable.
export function pickSearchChannel(members, ranks, random = Math.random) {
  if (!ranks || members.length <= 1) return one(members, random);
  const best = Math.max(...members.map(i => Number(ranks[i])));
  return one(members.filter(i => Number(ranks[i]) === best), random);
}

// Both Anywhere pools exclude the same station IDs, including on a failed start.
export function pickAnywhere(ctx, nth, excludedIds = new Set()) {
  const isFresh = fresh(ctx, recentOf(ctx, RECENT));
  const available = i => !excludedIds.has(ctx.stations[i].id) && isFresh(i);
  if (ctx.random() < (nth <= EARLY_ANYWHERES ? PICK_SHARE_EARLY : PICK_SHARE_LATER)) {
    const picks = [...ctx.picks].filter(available);
    if (picks.length) return one(picks, ctx.random);
  }
  const pool = ctx.candidates.filter(available);
  return pool.length ? one(pool, ctx.random) : -1;
}

// The next place along the groove: roughly the same latitude, further west.
// The order is the Earth's. Only where several stations sit at that next
// longitude (a city) does an unheard pick among them go first.
export function pickAlongGroove(ctx, from) {
  const a = ctx.stations[from];
  if (!a) return pickRandom(ctx);
  const ok = fresh(ctx, recentOf(ctx, GROOVE_RECENT));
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
