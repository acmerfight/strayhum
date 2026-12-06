// Build the listener's entire directory before assigning indices. Every map
// point, search result, saved ID and automatic choice resolves into this array.
export function listeningCatalog({ fields, rows, picks = [], cnPlayback }, openingIds, { override, edgeRegion } = {}) {
  const region = ['cn', 'global'].includes(override) ? override : edgeRegion;
  const mainland = region === 'cn';
  const validRanks = typeof cnPlayback === 'string' && cnPlayback.length === rows.length && !/[^0-6]/.test(cnPlayback);
  const stations = [];
  const byId = new Map();
  const ranks = [];
  rows.forEach((row, sourceIndex) => {
    if (mainland) {
      if (!validRanks || cnPlayback[sourceIndex] === '0') return;
      ranks.push(Number(cnPlayback[sourceIndex]));
    }
    const station = Object.fromEntries(fields.map((field, i) => [field, row[i]]));
    byId.set(station.id, stations.length);
    stations.push(station);
  });

  const selectedPicks = new Set(picks.map(id => byId.get(id))
    .filter(i => i !== undefined && (!mainland || ranks[i] >= 3)));
  return {
    stations,
    byId,
    selection: {
      candidates: stations.map((_, i) => i),
      picks: selectedPicks,
      openers: openingIds.map(id => byId.get(id)).filter(i => selectedPicks.has(i)),
      ranks: mainland ? ranks : null,
    },
  };
}
