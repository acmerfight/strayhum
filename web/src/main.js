import { whereOf } from './where.js';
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
import { sunVector, isNight, placeOnDisc } from './geo.js';
import { SELECTION_WINDOW, recentSelections, pickRandom, pickOpening, pickSearchChannel, pickAnywhere, pickAlongGroove, westGap } from './choose.js';
import { fold, regionName, placeAliases, brandName, findHits, groupByBrand } from './find.js';
import { listeningCatalog, listeningLights, sameLights, carryOver } from './region.js';
import { openers } from '../../scripts/picks.json';
import opening from 'virtual:opening';
import lightsUrl from 'virtual:lights';

const TEXT = {
  pause: 'Pause',
  play: 'Play',
  turning: 'Turning the record…',
  following: place => place ? `West from ${place}…` : 'Following the groove west…',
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
  get(key, fallback, storage = 'localStorage') {
    try {
      return JSON.parse(window[storage].getItem(`strayhum.${key}`)) ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value, storage = 'localStorage') {
    try {
      window[storage].setItem(`strayhum.${key}`, JSON.stringify(value));
    } catch {
      /* private mode */
    }
  },
};

const t = (key, ...args) => {
  const v = TEXT[key];
  return typeof v === 'function' ? v(...args) : v;
};

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const incoming = new URLSearchParams(location.hash.slice(1));
const sharedId = incoming.get('s') || location.pathname.match(/^\/s\/([\w-]+)$/)?.[1];
let sharedStation = sharedId;
let sharedName = $('intro').classList.contains('shared-intro') ? $('intro').querySelector('.sub').textContent : '';
let sharedFailure = '';
const stationPath = id => '/s/' + encodeURIComponent(id);
const state = {
  ...listeningCatalog({ fields: [], rows: [] }, []),
  loaded: false, // the whole directory has arrived (before it, only the openers)
  lights: null, // the record's lights, drawn before the directory and numbered as it will be
  queued: null, // selection requested before its catalog is ready
  current: -1, // the station whose music is (or was last) playing
  target: -1, // the station the needle is heading for
  history: [], // stations that actually played, for Back
  heard: new Set(), // every station that played this visit
  retrySelection: null, // how the initiating action chooses again after a failed start
  recentIds: recentSelections(store.get('anywhereHistory', [], 'sessionStorage')),
  dead: new Set(), // stations that gave no music this visit
  paused: false,
  failures: 0,
  nightOnly: store.get('night', false),
  drift: store.get('drift', false),
  needleSound: store.get('needleSound', true),
  still: store.get('still', motionPreference.matches),
  kept: store.get('kept', []),
  driftTimer: null,
  westwardExplained: false,
  statusTimer: null,
  seq: 0,
};

const record = new Record($('record'), { reducedMotion: motionPreference.matches, still: state.still });
motionPreference.addEventListener('change', event => { record.reducedMotion = event.matches; });
const sharedLongitude = $('intro').dataset.longitude;
if (sharedStation && sharedLongitude !== undefined) record.alignPreview(Number(sharedLongitude));

const player = new Player();
record.setSunSource(() => sunVector());
player.setNeedleSound(state.needleSound);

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

function placeOf(s) {
  return s.city || regionName(s.cc);
}

function renderStatic() {
  $('foot').innerHTML = t('foot');
  renderKept();
}

function eligible(s) {
  return !state.nightOnly || isNight(s.lat, s.lon, sunVector());
}

// What the record chooses from: the station rules live in choose.js.
const choice = () => ({
  stations: state.stations,
  ...state.selection,
  heard: state.heard,
  history: state.history,
  dead: state.dead,
  eligible,
  random: Math.random,
});
const chooseByPriority = () => pickOpening(choice(), new Set(state.recentIds), { openersOnly: !state.loaded });
const chooseRandom = () => pickRandom(choice());
const chooseAlong = (from) => pickAlongGroove(choice(), from);

function playAnywhere() {
  sharedStation = null;
  if (!state.loaded) {
    state.queued = 'anywhere';
    player.unlock();
    return;
  }
  let attempted = false;
  function draw() {
    const index = pickAnywhere(choice(), new Set(state.recentIds));
    if (index < 0) {
      if (attempted) stopAfterMisses();
      else setStatus('No other station matches these settings right now.');
      return;
    }
    attempted = true;
    go(index, { retrySelection: draw });
  }
  draw();
}

function setStatus(text) {
  clearTimeout(state.statusTimer);
  $('status').classList.remove('journey');
  $('status').textContent = text || '';
}

function manualWestward() {
  const from = state.current;
  go(chooseAlong(from >= 0 ? from : state.target), {
    along: true,
    fromPlace: from >= 0 ? placeOf(state.stations[from]) : '',
  });
}

function setNoteOpen(open) {
  $('now-note').hidden = !open;
  const label = $('now-station');
  if (label instanceof HTMLButtonElement) label.setAttribute('aria-expanded', String(open));
}

function renderStationLabel(station) {
  const label = document.createElement(station.note ? 'button' : 'span');
  label.id = 'now-station';
  label.textContent = station.name;
  if (station.note) {
    label.type = 'button';
    label.setAttribute('aria-controls', 'now-note');
    label.setAttribute('aria-expanded', 'false');
    label.addEventListener('click', () => {
      if (!$('now').classList.contains('arriving')) setNoteOpen($('now-note').hidden);
    });
  }
  $('now-station').replaceWith(label);
  $('now-note').textContent = station.note || '';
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
  if (paused) setNoteOpen(false);
  state.paused = paused;
  $('toggle').classList.toggle('paused', paused);
  $('toggle').setAttribute('aria-label', t(paused ? 'play' : 'pause'));
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = paused ? 'paused' : 'playing';
}

// The ritual. The record turns while the stream connects; the needle lands and
// the surface noise runs until the music arrives. The place is named only once
// its music is actually playing. A station that gives nothing back is never
// named: the needle lifts (or slides on) and the record moves on.
async function go(index, { along = false, back = false, resume = false, retrySelection = null, light = false, fromPlace = '' } = {}) {
  setNoteOpen(false);
  if (index < 0 || index === undefined) {
    if (state.stations.length) {
      showNow();
      stopAfterMisses();
    }
    return;
  }
  state.queued = null;
  sharedStation = null;
  const seq = ++state.seq;
  clearTimeout(state.driftTimer);
  setPaused(false);
  state.target = light ? -1 : index;
  state.retrySelection = retrySelection;
  const travelling = along && state.current >= 0 && record.mode === 'playing';
  showNow();
  $('now').classList.add('arriving');
  const origin = travelling ? placeOf(state.stations[state.current]) : '';
  setStatus(resume ? t('resuming') : back ? t('returning') : travelling ? t('following', origin) : t('turning'));
  record.setLevel(0);
  let station = light ? state.lights[index] : state.stations[index];
  // Reserve each selection before connecting, including failed and superseded attempts.
  const reserve = (s) => {
    state.recentIds.push(s.id);
    state.recentIds = state.recentIds.slice(-SELECTION_WINDOW);
    store.set('anywhereHistory', state.recentIds, 'sessionStorage');
  };
  if (!resume && !light) reserve(station);
  // A light touched before the directory arrives: the record turns to it at
  // once, and its stream is looked up as soon as the directory lands.
  if (light) {
    player.unlock();
    player.stop();
  }
  const resolved = light
    ? directoryLanded.then((adopted) => (seq === state.seq && adopted ? state.stations[index] : null))
    : Promise.resolve(station);
  let settled = false;
  const connecting = resolved.then((s) => {
    if (!s || seq !== state.seq) return null;
    if (light) {
      station = s;
      state.target = index;
      reserve(s);
    }
    return player.connect(s);
  }).then(
    (c) => ((settled = true), c),
    () => ((settled = true), null),
  );
  await record.drop(station, { along: travelling });
  if (seq !== state.seq) return;
  const landedAt = performance.now();
  // Needle down: a soft thump (not when sliding along), then surface noise.
  player.needleDrop({ thump: !travelling });
  if (!settled) setStatus(t('listening'));
  let connection = await connecting;
  if (seq !== state.seq) return;
  // A stream can start and end under the landing animation. This drop still
  // owns it, including its one retry and the eventual station announcement.
  if (connection?.lost) {
    setStatus(t('lostRetry'));
    connection = await reconnect(connection);
    if (seq !== state.seq) return;
  }
  // The directory may have arrived meanwhile, numbering the stations anew.
  index = state.byId.get(station.id) ?? -1;
  if (!connection || connection.lost || index < 0) return miss(index, seq, travelling);
  const waitMs = performance.now() - landedAt;

  state.failures = 0;
  state.retrySelection = null;
  connection.onAirSeq = seq;
  const reveal = !resume || state.current !== index;
  state.current = index;
  renderStationLabel(state.stations[index]);
  state.heard.add(index);
  if (!back && state.history[state.history.length - 1] !== index) state.history.push(index);
  renderNow();
  renderKept();
  meter();
  $('now').classList.remove('arriving');
  const replacedShare = retrySelection === dropSharedReplacement && station.id !== sharedId;
  const toPlace = placeOf(station);
  if (replacedShare) {
    setStatus(sharedFailure + ' Playing ' + station.name + ' instead.');
  } else if (fromPlace && fromPlace !== toPlace && !state.westwardExplained) {
    state.westwardExplained = true;
    setStatus(`West from ${fromPlace} to ${toPlace}.`);
    $('status').classList.add('journey');
    state.statusTimer = setTimeout(() => {
      if (seq === state.seq) setStatus('');
    }, 3500);
  } else {
    setStatus('');
  }
  if (waitMs >= 1500) player.fadeIn(1, { quick: true });
  else player.fadeIn();
  if (reveal) record.igniteOnAir();
  const path = stationPath(station.id) + location.search;
  if (location.pathname + location.search + location.hash !== path) history.replaceState(history.state, '', path);
  document.title = placeOf(station) + ' — ' + station.name;
  $('station-link').textContent = 'Link';
  wake(); // the place has just been named: let it be seen before the page goes quiet
  updateMediaSession();
  scheduleDrift();
}

function stopAfterMisses() {
  state.seq++;
  clearTimeout(state.driftTimer);
  player.stop();
  state.failures = 0;
  player.lift();
  record.lift();
  setPaused(true);
  setStatus(t('quiet'));
}

// Until the directory arrives, the openers bundled with the page are enough to
// drop on. A tap before even those (or with none fitting) is kept, not lost:
// the needle drops when there is somewhere to go.
function dropOpening() {
  state.queued = null;
  if (sharedStation) {
    const index = state.byId.get(sharedStation);
    if (index !== undefined) {
      sharedFailure = (sharedName || state.stations[index].name) + ' couldn’t start here.';
      go(index, { retrySelection: dropSharedReplacement });
    } else if (!state.loaded) {
      state.queued = 'opening';
      player.unlock();
    } else {
      sharedStation = null;
      player.unlock();
      showNow();
      sharedFailure = (sharedName || 'The shared station') + ' isn’t available here.';
      state.retrySelection = dropSharedReplacement;
      miss(-1, ++state.seq, false);
    }
    return;
  }
  dropFromPriority(dropOpening);
}

function dropSharedReplacement() {
  dropFromPriority(dropSharedReplacement);
}

function dropFromPriority(retrySelection) {
  const index = chooseByPriority();
  if (index < 0 && !state.loaded) {
    state.queued = retrySelection === dropSharedReplacement ? 'shared-replacement' : 'opening';
    player.unlock();
    return;
  }
  go(index, { retrySelection });
}

function recoverPlayback() {
  const index = chooseByPriority();
  if (index < 0) {
    if (state.loaded) stopAfterMisses();
    else state.queued = 'recovery';
    return;
  }
  go(index, { retrySelection: recoverPlayback });
}

function miss(index, seq, travelling) {
  if (index >= 0) state.dead.add(index);
  state.failures++;
  if (state.failures >= MAX_FAILURES) {
    stopAfterMisses();
    return;
  }
  setStatus(t('noSignal'));
  if (!travelling) {
    player.lift();
    record.lift({ quick: true });
  }
  setTimeout(() => {
    if (seq !== state.seq) return;
    if (state.retrySelection) state.retrySelection();
    else go(chooseAlong(index), { along: true });
  }, $('now').hidden ? 2200 : 900); // Allow the intro to fade before the first miss moves on.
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
    const next = chooseAlong(from);
    if (next < 0) return;
    const a = state.stations[from];
    const s = state.stations[next];
    const gap = westGap(a, s);
    const stayed = performance.now() - since;
    if (stayed >= DRIFT_MIN_MS && (record.turned() >= gap || stayed >= DRIFT_MAX_MS)) go(next, { along: true });
    else state.driftTimer = setTimeout(check, 5000);
  };
  state.driftTimer = setTimeout(check, 5000);
}

