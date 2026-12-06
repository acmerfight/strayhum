// Resolve the network once when loading the catalog. Both profiles supply the
// same inputs to the shared selection, playback and search paths.
export function stationSelection({ override, edgeRegion, ranks, count, picks = new Set(), openers = [] }) {
  const region = ['cn', 'global'].includes(override) ? override : edgeRegion;
  const validRanks = typeof ranks === 'string' && ranks.length === count && !/[^0-6]/.test(ranks) && /[1-6]/.test(ranks);
  if (region === 'cn' && validRanks) {
    const verifiedOpeners = [];
    const candidates = [];
    for (let index = 0; index < count; index++) {
      const rank = Number(ranks[index]);
      if (rank > 0) candidates.push(index);
      if (rank >= 3) verifiedOpeners.push(index); // at least one clean minute
    }
    return { ranks, candidates, openers: verifiedOpeners, picks: new Set(verifiedOpeners) };
  }
  return { ranks: null, candidates: Array.from({ length: count }, (_, i) => i), openers, picks };
}
