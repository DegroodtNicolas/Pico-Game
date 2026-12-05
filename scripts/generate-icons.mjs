// Generates PNG icons without dependencies: `npm run icons`.
// A white rounded "die" (five pips) on an indigo -> pink gradient.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

function render(size, dieRatio) {
  const buf = Buffer.alloc(size * size * 4);
  const half = (size * dieRatio) / 2;
  const radius = half * 0.28;
  const c = size / 2;
  const pip = half * 0.16;
  const off = half * 0.5;
  const pips = [[0, 0], [-off, -off], [off, -off], [-off, off], [off, off]];
  const SS = 3;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let acc = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS - c;
          const py = y + (sy + 0.5) / SS - c;
          const t = (x + y) / (2 * size);
          let col = mix([79, 70, 229], [219, 39, 119], t);
          const dx = Math.max(Math.abs(px) - (half - radius), 0);
          const dy = Math.max(Math.abs(py) - (half - radius), 0);
          if (Math.hypot(dx, dy) <= radius) {
            col = [255, 255, 255];
            if (pips.some(([ox, oy]) => Math.hypot(px - ox, py - oy) <= pip)) col = [79, 70, 229];
          }
          acc = acc.map((v, i) => v + col[i]);
        }
      }
      const o = (y * size + x) * 4;
      buf[o] = Math.round(acc[0] / (SS * SS));
      buf[o + 1] = Math.round(acc[1] / (SS * SS));
      buf[o + 2] = Math.round(acc[2] / (SS * SS));
      buf[o + 3] = 255;
    }
  }
  return png(size, buf);
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', render(192, 0.62));
writeFileSync('public/icons/icon-512.png', render(512, 0.62));
writeFileSync('public/icons/icon-maskable-512.png', render(512, 0.46)); // content inside the 80% safe zone
writeFileSync('public/icons/apple-touch-icon.png', render(180, 0.62));
console.log('Icons written to public/icons');
