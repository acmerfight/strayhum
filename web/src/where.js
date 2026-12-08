import { formatCoord } from './geo.js';
import { regionName } from './find.js';
export function whereOf(s) {
  const country = regionName(s.cc);
  if (s.prec === 'r') return `${country} · across the region`;
  if (s.prec === 'c') return country;
  return `${s.city ? country + ' · ' : ''}${formatCoord(s.lat, s.lon)}`;
}

