// The forge: draws every piece of the interface art as a height field and lights it from one direction (upper left),
// so gold, iron, wax and parchment all belong to the same set. Run with:  npm run bake:ui   (needs the dev server)
import { Tracing } from './plates.js';
import { SMITHY, smithy } from './smithy.js';

const S = 2;
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

const sm = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

const RAMP = Object.fromEntries(
  Object.entries({
    gold: ['#120604', '#4a210d', '#95561f', '#d49a3e', '#ffdc86', '#fffbe2'],
    iron: ['#060509', '#17151d', '#2f2d38', '#54525e', '#8f8d97', '#e6e2dc'],
    steel: ['#0c0b12', '#2f2f3c', '#5c5d6b', '#8d8f9a', '#c8c9cc', '#ffffff'],
    amber: ['#2a0802', '#7a2406', '#d0600e', '#ffa628', '#ffe08a', '#ffffff'],
    ruby: ['#1a0206', '#4e0612', '#8e1020', '#c4263a', '#ff7a80', '#ffffff'],
    crimson: ['#150206', '#320811', '#54101c', '#741a27', '#a63a40', '#ffc8b8'],
    azure: ['#040818', '#0c1c46', '#173a80', '#2b62b8', '#7ab4f0', '#ffffff'],
    wax: ['#1c1c1c', '#3e3e3e', '#606060', '#7c7c7c', '#b4b4b4', '#ffffff'],
    bone: ['#1a0f0a', '#5a4430', '#9c8260', '#cdb58c', '#f0e0bc', '#fffaf0'],
    wood: ['#0c0504', '#28130b', '#472414', '#6b3a20', '#9a6038', '#e0b080'],
    // colours for the icons (tools/icon-forge.js)
    sun: ['#2a1202', '#8a4e06', '#dc9a10', '#ffd83a', '#fff29a', '#ffffff'],
    emerald: ['#041207', '#0f3a16', '#22702a', '#48ac3a', '#a4e66c', '#fbffe0'],
    violet: ['#0c0418', '#2a1056', '#512594', '#8448cc', '#c494f6', '#ffffff'],
    rose: ['#22040f', '#6c1a3c', '#b43e6c', '#ec7ca4', '#ffc4d8', '#ffffff'],
    ice: ['#061624', '#1c4c70', '#3c8cb4', '#82cfe8', '#d2f5ff', '#ffffff'],
    mint: ['#03140f', '#0f4a3c', '#1f8a70', '#4ed2ac', '#b4ffe4', '#ffffff'],
    leather: ['#0e0503', '#371809', '#69310f', '#96501f', '#c88746', '#f4cf96'],
    cream: ['#3a2413', '#8e6a44', '#cba878', '#eed8ae', '#fff3d8', '#ffffff'],
    ash: ['#0e0a14', '#302839', '#5c5069', '#8c7f9c', '#c6bbd2', '#ffffff'],
    night: ['#040208', '#0f0a1c', '#1e1636', '#322656', '#584a88', '#b0a2dc'],
    stone: ['#0c0908', '#2c2622', '#524a42', '#7c7266', '#aea392', '#f0e8d8'],
  }).map(([k, v]) => [k, v.map(hex)]),
);

const ramp = (r, v) => {
  v = clamp(v) * (r.length - 1);
  const i = Math.min(r.length - 2, v | 0);
  const f = v - i;
  return [0, 1, 2].map((c) => mix(r[i][c], r[i + 1][c], f));
};

const canvas = (w, h) =>
  Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });

// ---------------------------------------------------------------- periodic noise
const H2 = (x, y, s) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s + 11, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};

const md = (a, n) => ((a % n) + n) % n;

const vn = (x, y, px, py, s) => {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = x - i;
  const v = y - j;
  const f = u * u * (3 - 2 * u);
  const g = v * v * (3 - 2 * v);
  const h = (a, b) => H2(md(a, px), md(b, py), s);
  return mix(mix(h(i, j), h(i + 1, j), f), mix(h(i, j + 1), h(i + 1, j + 1), f), g);
};

/** fractal noise over [0,1)², tiling; n cells across at the first octave */
const fbm = (u, v, nx, ny, oct, s) => {
  let a = 0;
  let w = 0.5;
  let t = 0;
  for (let o = 0; o < oct; o++) {
    a += w * vn(u * nx, v * ny, nx, ny, s + o * 17);
    t += w;
    w *= 0.5;
    nx *= 2;
    ny *= 2;
  }
  return a / t;
};

const worley = (u, v, n, s) => {
  const x = u * n;
  const y = v * n;
  const i = Math.floor(x);
  const j = Math.floor(y);
  let a = 9;
  let b = 9;
  for (let q = -1; q < 2; q++) {
    for (let p = -1; p < 2; p++) {
      const X = i + p;
      const Y = j + q;
      const d = Math.hypot(X + H2(md(X, n), md(Y, n), s) - x, Y + H2(md(X, n), md(Y, n), s + 5) - y);
      if (d < a) {
        b = a;
        a = d;
      } else if (d < b) {
        b = d;
      }
    }
  }
  return [a, b];
};

// ---------------------------------------------------------------- distance and light
const edt1 = (f, n, d, v, z) => {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s;
    do {
      const r = v[k];
      s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r);
    } while (s <= z[k] && --k > -1);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const r = v[k];
    d[q] = (q - r) * (q - r) + f[r];
  }
};

const edt = (g, W, H) => {
  const m = Math.max(W, H);
  const f = new Float64Array(m);
  const d = new Float64Array(m);
  const v = new Int32Array(m);
  const z = new Float64Array(m + 1);
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) f[y] = g[y * W + x];
    edt1(f, H, d, v, z);
    for (let y = 0; y < H; y++) g[y * W + x] = d[y];
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) f[x] = g[y * W + x];
    edt1(f, W, d, v, z);
    for (let x = 0; x < W; x++) g[y * W + x] = Math.sqrt(d[x]);
  }
  return g;
};

const L = (() => {
  const l = [-0.46, -0.66, 0.6];
  const n = Math.hypot(...l);
  return l.map((v) => v / n);
})();

const HV = (() => {
  const h = [L[0], L[1], L[2] + 1];
  const n = Math.hypot(...h);
  return h.map((v) => v / n);
})();

const blurF = (h, W, H, r) => {
  const c = canvas(W, H);
  const t = new Float32Array(h.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let a = 0;
        let n = 0;
        for (let k = -r; k <= r; k++) {
          const q = pass ? y + k : x + k;
          if (q < 0 || q >= (pass ? H : W)) continue;
          a += pass ? t[q * W + x] : h[y * W + q];
          n++;
        }
        if (pass) {
          h[y * W + x] = a / n;
        } else {
          t[y * W + x] = a / n;
        }
      }
    }
  }
  return h;
};

export class Piece {
  /** k: how much larger than the drawing its tracing is */
  constructor(w, h, k = Math.max(2, Math.min(6, 1100 / Math.max(w, h)))) {
    this.w = w;
    this.h = h;
    this.W = w * S;
    this.H = h * S;
    this.c = canvas(this.W, this.H);
    this.x = this.c.getContext('2d');
    if (window.PLATES) this.t = new Tracing(w, h, k);
  }

  mask(f) {
    const c = canvas(this.W, this.H);
    const x = c.getContext('2d');
    x.scale(S, S);
    x.fillStyle = x.strokeStyle = '#fff';
    x.lineCap = x.lineJoin = 'round';
    f(x);
    return [c, x.getImageData(0, 0, this.W, this.H).data];
  }

