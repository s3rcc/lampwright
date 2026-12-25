// The arsenal: eight weapons, three forms each, every form with its own silhouette.
// A weapon hangs from the wrist and points along +z, blades lie flat in x, fists point down the arm (-y).
// Budget: 450 triangles for everything Maren holds. It is a hundred pixels long on screen and drawn three
// times (body, ink, shadow),
// so shape goes into the outline: rings have three sides, beads are octahedra, and faces nobody can see are left out.
import * as THREE from 'three';
import { TAU } from '../core/utils.js';

const GOLD = 0xffc65a;
const BRASS = 0xc08a3a;
const BRONZE = 0x7a4e20;
const STEEL = 0xcfd9ee;
const STEEL2 = 0x6f7a9a;
const IRON = 0x565a72;
const DARK = 0x2a2838;
const LEA = 0x6a3c2a;
const LEA2 = 0x38201a;
const WOOD = 0x8a5632;
const WOOD2 = 0x4a2a1a;
const BONE = 0xeadcbc;
const SILVER = 0xdfe6f6;
const S = Math.sin;
const K = Math.cos;
const H = Math.PI / 2;
const FWD = [H, 0, 0];

/** the same words as Geo, spoken cheaply */
export const lite = (g) => ({
  b: (b) => g.b(b),
  add: (q, o) => g.add(q, o),
  box: (w, h, d, o) => g.box(w, h, d, o),
  oct: (r, o) => g.oct(r, o),

  sph: (r, o) => {
    const z = Array.isArray(o.s) ? Math.max(...o.s) * r : r;
    return z < 0.075 ? g.oct(r * 1.12, o) : z < 0.16 ? g.ico(r * 1.06, o) : g.add(new THREE.SphereGeometry(r, 7, 5), o);
  },

  cyl: (a, b, h, o, seg = 6) =>
    g.add(new THREE.CylinderGeometry(a, b, h, Math.min(seg, a < 0.02 ? 3 : a < 0.07 ? 5 : 8), 1, !o.cap), o),
  cone: (r, h, o, seg = 4) => g.add(new THREE.ConeGeometry(r, h, Math.min(seg, r < 0.06 ? 3 : 6), 1, true), o),
  tor: (r, t, o, seg = 8) => g.add(new THREE.TorusGeometry(r, t * 1.15, 3, Math.min(seg, r < 0.1 ? 5 : 9)), o),
  lathe: (p, o, seg = 7) => g.lathe(p, o, Math.min(seg, 8)),
  ext: (p, d, o) => g.ext(p, d, o),

  /** three-sided tube that narrows to r2 */
  tube: (p, r, o, seg = 4, r2 = r) => {
    const cv = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)));
    const t = new THREE.TubeGeometry(cv, seg, 1, 3, false);
    const a = t.attributes.position;
    const c = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      cv.getPointAt(i / seg, c);
      const q = (r + (r2 - r) * (i / seg)) * 1.12;
      for (let j = 0; j < 4; j++) {
        const k = i * 4 + j;
        a.setXYZ(k, c.x + (a.getX(k) - c.x) * q, c.y + (a.getY(k) - c.y) * q, c.z + (a.getZ(k) - c.z) * q);
      }
    }
    return g.add(t, o);
  },
});

/**
 * a forged blade: stations [along, left, right, thickness, ridge 0-1]; four faces meet on a ridge so light
 * always finds an edge
 */
export function blade(g, st, o) {
  const v = [];
  const T = (...p) => p.forEach((q) => v.push(...q));
  const n = st.length - 1;
  const P = st.map(([y, l, r, t = 0.03, m = 0.5]) => ({
    L: [l, y, 0],
    R: [r, y, 0],
    F: [l + (r - l) * m, y, t],
    B: [l + (r - l) * m, y, -t],
  }));
  for (let i = 0; i < n; i++) {
    const a = P[i];
    const b = P[i + 1];
    for (const [p, q] of [
      ['L', 'F'],
      ['F', 'R'],
      ['R', 'B'],
      ['B', 'L'],
    ]) {
      T(a[p], a[q], b[q], a[p], b[q], b[p]);
    }
  }
  const a = P[0];
  const b = P[n];
  T(a.L, a.B, a.R, a.L, a.R, a.F, b.L, b.F, b.R, b.L, b.R, b.B);
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3));
  G.computeVertexNormals();
  return g.add(G, { r: FWD, ...o });
}

/** flat shape cut from plate, x across and z along the weapon */
export const plate = (g, pts, d, o) => g.ext(pts, d, { r: FWD, ...o });
export const band = (g, r, z, w, c = GOLD, seg = 10) => g.cyl(r, r, w, { c, p: [0, 0, z], r: FWD }, seg);

export const wrap = (g, r, z0, z1, n, c) => {
  for (let i = 0; i < n; i++) {
    g.cyl(
      r + 0.006,
      r + 0.006,
      ((z1 - z0) / n) * 0.5,
      { c, p: [0, 0, z0 + ((i + 0.5) / n) * (z1 - z0)], r: [H + 0.12, 0, 0] },
      5,
    );
  }
};

const helix = (r, z0, z1, turns, n = 40, a0 = 0, r1 = r) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const a = a0 + t * turns * TAU;
    const q = r + (r1 - r) * t;
    return [S(a) * q, K(a) * q, z0 + (z1 - z0) * t];
  });

const crescent = (R, r, off, n = 14, a0 = 0.55) => {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (i / n) * (TAU - a0 * 2);
    p.push([S(a) * R, K(a) * R]);
  }
  const e0 = Math.atan2(S(a0) * R, K(a0) * R - off);
  const rr = Math.hypot(S(a0) * R, K(a0) * R - off);
  for (let i = n - 1; i > 0; i--) {
    const a = e0 + (i / n) * (TAU - e0 * 2);
    p.push([S(a) * rr * (r || 1), off + K(a) * rr * (r || 1)]);
  }
  return p;
};

export const each = (n, f, a0 = 0) => {
  for (let i = 0; i < n; i++) f(a0 + (i / n) * TAU, i);
};

