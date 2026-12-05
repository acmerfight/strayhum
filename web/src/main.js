import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/ibm-plex-mono/300.css';
import '@fontsource/ibm-plex-mono/400.css';
import './style.css';
import { Record } from './record.js';
import { Player } from './player.js';
import { sunVector, isNight, formatCoord } from './geo.js';

const TEXT = {
  pause: 'Pause',
  play: 'Play',
  turning: 'Turning the record…',
  following: 'Following the groove west…',
  returning: 'Going back…',
  resuming: 'Lowering the needle…',
  listening: 'Listening for the music…',
  noSignal: 'No music reached us from there. Moving on.',
  lostRetry: 'The music dropped. Trying again…',
  lostMove: 'The music stopped there. Moving on.',
  quiet: 'The air is quiet everywhere we tried. Check your connection, then drop the needle again.',
  foot: () =>
    'Directory <a href="https://www.radio-browser.info" target="_blank" rel="noopener">Radio Browser</a> · places GeoNames<span class="long"> · the record turns once a day, like the Earth</span>',
};

const MAX_FAILURES = 6;
const IDLE_MS = 12000;
const DRIFT_MIN_MS = 4 * 60000;
const DRIFT_MAX_MS = 30 * 60000;
// Touch has no hover to wake the page, and a tap on the record picks a place.
const QUIET_MODE = matchMedia('(hover: hover) and (pointer: fine)').matches;

const $ = (id) => document.getElementById(id);
const store = {
  get(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(`strayhum.${key}`)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`strayhum.${key}`, JSON.stringify(value));
    } catch {
      /* private mode */
    }
  },
};

const t = (key, ...args) => {
  const v = TEXT[key];
  return typeof v === 'function' ? v(...args) : v;
};

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = {
  stations: [],
  current: -1, // the station whose music is (or was last) playing
  target: -1, // the station the needle is heading for
  history: [], // stations that actually played, for Back
  heard: new Set(), // every station that played this visit
  picks: new Set(), // stations the record offers when it chooses for you
  anywheres: 0, // times Anywhere was asked this visit
  dead: new Set(), // stations that gave no music this visit
  paused: false,
  failures: 0,
  retriedFor: -1,
  nightOnly: store.get('night', false),
  drift: store.get('drift', false),
  needleSound: store.get('needleSound', true),
  still: store.get('still', reducedMotion),
  kept: store.get('kept', []),
  driftTimer: null,
  seq: 0,
};

const record = new Record($('record'), { reducedMotion, still: state.still });
const player = new Player();
record.setSunSource(() => sunVector());
player.setNeedleSound(state.needleSound);

function regionName(cc) {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) || cc;
  } catch {
    return cc;
  }
}

function localHour(tz) {
  try {
    return Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(new Date()));
  } catch {
    return NaN;
  }
}

function localTime(tz) {
  if (!tz) return '';
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
  } catch {
    return '';
  }
}

// Night, daylight, or the edge between them, as the place itself would say it.
function lightAt(s) {
  const sun = sunVector();
  const la = (s.lat * Math.PI) / 180;
  const lo = (s.lon * Math.PI) / 180;
  const d = Math.cos(la) * Math.cos(lo) * sun[0] + Math.cos(la) * Math.sin(lo) * sun[1] + Math.sin(la) * sun[2];
  if (Math.abs(d) < 0.1) {
    const h = localHour(s.tz);
    if (!Number.isNaN(h)) return h < 12 ? 'dawn' : 'dusk';
  }
  return isNight(s.lat, s.lon, sun) ? 'night' : 'daylight';
}

// Coordinates only when the directory gave the station's own; a station placed
// from its stated city or region is shown at that level and no finer.
function whereOf(s) {
  const country = regionName(s.cc);
  if (s.prec === 'r') return `${country} · across the region`;
  if (s.prec === 'c') return country;
  return `${s.city ? country + ' · ' : ''}${formatCoord(s.lat, s.lon)}`;
}

function placeOf(s) {
  return s.city || regionName(s.cc);
}