  /** one forged part. bevel: how far the edge rounds over; carve: strokes cut into it; dent: hammer marks */
  part(
    mat,
    shape,
    {
      bevel = 3,
      amp = 1,
      flat = false,
      carve,
      deep = 1.4,
      dent = 0.05,
      ink = 1.3,
      shade = 0.55,
      gain = 0,
      spec = 0.55,
      under,
    } = {},
  ) {
    if (this.t) {
      this.t.part(mat, ramp(RAMP[mat], 0.6 + gain * 0.5), shape, { carve, bevel, ink });
      return this;
    }
    const { W, H } = this;
    const n = W * H;
    const [mc, a] = this.mask(shape);
    const inn = new Float64Array(n);
    const out = new Float64Array(n);
    for (let k = 0; k < n; k++) {
      const on = a[k * 4 + 3] > 127;
      inn[k] = on ? 1e12 : 0;
      out[k] = on ? 0 : 1e12;
    }
    edt(inn, W, H);
    edt(out, W, H);
    const b = bevel * S;
    const h = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const t = Math.min(1, inn[k] / b);
      h[k] = (flat ? t : Math.sqrt(1 - (1 - t) * (1 - t))) * b * amp * 0.8;
    }
    if (carve) {
      const [, q] = this.mask(carve);
      const g = new Float32Array(n);
      for (let k = 0; k < n; k++) g[k] = q[k * 4 + 3] / 255;
      blurF(g, W, H, 1);
      for (let k = 0; k < n; k++) h[k] -= g[k] * deep * S;
    }
    blurF(h, W, H, 1);
    const x = this.x;
    const ic = canvas(W, H);
    const ix = ic.getContext('2d');
    const io = ix.createImageData(W, H);
    const lay = canvas(W, H);
    const lx = lay.getContext('2d');
    const lo = lx.createImageData(W, H);
    const R = RAMP[mat];
    if (shade) {
      x.save();
      x.shadowColor = `rgba(4,1,6,${shade})`;
      x.shadowBlur = 5 * S;
      x.shadowOffsetX = 1.2 * S;
      x.shadowOffsetY = 2.4 * S;
      if (under) x.globalCompositeOperation = 'source-atop';
      x.drawImage(mc, 0, 0);
      x.restore();
    }
    for (let k = 0; k < n; k++) {
      const i = k * 4;
      if (ink && out[k] < ink * S + 1) {
        io.data[i] = 14;
        io.data[i + 1] = 6;
        io.data[i + 2] = 10;
        io.data[i + 3] = 255 * clamp(ink * S - out[k] + 1);
      }
      if (!a[i + 3]) continue;
      const X = k % W;
      const Y = (k / W) | 0;
      const gx = (h[Y * W + Math.min(W - 1, X + 1)] - h[Y * W + Math.max(0, X - 1)]) / 2;
      const gy = (h[Math.min(H - 1, Y + 1) * W + X] - h[Math.max(0, Y - 1) * W + X]) / 2;
      const l = Math.hypot(gx, gy, 1);
      const nx = -gx / l;
      const ny = -gy / l;
      const nz = 1 / l;
      const df = nx * L[0] + ny * L[1] + nz * L[2];
      const sp = Math.pow(Math.max(0, nx * HV[0] + ny * HV[1] + nz * HV[2]), 26);
      let v =
        0.13 +
        0.55 * df +
        spec * sp * (nz < 0.985 ? 1 : 0.12) +
        gain +
        (vn(X / 9, Y / 9, 9999, 9999, 3) - 0.5) * dent * 2 +
        (vn(X / 2.2, Y / 2.2, 9999, 9999, 7) - 0.5) * dent;
      if (df < 0.1) v += 0.05;
      const st = 14;
      v = mix(v, Math.round(v * st) / st, 0.55); // a hint of inked steps, like the world itself
      const c = ramp(R, v);
      lo.data[i] = c[0];
      lo.data[i + 1] = c[1];
      lo.data[i + 2] = c[2];
      lo.data[i + 3] = a[i + 3];
    }
    ix.putImageData(io, 0, 0);
    lx.putImageData(lo, 0, 0);
    if (ink) x.drawImage(ic, 0, 0);
    x.drawImage(lay, 0, 0);
    return this;
  }

  paint(f) {
    if (this.t) {
      const y = this.t.x;
      y.save();
      f(y);
      y.restore();
      return this;
    }
    const x = this.x;
    x.save();
    x.scale(S, S);
    f(x);
    x.restore();
    return this;
  }

  pixels(f) {
    if (this.t) {
      this.t.dots(f, this.w, this.h);
      return this;
    }
    const o = this.x.getImageData(0, 0, this.W, this.H);
    for (let y = 0; y < this.H; y++) {
      for (let x = 0; x < this.W; x++) {
        const c = f((x + 0.5) / S, (y + 0.5) / S);
        if (c) {
          const i = (y * this.W + x) * 4;
          const a = c[3] ?? 1;
          if (a >= 1 || !o.data[i + 3]) {
            o.data[i] = c[0];
            o.data[i + 1] = c[1];
            o.data[i + 2] = c[2];
            o.data[i + 3] = 255 * a;
          } else {
            for (let q = 0; q < 3; q++) o.data[i + q] = mix(o.data[i + q], c[q], a);
            o.data[i + 3] = Math.max(o.data[i + 3], 255 * a);
          }
        }
      }
    }
    this.x.putImageData(o, 0, 0);
    return this;
  }

  url(q = 0.9) {
    if (this.t) return this.t.out();
    return this.c.toDataURL('image/webp', q);
  }
}

// ---------------------------------------------------------------- ornament vocabulary
const dot = (x, a, b, r) => {
  x.beginPath();
  x.arc(a, b, r, 0, TAU);
  x.fill();
};

const poly = (x, p) => {
  x.beginPath();
  p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
  x.closePath();
  x.fill();
};

/** a tapering stroke along a cubic curve */
const vine = (x, p, w0, w1) => {
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const q = [0, 1].map(
      (k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k],
    );
    dot(x, q[0], q[1], mix(w0, w1, t) / 2);
  }
};

/** a scroll that winds inward and ends in a bead */
const curl = (x, cx, cy, r, a0, turns, dir, w0, w1, bead = 1.5) => {
  const n = 90;
  let e;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = a0 + dir * turns * TAU * t;
    const q = r * (1 - 0.86 * t);
    e = [cx + Math.cos(a) * q, cy + Math.sin(a) * q];
    dot(x, e[0], e[1], mix(w0, w1, t) / 2);
  }
  dot(x, e[0], e[1], w1 * bead);
};

const leaf = (x, a, b, c, d, w) => {
  const dx = c - a;
  const dy = d - b;
  const nx = -dy * w;
  const ny = dx * w;
  x.beginPath();
  x.moveTo(a, b);
  x.bezierCurveTo(a + dx * 0.25 + nx, b + dy * 0.25 + ny, a + dx * 0.7 + nx * 0.8, b + dy * 0.7 + ny * 0.8, c, d);
  x.bezierCurveTo(a + dx * 0.7 - nx * 0.8, b + dy * 0.7 - ny * 0.8, a + dx * 0.25 - nx, b + dy * 0.25 - ny, a, b);
  x.fill();
};

const fleur = (x, s = 1) => {
  leaf(x, 0, 4 * s, 0, -17 * s, 0.3);
  for (const k of [-1, 1]) {
    vine(
      x,
      [
        [0, 3 * s],
        [k * 5 * s, -2 * s],
        [k * 7 * s, -9 * s],
        [k * 10 * s, -8 * s],
      ],
      4.6 * s,
      3.4 * s,
    );
    vine(
      x,
      [
        [k * 10 * s, -8 * s],
        [k * 14 * s, -7 * s],
        [k * 13 * s, -1 * s],
        [k * 10 * s, -2 * s],
      ],
      3.4 * s,
      1.8 * s,
    );
  }
  x.fillRect(-7 * s, 1.5 * s, 14 * s, 3.4 * s);
  leaf(x, 0, 4 * s, 0, 13 * s, 0.24);
};

const at = (x, a, b, rot, f, sx = 1, sy = 1) => {
  x.save();
  x.translate(a, b);
  x.rotate(rot);
  x.scale(sx, sy);
  f(x);
  x.restore();
};

const four = (w, h, f) => (x) => {
  for (const [a, b] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    x.save();
    x.translate(a < 0 ? w : 0, b < 0 ? h : 0);
    x.scale(a, b);
    f(x);
    x.restore();
  }
};

const diag = (f) => (x) => {
  f(x);
  x.save();
  x.transform(0, 1, 1, 0, 0, 0);
  f(x);
  x.restore();
};

const ring = (x, a, b, w, h, t) => {
  x.beginPath();
  x.rect(a, b, w, h);
  x.rect(a + t, b + t, w - 2 * t, h - 2 * t);
  x.fill('evenodd');
};