// ------------------------------------------------------------ WICKSTAFF
const shaft = (g, c, c2, z0 = -0.75, z1 = 1.35, r = 0.036) => {
  const m = (z0 + z1) / 2;
  g.cyl(r, r * 0.8, z1 - z0, { c, c2, p: [0, 0, m], r: FWD }, 7);
  g.cone(0.055, 0.2, { c: GOLD, p: [0, 0, z0 - 0.08], r: [-H, 0, 0] }, 6);
  band(g, 0.055, z0 + 0.04, 0.07);
  wrap(g, 0.043, -0.16, 0.2, 2, LEA);
};

const staff = {
  // a street lamp for a street that is gone: caged flame under a peaked roof
  base(g, c) {
    shaft(g, WOOD, WOOD2);
    for (const z of [0.42, 0.86]) g.sph(0.058, { c: WOOD, c2: WOOD2, p: [0, 0, z], s: [1, 1, 1.5] }, 7);
    g.lathe(
      [
        [0.03, -0.12],
        [0.1, -0.03],
        [0.17, 0],
        [0.17, 0.05],
        [0.05, 0.07],
      ],
      { c: GOLD, c2: BRONZE, p: [0, 0, 1.36], r: FWD },
      8,
    );
    g.sph(0.125, { c, glow: 1.5, p: [0, 0, 1.6], s: [1, 1, 1.45] }, 10);
    g.oct(0.07, { c: 0xfff0c0, glow: 2.4, p: [0, 0, 1.6], s: [1, 1, 2] });
    each(
      4,
      (a) => {
        g.tube(
          [
            [S(a) * 0.15, K(a) * 0.15, 1.4],
            [S(a) * 0.2, K(a) * 0.2, 1.58],
            [S(a) * 0.15, K(a) * 0.15, 1.79],
          ],
          0.02,
          { c: GOLD },
          2,
        );
      },
      0.785,
    );
    g.tor(0.195, 0.014, { c: BRASS, p: [0, 0, 1.6] }, 14);
    g.cone(0.25, 0.2, { c: GOLD, c2: BRONZE, p: [0, 0, 1.88], r: FWD }, 6);
    g.sph(0.045, { c: GOLD, p: [0, 0, 1.99] }, 6);
    g.cone(0.028, 0.24, { c: GOLD, p: [0, 0, 2.12], r: FWD }, 5);
    for (const s of [-1, 1]) {
      g.tube(
        [
          [0, 0, 1.18],
          [s * 0.18, 0, 1.2],
          [s * 0.27, 0, 1.36],
          [s * 0.2, 0, 1.44],
        ],
        0.022,
        { c: GOLD },
        4,
        0.01,
      );
    }
  },

  // silver crescent cupping a pearl
  moon(g, c) {
    shaft(g, SILVER, 0x5a648c);
    g.tube(helix(0.045, 0.3, 1.25, 1.6, 12), 0.014, { c: 0x8a96c0 }, 9);
    g.lathe(
      [
        [0.03, -0.1],
        [0.09, 0],
        [0.05, 0.08],
      ],
      { c: SILVER, c2: 0x5a648c, p: [0, 0, 1.3], r: FWD },
      8,
    );
    plate(g, crescent(0.36, 1, 0.13, 9), 0.07, { c: 0xf4f6ff, c2: 0x8a98d0, p: [0, 0, 1.72] });
    g.sph(0.14, { c, glow: 1.5, p: [0, 0, 1.84] }, 12);
    g.tor(0.2, 0.01, { c: GOLD, p: [0, 0, 1.84], r: [0.9, 0.4, 0] }, 16);
    for (const s of [-1, 1]) {
      g.cyl(0.006, 0.006, 0.2, { c: SILVER, p: [s * 0.35, 0, 1.52], r: FWD }, 4);
      g.oct(0.045, { c, glow: 1.8, p: [s * 0.35, 0, 1.4], s: [0.8, 0.8, 1.5] });
    }
    g.oct(0.05, { c: 0xffffff, glow: 1.6, p: [0, 0, 1.45] });
  },

  // iron prongs, copper windings, lightning held between them
  coil(g, c) {
    shaft(g, 0x4a4c62, DARK);
    for (let i = 0; i < 4; i++) {
      g.tor(0.09 + i * 0.013, 0.022, { c: 0xe08a4a, c2: 0x8a4a20, p: [0, 0, 0.78 + i * 0.14], r: [0.2, 0, 0] }, 6);
    }
    g.cyl(0.13, 0.08, 0.12, { c: BRASS, c2: BRONZE, p: [0, 0, 1.38], r: FWD }, 8);
    each(
      3,
      (a) => {
        g.tube(
          [
            [S(a) * 0.08, K(a) * 0.08, 1.4],
            [S(a) * 0.26, K(a) * 0.26, 1.55],
            [S(a) * 0.27, K(a) * 0.27, 1.8],
            [S(a) * 0.1, K(a) * 0.1, 2.06],
          ],
          0.036,
          { c: 0x7a7e98, c2: DARK },
          4,
          0.012,
        );
        g.sph(0.042, { c, glow: 1.4, p: [S(a) * 0.275, K(a) * 0.275, 1.7] }, 6);
      },
      H,
    );
    plate(
      g,
      [
        [0.05, 0.3],
        [-0.13, -0.02],
        [-0.015, -0.01],
        [-0.07, -0.28],
        [0.13, 0.05],
        [0.02, 0.05],
      ],
      0.07,
      { c: 0xfff6c0, c2: c, glow: 1.9, p: [0, 0, 1.76] },
    );
    g.oct(0.09, { c, glow: 1.6, p: [0, 0, 1.76] });
  },
};

// ------------------------------------------------------------ TWIN SNUFFERS
const haft = (g, c, l = 0.24) => {
  g.cyl(0.034, 0.03, l, { c, c2: LEA2, p: [0, 0, -0.02], r: FWD }, 7);
  wrap(g, 0.036, -0.11, 0.08, 1, BRASS);
};

