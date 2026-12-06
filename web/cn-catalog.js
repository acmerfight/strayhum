import { readFileSync } from 'node:fs';

const catalogUrl = new URL('./public/stations.json', import.meta.url);
const evidenceUrl = new URL('../scripts/cn-playback.tsv', import.meta.url);
const picksUrl = new URL('../scripts/picks.json', import.meta.url);
const OPENING = 'virtual:opening';

// Keep ranks and rows in the same response, even across a rolling release.
// Match the verified URL so a changed stream must earn its own rank.
export function buildCatalog(catalog) {
  return JSON.stringify(rankedCatalog(catalog));
}

function rankedCatalog(catalog = JSON.parse(readFileSync(catalogUrl, 'utf8'))) {
  const ranks = new Map();
  for (const line of readFileSync(evidenceUrl, 'utf8').split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const [rank, url] = line.split('\t');
    if (!/^[1-6]$/.test(rank) || !url?.startsWith('https://') || ranks.has(url)) {
      throw new Error('Invalid or duplicate CN playback evidence');
    }
    ranks.set(url, rank);
  }
  const urlColumn = catalog.fields.indexOf('url');
  if (urlColumn < 0) throw new Error('Catalog is missing stream URLs');
  catalog.cnPlayback = catalog.rows.map(row => ranks.get(row[urlColumn]) ?? '0').join('');
  return catalog;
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
    cnPlayback: kept.map(i => catalog.cnPlayback[i]).join(''),
  };
}

export function mainlandCatalog() {
  return {
    name: 'mainland-catalog',
    resolveId(id) {
      return id === OPENING ? `\0${OPENING}` : null;
    },
    load(id) {
      return id === `\0${OPENING}` ? `export default ${JSON.stringify(openingCatalog())};` : null;
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'stations.json', source: buildCatalog() });
    },
    configureServer(server) {
      server.middlewares.use('/stations.json', (_request, response) => {
        response.setHeader('Content-Type', 'application/json');
        response.end(buildCatalog());
      });
    },
  };
}