const parch = (u, v, e, seed = 0) => {
  // e: distance to the torn edge
  const b = fbm(u, v, 3, 3, 4, 21 + seed);
  const g = fbm(u, v, 40, 24, 2, 5 + seed);
  const st = sm(0.6, 0.78, fbm(u, v, 4, 4, 3, 90 + seed));
  const burn = Math.exp(-e / 6.5);
  const wide = Math.exp(-e / 26);
  let k = 0.93 + (b - 0.5) * 0.15 + (g - 0.5) * 0.1 - st * 0.03 - wide * 0.17;
  const c = [235 * k, 213 * k - wide * 10, 168 * k - wide * 24];
  return [mix(c[0], 74, burn * 0.8), mix(c[1], 36, burn * 0.85), mix(c[2], 16, burn * 0.88)];
};

const sheet = (p, x0, y0, x1, y1, m, seed, rag = 3.2) =>
  p.pixels((x, y) => {
    const U = (x - m) / (p.w - 2 * m);
    const V = (y - m) / (p.h - 2 * m);
    const n = (t, c, s) => (fbm(md(t, 1), 0.5, c, 1, 3, s) - 0.5) * 2 * rag;
    const e = Math.min(
      x - x0 - n(V, 9, 31) - rag,
      x1 - x - n(V, 9, 37) - rag,
      y - y0 - n(U, 14, 41) - rag,
      y1 - y - n(U, 14, 47) - rag,
    );
    if (e < -1.2) return null;
    if (e < 0) return [38, 17, 9, clamp(1.2 + e)];
    return [...parch(md(U, 1), md(V, 1), e, seed), 1];
  });

const P = {};
/** 9-slice, corner 96: iron band, gilt beads, filigree corners with an amber boss */
P.board = () => {
  const w = 360;
  const p = new Piece(w, w);
  const C = four(
    w,
    w,
    diag((x) => {
      x.beginPath();
      x.moveTo(4, 4);
      x.lineTo(78, 4);
      x.bezierCurveTo(88, 5, 94, 11, 90, 17);
      x.bezierCurveTo(84, 26, 72, 19, 62, 23);
      x.bezierCurveTo(48, 28, 40, 34, 34, 34);
      x.lineTo(4, 4);
      x.fill();
    }),
  );
  p.part('iron', (x) => ring(x, 7, 7, w - 14, w - 14, 13), { bevel: 5, dent: 0.09 })
    .part(
      'gold',
      (x) => {
        ring(x, 6, 6, w - 12, w - 12, 2.4);
      },
      { bevel: 1.4, ink: 0.8, shade: 0 },
    )
    .part('gold', (x) => ring(x, 21, 21, w - 42, w - 42, 2.6), { bevel: 1.5, ink: 1 });
  p.part('iron', C, { bevel: 4, dent: 0.1, gain: 0.04 });
  p.part(
    'gold',
    four(
      w,
      w,
      diag((x) => {
        vine(
          x,
          [
            [24, 24],
            [38, 27],
            [48, 12],
            [66, 11],
          ],
          5.4,
          3.4,
        );
        curl(x, 72.5, 17, 6, -Math.PI / 2, 1.15, 1, 3.4, 1.6);
        curl(x, 45, 25.5, 6.5, -Math.PI * 0.75, 1.1, 1, 3.4, 1.5);
        leaf(x, 30, 14, 52, 8.5, 0.16);
        leaf(x, 79, 10, 97, 13.5, 0.2);
      }),
    ),
    { bevel: 1.9, ink: 1 },
  );
  p.part(
    'gold',
    four(w, w, (x) => {
      leaf(x, 26, 26, 47, 47, 0.2);
      dot(x, 20, 20, 12.5);
    }),
    { bevel: 3, ink: 1.4 },
  );
  p.part(
    'amber',
    four(w, w, (x) => dot(x, 20, 20, 7.6)),
    { bevel: 7, amp: 0.8, ink: 1, shade: 0, spec: 0.9, dent: 0 },
  );
  return p;
};
/** 9-slice, corner 34: a torn parchment leaf that tiles between its corners */
P.leaf = () => {
  const w = 324;
  const h = 228;
  const p = new Piece(w, h);
  sheet(p, 2, 2, w - 2, h - 2, 34, 0);
  return p.paint((x) => {
    x.strokeStyle = 'rgba(110,48,22,.5)';
    x.lineWidth = 1.1;
    x.strokeRect(12.5, 12.5, w - 25, h - 25);
    x.lineWidth = 0.6;
    x.strokeRect(15.2, 15.2, w - 30.4, h - 30.4);
    x.fillStyle = 'rgba(120,34,20,.72)';
    four(w, h, (q) => {
      at(q, 14, 14, Math.PI / 4, (r) => r.fillRect(-4.4, -4.4, 8.8, 8.8));
      leaf(q, 19, 14, 31, 14, 0.16);
      leaf(q, 14, 19, 14, 31, 0.16);
    })(x);
    x.fillStyle = '#e9cf98';
    four(w, h, (q) => dot(q, 14, 14, 1.7))(x);
  });
};
/** 9-slice, corner 34: the same leaf with a gilt frame, for the best rarities */
P.gilt = () => {
  const w = 324;
  const h = 228;
  const p = new Piece(w, h);
  sheet(p, 5, 5, w - 5, h - 5, 34, 9, 1);
  return p
    .part('gold', (x) => ring(x, 4, 4, w - 8, h - 8, 5), { bevel: 2.4 })
    .part(
      'gold',
      four(
        w,
        h,
        diag((x) => {
          vine(
            x,
            [
              [10, 10],
              [20, 14],
              [24, 8],
              [31, 8],
            ],
            4,
            2.2,
          );
          leaf(x, 10, 10, 25, 25, 0.13);
        }),
      ),
      { bevel: 1.8, ink: 1 },
    )
    .part(
      'ruby',
      four(w, h, (x) => at(x, 9.5, 9.5, Math.PI / 4, (q) => q.fillRect(-4.6, -4.6, 9.2, 9.2))),
      { bevel: 3, ink: 1.2, spec: 0.9, dent: 0 },
    );
};

/** 3-slice, ends 40: forged plate with ogee ends */
const plate = (mat) => () => {
  const w = 220;
  const h = 60;
  const p = new Piece(w, h);
  const sh = (i) => (x) => {
    const a = 4 + i;
    const b = 7 + i;
    const c = 22 + i * 0.4;
    const H = h - b;
    const m = h / 2;
    x.beginPath();
    x.moveTo(c, b);
    x.lineTo(w - c, b);
    x.bezierCurveTo(w - c + 3, m - 9, w - a - 7, m - 4, w - a, m);
    x.bezierCurveTo(w - a - 7, m + 4, w - c + 3, m + 9, w - c, H);
    x.lineTo(c, H);
    x.bezierCurveTo(c - 3, m + 9, a + 7, m + 4, a, m);
    x.bezierCurveTo(a + 7, m - 4, c - 3, m - 9, c, b);
    x.closePath();
    x.fill();
  };
  p.part('gold', sh(0), { bevel: 2.4, ink: 1.6 }).part(mat, sh(3.4), {
    bevel: 4,
    amp: 0.55,
    ink: 1,
    shade: 0,
    dent: mat === 'iron' ? 0.07 : 0.05,
    gain: mat === 'iron' ? -0.1 : -0.04,
    spec: 0.3,
  });
  return p.part(
    'gold',
    (x) => {
      for (const k of [23, w - 23]) at(x, k, h / 2, Math.PI / 4, (q) => q.fillRect(-3.6, -3.6, 7.2, 7.2));
    },
    { bevel: 2.4, ink: 1 },
  );
};