const daggers = {
  // two halves of one great pair of wick shears
  base(g, c, s) {
    haft(g, LEA);
    g.tor(0.085, 0.022, { c: GOLD, p: [0, 0, -0.22], r: [H, 0, 0] }, 12);
    plate(
      g,
      [
        [-0.15, -0.03],
        [-0.17, 0.05],
        [0, 0.03],
        [0.14, 0.09],
        [0.12, -0.02],
        [0, -0.04],
      ].map((p) => [p[0] * s, p[1]]),
      0.06,
      { c: GOLD, c2: BRONZE, p: [0, 0, 0.13] },
    );
    blade(
      g,
      [
        [0, -0.07, 0.07, 0.03],
        [0.12, -0.05, 0.1, 0.035, 0.35],
        [0.34, -0.04, 0.13, 0.034, 0.3],
        [0.58, 0.0, 0.12, 0.026, 0.3],
        [0.86, 0.1, 0.105, 0.006],
      ].map(([y, l, r, t, m = 0.5]) => (s > 0 ? [y, l, r, t, m] : [y, -r, -l, t, 1 - m])),
      { c: 0xd4dcf0, c2: 0x5a6486, p: [0, 0, 0.15] },
    );
    g.box(0.02, 0.36, 0.076, { c, glow: 1.3, p: [s * 0.012, 0, 0.42], r: [H, 0, s * 0.03] });
    g.sph(0.04, { c, glow: 1.4, p: [0, 0, 0.14] }, 8);
  },

  // wavy kris blades biting out of a serpent's jaw
  viper(g, c, s) {
    haft(g, 0x2f5a30);
    g.sph(0.055, { c: BRASS, p: [0, 0, -0.17] }, 7);
    g.tube(helix(0.05, -0.12, 0.1, 1.2, 8), 0.02, { c: 0x5a9a3a }, 6);
    g.sph(0.1, { c: 0x6ab040, c2: 0x2f5a30, p: [0, 0, 0.15], s: [1.15, 0.75, 1] }, 9);
    for (const k of [-1, 1]) {
      g.cone(0.022, 0.13, { c: BONE, p: [k * 0.075, 0, 0.26], r: [H, 0, 0] }, 5);
      g.sph(0.022, { c: 0xffe040, glow: 1.8, p: [k * 0.065, 0.055, 0.17] }, 5);
    }
    const w = (t) => S(t * 11) * 0.055 * (1 - t * 0.4) * s;
    const st = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      const x = w(t);
      const b = 0.075 * (1 - t * t * 0.96);
      st.push([t * 0.74, x - b, x + b, 0.03 * (1 - t * 0.8)]);
    }
    blade(g, st, { c: 0xc2dcb4, c2: 0x34603c, p: [0, 0, 0.18] });
    g.tube(
      Array.from({ length: 5 }, (_, i) => {
        const t = 0.05 + i * 0.17;
        return [w(t), 0, 0.18 + t * 0.74];
      }),
      0.036,
      { c, glow: 1.3 },
      5,
      0.012,
    );
  },

  // broad leaves of frozen fog between silver wings
  mist(g, c, s) {
    haft(g, 0x3a5a7a);
    g.oct(0.06, { c, glow: 1.4, p: [0, 0, -0.19], s: [1, 1, 1.5] });
    for (const k of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        plate(
          g,
          [
            [0, 0],
            [k * (0.24 - i * 0.05), -0.09 + i * 0.06],
            [k * (0.2 - i * 0.05), 0.0 + i * 0.06],
            [0, 0.07],
          ],
          0.035,
          { c: SILVER, c2: 0x8aa8c8, p: [0, 0, 0.1 + i * 0.03] },
        );
      }
    }
    blade(
      g,
      [
        [0, -0.045, 0.045, 0.03],
        [0.2, -0.13, 0.13, 0.04],
        [0.36, -0.12, 0.12, 0.038],
        [0.6, -0.065, 0.065, 0.026],
        [0.82, -0.004, 0.004, 0.004],
      ],
      { c: 0xc4ecfa, c2: 0x3a86b4, glow: 0.2, p: [0, 0, 0.16] },
    );
    blade(
      g,
      [
        [0, -0.02, 0.02, 0.05],
        [0.25, -0.045, 0.045, 0.056],
        [0.55, -0.004, 0.004, 0.03],
      ],
      { c: 0xffffff, c2: c, glow: 1.3, p: [0, 0, 0.2] },
    );
    void s;
  },
};

// ------------------------------------------------------------ GLOAMCLEAVER
const grip = (g, c) => {
  g.cyl(0.046, 0.042, 1.0, { c, c2: LEA2, p: [0, 0, -0.08], r: FWD }, 8);
  wrap(g, 0.05, -0.5, 0.36, 4, 0x7a4c34);
};

