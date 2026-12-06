// The record is the Earth seen from above the North Pole, in a Lambert
// azimuthal equal-area projection. Radius 1 is latitude -60°.
const DEG = Math.PI / 180;
const OUTER_COLAT = 150 * DEG;
export const RADIUS_SCALE = 1 / Math.sin(OUTER_COLAT / 2);
export const LABEL_RADIUS = 0.12;
export const EARTH_RATE = (2 * Math.PI) / 86164; // radians per second, sidereal day

export function toDisc(lat, lon) {
  const r = Math.sin(((90 - lat) * DEG) / 2) * RADIUS_SCALE;
  return [r * Math.cos(lon * DEG), r * Math.sin(lon * DEG)];
}

// Where a station sits on the record: x, y, ring radius r and angle a (0..2π).
export function placeOnDisc(s) {
  const [x, y] = toDisc(s.lat, s.lon);
  const a = Math.atan2(y, x);
  return Object.assign(s, { x, y, r: Math.hypot(x, y), a: a < 0 ? a + 2 * Math.PI : a });
}

export function radiusOf(lat) {
  return Math.sin(((90 - lat) * DEG) / 2) * RADIUS_SCALE;
}

// Unit vector pointing at the sun in Earth-fixed coordinates (x: lon 0, z: north).
export function sunVector(date = new Date()) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const g = (357.529 + 0.98560028 * d) * DEG;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG;
  const e = (23.439 - 0.00000036 * d) * DEG;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = ((18.697374558 + 24.06570982441908 * d) % 24) * 15 * DEG;
  const lon = ra - gmst; // subsolar longitude
  return [Math.cos(dec) * Math.cos(lon), Math.cos(dec) * Math.sin(lon), Math.sin(dec)];
}

export function isNight(lat, lon, sun) {
  const cl = Math.cos(lat * DEG);
  const v = [cl * Math.cos(lon * DEG), cl * Math.sin(lon * DEG), Math.sin(lat * DEG)];
  return v[0] * sun[0] + v[1] * sun[1] + v[2] * sun[2] < -0.1; // sun below about -6°
}

export function formatCoord(lat, lon) {
  const a = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const b = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
  return `${a} ${b}`;
}