P.plate = plate('iron');
P.plateRed = plate('crimson');
/** 3-slice, ends 40: an unrolled scroll between two rods */
P.scroll = () => {
  const w = 240;
  const h = 72;
  const p = new Piece(w, h);
  const c = 40;
  sheet(p, 14, 9, w - 14, h - 9, c, 4, 1.6);
  p.paint((x) => {
    for (const [a, d] of [
      [20, 1],
      [w - 20, -1],
    ]) {
      const g = x.createLinearGradient(a, 0, a + d * 20, 0);
      g.addColorStop(0, 'rgba(50,20,8,.75)');
      g.addColorStop(1, 'rgba(50,20,8,0)');
      x.fillStyle = g;
      x.fillRect(Math.min(a, a + d * 20), 12, 20, h - 24);
    }
  });
  const rod = (f) => (x) => {
    for (const a of [13, w - 13]) at(x, a, h / 2, 0, f);
  };
  return p
    .part(
      'bone',
      rod((x) => {
        x.beginPath();
        x.roundRect(-7, -27, 14, 54, 5);
        x.fill();
      }),
      { bevel: 7, gain: -0.06, dent: 0.03 },
    )
    .part(
      'gold',
      rod((x) => {
        for (const k of [-1, 1]) {
          x.fillRect(-8.5, k * 27 - 3, 17, 6);
          dot(x, 0, k * 31.5, 3.6);
        }
      }),
      { bevel: 2.6 },
    );
};
/** 3-slice, ends 26/34: open mount for a gauge */
P.bar = () => {
  const w = 200;
  const h = 44;
  const p = new Piece(w, h);
  const m = h / 2;
  p.part(
    'iron',
    (x) => {
      x.beginPath();
      x.rect(14, 7, w - 34, 30);
      x.rect(18, 12, w - 44, 20);
      x.fill('evenodd');
    },
    { bevel: 2.4, gain: 0.05 },
  ).part(
    'gold',
    (x) => {
      x.fillRect(16, 6.4, w - 44, 1.9);
      x.fillRect(16, h - 8.3, w - 44, 1.9);
    },
    { bevel: 1, ink: 0.7, shade: 0 },
  );
  return p
    .part(
      'gold',
      (x) => {
        x.beginPath();
        x.moveTo(w - 30, 5);
        x.bezierCurveTo(w - 22, 7, w - 24, 14, w - 16, 17);
        x.lineTo(w - 3, m);
        x.lineTo(w - 16, h - 17);
        x.bezierCurveTo(w - 24, h - 14, w - 22, h - 7, w - 30, h - 5);
        x.closePath();
        x.fill();
        x.beginPath();
        x.moveTo(8, 3);
        x.bezierCurveTo(22, 4, 25, 9, 19, m);
        x.bezierCurveTo(25, h - 9, 22, h - 4, 8, h - 3);
        x.closePath();
        x.fill();
      },
      { bevel: 3 },
    )
    .part(
      'ruby',
      (x) => {
        at(x, w - 18.5, m, Math.PI / 4, (q) => q.fillRect(-3.4, -3.4, 6.8, 6.8));
      },
      { bevel: 3, ink: 1, spec: 0.9, dent: 0 },
    );
};
/** 3-slice, ends 84: the bar a boss deserves */
P.boss = () => {
  const w = 300;
  const h = 60;
  const m = h / 2;
  const p = new Piece(w, h);
  const two = (f) => (x) => {
    f(x);
    x.save();
    x.translate(w, 0);
    x.scale(-1, 1);
    f(x);
    x.restore();
  };
  p.part(
    'iron',
    (x) => {
      x.beginPath();
      x.rect(52, 14, w - 104, 32);
      x.rect(56, 20, w - 112, 20);
      x.fill('evenodd');
    },
    { bevel: 2.6 },
  ).part(
    'gold',
    (x) => {
      x.fillRect(60, 13, w - 120, 2);
      x.fillRect(60, h - 15, w - 120, 2);
    },
    { bevel: 1, ink: 0.7, shade: 0 },
  );
  p.part(
    'iron',
    two((x) => {
      x.beginPath();
      x.moveTo(66, 8);
      x.bezierCurveTo(54, 10, 48, 16, 36, 17);
      x.bezierCurveTo(24, 18, 14, 24, 3, m);
      x.bezierCurveTo(14, h - 24, 24, h - 18, 36, h - 17);
      x.bezierCurveTo(48, h - 16, 54, h - 10, 66, h - 8);
      x.bezierCurveTo(58, m + 10, 58, m - 10, 66, 8);
      x.fill();
    }),
    { bevel: 4 },
  );
  return p
    .part(
      'gold',
      two((x) => {
        for (const k of [-1, 1]) {
          vine(
            x,
            [
              [50, m],
              [44, m + k * 14],
              [60, m + k * 20],
              [76, m + k * 18],
            ],
            4.4,
            2,
          );
          curl(x, 34, m + k * 7.4, 6, (k * Math.PI) / 2, 1.1, k, 3, 1.4);
        }
        leaf(x, 30, m, 5, m, 0.16);
      }),
      { bevel: 2 },
    )
    .part(
      'ruby',
      two((x) => at(x, 50, m, Math.PI / 4, (q) => q.fillRect(-5.4, -5.4, 10.8, 10.8))),
      { bevel: 5, ink: 1.4, spec: 0.9, dent: 0 },
    );
};
P.crest = () => {
  const w = 132;
  const h = 72;
  const p = new Piece(w, h);
  const c = w / 2;
  p.part(
    'gold',
    (x) => {
      for (const k of [-1, 1]) {
        vine(
          x,
          [
            [c + k * 12, 40],
            [c + k * 34, 46],
            [c + k * 52, 32],
            [c + k * 46, 8],
          ],
          11,
          1.6,
        );
        vine(
          x,
          [
            [c + k * 12, 52],
            [c + k * 26, 60],
            [c + k * 42, 56],
            [c + k * 58, 60],
          ],
          5,
          1.6,
        );
      }
    },
    {
      bevel: 3.4,

      carve: (x) => {
        x.lineWidth = 1.1;
        for (const k of [-1, 1]) {
          for (let i = 0; i < 5; i++) {
            x.beginPath();
            x.arc(c + k * (26 + i * 5), 42 - i * 5.4, 6, k > 0 ? -0.6 : Math.PI - 1.6, k > 0 ? 1.6 : Math.PI + 0.6);
            x.stroke();
          }
        }
      },
    },
  );
  return p
    .part(
      'bone',
      (x) => {
        x.beginPath();
        x.moveTo(c, 14);
        x.bezierCurveTo(c + 21, 14, c + 23, 36, c + 14, 43);
        x.lineTo(c + 9, 62);
        x.lineTo(c, 66);
        x.lineTo(c - 9, 62);
        x.lineTo(c - 14, 43);
        x.bezierCurveTo(c - 23, 36, c - 21, 14, c, 14);
        x.fill();
      },
      {
        bevel: 8,
        amp: 0.7,

        carve: (x) => {
          x.lineWidth = 1.2;
          for (const k of [-3, 0, 3]) {
            x.beginPath();
            x.moveTo(c + k, 56);
            x.lineTo(c + k, 63);
            x.stroke();
          }
        },

        deep: 1,
      },
    )
    .paint((x) => {
      x.fillStyle = '#12060a';
      for (const k of [-1, 1]) {
        x.beginPath();
        x.moveTo(c + k * 4, 38);
        x.lineTo(c + k * 14, 31);
        x.lineTo(c + k * 12, 41);
        x.lineTo(c + k * 6, 43);
        x.fill();
      }
      poly(x, [
        [c, 44],
        [c + 3, 51],
        [c - 3, 51],
      ]);
    })
    .part(
      'gold',
      (x) =>
        poly(x, [
          [c - 17, 21],
          [c - 20, 5],
          [c - 9, 13],
          [c, 1],
          [c + 9, 13],
          [c + 20, 5],
          [c + 17, 21],
          [c, 25],
        ]),
      { bevel: 2.4 },
    )
    .part('ruby', (x) => dot(x, c, 17, 3.2), { bevel: 3, ink: 1, spec: 0.9, dent: 0 });
};
/** round mount: gauges, afflictions, touch buttons */
P.ring = () => {
  const w = 128;
  const c = w / 2;
  const p = new Piece(w, w);
  const an = (r0, r1) => (x) => {
    x.beginPath();
    x.arc(c, c, r1, 0, TAU);
    x.arc(c, c, r0, 0, TAU, true);
    x.fill();
  };
  p.part(
    'gold',
    (x) => {
      for (let i = 0; i < 4; i++) {
        at(x, c, c, (i * Math.PI) / 2, (q) => {
          leaf(q, 0, -48, 0, -63.5, 0.36);
        });
      }
    },
    { bevel: 2.6 },
  )
    .part('iron', an(45, 57), { bevel: 4, dent: 0.08 })
    .part('gold', an(55, 57.6), { bevel: 1.2, ink: 0.9, shade: 0 })
    .part('gold', an(43.4, 46.4), { bevel: 1.4, ink: 0.9 });
  return p.part(
    'gold',
    (x) => {
      for (let i = 0; i < 24; i++) {
        const a = ((i + 0.5) / 24) * TAU;
        dot(x, c + Math.cos(a) * 50.8, c + Math.sin(a) * 50.8, i % 6 === 2 || i % 6 === 3 ? 2.3 : 1.6);
      }
    },
    { bevel: 1.8, ink: 0.7, shade: 0.3 },
  );
};
/** grey wax: CSS tints it to the rarity */
P.seal = () => {
  const w = 76;
  const c = 38;
  const p = new Piece(w, w);
  p.part(
    'wax',
    (x) => {
      x.beginPath();
      for (let i = 0; i <= 80; i++) {
        const a = (i / 80) * TAU;
        const r = 30.5 + 2.6 * Math.sin(a * 3 + 1) + 1.7 * Math.sin(a * 7) + 1.1 * Math.sin(a * 11 + 2);
        x.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
      }
      x.fill();
    },
    {
      bevel: 7,
      amp: 0.8,
      ink: 1.2,
      dent: 0.03,

      carve: (x) => {
        x.lineWidth = 3;
        x.beginPath();
        x.arc(c, c, 21, 0, TAU);
        x.stroke();
      },

      deep: 1.7,
    },
  );
  return p.part(
    'wax',
    (x) => {
      for (let i = 0; i < 8; i++) {
        at(x, c, c, (i * TAU) / 8, (q) => leaf(q, 0, -4, 0, i % 2 ? -12 : -17, 0.22));
      }
      dot(x, c, c, 5.4);
    },
    { bevel: 2.6, ink: 0, shade: 0.35, dent: 0.02, gain: 0.04 },
  );
};
/** flourish under headings */
P.rule = () => {
  const w = 380;
  const h = 30;
  const c = w / 2;
  const m = h / 2;
  const p = new Piece(w, h);
  return p
    .part(
      'gold',
      (x) => {
        for (const k of [-1, 1]) {
          at(
            x,
            c,
            m,
            0,
            (q) => {
              vine(
                q,
                [
                  [12, 0],
                  [40, -9],
                  [56, 9],
                  [92, 0],
                ],
                4,
                2.6,
              );
              vine(
                q,
                [
                  [92, 0],
                  [120, -5],
                  [150, 1],
                  [186, 0],
                ],
                2.6,
                0.8,
              );
              curl(q, 36, 4, 6.4, -Math.PI / 2, 1.1, -1, 2.8, 1.3);
              curl(q, 67, -4, 6.4, Math.PI / 2, 1.1, -1, 2.6, 1.3);
              leaf(q, 94, 0, 108, 7, 0.22);
              leaf(q, 94, 0, 110, -7, 0.2);
            },
            k,
          );
        }
        at(x, c, m, Math.PI / 4, (q) => q.fillRect(-7.4, -7.4, 14.8, 14.8));
      },
      { bevel: 2, ink: 1.1 },
    )
    .part('ruby', (x) => at(x, c, m, Math.PI / 4, (q) => q.fillRect(-4.2, -4.2, 8.4, 8.4)), {
      bevel: 3.6,
      ink: 1,
      spec: 0.9,
      dent: 0,
    });
};
/** illuminated capital for the title */
P.initial = () => {
  const w = 260;
  const p = new Piece(w, w);
  const c = w / 2;
  p.part('azure', (x) => x.fillRect(12, 12, w - 24, w - 24), { bevel: 3, gain: -0.16, dent: 0.05 }).paint((x) => {
    x.beginPath();
    x.rect(20, 20, w - 40, w - 40);
    x.clip();
    x.strokeStyle = 'rgba(255,220,140,.22)';
    x.lineWidth = 1;
    for (let i = -w; i < w * 2; i += 17) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i + w, w);
      x.moveTo(i, 0);
      x.lineTo(i - w, w);
      x.stroke();
    }
    x.fillStyle = 'rgba(255,226,150,.5)';
    for (let j = 0; j < 32; j++) {
      for (let i = 0; i < 32; i++) if ((i + j) % 2) dot(x, i * 8.5 + 0.5, j * 8.5 + 8.5, 1);
    }
  });
  const vines = (x) => {
    vine(
      x,
      [
        [214, 232],
        [246, 170],
        [170, 150],
        [212, 84],
      ],
      7,
      5,
    );
    curl(x, 196, 74, 20, 0.5, 1.2, -1, 5, 2);
    curl(x, 178, 178, 24, 0.2, 1.25, 1, 5, 2);
    curl(x, 66, 60, 18, Math.PI * 0.8, 1.2, 1, 4.6, 2);
    vine(
      x,
      [
        [46, 66],
        [30, 110],
        [52, 150],
        [34, 200],
      ],
      5,
      3,
    );
    for (const q of [
      [214, 120, 236, 104],
      [206, 140, 186, 126],
      [226, 190, 240, 168],
      [40, 120, 26, 104],
      [44, 150, 60, 138],
      [206, 96, 190, 104],
      [38, 186, 26, 172],
    ]) {
      leaf(x, ...q, 0.26);
    }
  };
  p.part('bone', vines, { bevel: 2.6, ink: 1.4, gain: 0.05 }).part(
    'ruby',
    (x) => {
      for (const q of [
        [196, 74],
        [178, 178],
        [66, 60],
        [226, 218],
        [34, 214],
      ]) {
        dot(x, ...q, 5.4);
      }
    },
    { bevel: 5, ink: 1.4, spec: 0.9, dent: 0 },
  );
  p.part(
    'gold',
    (x) => {
      x.font = '700 262px "Grenze Gotisch"';
      x.textAlign = 'center';
      x.textBaseline = 'alphabetic';
      x.fillText('L', c - 4, 212);
    },
    { bevel: 7, amp: 0.95, ink: 3.6, gain: 0.12, dent: 0.03 },
  );
  return p
    .part('gold', (x) => ring(x, 8, 8, w - 16, w - 16, 9), { bevel: 4 })
    .part(
      'gold',
      four(w, w, (x) => {
        dot(x, 13, 13, 11);
      }),
      { bevel: 4 },
    )
    .part(
      'ruby',
      four(w, w, (x) => dot(x, 13, 13, 6)),
      { bevel: 5, ink: 1.2, spec: 0.9, dent: 0 },
    );
};
// -------------------------------------------------------------- tarot: every choice in the game is a card on the table
/** 9-slice, corner 40: oxblood border between two gold rules, a star in each corner, parchment inside */
P.tarot = () => {
  const w = 240;
  const p = new Piece(w, w);
  sheet(p, 12, 12, w - 12, w - 12, 40, 13, 0.6);
  return p
    .part(
      'crimson',
      (x) => {
        x.beginPath();
        x.roundRect(4, 4, w - 8, w - 8, 9);
        x.roundRect(17, 17, w - 34, w - 34, 4);
        x.fill('evenodd');
      },
      { bevel: 4, amp: 0.5, dent: 0.05, spec: 0.25 },
    )
    .part(
      'gold',
      (x) => {
        x.beginPath();
        x.roundRect(3, 3, w - 6, w - 6, 10);
        x.roundRect(6, 6, w - 12, w - 12, 8);
        x.fill('evenodd');
        x.beginPath();
        x.roundRect(16, 16, w - 32, w - 32, 5);
        x.roundRect(18.6, 18.6, w - 37.2, w - 37.2, 4);
        x.fill('evenodd');
      },
      { bevel: 1.5, ink: 0.9 },
    )
    .part(
      'gold',
      four(w, w, (x) =>
        at(x, 14.5, 14.5, 0, (q) => {
          for (let i = 0; i < 8; i++) {
            at(q, 0, 0, (i * TAU) / 8, (r) => leaf(r, 0, 0, 0, i % 2 ? -7 : -11.5, 0.24));
          }
          dot(q, 0, 0, 4.4);
        }),
      ),
      { bevel: 2, ink: 1.2 },
    )
    .part(
      'ruby',
      four(w, w, (x) => dot(x, 14.5, 14.5, 2.7)),
      { bevel: 2.6, ink: 0.7, shade: 0, spec: 0.9, dent: 0 },
    );
};
/** the picture's frame: a pointed arch with a roundel for the number */
const FW = 240;
const FH = 232;