const cleaver = {
  // gravedigger's cleaver: notched slab, a skull where hand meets iron
  base(g, c) {
    grip(g, LEA);
    g.sph(0.1, { c: IRON, c2: DARK, p: [0, 0, -0.64] }, 8);
    g.tor(0.07, 0.02, { c: IRON, p: [0, 0, -0.78], r: [H, 0, 0] }, 10);
    g.box(0.62, 0.15, 0.17, { c: 0x6a6e88, c2: DARK, p: [0.02, 0, 0.44], r: FWD, t: [0.86, 1] });
    for (const k of [-1, 1]) {
      g.cone(0.07, 0.2, { c: IRON, p: [0.02 + k * 0.38, 0, 0.44], r: [0, 0, -k * H] }, 5);
    }
    blade(
      g,
      [
        [0, -0.2, 0.26, 0.06, 0.28],
        [0.3, -0.22, 0.42, 0.065, 0.26],
        [0.85, -0.23, 0.54, 0.06, 0.26],
        [1.3, -0.2, 0.56, 0.05, 0.28],
        [1.42, -0.06, 0.5, 0.04, 0.3],
        [1.64, 0.22, 0.3, 0.012],
      ],
      { c: 0xb8c2de, c2: 0x3c405c, p: [0, 0, 0.5] },
    );
    for (const [z, r] of [
      [0.95, 0.09],
      [1.22, 0.065],
      [1.44, 0.045],
    ]) {
      g.cyl(r, r, 0.16, { cap: 1, c, glow: 1.3, p: [0.02, 0, z] }, 6);
    }
    for (const [x, z] of [
      [0.52, 1.02],
      [0.56, 1.28],
    ]) {
      g.cone(0.05, 0.12, { c: DARK, p: [x, 0, z], r: [0, 0, H] }, 4);
    }
    plate(
      g,
      [
        [-0.29, 0],
        [-0.2, -0.05],
        [-0.2, 0.9],
        [-0.27, 0.82],
      ],
      0.13,
      { c: DARK, p: [0, 0, 0.62] },
    );
    for (const y of [-1, 1]) {
      g.box(0.25, 0.1, 0.22, { c: BONE, c2: 0xc8b088, p: [0.02, y * 0.11, 0.48], t: [0.8, 0.8] });
      g.box(0.15, 0.09, 0.1, { c: BONE, c2: 0xa08860, p: [0.02, y * 0.11, 0.33] });
      for (const k of [-1, 1]) g.oct(0.045, { c, glow: 1.6, p: [0.02 + k * 0.062, y * 0.16, 0.47] });
    }
  },

  // half sword, half tower shield
  bulwark(g, c) {
    grip(g, 0x2f3c6a);
    g.oct(0.11, { c: GOLD, p: [0, 0, -0.65] });
    plate(
      g,
      [
        [-0.42, 0.06],
        [-0.46, 0.16],
        [0, 0.08],
        [0.46, 0.16],
        [0.42, 0.06],
        [0, -0.08],
      ],
      0.15,
      { c: GOLD, c2: BRONZE, p: [0, 0, 0.4] },
    );
    const o = [
      [-0.34, 0.02],
      [0.34, 0.02],
      [0.44, 0.35],
      [0.44, 0.95],
      [0, 1.5],
      [-0.44, 0.95],
      [-0.44, 0.35],
    ];
    plate(g, o, 0.09, { c: GOLD, c2: BRONZE, p: [0, 0, 0.48] });
    plate(
      g,
      o.map(([x, y]) => [x * 0.82, 0.09 + (y - 0.09) * 0.9]),
      0.13,
      { c: 0x4a68b8, c2: 0x202c5c, p: [0, 0, 0.48] },
    );
    blade(
      g,
      [
        [0.02, -0.05, 0.05, 0.1],
        [1.2, -0.05, 0.05, 0.1],
        [1.72, -0.004, 0.004, 0.02],
      ],
      { c: 0xf4f6ff, c2: STEEL2, p: [0, 0, 0.5] },
    );
    g.box(0.52, 0.17, 0.09, { c: SILVER, p: [0, 0, 1.12] });
    each(8, (a) =>
      g.cone(0.035, 0.17, { c: GOLD, p: [S(a) * 0.17, 0, 1.12 + K(a) * 0.17], r: [H, 0, -a], s: [1, 1, 1] }, 4),
    );
    g.sph(0.115, { c, glow: 1.2, p: [0, 0, 1.12] }, 10);
    for (const [x, y] of o.slice(2)) {
      if (x) {
        for (const h of [-1, 1]) g.sph(0.034, { c: SILVER, p: [x * 0.91, h * 0.06, 0.48 + y * 0.97] }, 5);
      }
    }
  },

  // a harvest crescent with teeth
  red(g, c) {
    grip(g, 0x5a1420);
    g.cyl(0.045, 0.045, 0.9, { c: 0x4a2a2a, c2: DARK, p: [0, 0, 0.8], r: FWD }, 8);
    for (const z of [0.4, 0.72, 1.24]) band(g, 0.075, z, 0.09, IRON, 8);
    g.cone(0.07, 0.3, { c: IRON, p: [0, 0, -0.68], r: [-H, 0, 0] }, 5);
    const A = [];
    for (let i = 0; i <= 8; i++) {
      const a = -0.35 + (i / 8) * 2.55;
      A.push([S(a) * 0.72 - 0.05, K(a) * 0.72]);
    }
    const B = [];
    for (let i = 8; i >= 0; i--) {
      const a = -0.35 + (i / 8) * 2.55;
      const q = 0.7 - S((i / 8) * Math.PI) * 0.3;
      B.push([S(a) * q - 0.1, K(a) * q + 0.02]);
    }
    plate(g, [...A, ...B], 0.055, { c: 0xc8bccc, c2: 0x5a3040, p: [0, 0, 0.98] });
    for (let i = 1; i < 9; i++) {
      const a = -0.35 + (i / 9) * 2.55;
      g.cone(
        0.05,
        i % 2 ? 0.2 : 0.12,
        { c, glow: 1.1, p: [S(a) * 0.79 - 0.05, 0, 0.98 + K(a) * 0.79], r: [H, 0, -a] },
        4,
      );
    }
    plate(
      g,
      [
        [0, -0.2],
        [0.42, -0.02],
        [0.45, 0.1],
        [0, 0.2],
      ],
      0.1,
      { c: IRON, c2: DARK, p: [0, 0, 0.98] },
    );
    g.sph(0.1, { c, glow: 1.5, p: [0, 0, 0.98] }, 9);
    blade(
      g,
      [
        [0, 0.04, -0.04, 0.05],
        [0.18, 0.02, -0.3, 0.04],
        [0.32, -0.3, -0.42, 0.01],
      ].map((q) => [q[0], q[2], q[1], q[3]]),
      { c: 0xc8bccc, c2: 0x5a3040, p: [0, 0, 0.86] },
    );
  },
};

// ------------------------------------------------------------ SUNSTRING (held by the left hand, limbs along y)
const string = (g, c, h, z = 0) => g.cyl(0.011, 0.011, h * 2, { c, glow: 1.8, p: [0, 0, z] }, 4);

const nock = (g, c) => {
  g.cyl(0.055, 0.055, 0.3, { c: LEA, c2: LEA2, p: [0, 0, 0.18] }, 8);
  for (const y of [-0.17, 0.17]) g.cyl(0.066, 0.066, 0.05, { c, p: [0, y, 0.18] }, 8);
};

