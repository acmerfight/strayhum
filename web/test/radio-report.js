import { readFileSync } from 'node:fs';
import { buildCatalog } from '../cn-catalog.js';

const results = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(line => JSON.parse(line));
const { rows, picks } = JSON.parse(buildCatalog());
const names = new Map(rows.map(([id, name]) => [id, name]));
const valid = results.filter(r => r.error !== 'harness');
const passed = valid.filter(r => r.ok);
const times = passed.map(r => r.start).sort((a,b) => a-b);
const percentile = p => times.length ? times[Math.ceil(p * times.length) - 1].toFixed(2) + ' s' : '—';
const priority = valid.filter(r => !r.ok && picks.includes(r.id));
console.log('## Radio transport · ' + results[0].region + ' · ' + results[0].seconds + ' s');
console.log('Continuous playback ' + passed.length + '/' + valid.length + ' · Inconclusive ' + (results.length - valid.length));
console.log('\nMedia start among passes · p50 ' + percentile(0.5) + ' · p95 ' + percentile(0.95));
console.log('\nEditorial stations for review · ' + priority.length);
for (const {id} of priority) console.log('- ' + names.get(id).replace(/[^\p{L}\p{N} .-]/gu, ' ') + ' (' + id + ')');
console.log('\nMedia clock only. No sound classification or automatic catalog edits.');
if (valid.length !== results.length || new Set(results.map(r => r.id + "/" + r.line)).size !== results.length) {
  throw Error('Incomplete or duplicate observations. Check the transport artifact.');
}
