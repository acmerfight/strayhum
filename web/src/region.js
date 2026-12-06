// Resolve the network once when loading the catalog. Both profiles supply the
// same inputs to the shared selection, playback and search paths.
export function stationSelection({ override, edgeRegion, ranks, count, picks = new Set(), openers = [] }) {
  const region = ['cn', 'global'].includes(override) ? override : edgeRegion;
  const validRanks = typeof ranks === 'string' && ranks.length === count && !/[^0-6]/.test(ranks) && /[1-6]/.test(ranks);
  if (region === 'cn' && validRanks) {
    const candidates = [];
    for (let index = 0; index < count; index++) {
      if (Number(ranks[index]) > 0) candidates.push(index);
    }
    const cleanMinute = index => Number(ranks[index]) >= 3;
    return { ranks, candidates, openers: openers.filter(cleanMinute), picks: new Set([...picks].filter(cleanMinute)) };
  }
  return { ranks: null, candidates: Array.from({ length: count }, (_, i) => i), openers, picks };
}