const bow = {
  // gilt recurve with the sun at its grip
  base(g, c) {
    nock(g, GOLD);
    for (const s of [-1, 1]) {
      g.tube(
        [
          [0, s * 0.12, 0.2],
          [0, s * 0.4, 0.4],
          [0, s * 0.76, 0.34],
          [0, s * 0.98, 0.02],
          [0, s * 1.14, 0.12],
        ],
        0.058,
        { c: GOLD, c2: BRASS },
        9,
        0.02,
      );
      g.tube(
        [
          [0, s * 0.22, 0.34],
          [0, s * 0.45, 0.5],
          [0, s * 0.68, 0.45],
        ],
        0.02,
        { c: WOOD },
        3,
        0.008,
      );
      for (const [y, z, l] of [
        [0.36, 0.48, 0.2],
        [0.55, 0.52, 0.17],
        [0.72, 0.46, 0.13],
      ]) {
        g.cone(0.034, l, { c: GOLD, p: [0, s * y, z], r: [H - s * 0.5, 0, 0] }, 4);
      }
      g.oct(0.06, { c, glow: 1.5, p: [0, s * 1.14, 0.13] });
    }
    g.cyl(0.13, 0.13, 0.07, { cap: 1, c: BRASS, p: [0, 0, 0.36], r: [0, 0, H] }, 12);
    g.cyl(0.085, 0.085, 0.1, { cap: 1, c, glow: 1.6, p: [0, 0, 0.36], r: [0, 0, H] }, 10);
    each(8, (a) =>
      g.cone(0.03, 0.14, { c: GOLD, p: [0, S(a) * 0.18, 0.36 + K(a) * 0.18], r: [a > 9 ? 0 : H - a, 0, 0] }, 4),
    );
    string(g, c, 0.99, 0.02);
  },

  // two antlers lashed to a grip
  hunter(g, c) {
    nock(g, 0x6a8a3a);
    for (const s of [-1, 1]) {
      g.tube(
        [
          [0, s * 0.1, 0.18],
          [0, s * 0.42, 0.42],
          [0.02, s * 0.8, 0.36],
          [0, s * 1.08, 0.0],
        ],
        0.066,
        { c: BONE, c2: 0x8a6a44 },
        7,
        0.026,
      );
      for (const [y, z, a, b, l] of [
        [0.34, 0.38, 0.12, 0.62, 0.3],
        [0.56, 0.44, 0.2, 0.72, 0.26],
        [0.8, 0.36, 0.34, 0.62, 0.22],
      ]) {
        g.tube(
          [
            [0, s * y, z],
            [0, s * (y + a * 0.4), z + (b - z) * 0.6],
            [0, s * (y + a), b + 0.04],
          ],
          0.036,
          { c: BONE, c2: 0xa88a5c },
          3,
          0.008 + l * 0.01,
        );
      }
      g.tor(0.06, 0.02, { c: LEA, p: [0, s * 0.24, 0.3], r: [H + s * 0.6, 0, 0] }, 8);
      plate(
        g,
        [
          [0, 0],
          [0.05, 0.1],
          [0, 0.26],
          [-0.05, 0.1],
        ],
        0.02,
        { c, c2: 0x3a6a20, p: [0.05, s * 0.2, 0.02], r: [0.3, 0.4, 0] },
      );
      g.sph(0.036, { c, glow: 1.5, p: [0, s * 1.07, 0.02] }, 6);
    }
    g.sph(0.07, { c, glow: 1.4, p: [0, 0, 0.27] }, 8);
    string(g, c, 1.06);
  },

  // icicles grown along a frozen branch
  hail(g, c) {
    nock(g, SILVER);
    for (const s of [-1, 1]) {
      g.tube(
        [
          [0, s * 0.12, 0.2],
          [0, s * 0.5, 0.36],
          [0, s * 0.85, 0.26],
          [0, s * 1.05, 0],
        ],
        0.05,
        { c: 0x9adcf4, c2: 0x3a78b0 },
        6,
        0.03,
      );
      [
        [0.2, 0.34, 0.34, 1.2],
        [0.36, 0.42, 0.46, 1.0],
        [0.54, 0.42, 0.38, 0.8],
        [0.7, 0.36, 0.42, 0.55],
        [0.86, 0.27, 0.26, 0.35],
        [1.0, 0.08, 0.3, -0.1],
      ].forEach(([y, z, l, a], i) =>
        g.cone(
          0.05,
          l,
          {
            c: 0xf0fcff,
            c2: c,
            glow: i % 2 ? 0.7 : 0.25,
            p: [i % 2 ? 0.02 : -0.02, s * (y + K(a) * l * 0.3), z + S(a) * l * 0.4],
            r: [s > 0 ? a : Math.PI - a, 0, 0],
          },
          5,
        ),
      );
    }
    g.oct(0.1, { c, glow: 1.5, p: [0, 0, 0.36], s: [0.8, 1.7, 1] });
    string(g, c, 1.03);
  },
};

// ------------------------------------------------------------ CHAIN CENSERS
const chain = (g, c, n = 3) => {
  g.cyl(0.04, 0.036, 0.26, { c: LEA, c2: LEA2, r: FWD }, 7);
  g.sph(0.052, { c: GOLD, p: [0, 0, -0.14] }, 6);
  band(g, 0.052, 0.12, 0.05);
  for (let i = 0; i < n; i++) {
    g.tor(
      0.055,
      0.02,
      {
        c,
        p: [0, 0, 0.215 + i * 0.15],
        r: i % 2 ? [0, H, 0] : [H, 0, 0],
        s: i % 2 ? [1.6, 1, 1] : [1, 1.6, 1],
      },
      4,
    );
  }
};

