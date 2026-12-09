import { regionalSources as measuredSources } from '../worker/relay-sources.js';
import { readFileSync } from 'node:fs';
import { tingStations } from './src/station-playlists.js';

const verifiedPairs = new Map(tingStations.filter(s => s.direct || s.mainlandDirect).map(s => [s.id, s]));

const catalogUrl = new URL('./public/stations.json', import.meta.url);
const evidenceUrl = new URL('../scripts/cn-playback.tsv', import.meta.url);
const trialsUrl = new URL('../scripts/cn-minute-trials.jsonl', import.meta.url);
const exclusionsUrl = new URL('../scripts/cn-exclusions.json', import.meta.url);
const picksUrl = new URL('../scripts/picks.json', import.meta.url);
const OPENING = 'virtual:opening';
const LIGHTS = 'virtual:lights';

function cleanMinute({ finished, media, gap, loud }) {
  return finished && media >= 60 && gap !== null && gap < 1 && (loud === null || loud >= 2);
}

// Directory and editorial ranks retain historical evidence. For a source that
// used to play reliably, route around a new outage only after a paired recheck.
export function recheckedAlternates(sources, trials) {
  const recent = new Map(sources.flatMap(({ direct, url }) => [[direct, []], [url, []]]));
  for (const trial of trials) recent.get(trial.url)?.push(trial);
  for (const matches of recent.values()) matches.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return new Set(sources.filter(({ direct, url }) => {
    const original = recent.get(direct).slice(0, 2);
    const alternate = recent.get(url).slice(0, 2);
    return original.length === 2 && original.every(t => !cleanMinute(t)) &&
      alternate.length === 2 && alternate.every(cleanMinute) &&
      Date.parse(alternate[1].at) > Date.parse(original[0].at);
  }).map(source => source.url));
}

// A longer trial can establish additional evidence. A failed attempt never
// erases sound or uninterrupted playback already observed on the same URL.
export function playbackRanks(shortChecks, minuteTrials) {
  const ranks = new Map();
  for (const line of shortChecks.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const [rank, url] = line.split('\t');
    if (!/^[12]$/.test(rank) || !url?.startsWith('https://')) {
      throw new Error('Invalid CN short playback evidence');
    }
    ranks.set(url, Math.max(ranks.get(url) ?? 0, Number(rank)));
  }

  const seen = new Set();
  const cleanStarts = new Map();
  const nonnegative = n => Number.isFinite(n) && n >= 0;
  for (const trial of minuteTrials) {
    const { at, url, start, media, wall, gap, loud, finished } = trial;
    const key = JSON.stringify([url, at]);
    if (!url?.startsWith('https://') || !Number.isFinite(Date.parse(at)) || seen.has(key) ||
        !nonnegative(media) || !(start === null || nonnegative(start)) || !(gap === null || nonnegative(gap)) ||
        !(loud === null || (Number.isInteger(loud) && loud >= 0)) || typeof finished !== 'boolean' ||
        (wall !== undefined && !nonnegative(wall)) || (media > 0 && (start === null || gap === null)) ||
        (finished && (media < 60 || wall < 60))) {
      throw new Error('Invalid or duplicate CN minute trial: ' + key);
    }
    seen.add(key);
    const heard = loud >= 2;
    const playing = media >= 8 && (heard || loud === null);
    const shortRank = playing ? 2 : heard ? 1 : 0;
    ranks.set(url, Math.max(ranks.get(url) ?? 0, shortRank));
    if (cleanMinute(trial)) {
      if (!cleanStarts.has(url)) cleanStarts.set(url, []);
      cleanStarts.get(url).push(start);
    }
  }
  for (const [url, starts] of cleanStarts) {
    starts.sort((a, b) => a - b);
    const secondFastest = starts[1] ?? Infinity;
    let rank = starts.length === 1 ? 3 : 4;
    if (secondFastest <= 10) rank = 5;
    if (secondFastest <= 8) rank = 6;
    ranks.set(url, rank);
  }
  return ranks;
}