const archway = (x, i, h) => {
  const l = 9 + i;
  const r = FW - 9 - i;
  const b = h - 9 - i;
  const t = 15 + i;
  x.moveTo(l, b);
  x.lineTo(l, 92);
  x.bezierCurveTo(l, 48, 66, 26, FW / 2, t);
  x.bezierCurveTo(FW - 66, 26, r, 48, r, 92);
  x.lineTo(r, b);
  x.closePath();
};

const arcana = (h) => () => {
  const p = new Piece(FW, h);
  const c = FW / 2;
  p.part(
    'crimson',
    (x) => {
      x.beginPath();
      x.rect(3, 3, FW - 6, h - 6);
      archway(x, 0, h);
      x.fill('evenodd');
    },
    { bevel: 3, amp: 0.5, dent: 0.05, spec: 0.2, gain: -0.04 },
  ).part(
    'gold',
    (x) => {
      x.beginPath();
      archway(x, -2.4, h);
      archway(x, 2.4, h);
      x.fill('evenodd');
      ring(x, 1.5, 1.5, FW - 3, h - 3, 3);
    },
    { bevel: 2.2 },
  );
  p.part(
    'gold',
    (x) => {
      for (const k of [-1, 1]) {
        at(
          x,
          c,
          0,
          0,
          (q) => {
            curl(q, 98, 21, 9.5, Math.PI, 1.15, 1, 3.2, 1.5);
            vine(
              q,
              [
                [88, 21],
                [80, 12],
                [62, 12],
                [36, 12],
              ],
              3,
              1.2,
            );
            vine(
              q,
              [
                [107, 25],
                [110, 36],
                [108, 46],
                [106, 58],
              ],
              3,
              1.1,
            );
            leaf(q, 78, 14, 66, 22, 0.24);
          },
          k,
        );
      }
    },
    { bevel: 1.7, ink: 1 },
  );
  return p
    .part(
      'gold',
      (x) => {
        dot(x, c, 19, 17);
      },
      { bevel: 4 },
    )
    .part('crimson', (x) => dot(x, c, 19, 12.6), { bevel: 3, ink: 1, shade: 0, spec: 0.2, gain: -0.06 });
};