const censers = {
  // church thuribles with the fire left in
  base(g, c) {
    chain(g, 0xc8ccd8);
    g.cone(0.12, 0.16, { c: GOLD, c2: BRONZE, p: [0, 0, 0.68], r: [-H, 0, 0] }, 8);
    g.sph(0.2, { c, glow: 1.6, p: [0, 0, 0.88] }, 10);
    each(
      4,
      (a) =>
        g.tube(
          [
            [S(a) * 0.08, K(a) * 0.08, 0.7],
            [S(a) * 0.24, K(a) * 0.24, 0.9],
            [S(a) * 0.08, K(a) * 0.08, 1.1],
          ],
          0.024,
          { c: GOLD, c2: BRONZE },
          3,
        ),
      0.785,
    );
    g.tor(0.24, 0.03, { c: GOLD, p: [0, 0, 0.88] }, 16);
    each(4, (a) => g.cone(0.045, 0.17, { c: GOLD, p: [S(a) * 0.32, K(a) * 0.32, 0.88], r: [0, 0, -a] }, 5));
    g.lathe(
      [
        [0.1, 0],
        [0.13, 0.05],
        [0.05, 0.1],
        [0.02, 0.24],
      ],
      { c: GOLD, c2: BRONZE, p: [0, 0, 1.08], r: FWD },
      8,
    );
  },

  // lotus of rose gold, incense in the heart
  incense(g, c) {
    chain(g, 0xf0b0a0);
    g.sph(0.14, { c, glow: 1.5, p: [0, 0, 0.88] }, 10);
    for (const [n, r, l, o, z] of [
      [5, 0.17, 0.34, 0, 0.76],
      [4, 0.1, 0.32, 0.6, 0.84],
    ]) {
      each(
        n,
        (a) =>
          g.oct(0.13, {
            c: 0xffb8c8,
            c2: o ? 0xc8506e : 0x8e2c50,
            p: [S(a) * r * 1.25, K(a) * r * 1.25, z + l * 0.3],
            s: [0.85, 0.85, 1.7],
            r: [-K(a) * (0.75 - o), S(a) * (0.75 - o), 0],
          }),
        o,
      );
    }
    g.cone(0.1, 0.16, { c: GOLD, c2: BRONZE, p: [0, 0, 0.66], r: [-H, 0, 0] }, 8);
    each(3, (a) => g.cyl(0.011, 0.011, 0.24, { c: GOLD, p: [S(a) * 0.05, K(a) * 0.05, 1.06], r: FWD }, 4));
    each(3, (a) => g.sph(0.03, { c: 0xffe060, glow: 1.6, p: [S(a) * 0.05, K(a) * 0.05, 1.19] }, 5));
  },

  // two bells from a church under the sea
  drown(g, c) {
    chain(g, 0x7a9aa0);
    g.tor(0.07, 0.028, { c: BRASS, p: [0, 0, 0.66], r: [H, 0, 0] }, 10);
    g.lathe(
      [
        [0.03, 0],
        [0.15, 0.05],
        [0.18, 0.26],
        [0.29, 0.43],
        [0.16, 0.36],
      ],
      { c: 0x4aa890, c2: 0x9a6a34, p: [0, 0, 0.7], r: FWD },
      14,
    );
    g.cyl(0.215, 0.205, 0.05, { c: GOLD, p: [0, 0, 0.95], r: FWD }, 8);
    g.cyl(0.3, 0.29, 0.05, { c: GOLD, p: [0, 0, 1.12], r: FWD }, 8);
    each(3, (a) => g.oct(0.045, { c, glow: 1.7, p: [S(a) * 0.19, K(a) * 0.19, 0.84] }));
    g.sph(0.1, { c, glow: 1.7, p: [0, 0, 1.17] }, 9);
    each(
      4,
      (a, i) =>
        g.cone(0.034, 0.09 + (i % 3) * 0.04, { c: 0xd8c8b8, p: [S(a) * 0.27, K(a) * 0.27, 1.06], r: [0, 0, -a] }, 5),
      0.3,
    );
  },
};

// ------------------------------------------------------ FURNACE FISTS (the arm runs along y, the punch goes toward -y)
const fingers = (g, c, c2, y = -0.17, w = 0.095, sz = 0.13) => {
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * w;
    g.box(w * 0.88, 0.15, sz + 0.13, { c, c2, p: [x, y, 0.025] });
  }
};

const fists = {
  // smith's gauntlets, firebox in the back of the hand, bellows at the cuff
  base(g, c, s) {
    g.box(0.42, 0.3, 0.34, { c: 0x7a6a72, c2: 0x3a323c, p: [0, 0, 0.01] });
    fingers(g, 0x9a8a90, 0x4a4048);
    g.box(0.12, 0.2, 0.13, { c: 0x8a7a80, c2: 0x4a4048, p: [s * -0.25, -0.08, 0.03], r: [0, 0, s * 0.3] });
    g.box(0.44, 0.06, 0.37, { c: BRASS, c2: BRONZE, p: [0, -0.1, 0.01] });
    g.box(0.26, 0.19, 0.04, { c, glow: 1.7, p: [0, 0.03, 0.18] });
    for (let i = 0; i < 2; i++) g.box(0.03, 0.22, 0.05, { c: DARK, p: [(i - 0.5) * 0.09, 0.03, 0.2] });
    for (const y of [-0.08, 0.14]) g.box(0.32, 0.036, 0.06, { c: BRASS, p: [0, y, 0.195] });
    for (let i = 0; i < 4; i++) {
      g.cyl(
        0.19 + (i % 2) * 0.04,
        0.19 + ((i + 1) % 2) * 0.04,
        0.07,
        { c: i % 2 ? LEA : 0x8a5238, c2: LEA2, p: [0, 0.19 + i * 0.07, 0] },
        10,
      );
    }
    g.cyl(0.235, 0.235, 0.045, { cap: 1, c: GOLD, p: [0, 0.46, 0] }, 12);
    g.cyl(0.045, 0.055, 0.2, { c: BRASS, c2: DARK, p: [s * 0.19, 0.2, -0.17], r: [-0.5, 0, 0] }, 7);
  },

  // red iron, too heavy for anyone sensible
  titan(g, c, s) {
    g.box(0.5, 0.36, 0.42, { c: 0xa03a3a, c2: 0x3e1820, p: [0, 0.0, 0.01] });
    fingers(g, 0xc05048, 0x5a2028, -0.2, 0.12, 0.17);
    g.box(0.14, 0.24, 0.16, { c: 0xa03a3a, c2: 0x4a1c24, p: [s * -0.3, -0.08, 0.04], r: [0, 0, s * 0.3] });
    for (let i = 0; i < 4; i++) {
      g.cone(0.058, 0.2, { c: BONE, c2: 0xa88a60, p: [(i - 1.5) * 0.12, -0.35, 0.06], r: [Math.PI, 0, 0] }, 5);
    }
    g.box(0.56, 0.08, 0.47, { c: GOLD, c2: BRONZE, p: [0, -0.1, 0.01] });
    g.oct(0.13, { c, glow: 1.5, p: [0, 0.05, 0.22], s: [1, 1, 0.6] });
    for (const k of [-1, 1]) {
      g.cone(0.055, 0.26, { c: GOLD, p: [k * 0.3, 0.12, 0.08], r: [0, 0, -k * 1.1] }, 5);
    }
    g.cyl(0.29, 0.22, 0.2, { cap: 1, c: 0x5a5e76, c2: DARK, p: [0, 0.27, 0] }, 8);
    g.cyl(0.3, 0.3, 0.05, { cap: 1, c: GOLD, p: [0, 0.38, 0] }, 8);
    each(4, (a) => g.sph(0.04, { c: GOLD, p: [S(a) * 0.27, 0.27, K(a) * 0.27] }, 5), 0.785);
  },

  // copper gloves that bite back
  spark(g, c, s) {
    g.box(0.38, 0.28, 0.3, { c: 0xe0925a, c2: 0x7a4020, p: [0, 0, 0.01] });
    fingers(g, 0xf0aa70, 0x8a4a28);
    g.box(0.11, 0.19, 0.12, { c: 0xe0925a, c2: 0x7a4020, p: [s * -0.23, -0.07, 0.03], r: [0, 0, s * 0.3] });
    for (const k of [-1, 1]) {
      g.cyl(0.055, 0.06, 0.16, { c: 0xf4ecdc, c2: IRON, p: [k * 0.1, 0.05, 0.21], r: [0.9, 0, 0] }, 5);
      g.sph(0.046, { c, glow: 2, p: [k * 0.1, 0.105, 0.29] }, 6);
    }
    g.ext(
      [
        [0.03, 0.15],
        [-0.07, -0.01],
        [-0.005, 0],
        [-0.04, -0.15],
        [0.07, 0.03],
        [0.01, 0.03],
      ],
      0.05,
      { c, glow: 1.8, p: [0, -0.06, 0.2] },
      0.004,
    );
    for (let i = 0; i < 3; i++) {
      g.cyl(0.21, 0.19, 0.055, { c: 0xffb070, c2: 0xb06030, p: [0, 0.2 + i * 0.09, 0], r: [0.12, 0, 0] }, 7);
    }
    g.cyl(0.14, 0.14, 0.3, { c: DARK, p: [0, 0.3, 0] }, 8);
    g.cyl(0.21, 0.21, 0.05, { cap: 1, c: 0xf4ecdc, p: [0, 0.46, 0] }, 10);
    each(4, (a) => g.sph(0.03, { c, glow: 1.8, p: [S(a) * 0.21, 0.46, K(a) * 0.21] }, 5));
  },
};