// Historical evidence still controls admission and paired source changes.
// Separately, keep a run of poor recent results out of automatic promotion.
// A single failed probe cannot suspend a station or restore a suspended one.
export function recentHealth(trials, url) {
  const recent = trials.filter(t => t.url === url)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 3);
  if (recent.length < 2) return 'unchanged';
  const clean = recent.filter(cleanMinute);
  if (recent.length - clean.length >= 2) return 'unreliable';
  const fast = clean.filter(t => t.start !== null && t.start <= 8);
  if (recent.length - fast.length >= 2) return 'slow';
  return 'unchanged';
}

// Keep ranks and rows in the same response, even across a rolling release.
// Match the verified URL so a changed stream must earn its own rank.
export function buildCatalog(catalog, regionalSources, exclusions) {
  return JSON.stringify(rankedCatalog(catalog, regionalSources, exclusions));
}

// Curator notes belong to the share metadata, not the listener's directory.
function browserCatalog() {
  const { notes, ...directory } = rankedCatalog();
  return JSON.stringify(directory);
}

function rankedCatalog(catalog = JSON.parse(readFileSync(catalogUrl, 'utf8')), regionalSources = measuredSources,
  exclusions = JSON.parse(readFileSync(exclusionsUrl, 'utf8'))) {
  const trials = readFileSync(trialsUrl, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  const ranks = playbackRanks(readFileSync(evidenceUrl, 'utf8'), trials);
  const urlColumn = catalog.fields.indexOf('url');
  if (urlColumn < 0) throw new Error('Catalog is missing stream URLs');
  const idColumn = catalog.fields.indexOf('id');
  const overrides = new Map(regionalSources.map(source => [source.id, source]));
  // An unmeasured original is still the default. A tested alternate alone
  // cannot establish that listeners need a different route.
  const failedUrls = new Set(trials.filter(trial => !cleanMinute(trial)).map(trial => trial.url));
  const rechecked = recheckedAlternates(regionalSources, trials);
  const cnSources = {};
  const cnBackups = {};
  const globalBackups = {};
  const healthy = url => (ranks.get(url) ?? 0) >= 4 && recentHealth(trials, url) === 'unchanged';
  const editorialIds = new Set(catalog.picks);
  const selectedRanks = catalog.rows.map(row => {
    const id = row[idColumn], direct = row[urlColumn], source = overrides.get(id);
    const pair = verifiedPairs.get(id);
    // A broadcaster may be reliable only in China. Never expose that line as
    // the global fallback. Both sides are bound to this exact station and URL.
    if (pair?.direct && pair.direct === direct) {
      globalBackups[id] = { primary: direct, url: pair.url, sameProgramme: true };
    }
    if (exclusions[id] === direct) return 0;
    if (pair?.mainlandDirect && pair.url === direct && healthy(pair.mainlandDirect)) {
      cnSources[id] = pair.mainlandDirect;
      if (healthy(direct)) cnBackups[id] = { primary: pair.mainlandDirect, url: direct, sameProgramme: true };
      return ranks.get(pair.mainlandDirect);
    }
    if (globalBackups[id] && healthy(pair.url)) cnBackups[id] = globalBackups[id];
    const directRank = ranks.get(direct) ?? 0;
    if (source?.direct === direct && failedUrls.has(direct) && (ranks.get(source.url) ?? 0) >= 4 &&
        (directRank < 4 || rechecked.has(source.url))) {
      if (source.recoveryOnly) {
        if (directRank >= 3 && catalog.picks?.includes(id)) cnBackups[id] = { primary: direct, url: source.url };
        return directRank;
      }
      cnSources[id] = source.url;
      return ranks.get(source.url);
    }
    return directRank;
  });
  const country = catalog.fields.indexOf('cc');
  const cnDeferred = [];
  const cnPlayback = catalog.rows.map((row, index) => {
    const id = row[idColumn], rank = selectedRanks[index];
    if (rank < 3 || row[country] !== 'CN' || !editorialIds.has(id)) return rank;
    const health = recentHealth(trials, cnSources[id] ?? row[urlColumn]);
    if (health === 'unreliable') return 2;
    if (health === 'slow') {
      cnDeferred.push(id);
      return Math.min(rank, 5);
    }
    return rank;
  }).join('');
  const notes = Object.fromEntries(JSON.parse(readFileSync(picksUrl, 'utf8')).picks
    .filter(pick => editorialIds.has(pick.id))
    .map(pick => [pick.id, (pick.note ?? pick.why)?.trim()])
    .filter(([, note]) => note));
  return {
    ...catalog,
    notes,
    cnPlayback,
    ...(cnDeferred.length && { cnDeferred }),
    cnSources: Object.keys(cnSources).length ? cnSources : undefined,
    ...((Object.keys(cnBackups).length || Object.keys(globalBackups).length) && {
      backups: {
        ...catalog.backups,
        cn: { ...catalog.backups?.cn, ...cnBackups },
        global: { ...catalog.backups?.global, ...globalBackups },
      },
    }),
  };
}

// The opening stations' rows, ranks and picks, in the catalog's own shape, so
// the page can drop the needle before the whole catalog has arrived.
export function openingCatalog(catalog = rankedCatalog(), openers = JSON.parse(readFileSync(picksUrl, 'utf8')).openers) {
  const ids = new Set(openers);
  const idColumn = catalog.fields.indexOf('id');
  const kept = catalog.rows.flatMap((row, i) => (ids.has(row[idColumn]) ? [i] : []));
  return {
    fields: catalog.fields,
    rows: kept.map(i => catalog.rows[i]),
    picks: (catalog.picks ?? []).filter(id => ids.has(id)),
    ...(catalog.cnDeferred && { cnDeferred: catalog.cnDeferred.filter(id => ids.has(id)) }),
    ...(catalog.cnSources && { cnSources: Object.fromEntries(Object.entries(catalog.cnSources).filter(([id]) => ids.has(id))) }),
    ...(catalog.backups && { backups: Object.fromEntries(Object.entries(catalog.backups).map(([region, lines]) =>
      [region, Object.fromEntries(Object.entries(lines).filter(([id]) => ids.has(id)))])) }),
    cnPlayback: kept.map(i => catalog.cnPlayback[i]).join(''),
  };
}

// Every row's position and regional evidence, a twentieth of the directory:
// enough to draw the record's lights before the rest arrives.
export function lightsCatalog(catalog = rankedCatalog()) {
  const lat = catalog.fields.indexOf('lat'), lon = catalog.fields.indexOf('lon');
  if (lat < 0 || lon < 0) throw new Error('Catalog is missing coordinates');
  return { points: catalog.rows.flatMap(row => [row[lat], row[lon]]), cnPlayback: catalog.cnPlayback };
}

export function mainlandCatalog() {
  let serving = false, base = '/';
  return {
    name: 'mainland-catalog',
    configResolved(config) {
      serving = config.command === 'serve';
      base = config.base;
    },
    resolveId(id) {
      return id === OPENING || id === LIGHTS ? `\0${id}` : null;
    },
    load(id) {
      if (id === `\0${OPENING}`) return `export default ${JSON.stringify(openingCatalog())};`;
      if (id !== `\0${LIGHTS}`) return null;
      if (serving) return `export default '/lights.json';`;
      // Hashed with the build that reads it, so it is cached for good and never mismatched.
      const ref = this.emitFile({ type: 'asset', name: 'lights.json', source: JSON.stringify(lightsCatalog()) });
      return `export default import.meta.ROLLUP_FILE_URL_${ref};`;
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'stations.json', source: browserCatalog() });
    },
    // The page asks for the lights only once its script has run. Announcing
    // them in the HTML lets the browser fetch them alongside the script, at a
    // priority below the styles, script and fonts the first paint needs. The
    // attributes match that same-origin fetch(), so the response is reused.
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        if (!bundle) return;
        const lights = Object.values(bundle).find(file => file.type === 'asset' && file.names?.includes('lights.json'));
        if (!lights) throw new Error('The build emitted no lights file');
        return [{
          tag: 'link',
          attrs: { rel: 'preload', href: base + lights.fileName, as: 'fetch', crossorigin: true, fetchpriority: 'low' },
          injectTo: 'head',
        }];
      },
    },
    configureServer(server) {
      server.middlewares.use('/stations.json', (_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.end(browserCatalog());
      });
      server.middlewares.use('/lights.json', (_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.end(JSON.stringify(lightsCatalog()));
      });
    },
  };
}
