// Inspect only manifest metadata. Never print request errors, signed URLs or headers.
import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';
import { stations, inspect, visit } from './yunting-origin.js';

const requested = process.argv.slice(2);
const ids = new Set(requested.length ? requested : (process.env.IDS || '').split(',').map(s => s.trim()).filter(Boolean));
const targets = ids.size ? stations.filter(s => ids.has(s.id)) : stations;
if (!targets.length || (ids.size && ids.size !== targets.length)) throw Error('Unknown Yunting station ID');
const browser = await chromium.launch({
  channel: process.env.CHANNEL || undefined,
  proxy: process.env.PROXY ? {server: process.env.PROXY} : undefined,
});
const context = await browser.newContext();
const previous = new Map();
try {
  for (let round = 1; round <= 2; round++) {
    const pending = [];
    await visit(browser, targets, async (station, url) => {
      const at = new Date().toISOString();
      const fingerprint = url && createHash('sha256').update(url.search).digest('hex');
      const renewed = round === 1 ? null : !!fingerprint && !!previous.get(station.id) &&
        previous.get(station.id) !== fingerprint;
      previous.set(station.id, fingerprint);
      const first = url && await inspect(context.request, url);
      pending.push((async () => {
        let second = null;
        if (first !== null) {
          await wait(61000);
          second = await inspect(context.request, url);
        }
        const ok = first !== null && second !== null && second > first && renewed !== false;
        console.log(JSON.stringify({id:station.id, channel:station.channel, at, round, renewed, first, second, ok}));
        if (!ok) process.exitCode = 1;
      })());
      await wait(180);
    });
    await Promise.all(pending);
  }
} catch { console.error('Yunting directory check incomplete'); process.exitCode = 1; }
finally { await browser.close(); }
