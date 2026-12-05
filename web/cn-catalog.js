import { readFileSync } from 'node:fs';

const catalogUrl = new URL('./public/stations.json', import.meta.url);
const evidenceUrl = new URL('../scripts/cn-playback.tsv', import.meta.url);

// Keep ranks and rows in the same response, even across a rolling release.
// Match the verified URL so a changed stream must earn its own rank.
export function buildCatalog() {
  const catalog = JSON.parse(readFileSync(catalogUrl, 'utf8'));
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
  return JSON.stringify(catalog);
}

export function mainlandCatalog() {
  return {
    name: 'mainland-catalog',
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
