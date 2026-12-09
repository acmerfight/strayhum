import { regionalSources as measuredSources } from '../worker/relay-sources.js';
import { readFileSync } from 'node:fs';
import { tingStations } from './src/radio-sources.js';
import { playbackEvidence } from './cn-evidence.js';

const verifiedPairs = new Map(tingStations.filter(s => s.direct || s.mainlandDirect).map(s => [s.id, s]));

const catalogUrl = new URL('./public/stations.json', import.meta.url);
const evidenceUrl = new URL('../scripts/cn-playback.tsv', import.meta.url);
const trialsUrl = new URL('../scripts/cn-minute-trials.jsonl', import.meta.url);
const exclusionsUrl = new URL('../scripts/cn-exclusions.json', import.meta.url);
const picksUrl = new URL('../scripts/picks.json', import.meta.url);
const OPENING = 'virtual:opening';
const LIGHTS = 'virtual:lights';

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
  const evidence = playbackEvidence(readFileSync(evidenceUrl, 'utf8'), trials);
  const urlColumn = catalog.fields.indexOf('url');
  if (urlColumn < 0) throw new Error('Catalog is missing stream URLs');
  const idColumn = catalog.fields.indexOf('id');
  const overrides = new Map(regionalSources.map(source => [source.id, source]));
  const cnSources = {};
  const cnBackups = {};
  const globalBackups = {};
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
    if (pair?.mainlandDirect && pair.url === direct && evidence.healthy(pair.mainlandDirect)) {
      cnSources[id] = pair.mainlandDirect;
      if (evidence.healthy(direct)) cnBackups[id] = { primary: pair.mainlandDirect, url: direct, sameProgramme: true };
      return evidence.rank(pair.mainlandDirect);
    }
    if (globalBackups[id] && evidence.healthy(pair.url)) cnBackups[id] = globalBackups[id];
    const directRank = evidence.rank(direct);
    if (source?.direct === direct && evidence.canUseAlternate(source)) {
      if (source.recoveryOnly) {
        if (directRank >= 3 && editorialIds.has(id)) cnBackups[id] = { primary: direct, url: source.url };
        return directRank;
      }
      cnSources[id] = source.url;
      return evidence.rank(source.url);
    }
    return directRank;
  });
  const country = catalog.fields.indexOf('cc');
  const cnDeferred = [];
  const cnPlayback = catalog.rows.map((row, index) => {
    const id = row[idColumn], rank = selectedRanks[index];
    if (rank < 3 || row[country] !== 'CN' || !editorialIds.has(id)) return rank;
    const health = evidence.recentHealth(cnSources[id] ?? row[urlColumn]);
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