// -------------------------------------- TIDEPIKE (a boathook with opinions: a point to push with, a hook to pull with)
const pole = (g, c, c2) => {
  shaft(g, c, c2, -1.05, 1.5, 0.038);
  wrap(g, 0.042, 0.95, 1.3, 3, 0xe8dcc0);
  g.tube(
    [
      [0, 0.05, 1.05],
      [0.05, -0.1, 0.8],
      [-0.02, -0.12, 0.5],
      [0.02, 0.05, 0.3],
    ],
    0.016,
    { c: 0xd8c49a },
    5,
  );
};

const pike = {
  // the hook she has pushed off with for thirty years, sharpened once for each passenger who did not pay
  base(g, c) {
    pole(g, 0xb08a58, 0x5a3c22);
    g.lathe(
      [
        [0.04, -0.12],
        [0.085, -0.02],
        [0.06, 0.1],
      ],
      { c: BRASS, c2: BRONZE, p: [0, 0, 1.52], r: FWD },
      7,
    );
    blade(
      g,
      [
        [0, -0.06, 0.06, 0.04],
        [0.14, -0.13, 0.13, 0.045],
        [0.5, -0.05, 0.05, 0.03],
        [0.72, -0.005, 0.005, 0.006],
      ],
      { c: 0xe6f0f8, c2: 0x5a7a92, p: [0, 0, 1.58] },
    );
    g.tube(
      [
        [0.02, 0, 1.5],
        [0.2, 0, 1.62],
        [0.32, 0, 1.5],
        [0.27, 0, 1.3],
        [0.17, 0, 1.24],
      ],
      0.04,
      { c: STEEL, c2: STEEL2 },
      6,
      0.012,
    );
    g.oct(0.062, { c, glow: 1.9, p: [0, 0, 1.6], s: [1, 1.5, 1.2] });
    g.tor(0.07, 0.02, { c: GOLD, p: [-0.09, 0, 1.42], r: [H, 0, 0] }, 8);
  },

  // iron meant for something much larger than you
  whaler(g, c) {
    pole(g, 0x4a3a3a, 0x201818);
    band(g, 0.07, 1.42, 0.2, 0x8a3a2a);
    blade(
      g,
      [
        [0, -0.05, 0.05, 0.05],
        [0.36, -0.07, 0.07, 0.05],
        [0.4, -0.24, 0.24, 0.05],
        [0.62, -0.12, 0.12, 0.04],
        [0.9, -0.005, 0.005, 0.006],
      ],
      { c: 0xc8c4cc, c2: 0x4a3e48, p: [0, 0, 1.45] },
    );
    for (const s of [-1, 1]) {
      g.cone(0.05, 0.26, { c: IRON, c2: DARK, p: [s * 0.2, 0, 1.76], r: [-H, 0, s * 0.35] }, 4);
    }
    g.box(0.03, 0.42, 0.1, { c, glow: 1.7, p: [0, 0, 1.72], r: [H, 0, 0] });
    each(3, (a) => g.cone(0.03, 0.16, { c: BONE, p: [S(a) * 0.09, K(a) * 0.09, 1.4], r: [0, 0, -a] }, 3));
    g.tor(0.1, 0.026, { c: IRON, p: [0, 0, -1.1] }, 8);
  },

  // silver, and never quite dry
  moon(g, c) {
    pole(g, 0xd4dcec, 0x5a6890);
    plate(g, crescent(0.3, 1, 0.12, 9), 0.06, {
      c: 0xf4f8ff,
      c2: 0x7a90c8,
      p: [0.06, 0, 1.66],
      r: [H, 0, 0],
    });
    blade(
      g,
      [
        [0, -0.05, 0.05, 0.035],
        [0.12, -0.075, 0.075, 0.04],
        [0.6, -0.005, 0.005, 0.006],
      ],
      { c: 0xe8f4ff, c2: 0x6a88b8, p: [0, 0, 1.6] },
    );
    g.sph(0.085, { c, glow: 1.8, p: [0, 0, 1.55] }, 8);
    each(3, (a) => g.oct(0.036, { c, glow: 1.6, p: [S(a) * 0.12, K(a) * 0.12, 1.3], s: [0.8, 0.8, 1.8] }), 0.5);
    g.oct(0.06, { c: 0xffffff, glow: 1.4, p: [0, 0, -1.2], s: [1, 1, 1.8] });
  },
};

