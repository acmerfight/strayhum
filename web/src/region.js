// Build the listener's entire directory before assigning indices. Every map
// point, search result, saved ID and automatic choice resolves into this array.
// In both regions: openers ⊆ picks ⊆ candidates. Region changes the data
// passed to the shared chooser; only global editorial IDs can enter these pools.
export function listeningCatalog({ fields, rows, picks = [], cnPlayback, cnSources }, openingIds, { override, edgeRegion } = {}) {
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
    if (mainland && edgeRegion === 'cn' && cnSources?.[station.id]) station.url = cnSources[station.id];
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

// When the whole directory replaces the opening list, every station index the
// page holds is carried over by station ID; a station missing from the new
// list (a release changed it) is let go.
export function carryOver({ current, target, retriedFor, history, heard, dead }, from, to) {
  const carry = i => to.byId.get(from[i]?.id) ?? -1;
  const carryAll = list => [...list].map(carry).filter(i => i >= 0);
  return {
    current: carry(current),
    target: carry(target),
    retriedFor: carry(retriedFor),
    history: carryAll(history),
    heard: new Set(carryAll(heard)),
    dead: new Set(carryAll(dead)),
  };
}