function renderStatic() {
  $('foot').innerHTML = t('foot', state.stations.length);
  renderKept();
}

function eligible(s) {
  return !state.nightOnly || isNight(s.lat, s.lon, sunVector());
}

function pickRandom() {
  const recent = new Set(state.history.slice(-30));
  const ok = (i) => eligible(state.stations[i]) && !recent.has(i) && !state.dead.has(i);
  const pool = state.stations.map((s, i) => i).filter(ok);
  const list = pool.length ? pool : state.stations.map((s, i) => i);
  return list[Math.floor(Math.random() * list.length)];
}

// When the record chooses for you, it chooses from the picks (picks.json):
// stations with a sound of their place, a steady stream and someone choosing
// the music. Nothing on screen marks them, and your own choices (a touch on
// the record, a hand turning it, a search) are never steered.
function pickFromPicks() {
  const recent = new Set(state.history.slice(-30));
  const list = [...state.picks].filter((i) => eligible(state.stations[i]) && !recent.has(i) && !state.dead.has(i));
  return list.length ? list[Math.floor(Math.random() * list.length)] : -1;
}

// The first drop of the needle (and a touch on the resting needle) always
// lands on a pick, so the first thing heard is good; with none to be had
// (Night only, all recently heard), anywhere at all.
function pickFirst() {
  const i = pickFromPicks();
  return i >= 0 ? i : pickRandom();
}

// Anywhere: mostly picks at first, then a little under half, so the whole
// Earth stays in play.
function pickAnywhere() {
  state.anywheres++;
  if (Math.random() < (state.anywheres <= 3 ? 0.75 : 0.45)) {
    const i = pickFromPicks();
    if (i >= 0) return i;
  }
  return pickRandom();
}