// ------------------------------------------------------------ CROOK
const candleOn = (g, x, y, z, h, c, r = 0.05) => {
  g.cyl(r * 0.85, r, h, { c: 0xf2e6c4, c2: 0xb09a6c, p: [x, y, z + h / 2], r: FWD }, 6);
  g.oct(r * 0.95, { c, glow: 2.3, p: [x, y, z + h + r * 1.3], s: [0.7, 0.7, 2] });
};

const crook = {
  // a shepherd's crook with the bend of a question, and a light in the bend
  base(g, c) {
    g.cyl(0.036, 0.03, 2.15, { c: WOOD, c2: WOOD2, p: [0, 0, 0.32], r: FWD }, 6);
    g.cone(0.05, 0.16, { c: IRON, p: [0, 0, -0.83], r: [-H, 0, 0] }, 5);
    wrap(g, 0.042, -0.16, 0.2, 2, LEA);
    for (const z of [0.5, 1.1]) g.sph(0.055, { c: WOOD, c2: WOOD2, p: [0, 0, z], s: [1, 1, 1.5] }, 6);
    const bend = [];
    for (let i = 0; i <= 8; i++) {
      const a = -H - 0.35 + (i / 8) * 4.5;
      const r = 0.33 - i * 0.012;
      bend.push([-0.3 - S(a) * r * 1.02 + 0.02, 0, 1.72 + K(a) * r]);
    }
    bend.unshift([0, 0, 1.36]);
    g.tube(bend, 0.05, { c: WOOD, c2: WOOD2 }, 13, 0.022);
    g.tor(0.055, 0.02, { c: GOLD, p: [0, 0, 1.36] }, 7);
    // hangs in the bend, whichever way it is swung
    g.lathe(
      [
        [0.02, -0.07],
        [0.1, 0],
        [0.09, 0.03],
      ],
      { c: 0x9a8a5a, c2: BRONZE, p: [-0.29, 0, 1.57], r: FWD },
      6,
    );
    candleOn(g, -0.29, 0, 1.58, 0.15, c, 0.062);
  },

  // a short staff with a dog's skull for a head, and the lash wound round it
  hunt(g, c) {
    g.cyl(0.036, 0.03, 1.65, { c: 0x6a4a3c, c2: 0x2e1e1a, p: [0, 0, 0.3], r: FWD }, 6);
    g.sph(0.06, { c: BONE, p: [0, 0, -0.55] }, 6);
    g.tube(helix(0.055, 0.25, 0.95, 3, 12), 0.017, { c: 0xa85a38, c2: 0x5a2a1c }, 12);
    g.sph(0.125, { c: BONE, c2: 0x9a8a6a, p: [0, 0, 1.2], s: [0.95, 0.85, 1.15] }, 8);
    g.box(0.12, 0.09, 0.3, { c: BONE, c2: 0x9a8a6a, p: [0, 0.02, 1.43], t: [0.8, 0.8] });
    g.box(0.07, 0.035, 0.2, { c: 0xc8b894, p: [0, -0.085, 1.36], r: [0.22, 0, 0] });
    g.box(0.035, 0.12, 0.05, { c: DARK, p: [0, 0.02, 1.57] });
    for (const s of [-1, 1]) {
      g.oct(0.05, { c, glow: 2, p: [s * 0.1, 0, 1.27] });
      g.cone(0.05, 0.24, { c: 0x6a4a3c, c2: 0x2e1e1a, p: [s * 0.12, 0.05, 1.05], r: [-H - 0.3, 0, s * 0.5] }, 4);
      g.cone(0.02, 0.08, { c: BONE, p: [s * 0.045, -0.04, 1.55], r: [Math.PI, 0, 0] }, 3);
    }
    // the loose end
    g.tube(
      [
        [0, -0.05, 0.95],
        [0.16, -0.22, 0.86],
        [0.1, -0.5, 0.95],
        [0.2, -0.75, 0.84],
      ],
      0.024,
      { c: 0xa85a38, c2: 0x5a2a1c },
      7,
      0.008,
    );
    candleOn(g, 0, 0.1, 1.12, 0.05, c, 0.045);
  },

  // the knocker of a door nobody has opened for a long time, still on its stone
  barrow(g, c) {
    g.cyl(0.048, 0.042, 2, { c: 0x5a4838, c2: 0x2a2018, p: [0, 0, 0.35], r: FWD }, 6);
    for (const z of [-0.6, 0.55, 1.05]) band(g, 0.066, z, 0.09, IRON, 6);
    g.box(0.44, 0.24, 0.56, { c: 0x9a96a0, c2: 0x4a4854, p: [0, 0, 1.6], t: [0.86, 0.9] });
    for (const z of [1.36, 1.82]) g.box(0.48, 0.28, 0.07, { c: IRON, c2: DARK, p: [0, 0, z] });
    for (const s of [-1, 1]) {
      // the sign on the door: a candle
      g.box(0.075, 0.02, 0.17, { c, glow: 1.5, p: [0, s * 0.128, 1.53] });
      g.oct(0.05, { c, glow: 2.1, p: [0, s * 0.128, 1.7], s: [0.8, 0.3, 1.7] });
      g.tor(0.13, 0.028, { c: GOLD, p: [s * 0.27, 0, 1.53], r: [0, H, 0] }, 9);
    }
    candleOn(g, 0.1, 0, 1.86, 0.12, c, 0.055);
    candleOn(g, -0.1, 0, 1.86, 0.06, c, 0.055);
  },
};

const ALL = { staff, daggers, cleaver, bow, censers, fists, pike, crook };
const PAIR = { daggers: 1, censers: 1, fists: 1 };

/** add one weapon to a geometry; R and L are the wrist bones */
export function arm(geo, R, L, weapon, form, c) {
  const g = lite(geo);
  const f = ALL[weapon][form] || ALL[weapon].base;
  if (PAIR[weapon]) {
    for (const [b, s] of [
      [R, 1],
      [L, -1],
    ]) {
      g.b(b);
      f(g, c, s);
    }
  } else {
    g.b(weapon === 'bow' ? L : R);
    f(g, c, 1);
  }
}