function togglePause() {
  if (state.current < 0 && state.target < 0) return;
  if (state.paused) {
    go(state.current >= 0 ? state.current : state.target, { back: true, resume: true, retrySelection: state.retrySelection });
    return;
  }
  state.seq++;
  state.queued = null;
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

function visibleKeptIds() {
  return state.kept.filter(id => state.byId.has(id));
}

function renderKept() {
  if (!state.loaded) return; // kept places may lie anywhere in the directory
  const ids = visibleKeptIds();
  const list = $('kept-list');
  list.replaceChildren(
    ...ids
      .map((id) => state.byId.get(id))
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
  const n = ids.length;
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
  const fresh = ids.filter((id) => typeof id === 'string' && state.byId.has(id) && !state.kept.includes(id));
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
  return `${location.origin}/#kept=${visibleKeptIds().join(',')}`;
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
// Matching and order live in find.js.
let searchAliases;
function renderFind() {
  const q = fold($('find-input').value.trim());
  const list = $('find-list');
  // While you type, the drawer is all results; cleared, it is the index again.
  $('browse').hidden = Boolean(q);
  if (!q || !state.loaded) {
    list.replaceChildren();
    $('find-hint').textContent = state.loaded ? `${state.stations.length.toLocaleString('en')} stations` : '';
    return;
  }
  // Each station's labels are worked out once, on the first search.
  const labels = (i) => {
    const s = state.stations[i];
    s.find ||= { place: placeOf(s), folded: { place: fold(placeOf(s)), country: fold(regionName(s.cc)), name: fold(s.name) } };
    return s.find;
  };
  searchAliases ??= placeAliases(state.stations);
  const hits = findHits(state.stations.length, q, labels, state.selection.picks, searchAliases);
  const shown = groupByBrand(hits, (i) => state.stations[i].name).slice(0, 40);
  list.replaceChildren(
    ...shown.map((members) =>
      stationButton(
        members[0],
        () => {
          closeIndex();
          go(pickSearchChannel(members, state.selection.ranks));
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
    nexttrack: () => go(chooseAlong(state.current), { along: true }),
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
// Before the directory arrives the drawn lights can be touched, not yet named.
const lightsOnly = () => !state.loaded && !!state.lights;

record.on('hover', (i, at) => {
  const cap = $('caption');
  if (i < 0 || !at || lightsOnly()) {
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
  setNoteOpen(false);
  state.seq++;
  clearTimeout(state.driftTimer);
  player.lift();
  player.stop();
  record.setLevel(0);
  $('now').classList.add('arriving');
  setStatus('');
});
record.on('release', (i) => (i >= 0 ? go(i, { light: lightsOnly() }) : go(chooseRandom())));

// Touching the resting needle drops it somewhere.
record.on('needle', dropOpening);

record.on('surface', (nearest) => {
  if (sharedStation) dropOpening();
  else if (nearest >= 0) go(nearest, { light: lightsOnly() });
});

record.on('pick', (i) => {
  $('caption').hidden = true;
  go(i, { light: lightsOnly() });
});

record.on('layout', ({ cx, cy, bottom, radiusPx: R, portrait }) => {
  document.body.style.setProperty('--glow-x', `${cx}px`);
  document.body.style.setProperty('--glow-y', `${cy}px`);
  document.body.style.setProperty('--record-bottom', `${bottom}px`);
  if (portrait) {
    document.body.classList.remove('deck-tight', 'deck-snug');
    return;
  }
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
  const deckRoom = headerBottom => cx - half(cy - (headerBottom + 18 + 54)) - gx - 20;
  // In a shallow corner the Index ends above the masthead's motto.
  const headerBottom = deckRoom(topH) < 340 ? $('index-toggle').getBoundingClientRect().bottom : topH;
  document.body.style.setProperty('--top-h', `${headerBottom}px`);
  const deckW = Math.max(128, Math.min(520, deckRoom(headerBottom)));
  document.body.style.setProperty('--deck-w', `${deckW}px`);
  // Where the corner is narrow, the row draws a little smaller to stay one
  // row, and smaller again where it is narrower still.
  document.body.classList.toggle('deck-tight', deckW < 384);
  document.body.classList.toggle('deck-snug', deckW < 340);
  document.body.style.setProperty('--label-w', `${room(base - 200 - cy)}px`);
  document.body.style.setProperty('--where-w', `${room(base - 95 - cy)}px`);
});
record.emit('layout', record.layout);

// Listening is drawn once the directory numbers the lights (before it, the openers have their own numbers).
player.on('heard', (id, seconds) => state.loaded && record.addListening(state.byId.get(id), seconds));
player.on('listenend', (id) => state.loaded && record.endListening(state.byId.get(id)));

async function reconnect(connection) {
  const replacement = await player.connect(connection.station, { retryFrom: connection.endpoint });
  if (replacement) replacement.reconnected = true;
  return replacement;
}

player.on('lost', async (_, connection) => {
  // Only a published connection can recover here. A newer selection, pause
  // or grab invalidates its sequence; a drop still landing handles its own loss.
  if (connection.onAirSeq !== state.seq) return;
  const seq = ++state.seq;
  const id = connection.station.id;
  if (connection.reconnected) return moveOn(id, seq);
  setStatus(t('lostRetry'));
  player.needleDrop({ thump: false });
  const replacement = await reconnect(connection);
  if (seq !== state.seq) return;
  if (!replacement || replacement.lost) return moveOn(id, seq);
  replacement.onAirSeq = seq;
  setStatus('');
  player.fadeIn(1.6, { recovery: true });
  meter();
});

function moveOn(id, seq) {
  const index = state.byId.get(id);
  if (index !== undefined) state.dead.add(index);
  setStatus(t('lostMove'));
  setTimeout(() => {
    if (seq !== state.seq) return;
    if (state.drift) go(chooseAlong(state.byId.get(id)), { along: true });
    else recoverPlayback();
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

$('drop').addEventListener('click', dropOpening);
let linkTimer;
$('station-link').addEventListener('click', async () => {
  const station = state.stations[state.current];
  if (!station) return;
  try {
    await navigator.clipboard.writeText(location.origin + stationPath(station.id));
    if (state.stations[state.current]?.id !== station.id) return;
    $('station-link').textContent = 'Copied';
    clearTimeout(linkTimer);
    linkTimer = setTimeout(() => { $('station-link').textContent = 'Link'; }, 2000);
  } catch {
    setStatus('Copy this station’s link from the address bar.');
  }
});
$('groove').addEventListener('click', manualWestward);
$('anywhere').addEventListener('click', playAnywhere);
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
  const places = visibleKeptIds().map(id => {
    const s = state.stations[state.byId.get(id)];
    return { id, place: placeOf(s), country: s.cc, station: s.name };
  });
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
    if (state.current >= 0) manualWestward();
    else dropOpening();
  } else if (e.key === 'ArrowLeft') {
    back();
  } else if (e.key.toLowerCase() === 'r') {
    playAnywhere();
  } else if (e.key.toLowerCase() === 'k') {
    toggleKeep();
  }
});

setInterval(() => {
  if (state.current >= 0 && !document.hidden) renderNow();
  if (state.nightOnly) applyNightMask();
}, 60000);

let landDirectory;
// Resolves once the directory is set up: true when it took over the drawn lights.
const directoryLanded = new Promise((resolve) => (landDirectory = resolve));

// Lights start only until the directory takes the record over; lightsDrawn
// settles once lights already being worked out are on the record.
let lightsOpen = true;
let lightsDrawn = null;

// The lights alone land long before the directory. They are drawn once the
// record is still (a turn under way is never stalled), numbered as the
// directory will number its stations.
async function drawLights(arriving, where) {
  const data = await arriving;
  if (!data) return;
  await record.settled();
  await new Promise((resolve) => setTimeout(resolve));
  if (!lightsOpen) return;
  let lights;
  try {
    lights = listeningLights(data, where);
  } catch {
    return;
  }
  if (!lights.length) return;
  // The record numbers its points by these lights only once they are drawn.
  lightsDrawn = record.setStations(lights).then((drawn) => {
    if (!drawn) return;
    state.lights = lights;
    applyNightMask();
  });
}

async function boot() {
  applyStill();
  const lightsArriving = fetch(lightsUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const arriving = fetch(`${import.meta.env.BASE_URL}stations.json`).catch(() => null);
  const hint = document.documentElement.dataset.edgeRegion;
  // Older HTML and static previews still obtain the edge region from the catalog.
  const edgeRegion = hint === 'cn' || hint === 'global'
    ? hint : (await arriving)?.headers.get('X-Strayhum-Region');
  const where = {
    override: new URLSearchParams(location.search).get('region'),
    edgeRegion,
  };
  Object.assign(state, listeningCatalog(opening, openers, where));
  state.stations.forEach(placeOnDisc);
  if (state.queued === 'opening') dropOpening();
  drawLights(lightsArriving, where);
  const res = await arriving;
  const body = res?.ok ? await res.arrayBuffer().catch(() => null) : null;
  // A turn under way lands, and names its place if the music is there, before
  // the directory is set up: that work would stall both.
  await record.settled();
  await new Promise((resolve) => setTimeout(resolve));
  let catalog = opening;
  if (body) {
    try { catalog = JSON.parse(new TextDecoder().decode(body)); }
    catch { /* Keep the regional openers if the directory was interrupted. */ }
  }
  if (sharedStation && !$('intro').classList.contains('shared-intro')) {
    // Legacy fragment links and the static preview only learn the name here.
    const field = name => catalog.fields.indexOf(name);
    const row = catalog.rows.find(row => row[field('id')] === sharedStation);
    if (row) {
      sharedName = row[field('name')];
      $('intro').classList.add('shared-intro');
      $('intro').querySelector('.hero').textContent = row[field('city')] || regionName(row[field('cc')]);
      $('intro').querySelector('.sub').textContent = sharedName;
    }
  }
  const directory = listeningCatalog(catalog, openers, where);
  // From here the directory takes the record over: no new lights start, and
  // lights already being worked out are finished and taken over.
  lightsOpen = false;
  await lightsDrawn;
  // The page numbers stations by the directory from the moment the record
  // does: until its lights are drawn, a touched light is still a light.
  const adopted = !!state.lights && sameLights(state.lights, directory.stations);
  if (adopted) record.adoptStations(directory.stations);
  else await record.setStations(directory.stations);
  Object.assign(state, carryOver(state, state.stations, directory), directory, { loaded: true });
  if (!state.stations.length) {
    $('drop').disabled = true;
    $('intro').querySelector('.sub').textContent = 'No stations are available for this network right now.';
  }
  state.lights = null;
  applyNightMask();
  landDirectory(adopted);
  // A shared list of kept places arrives in the address: #kept=id,id,…
  const kept = incoming.get('kept');
  if (kept) {
    const n = mergeKept(kept.split(','));
    const remaining = new URLSearchParams(location.hash.slice(1));
    remaining.delete('kept');
    const url = new URL(location.href);
    url.hash = remaining.toString();
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    if (n) {
      openIndex();
      keptHint(`${n} place${n === 1 ? '' : 's'} added to what you kept.`);
    }
  }
  renderStatic();
  if (indexOpen()) renderFind();
  document.body.classList.add('ready');
  if (state.queued === 'opening') dropOpening();
  else if (state.queued === 'anywhere') playAnywhere();
  else if (state.queued === 'shared-replacement') dropSharedReplacement();
  else if (state.queued === 'recovery') recoverPlayback();
}

boot();
