import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import landUrl from './assets/land.webp';
import previewLandUrl from './assets/land-preview.webp?inline';
import { EMBER_LIFETIME, EMBER_HALF_LIFE } from './embers.js';
import { emberProgress } from './listening.js';
import { placeOnDisc, RADIUS_SCALE, EARTH_RATE } from './geo.js';
import { TRAIL_SEGMENTS, densityWeights, lightBuffers } from './light-buffers.js';
import LightWorker from './light-worker.js?worker&inline';

// The Earth seen from above the North Pole, drawn in light: a record whose
// grooves are the trails of live music stations turning with the planet.
//
// Lights are rendered in HDR: only their cores rise above 1.0, so a bloom
// with a threshold near 1 makes the lights glow and leaves the record matte.
// A final pass compresses highlights toward white and dithers the dark.

const TAU = Math.PI * 2;
const IDLE_SPIN = 0.045; // rad/s while nothing plays
const NEEDLE_ANGLE = -0.62; // screen angle where the needle meets the record
const NEEDLE_OUT = 1.1; // where the needle rests, just beyond the rim
const NEEDLE_FAR = 2.4; // the thread runs in from beyond the screen
const CENTER_R = 0.075;
// Components per vertex of each light attribute (light-buffers.js); the rest have one.
const ITEM_SIZE = { position: 3, aLatLon: 2, aFade: 2, aEmber: 2 };
const MOBILE = matchMedia('(pointer: coarse)').matches;
const MAX_DPR = MOBILE ? 1.5 : 2;
// ?hq pins full quality (for review on slow software renderers).
const ADAPTIVE = !new URLSearchParams(location.search).has('hq');

const passVert = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// The room: a deep ink gradient, a cool glow behind the record, warmth low left.
const roomFrag = /* glsl */ `
uniform vec2 uRes, uGlow;
uniform float uGlowR;
void main() {
  vec2 p = gl_FragCoord.xy;
  vec3 col = mix(vec3(0.035, 0.047, 0.063), vec3(0.043, 0.063, 0.086), p.y / uRes.y);
  float g = length(p - uGlow) / uGlowR;
  col += vec3(0.47, 0.59, 0.75) * 0.075 * (1.0 - smoothstep(0.0, 1.0, g));
  float w = length((p - vec2(0.0, 0.0)) / uRes.yy * vec2(1.0, 1.4));
  col += vec3(1.0, 0.66, 0.39) * 0.03 * (1.0 - smoothstep(0.0, 0.9, w));
  gl_FragColor = vec4(col, 1.0);
}`;

const discFrag = /* glsl */ `
#define PI 3.141592653589793
#define TAU 6.283185307179586
uniform sampler2D uLand;
uniform vec3 uSun;
uniform float uRot, uTime, uOpen, uIntro, uGrooves, uPlayR, uPlayOn, uLevel, uIgnite;
varying vec2 vP;

float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

void main() {
  float r = length(vP);
  float px = fwidth(r);
  float inside = 1.0 - smoothstep(1.0 - px, 1.0 + px, r);
  if (inside <= 0.0) discard;
  float th = atan(vP.y, vP.x);

  float colat = 2.0 * asin(clamp(r / ${RADIUS_SCALE.toFixed(6)}, 0.0, 1.0));
  float lat = 0.5 * PI - colat;
  float land = texture2D(uLand, vec2(th / TAU + 0.5, lat / PI + 0.5)).r;
  vec3 v = vec3(cos(lat) * cos(th), cos(lat) * sin(th), sin(lat));
  float sunDot = dot(v, uSun);
  float day = smoothstep(-0.12, 0.12, sunDot);

  // Vinyl: a hair darker than the night around it.
  vec3 col = mix(vec3(0.030, 0.038, 0.050), vec3(0.020, 0.026, 0.035), r);

  // Moonlit land, a little paler where the sun is up.
  vec3 landCol = mix(vec3(0.062, 0.078, 0.094), vec3(0.100, 0.116, 0.132), day);
  col = mix(col, landCol, land * uOpen);

  // Dusk and dawn: a faint warm band where the sun is on the horizon.
  float dusk = exp(-pow(sunDot / 0.09, 2.0));
  col += vec3(1.0, 0.60, 0.36) * dusk * (0.01 + 0.06 * land) * uOpen;

  // Fine grooves, barely there.
  float g = r * uGrooves;
  float fw = fwidth(g);
  float d = abs(fract(g) - 0.5);
  float groove = smoothstep(0.5 - fw * 1.1, 0.5, d) * (1.0 - smoothstep(0.25, 0.6, fw));
  col += vec3(0.78, 0.82, 0.88) * groove * (0.02 + 0.03 * land + uIntro * (0.008 + 0.002 * land)) * uOpen;

  // Two soft sheens fixed to the room, sliding over the turning grooves:
  // the light a record catches, and the first sign that this is one.
  float s = th + uRot;
  float sheen = pow(abs(cos(s - 0.95)), 8.0) * 0.65 + pow(abs(cos(s + 0.6)), 18.0) * 0.35;
  col += vec3(0.62, 0.68, 0.80) * sheen * (0.02 + 0.085 * groove + uIntro * (0.012 + 0.030 * groove)) * uOpen * smoothstep(0.1, 0.35, r);

  // The groove being played: a hairline of light all the way round.
  float dr = abs(r - uPlayR);
  vec3 amber = vec3(1.0, 0.70, 0.42);
  float hair = 1.0 - smoothstep(0.0, px * 1.4, dr);
  col += amber * uPlayOn * (hair * (0.34 + 0.2 * uLevel + 0.22 * uIgnite) + exp(-dr / 0.018) * (0.045 + 0.05 * uLevel + 0.04 * uIgnite));

  // Rim and centre spindle.
  // (present from the first frame, matching the HTML poster underneath)
  col += vec3(0.85, 0.83, 0.78) * (1.0 - smoothstep(0.0, px * 1.3, abs(r - 0.997))) * 0.24;
  float c = 1.0 - smoothstep(${CENTER_R.toFixed(3)} - px, ${CENTER_R.toFixed(3)} + px, r);
  col = mix(col, vec3(0.012, 0.015, 0.02), c);
  col += vec3(0.85, 0.83, 0.78) * (1.0 - smoothstep(0.0, px * 1.3, abs(r - ${CENTER_R.toFixed(3)}))) * 0.2;
  col += vec3(0.85, 0.83, 0.78) * (1.0 - smoothstep(0.006, 0.006 + px, r)) * 0.55;

  col += (hash(vP * 1300.0 + uTime) - 0.5) * 0.008;
  gl_FragColor = vec4(col, inside);
}`;

