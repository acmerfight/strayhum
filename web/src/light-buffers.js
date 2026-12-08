import { toDisc, placeOnDisc } from './geo.js';

// What the record's lights are made of, worked out from places alone: a pure
// function, so it can run in a worker (light-worker.js) and hand its arrays
// back without a copy.

export const TRAIL_SEGMENTS = 14;
export const NATIVE_SEGMENTS = 7;

// Each light's share of brightness: 1 when alone, falling a little faster
// than the square root of how many others sit within a few pixels, so a city
// of stations reads as brighter than a town without burning into one blob.
export function densityWeights(stations, cell = 0.012) {
  const grid = new Map();
  const key = (gx, gy) => gx * 100003 + gy;
  const pos = stations.map((s) => {
    const [x, y] = toDisc(s.lat, s.lon);
    const gx = Math.floor(x / cell);
    const gy = Math.floor(y / cell);
    grid.set(key(gx, gy), (grid.get(key(gx, gy)) || 0) + 1);
    return [gx, gy];
  });
  return Float32Array.from(pos, ([gx, gy]) => {
    let n = 0;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) n += grid.get(key(gx + dx, gy + dy)) || 0;
    // Slightly steeper than a square root, so the densest cores (Central
    // Europe) stay amber grains instead of a cream-white knot, while still
    // reading brighter than a town.
    return Math.pow(1 + (n - 1) / 4, -0.6);
  });
}

// One point and one trail per place, in the given order. `lat` and `lon` are
// arrays of degrees; `cell` is the density grid for the current size.
export function lightBuffers(lat, lon, cell, random = Math.random) {
  const n = lat.length;
  const places = Array.from({ length: n }, (_, i) => placeOnDisc({ lat: lat[i], lon: lon[i] }));
  const pos = new Float32Array(n * 3);
  const latlon = new Float32Array(n * 2);
  const seed = new Float32Array(n);
  const index = new Float32Array(n);
  const mask = new Float32Array(n).fill(1);
  const visited = new Float32Array(n);

  const weight = densityWeights(places, cell);
  const tWeight = new Float32Array(n * TRAIL_SEGMENTS * 2);
  const tPos = new Float32Array(n * TRAIL_SEGMENTS * 2 * 3);
  const tLatLon = new Float32Array(n * TRAIL_SEGMENTS * 2 * 2);
  const tSeed = new Float32Array(n * TRAIL_SEGMENTS * 2);
  const tFade = new Float32Array(n * TRAIL_SEGMENTS * 2 * 2);
  const tMask = new Float32Array(n * TRAIL_SEGMENTS * 2).fill(1);
  const tEmber = new Float32Array(n * TRAIL_SEGMENTS * 2 * 2);

  // One pass of direct writes. Neighbouring segments share their end points,
  // so each point along a trail is worked out once and written to both.
  const trailX = new Float64Array(TRAIL_SEGMENTS + 1);
  const trailY = new Float64Array(TRAIL_SEGMENTS + 1);
  const trailF = new Float64Array(TRAIL_SEGMENTS + 1);
  const perStation = TRAIL_SEGMENTS * 2;
  for (let i = 0; i < n; i++) {
    const s = places[i];
    const sd = random();
    const la = (s.lat * Math.PI) / 180;
    const lo = (s.lon * Math.PI) / 180;
    pos[i * 3] = s.x;
    pos[i * 3 + 1] = s.y;
    pos[i * 3 + 2] = 0.01;
    latlon[i * 2] = la;
    latlon[i * 2 + 1] = lo;
    seed[i] = sd;
    index[i] = i;
    // Trail behind the light, along its own groove (the record turns counter-clockwise).
    // Give the native star its own fixed endpoint. The ember continues
    // along the same geometry, so landing never moves or stretches the star.
    const nativeRatio = (0.05 + 0.2 * Math.pow(random(), 2)) / 0.5;
    const len = 0.5 / Math.max(0.35, s.r);
    for (let p = 0; p <= TRAIL_SEGMENTS; p++) {
      const f = p < NATIVE_SEGMENTS ? nativeRatio * (p / NATIVE_SEGMENTS)
        : nativeRatio + (1 - nativeRatio) * (p - NATIVE_SEGMENTS) / (TRAIL_SEGMENTS - NATIVE_SEGMENTS);
      const ang = s.a - len * f;
      trailF[p] = f;
      trailX[p] = s.r * Math.cos(ang);
      trailY[p] = s.r * Math.sin(ang);
    }
    const first = i * perStation;
    tSeed.fill(sd, first, first + perStation);
    tWeight.fill(weight[i], first, first + perStation);
    for (let k = 0; k < TRAIL_SEGMENTS; k++) {
      for (let e = 0; e < 2; e++) {
        const p = k + e;
        const v = first + k * 2 + e;
        tPos[v * 3] = trailX[p];
        tPos[v * 3 + 1] = trailY[p];
        tPos[v * 3 + 2] = 0.005;
        tLatLon[v * 2] = la;
        tLatLon[v * 2 + 1] = lo;
        tFade[v * 2] = trailF[p];
        tFade[v * 2 + 1] = k < NATIVE_SEGMENTS ? p / NATIVE_SEGMENTS : -1;
      }
    }
  }
  return {
    points: { position: pos, aLatLon: latlon, aSeed: seed, aIndex: index, aMask: mask, aVisited: visited, aWeight: weight },
    trails: { position: tPos, aLatLon: tLatLon, aSeed: tSeed, aFade: tFade, aMask: tMask, aWeight: tWeight, aEmber: tEmber },
  };
}

// Every array a lightBuffers() result owns, for a transfer list.
export function transferables({ points, trails }) {
  return [...Object.values(points), ...Object.values(trails)].map((a) => a.buffer);
}