P.arcana = arcana(FH);
P.arcanaTall = arcana(320);
const INK = '#14060a';

const SKY = {
  // deep, mid, bright, light
  ember: ['#24060c', '#8e2412', '#ff8428', '#ffdf98'],
  tide: ['#050f2c', '#134a90', '#49b0ff', '#d2f5ff'],
  storm: ['#161030', '#4c4180', '#ffd83c', '#fff8cc'],
  frost: ['#0a1d36', '#326a9c', '#94e0f6', '#ffffff'],
  moth: ['#12062a', '#4a2480', '#ba70ff', '#f6e0ff'],
  thorn: ['#07180c', '#22602c', '#80d44c', '#eeffc8'],
  dawn: ['#3a1230', '#b44c70', '#ff9fba', '#fff0d2'],
  wick: ['#1c0a08', '#74361a', '#ffb244', '#fff2c8'],
  forge: ['#120b0e', '#54302a', '#ff8c44', '#ffe4a8'],
  night: ['#0a0822', '#322a70', '#a896f2', '#f6efff'],
};

/** woodcut scenery: flat colour, ink lines. The middle stays clear for the emblem, which the page lays over it. */
const MOTIF = {
  ember: (x, o, c) => {
    const f = (a, b, s, m) =>
      at(
        x,
        a,
        b,
        0,
        (q) => {
          q.beginPath();
          q.moveTo(0, -34);
          q.bezierCurveTo(4, -16, 17, -8, 14, 8);
          q.bezierCurveTo(13, 18, -13, 18, -14, 8);
          q.bezierCurveTo(-16, -4, -5, -8, -5, -18);
          q.bezierCurveTo(-2, -14, 2, -24, 0, -34);
          o(m);
        },
        s,
        s,
      );
    for (let i = 0; i < 8; i++) f(8 + i * 32, 196 - Math.abs(i - 3.5) * 9, 1.55, c[1]);
    for (let i = 0; i < 9; i++) f(-6 + i * 31, 214 - Math.abs(i - 4) * 5, 1.25, c[2]);
    for (let i = 0; i < 9; i++) f(-6 + i * 31, 222 - Math.abs(i - 4) * 5, 0.7, c[3]);
  },

  tide: (x, o, c) => {
    for (let r = 0; r < 4; r++) {
      for (let i = -1; i < 7; i++) {
        for (let k = 0; k < 3; k++) {
          x.beginPath();
          x.arc(
            i * 44 + (r % 2) * 22 + 10,
            190 + r * 15 - (r < 2 ? Math.abs(i * 44 + (r % 2) * 22 - 110) * 0.16 : 0),
            26 - k * 8,
            Math.PI,
            TAU,
          );
          x.closePath();
          o([c[1], c[2], c[3]][k], 1.6);
        }
      }
    }
  },

  storm: (x, o, c) => {
    for (const k of [-1, 1]) {
      at(
        x,
        120,
        0,
        0,
        (q) => {
          q.beginPath();
          q.moveTo(100, 62);
          q.lineTo(76, 116);
          q.lineTo(90, 116);
          q.lineTo(72, 172);
          q.lineTo(108, 104);
          q.lineTo(94, 104);
          q.lineTo(112, 62);
          q.closePath();
          o(c[2]);
        },
        k,
      );
    }
    const cl = (a, b, s, m) =>
      at(
        x,
        a,
        b,
        0,
        (q) => {
          q.beginPath();
          q.arc(-30, 0, 18, Math.PI * 0.5, Math.PI * 1.4);
          q.arc(-8, -14, 21, Math.PI * 1.1, Math.PI * 1.8);
          q.arc(20, -8, 17, Math.PI * 1.3, Math.PI * 1.95);
          q.arc(38, 4, 14, Math.PI * 1.4, Math.PI * 0.5);
          q.closePath();
          o(m);
        },
        s,
        s,
      );
    cl(36, 62, 0.85, '#7d72b4');
    cl(206, 58, 0.85, '#7d72b4');
    cl(24, 208, 1.4, '#6a5fa2');
    cl(120, 222, 1.5, '#9c92cc');
    cl(214, 208, 1.4, '#6a5fa2');
  },

  frost: (x, o, c) => {
    for (const [a, h, w, m] of [
      [34, 118, 58, 0],
      [206, 112, 60, 0],
      [120, 172, 70, 1],
      [2, 170, 52, 1],
      [238, 166, 54, 1],
    ]) {
      x.beginPath();
      x.moveTo(a - w, 236);
      x.lineTo(a, h);
      x.lineTo(a + w, 236);
      x.closePath();
      o(m ? '#5fa0c8' : c[1]);
      x.beginPath();
      x.moveTo(a, h);
      x.lineTo(a - w * 0.27, h + (236 - h) * 0.27);
      x.lineTo(a - w * 0.1, h + (236 - h) * 0.2);
      x.lineTo(a + w * 0.04, h + (236 - h) * 0.31);
      x.lineTo(a + w * 0.14, h + (236 - h) * 0.2);
      x.lineTo(a + w * 0.27, h + (236 - h) * 0.27);
      x.closePath();
      o(c[3], 1.6);
    }
  },

  moth: (x, o, c) => {
    x.beginPath();
    x.moveTo(-5, 236);
    x.lineTo(-5, 190);
    x.bezierCurveTo(50, 172, 80, 206, 124, 196);
    x.bezierCurveTo(170, 186, 200, 178, 246, 194);
    x.lineTo(246, 236);
    x.closePath();
    o('#2c1258');
    for (let i = 0; i < 17; i++) {
      const a = 6 + i * 14.3;
      const h = 22 + ((i * 37) % 23);
      x.beginPath();
      x.moveTo(a - 3, 236);
      x.quadraticCurveTo(a, 236 - h, a + ((i % 3) - 1) * 9, 214 - h);
      x.quadraticCurveTo(a + 4, 236 - h, a + 4, 236);
      x.closePath();
      o(c[1], 1.4);
    }
    for (const [a, b, s, r] of [
      [36, 108, 1, -0.4],
      [204, 96, 1.15, 0.4],
      [46, 160, 0.7, 0.5],
      [200, 154, 0.75, -0.3],
    ]) {
      for (const k of [-1, 1]) {
        at(
          x,
          a,
          b,
          r,
          (q) => {
            q.beginPath();
            q.moveTo(0, -3);
            q.bezierCurveTo(8, -20, 24, -18, 21, -4);
            q.bezierCurveTo(18, 4, 12, 3, 11, 5);
            q.bezierCurveTo(16, 10, 12, 18, 7, 16);
            q.bezierCurveTo(3, 14, 1, 8, 0, 4);
            q.closePath();
            o(c[2], 1.6);
          },
          k * s,
          s,
        );
      }
    }
  },

  thorn: (x, o, c) => {
    for (const k of [-1, 1]) {
      at(
        x,
        120,
        0,
        0,
        (q) => {
          q.lineCap = 'round';
          for (const [col, lw] of [
            [INK, 12],
            ['#3a7a34', 7.5],
          ]) {
            q.strokeStyle = col;
            q.lineWidth = lw;
            q.beginPath();
            q.moveTo(8, 226);
            q.bezierCurveTo(70, 220, 118, 190, 96, 142);
            q.bezierCurveTo(82, 112, 112, 92, 92, 58);
            q.stroke();
          }
          for (const [a, b, r] of [
            [58, 212, -0.5],
            [94, 184, 0.9],
            [92, 132, 1.9],
            [98, 98, 0.8],
            [96, 160, -1.6],
            [28, 220, -0.3],
          ]) {
            at(q, a, b, r, (g) => {
              g.beginPath();
              g.moveTo(-5, 0);
              g.lineTo(0, -15);
              g.lineTo(5, 0);
              g.closePath();
              o(c[3], 1.5);
            });
          }
          for (const [a, b, r, s] of [
            [74, 196, 2.2, 1],
            [104, 166, 0.6, 1],
            [82, 116, -1.4, 0.9],
            [102, 76, 0.9, 0.9],
            [44, 206, 0.2, 0.9],
          ]) {
            at(
              q,
              a,
              b,
              r,
              (g) => {
                g.beginPath();
                g.moveTo(0, 0);
                g.bezierCurveTo(-12, -9, -9, -22, 0, -30);
                g.bezierCurveTo(9, -22, 12, -9, 0, 0);
                o(c[2], 1.7);
              },
              s,
              s,
            );
          }
        },
        k,
      );
    }
    for (const [a, b, r] of [
      [120, 212, 19],
      [34, 206, 13],
      [206, 206, 13],
    ]) {
      for (const [f, m] of [
        [1, '#a81e3a'],
        [0.66, '#d8405a'],
        [0.34, '#ff8a94'],
      ]) {
        x.beginPath();
        x.arc(a, b, r * f, 0, TAU);
        o(m, 1.8);
      }
    }
  },

  dawn: (x, o, c) => {
    for (let i = 0; i < 15; i++) {
      at(x, 120, 200, (i - 7) * 0.215, (q) => {
        q.beginPath();
        q.moveTo(-5, -84);
        q.lineTo(0, i % 2 ? -178 : -146);
        q.lineTo(5, -84);
        q.closePath();
        o(i % 2 ? '#ffd27a' : c[3], 1.5);
      });
    }
    const st = (y, a, w, m) => {
      x.beginPath();
      x.roundRect(a, y, w, 12, 6);
      o(m, 1.8);
    };
    st(150, -12, 66, c[3]);
    st(163, 10, 60, c[2]);
    st(146, 186, 70, c[3]);
    st(159, 172, 56, c[2]);
    x.beginPath();
    x.moveTo(-5, 236);
    x.lineTo(-5, 196);
    x.quadraticCurveTo(60, 172, 130, 200);
    x.quadraticCurveTo(190, 180, 246, 192);
    x.lineTo(246, 236);
    x.closePath();
    o('#7a2a54');
    x.beginPath();
    x.moveTo(-5, 236);
    x.lineTo(-5, 218);
    x.quadraticCurveTo(110, 194, 246, 216);
    x.lineTo(246, 236);
    x.closePath();
    o('#4e1a3e');
  },

  wick: (x, o, c) => {
    for (const [a, h, w] of [
      [26, 92, 22],
      [52, 58, 18],
      [214, 86, 22],
      [188, 52, 18],
      [82, 34, 16],
      [158, 30, 16],
      [120, 22, 18],
    ]) {
      x.beginPath();
      x.roundRect(a - w / 2, 232 - h, w, h + 8, 4);
      o('#f0dcb2');
      x.beginPath();
      x.moveTo(a - w / 2, 232 - h + 6);
      x.quadraticCurveTo(a - w / 4, 232 - h + 22, a, 232 - h + 8);
      x.quadraticCurveTo(a + w / 4, 232 - h + 16, a + w / 2, 232 - h + 5);
      x.lineTo(a + w / 2, 232 - h);
      x.lineTo(a - w / 2, 232 - h);
      x.closePath();
      o('#fff6de', 1.4);
      for (const [s, m] of [
        [1, c[2]],
        [0.55, c[3]],
      ]) {
        at(
          x,
          a,
          230 - h,
          0,
          (q) => {
            q.beginPath();
            q.moveTo(0, -30);
            q.bezierCurveTo(4, -18, 10, -14, 9, -6);
            q.bezierCurveTo(8, 2, -8, 2, -9, -6);
            q.bezierCurveTo(-10, -14, -3, -18, 0, -30);
            o(m, 1.6);
          },
          s,
          s,
        );
      }
    }
  },

  forge: (x, o, c) => {
    for (const k of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        x.beginPath();
        x.ellipse(120 + k * 95, 44 + i * 17, i % 2 ? 4 : 7, 11, 0, 0, TAU);
        x.ellipse(120 + k * 95, 44 + i * 17, i % 2 ? 1 : 3.4, 7, 0, 0, TAU, true);
        o('#8f8a94', 1.6);
      }
    }
    for (let i = 0; i < 12; i++) {
      at(x, 14 + i * 19.4, 232, 0, (q) => {
        q.beginPath();
        q.arc(0, 0, 15 + (i % 3) * 3, Math.PI, TAU);
        q.closePath();
        o(i % 2 ? '#c8421a' : '#7a2412', 1.8);
      });
    }
    x.beginPath();
    x.moveTo(52, 180);
    x.lineTo(172, 180);
    x.quadraticCurveTo(194, 182, 206, 190);
    x.quadraticCurveTo(176, 202, 152, 202);
    x.lineTo(148, 214);
    x.lineTo(166, 226);
    x.lineTo(166, 236);
    x.lineTo(74, 236);
    x.lineTo(74, 226);
    x.lineTo(92, 214);
    x.lineTo(88, 202);
    x.quadraticCurveTo(60, 200, 52, 180);
    x.closePath();
    o('#5a5764');
    x.beginPath();
    x.rect(62, 180, 108, 6);
    o('#b8b4bc', 1.4);
    for (const [a, b, s] of [
      [40, 158, 6],
      [62, 140, 4],
      [200, 160, 6],
      [184, 138, 4],
      [30, 196, 5],
      [214, 206, 5],
    ]) {
      at(x, a, b, 0.4, (q) => {
        q.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 ? s * 0.4 : s * 1.6;
          q.lineTo(Math.cos((i * TAU) / 8) * r, Math.sin((i * TAU) / 8) * r);
        }
        q.closePath();
        o(c[3], 1.2);
      });
    }
  },

  night: (x, o, c) => {
    const hill = (y, a, b, m) => {
      x.beginPath();
      x.moveTo(-5, 236);
      x.lineTo(-5, y);
      x.quadraticCurveTo(a, y - b, 246, y + 4);
      x.lineTo(246, 236);
      x.closePath();
      o(m);
    };
    hill(182, 60, 40, c[1]);
    hill(200, 190, 40, '#1f1a4c');
    x.beginPath();
    x.moveTo(92, 236);
    x.quadraticCurveTo(150, 208, 112, 194);
    x.quadraticCurveTo(96, 186, 120, 181);
    x.quadraticCurveTo(112, 188, 134, 196);
    x.quadraticCurveTo(176, 212, 148, 236);
    x.closePath();
    o('#cbb98e', 1.8);
    for (const [a, h] of [
      [34, 78],
      [208, 84],
    ]) {
      x.beginPath();
      x.rect(a - 3, 232 - h, 6, h + 8);
      o('#4a3a30');
      x.beginPath();
      x.rect(a - 9, 212 - h, 18, 22);
      o('#ffd27a');
      x.beginPath();
      x.moveTo(a - 13, 212 - h);
      x.lineTo(a, 200 - h);
      x.lineTo(a + 13, 212 - h);
      x.closePath();
      o('#6a4a34');
    }
  },
};