const lightCommon = /* glsl */ `
attribute vec2 aLatLon;
attribute float aSeed;
attribute float aMask;
attribute float aWeight; // dims lights where many crowd together
uniform vec3 uSun;
uniform float uTime, uOpen, uTwinkle;
float nightOf(vec2 ll) {
  vec3 v = vec3(cos(ll.x) * cos(ll.y), cos(ll.x) * sin(ll.y), sin(ll.x));
  return smoothstep(0.1, -0.14, dot(v, uSun));
}
float shownOf(float seed, float night) {
  // Lights come on one by one, the night side first, like cities at dusk.
  float order = mix(0.45 + seed * 0.55, seed * 0.5, night);
  return smoothstep(order * 0.85, order * 0.85 + 0.15, uOpen);
}`;

const trailVert = /* glsl */ `
${lightCommon}
attribute vec2 aFade; // full-arc fraction, native star fraction (-1 on the extension)
attribute vec2 aEmber; // frozen progress, departure seconds relative to emberOrigin (-1 while listening)
uniform float uListenProgress, uEmberNow;
varying float vA, vNight, vFade, vProgress, vWarmth;
void main() {
  bool listening = aEmber.y < 0.0;
  vProgress = listening ? uListenProgress : aEmber.x;
  vFade = aFade.x;
  if (aFade.y < 0.0 && vProgress == 0.0) {
    // Both endpoints of every unused extension lie outside the clip volume.
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vNight = nightOf(aLatLon);
  float mask = mix(0.15, 1.0, aMask);
  float head = aFade.y < 0.0 ? 0.0 : 1.0 - aFade.y;
  vA = head * head * mix(0.07, 0.2, vNight) * shownOf(aSeed, vNight) * mask * aWeight;
  vWarmth = 0.0;
  if (vProgress > 0.0) {
    float age = listening ? 0.0 : max(0.0, uEmberNow - aEmber.y);
    float residual = exp2(-age / ${EMBER_HALF_LIFE}.0);
    vWarmth = age < ${EMBER_LIFETIME}.0 ? (0.24 * residual + 0.16 * exp(-age / 240.0)) * mask : 0.0;
  }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const trailFrag = /* glsl */ `
