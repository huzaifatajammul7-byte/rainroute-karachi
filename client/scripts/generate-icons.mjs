// Generates PWA icons (PNG) at build time — no binary assets in the repo,
// no image dependencies. Draws the RainRoute droplet on a navy->cyan
// gradient per-pixel and encodes PNG with Node's built-in zlib.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
mkdirSync(outDir, { recursive: true });

const crcTable = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const lerp = (a, b, t) => a + (b - a) * t;
function gradient(t) {
  const top = [5, 11, 24], mid = [37, 99, 235], bot = [34, 211, 238];
  if (t < 0.55) { const k = t / 0.55; return top.map((v, i) => lerp(v, mid[i], k)); }
  const k = (t - 0.55) / 0.45; return mid.map((v, i) => lerp(v, bot[i], k));
}
// Teardrop implicit test: point in droplet centered (0,0), height 2, via
// parametric boundary distance approximation using superformula-ish curve.
function inDroplet(x, y) {
  // y: -1 top tip .. 1 bottom. Width profile of a droplet.
  if (y < -1 || y > 1) return false;
  const t = (y + 1) / 2; // 0 tip -> 1 bottom
  const w = Math.sin(Math.PI * Math.pow(t, 0.72)) * 0.78 * (1 - 0.18 * t);
  return Math.abs(x) < w;
}

function render(size, maskable = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const pad = maskable ? 0.20 : 0.14;
  const radius = 0.22;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const u = px / size, v = py / size;
      let [r, g, b] = gradient(v);
      let a = 255;
      if (!maskable) {
        // rounded corners
        const cx = Math.max(radius - u, u - (1 - radius), 0);
        const cy = Math.max(radius - v, v - (1 - radius), 0);
        if (Math.hypot(cx, cy) > radius) a = 0;
      }
      // droplet (white outer, cyan inner)
      const dx = (u - 0.5) / (0.5 - pad);
      const dy = (v - 0.52) / (0.5 - pad * 0.9);
      if (inDroplet(dx * 1.15, -dy)) { r = 255; g = 255; b = 255; }
      if (inDroplet(dx * 2.1, -(dy - 0.16) * 1.55)) { r = 34; g = 211; b = 238; }
      // route dots
      for (let i = 0; i < 5; i++) {
        const dotX = 0.30 + i * 0.10;
        const dotY = 0.84 - Math.sin((i / 4) * Math.PI) * 0.035;
        if (Math.hypot(u - dotX, v - dotY) < 0.016) { r = 255; g = 255; b = 255; }
      }
      const o = (py * size + px) * 4;
      rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = a;
    }
  }
  return encodePng(size, rgba);
}

writeFileSync(join(outDir, 'icon-192.png'), render(192));
writeFileSync(join(outDir, 'icon-512.png'), render(512));
writeFileSync(join(outDir, 'maskable-512.png'), render(512, true));
writeFileSync(join(outDir, 'apple-touch-icon.png'), render(180));
writeFileSync(join(outDir, 'favicon-32.png'), render(32));
console.log('[RainRoute] PWA icons generated');