const scene = (k) => () => {
  const p = new Piece(FW, FH);
  const c = SKY[k];
  const cx = FW / 2;
  const cy = 116;
  return p.paint((x) => {
    const o = (m, w = 2.3) => {
      x.fillStyle = m;
      x.fill();
      x.strokeStyle = INK;
      x.lineWidth = w;
      x.lineJoin = 'round';
      x.stroke();
    };
    let g = x.createRadialGradient(cx, cy, 30, cx, cy, 165);
    g.addColorStop(0, c[2]);
    g.addColorStop(0.45, c[1]);
    g.addColorStop(1, c[0]);
    x.fillStyle = g;
    x.fillRect(0, 0, FW, FH);
    x.save();
    x.globalAlpha = 0.3;
    for (let i = 0; i < 28; i++) {
      at(x, cx, cy, (i / 28) * TAU, (q) => {
        q.fillStyle = i % 2 ? c[3] : c[0];
        q.beginPath();
        q.moveTo(-3, -62);
        q.lineTo(i % 2 ? -12 : -7, -190);
        q.lineTo(i % 2 ? 12 : 7, -190);
        q.lineTo(3, -62);
        q.fill();
      });
    }
    x.restore();
    for (let i = 0; i < 11; i++) {
      const a = H2(i, 3, k.length + k.charCodeAt(0)) * FW;
      const b = 34 + H2(i, 8, k.length * 3 + k.charCodeAt(1)) * 120;
      if (Math.hypot(a - cx, b - cy) < 80) continue;
      x.fillStyle = c[3];
      at(x, a, b, 0, (q) => {
        for (let j = 0; j < 4; j++) {
          at(q, 0, 0, (j * TAU) / 4, (r) => leaf(r, 0, 1, 0, i % 3 ? -4.5 : -8, 0.26));
        }
      });
    }
    MOTIF[k](x, o, c);
    x.beginPath();
    x.arc(cx, cy, 64, 0, TAU);
    g = x.createRadialGradient(cx, cy - 10, 6, cx, cy, 64);
    g.addColorStop(0, '#fffbe8');
    g.addColorStop(0.55, c[3]);
    g.addColorStop(1, c[2]);
    o(g, 2.6);
    x.strokeStyle = '#ffe2a0';
    x.lineWidth = 3;
    x.beginPath();
    x.arc(cx, cy, 59, 0, TAU);
    x.stroke();
    x.strokeStyle = INK;
    x.lineWidth = 1;
    x.beginPath();
    x.arc(cx, cy, 56.8, 0, TAU);
    x.stroke();
    x.fillStyle = INK;
    x.globalAlpha = 0.5;
    for (let i = 0; i < 24; i++) at(x, cx, cy, (i / 24) * TAU, (q) => leaf(q, 0, -54, 0, -45, 0.16));
  });
};