varying float vA, vNight, vFade, vProgress, vWarmth;
void main() {
  float glow = 0.0;
  if (vProgress > 0.0 && vFade < vProgress) {
    float edge = 1.0 - smoothstep(max(0.0, vProgress - 0.06), vProgress, vFade);
    float head = 1.0 - vFade;
    glow = vWarmth * head * sqrt(head) * edge * smoothstep(0.0, 0.006, vProgress);
  }
  vec3 col = mix(vec3(0.86, 0.88, 0.92), vec3(1.0, 0.78, 0.52), vNight);
  vec3 ember = vec3(1.0, 0.44, 0.24);
  float a = vA + glow;
  gl_FragColor = vec4((col * vA + ember * glow) / max(a, 1e-4), a);
}`;

const pointVert = /* glsl */ `
${lightCommon}
attribute float aIndex;
attribute float aVisited;
uniform float uSize, uHover, uPlaying, uLevel;
varying float vA, vNight, vHot, vVisited, vWeight;
void main() {
  vNight = nightOf(aLatLon);
  float playing = step(abs(aIndex - uPlaying), 0.5);
  vHot = max(step(abs(aIndex - uHover), 0.5), playing);
  vVisited = aVisited;
  float twinkle = 1.0 - uTwinkle * (0.18 - 0.18 * sin(uTime * (0.5 + aSeed * 1.3) + aSeed * 60.0));
  // Daylight lights are dimmer to begin with, so crowding dims them less.
  float w = pow(aWeight, mix(0.8, 1.0, vNight));
  vWeight = max(aWeight, vHot);
  vA = shownOf(aSeed, vNight) * twinkle * mix(0.52, 0.85, vNight) * mix(0.12, 1.0, aMask) * max(w, vHot);
  // Crowded lights are finer grains, so a city of stations stays stardust.
  gl_PointSize = uSize * (1.0 + 0.25 * vNight) * mix(0.62, 1.0, vWeight) * (1.0 + 1.4 * vHot + playing * uLevel * 1.2);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// Cores burn above 1.0 so the bloom picks them out; halos stay below it.
const pointFrag = /* glsl */ `
uniform float uCore, uHalo;
varying float vA, vNight, vHot, vVisited, vWeight;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = exp(-d * d * 34.0);
  float halo = exp(-d * d * 5.0) * (0.035 + 0.09 * vNight * vWeight + 0.45 * vHot) * uHalo;
  vec3 warm = vec3(1.0, 0.80, 0.56);
  vec3 cool = vec3(0.74, 0.80, 0.90); // daylight lights: pale, silvery, never white-hot
  vec3 col = mix(cool, warm, max(max(vNight, vHot), vVisited));
  // Only night lights (and the one under the needle) burn hot enough to bloom.
  // Only lone night lights (and the one under the needle) burn hot; in a crowd they add up instead.
  float i = (core * mix(1.0, uCore, max(vNight * vWeight * vWeight, vHot)) + halo) * vA;
  gl_FragColor = vec4(col * i, 1.0);
}`;

// Highlights roll off toward warm white instead of clipping; the dark is dithered.
const finishShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTime;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  float m = max(c.r, max(c.g, c.b));
  if (m > 0.8) {
    float k = 0.8 + 0.2 * (1.0 - exp(-(m - 0.8) / 0.2));
    c = mix(c * (k / m), vec3(k), clamp((m - 1.0) * 0.3, 0.0, 0.55));
  }
  vec2 q = gl_FragCoord.xy + fract(uTime) * 61.0;
  c += (hash(q) + hash(q + 17.3) - 1.0) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`,
};

function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// The record turns like a platter on a motor: it gathers speed, never passes
// 33⅓ rpm, and comes to rest without overshoot. Each turn picks the cruising
// speed that lands it in about the time it should take.
const CRUISE_MAX = (33.33 / 60) * TAU; // rad/s
const MOTOR_TAU = 0.32; // s, how quickly the platter answers the motor

// Time to cover `delta` under the motor until braking starts.
function motorTime(delta, v0, vc, settle) {
  const step = 1 / 120;
  const w = TAU / settle;
  let x = 0;
  let v = v0;
  for (let t = 0; t < 30; t += step) {
    if (v > 0 && delta - x <= v / w) return t;
    v += (vc - v) * (1 - Math.exp(-step / MOTOR_TAU));
    x += v * step;
  }
  return 30;
}

function planTurn(delta, v0, want, settle) {
  if (motorTime(delta, v0, CRUISE_MAX, settle) + settle >= want) return CRUISE_MAX;
  let lo = 0.02;
  let hi = CRUISE_MAX;
  for (let k = 0; k < 22; k++) {
    const mid = (lo + hi) / 2;
    if (motorTime(delta, v0, mid, settle) + settle > want) lo = mid;
    else hi = mid;
  }
  return hi;
}

function wrap(a) {
  return ((a % TAU) + TAU) % TAU;
}

function shaderMat(fragmentShader, uniforms = {}, extra = {}) {
  return new THREE.ShaderMaterial({ uniforms, vertexShader: passVert, fragmentShader, transparent: true, depthWrite: false, ...extra });
}

export class Record {
  constructor(canvas, { poster, reducedMotion = false, still = false } = {}) {
    this.canvas = canvas;
    // Recent wall-clock dates fit in a float without colliding with the listening sentinel.
    this.emberOrigin = Date.now() - EMBER_LIFETIME * 1000;
    this.poster = poster;
    this.contextLost = false;
    this.reducedMotion = reducedMotion;
    this.still = still;
    this.ignite = 0;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.dpr = Math.min(window.devicePixelRatio, MAX_DPR);
    this.renderer.setPixelRatio(this.dpr);
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);

    this.room = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uGlow: { value: new THREE.Vector2() }, uGlowR: { value: 1 } },
        vertexShader: `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`,
        fragmentShader: roomFrag,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.room.frustumCulled = false;
    this.room.renderOrder = -10;
    this.scene.add(this.room);

    this.platform = new THREE.Group();
    this.scene.add(this.platform);
    this.disc = new THREE.Group();
    this.platform.add(this.disc);

    const blank = document.createElement('canvas');
    blank.width = blank.height = 2;
    const landTex = new THREE.CanvasTexture(blank);

    this.uniforms = {
      uLand: { value: landTex },
      uSun: { value: new THREE.Vector3(1, 0, 0) },
      uRot: { value: 0 },
      uTime: { value: 0 },
      uOpen: { value: reducedMotion ? 1 : 0 },
      uIntro: { value: 1 },
      uGrooves: { value: 160 },
      uPlayR: { value: 0 },
      uPlayOn: { value: 0 },
      uIgnite: { value: 0 },
      uLevel: { value: 0 },
      uTwinkle: { value: still ? 0 : 1 },
    };
    const loader = new THREE.TextureLoader();
    const setLand = texture => {
      texture.generateMipmaps = false;
      texture.minFilter = THREE.LinearFilter;
      texture.wrapS = THREE.RepeatWrapping;
      const previous = this.uniforms.uLand.value;
      this.uniforms.uLand.value = texture;
      previous.dispose();
    };
    loader.load(previewLandUrl, texture => {
      if (this.uniforms.uLand.value === landTex) setLand(texture);
      else texture.dispose();
    });
    loader.load(landUrl, setLand);

    this.discMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 256), shaderMat(discFrag, this.uniforms));
    this.disc.add(this.discMesh);

    this.buildNeedle();

    // A hairline ring around the light under the pointer.
    this.hoverRing = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      shaderMat(
        /* glsl */ `uniform float uA; varying vec2 vP; void main(){ float d = length(vP); float w = fwidth(d); float a = (1.0 - smoothstep(0.0, w * 1.4, abs(d - 0.8))) * uA; gl_FragColor = vec4(vec3(0.95, 0.92, 0.85), a * 0.8); }`,
        { uA: { value: 0 } },
        { depthTest: false },
      ),
    );
    this.hoverRing.renderOrder = 3;
    this.disc.add(this.hoverRing);
    this.hoverA = 0;

    this.stations = [];
    this.points = null;
    this.hoverIndex = -1;
    this.playing = null; // the station the needle is on or heading for
    this.rot = 0.8;
    this.spin = this.idleSpin();
    this.mode = 'idle'; // idle | seeking | playing
    this.needleR = NEEDLE_OUT;
    this.anim = null;
    this.level = 0;
    this.drops = 0;

    this.setupPost();
    this.timer = new THREE.Timer();
    this.listeners = {};
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.perf = { ema: 16, slow: 0, skip: false };
    this.bindPointer();
    this.resize();
    this.startLightWorker();
    this.makeLights();
    // Safe-area padding and standalone viewport units can settle after load,
    // independently of window.resize. Only rebuild targets for a changed layout.
    const measure = () => this.resize(false);
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    if (poster) {
      const observer = new ResizeObserver(measure);
      observer.observe(canvas);
      observer.observe(poster);
      const header = document.querySelector('.top');
      if (header) observer.observe(header, { box: 'border-box' });
    }
    document.addEventListener('visibilitychange', () => this.onVisibility());
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.contextLost = true;
      this.onVisibility();
      this.dropPost();
    });
    // WebGLRenderer restores its own state first. Rebuild only the effect chain
    // that was active, using the capabilities of the restored context.
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      if (this.post) this.setupPost();
      this.uniforms.uLand.value.needsUpdate = true;
      this.resize();
      this.onVisibility();
    });
    this.onVisibility();
  }

  on(name, fn) {
    (this.listeners[name] ||= []).push(fn);
  }

  emit(name, ...args) {
    (this.listeners[name] || []).forEach((fn) => fn(...args));
  }

  // The light materials exist from the start, so their programs compile (in the
  // background where the browser allows) long before the first frame with lights.
  makeLights() {
    this.lightUniforms = {
      uSun: this.uniforms.uSun,
      uTime: this.uniforms.uTime,
      uOpen: this.uniforms.uOpen,
      uLevel: this.uniforms.uLevel,
      uTwinkle: this.uniforms.uTwinkle,
      uSize: { value: this.pointSize() },
      uHover: { value: -1 },
      uPlaying: { value: -1 },
      uListenProgress: { value: 0 },
      uEmberNow: { value: 0 },
      uCore: { value: 1 },
      uHalo: { value: 1 },
    };
    this.syncLightGain();
    const material = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({
      uniforms: this.lightUniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });
    this.trailMaterial = material(trailVert, trailFrag);
    this.pointMaterial = material(pointVert, pointFrag);
    // A program depends on the target it draws into: the composer's buffer when
    // there is one (linear output), the screen otherwise.
    const warm = new THREE.Scene();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
    warm.add(new THREE.Points(geometry, this.pointMaterial), new THREE.LineSegments(geometry, this.trailMaterial));
    const target = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.composer ? this.composer.readBuffer : null);
    this.renderer.compileAsync(warm, this.camera, this.scene).catch(() => {}).finally(() => geometry.dispose());
    this.renderer.setRenderTarget(target);
  }

  setupPost() {
    const gl = this.renderer.getContext();
    this.post = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (this.lightUniforms) this.syncLightGain();
    if (!this.post) return;
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: MOBILE ? 0 : 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.25, 1.15);
    this.composer.addPass(this.bloom);
    this.finish = new ShaderPass(finishShader);
    this.composer.addPass(this.finish);
  }

  syncLightGain() {
    this.lightUniforms.uCore.value = this.post ? 2 : 1;
    this.lightUniforms.uHalo.value = this.post ? 0.45 : 1;
  }

  dropPost() {
    if (!this.composer) return;
    // Three r187 leaves the high-pass material out of UnrealBloomPass.dispose().
    this.bloom.materialHighPassFilter.dispose();
    this.bloom.dispose();
    this.finish.dispose();
    this.composer.dispose();
    this.bloom = null;
    this.finish = null;
    this.composer = null;
  }

  setSunSource(fn) {
    this.uniforms.uSun.value.fromArray(fn());
    setInterval(() => this.uniforms.uSun.value.fromArray(fn()), 30000);
  }

  alignPreview(longitude) {
    if (!Number.isFinite(longitude)) return;
    this.rot = NEEDLE_ANGLE - longitude * Math.PI / 180;
    this.spin = 0;
    this.previewAligned = true;
  }

  idleSpin() {
    if (this.previewAligned) return 0;
    if (this.still) return 0;
    return this.reducedMotion ? IDLE_SPIN * 0.3 : IDLE_SPIN;
  }

  // Hold still: no idle spin, no twinkle, short transitions.
  setStill(on) {
    this.still = on;
    if (on) this.ignite = 0;
    this.uniforms.uTwinkle.value = on ? 0 : 1;
    if (this.mode === 'idle') this.spin = this.idleSpin();
  }

  // The needle is a single thread of light reaching in from beyond the rim.
  buildNeedle() {
    this.needle = new THREE.Group();
    this.needle.rotation.z = NEEDLE_ANGLE;
    this.platform.add(this.needle);
    this.needleLine = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uA: { value: 0.5 }, uLen: { value: 1 } },
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        // Brightest at the tip, fading out over about one record radius.
        fragmentShader: /* glsl */ `uniform float uA, uLen; varying vec2 vUv; void main(){ float x = vUv.x * uLen; float a = exp(-x * 2.2) * uA; gl_FragColor = vec4(vec3(1.0, 0.74, 0.48), a); }`,
      }),
    );
    this.needle.add(this.needleLine);
    this.needleTip = new THREE.Mesh(
      new THREE.CircleGeometry(1, 32),
      shaderMat(
        /* glsl */ `uniform float uA, uHot; varying vec2 vP; void main(){ float d = length(vP); float a = (exp(-d*d*40.0) * (1.0 + uHot) + exp(-d*d*4.0)*0.25) * uA; gl_FragColor = vec4(vec3(1.0, 0.76, 0.5) * a, 1.0); }`,
        { uA: { value: 0 }, uHot: { value: 0 } },
        { blending: THREE.AdditiveBlending },
      ),
    );
    this.needle.add(this.needleTip);
    // A small index mark on the rim, where the needle meets the record.
    this.index = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      shaderMat(`uniform float uA; void main(){ gl_FragColor = vec4(vec3(0.85, 0.83, 0.78), uA); }`, { uA: { value: 0 } }),
    );
    this.needle.add(this.index);
  }

  // The lights' buffers are worked out off the main thread. Until they come
  // back the record keeps showing, and numbering, the stations it showed
  // before. Resolves true once these stations are on the record, false if
  // newer ones were asked for first.
  setStations(stations) {
    this.pendingLights?.resolve(false);
    return new Promise((resolve) => {
      this.pendingLights = { build: ++this.lightBuild, stations, cell: this.densityCell(), resolve };
      this.workOutLights(this.pendingLights);
    });
  }

  workOutLights({ build, stations, cell }) {
    const lat = Float64Array.from(stations, (s) => s.lat);
    const lon = Float64Array.from(stations, (s) => s.lon);
    if (this.lightWorker) this.lightWorker.postMessage({ build, lat, lon, cell }, [lat.buffer, lon.buffer]);
    else queueMicrotask(() => this.showLights(build, lightBuffers(lat, lon, cell)));
  }

  // A browser that cannot run the worker works the lights out here instead.
  startLightWorker() {
    this.lightBuild = 0;
    try {
      this.lightWorker = new LightWorker();
    } catch {
      return;
    }
    this.lightWorker.onmessage = ({ data }) => this.showLights(data.build, data.buffers);
    this.lightWorker.onerror = (event) => {
      event.preventDefault();
      this.lightWorker.terminate();
      this.lightWorker = null;
      if (this.pendingLights) this.workOutLights(this.pendingLights);
    };
  }

  showLights(build, { points, trails }) {
    const pending = this.pendingLights;
    if (pending?.build !== build) return;
    this.pendingLights = null;
    const { stations } = pending;
    for (const s of stations) placeOnDisc(s);
    this.stations = stations;
    this.listenSeconds = new Float64Array(stations.length);
    this.listeningIndex = -1;
    this.weightCell = pending.cell;

    const u = this.lightUniforms;
    u.uSize.value = this.pointSize();
    u.uHover.value = -1;
    // A turn begun before the directory arrived keeps its light.
    u.uPlaying.value = this.playing ? stations.findIndex((s) => s.id === this.playing.id) : -1;
    u.uListenProgress.value = 0;
    // Lights drawn earlier from other places (the directory did not match them) give way.
    for (const old of [this.trails, this.points]) {
      if (!old) continue;
      this.disc.remove(old);
      old.geometry.dispose();
    }

    const geometry = (arrays) => {
      const g = new THREE.BufferGeometry();
      for (const [name, array] of Object.entries(arrays)) g.setAttribute(name, new THREE.BufferAttribute(array, ITEM_SIZE[name] ?? 1));
      return g;
    };
    const tg = geometry(trails);
    tg.getAttribute('aEmber').setUsage(THREE.DynamicDrawUsage);
    this.trails = new THREE.LineSegments(tg, this.trailMaterial);
    this.disc.add(this.trails);
    this.points = new THREE.Points(geometry(points), this.pointMaterial);
    this.disc.add(this.points);
    // The window may have changed size while the lights were worked out.
    this.reweigh();
    pending.resolve(true);
  }

  // The directory takes over lights already drawn from the same places, one
  // for one: nothing is rebuilt, so nothing on the record changes.
  adoptStations(stations) {
    const playing = this.playing ? this.stations.indexOf(this.playing) : -1;
    if (playing >= 0) this.playing = stations[playing];
    for (const s of stations) placeOnDisc(s);
    this.stations = stations;
    if (this.lightUniforms) {
      this.lightUniforms.uPlaying.value = this.playing ? stations.findIndex((s) => s.id === this.playing.id) : -1;
    }
  }

  setMask(fn) {
    if (!this.points) return;
    this.shown = Uint8Array.from(this.stations, (s) => (fn(s) ? 1 : 0));
    const pm = this.points.geometry.getAttribute('aMask');
    const tm = this.trails.geometry.getAttribute('aMask');
    const per = TRAIL_SEGMENTS * 2;
    this.stations.forEach((s, i) => {
      const v = fn(s) ? 1 : 0;
      pm.array[i] = v;
      tm.array.fill(v, i * per, (i + 1) * per);
    });
    pm.needsUpdate = true;
    tm.needsUpdate = true;
  }

  // Only a station entering or leaving the needle needs a buffer upload.
  writeEmber(i, progress, leftAt) {
    const attr = this.trails.geometry.getAttribute('aEmber');
    const count = TRAIL_SEGMENTS * 2;
    const first = i * count;
    for (let v = first; v < first + count; v++) attr.setXY(v, progress, leftAt);
    attr.addUpdateRange(first * 2, count * 2);
    attr.needsUpdate = true;
  }

  restoreEmbers(entries, byId) {
    for (const { id, seconds, at } of entries) {
      const i = byId.get(id);
      if (i === undefined || !this.trails) continue;
      this.listenSeconds[i] = seconds;
      this.writeEmber(i, emberProgress(seconds), Math.max(0, (at - this.emberOrigin) / 1000));
    }
  }

  addListening(i, seconds) {
    if (!this.points || i == null || i < 0 || i >= this.listenSeconds.length) return;
    if (i !== this.listeningIndex) {
      if (this.listeningIndex >= 0) this.endListening(this.listeningIndex);
      this.listeningIndex = i;
      const visited = this.points.geometry.getAttribute('aVisited');
      const departed = this.trails.geometry.getAttribute('aEmber').getY(i * TRAIL_SEGMENTS * 2);
      if ((Date.now() - this.emberOrigin) / 1000 - departed >= EMBER_LIFETIME) this.listenSeconds[i] = 0;
      if (!visited.getX(i)) {
        visited.setX(i, 1);
        visited.addUpdateRange(i, 1);
        visited.needsUpdate = true;
      }
      this.writeEmber(i, 0, -1);
    }
    this.listenSeconds[i] += seconds;
    this.lightUniforms.uListenProgress.value = emberProgress(this.listenSeconds[i]);
  }

  endListening(i) {
    if (i == null || i < 0 || i !== this.listeningIndex) return;
    this.writeEmber(i, this.lightUniforms.uListenProgress.value, (Date.now() - this.emberOrigin) / 1000);
    this.listeningIndex = -1;
    this.lightUniforms.uListenProgress.value = 0;
  }

  // Crowding is about pixels: on a small record the same stations overlap more.
  densityCell() {
    const px = Math.max(6, Math.min(9, (this.radiusPx || 380) / 44));
    return (0.6 * px) / (this.radiusPx || 380);
  }

  reweigh() {
    if (!this.points) return;
    const cell = this.densityCell();
    if (Math.abs(cell / this.weightCell - 1) < 0.15) return;
    this.weightCell = cell;
    const w = densityWeights(this.stations, cell);
    const pw = this.points.geometry.getAttribute('aWeight');
    pw.array.set(w);
    pw.needsUpdate = true;
    const tw = this.trails.geometry.getAttribute('aWeight');
    const per = TRAIL_SEGMENTS * 2;
    for (let i = 0; i < w.length; i++) tw.array.fill(w[i], i * per, (i + 1) * per);
    tw.needsUpdate = true;
  }

  pointSize() {
    return Math.max(6, Math.min(9, (this.radiusPx || 380) / 44)) * this.renderer.getPixelRatio();
  }

  // Turn the record until the station sits under the needle, then lower it.
  // The station may not be among the lights yet: the first drop can come
  // before the directory. The first drop of a visit is a full turn; later
  // ones go straight there.
  drop(s, { along = false } = {}) {
    this.ignite = 0;
    let delta = wrap(NEEDLE_ANGLE - s.a - this.rot);
    const travelling = along && this.mode === 'playing';
    const first = this.drops === 0 && !this.previewAligned;
    this.previewAligned = false;
    if (first && delta < 1.4) delta += TAU; // the first one is a real turn, never a snap
    // A station just past the needle (let go by hand, or carried there by the
    // Earth) is nudged back into place, not reached by going all the way round.
    let dir = 1;
    if (!first && delta > TAU - 0.25) {
      delta = TAU - delta;
      dir = -1;
    }
    const short = this.reducedMotion || this.still;
    const want = travelling ? Math.min(3.2, 1.2 + delta * 0.9) : first ? 3.4 : 1.4 + delta * 0.22;
    // Carry on from however fast the record is already turning.
    const now = this.anim?.motor ? this.anim.motor.v * (this.anim.dir || 1) : this.mode === 'idle' ? this.spin : 0;
    const v0 = Math.min(CRUISE_MAX, Math.max(0, now * dir));
    const settle = Math.min(1.4, Math.max(0.9, want * 0.5));
    const vc = planTurn(delta, v0, want, settle);
    const duration = motorTime(delta, v0, vc, settle) + settle;
    const motor = { x: 0, v: v0, vc, w: TAU / settle, brake: null, done: false };
    this.uniforms.uIntro.value = 0;
    this.drops++;
    this.mode = 'seeking';
    this.playing = s;
    if (this.lightUniforms) this.lightUniforms.uPlaying.value = this.stations.indexOf(s);
    const done = new Promise((resolve) => {
      this.anim = short
        ? // Reduced motion (or Hold still): nothing turns. The record dims, is
          // set to the station with the needle on it, and comes back.
          { cut: true, t: 0, duration: 0.55, rot1: this.rot + delta * dir, r1: s.r, resolve }
        : { t: 0, duration, rot0: this.rot, delta, dir, motor, r0: this.needleR, r1: s.r, travelling, resolve };
    });
    this.turn = done;
    // Playback can land even when the canvas cannot draw.
    if (document.hidden || this.contextLost) this.finishAnim();
    return done;
  }

  // Resolves once no turn is under way.
  settled() {
    return this.anim && !this.anim.parking ? this.turn : Promise.resolve();
  }

  // Lift the needle back to its rest beyond the rim.
  lift({ quick = false } = {}) {
    this.ignite = 0;
    if (this.anim) this.anim.resolve();
    this.canvas.style.opacity = '';
    this.mode = 'idle';
    this.playing = null;
    if (this.lightUniforms) this.lightUniforms.uPlaying.value = -1;
    const short = this.reducedMotion || this.still;
    this.anim = { t: 0, duration: short ? 0 : quick ? 0.6 : 1.4, rot0: this.rot, delta: 0, r0: this.needleR, r1: NEEDLE_OUT, parking: true, resolve: () => {} };
    if (document.hidden || this.contextLost) this.finishAnim();
  }

  finishAnim() {
    if (!this.anim) return;
    this.anim.t = 1;
    this.anim.skip = true;
    this.update(0);
  }

  igniteOnAir() {
    if (!this.reducedMotion && !this.still && !document.hidden && !this.contextLost) this.ignite = 1;
  }

  setLevel(v) {
    this.level = v;
  }

  resize(force = true) {
    if (this.contextLost) return;
    // A bare renderer has no page stylesheet sizing its canvas. Its intrinsic
    // size is the previous drawing buffer, not the available viewport.
    const w = this.poster ? this.canvas.clientWidth : window.innerWidth;
    const h = this.poster ? this.canvas.clientHeight : window.innerHeight;
    if (!w || !h) return;
    const bounds = this.poster?.getBoundingClientRect();
    const portrait = window.matchMedia('(max-aspect-ratio: 29/20)').matches;
    const radiusPx = bounds ? bounds.width / 2 : Math.min(w, h) / 2;
    const cx = w / 2;
    const cy = bounds ? bounds.top - this.canvas.getBoundingClientRect().top + radiusPx : h / 2;
    const previous = this.layout;
    if (!force && previous?.width === w && previous.height === h && previous.cy === cy &&
        previous.radiusPx === radiusPx && previous.portrait === portrait) return;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.dpr);
      this.composer.setSize(w, h);
    }
    const cam = this.camera;
    cam.left = -w / 2 / radiusPx;
    cam.right = w / 2 / radiusPx;
    cam.top = h / 2 / radiusPx;
    cam.bottom = -h / 2 / radiusPx;
    cam.updateProjectionMatrix();
    this.platform.position.set((cx - w / 2) / radiusPx, (h / 2 - cy) / radiusPx, 0);
    this.radiusPx = radiusPx;
    const dpr = this.dpr;
    const ru = this.room.material.uniforms;
    ru.uRes.value.set(w * dpr, h * dpr);
    ru.uGlow.value.set(cx * dpr, (h - cy) * dpr);
    ru.uGlowR.value = radiusPx * 2.1 * dpr;
    this.uniforms.uGrooves.value = Math.max(60, Math.min(220, (radiusPx * dpr) / 3.2));
    if (this.lightUniforms) this.lightUniforms.uSize.value = this.pointSize();
    this.reweigh();
    this.pxWorld = 1 / radiusPx;
    this.layout = { width: w, height: h, portrait, cx, cy, radiusPx, bottom: cy + radiusPx + Math.min(28, h * 0.03) };
    this.emit('layout', this.layout);
  }

  // How far the Earth has turned the record since the needle came down.
  turned() {
    return this.mode === 'playing' ? this.rot - this.rotAtPlay : 0;
  }

  // The station nearest the needle's tip.
  underNeedle() {
    const a = NEEDLE_ANGLE - this.rot;
    const tx = this.needleR * Math.cos(a);
    const ty = this.needleR * Math.sin(a);
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < this.stations.length; i++) {
      if (this.shown && !this.shown[i]) continue;
      const s = this.stations[i];
      const d = (s.x - tx) ** 2 + (s.y - ty) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  bindPointer() {
    const el = this.canvas;
    let drag = null;
    const local = (e) => {
      const rect = el.getBoundingClientRect();
      this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hit = this.raycaster.intersectObject(this.discMesh)[0];
      if (!hit) return null;
      const p = this.disc.worldToLocal(hit.point.clone());
      const q = this.platform.worldToLocal(hit.point.clone());
      return { x: p.x, y: p.y, px: q.x, py: q.y };
    };
    // The resting needle: a thread from beyond the rim. Touching it drops it.
    const onNeedle = (e) => {
      if (this.mode !== 'idle' || !this.layout) return false;
      const { cx, cy, radiusPx } = this.layout;
      const rect = el.getBoundingClientRect();
      const px = e.clientX - rect.left - cx;
      const py = cy - (e.clientY - rect.top);
      const along = px * Math.cos(NEEDLE_ANGLE) + py * Math.sin(NEEDLE_ANGLE);
      const off = Math.abs(py * Math.cos(NEEDLE_ANGLE) - px * Math.sin(NEEDLE_ANGLE));
      return along > this.needleR * radiusPx - 16 && off < 16;
    };
    el.addEventListener('pointermove', (e) => {
      const hit = local(e);
      const turnable = this.mode === 'idle' || this.mode === 'held' || (this.mode === 'playing' && !this.anim);
      if (drag && hit && turnable) {
        const a = Math.atan2(hit.py, hit.px);
        let d = a - drag.a;
        if (d > Math.PI) d -= TAU;
        if (d < -Math.PI) d += TAU;
        if (this.mode === 'playing') {
          // A hand on a playing record lifts the needle; small slips do not.
          drag.slip = Math.max(drag.slip, Math.abs(d)); // from where the finger landed
          if (drag.slip < 0.03) return;
          this.mode = 'held';
          this.playing = null;
          if (this.lightUniforms) this.lightUniforms.uPlaying.value = -1;
          this.emit('grab');
        }
        this.rot += d;
        drag.v = d / Math.max(1e-3, (e.timeStamp - drag.t) / 1000);
        drag.a = a;
        drag.t = e.timeStamp;
        drag.moved += Math.abs(d);
        return;
      }
      if (!drag) {
        const clickable = hit ? this.mode === 'idle' && !this.anim : onNeedle(e);
        this.setHover(hit ? this.nearest(hit.x, hit.y) : -1, e, clickable);
      }
    });
    el.addEventListener('pointerleave', () => this.setHover(-1));
    el.addEventListener('pointerdown', (e) => {
      const hit = local(e);
      if (!hit) {
        if (onNeedle(e)) this.emit('needle');
        return;
      }
      drag = { a: Math.atan2(hit.py, hit.px), t: e.timeStamp, v: 0, moved: 0, slip: 0, start: hit };
      el.setPointerCapture(e.pointerId);
    });
    // A touch taken over by the system ends like a release.
    el.addEventListener('pointercancel', () => {
      if (!drag) return;
      const held = this.mode === 'held';
      drag = null;
      if (held) {
        this.mode = 'idle';
        this.spin = 0;
        this.emit('release', this.underNeedle());
      }
    });
    el.addEventListener('pointerup', () => {
      if (!drag) return;
      if (this.mode === 'held') {
        // Let go: the needle comes down on whatever is under it.
        drag = null;
        this.mode = 'idle';
        this.spin = 0;
        this.emit('release', this.underNeedle());
        return;
      }
      if (drag.moved >= 0.02) this.previewAligned = false;
      const wasClick = drag.moved < 0.02 && drag.slip < 0.03;
      if (!wasClick && this.mode === 'idle') this.spin = Math.max(-1.5, Math.min(1.5, drag.v));
      const start = drag.start;
      drag = null;
      if (wasClick) {
        // Prefer the place whose name is on screen; touch has no hover.
        const i = this.hoverIndex >= 0 ? this.hoverIndex : this.nearest(start.x, start.y);
        // Before anything plays, a touch anywhere on the record drops the
        // needle on the nearest light.
        if (i >= 0) this.emit('pick', i);
        else if (this.mode === 'idle' && !this.anim) this.emit('surface', this.nearest(start.x, start.y, Infinity));
      }
    });
  }

  nearest(x, y, limit = 14 / this.radiusPx) {
    let best = -1;
    let bestD = limit * limit;
    for (let i = 0; i < this.stations.length; i++) {
      // A light dimmed by the Night only filter cannot be picked: what you see is what you get.
      if (this.shown && !this.shown[i]) continue;
      const s = this.stations[i];
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  // Screen position of a station, for captions.
  screenOf(index) {
    const s = this.stations[index];
    const v = new THREE.Vector3(s.x, s.y, 0);
    this.disc.localToWorld(v);
    v.project(this.camera);
    return { x: ((v.x + 1) / 2) * this.layout.width, y: ((1 - v.y) / 2) * this.layout.height };
  }

  setHover(i, e, clickable = false) {
    this.canvas.style.cursor = clickable || i >= 0 ? 'pointer' : 'default';
    if (i === this.hoverIndex && i < 0) return;
    this.hoverIndex = i;
    if (this.lightUniforms) this.lightUniforms.uHover.value = i;
    this.emit('hover', i, e ? { x: e.clientX, y: e.clientY } : null);
  }

  onVisibility() {
    if (document.hidden || this.contextLost) {
      // Nothing to see: stop drawing, and let any turn land at once.
      this.ignite = 0;
      this.renderer.setAnimationLoop(null);
      this.finishAnim();
    } else {
      this.timer.reset?.();
      this.renderer.setAnimationLoop((t) => this.frame(t));
    }
  }

  update(dt) {
    const u = this.uniforms;
    this.ignite = !this.reducedMotion && this.ignite > 0.005 ? this.ignite * Math.exp(-dt * 7.5) : 0;
    u.uIgnite.value = this.ignite;
    u.uTime.value += dt;
    if (u.uOpen.value < 1) u.uOpen.value = Math.min(1, u.uOpen.value + dt / 3.2);

    if (this.anim?.cut) {
      // Dim for 0.2 s, cut to the station while dim, come back over 0.35 s.
      const a = this.anim;
      a.t += dt / a.duration;
      const k = Math.min(1, a.t);
      if (k >= 0.36 && !a.turned) {
        a.turned = true;
        this.rot = a.rot1;
        this.needleR = a.r1;
        u.uPlayR.value = a.r1;
      }
      this.canvas.style.opacity = k >= 1 ? '' : String(k < 0.36 ? 1 - 0.85 * (k / 0.36) : 0.15 + 0.85 * ((k - 0.36) / 0.64));
      if (k >= 1) {
        this.anim = null;
        this.mode = 'playing';
        this.playStart = performance.now();
        this.rotAtPlay = this.rot;
        a.resolve();
      }
    } else if (this.anim) {
      const a = this.anim;
      a.t += a.duration > 0 ? dt / a.duration : 1;
      const t = Math.min(1, a.t);
      // Lift out, turn, lower in. Travelling along a groove keeps the needle down.
      if (a.parking || a.travelling) {
        this.needleR = a.r0 + (a.r1 - a.r0) * easeInOut(t);
        if (a.travelling) u.uPlayR.value = this.needleR;
      } else {
        const out = Math.min(1, t / 0.3);
        const back = Math.max(0, (t - 0.7) / 0.3);
        this.needleR = t < 0.7 ? a.r0 + (NEEDLE_OUT - a.r0) * easeInOut(out) : NEEDLE_OUT + (a.r1 - NEEDLE_OUT) * easeInOut(back);
        if (t >= 0.7) u.uPlayR.value = a.r1;
      }
      const m = a.motor;
      if (m && !m.done) {
        if (a.skip) {
          m.x = a.delta;
          m.v = 0;
          m.done = true;
        } else if (!m.brake) {
          m.v += (m.vc - m.v) * (1 - Math.exp(-dt / MOTOR_TAU));
          m.x = Math.min(a.delta, m.x + m.v * dt);
          const left = a.delta - m.x;
          // Brake once the rest can be covered in one smooth slowing.
          if (m.v > 0 && left <= m.v / m.w) m.brake = { from: left, k: m.v / Math.max(1e-6, left), t: 0 };
        } else {
          const b = m.brake;
          b.t += dt;
          const rest = b.from * Math.exp(-b.k * b.t);
          m.v = b.k * rest;
          m.x = a.delta - rest;
          if (b.k * b.t > 6.3) {
            m.x = a.delta;
            m.v = 0;
            m.done = true;
          }
        }
      }
      this.rot = a.rot0 + (m ? m.x * (a.dir || 1) : a.delta * easeInOut(t));
      if (t >= 1 && (!m || m.done)) {
        this.anim = null;
        if (a.parking) {
          this.spin = this.idleSpin();
        } else {
          this.mode = 'playing';
          this.playStart = performance.now();
          this.rotAtPlay = this.rot;
        }
        a.resolve();
      }
    } else if (this.mode === 'held') {
      // Turned by hand: nothing else moves it.
    } else if (this.mode === 'playing') {
      // Now in step with the planet: one turn per sidereal day.
      this.rot = this.rotAtPlay + ((performance.now() - this.playStart) / 1000) * EARTH_RATE;
    } else {
      const target = this.hoverIndex >= 0 ? 0 : this.idleSpin();
      this.spin += (target - this.spin) * Math.min(1, dt * (this.hoverIndex >= 0 ? 4 : 0.7));
      this.rot += this.spin * dt;
    }

    this.disc.rotation.z = this.rot;
    u.uRot.value = this.rot;

    const lit = this.mode === 'playing' || (this.anim && !this.anim.parking && this.needleR < 1);
    u.uPlayOn.value += ((lit ? 1 : 0) - u.uPlayOn.value) * Math.min(1, dt * 1.6);
    u.uLevel.value += (this.level - u.uLevel.value) * Math.min(1, dt * 8);

    // Needle: a fine thread from beyond the screen to its tip. At rest it waits
    // just outside the rim, faint; on the record its tip burns.
    const px = this.pxWorld;
    const len = Math.max(0.0001, NEEDLE_FAR - this.needleR);
    this.needleLine.scale.set(len, 1.1 * px, 1);
    this.needleLine.position.set(this.needleR + len / 2, 0, 0.02);
    const onRecord = THREE.MathUtils.smoothstep(NEEDLE_OUT - this.needleR, 0.0, 0.06);
    const nl = this.needleLine.material.uniforms;
    nl.uLen.value = len;
    nl.uA.value = (0.32 + 0.43 * onRecord + 0.12 * u.uIntro.value) * u.uOpen.value;
    const tipScale = 26 * px * (1 + u.uLevel.value * 0.5) * (1 + this.ignite * 0.28);
    this.needleTip.scale.set(tipScale, tipScale, 1);
    this.needleTip.position.set(this.needleR, 0, 0.03);
    const tu = this.needleTip.material.uniforms;
    // At rest the tip is a small clear amber point (the needle you are asked to drop); playing, as before.
    tu.uA.value = (0.36 + 0.16 * u.uIntro.value + 0.44 * u.uPlayOn.value + u.uLevel.value * 0.35 * u.uPlayOn.value) * u.uOpen.value;
    tu.uHot.value = (this.post ? 1.4 * u.uPlayOn.value : 0) + this.ignite * 0.9;
    this.index.scale.set(0.035, 1.2 * px, 1);
    this.index.position.set(1.04, 0, 0.02);
    this.index.material.uniforms.uA.value = 0.5 * u.uOpen.value;

    const hs = this.hoverIndex >= 0 ? this.stations[this.hoverIndex] : null;
    this.hoverA += ((hs ? 1 : 0) - this.hoverA) * Math.min(1, dt * 10);
    if (hs) this.hoverRing.position.set(hs.x, hs.y, 0.02);
    const ringPx = 11 + 4 * (1 - this.hoverA);
    this.hoverRing.scale.set(ringPx * px, ringPx * px, 1);
    this.hoverRing.material.uniforms.uA.value = this.hoverA;
  }

  // Keep frames cheap: when the record is just playing (turning at the speed
  // of the Earth), draw every other frame; when frames run slow, lower the
  // resolution, and finally drop the bloom.
  adapt(dt) {
    const p = this.perf;
    p.ema = p.ema * 0.95 + dt * 1000 * 0.05;
    if (p.ema > 26) p.slow++;
    else p.slow = Math.max(0, p.slow - 2);
    if (p.slow > 120) {
      p.slow = 0;
      p.ema = 16;
      if (this.dpr > 1) {
        this.dpr = Math.max(1, this.dpr - 0.25);
        this.resize();
      } else if (this.composer) {
        this.dropPost();
        this.post = false;
        this.syncLightGain();
      }
    }
  }

  frame(time) {
    this.timer.update(time);
    const dt = Math.min(0.05, this.timer.getDelta());
    const calm =
      this.mode === 'playing' && !this.anim && this.hoverA < 0.01 && this.uniforms.uOpen.value >= 1 && this.ignite === 0;
    this.perf.skip = calm && !this.perf.skip;
    this.update(dt);
    if (this.perf.skip) return;
    if (this.lightUniforms) this.lightUniforms.uEmberNow.value = (Date.now() - this.emberOrigin) / 1000;
    if (!calm && ADAPTIVE) this.adapt(dt);
    if (this.composer) {
      this.finish.uniforms.uTime.value = this.uniforms.uTime.value;
      this.composer.render(dt);
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}
