// Bakes the effects of the weapon Aspects and the bosses (tools/art) into one atlas of three layers, brightness,
// coverage and light:  npm run bake:art
// SHEET=out.png [ONLY=reap,cut] draws a coloured contact sheet instead.
import { createFx, createFrame, clearFrame, painterFor } from 'pixelfx/core/index';
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FLAT } from './art/flat.mjs';
import { SIDE } from './art/side.mjs';
import { GIANT } from './art/giant.mjs';
import { MATTER } from './art/matter.mjs';
import { LIGHT } from './art/light.mjs';
import { STOCK } from './art/stock.mjs';
import { DEAD } from './art/dead.mjs';
import { EMBERS } from './art/embers.mjs';
import { SONG } from './art/song.mjs';

const ART = { ...FLAT, ...SIDE, ...GIANT, ...STOCK };
for (const [n, a] of Object.entries({ ...MATTER, ...LIGHT })) ART[n] = { ...ART[n], ...a };
// new ones at the end: co-op sends some by their number
Object.assign(ART, DEAD, EMBERS, SONG);
const PLACE = ['lay', 'along', 'stand', 'wall'];
const W = 2048;

const png = (w, h, px, ch) => {
  const raw = Buffer.alloc((w * ch + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(px.buffer, y * w * ch, w * ch).copy(raw, y * (w * ch + 1) + 1);
  const chunk = (t, d) => {
    const o = Buffer.alloc(12 + d.length);
    o.writeUInt32BE(d.length);
    o.write(t, 4, 'latin1');
    d.copy(o, 8);
    o.writeUInt32BE(crc32(o.subarray(4, 8 + d.length)) >>> 0, 8 + d.length);
    return o;
  };
  const hd = Buffer.alloc(13);
  hd.writeUInt32BE(w);
  hd.writeUInt32BE(h, 4);
  hd[8] = 8;
  hd[9] = ch === 1 ? 0 : 2;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', hd),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

const val = (c) => {
  const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
  return 0.5 * Math.max(r, g, b) + 0.5 * (0.3 * r + 0.59 * g + 0.11 * b);
};
// how much each of the eight greys shines by itself
const SHINE = [0, 0, 0.03, 0.08, 0.2, 0.42, 0.75, 1];
const EDGE = 22; // room for the light round a shape

const blur = (src, w, h, r) => {
  const k = Array.from({ length: r * 2 + 1 }, (_, i) => Math.exp((-3.2 * (i - r) ** 2) / (r * r)));
  const sum = k.reduce((a, b) => a + b);
  const run = (a, dx, dy) => {
    const o = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let v = 0;
        for (let i = -r; i <= r; i++) {
          const X = x + dx * i;
          const Y = y + dy * i;
          if (X >= 0 && Y >= 0 && X < w && Y < h) v += a[Y * w + X] * k[i + r];
        }
        o[y * w + x] = v / sum;
      }
    return o;
  };
  return run(run(src, 1, 0), 0, 1);
};

/** a quarter turn: what flies right, falls */
const turn = (f) => {
  for (const b of [f.color, f.light]) {
    const n = Math.round(Math.sqrt(b.length));
    const o = b.slice();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) b[x * n + (n - 1 - y)] = o[y * n + x];
  }
};

/**
 * Every frame as three layers, the way PixelFX has them: brightness (upper half of the byte range: takes the effect's
 * colour, lower half: smoke, which has none), coverage, and light. Trimmed. at: where the light sits, its reach, its
 * strength; the game draws the wide halo from that.
 */
const frames = async (a) => {
  let [w, h] = a.size || [0, 0];
  let [ox, oy] = a.origin || [w >> 1, h >> 1];
  let stock = null;
  if (a.fx) {
    const m = await import(`pixelfx/fx/${a.fx}`);
    [w, h] = m.meta.size;
    [ox, oy] = m.meta.origin;
    // a turned picture needs a square; its origin turns with it
    if (a.turn) w = h = Math.max(w, h);
    const to = [ox, oy];
    stock = createFx(m, { x: ox + (a.crop ? 0 : EDGE), y: oy + (a.crop ? 0 : EDGE), ...a.opt });
    if (a.skip) stock.update(a.skip);
    stock.update(1 / 60);
    if (a.turn) [ox, oy] = [w - 1 - to[1], to[0]];
  }
  const E = a.crop ? 0 : EDGE;
  const W0 = w + E * 2;
  const H0 = h + E * 2;
  const l = [];
  for (let i = 0; i < a.n; i++) {
    const f = createFrame(W0, H0);
    clearFrame(f);
    if (stock) {
      stock.draw(f);
      stock.update((a.secs || a.d) / a.n);
      if (a.turn) turn(f);
    } else {
      const p = painterFor(f);
      p.reset();
      p.place(ox + E, oy + E);
      a.draw(p, a.loop ? (i / a.n) * a.d : ((i + 0.35) / a.n) * a.d);
    }
    const R = new Uint8Array(W0 * H0);
    const G = new Uint8Array(W0 * H0);
    const lit = new Float32Array(W0 * H0);
    const own = new Float32Array(W0 * H0);
    let cut = 0;
    let sum = 0;
    let hot = 0;
    const m = [0, 0];
    for (let y = -E; y < h + E; y++)
      for (let x = -E; x < w + E; x++) {
        const k = (y + E) * W0 + x + E;
        const c = f.color[k];
        const A = (c >>> 24) / 255;
        const glow = val(f.light[k]) / 255;
        if (c && A > 0.02) {
          const r = c & 255;
          const g = (c >>> 8) & 255;
          const b = (c >>> 16) & 255;
          const grey = stock ? Math.max(r, g, b) - Math.min(r, g, b) < 46 && val(c) < 175 && A < 0.99 : b < r * 0.6;
          // the game's colours are lighter than PixelFX's own: less of its fire may be white
          let v = stock ? 255 * (val(c) / 255) ** (a.dim || 1) : r;
          let q = A;
          if (!grey && !a.solid) {
            // a thing made of light has no ink round it
            if (v < 0x1f && !stock) q = 0;
            else if (a.veil) q *= v < 0x60 ? a.veil[0] : v < 0x8c ? a.veil[1] : v < 0xb0 ? a.veil[2] : 1;
            v = Math.max(v, 0x40);
          }
          if (q > 0) {
            if (x === -E || y === -E || x === w + E - 1 || y === h + E - 1) cut = 1;
            R[k] = grey ? 6 + Math.round((v / 255) * 13) * 8.7 : 132 + Math.round((v / 255) * 20) * 6.15;
            G[k] = Math.round(q * 6) * 42.5;
            if (!G[k]) R[k] = 0;
            if (!grey) {
              const n = SHINE[Math.min(7, Math.floor((v / 256) * 8))] * q;
              own[k] = n * (a.solid ? 0.35 : 1);
              if (n > 0.3) hot++;
            }
          }
        }
        lit[k] = stock ? glow * 0.5 : glow;
        const z = lit[k] + own[k];
        sum += z;
        m[0] += z * x;
        m[1] += z * y;
      }
    if (cut && !a.crop) a.cut = (a.cut || 0) + 1;
    const near = stock ? null : blur(own, W0, H0, 3);
    const far = stock ? null : blur(own, W0, H0, 8);
    const B = new Uint8Array(W0 * H0);
    let b = [W0, H0, -1, -1];
    for (let y = 0; y < H0; y++)
      for (let x = 0; x < W0; x++) {
        const k = y * W0 + x;
        // fades out before the picture ends
        const e = Math.min(1, Math.min(x, y, W0 - 1 - x, H0 - 1 - y) / 12);
        let v = lit[k] + (near ? near[k] * 0.5 + far[k] * 0.75 : 0);
        v = a.crop ? 0 : Math.max(0, Math.min(1, v) * e - 0.05) / 0.95;
        B[k] = Math.round(v * 11) * 23.18;
        if (!G[k] && B[k] < 13) {
          B[k] = 0;
          continue;
        }
        b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
      }
    const c = sum ? [m[0] / sum - ox, m[1] / sum - oy] : [0, 0];
    const at = { x: c[0], y: c[1], hot, sum, r: 0 };
    let s2 = 0;
    for (let y = -E; y < h + E; y++)
      for (let x = -E; x < w + E; x++) {
        const k = (y + E) * W0 + x + E;
        s2 += (lit[k] + own[k]) * ((x - ox - c[0]) ** 2 + (y - oy - c[1]) ** 2);
      }
    at.r = sum ? Math.sqrt(s2 / sum) : 0;
    l.push({
      R,
      G,
      B,
      fw: W0,
      x: b[0],
      y: b[1],
      w: b[2] - b[0] + 1,
      h: b[3] - b[1] + 1,
      ox: ox + E - b[0],
      oy: oy + E - b[1],
      at,
    });
  }
  const top = Math.max(1, ...l.map((f) => f.at.sum));
  for (const f of l)
    f.at.k = (a.glow ?? (a.solid ? 0.35 : 1)) * Math.sqrt(f.at.sum / top) * (f.at.hot || a.glow ? 1 : 0.4);
  return l;
};

if (process.env.SHEET) {
  // the same picture the game makes: colour, light, halo, over a dark floor
  const only = process.env.ONLY?.split(',');
  const names = Object.keys(ART).filter((n) => !only || only.includes(n));
  const [c1, c2] = (process.env.COL || '#ff6a24,#8c1408')
    .split(',')
    .map((h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2));
  const mx = Math.max(...c1);
  const hue = c1.map((v) => v / mx);
  const WH = [1, 1, 1];
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const RAMP = [
    c2.map((v) => v * 0.12),
    c2.map((v) => v * 0.5),
    c2.map((v) => v * 1.1),
    mix(c2, c1, 0.5),
    c1.map((v) => v * 1.05),
    hue.map((v) => v ** 0.62),
    hue.map((v) => v ** 0.3 * 1.05),
    mix(
      hue.map((v) => v ** 0.3),
      WH,
      0.7,
    ).map((v) => v * 1.15),
  ];
  const at = [0.07, 0.17, 0.31, 0.47, 0.63, 0.78, 0.91, 1];
  const ramp = (v) => {
    let i = 0;
    while (i < 6 && v > at[i + 1]) i++;
    return mix(RAMP[i], RAMP[i + 1], Math.max(0, Math.min(1, (v - at[i]) / (at[i + 1] - at[i]))));
  };
  const CW = +(process.env.CW || 138);
  const N = +(process.env.N || 14);
  const Z = +(process.env.Z || 1);
  const F = {};
  for (const n of names) F[n] = await frames(ART[n]);
  const box = names.map((n) => {
    const l = F[n].filter((f) => f.w > 0);
    const m = (g) => Math.max(...l.map(g)) + 6;
    return [m((f) => f.ox), m((f) => f.oy), m((f) => f.w - f.ox), m((f) => f.h - f.oy)];
  });
  const rows = box.map((b) => Math.min(+(process.env.CH || 200), Math.round((b[1] + b[3]) * Z)) + 3);
  const H = rows.reduce((a, b) => a + b, 0);
  const img = new Uint8Array(CW * N * H * 3);
  let Y = 0;
  names.forEach((n, r) => {
    const a = ART[n];
    const [bx, by, bX] = box[r];
    const z = Math.max(1 / Z, (bx + bX) / (CW - 2));
    F[n].slice(0, N).forEach((f, i) => {
      for (let y = 0; y < rows[r] - 3; y++)
        for (let x = 0; x < CW - 2; x++) {
          const X = Math.floor(x * z - bx);
          const V = Math.floor(y * z - by);
          let c = [0.022, 0.02, 0.034];
          const px = X + f.ox + f.x;
          const py = V + f.oy + f.y;
          if (f.w > 0 && px >= 0 && py >= 0 && px < f.fw && py * f.fw + px < f.R.length) {
            const k = py * f.fw + px;
            const g = f.G[k] / 255;
            const v = f.R[k];
            const col =
              v > 127
                ? ramp((v - 128) / 127)
                : WH.map((_, q) => (v / 120) ** 1.7 * ([0.72, 0.68, 0.76][q] * (0.85 + hue[q] * 0.3)));
            c = c.map((b, q) => b * (1 - g) + col[q] * g + hue[q] ** 0.8 * (f.B[k] / 255) * 0.75);
          }
          const R = f.at.r * 2.1 + 14;
          const d = Math.hypot(X - f.at.x, V - f.at.y) / R;
          if (d < 1) c = c.map((b, q) => b + hue[q] * (Math.ceil((1 - d) ** 2 * 9) / 9) * 0.16 * f.at.k);
          const o = ((Y + y) * CW * N + i * CW + x) * 3;
          for (let q = 0; q < 3; q++) img[o + q] = 255 * Math.min(1, c[q]) ** (1 / 2.2);
        }
    });
    console.log(n, a.at, a.fx || a.size.join('x'), `${a.n} frames`, a.cut ? `touches the edge in ${a.cut}` : '');
    Y += rows[r];
  });
  writeFileSync(process.env.SHEET, png(CW * N, H, img, 3));
  process.exit();
}

const data = {};
const all = [];
for (const [name, a] of Object.entries(ART)) {
  const l = await frames(a);
  data[name] = {
    p: PLACE.indexOf(a.at),
    r: a.ref,
    d: a.d,
    m: a.loop ? 1 : a.hold ? 2 : 0,
    f: [],
    ...(a.crop && { crop: 1 }),
  };
  l.forEach((f, i) => {
    if (f.w > 0) all.push({ ...f, name, i });
    else data[name].f[i] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  });
}
all.sort((a, b) => b.h - a.h);
let X = 0;
let Y = 0;
let H = 0;
const img = new Uint8Array(W * 4096 * 3);
for (const s of all) {
  if (X + s.w + 1 > W) {
    X = 0;
    Y += H + 1;
    H = 0;
  }
  H = Math.max(H, s.h);
  if (Y + H > 4096) throw new Error('atlas full at ' + s.name);
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) {
      const k = (y + s.y) * s.fw + x + s.x;
      const o = ((Y + y) * W + X + x) * 3;
      img[o] = s.G[k] ? s.R[k] : 0;
      img[o + 1] = s.G[k];
      img[o + 2] = s.B[k];
    }
  data[s.name].f[s.i] = [
    X,
    Y,
    s.w,
    s.h,
    s.ox,
    s.oy,
    Math.round(s.at.x),
    Math.round(s.at.y),
    Math.round(s.at.r * 2.1 + 14),
    +s.at.k.toFixed(2),
  ];
  X += s.w + 1;
}
const HT = Math.ceil((Y + H) / 4) * 4;
const out = png(W, HT, img.slice(0, W * HT * 3), 3);
const at = (p) => fileURLToPath(new URL('../src/' + p, import.meta.url));
const sheets = fileURLToPath(new URL('../node_modules/.cache/sheets/', import.meta.url));
mkdirSync(sheets, { recursive: true });
writeFileSync(sheets + 'art.png', out); // squeeze.py makes src/assets/art.webp of it
writeFileSync(
  at('render/art-data.js'),
  `// generated by tools/bake-art.mjs from tools/art; do not edit. p: placement, r: pixels that make one size, d: seconds, m: 1 loops, 2 holds,
// f: [x, y, w, h, originX, originY, and the light: x, y, reach, strength] per frame
export const AW = ${W};
export const AH = ${HT};
export const ART = ${JSON.stringify(data)};
`,
);
console.log(`${Object.keys(data).length} effects, ${all.length} frames, ${W}x${HT}, ${(out.length / 1024) | 0} kB`);