// The next place along the groove: roughly the same latitude, further west.
// The order is the Earth's. Only where several stations sit at that next
// longitude (a city) does an unheard pick among them go first.
const SAME_PLACE = 0.006; // radians of longitude, a few tens of kilometres
function pickAlongGroove(from) {
  const a = state.stations[from];
  if (!a) return pickRandom();
  const recent = new Set(state.history.slice(-40));
  for (const band of [0.012, 0.025, 0.05, 0.1]) {
    const next = [];
    let bestGap = Infinity;
    state.stations.forEach((s, i) => {
      if (i === from || recent.has(i) || state.dead.has(i) || !eligible(s) || Math.abs(s.r - a.r) > band) return;
      const gap = (((a.a - s.a) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (gap <= 0.035) return;
      next.push([gap, i]);
      bestGap = Math.min(bestGap, gap);
    });
    if (!next.length) continue;
    const here = next.filter(([gap]) => gap <= bestGap + SAME_PLACE).sort((x, y) => x[0] - y[0]);
    const pick = here.find(([, i]) => state.picks.has(i) && !state.heard.has(i));
    return (pick || here[0])[1];
  }
  return pickRandom();
}

function setStatus(text) {
  $('status').textContent = text || '';
}

function renderNow() {
  const s = state.stations[state.current];
  if (!s) return;
  const time = localTime(s.tz);
  $('now-eyebrow').textContent = [time && `${time} there`, lightAt(s)].filter(Boolean).join(' · ');
  if ($('now-place').textContent !== placeOf(s)) {
    $('now-place').textContent = placeOf(s);
    fitPlace();
  }
  // Coordinates are one unit: the line may break at its "·", never inside them.
  const [head, coords] = whereOf(s).split(/ · (?=[\d.]+°)/);
  const unit = document.createElement('span');
  unit.className = 'nowrap';
  unit.textContent = coords ?? head;
  $('now-where').replaceChildren(...(coords ? [`${head} · `, unit] : [unit]));
  $('now-station').textContent = s.name;
  $('now-meta').textContent = s.genre !== 'music' ? s.genre : '';
  $('inscription').textContent = [placeOf(s), time].filter(Boolean).join(' · ');
  $('keep').setAttribute('aria-pressed', String(state.kept.includes(s.id)));
  $('back').disabled = state.history.length < 2;
  document.title = `${placeOf(s)} — strayhum`;
}

// Long names shrink to fit one line, measured once. Names too long to shrink
// gracefully (down to 62% of the display size) break into two balanced lines.
function fitPlace() {
  const el = $('now-place');
  el.style.fontSize = '';
  el.classList.remove('two');
  const base = parseFloat(getComputedStyle(el).fontSize);
  const max = el.parentElement.clientWidth;
  if (!max) return; // not laid out yet; showNow fits it once shown
  const width = el.scrollWidth;
  if (width <= max) return;
  const size = (base * max) / width;
  if (size >= base * 0.62) {
    el.style.fontSize = `${Math.floor(size)}px`;
    return;
  }
  el.classList.add('two');
  el.style.fontSize = `${Math.floor(base * 0.62)}px`;
}
addEventListener('resize', () => {
  cancelAnimationFrame(fitPlace.raf);
  fitPlace.raf = requestAnimationFrame(() => $('now-place').textContent && fitPlace());
});

function showNow() {
  if (!$('intro').hidden && !$('intro').classList.contains('leaving')) {
    $('intro').classList.add('leaving');
    setTimeout(() => {
      $('intro').hidden = true;
      $('now').hidden = false;
      if ($('now-place').textContent) fitPlace();
    }, 700);
  } else if ($('intro').hidden) {
    $('now').hidden = false;
  }
  document.body.classList.add('playing');
}

function setPaused(paused) {
  state.paused = paused;
  $('toggle').classList.toggle('paused', paused);
  $('toggle').setAttribute('aria-label', t(paused ? 'play' : 'pause'));
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = paused ? 'paused' : 'playing';
}

// The ritual. The record turns while the stream connects; the needle lands and
// the surface noise runs until the music arrives. The place is named only once
// its music is actually playing. A station that gives nothing back is never
// named: the needle lifts (or slides on) and the record moves on.
async function go(index, { along = false, back = false, resume = false } = {}) {
  if (index < 0 || index === undefined) return;
  const seq = ++state.seq;
  clearTimeout(state.driftTimer);
  setPaused(false);
  state.target = index;
  const travelling = along && state.current >= 0 && record.mode === 'playing';
  showNow();
  $('now').classList.add('arriving');
  setStatus(resume ? t('resuming') : back ? t('returning') : travelling ? t('following') : t('turning'));
  record.setLevel(0);
  const station = state.stations[index];
  let settled = false;
  const connecting = player.connect(station).then(
    (c) => ((settled = true), !!c),
    () => ((settled = true), false),
  );
  await record.drop(index, { along: travelling });
  if (seq !== state.seq) return;
  // Needle down: a soft thump (not when sliding along), then surface noise.
  player.needleDrop({ thump: !travelling });
  if (!settled) setStatus(t('listening'));
  const ok = await connecting;
  if (seq !== state.seq) return;
  if (!ok) return miss(index, seq, travelling);

  state.failures = 0;
  state.current = index;
  state.heard.add(index);
  record.markVisited(index);
  if (!back && state.history[state.history.length - 1] !== index) state.history.push(index);
  renderNow();
  renderKept();
  meter();
  $('now').classList.remove('arriving');
  setStatus('');
  player.fadeIn(2.4);
  wake(); // the place has just been named: let it be seen before the page goes quiet
  updateMediaSession();
  scheduleDrift();
}

function miss(index, seq, travelling) {
  state.dead.add(index);
  state.failures++;
  if (state.failures >= MAX_FAILURES) {
    state.failures = 0;
    player.lift();
    record.lift();
    setPaused(true);
    setStatus(t('quiet'));
    return;
  }
  setStatus(t('noSignal'));
  if (!travelling) {
    player.lift();
    record.lift({ quick: true });
  }
  setTimeout(() => {
    if (seq === state.seq) go(pickAlongGroove(index), { along: true });
  }, 900);
}

function back() {
  if (state.history.length < 2) return;
  state.history.pop();
  go(state.history[state.history.length - 1], { back: true });
}

function scheduleDrift() {
  clearTimeout(state.driftTimer);
  if (!state.drift || state.paused || state.current < 0) return;
  // A place you kept is a place you wanted to stay.
  if (state.kept.includes(state.stations[state.current].id)) return;
  // The needle stays at one hour of the day while the Earth turns places
  // under it from the west: drift moves on when the next place along the
  // groove has been carried to the needle (after a few minutes at least, and
  // not more than half an hour where places are far apart). Begun at dusk,
  // it follows the dusk.
  const from = state.current;
  const since = performance.now();
  const check = () => {
    if (state.current !== from || !state.drift || state.paused) return;
    const next = pickAlongGroove(from);
    const a = state.stations[from];
    const s = state.stations[next];
    const gap = (((a.a - s.a) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const stayed = performance.now() - since;
    if (stayed >= DRIFT_MIN_MS && (record.turned() >= gap || stayed >= DRIFT_MAX_MS)) go(next, { along: true });
    else state.driftTimer = setTimeout(check, 5000);
  };
  state.driftTimer = setTimeout(check, 5000);
}

function togglePause() {
  if (state.current < 0 && state.target < 0) return;
  if (state.paused) {
    go(state.current >= 0 ? state.current : state.target, { back: true, resume: true });
    return;
  }
  state.seq++;
  setPaused(true);
  player.stop();
  player.lift();
  record.lift();
  record.setLevel(0);
  clearTimeout(state.driftTimer);
  setStatus('');
  $('now').classList.remove('arriving');
}

function toggleKeep() {
  const s = state.stations[state.current];
  if (!s) return;
  state.kept = state.kept.includes(s.id) ? state.kept.filter((id) => id !== s.id) : [s.id, ...state.kept];
  store.set('kept', state.kept);
  renderNow();
  renderKept();
  scheduleDrift();
}

// A row in Find or Kept. Find leads with the station (a city can hold a
// hundred of them) and a point of light for night or day there now; Kept
// leads with the place you kept.
function stationButton(i, onPick, { lead = 'place', channels = 1, name = null } = {}) {
  const s = state.stations[i];
  const b = document.createElement('button');
  b.className = 'pick';
  const p = document.createElement('span');
  p.className = 'k-place';
  const m = document.createElement('span');
  m.className = 'k-meta';
  const genre = s.genre !== 'music' ? s.genre : '';
  if (lead === 'station') {
    const dot = document.createElement('span');
    const night = isNight(s.lat, s.lon, sunVector());
    dot.className = `light${night ? ' night' : ''}`;
    dot.title = night ? 'Night there now' : 'Daylight there now';
    p.append(dot, name || s.name);
    m.textContent = [placeOf(s), s.city ? regionName(s.cc) : '', channels > 1 ? `${channels} channels` : genre].filter(Boolean).join(' · ');
  } else {
    p.textContent = placeOf(s);
    m.textContent = [s.name, s.city ? regionName(s.cc) : '', genre].filter(Boolean).join(' · ');
  }
  b.append(p, m);
  b.addEventListener('click', () => onPick(i));
  const li = document.createElement('li');
  li.append(b);
  return li;
}

function renderKept() {
  const byId = new Map(state.stations.map((s, i) => [s.id, i]));
  const list = $('kept-list');
  list.replaceChildren(
    ...state.kept
      .map((id) => byId.get(id))
      .filter((i) => i !== undefined)
      .map((i) => {
        const li = stationButton(i, (j) => {
          closeIndex();
          go(j);
        });
        if (i === state.current) {
          li.classList.add('on');
          const dot = document.createElement('span');
          dot.className = 'light night';
          li.querySelector('.k-place').prepend(dot);
        }
        const remove = document.createElement('button');
        remove.className = 'mini remove';
        remove.textContent = 'Remove';
        remove.setAttribute('aria-label', `Remove ${placeOf(state.stations[i])}`);
        remove.addEventListener('click', () => unkeep(state.stations[i].id));
        li.append(remove);
        return li;
      }),
  );
  const n = state.kept.length;
  $('kept-count').textContent = n ? String(n) : '';
  // The way in says, faintly, that something is kept inside.
  $('index-count').hidden = n === 0;
  $('index-count').textContent = String(n);
  document.querySelector('.kept .kept-tools').hidden = n === 0;
}

function unkeep(id) {
  state.kept = state.kept.filter((k) => k !== id);
  store.set('kept', state.kept);
  renderKept();
  if (state.current >= 0) renderNow();
  scheduleDrift();
  document.querySelector('.kept .pick, .kept .mini')?.focus();
}

function mergeKept(ids) {
  const known = new Set(state.stations.map((s) => s.id));
  const fresh = ids.filter((id) => typeof id === 'string' && known.has(id) && !state.kept.includes(id));
  state.kept = [...state.kept, ...fresh];
  store.set('kept', state.kept);
  renderKept();
  return fresh.length;
}

function keptHint(text) {
  $('kept-hint').textContent = text;
  clearTimeout(keptHint.timer);
  keptHint.timer = setTimeout(() => ($('kept-hint').textContent = ''), 8000);
}

function keptLink() {
  return `${location.origin}${location.pathname}#kept=${state.kept.join(',')}`;
}

// ---------- the index: one drawer for finding, keeping and preferences ----------

const indexOpen = () => !$('index').hidden;

function setIndex(open) {
  $('index').hidden = !open;
  $('scrim').hidden = !open;
  $('index-toggle').setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('index-open', open);
}

function openIndex({ search = false } = {}) {
  if (!indexOpen()) {
    setIndex(true);
    renderFind();
  }
  // A keyboard goes straight to the field; a touch does not raise one.
  if (search || matchMedia('(pointer: fine)').matches) $('find-input').focus();
}

function closeIndex() {
  if (!indexOpen()) return;
  const inside = $('index').contains(document.activeElement);
  setIndex(false);
  if (inside) $('index-toggle').focus();
}

// Find: the keyboard's way onto the record, and a way to go somewhere on purpose.
const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

// A broadcaster's name without its channel: "M80 Rádio – 60s" -> "M80 Rádio".
const BRAND_SPLIT = /\s+[-–—|:•·(]\s*/;
const brandName = (name) => name.split(BRAND_SPLIT)[0].trim() || name;
const brandOf = (name) => fold(brandName(name));

function renderFind() {
  const q = fold($('find-input').value.trim());
  const list = $('find-list');
  // While you type, the drawer is all results; cleared, it is the index again.
  $('browse').hidden = Boolean(q);
  if (!q) {
    list.replaceChildren();
    $('find-hint').textContent = `${state.stations.length.toLocaleString('en')} stations`;
    return;
  }
  state.stations.forEach((s) => {
    s.fold ||= { place: fold(placeOf(s)), country: fold(regionName(s.cc)), name: fold(s.name) };
  });
  const score = (s) => {
    const f = s.fold;
    if (f.place.startsWith(q)) return 0;
    if (f.country.startsWith(q)) return 1;
    if (f.place.includes(q)) return 2;
    if (f.name.includes(q)) return 3;
    if (f.country.includes(q)) return 4;
    return -1;
  };
  const hits = [];
  state.stations.forEach((s, i) => {
    const sc = score(s);
    if (sc >= 0) hits.push([sc, placeOf(s), i]);
  });
  // Match quality decides; among equal matches, picks come first.
  hits.sort((a, b) => a[0] - b[0] || state.picks.has(b[2]) - state.picks.has(a[2]) || a[1].localeCompare(b[1]));
  // One row per broadcaster at a place: "M80 Rádio – 60s / Ballads / Dance"
  // is one station with channels.
  const groups = new Map();
  for (const [, place, i] of hits) {
    const key = `${place}|${brandOf(state.stations[i].name)}`;
    if (groups.has(key)) groups.get(key).push(i);
    else groups.set(key, [i]);
  }
  const shown = [...groups.values()].slice(0, 40);
  list.replaceChildren(
    ...shown.map((members) =>
      stationButton(
        members[0],
        () => {
          closeIndex();
          go(members[Math.floor(Math.random() * members.length)]);
        },
        { lead: 'station', channels: members.length, name: members.length > 1 ? brandName(state.stations[members[0]].name) : null },
      ),
    ),
  );
  const covered = shown.reduce((n, m) => n + m.length, 0);
  $('find-hint').textContent = hits.length
    ? hits.length > covered
      ? `${covered} of ${hits.length} stations`
      : `${hits.length} station${hits.length === 1 ? '' : 's'}`
    : 'Nowhere by that name on the record.';
}

function applyNightMask() {
  $('night').checked = state.nightOnly;
  record.setMask((s) => eligible(s));
}

function applyStill() {
  $('still').checked = state.still;
  document.body.classList.toggle('still', state.still);
  record.setStill(state.still);
}

// ---------- lock screen, headphones, media keys ----------

const ARTWORK = [192, 512].map((n) => ({ src: `${import.meta.env.BASE_URL}icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' }));

function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  const s = state.stations[state.current];
  if (!s) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: s.name,
    artist: s.city ? `${s.city}, ${regionName(s.cc)}` : regionName(s.cc),
    album: 'strayhum · live',
    artwork: ARTWORK.map((a) => ({ ...a, src: new URL(a.src, location.href).href })),
  });
  navigator.mediaSession.playbackState = 'playing';
}

if ('mediaSession' in navigator) {
  const handlers = {
    play: () => state.paused && togglePause(),
    pause: () => !state.paused && togglePause(),
    stop: () => !state.paused && togglePause(),
    nexttrack: () => go(pickAlongGroove(state.current), { along: true }),
    previoustrack: () => back(),
  };
  for (const [action, fn] of Object.entries(handlers)) {
    try {
      navigator.mediaSession.setActionHandler(action, fn);
    } catch {
      /* not supported here */
    }
  }
}

// ---------- quiet mode: after a while, only the record ----------

function wake(e) {
  // In the quiet, a hand resting on the mouse does not bring the page back.
  if (e?.type === 'pointermove' && document.body.classList.contains('idle')) {
    wake.at ||= { x: e.clientX, y: e.clientY };
    if (Math.hypot(e.clientX - wake.at.x, e.clientY - wake.at.y) < 48) return;
  }
  wake.at = null;
  document.body.classList.remove('idle');
  clearTimeout(wake.timer);
  if (!QUIET_MODE) return;
  wake.timer = setTimeout(() => {
    const busy =
      indexOpen() || $('now').classList.contains('arriving') || document.activeElement?.matches('input');
    if (document.body.classList.contains('playing') && !state.paused && !busy) {
      document.body.classList.add('idle');
    }
  }, IDLE_MS);
}
['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));

// ---------- events ----------

// Hover caption: one place name at a time, next to the point of light.
record.on('hover', (i, at) => {
  const cap = $('caption');
  if (i < 0 || !at) {
    cap.hidden = true;
    return;
  }
  const s = state.stations[i];
  $('cap-place').textContent = placeOf(s);
  const time = localTime(s.tz);
  $('cap-meta').textContent = [s.city ? regionName(s.cc) : '', time, s.genre !== 'music' ? s.genre : ''].filter(Boolean).join(' · ');
  // Anchor the caption to the light itself, up and beside its ring: to the
  // right, or to the left where the right edge is near; always on screen,
  // below the header.
  const p = record.screenOf(i);
  cap.hidden = false;
  const w = cap.offsetWidth;
  const h = cap.offsetHeight;
  const flip = p.x + 18 + w > innerWidth - 24;
  const x = flip ? p.x - 18 - w : p.x + 18;
  const y = p.y - 58;
  cap.style.setProperty('--x', `${Math.max(16, Math.min(innerWidth - w - 16, x))}px`);
  cap.style.setProperty('--y', `${Math.max(84, Math.min(innerHeight - h - 16, y))}px`);
  cap.classList.toggle('flip', flip);
});

// A hand on the playing record lifts the needle; letting go lowers it on
// whatever has come under it.
record.on('grab', () => {
  state.seq++;
  clearTimeout(state.driftTimer);
  player.lift();
  player.stop();
  record.setLevel(0);
  $('now').classList.add('arriving');
  setStatus('');
});
record.on('release', (i) => go(i >= 0 ? i : pickRandom()));

// Touching the resting needle drops it somewhere.
record.on('needle', () => go(pickFirst()));

record.on('pick', (i) => {
  $('caption').hidden = true;
  go(i);
});

record.on('layout', ({ cx, cy, bottom, radiusPx: R, portrait }) => {
  document.body.style.setProperty('--glow-x', `${cx}px`);
  document.body.style.setProperty('--glow-y', `${cy}px`);
  document.body.style.setProperty('--record-bottom', `${bottom}px`);
  if (portrait) return;
  // The words sit in the lower corners beside the record, as wide as the
  // room the record leaves there for a block of that height.
  const base = innerHeight - parseFloat(getComputedStyle(document.querySelector('.stage')).bottom || '64');
  const gx = document.querySelector('.stage').getBoundingClientRect().left || 72;
  const topH = document.querySelector('.top').getBoundingClientRect().bottom;
  // Half the record's width at the row of a block nearest its centre.
  const half = (dy) => (dy <= 0 ? R : dy >= R ? 0 : Math.sqrt(R * R - dy * dy));
  const room = (h) => Math.max(240, Math.min(460, cx - half(h) - gx - 32));
  // Each row gets the room at its own height: the deck's one row by its
  // lower edge, the label's place line higher than its coordinates.
  const deckTop = topH + 18;
  document.body.style.setProperty('--top-h', `${topH}px`);
  // The deck's one row may run wider than a block of words.
  const deckW = Math.max(240, Math.min(520, cx - half(cy - (deckTop + 54)) - gx - 20));
  document.body.style.setProperty('--deck-w', `${deckW}px`);
  // Where the corner is narrow, the row draws a little smaller to stay one
  // row, and smaller again where it is narrower still.
  document.body.classList.toggle('deck-tight', deckW < 480);
  document.body.classList.toggle('deck-snug', deckW < 420);
  document.body.style.setProperty('--label-w', `${room(base - 200 - cy)}px`);
  document.body.style.setProperty('--where-w', `${room(base - 95 - cy)}px`);
});
record.emit('layout', record.layout);

player.on('lost', () => {
  if (state.paused || state.current < 0) return;
  const index = state.current;
  const seq = ++state.seq;
  const s = state.stations[index];
  // One quiet retry of the same station, then on along the groove.
  if (state.retriedFor !== index) {
    state.retriedFor = index;
    setStatus(t('lostRetry'));
    player.needleDrop({ thump: false });
    player.connect(s).then(
      (c) => {
        if (seq !== state.seq) return;
        if (!c) return moveOn(index, seq);
        setStatus('');
        player.fadeIn(1.6);
        meter();
      },
      () => seq === state.seq && moveOn(index, seq),
    );
    return;
  }
  moveOn(index, seq);
});

function moveOn(index, seq) {
  setStatus(t('lostMove'));
  setTimeout(() => {
    if (seq === state.seq) go(pickAlongGroove(index), { along: true });
  }, 900);
}

// Feed the record the measured level (or a steady one), only while music plays.
function meter() {
  if (meter.on) return;
  meter.on = true;
  const tick = () => {
    if (state.current < 0 || state.paused) {
      meter.on = false;
      return;
    }
    const measured = player.level();
    // A stream that cannot be listened to gets a steady light, not a pretend pulse.
    record.setLevel(measured ?? 0.35);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

$('drop').addEventListener('click', () => go(pickFirst()));
$('groove').addEventListener('click', () => go(pickAlongGroove(state.current >= 0 ? state.current : state.target), { along: true }));
$('anywhere').addEventListener('click', () => go(pickAnywhere()));
$('toggle').addEventListener('click', togglePause);
$('back').addEventListener('click', back);
$('keep').addEventListener('click', toggleKeep);
$('volume').addEventListener('input', (e) => player.setVolume(Number(e.target.value)));
$('vol').hidden = !player.canSetVolume;
$('index-toggle').addEventListener('click', () => (indexOpen() ? closeIndex() : openIndex()));
$('scrim').addEventListener('click', closeIndex);
$('find-input').addEventListener('input', renderFind);
$('find-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('find-list').querySelector('button')?.click();
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    $('find-list').querySelector('button')?.focus();
  }
});
$('find-list').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  const li = e.target.closest('li');
  const next = e.key === 'ArrowDown' ? li?.nextElementSibling : li?.previousElementSibling;
  if (next) next.querySelector('button').focus();
  else if (e.key === 'ArrowUp') $('find-input').focus();
});
$('night').addEventListener('change', (e) => {
  state.nightOnly = e.target.checked;
  store.set('night', state.nightOnly);
  applyNightMask();
});
$('still').addEventListener('change', (e) => {
  state.still = e.target.checked;
  store.set('still', state.still);
  applyStill();
});
$('drift').checked = state.drift;
$('drift').addEventListener('change', (e) => {
  state.drift = e.target.checked;
  store.set('drift', state.drift);
  scheduleDrift();
});
$('needle-sound').checked = state.needleSound;
$('needle-sound').addEventListener('change', (e) => {
  state.needleSound = e.target.checked;
  store.set('needleSound', state.needleSound);
  player.setNeedleSound(state.needleSound);
});
$('kept-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(keptLink());
    keptHint('Link copied. Open it anywhere to bring these places along.');
  } catch {
    keptHint(keptLink());
  }
});
$('kept-export').addEventListener('click', () => {
  const byId = new Map(state.stations.map((s) => [s.id, s]));
  const places = state.kept.map((id) => byId.get(id)).filter(Boolean).map((s) => ({ id: s.id, place: placeOf(s), country: s.cc, station: s.name }));
  const blob = new Blob([JSON.stringify({ strayhum: 1, kept: places }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'strayhum-kept.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$('kept-import').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data.kept || [];
    const n = mergeKept(list.map((x) => (typeof x === 'string' ? x : x.id)));
    keptHint(n ? `${n} place${n === 1 ? '' : 's'} added.` : 'Nothing new in that file.');
  } catch {
    keptHint('That file is not a strayhum list.');
  }
  e.target.value = '';
});

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') {
    closeIndex();
    return;
  }
  if (e.target.closest('input, textarea')) return;
  const onButton = e.target.closest('button');
  if (e.key === ' ' && !onButton && (state.current >= 0 || state.target >= 0)) {
    e.preventDefault();
    togglePause();
  } else if (e.key === '/') {
    e.preventDefault();
    openIndex({ search: true });
  } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'n') {
    if (state.current >= 0) go(pickAlongGroove(state.current), { along: true });
    else go(pickFirst());
  } else if (e.key === 'ArrowLeft') {
    back();
  } else if (e.key.toLowerCase() === 'r') {
    go(pickAnywhere());
  } else if (e.key.toLowerCase() === 'k') {
    toggleKeep();
  }
});

setInterval(() => {
  if (state.current >= 0 && !document.hidden) renderNow();
  if (state.nightOnly) applyNightMask();
}, 60000);

async function boot() {
  applyStill();
  const res = await fetch(`${import.meta.env.BASE_URL}stations.json`);
  const { fields, rows, picks = [] } = await res.json();
  state.stations = rows.map((row) => Object.fromEntries(fields.map((f, i) => [f, row[i]])));
  const byId = new Map(state.stations.map((s, i) => [s.id, i]));
  state.picks = new Set(picks.map((id) => byId.get(id)).filter((i) => i !== undefined));
  record.setStations(state.stations);
  applyNightMask();
  // A shared list of kept places arrives in the address: #kept=id,id,…
  const m = location.hash.match(/kept=([\w,-]+)/);
  if (m) {
    const n = mergeKept(m[1].split(','));
    history.replaceState(null, '', location.pathname + location.search);
    if (n) {
      openIndex();
      keptHint(`${n} place${n === 1 ? '' : 's'} added to what you kept.`);
    }
  }
  renderStatic();
  document.body.classList.add('ready');
}

boot();
