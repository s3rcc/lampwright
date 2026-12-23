// Bakes the effects of the weapon Aspects (tools/art) into one greyscale atlas:  npm run bake:art
// SHEET=out.png [ONLY=reap,cut] draws a coloured contact sheet instead.
import { createFrame, clearFrame, painterFor } from 'pixelfx/core/index';
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FLAT } from './art/flat.mjs';
import { SIDE } from './art/side.mjs';

const ART = { ...FLAT, ...SIDE };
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

/** every frame, trimmed: 0 where there is nothing, else 1..8 for the eight greys */
const frames = (a) => {
  const [w, h] = a.size;
  const [ox, oy] = a.origin || [w >> 1, h >> 1];
  const l = [];
  for (let i = 0; i < a.n; i++) {
    const f = createFrame(w, h);
    clearFrame(f);
    const p = painterFor(f);
    p.reset();
    p.place(ox, oy);
    a.draw(p, a.loop ? (i / a.n) * a.d : ((i + 0.35) / a.n) * a.d);
    let b = [w, h, -1, -1];
    const px = new Uint8Array(w * h);
    for (let k = 0; k < w * h; k++) {
      if (!f.color[k]) continue;
      px[k] = f.color[k] & 255;
      const x = k % w;
      const y = (k / w) | 0;
      b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
    }
    if ((b[0] === 0 || b[1] === 0 || b[2] === w - 1 || b[3] === h - 1) && !a.crop) a.cut = (a.cut || 0) + 1;
    l.push({ px, fw: w, x: b[0], y: b[1], w: b[2] - b[0] + 1, h: b[3] - b[1] + 1, ox: ox - b[0], oy: oy - b[1] });
  }
  return l;
};

if (process.env.SHEET) {
  const only = process.env.ONLY?.split(',');
  const names = Object.keys(ART).filter((n) => !only || only.includes(n));
  const [c1, c2] = (process.env.COL || '#8fc4ff,#3b2fa8')
    .split(',')
    .map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const WH = [255, 255, 255];
  const R = [
    mix([0, 0, 0], c2, 0.12),
    mix([0, 0, 0], c2, 0.45),
    c2,
    mix(c2, c1, 0.5),
    c1,
    mix(c1, WH, 0.4),
    mix(c1, WH, 0.75),
    WH,
  ];
  const GR = [0x12, 0x2c, 0x50, 0x78, 0xa0, 0xc8, 0xe8, 0xff];
  const CW = +(process.env.CW || 138);
  const N = 14;
  const rows = names.map((n) => Math.min(+(process.env.CH || 200), ART[n].size[1]) + 3);
  const H = rows.reduce((a, b) => a + b, 0);
  const img = new Uint8Array(CW * N * H * 3).map((_, i) => [44, 52, 50][i % 3]);
  let Y = 0;
  names.forEach((n, r) => {
    const a = ART[n];
    const l = frames(a);
    const z = Math.max(1, a.size[0] / (CW - 2));
    l.forEach((f, i) => {
      for (let y = 0; y < rows[r] - 3; y++)
        for (let x = 0; x < CW - 2; x++) {
          const X = Math.floor(x * z);
          const V = Math.floor(y * z);
          if (X >= a.size[0] || V >= a.size[1]) continue;
          const v = f.px[V * f.fw + X];
          const o = ((Y + y) * CW * N + i * CW + x) * 3;
          if (v) img.set(R[GR.indexOf(v)], o);
          else img[o] = 34;
        }
    });
    console.log(n, a.at, a.size.join('x'), `${a.n} frames`, a.cut ? `touches the edge in ${a.cut}` : '');
    Y += rows[r];
  });
  writeFileSync(process.env.SHEET, png(CW * N, H, img, 3));
  process.exit();
}

const data = {};
const all = [];
for (const [name, a] of Object.entries(ART)) {
  data[name] = {
    p: PLACE.indexOf(a.at),
    r: a.ref,
    d: a.d,
    m: a.loop ? 1 : a.hold ? 2 : 0,
    f: [],
    ...(a.crop && { crop: 1 }),
  };
  frames(a).forEach((f, i) => {
    if (f.w > 0) all.push({ ...f, name, i });
    else data[name].f[i] = [0, 0, 0, 0, 0, 0];
  });
}
all.sort((a, b) => b.h - a.h);
let X = 0;
let Y = 0;
let H = 0;
const img = new Uint8Array(W * 4096);
for (const s of all) {
  if (X + s.w + 1 > W) {
    X = 0;
    Y += H + 1;
    H = 0;
  }
  H = Math.max(H, s.h);
  if (Y + H > 4096) throw new Error('atlas full at ' + s.name);
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++) img[(Y + y) * W + X + x] = s.px[(y + s.y) * s.fw + x + s.x];
  data[s.name].f[s.i] = [X, Y, s.w, s.h, s.ox, s.oy];
  X += s.w + 1;
}
const HT = Math.ceil((Y + H) / 4) * 4;
const out = png(W, HT, img.slice(0, W * HT), 1);
const at = (p) => fileURLToPath(new URL('../src/' + p, import.meta.url));
writeFileSync(at('assets/art.png'), out);
writeFileSync(
  at('render/art-data.js'),
  `// generated by tools/bake-art.mjs from tools/art; do not edit. p: placement, r: pixels that make one size, d: seconds, m: 1 loops, 2 holds,
// f: [x, y, w, h, originX, originY] per frame
export const AW = ${W};
export const AH = ${HT};
export const ART = ${JSON.stringify(data)};
`,
);
console.log(`${Object.keys(data).length} effects, ${all.length} frames, ${W}x${HT}, ${(out.length / 1024) | 0} kB`);