for (const k in SKY) P['scene-' + k] = scene(k);
P['scene-smithy'] = () => new Piece(...SMITHY, 4).paint((x) => smithy(x, at, H2));
/** tiling tooled leather */
P.leather = () => {
  const w = 256;
  const p = new Piece(w, w);
  const n = p.W;
  const h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n;
      const v = y / n;
      const [a, b] = worley(u, v, 46, 3);
      h[y * n + x] = sm(0, 0.32, b - a) * 1.5 + fbm(u, v, 6, 6, 4, 8) * 5;
    }
  }
  return p.pixels((X, Y) => {
    const x = (X * S) | 0;
    const y = (Y * S) | 0;
    const g = (i, j) => h[md(y + j, n) * n + md(x + i, n)];
    const df = 0.5 - ((g(1, 0) - g(-1, 0)) * L[0] + (g(0, 1) - g(0, -1)) * L[1]) * 0.42;
    const b = fbm(X / w, Y / w, 3, 3, 3, 60);
    const k = 0.62 + (df - 0.5) * 0.75 + (b - 0.5) * 0.5;
    return [84 * k, 45 * k, 38 * k, 1];
  });
};
/** menu pointer: a dagger, its point at 4, 4. Bright steel in a dark edge, so it reads on parchment and on night */
const dagger = () => {
  const p = new Piece(48, 48);
  const lay = (f) => (x) => at(x, 4, 4, -Math.PI / 4, f);
  const line = (l) => lay((x) => poly(x, [...l, ...l.map(([a, b]) => [-a, b]).reverse()]));
  return p
    .part(
      'leather',
      line([
        [2.6, 32],
        [2.2, 38],
        [2.8, 45],
      ]),
      { bevel: 2.4, ink: 1.4 },
    )
    .part(
      'steel',
      line([
        [0, 0],
        [5.4, 9.5],
        [4.6, 31],
      ]),
      { bevel: 5, amp: 1.1, flat: true, ink: 1.7, gain: 0.3 },
    )
    .part(
      'gold',
      line([
        [3, 29.4],
        [9.5, 28.2],
        [12.6, 30.4],
        [9.8, 33.6],
        [3, 34.2],
      ]),
      { bevel: 2.4, ink: 1.5 },
    )
    .part(
      'gold',
      lay((x) => dot(x, 0, 47.5, 4.4)),
      { bevel: 2.4, ink: 1.4 },
    )
    .part(
      'ruby',
      lay((x) => dot(x, 0, 47.5, 2.5)),
      { bevel: 2.4, ink: 0.7, shade: 0, gain: 0.12 },
    );
};
/** aiming mark: a brass ring, four spear points toward the middle, and a bright bead where the blow goes */
const reticle = () => {
  const p = new Piece(48, 48);
  const c = 24;
  const four4 = (f) => (x) => {
    for (let i = 0; i < 4; i++) at(x, c, c, (i * Math.PI) / 2, f);
  };
  return p
    .part(
      'gold',
      (x) => {
        x.beginPath();
        x.arc(c, c, 15.4, 0, TAU);
        x.arc(c, c, 12.6, 0, TAU, true);
        x.fill();
      },
      { bevel: 1.4, ink: 1.3 },
    )
    .part(
      'gold',
      four4((x) =>
        poly(x, [
          [0, -5.6],
          [4, -14],
          [2, -16.4],
          [0, -21.8],
          [-2, -16.4],
          [-4, -14],
        ]),
      ),
      {
        bevel: 4,
        flat: true,
        ink: 1.5,
        gain: 0.08,
      },
    )
    .part('bone', (x) => dot(x, c, c, 1.9), { bevel: 1.9, ink: 1.4, gain: 0.35 });
};
// each in two sizes: 2 is for screens with twice the pixels
P.cursor2 = dagger;
P.aim2 = reticle;
P.cursor = () => half(dagger());
P.aim = () => half(reticle());
const half = (p) => {
  const c = canvas(p.w, p.h);
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(p.c, 0, 0, p.w, p.h);
  p.c = c;
  return p;
};
P.stud = () => {
  const p = new Piece(28, 28);
  return p.part('gold', (x) => at(x, 14, 14, Math.PI / 4, (q) => ring(q, -8, -8, 16, 16, 3)), {
    bevel: 1.6,
    ink: 1.2,
  });
};

export async function bake(only) {
  const f = new FontFace(
    'Grenze Gotisch',
    'url(/node_modules/@fontsource/grenze-gotisch/files/grenze-gotisch-latin-700-normal.woff2)',
    { weight: '700' },
  );
  document.fonts.add(await f.load());
  const o = {};
  for (const [k, v] of Object.entries(P)) {
    if (window.PLATES && /^(cursor|aim|leather|leaf|gilt|scroll)/.test(k)) continue; // these are paper and tools, not prints
    if (!only || only.includes(k)) {
      const p = v();
      o[k] = {
        w: p.w,
        h: p.h,
        url: /^(cursor|aim)/.test(k) ? p.c.toDataURL('image/png') : p.url(k === 'leather' ? 0.8 : 0.9),
      };
    }
  }
  return o;
}

window.bake = bake;
export { dot, poly, vine, curl, leaf, at, TAU, SKY, MOTIF };
