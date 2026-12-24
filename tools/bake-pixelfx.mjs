// Bakes PixelFX effects into one atlas:  npm run bake:fx
// Channels: R = brightness (upper half: made of the effect's colour, lower half: smoke, which has none), G = coverage,
// B = light. The same as tools/bake-art.mjs; the game tints them, so one bake serves every colour.
import { lookDown } from './look-down.mjs';
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { createFx, createFrame, clearFrame } = await import('pixelfx');
const { stockActor } = await import('pixelfx/core/actor');
// heal wants a body to glow around; ours is the 3D hero, so give it a one-pixel stand-in
const A = stockActor(2);
const body = new Uint8Array(A.mask.data.length);
body[(A.mask.h - 1) * A.mask.w + (A.mask.w >> 1)] = 1;
const GHOST = { ...A, mask: { ...A.mask, data: body }, pixels: new Uint32Array(A.pixels.length) };

// name: [module, seconds to keep, frames, { skip: wind-up to drop, hard: opaque pixels only,
// side: drawn from the side as it is, for what bursts in the air, ...effect options }]
const LIST = {
  hit: ['impacts/hit-spark', 0.36, 8, { side: true }],
  crit: ['impacts/crit-hit', 0.62, 12, { side: true }],
  block: ['impacts/parry', 0.6, 10, { side: true }],
  boom: ['explosions/small-explosion', 0.8, 15],
  plasma: ['explosions/plasma-explosion', 0.9, 15],
  dark: ['shadow/dark-explosion', 0.75, 14, { skip: 0.5 }],
  shatter: ['ice/ice-shatter', 1.1, 14, { skip: 0.64 }],
  snow: ['ice/snowflake-burst', 1.3, 15, { skip: 0.14 }],
  zap: ['lightning/zap-hit', 0.7, 12, { side: true }],
  strike: ['lightning/lightning-strike', 0.6, 12, { skip: 0.62, hard: true }],
  poof: ['spawn/poof', 0.8, 12, { skip: 0.17 }],
  heal: ['holy/heal', 1.6, 18, { actor: GHOST }],
  smite: ['holy/smite', 1.4, 18, { skip: 0.46 }],
  spark: ['pickups/collect-burst', 0.9, 14, { side: true }],
  splash: ['water/splash', 1, 14, { skip: 0.16 }],
};

const KNEE = 9;
const SIZE = 2048;
const PAD = 1;
const img = new Uint8Array(SIZE * SIZE * 3);
const out = {};
const all = [];

const val = (c) => {
  const r = c & 255;
  const g = (c >>> 8) & 255;
  const b = (c >>> 16) & 255;
  return 0.5 * Math.max(r, g, b) + 0.5 * (0.3 * r + 0.59 * g + 0.11 * b);
};

/** smoke and dust: no colour of its own, and not a white core */
const grey = (c) => {
  const l = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  return Math.max(...l) - Math.min(...l) < 46 && val(c) < 175 && c >>> 24 < 252;
};

for (const [name, [mod, secs, n, { skip = 0, hard, side, ...opt } = {}]] of Object.entries(LIST)) {
  const m = await import(`pixelfx/fx/${mod}`);
  const M = m.meta;
  const [ox, oy] = M.origin;
  const w = M.size[0];
  const h = side ? M.size[1] : Math.max(M.size[1], oy + 100); // seen from above the floor needs room below
  lookDown(!side);
  const x = createFx(m, { x: ox, y: oy, ...opt });
  out[name] = { d: secs, f: [] };
  x.update(1 / 60 + skip);
  for (let i = 0; i < n; i++) {
    // each frame is trimmed to its own box
    const f = createFrame(w, h);
    clearFrame(f);
    x.draw(f);
    if (hard) for (let k = 0; k < w * h; k++) if (f.color[k] >>> 24 < 250) f.color[k] = 0;
    // glow fades to nothing before the frame edge
    for (let k = 0; k < w * h; k++) f.light[k] = (Math.max(0, val(f.light[k]) - KNEE) * 255) / (255 - KNEE);
    let b = [w, h, -1, -1];
    for (let k = 0; k < w * h; k++) {
      if (f.color[k] || f.light[k] > 5) {
        const X = k % w;
        const Y = (k / w) | 0;
        b = [Math.min(b[0], X), Math.min(b[1], Y), Math.max(b[2], X), Math.max(b[3], Y)];
      }
    }
    const r = { name, i, f, b, fw: w, w: b[2] - b[0] + 1, h: b[3] - b[1] + 1, ox: ox - b[0], oy: oy - b[1] };
    if (r.w > 0) {
      all.push(r);
    } else {
      out[name].f[i] = [0, 0, 0, 0, 0, 0];
    }
    x.update(secs / n);
  }
}

// shelf packing, tallest first
all.sort((a, b) => b.h - a.h);
let X = 0;
let Y = 0;
let H = 0;

for (const s of all) {
  if (X + s.w + PAD > SIZE) {
    X = 0;
    Y += H + PAD;
    H = 0;
  }
  H = Math.max(H, s.h);
  if (Y + s.h > SIZE) throw new Error('atlas full at ' + s.name);
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      const k = (y + s.b[1]) * s.fw + x + s.b[0];
      const o = ((Y + y) * SIZE + X + x) * 3;
      const c = s.f.color[k];
      const v = val(c) / 255;
      img[o] = !(c >>> 24) ? 0 : grey(c) ? 6 + Math.round(v * 13) * 8.7 : 132 + Math.round(v * 20) * 6.15;
      img[o + 1] = Math.round((c >>> 24) / 21.25) * 21.25;
      img[o + 2] = Math.min(255, Math.round(s.f.light[k] / 12) * 12);
    }
  }
  out[s.name].f[s.i] = [X, Y, s.w, s.h, s.ox, s.oy];
  X += s.w + PAD;
}

const HT = Math.ceil((Y + H) / 4) * 4; // trim the unused rows

const crcT = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

const crc = (b) => {
  let c = ~0;
  for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8);
  return ~c >>> 0;
};

const chunk = (t, d) => {
  const o = Buffer.alloc(12 + d.length);
  o.writeUInt32BE(d.length);
  o.write(t, 4, 'latin1');
  Buffer.from(d).copy(o, 8);
  o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length);
  return o;
};

const raw = Buffer.alloc((SIZE * 3 + 1) * HT);

for (let y = 0; y < HT; y++) {
  Buffer.from(img.buffer, y * SIZE * 3, SIZE * 3).copy(raw, y * (SIZE * 3 + 1) + 1);
}

const hd = Buffer.alloc(13);
hd.writeUInt32BE(SIZE);
hd.writeUInt32BE(HT, 4);
hd[8] = 8;
hd[9] = 2;

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', hd),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const at = (p) => fileURLToPath(new URL('../src/' + p, import.meta.url));
const sheets = fileURLToPath(new URL('../node_modules/.cache/sheets/', import.meta.url));
mkdirSync(sheets, { recursive: true });
writeFileSync(sheets + 'pixelfx.png', png); // squeeze.py makes src/assets/pixelfx.webp of it
writeFileSync(
  at('render/pixelfx-data.js'),
  `
    // generated by tools/bake-pixelfx.mjs from PixelFX (MIT); do not edit. d: seconds, f: [x, y, w, h, originX, originY] per frame\nexport const W = ${SIZE}, H = ${HT};\nexport const FX = ${JSON.stringify(out)};\n
  `,
);
console.log(
  `${Object.keys(out).length} effects, ${all.length} frames, ${SIZE}x${HT} (used ${Y + H}), ${(png.length / 1024) | 0} kB`,
);
