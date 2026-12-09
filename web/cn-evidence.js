// Build-time evidence only. Keys are complete stable endpoints, including
// directory parameters or channel fragments, never expiring media URLs.
function cleanMinute({ finished, media, gap, loud }) {
  return finished && media >= 60 && gap !== null && gap < 1 && (loud === null || loud >= 2);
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

// Compare the latest observations of this exact pair. Two stations may
// share a fallback without sharing evidence of failure on their primaries.
function passedRecheck(original, alternate) {
  return original.length >= 2 && !cleanMinute(original[0]) && !cleanMinute(original[1]) &&
    alternate.length >= 2 && cleanMinute(alternate[0]) && cleanMinute(alternate[1]) &&
    Date.parse(alternate[1].at) > Date.parse(original[0].at);
}

function health(recent) {
  if (recent.length < 2) return 'unchanged';
  const clean = recent.filter(cleanMinute);
  if (recent.length - clean.length >= 2) return 'unreliable';
  const fast = clean.filter(t => t.start !== null && t.start <= 8);
  if (recent.length - fast.length >= 2) return 'slow';
  return 'unchanged';
}

// Index and sort once per build. Historical rank, current health and a
// paired source change answer different questions about the same trials.
export function playbackEvidence(shortChecks, trials) {
  const ranks = playbackRanks(shortChecks, trials);
  const byUrl = new Map();
  for (const trial of trials) {
    if (!byUrl.has(trial.url)) byUrl.set(trial.url, []);
    byUrl.get(trial.url).push(trial);
  }
  for (const group of byUrl.values()) group.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const history = url => byUrl.get(url) ?? [];
  const rank = url => ranks.get(url) ?? 0;
  const recentHealth = url => health(history(url).slice(0, 3));
  return {
    rank,
    recentHealth,
    healthy: url => rank(url) >= 4 && recentHealth(url) === 'unchanged',
    canUseAlternate({ direct, url }) {
      if (rank(url) < 4) return false;
      const original = history(direct);
      if (rank(direct) < 4) return original.some(trial => !cleanMinute(trial));
      return passedRecheck(original, history(url));
    },
  };
}
