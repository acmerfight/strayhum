import { isCloudRadio, needsStationPlaylist, stationPlaylist } from './station-playlists.js';
import { ListeningClock } from './listening.js';

// Live stream playback with a synthesized needle drop.
//
// Streams that allow cross-origin reads run through Web Audio: a level meter,
// a slow loudness leveller and a gentle compressor, plus silence detection.
// Others play straight from the media element and are watched for stalls only.
// On iOS every stream plays straight from the element, because a suspended
// AudioContext there silences the lock screen. WebKit lets an element play
// sound only once a tap has played it, element by element, so iOS keeps one
// element for every station: the first tap unlocks it, and the stations the
// record moves on to by itself (after a miss, a lost stream, a drift) can
// still play.
//
// A few hand-picked stations broadcast only HLS (a playlist of short
// segments). iOS plays it itself; elsewhere hls.js, loaded only when such a
// station is chosen, feeds the element through Media Source (and where Media
// Source is missing, the element is left to try).

const mechanicalVariation = () => 0.94 + Math.random() * 0.12;

const IS_IOS =
  typeof navigator !== 'undefined' &&
  (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

const IS_HLS = /^[^?#]*\.m3u8(?:[?#]|$)/i;
let hlsModule = null;
const loadHls = () =>
  (hlsModule ||= import('hls.js/light').then(
    (m) => (m.default.isSupported() ? m.default : null),
    () => null,
  ));

// A tenth of a second of silence (8 kHz, 8-bit WAV), to unlock the iOS element.
const SILENT_WAV = `data:audio/wav;base64,${btoa(
  String.fromCharCode(...[0x52, 0x49, 0x46, 0x46], ...le32(36 + 800), ...[0x57, 0x41, 0x56, 0x45, 0x66, 0x6d, 0x74, 0x20],
    ...le32(16), 1, 0, 1, 0, ...le32(8000), ...le32(8000), 1, 0, 8, 0, ...[0x64, 0x61, 0x74, 0x61], ...le32(800)) +
    String.fromCharCode(128).repeat(800),
)}`;
function le32(n) {
  return [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255];
}

const CORS_ATTEMPT_MS = 4500;
const ATTEMPT_MS = 6500;
const STARTUP_MS = CORS_ATTEMPT_MS + ATTEMPT_MS;
const BACKUP_DELAY_MS = 2200;
const STALL_HEDGE_MS = 3000;
const HANDOFF_SECONDS = 0.4;
const STOP_FADE_SECONDS = 0.06;
const STALL_MS = 10000; // playback clock frozen this long = lost
const SILENCE_MS = 18000; // measured silence this long = dead air
const SILENCE_RMS = 0.001; // about -60 dBFS
const TARGET_RMS = 0.11; // loudness the leveller steers toward
const AGC_LIMIT = 2; // at most ±6 dB of levelling

class StaleManifest extends Error {}
class StartupTimeout extends Error {}

export class Player {
  constructor() {
    this.ctx = null;
    this.volume = 0.85;
    this.current = null;
    this.listeners = {};
    this.hints = new Map();
    this.pending = null;
    this.retiring = null;
    this.stopping = null;
    this.buf = new Float32Array(1024);
    this.needleSound = true;
    this.cue = null;
    this.canSetVolume = !IS_IOS;
    if (IS_IOS && navigator.audioSession) {
      try {
        navigator.audioSession.type = 'playback';
      } catch {
        /* older WebKit */
      }
    }
  }

  get ios() {
    return IS_IOS;
  }

  on(name, fn) {
    (this.listeners[name] ||= []).push(fn);
  }

  emit(name, ...args) {
    (this.listeners[name] || []).forEach((fn) => fn(...args));
  }

  ensureContext() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
      // Music bus: a soft compressor evens out the jumps between stations.
      this.bus = this.ctx.createDynamicsCompressor();
      this.bus.threshold.value = -20;
      this.bus.knee.value = 14;
      this.bus.ratio.value = 3;
      this.bus.attack.value = 0.02;
      this.bus.release.value = 0.4;
      this.bus.connect(this.master);
      // Needle sounds sit well under the music.
      this.fx = this.ctx.createGain();
      this.fx.gain.value = 0.7;
      this.fx.connect(this.master);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  setVolume(v) {
    const crossesMute = (this.volume === 0) !== (v === 0);
    if (crossesMute && this.current) this.sampleListening(this.current);
    this.volume = v;
    if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
    for (const c of [this.current, this.retiring]) {
      if (c && !c.graph) c.el.volume = v * c.fade;
    }
    if (crossesMute && this.current) this.sampleListening(this.current);
  }

  setNeedleSound(on) {
    this.needleSound = on;
    if (!on) this.stopCue(0.2);
  }

  surfaceNoise(seconds) {
    const ctx = this.ctx;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, Math.floor(seconds * rate), rate);
    const data = buffer.getChannelData(0);
    let hiss = 0;
    for (let i = 0; i < data.length; i++) {
      hiss = hiss * 0.97 + (Math.random() * 2 - 1) * 0.03;
      let v = hiss * 0.5;
      if (Math.random() < 0.0008) v += (Math.random() * 2 - 1) * 0.8;
      else if (Math.random() < 0.003) v += (Math.random() * 2 - 1) * 0.15;
      data[i] = v;
    }
    return buffer;
  }

  // For a tap whose stream starts later (the directory still arriving): audio
  // may only start inside a tap, so wake the AudioContext now, and on iOS let
  // the one shared element play once.
  unlock() {
    this.ensureContext();
    if (!IS_IOS || this.shared) return;
    this.shared = new Audio(SILENT_WAV);
    this.shared.play().catch(() => {});
  }

  // The needle touches the record: a soft thump, then surface noise that keeps
  // turning under the needle until the music arrives (or the needle lifts).
  needleDrop({ along = false, thump = !along } = {}) {
    if (!this.needleSound) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    if (thump) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const pitch = mechanicalVariation();
      const duration = mechanicalVariation();
      osc.frequency.setValueAtTime(88 * pitch, now);
      osc.frequency.exponentialRampToValueAtTime(38 * pitch, now + 0.18 * duration);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.2, now + 0.008 * duration);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24 * duration);
      osc.connect(g).connect(this.fx);
      osc.start(now);
      osc.stop(now + 0.3);
    }
    this.stopCue(0.05);
    // Long enough, and entered at a random point, that the crackle never audibly repeats.
    this.noiseBuffer ||= this.surfaceNoise(17);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2400;
    if (along) {
      band.frequency.setValueAtTime(2400, now);
      band.frequency.exponentialRampToValueAtTime(3300, now + 0.45);
      band.frequency.exponentialRampToValueAtTime(2400, now + 1.1);
    }
    band.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.11, now + 0.05);
    if (along) {
      g.gain.exponentialRampToValueAtTime(0.116, now + 0.45);
      g.gain.exponentialRampToValueAtTime(0.11, now + 1.1);
    }
    src.connect(band).connect(g).connect(this.fx);
    src.start(now, Math.random() * this.noiseBuffer.duration);
    this.cue = { src, g };
  }

  stopCue(seconds = 1.6) {
    const cue = this.cue;
    if (!cue || !this.ctx) return;
    this.cue = null;
    const now = this.ctx.currentTime;
    const gain = cue.g.gain;
    if (gain.cancelAndHoldAtTime) {
      gain.cancelAndHoldAtTime(now);
    } else {
      const current = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(Math.max(0.0001, current), now);
    }
    cue.g.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    cue.src.stop(now + seconds + 0.05);
  }

  // A tiny click as the needle leaves the record.
  lift() {
    this.stopCue(0.25);
    if (!this.needleSound || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const duration = mechanicalVariation();
    osc.frequency.value = 140 * mechanicalVariation();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.05, now + 0.004 * duration);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08 * duration);
    osc.connect(g).connect(this.fx);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // An explicit retry after loss gets one route, opposite the one actually on air.
  async connect(station, { retryFrom, entry = 'manual' } = {}) {
    this.ensureContext();
    this.stop();
    const preferred = this.hints.get(station.id)?.preferBackup && station.backupUrl;
    const first = retryFrom ? this.otherLine(station, retryFrom) : preferred || station.url;
    const second = !retryFrom && station.backupUrl && this.otherLine(station, first);
    return this.start(station, first, second, null, retryFrom ? 'reconnect' : entry);
  }

  otherLine(station, endpoint) {
    return endpoint === station.url && station.backupUrl ? station.backupUrl : station.url;
  }

  // One batch owns all work until a winner is adopted, including playlist
  // lookups and elements that started in the same turn as the winner.
  async start(station, first, second, stalled = null, entry = 'hedge') {
    const token = new AbortController();
    this.token = token;
    this.emit('connecting', token, station, entry, first);
    // Finish the old station's de-click ramp before opening the next stream.
    if (this.stopping) {
      await this.stopping;
      if (this.token !== token) return null;
    }
    const primary = this.openLine(station, first, token);
    let winner, delayTimer;
    try {
      if (!second || first === second) {
        winner = await primary;
      } else if (IS_IOS) {
        winner = await primary.catch(() => this.openLine(station, second, token));
      } else {
        const delay = new Promise(resolve => {
          token.signal.addEventListener('abort', resolve, { once: true });
          delayTimer = setTimeout(resolve, BACKUP_DELAY_MS);
          primary.catch(resolve); // A hard failure needs no head start.
        });
        const alternate = delay.then(() => this.openLine(station, second, token));
        winner = await Promise.any([primary, alternate]);
      }
      if (this.token !== token) return null;
    } catch (error) {
      if (this.token === token) this.emit('failed', token, error?.errors?.[0] ?? error);
      return null;
    } finally {
      clearTimeout(delayTimer);
      if (this.token === token) this.cancelPending(winner);
    }
    if (stalled && (this.current !== stalled || stalled.el.paused || stalled.el.seeking ||
        stalled.el.currentTime !== stalled.frozenAt || stalled.lost)) {
      this.emit('abandoned', token);
      this.dispose(winner);
      return null;
    }

    const hints = this.hints.get(station.id) ?? { noCors: new Set() };
    if (!IS_IOS && !winner.cors) hints.noCors.add(winner.endpoint);
    hints.preferBackup = winner.endpoint === station.backupUrl;
    if (hints.noCors.size || hints.preferBackup) this.hints.set(station.id, hints);
    else this.hints.delete(station.id);
    winner.station = station;
    this.current = winner;
    this.emit('connected', token, winner);
    this.watch(winner);
    if (stalled) this.handoff(stalled, winner);
    return winner;
  }

  async openLine(station, endpoint, token) {
    const { signal } = token;
    signal.throwIfAborted();
    const lookup = needsStationPlaylist(endpoint);
    this.emit('line', token, endpoint, lookup);
    const url = lookup ? await stationPlaylist(endpoint, fetch, signal) : endpoint;
    if (lookup && !signal.aborted) this.emit('resolved', token, endpoint);
    signal.throwIfAborted();
    const Hls = IS_HLS.test(url) && !IS_IOS ? await loadHls() : null;
    signal.throwIfAborted();
    let c;
    try {
      c = await this.openMedia(url, endpoint, station, token, Hls);
    } catch (error) {
      signal.throwIfAborted();
      // A configured backup already races this line. Otherwise renew only a
      // stale startup manifest, once, without retrying an access denial.
      if (!(error instanceof StaleManifest) || station.backupUrl || !isCloudRadio(endpoint)) throw error;
      this.emit('renew', token);
      const fresh = await stationPlaylist(endpoint, fetch, signal);
      signal.throwIfAborted();
      if (fresh === url) throw error;
      c = await this.attempt(fresh, true, token, { Hls, timeout: CORS_ATTEMPT_MS });
    }
    c.endpoint = endpoint;
    return c;
  }

  async openMedia(url, endpoint, station, token, Hls) {
    const { signal } = token;
    // Native HLS may load multiple playlists before reporting progress.
    // Keep the request intact for the full budget, including when MediaSource
    // is unavailable. A CORS fallback must fit inside that same budget.
    const nativeHls = !Hls && IS_HLS.test(url);
    const tryCors = !IS_IOS && (Hls || !this.hints.get(station.id)?.noCors.has(endpoint));
    if (!tryCors) {
      return this.attempt(url, false, token, { timeout: nativeHls ? STARTUP_MS : ATTEMPT_MS });
    }

    const started = performance.now();
    try {
      return await this.attempt(url, true, token, { Hls, probe: !nativeHls, timeout: STARTUP_MS });
    } catch (error) {
      signal.throwIfAborted();
      // hls.js requires CORS. Only a timeout merits a second try.
      const remaining = STARTUP_MS - (performance.now() - started);
      const timedOut = error instanceof StartupTimeout;
      if (remaining <= 0 || (Hls && !timedOut) || (nativeHls && timedOut)) throw error;
      return this.attempt(url, Boolean(Hls), token, { Hls, timeout: Math.min(remaining, ATTEMPT_MS) });
    }
  }

  cancelPending(winner) {
    if (this.token && !winner) this.emit('abandoned', this.token);
    this.token?.abort?.();
    this.token = null;
    for (const c of this.pending ?? []) {
      if (c === winner) continue;
      if (c.cancel) c.cancel();
      else this.dispose(c);
    }
    this.pending = null;
  }

  attempt(url, cors, token, { Hls, probe = false, timeout = ATTEMPT_MS } = {}) {
    this.emit('attempt', token);
    return new Promise((resolve, reject) => {
      // The shared iOS element is taken from whichever attempt held it.
      if (IS_IOS) this.owner?.cancel?.();
      const el = IS_IOS ? (this.shared ||= new Audio()) : new Audio();
      if (cors) el.crossOrigin = 'anonymous';
      el.preload = 'auto';
      const c = { el, graph: null, fade: 0, cors, ema: 0, quietSince: 0, listen: new AbortController() };
      if (IS_IOS) this.owner = c;
      if (cors) {
        const source = this.ctx.createMediaElementSource(el);
        const analyser = this.ctx.createAnalyser();
        analyser.fftSize = 1024;
        const fade = this.ctx.createGain();
        fade.gain.value = 0;
        const level = this.ctx.createGain();
        // Measure the raw stream, then fade and level it into the music bus.
        source.connect(analyser);
        source.connect(fade).connect(level).connect(this.bus);
        c.graph = { source, analyser, fade, level };
      } else {
        el.volume = 0;
      }
      const done = (ok, err) => {
        if (!c.cancel) return;
        c.cancel = null;
        clearTimeout(timer);
        el.removeEventListener('progress', onProgress);
        el.removeEventListener('playing', onPlaying);
        el.removeEventListener('error', onError);
        if (ok) resolve(c);
        else {
          if (!token.signal?.aborted) this.emit('attemptError', token, err);
          this.pending.delete(c);
          this.dispose(c);
          reject(err);
        }
      };
      c.cancel = () => done(false, new Error('superseded'));
      (this.pending ??= new Set()).add(c);
      const onPlaying = () => done(true);
      const onError = () => done(false, new Error('stream error'));
      // A CORS response already delivering bytes can spend the fallback budget
      // buffering in place. Restarting it would discard that progress.
      let receiving = false;
      const onProgress = () => { receiving = true; };
      const expire = () => done(false, new StartupTimeout('timeout'));
      let timer = setTimeout(() => {
        if (probe && (receiving || el.readyState > 0)) {
          timer = setTimeout(expire, ATTEMPT_MS);
        } else expire();
      }, probe ? CORS_ATTEMPT_MS : timeout);
      if (probe) el.addEventListener('progress', onProgress, { once: true });
      el.addEventListener('playing', onPlaying);
      el.addEventListener('error', onError);
      try {
        if (Hls) {
          // hls.js reports a dead stream itself; the element hears it as an error.
          c.hls = new Hls({ enableWorker: true, lowLatencyMode: false });
          c.hls.on(Hls.Events.ERROR, (_, data) => {
            if (!data.fatal) return;
            const { LEVEL_EMPTY_ERROR, MANIFEST_LOAD_ERROR, MANIFEST_PARSING_ERROR } = Hls.ErrorDetails;
            if (c.cancel && (data.details === LEVEL_EMPTY_ERROR ||
                (data.details === MANIFEST_LOAD_ERROR && data.response?.code === 410) ||
                (data.details === MANIFEST_PARSING_ERROR && data.response?.code === 200))) {
              done(false, new StaleManifest('Unusable startup playlist'));
            } else {
              el.dispatchEvent(new Event('error'));
            }
          });
          c.hls.loadSource(url);
          c.hls.attachMedia(el);
        } else {
          el.src = url;
        }
        el.play().catch((e) => {
          if (this.token === token) done(false, e);
        });
      } catch (error) {
        done(false, error);
      }
    });
  }

  // A linear gain ramp brings an already delayed programme up promptly.
  // Native elements need a timer that still advances in background tabs.
  ramp(c, target, seconds) {
    if (c.graph) {
      const gain = c.graph.fade.gain;
      const now = this.ctx.currentTime;
      const from = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(from, now);
      gain.linearRampToValueAtTime(target, now + seconds);
      c.fade = target;
      return;
    }
    const start = performance.now();
    const from = c.fade;
    clearInterval(c.ramp);
    c.ramp = setInterval(() => {
      const progress = Math.min(1, (performance.now() - start) / (seconds * 1000));
      c.fade = from + (target - from) * progress;
      c.el.volume = this.volume * c.fade;
      if (progress === 1) clearInterval(c.ramp);
    }, 16);
  }

  handoff(previous, next) {
    clearInterval(previous.tick);
    previous.listen.abort();
    next.onAirSeq = previous.onAirSeq;
    next.reconnected = previous.reconnected;
    next.clock = previous.clock;
    previous.clock = null;
    // The two media clocks have unrelated origins, even for the same show.
    next.clock.sample(next.el.currentTime, performance.now() / 1000, false);
    if (previous.graph && next.graph) {
      next.ema = previous.ema;
      next.graph.level.gain.setValueAtTime(previous.graph.level.gain.value, this.ctx.currentTime);
    }
    this.retiring = previous;
    this.ramp(previous, 0, HANDOFF_SECONDS);
    this.ramp(next, 1, HANDOFF_SECONDS);
    previous.release = setTimeout(() => {
      this.dispose(previous);
      this.retiring = null;
    }, HANDOFF_SECONDS * 1000);
  }

  fadeIn(seconds = 2.4, { recovery = false, quick = false } = {}) {
    const c = this.current;
    if (!c) return;
    this.emit('air', c);
    this.stopCue(seconds * 0.8);
    if (quick && this.canSetVolume) {
      this.ramp(c, 1, seconds);
    } else if (c.graph) {
      const g = c.graph.fade.gain;
      const now = this.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(0.0001, now);
      // Let the music emerge under the needle sound. A reconnect has its own shorter ramp.
      if (!recovery) g.exponentialRampToValueAtTime(0.05, now + seconds * 0.2);
      g.exponentialRampToValueAtTime(1, now + seconds);
      c.fade = 1;
    } else if (!this.canSetVolume) {
      // iOS ignores element volume; the music simply begins.
      c.fade = 1;
      c.el.volume = 1;
    } else {
      const start = performance.now();
      const step = () => {
        if (this.current !== c) return;
        const progress = Math.min(1, (performance.now() - start) / (seconds * 1000));
        c.fade = progress * progress;
        c.el.volume = this.volume * c.fade;
        if (progress < 1) c.frame = requestAnimationFrame(step);
      };
      step();
    }
    // The element may have played muted under the landing animation. Start here.
    c.clock = new ListeningClock(c.el.currentTime, performance.now() / 1000, this.audible(c));
  }

  audible(c, rms) {
    const el = c.el;
    if (!c.flowing || el.paused || el.ended || el.seeking || el.muted || !this.volume || !el.volume) return false;
    if (!c.graph) return true;
    if (this.ctx.state !== 'running') return false;
    const gain = c.graph.fade.gain.value * c.graph.level.gain.value * this.master.gain.value;
    return (rms ?? this.rms(c)) * gain >= SILENCE_RMS;
  }

  sampleListening(c, rms) {
    if (!c.clock) return;
    const seconds = c.clock.sample(c.el.currentTime, performance.now() / 1000, this.audible(c, rms));
    if (seconds > 0) this.emit('heard', c.station.id, seconds);
  }

  endListening(c) {
    if (!c.clock) return;
    this.sampleListening(c);
    c.clock = null;
    this.emit('listenend', c.station.id);
  }

  // Watch for a stream that stops: errors, a frozen clock, or (when we can
  // listen) a long stretch of silence. Also steers the loudness leveller.
  watch(c) {
    let lastTime = c.el.currentTime;
    let lastMove = performance.now();
    let lastTick = lastMove;
    let observedSince = lastMove;
    let counted = false;
    let triedHedge = false;
    let shortStops = [];
    c.quietSince = 0;
    c.flowing = true;
    const flow = on => {
      if (this.current !== c || c.flowing === on) return;
      this.sampleListening(c);
      c.flowing = on;
      this.sampleListening(c);
    };
    const options = { signal: c.listen.signal };
    for (const event of ['waiting', 'pause', 'seeking', 'emptied']) {
      c.el.addEventListener(event, () => flow(false), options);
    }
    c.el.addEventListener('playing', () => flow(true), options);
    c.el.addEventListener('seeked', () => flow(!c.el.paused && c.el.readyState >= 3), options);
    let muted = c.el.muted || c.el.volume === 0;
    c.el.addEventListener('volumechange', () => {
      const silent = c.el.muted || c.el.volume === 0;
      if (silent !== muted) this.sampleListening(c);
      muted = silent;
    }, options);
    if (c.graph) this.ctx.addEventListener('statechange', () => this.sampleListening(c), options);
    const lost = (why) => {
      if (this.current !== c || c.lost) return;
      c.lost = true;
      this.cancelPending();
      clearInterval(c.tick);
      this.endListening(c);
      this.emit('lost', why, c);
    };
    // Firefox reports a decode error on some AAC streams yet keeps playing;
    // a decode error is left to the frozen-clock check below.
    c.el.addEventListener('error', () => c.el.error?.code !== 3 && lost('error'), { signal: c.listen.signal });
    c.el.addEventListener('ended', () => lost('ended'), { signal: c.listen.signal });
    c.tick = setInterval(() => {
      if (this.current !== c) return clearInterval(c.tick);
      const now = performance.now();
      // A suspended tab cannot observe what happened between samples.
      const interrupted = now - lastTick > 1000 || c.el.seeking || c.el.paused;
      if (interrupted) {
        observedSince = now;
        counted = false;
        shortStops = [];
      }
      if (c.clock) this.emit('observation', c, now - lastTick, interrupted,
        c.el.currentTime === lastTime ? now - observedSince : 0);
      lastTick = now;
      if (c.el.paused || c.el.seeking || c.el.currentTime !== lastTime) {
        if (triedHedge) this.cancelPending();
        triedHedge = false;
        counted = false;
        observedSince = now;
        lastTime = c.el.currentTime;
        lastMove = now;
      } else if (now - lastMove >= STALL_MS) {
        return lost('stall');
      } else if (c.clock && navigator.onLine) {
        if (c.station.backupUrl && !counted && now - observedSince >= 1000) {
          counted = true;
          shortStops = shortStops.filter(t => now - t < 60000);
          shortStops.push(now);
          if (shortStops.length >= 3) return lost('rebuffer');
        }
        if (!IS_IOS && !triedHedge && now - observedSince >= STALL_HEDGE_MS) {
          triedHedge = true;
          c.frozenAt = lastTime;
          void this.start(c.station, this.otherLine(c.station, c.endpoint), null, c);
        }
      }
      const rms = c.graph ? this.rms(c) : null;
      this.sampleListening(c, rms);
      if (!c.graph) return;
      if (rms < SILENCE_RMS) {
        c.quietSince ||= now;
        if (now - c.quietSince > SILENCE_MS) return lost('silence');
        return;
      }
      c.quietSince = 0;
      // Leveller: a slow average of loudness, nudged toward the target.
      c.ema = c.ema ? c.ema * 0.94 + rms * 0.06 : rms;
      const gain = Math.min(AGC_LIMIT, Math.max(1 / AGC_LIMIT, TARGET_RMS / c.ema));
      c.graph.level.gain.setTargetAtTime(gain, this.ctx.currentTime, 1.5);
    }, 250);
  }

  rms(c) {
    c.graph.analyser.getFloatTimeDomainData(this.buf);
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) sum += this.buf[i] * this.buf[i];
    return Math.sqrt(sum / this.buf.length);
  }

  // 0..1 loudness for the visuals, or null when the stream cannot be analysed.
  level() {
    const c = this.current;
    if (!c || !c.graph) return null;
    return Math.min(1, this.rms(c) * 3.2 * c.graph.level.gain.value);
  }

  dispose(c) {
    if (!c) return;
    clearInterval(c.tick);
    clearInterval(c.ramp);
    if (c.frame != null) cancelAnimationFrame(c.frame);
    c.listen.abort();
    // The shared iOS element may already be playing a later station.
    if (c.el === this.shared && this.owner !== c) return;
    if (this.owner === c) this.owner = null;
    c.hls?.destroy();
    c.el.pause();
    c.el.removeAttribute('src');
    c.el.load();
    if (c.graph) {
      for (const node of Object.values(c.graph)) node.disconnect();
    }
  }

  stop() {
    this.cancelPending();
    const c = this.current;
    if (!c) return;
    this.emit('stopped', c);
    this.endListening(c);
    this.current = null;
    const outgoing = [c];
    if (this.retiring) {
      clearTimeout(this.retiring.release);
      outgoing.push(this.retiring);
      this.retiring = null;
    }
    const fading = [];
    for (const line of outgoing) {
      if (line.graph && this.ctx.state === 'running' && line.graph.fade.gain.value > 0 &&
          this.volume && !line.el.paused && !line.el.ended && !line.el.muted && !line.lost) {
        clearInterval(line.tick);
        line.listen.abort();
        this.ramp(line, 0, STOP_FADE_SECONDS);
        fading.push(line);
      } else {
        this.dispose(line);
      }
    }
    if (!fading.length) return;
    // Leave a little headroom for the audio render thread to reach zero.
    this.stopping = new Promise(resolve => {
      setTimeout(() => {
        for (const line of fading) this.dispose(line);
        this.stopping = null;
        resolve();
      }, STOP_FADE_SECONDS * 1000 + 20);
    });
  }
}
