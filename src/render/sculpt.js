// Organic modelling for bosses: capsules and ellipsoids are blended into one skin (signed distance field ->
// surface nets),
// painted by cavity and height, and weighted to up to four bones so joints bend instead of splitting.
// Hard parts (horns, plates, blades) use the normal Geo primitives on top.
import * as THREE from 'three';
import { Geo } from './geo.js';
import { rgb, clamp } from '../core/utils.js';

const NT = 32;
const tab = new Float32Array(NT * NT * NT);

{
  let a = 12345;
  for (let i = 0; i < tab.length; i++) {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    tab[i] = a / 4294967296;
  }
}

/** tiling value noise, 0..1 */
export function noise3(x, y, z) {
  const X = Math.floor(x);
  const Y = Math.floor(y);
  const Z = Math.floor(z);
  let u = x - X;
  let v = y - Y;
  let w = z - Z;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  w *= w * (3 - 2 * w);
  const g = (i, j, k) => tab[((Z + k) & 31) * 1024 + ((Y + j) & 31) * 32 + ((X + i) & 31)];
  const a = g(0, 0, 0) * (1 - u) + g(1, 0, 0) * u;
  const b = g(0, 1, 0) * (1 - u) + g(1, 1, 0) * u;
  const c = g(0, 0, 1) * (1 - u) + g(1, 0, 1) * u;
  const d = g(0, 1, 1) * (1 - u) + g(1, 1, 1) * u;
  return (a * (1 - v) + b * v) * (1 - w) + (c * (1 - v) + d * v) * w;
}

export class Sculpt extends Geo {
  constructor(bones) {
    super();
    this.names = Object.keys(bones);
    this.ix = {};
    this.bind = [];
    this.par = [];
    this.names.forEach((n, i) => {
      const [p, x, y, z] = bones[n];
      const q = p == null ? [0, 0, 0] : this.bind[this.ix[p]];
      this.ix[n] = i;
      this.par.push(p == null ? -1 : this.ix[p]);
      this.bind.push([q[0] + x, q[1] + y, q[2] + z]);
    });
    this.si = [];
    this.sw = [];
    this.parts = [];
    this.cur = null;
  }

  b(n) {
    this.bone = typeof n === 'string' ? this.ix[n] : n;
    if (this.bone === undefined) throw new Error('no bone ' + n);
    return this;
  }

  add(g, o = {}) {
    const k = this.count;
    super.add(g, o);
    const B = this.bind[o.bone ?? this.bone];
    for (let i = k; i < this.count; i++) {
      this.p[i * 3] += B[0];
      this.p[i * 3 + 1] += B[1];
      this.p[i * 3 + 2] += B[2];
      this.si.push(o.bone ?? this.bone, 0, 0, 0);
      this.sw.push(1, 0, 0, 0);
    }
    return this;
  }

  // ---- soft parts, in bone space. o: {c, c2 (creases, underside), glow, k (blend), s:[x,y,z] squash}
  cap3(a, b, r1, r2, o = {}) {
    const B = this.bind[this.bone];
    this.parts.push({
      a: [a[0] + B[0], a[1] + B[1], a[2] + B[2]],
      d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      r1,
      r2,
      s: o.s || null,
      sm: o.s ? Math.min(...o.s) : 1,
      k: o.k ?? 0.16,
      b: this.bone,
      c: rgb(o.c ?? this.col[0]),
      c2: rgb(o.c2 ?? this.col[1]),
      g: o.glow || 0,
      sub: !!o.sub,
    });
    return this;
  }

  ball(p, r, o = {}) {
    return this.cap3(p, p, r, r, o);
  }

  cut(a, b, r1, r2, o = {}) {
    return this.cap3(a, b, r1, r2, { ...o, sub: true });
  }

  paint(c, c2) {
    this.col = [c, c2];
    return this;
  }

