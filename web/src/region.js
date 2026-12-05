// The edge sees the website request's exit IP. The query override also works
// when the website and its streams leave through different networks.
export function mainlandSelection(override, edgeRegion, ranks, count) {
  const region = ['cn', 'global'].includes(override) ? override : edgeRegion;
  if (region !== 'cn' || typeof ranks !== 'string' || ranks.length !== count || /[^0-6]/.test(ranks)) return null;

  const byRank = Array.from({ length: 7 }, () => []);
  const candidates = [];
  for (let index = 0; index < count; index++) {
    const rank = Number(ranks[index]);
    if (rank) {
      byRank[rank].push(index);
      candidates.push(index);
    }
  }
  if (!candidates.length) return null;
  const openingTiers = byRank.slice(3).reverse();
  return { ranks, candidates, openingTiers, picks: new Set(openingTiers.flat()) };
}

// A grouped search hit represents several channels. An explicit single-channel
// result remains selectable even if its stream has no mainland evidence.
export function pickSearchChannel(members, selection, random = Math.random) {
  let pool = members;
  if (selection && members.length > 1) {
    const best = Math.max(...members.map(index => Number(selection.ranks[index])));
    pool = members.filter(index => Number(selection.ranks[index]) === best);
  }
  return pool[Math.floor(random() * pool.length)];
}
