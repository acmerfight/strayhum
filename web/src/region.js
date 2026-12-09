// Build the listener's entire directory before assigning indices. Every map
// point, search result, saved ID and automatic choice resolves into this array.
// In both regions: openers ⊆ picks ⊆ candidates. Region changes the data
// passed to the shared chooser; only global editorial IDs can enter these pools.
function isMainland({ override, edgeRegion } = {}) {
  return (['cn', 'global'].includes(override) ? override : edgeRegion) === 'cn';
}

// Which source rows this region lists: on the mainland, only rows with playback evidence.
function listedRow(mainland, cnPlayback, count) {
  if (!mainland) return () => true;
  const validRanks = typeof cnPlayback === 'string' && cnPlayback.length === count && !/[^0-6]/.test(cnPlayback);
  return sourceIndex => validRanks && cnPlayback[sourceIndex] !== '0';
}

export function listeningCatalog({ fields, rows, picks = [], cnPlayback, cnSources, cnDeferred = [], backups }, openingIds, where = {}) {
  const { edgeRegion } = where;
  const mainland = isMainland(where);
  const region = mainland ? 'cn' : 'global';
  const listed = listedRow(mainland, cnPlayback, rows.length);
  const stations = [];
  const byId = new Map();
  const ranks = [];
  rows.forEach((row, sourceIndex) => {
    if (!listed(sourceIndex)) return;
    if (mainland) ranks.push(Number(cnPlayback[sourceIndex]));
    const station = Object.fromEntries(fields.map((field, i) => [field, row[i]]));
    if (mainland && edgeRegion === 'cn' && cnSources?.[station.id]) station.url = cnSources[station.id];
    byId.set(station.id, stations.length);
    stations.push(station);
  });

  const selectedPicks = new Set(picks.map(id => byId.get(id))
    .filter(i => i !== undefined && (!mainland || ranks[i] >= 3)));
  // A runtime backup is approved for one region, programme and exact primary.
  if (region === edgeRegion && backups?.[region]) {
    for (const [id, line] of Object.entries(backups[region])) {
      const i = byId.get(id);
      if (i === undefined || (!selectedPicks.has(i) && line?.sameProgramme !== true)) continue;
      const station = stations[i];
      if (line && line.primary === station.url && line.url !== station.url && /^https:\/\//.test(line.url)) {
        station.backupUrl = line.url;
      }
    }
  }
  return {
    stations,
    byId,
    selection: {
      candidates: stations.map((_, i) => i),
      picks: selectedPicks,
      openers: openingIds.filter(id => !mainland || !cnDeferred.includes(id))
        .map(id => byId.get(id)).filter(i => selectedPicks.has(i)),
      ranks: mainland ? ranks : null,
    },
  };
}

// The lights alone, drawn before the directory arrives: the same rows, in the
// same order, as listeningCatalog lists for this region, so light i is station i.
export function listeningLights({ points, cnPlayback }, where = {}) {
  const count = points.length / 2;
  const listed = listedRow(isMainland(where), cnPlayback, count);
  const lights = [];
  for (let i = 0; i < count; i++) if (listed(i)) lights.push({ lat: points[i * 2], lon: points[i * 2 + 1] });
  return lights;
}

// The directory takes over drawn lights only when it lists exactly those places.
export function sameLights(lights, stations) {
  return lights.length === stations.length && lights.every((l, i) => l.lat === stations[i].lat && l.lon === stations[i].lon);
}

// When the whole directory replaces the opening list, every station index the
// page holds is carried over by station ID; a station missing from the new
// list (a release changed it) is let go.
export function carryOver({ current, target, history, heard, dead }, from, to) {
  const carry = i => to.byId.get(from[i]?.id) ?? -1;
  const carryAll = list => [...list].map(carry).filter(i => i >= 0);
  return {
    current: carry(current),
    target: carry(target),
    history: carryAll(history),
    heard: new Set(carryAll(heard)),
    dead: new Set(carryAll(dead)),
  };
}
