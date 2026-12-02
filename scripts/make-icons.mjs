// Generates the extension icons (icons/icon-16|32|48|128.png) and the SVG master (icons/icon.svg).
// No dependencies: a tiny supersampling rasterizer plus Node's built-in zlib for the PNG encoding.
//
// Usage:  node scripts/make-icons.mjs
//
// Design: a red rounded square, a white funnel (the "filter"), and a red play triangle cut out of the funnel's bowl.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');
const SIZES = [16, 32, 48, 128];
const RED = [255, 0, 0];
const WHITE = [255, 255, 255];

// Geometry in unit coordinates (0..1). The funnel and the play triangle are drawn centred vertically.
const RADIUS = 0.22;
const FUNNEL = [[0.2, 0.245], [0.8, 0.245], [0.575, 0.525], [0.575, 0.76], [0.425, 0.68], [0.425, 0.525]];
const PLAY = [[0.435, 0.295], [0.435, 0.435], [0.575, 0.365]];

function inRoundedSquare(x, y) {
  const dx = Math.max(Math.abs(x - 0.5) - (0.5 - RADIUS), 0);
  const dy = Math.max(Math.abs(y - 0.5) - (0.5 - RADIUS), 0);
  return dx * dx + dy * dy <= RADIUS * RADIUS;
}

function inPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Colour at a point: null (transparent), red, or white.
function sample(x, y) {
  if (!inRoundedSquare(x, y)) return null;
  return inPolygon(x, y, FUNNEL) && !inPolygon(x, y, PLAY) ? WHITE : RED;
}

function render(size) {
  const SS = 8; // samples per pixel side
  const raw = Buffer.alloc(size * (size * 4 + 1)); // each scanline starts with filter byte 0
  for (let py = 0; py < size; py++) {
    const row = py * (size * 4 + 1);
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = sample((px + (sx + 0.5) / SS) / size, (py + (sy + 0.5) / SS) / size);
          if (!c) continue;
          r += c[0]; g += c[1]; b += c[2]; a++;
        }
      }
      const o = row + 1 + px * 4;
      if (a) {
        raw[o] = Math.round(r / a);
        raw[o + 1] = Math.round(g / a);
        raw[o + 2] = Math.round(b / a);
        raw[o + 3] = Math.round((a / (SS * SS)) * 255);
      }
    }
  }
  return raw;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

function png(size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(render(size), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function svg() {
  const pts = (poly) => poly.map(([x, y]) => `${+(x * 128).toFixed(2)},${+(y * 128).toFixed(2)}`).join(' ');
  const path = (poly) => `M${pts(poly).replace(/ /g, ' L')} Z`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">\n` +
    `  <rect width="128" height="128" rx="${RADIUS * 128}" fill="#ff0000"/>\n` +
    `  <path fill="#ffffff" fill-rule="evenodd" d="${path(FUNNEL)} ${path(PLAY)}"/>\n` +
    `</svg>\n`
  );
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'icon.svg'), svg());
for (const size of SIZES) writeFileSync(join(OUT, `icon-${size}.png`), png(size));
console.log(`Wrote icon.svg and ${SIZES.map((s) => `icon-${s}.png`).join(', ')} to ${OUT}`);
