import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import landUrl from 'world-atlas/land-50m.json?url';

// Equirectangular land mask: x = (lon + 180) / 360, y = (90 - lat) / 180.
export async function landCanvas(width = 2048) {
  const landTopo = await (await fetch(landUrl)).json();
  const height = width / 2;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const projection = geoEquirectangular()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, height / 2]);
  const path = geoPath(projection, ctx);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  ctx.filter = 'blur(1.2px)';
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  path(feature(landTopo, landTopo.objects.land));
  ctx.fill();
  return canvas;
}
