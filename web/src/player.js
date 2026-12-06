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

const IS_IOS =
  /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const IS_HLS = /\.m3u8(\?|$)/i;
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

const ATTEMPT_MS = 8000; // per connection attempt
const STALL_MS = 10000; // playback clock frozen this long = lost
const SILENCE_MS = 18000; // measured silence this long = dead air
const SILENCE_RMS = 0.001; // about -60 dBFS
const TARGET_RMS = 0.11; // loudness the leveller steers toward
const AGC_LIMIT = 2; // at most ±6 dB of levelling
const FADE_FROM = 0.01; // -40 dB: music fades in from just audible, not from silence

export class Player {
  constructor() {
    this.ctx = null;
    this.volume = 0.85;
    this.current = null;
    this.listeners = {};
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
    if (this.current && !this.current.graph) this.current.el.volume = v * this.current.fade;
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

  // As a turn begins, for a sound at once: the click of the start button,
  // then the hush of the platter gathering speed until the needle lands.
  spinUp() {
    if (!this.needleSound || this.cue?.motor) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const click = ctx.createGain();
    osc.frequency.setValueAtTime(1900, now);
    osc.frequency.exponentialRampToValueAtTime(700, now + 0.02);
    click.gain.setValueAtTime(0.0001, now);
    click.gain.exponentialRampToValueAtTime(0.12, now + 0.002);
    click.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(click).connect(this.fx);
    osc.start(now);
    osc.stop(now + 0.05);
    this.stopCue(0.1);
    this.hushBuffer ||= this.hush(4);
    const src = ctx.createBufferSource();
    src.buffer = this.hushBuffer;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 900;
    band.Q.value = 0.7;
    const g = ctx.createGain();
    // About as long as a direct-drive platter takes to reach speed.
    g.gain.setValueAtTime(0.003, now);
    g.gain.exponentialRampToValueAtTime(0.025, now + 0.7);
    src.connect(band).connect(g).connect(this.fx);
    src.start(now, Math.random() * this.hushBuffer.duration);
    this.cue = { src, g, motor: true };
  }

  // Smooth noise without the crackle, for the turning platter.
  hush(seconds) {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, Math.floor(seconds * ctx.sampleRate), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let v = 0;
    for (let i = 0; i < data.length; i++) {
      v = v * 0.9 + (Math.random() * 2 - 1) * 0.1;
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
  needleDrop({ thump = true } = {}) {
    if (!this.needleSound) return;
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    if (thump) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(88, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.2, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      osc.connect(g).connect(this.fx);
      osc.start(now);
      osc.stop(now + 0.3);
    }
    this.stopCue(this.cue?.motor ? 0.3 : 0.05);
    // Long enough, and entered at a random point, that the crackle never audibly repeats.
    this.noiseBuffer ||= this.surfaceNoise(17);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 2400;
    band.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.11, now + 0.05);
    src.connect(band).connect(g).connect(this.fx);
    src.start(now, Math.random() * this.noiseBuffer.duration);
    this.cue = { src, g };
  }

  stopCue(seconds = 1.6) {
    const cue = this.cue;
    if (!cue || !this.ctx) return;
    this.cue = null;
    const now = this.ctx.currentTime;
    cue.g.gain.cancelScheduledValues(now);
    cue.g.gain.setValueAtTime(Math.max(0.0001, cue.g.gain.value), now);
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
    osc.frequency.value = 140;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.05, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g).connect(this.fx);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // Begin connecting; resolves when audio is flowing (still silent).
  async connect(station) {
    this.ensureContext();
    this.stop();
    const token = {};
    this.token = token;
    let c = null;
    let slow = false;
    const Hls = IS_HLS.test(station.url) && !IS_IOS ? await loadHls() : null;
    if (this.token !== token) return null;
    if (!IS_IOS) {
      try {
        c = await this.attempt(station.url, true, token, Hls);
      } catch (e) {
        c = null;
        slow = e?.message === 'timeout';
      }
      if (this.token !== token) return this.dispose(c), null;
    }
    if (!c) {
      // hls.js fetches under CORS either way, so trying without it changes
      // nothing: an HLS stream that refused (404, CORS) is not tried again,
      // and one that was only slow gets a second, warmer try, still listened to.
      if (Hls && !slow) return null;
      c = await this.attempt(station.url, Boolean(Hls), token, Hls);
      if (this.token !== token) return this.dispose(c), null;
    }
    c.stationId = station.id;
    this.current = c;
    this.watch(c);
    return c;
  }

  attempt(url, cors, token, Hls = null) {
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
        c.cancel = null;
        clearTimeout(timer);
        el.removeEventListener('playing', onPlaying);
        el.removeEventListener('error', onError);
        if (ok) resolve(c);
        else {
          this.dispose(c);
          reject(err);
        }
      };
      c.cancel = () => done(false, new Error('superseded'));
      const onPlaying = () => done(true);
      const onError = () => done(false, new Error('stream error'));
      const timer = setTimeout(() => done(false, new Error('timeout')), ATTEMPT_MS);
      el.addEventListener('playing', onPlaying);
      el.addEventListener('error', onError);
      if (Hls) {
        // hls.js reports a dead stream itself; the element hears it as an error.
        c.hls = new Hls({ enableWorker: true, lowLatencyMode: false });
        c.hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) el.dispatchEvent(new Event('error'));
        });
        c.hls.loadSource(url);
        c.hls.attachMedia(el);
      } else {
        el.src = url;
      }
      el.play().catch((e) => {
        if (this.token === token) done(false, e);
      });
    });
  }

  fadeIn(seconds = 2.4) {
    const c = this.current;
    if (!c) return;
    this.stopCue(seconds * 0.8);
    if (c.graph) {
      const g = c.graph.fade.gain;
      const now = this.ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(FADE_FROM, now);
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
        const k = Math.min(1, (performance.now() - start) / (seconds * 1000));
        c.fade = Math.sqrt(FADE_FROM) + (1 - Math.sqrt(FADE_FROM)) * k;
        c.el.volume = this.volume * c.fade * c.fade;
        if (c.fade < 1) requestAnimationFrame(step);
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
    if (seconds > 0) this.emit('heard', c.stationId, seconds);
  }

  endListening(c) {
    if (!c.clock) return;
    this.sampleListening(c);
    c.clock = null;
    this.emit('listenend', c.stationId);
  }

  // Watch for a stream that stops: errors, a frozen clock, or (when we can
  // listen) a long stretch of silence. Also steers the loudness leveller.
  watch(c) {
    let lastTime = c.el.currentTime;
    let lastMove = performance.now();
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
      if (this.current !== c) return;
      clearInterval(c.tick);
      this.endListening(c);
      this.emit('lost', why);
    };
    // Firefox reports a decode error on some AAC streams yet keeps playing;
    // a decode error is left to the frozen-clock check below.
    c.el.addEventListener('error', () => c.el.error?.code !== 3 && lost('error'), { signal: c.listen.signal });
    c.el.addEventListener('ended', () => lost('ended'), { signal: c.listen.signal });
    c.tick = setInterval(() => {
      if (this.current !== c) return clearInterval(c.tick);
      const now = performance.now();
      if (c.el.currentTime !== lastTime) {
        lastTime = c.el.currentTime;
        lastMove = now;
      } else if (!c.el.paused && now - lastMove > STALL_MS) {
        return lost('stall');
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
    c.listen.abort();
    // The shared iOS element may already be playing a later station.
    if (c.el === this.shared && this.owner !== c) return;
    try {
      c.hls?.destroy();
      c.el.pause();
      c.el.removeAttribute('src');
      c.el.load();
      if (c.graph) c.graph.source.disconnect();
    } catch {
      /* already gone */
    }
  }

  stop() {
    this.token = null;
    const c = this.current;
    if (!c) return;
    this.endListening(c);
    this.current = null;
    clearInterval(c.tick);
    if (c.graph && this.ctx) {
      c.graph.fade.gain.cancelScheduledValues(this.ctx.currentTime);
      c.graph.fade.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
      setTimeout(() => this.dispose(c), 600);
    } else {
      this.dispose(c);
    }
  }
}
