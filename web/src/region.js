// Resolve the network once when loading the catalog. Both profiles supply the
// same inputs to the shared selection, playback and search paths.
export function stationSelection({ override, edgeRegion, ranks, count, picks = new Set(), openers = [] }) {
  const region = ['cn', 'global'].includes(override) ? override : edgeRegion;
  const validRanks = typeof ranks === 'string' && ranks.length === count && !/[^0-6]/.test(ranks) && /[1-6]/.test(ranks);
  if (region === 'cn' && validRanks) {
    const byRank = Array.from({ length: 7 }, () => []);
    const candidates = [];
    for (let index = 0; index < count; index++) {
      const rank = Number(ranks[index]);
      if (rank) {
        byRank[rank].push(index);
        candidates.push(index);
      }
    }
    const openingTiers = byRank.slice(3).reverse();
    return { ranks, candidates, openingTiers, picks: new Set(openingTiers.flat()) };
  }
  return { ranks: null, candidates: Array.from({ length: count }, (_, i) => i), openingTiers: [openers], picks };
}
