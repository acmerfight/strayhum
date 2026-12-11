// Persist audible media seconds only. Merge local increments with the latest
// stored snapshot so a tab does not routinely overwrite another tab's stations.
export const EMBER_LIFETIME = 48 * 3600;
export const EMBER_HALF_LIFE = 12 * 3600;

export class RecentEmbers {
  constructor(store) {
    this.store = store;
    this.pending = new Map();
    this.savedAt = 0;
  }

  heard(id, seconds, now = Date.now()) {
    if (!id || !(seconds > 0) || !Number.isFinite(seconds)) return;
    this.pending.set(id, { id, seconds: (this.pending.get(id)?.seconds ?? 0) + seconds, at: now });
    if (now - this.savedAt >= 30000) this.flush(now);
  }

  flush(now = Date.now(), prune = false) {
    if (!prune && !this.pending.size) return;
    const saved = this.store.get('embers', []);
    const entries = new Map();
    for (const entry of Array.isArray(saved) ? saved : []) {
      if (typeof entry?.id === 'string' && Number.isFinite(entry.seconds) && entry.seconds > 0 &&
          Number.isFinite(entry.at) && entry.at <= now && now - entry.at < EMBER_LIFETIME * 1000) {
        entries.set(entry.id, entry);
      }
    }
    for (const entry of this.pending.values()) {
      if (now - entry.at >= EMBER_LIFETIME * 1000) continue;
      const previous = entries.get(entry.id);
      entries.set(entry.id, { ...entry, seconds: entry.seconds + (previous?.seconds ?? 0),
        at: Math.max(entry.at, previous?.at ?? 0) });
    }
    const recent = [...entries.values()].sort((a, b) => b.at - a.at).slice(0, 30);
    if (this.pending.size || !Array.isArray(saved) || saved.length !== recent.length) this.store.set('embers', recent);
    this.pending.clear();
    this.savedAt = now;
    return recent;
  }
}