  /**
   * mesh every soft part added since the last call as one body. o: {cell, rough (surface noise), freq, ribs,
   * soft (bone falloff)}
   */
  skin(o = {}) {
    const P = this.parts;
    this.parts = [];
    if (!P.length) return this;
    const cell = o.cell || 0.11;
    const rough = o.rough || 0;
    const fr = o.freq || 2.4;
    const pad = cell * 3 + rough;
    const soft = o.soft || 0.16;
    for (const p of P) {
      p.l2 = p.d[0] ** 2 + p.d[1] ** 2 + p.d[2] ** 2;
      p.R = Math.max(p.r1, p.r2) * (p.s ? Math.max(...p.s) : 1);
    }
    const lo = [1e9, 1e9, 1e9];
    const hi = [-1e9, -1e9, -1e9];
    for (const p of P) {
      if (!p.sub) {
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], p.a[i] - p.R, p.a[i] + p.d[i] - p.R);
          hi[i] = Math.max(hi[i], p.a[i] + p.R, p.a[i] + p.d[i] + p.R);
        }
      }
    }
    const N = [0, 1, 2].map((i) => {
      lo[i] -= pad;
      return (Math.ceil((hi[i] + pad - lo[i]) / cell / 8) || 1) * 8 + 1;
    });
    const [nx, ny, nz] = N;
    const F = new Float32Array(nx * ny * nz).fill(1);
    const id = (i, j, k) => (k * ny + j) * nx + i;
    const one = (p, x, y, z) => {
      let X = x - p.a[0];
      let Y = y - p.a[1];
      let Z = z - p.a[2];
      if (p.s) {
        X /= p.s[0];
        Y /= p.s[1];
        Z /= p.s[2];
      }
      const t = p.l2 ? clamp((X * p.d[0] + Y * p.d[1] + Z * p.d[2]) / p.l2, 0, 1) : 0;
      X -= p.d[0] * t;
      Y -= p.d[1] * t;
      Z -= p.d[2] * t;
      return (Math.sqrt(X * X + Y * Y + Z * Z) - (p.r1 + (p.r2 - p.r1) * t)) * p.sm;
    };
    const all = (L, x, y, z) => {
      let d = 1e9;
      for (const p of L) {
        if (!p.sub) {
          const q = one(p, x, y, z);
          const h = Math.max(p.k - Math.abs(d - q), 0) / p.k;
          d = Math.min(d, q) - h * h * p.k * 0.25;
        }
      }
      for (const p of L) {
        if (p.sub) {
          const q = -one(p, x, y, z);
          const h = Math.max(p.k - Math.abs(d - q), 0) / p.k;
          d = Math.max(d, q) + h * h * p.k * 0.25;
        }
      }
      if (rough) {
        d +=
          (noise3(x * fr + 9, y * fr, z * fr) - 0.5) * rough +
          (noise3(x * fr * 2.3, y * fr * 2.3 + 5, z * fr * 2.3) - 0.5) * rough * 0.45;
      }
      return d;
    };
    const bx = (nx - 1) / 8;
    const by = (ny - 1) / 8;
    const bz = (nz - 1) / 8;
    const lists = new Array(bx * by * bz);
    const rb = 8 * cell * 0.87 + cell;
    for (let c = 0; c < bz; c++) {
      for (let b = 0; b < by; b++) {
        for (let a = 0; a < bx; a++) {
          const X = lo[0] + (a * 8 + 4) * cell;
          const Y = lo[1] + (b * 8 + 4) * cell;
          const Z = lo[2] + (c * 8 + 4) * cell;
          const L = P.filter((p) => one(p, X, Y, Z) < rb + p.k + rough);
          const m = L.some((p) => !p.sub) ? all(L, X, Y, Z) : 1e9;
          const ul = P.reduce((q, p) => (p.sub ? q : Math.min(q, one(p, X, Y, Z))), 1e9);
          const ei = a === bx - 1 ? 8 : 7;
          const ej = b === by - 1 ? 8 : 7;
          const ek = c === bz - 1 ? 8 : 7;
          const flat = m > 1e8 || ul > rb + rough ? Math.min(ul, 1) : null;
          if (flat === null) lists[(c * by + b) * bx + a] = L;
          for (let k = 0; k <= ek; k++) {
            for (let j = 0; j <= ej; j++) {
              for (let i = 0; i <= ei; i++) {
                F[id(a * 8 + i, b * 8 + j, c * 8 + k)] =
                  flat ?? all(L, X + (i - 4) * cell, Y + (j - 4) * cell, Z + (k - 4) * cell);
              }
            }
          }
        }
      }
    }
    const V = new Int32Array(nx * ny * nz).fill(-1);
    const look = (x, y, z) => {
      const i = clamp(Math.round((x - lo[0]) / cell), 0, nx - 1);
      const j = clamp(Math.round((y - lo[1]) / cell), 0, ny - 1);
      const k = clamp(Math.round((z - lo[2]) / cell), 0, nz - 1);
      return F[id(i, j, k)];
    };
    const E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    const v8 = new Float32Array(8);
    const rel = (a, b) => a === b || this.par[a] === b || this.par[b] === a || (o.sib && this.par[a] === this.par[b]);
    const w = [];
    const big = Math.max(hi[0] - lo[0], hi[1] - lo[1]);
    for (let k = 0; k < nz - 1; k++) {
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          let s = 0;
          for (let q = 0; q < 8; q++) {
            v8[q] = F[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
            if (v8[q] < 0) s++;
          }
          if (!s || s === 8) continue;
          let x = 0;
          let y = 0;
          let z = 0;
          let n = 0;
          for (const [a, b] of E) {
            if (v8[a] < 0 !== v8[b] < 0) {
              const t = v8[a] / (v8[a] - v8[b]);
              x += (a & 1) + ((b & 1) - (a & 1)) * t;
              y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
              z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
              n++;
            }
          }
          x = lo[0] + (i + x / n) * cell;
          y = lo[1] + (j + y / n) * cell;
          z = lo[2] + (k + z / n) * cell;
          const L = lists[((k >> 3) * by + (j >> 3)) * bx + (i >> 3)] || P;
          const e = cell * 0.6;
          let gx = all(L, x + e, y, z) - all(L, x - e, y, z);
          let gy = all(L, x, y + e, z) - all(L, x, y - e, z);
          let gz = all(L, x, y, z + e) - all(L, x, y, z - e);
          const gl = Math.hypot(gx, gy, gz) || 1;
          gx /= gl;
          gy /= gl;
          gz /= gl;
          // paint: crease shade from the field itself, dry-brushed edges, darker underside
          let ao = 0;
          for (const [h, m] of [
            [cell * 2.2, 0.55],
            [cell * 4.5, 0.4],
            [cell * 9, 0.3],
          ]) {
            ao += m * clamp((h - look(x + gx * h, y + gy * h, z + gz * h)) / h, 0, 1);
          }
          const h2 = cell * 2;
          const cu =
            (look(x + h2, y, z) +
              look(x - h2, y, z) +
              look(x, y + h2, z) +
              look(x, y - h2, z) +
              look(x, y, z + h2) +
              look(x, y, z - h2) -
              6 * look(x, y, z)) /
            (h2 * h2);
          let mn = 1e9;
          let mb = 0;
          w.length = 0;
          for (const p of L) {
            if (p.sub) continue;
            const q = one(p, x, y, z);
            w.push([p, q]);
            if (q < mn) {
              mn = q;
              mb = p.b;
            }
          }
          let cw = 0;
          let r = 0;
          let g = 0;
          let bl = 0;
          let r2 = 0;
          let g2 = 0;
          let b2 = 0;
          let gw = 0;
          const bw = new Map();
          for (const [p, q] of w) {
            const a = Math.exp(-(q - mn) / 0.05);
            cw += a;
            r += p.c[0] * a;
            g += p.c[1] * a;
            bl += p.c[2] * a;
            r2 += p.c2[0] * a;
            g2 += p.c2[1] * a;
            b2 += p.c2[2] * a;
            gw += p.g * a;
            if (rel(p.b, mb)) bw.set(p.b, (bw.get(p.b) || 0) + Math.exp(-(q - mn) / soft));
          }
          const nn = noise3(x * 1.7, y * 1.7, z * 1.7);
          const f = clamp(
            0.92 - ao * 0.95 - Math.max(0, -gy) * 0.35 + (nn - 0.5) * 0.35 + clamp(cu * 0.035, -0.3, 0.22),
            0,
            1.25,
          );
          const lit = 0.62 + 0.42 * clamp((y - lo[1]) / Math.max(big, 1), 0, 1) + clamp(cu * 0.03, -0.18, 0.3);
          V[id(i, j, k)] = this.count++;
          this.p.push(x, y, z);
          this.n.push(gx, gy, gz);
          this.sn.push(gx, gy, gz);
          this.c.push(
            ((r2 + (r - r2) * f) / cw) * lit,
            ((g2 + (g - g2) * f) / cw) * lit,
            ((b2 + (bl - b2) * f) / cw) * lit,
          );
          this.a.push(gw / cw, mb);
          const T = [...bw].sort((a, b) => b[1] - a[1]).slice(0, 4);
          const tw = T.reduce((a, b) => a + b[1], 0);
          for (let q = 0; q < 4; q++) {
            this.si.push(T[q]?.[0] ?? 0);
            this.sw.push(T[q] ? T[q][1] / tw : 0);
          }
        }
      }
    }
    const quad = (a, b, c, d, f) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      f ? this.i.push(a, b, c, a, c, d) : this.i.push(a, c, b, a, d, c);
    };
    for (let k = 1; k < nz - 1; k++) {
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1; i < nx - 1; i++) {
          const s = F[id(i, j, k)] < 0;
          if (s !== F[id(i + 1, j, k)] < 0) {
            quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], s);
          }
          if (s !== F[id(i, j + 1, k)] < 0) {
            quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], s);
          }
          if (s !== F[id(i, j, k + 1)] < 0) {
            quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], s);
          }
        }
      }
    }
    return this;
  }

  /** smooth-weighted tube through the bind positions of a bone chain, plus an end point in the last bone's space */
  rope(names, end, radii, o = {}, seg = 5, rs = 8) {
    const pts = names.map((n) => this.bind[this.ix[n]]);
    const l = pts[pts.length - 1];
    pts.push([l[0] + end[0], l[1] + end[1], l[2] + end[2]]);
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const n = (pts.length - 1) * seg;
    const base = this.count;
    const c = rgb(o.c);
    const c2 = rgb(o.c2 ?? o.c);
    const T = new THREE.Vector3();
    const C = new THREE.Vector3();
    const U = new THREE.Vector3();
    const W = new THREE.Vector3();
    const rAt = (f) => {
      const q = f * (radii.length - 1);
      const i = Math.min(radii.length - 2, q | 0);
      return radii[i] + (radii[i + 1] - radii[i]) * (q - i);
    };
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const u = f * (pts.length - 1);
      const s = Math.min(pts.length - 2, u | 0);
      const fr = u - s;
      cv.getPoint(f, C);
      cv.getTangent(f, T);
      U.set(1, 0, 0);
      if (Math.abs(T.x) > 0.9) U.set(0, 0, 1);
      W.crossVectors(T, U).normalize();
      U.crossVectors(W, T).normalize();
      const r = rAt(f) * (o.ring ? 1 + (i % 2) * o.ring : 1);
      const b0 = this.ix[names[s]];
      const b1 = this.ix[names[Math.max(0, s - 1)]];
      const wa = clamp(0.5 + fr * 1.4, 0, 1);
      for (let j = 0; j < rs; j++) {
        const a = (j / rs) * 6.2832;
        const x = Math.cos(a);
        const y = Math.sin(a);
        const nx = U.x * x + W.x * y;
        const ny = U.y * x + W.y * y;
        const nz = U.z * x + W.z * y;
        const k =
          clamp(0.5 + (o.belly ? -(nx * o.belly[0] + ny * o.belly[1] + nz * o.belly[2]) : ny) * 0.6, 0, 1) *
          (o.ring && !(i % 2) ? 0.7 : 1);
        this.p.push(C.x + nx * r, C.y + ny * r, C.z + nz * r);
        this.n.push(nx, ny, nz);
        this.sn.push(nx, ny, nz);
        this.c.push(c2[0] + (c[0] - c2[0]) * k, c2[1] + (c[1] - c2[1]) * k, c2[2] + (c[2] - c2[2]) * k);
        this.a.push(o.glow || 0, b0);
        this.si.push(b0, b1, 0, 0);
        this.sw.push(wa, 1 - wa, 0, 0);
        this.count++;
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < rs; j++) {
        const a = base + i * rs + j;
        const b = base + i * rs + ((j + 1) % rs);
        const c0 = a + rs;
        const d = b + rs;
        this.i.push(a, b, d, a, d, c0);
      }
    }
    return this;
  }

  /** skin stretched between bones. rows: lists of [bone, [x,y,z]] of equal length; both faces are drawn */
  web(rows, o = {}) {
    const c = rgb(o.c);
    const c2 = rgb(o.c2 ?? o.c);
    const W = rows.map((r) =>
      r.map(([n, q]) => {
        const b = this.ix[n];
        const B = this.bind[b];
        return { b, v: new THREE.Vector3(q[0] + B[0], q[1] + B[1], q[2] + B[2]) };
      }),
    );
    const m = rows[0].length;
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (const f of [1, -1]) {
      const base = this.count;
      W.forEach((r, i) =>
        r.forEach((p, j) => {
          a.subVectors((W[i + 1] || r)[j].v, (W[i + 1] ? r : W[i - 1])[j].v);
          b.subVectors((r[j + 1] || p).v, (r[j + 1] ? p : r[j - 1]).v);
          a.cross(b).normalize().multiplyScalar(f);
          const k = (o.fade ? j / (m - 1) : i % 2 ? 0.55 : 1) * (f > 0 ? 1 : 0.8);
          const t = o.t ?? 0.03;
          this.p.push(p.v.x + a.x * t, p.v.y + a.y * t, p.v.z + a.z * t);
          this.n.push(a.x, a.y, a.z);
          this.sn.push(a.x, a.y, a.z);
          this.c.push(c2[0] + (c[0] - c2[0]) * k, c2[1] + (c[1] - c2[1]) * k, c2[2] + (c[2] - c2[2]) * k);
          this.a.push(o.glow || 0, p.b);
          this.si.push(p.b, 0, 0, 0);
          this.sw.push(1, 0, 0, 0);
          this.count++;
        }),
      );
      for (let i = 0; i < W.length - 1; i++) {
        for (let j = 0; j < m - 1; j++) {
          const q = base + i * m + j;
          const r = q + 1;
          const s = q + m;
          const t = s + 1;
          f > 0 ? this.i.push(q, s, t, q, t, r) : this.i.push(q, t, s, q, r, t);
        }
      }
    }
    return this;
  }

  mir(f) {
    f('L', 1);
    f('R', -1);
    return this;
  }

  build() {
    const g = super.build();
    g.setAttribute('si', new THREE.BufferAttribute(new Uint8Array(this.si), 4));
    g.setAttribute('sw', new THREE.BufferAttribute(new Float32Array(this.sw), 4));
    if (this.count > 65535) g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1));
    return g;
  }
}

/** boss model: bones + build function */
export const model = (bones, f, more = {}) => ({
  bones,
  smooth: true,
  outline: 0.055,
  ...more,

  geo: () => {
    const S = new Sculpt(bones);
    f(S);
    return S.build();
  },
});
