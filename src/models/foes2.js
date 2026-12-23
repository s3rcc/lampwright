// Second wave of foes. Each keeps the skeleton of an older one and gets its own silhouette, colours and tell-tale.
import { Geo } from '../render/geo.js';
import { TAU } from '../core/utils.js';
import { FOES } from './foes.js';

/** base body plus extra parts; paint(hex) recolours the base through a lookup */
const vary = (base, extra, more = {}, outline) => {
  const B = FOES[base];
  return {
    bones: { ...B.bones, ...more },
    outline: outline ?? B.outline,

    geo: (I) => {
      const g = new Geo();
      B.f(g, I);
      extra(g, I);
      return g.build();
    },
  };
};

const ringN = (n, f) => {
  for (let i = 0; i < n; i++) f((i / n) * TAU, i);
};

const S2 = [-1, 1];

Object.assign(FOES, {
  // ---- Sunken Wood
  mireling: vary('thornling', (g, I) => {
    g.b(I.body);
    g.dome(0.36, { c: 0xa87a4a, c2: 0x4a3020, p: [0, 0.02, -0.04], s: [1, 1.1, 1.15] }, 1.57, 9);
    for (const [x, y, z, r] of [
      [0.2, -0.06, 0.2, 0.11],
      [-0.24, -0.08, 0.05, 0.13],
      [0.1, -0.1, -0.3, 0.12],
    ]) {
      g.sph(r, { c: 0x6a4a2c, p: [x, y, z], s: [1, 1.5, 1] }, 6);
    }
    g.tube(
      [
        [0, 0.35, 0],
        [0.1, 0.6, -0.05],
        [0.28, 0.66, -0.02],
      ],
      0.04,
      { c: 0x6f8a4a },
      5,
      0.02,
    );
    g.sph(0.07, { c: 0xffd070, glow: 1.4, p: [0.3, 0.66, -0.02] }, 6);
  }),
  hazecap: vary('sporecap', (g, I) => {
    g.b(I.cap);
    ringN(5, (a, i) => {
      g.cyl(0.05, 0.08, 0.3 + (i % 2) * 0.14, { c: 0xe8d0f8, p: [Math.sin(a) * 0.4, 0.42, Math.cos(a) * 0.4] }, 6);
      g.dome(0.17, {
        c: 0xb060ff,
        c2: 0x4a2090,
        glow: 0.35,
        p: [Math.sin(a) * 0.4, 0.58 + (i % 2) * 0.14, Math.cos(a) * 0.4],
        s: [1, 0.7, 1],
      });
    });
    g.cyl(0.75, 0.55, 0.3, { c: 0xffa8f0, c2: 0x9a4ac0, glow: 0.4, p: [0, -0.12, 0] }, 14);
    g.b(I.body).sph(0.22, { c: 0xd08aff, glow: 0.7, p: [0, 0.02, 0.18], s: [1.2, 0.8, 0.7] }, 9);
  }),
  snuffer: vary('wisp', (g, I) => {
    g.b(I.body);
    g.cone(0.36, 0.78, { c: 0x4a4258, c2: 0x1a1624, p: [0, 0.42, -0.04], r: [-0.15, 0, 0] }, 9);
    g.cyl(0.4, 0.4, 0.07, { c: 0x8a7ab0, p: [0, 0.12, -0.01], r: [-0.15, 0, 0] }, 14);
    g.tube(
      [
        [0.3, 0.1, 0],
        [0.62, 0.3, 0.1],
        [0.72, 0.02, 0.2],
      ],
      0.035,
      { c: 0x8a7ab0 },
      6,
      0.03,
    );
    g.cone(0.13, 0.22, { c: 0x5a4a78, p: [0.72, -0.08, 0.2] }, 8);
    for (const s of S2) {
      g.cone(0.05, 0.26, { c: 0xb8a0ff, glow: 0.6, p: [s * 0.32, -0.02, 0.05], r: [0, 0, -s * 1.9] }, 4);
    }
  }),
  lullaby: vary('moth', (g, I) => {
    g.b(I.head);
    g.tor(0.22, 0.045, { c: 0xffe0a0, glow: 0.7, p: [0, 0.28, -0.03], r: [1.35, 0, 0] }, TAU, 14);
    for (const s of S2) {
      g.sph(0.11, { c: 0xffa6d8, c2: 0x9a4a90, p: [s * 0.17, 0.0, -0.02], s: [1, 1.6, 1] }, 7);
    }
    for (const [n, s] of [
      ['wL', 1],
      ['wR', -1],
    ]) {
      g.b(I[n]);
      for (let i = 0; i < 3; i++) {
        g.cyl(0.05, 0.07, 0.13, { c: 0xffe070, glow: 0.9, p: [s * (0.3 + i * 0.28), -0.42 + i * 0.12, 0.03] }, 7);
      }
    }
    g.b(I.body).cone(0.24, 0.6, { c: 0xffb0e0, c2: 0x7a3a80, p: [0, -0.36, 0] }, 9);
  }),
  rootsnare: vary('brute', (g, I) => {
    g.b(I.head);
    ringN(7, (a) =>
      g.cone(
        0.06,
        0.42,
        {
          c: 0xe8f0a0,
          c2: 0x5a7a30,
          p: [Math.sin(a) * 0.27, 0.28, 0.18 + Math.cos(a) * 0.24],
          r: [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6],
        },
        4,
      ),
    );
    g.b(I.torso);
    for (const [x, z, r] of [
      [0.55, 0.1, 0.8],
      [-0.55, 0.05, -0.8],
      [0.2, -0.5, 0.3],
      [-0.3, -0.45, -0.4],
    ]) {
      g.tube(
        [
          [x, 0.7, z],
          [x * 1.6, 1.25, z * 1.4],
          [x * 1.9 + r * 0.1, 1.9, z],
        ],
        0.11,
        { c: 0x6f9a3a, c2: 0x2c4a20 },
        6,
        0.02,
      );
    }
    ringN(4, (a) => g.ico(0.16, { c: 0xff4a78, glow: 0.35, p: [Math.sin(a) * 0.58, 0.98, Math.cos(a) * 0.5] }, 0));
    for (const n of ['L', 'R']) {
      g.b(I['fore' + n]);
      ringN(6, (a, i) =>
        g.cone(
          0.07,
          0.36,
          {
            c: 0xe8f0a0,
            c2: 0x5a7a30,
            p: [Math.sin(a) * 0.32, -0.42 - (i % 2) * 0.2, Math.cos(a) * 0.32],
            r: [Math.cos(a) * 1.4, 0, -Math.sin(a) * 1.4],
          },
          4,
        ),
      );
    }
  }),
  // ---- Brass Necropolis
  razorcog: vary('cogwheel', (g, I) => {
    g.b(I.wheel);
    ringN(5, (a) => {
      g.ext(
        [
          [-0.12, 0],
          [0.12, 0],
          [0.34, 0.5],
          [0.02, 0.32],
        ],
        0.05,
        { c: 0xf0f0ff, c2: 0xa04050, p: [0, Math.cos(a) * 0.66, Math.sin(a) * 0.66], r: [a, 1.57, 0] },
      );
    });
    for (const s of S2) {
      g.tor(0.55, 0.045, { c: 0xe03a3a, glow: 0.6, p: [s * 0.17, 0, 0], r: [0, 1.57, 0] }, TAU, 16);
    }
  }),
  sootpriest: vary('priest', (g, I) => {
    g.b(I.body);
    for (const [x, y, z, r] of [
      [0.32, 0.6, -0.15, 0.24],
      [-0.34, 0.58, -0.12, 0.26],
      [0, 0.72, -0.3, 0.3],
      [0.16, 0.85, -0.35, 0.2],
    ]) {
      g.sph(r, { c: 0x2a2430, c2: 0x0e0a14, p: [x, y, z] }, 8);
    }
    for (const s of S2) {
      g.cyl(0.09, 0.11, 0.75, { c: 0x5a4a50, c2: 0x241c22, p: [s * 0.25, 0.95, -0.34], r: [-0.25, 0, -s * 0.18] }, 7);
      g.cyl(0.07, 0.07, 0.05, { c: 0xff6a20, glow: 2, p: [s * 0.32, 1.32, -0.44], r: [-0.25, 0, -s * 0.18] }, 7);
    }
  }),
  scalder: vary('bombard', (g, I) => {
    g.b(I.tur);
    g.sph(0.52, { c: 0xe8e0d8, c2: 0x8a7a74, p: [0, 0.18, -0.12], s: [1, 0.95, 1] }, 11);
    for (const s of S2) {
      g.cyl(0.08, 0.08, 0.7, { c: 0xc87a4a, p: [s * 0.46, 0.42, -0.2] }, 7);
      g.cyl(0.13, 0.09, 0.14, { c: 0xe0ab52, p: [s * 0.46, 0.82, -0.2] }, 8);
    }
    g.cyl(0.17, 0.17, 0.07, { c: 0xffffff, p: [0, 0.62, 0.1], r: [0.9, 0, 0] }, 12);
    g.box(0.03, 0.15, 0.03, { c: 0xff3a30, glow: 1.4, p: [0.03, 0.67, 0.13], r: [0.9, 0, 0.6] });
    g.b(I.bar).lathe(
      [
        [0.2, 0.75],
        [0.42, 1.1],
        [0.38, 1.1],
        [0.14, 0.78],
      ],
      { c: 0xe0ab52, c2: 0x8a5428, r: [1.57, 0, 0], p: [0, 0, 0] },
      12,
    );
  }),
  bellwarden: vary('sentinel', (g, I) => {
    g.b(I.torso);
    g.box(1.3, 0.14, 0.14, { c: 0x6a4a30, p: [0, 0.98, -0.2] });
    for (const s of S2) {
      g.box(0.12, 0.7, 0.12, { c: 0x6a4a30, p: [s * 0.34, 0.65, -0.26] });
      g.lathe(
        [
          [0.29, -0.42],
          [0.19, -0.26],
          [0.15, -0.05],
          [0.03, 0.02],
        ],
        { c: 0xffd070, c2: 0xa06a28, p: [s * 0.58, 0.92, -0.2] },
        12,
      );
      g.sph(0.07, { c: 0xffffff, glow: 1.4, p: [s * 0.58, 0.48, -0.2] }, 6);
    }
    g.lathe(
      [
        [0.46, -0.66],
        [0.3, -0.42],
        [0.24, -0.08],
        [0.05, 0.02],
      ],
      { c: 0xf0c060, c2: 0x9a6428, p: [0, 1.75, -0.24] },
      14,
    );
    g.tor(0.44, 0.04, { c: 0xffffff, glow: 0.6, p: [0, 1.1, -0.24], r: [1.57, 0, 0] }, TAU, 16);
    g.box(0.1, 0.9, 0.1, { c: 0x6a4a30, p: [0, 1.4, -0.4] });
  }),
  executioner: vary('duelist', (g, I) => {
    g.b(I.head);
    g.cone(0.24, 0.62, { c: 0x2a0a14, c2: 0x8a1024, p: [0, 0.32, -0.02] }, 7);
    g.box(0.24, 0.035, 0.06, { c: 0xffe070, glow: 2.6, p: [0, 0.13, 0.17] });
    g.b(I.torso);
    for (const s of S2) {
      g.ext(
        [
          [0, 0],
          [s * 0.3, 0.14],
          [s * 0.52, -0.02],
          [s * 0.2, -0.16],
        ],
        0.1,
        { c: 0x8a1024, c2: 0x2a0a14, p: [s * 0.14, 0.56, 0] },
      );
    }
    g.b(I.foreR);
    g.box(0.42, 0.05, 0.95, { c: 0xf4f0f4, c2: 0xb03a48, p: [0.02, -0.34, 1.15] });
    g.box(0.44, 0.06, 0.06, { c: 0xff4a5a, glow: 1, p: [0.02, -0.34, 1.62] });
  }),
  // ---- Tidal Abyss
  inkling: vary('jelly', (g, I) => {
    g.b(I.body);
    g.sph(0.44, { c: 0x2c1c50, c2: 0x0e0822, p: [0, 0.22, -0.04], s: [1, 1.35, 1] }, 11);
    for (const s of S2) {
      g.sph(0.15, { c: 0xffffff, p: [s * 0.2, 0.12, 0.42], s: [1, 1.2, 0.6] }, 8);
      g.sph(0.07, { c: 0x14081c, p: [s * 0.2, 0.12, 0.51] }, 6);
      g.ext(
        [
          [0, 0],
          [s * 0.4, 0.2],
          [s * 0.36, -0.2],
        ],
        0.05,
        { c: 0x5a3a9a, p: [s * 0.3, 0.6, -0.05] },
      );
    }
    g.cyl(0.09, 0.13, 0.18, { c: 0xff70c0, glow: 0.6, p: [0, -0.14, 0.46], r: [1.4, 0, 0] }, 8);
  }),
  frostlancer: vary('harpooner', (g, I) => {
    g.b(I.torso);
    ringN(6, (a, i) =>
      g.oct(0.2, {
        c: 0xd0f8ff,
        c2: 0x5aa8e8,
        glow: 0.35,
        p: [Math.sin(a) * 0.3, 0.6 + (i % 2) * 0.12, Math.cos(a) * 0.26 - 0.08],
        s: [0.5, 1.6, 0.5],
        r: [Math.cos(a) * 0.7, 0, -Math.sin(a) * 0.7],
      }),
    );
    g.b(I.head);
    for (let i = -1; i < 2; i++) {
      g.oct(0.2, {
        c: 0xd0f8ff,
        c2: 0x5aa8e8,
        glow: 0.4,
        p: [i * 0.13, 0.36 - Math.abs(i) * 0.06, -0.02],
        s: [0.4, 1.5, 0.4],
        r: [-0.3, 0, -i * 0.4],
      });
    }
    g.b(I.foreR).oct(0.2, { c: 0xe8fcff, glow: 0.8, p: [0, -0.32, 1.45], s: [0.7, 0.7, 2.6] });
  }),
  siren: vary('eelcaster', (g, I) => {
    g.b(I.head);
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.09;
      g.tube(
        [
          [x, 0.22, -0.02],
          [x * 2.6, 0.05, -0.2],
          [x * 3.4, -0.45, -0.22],
          [x * 3 + 0.05, -0.95, -0.12],
        ],
        0.075,
        { c: 0xffb0d8, c2: 0xc04a9a },
        7,
        0.02,
      );
    }
    g.tor(0.2, 0.035, { c: 0xffe08a, glow: 1.1, p: [0, 0.25, 0.04], r: [1.3, 0, 0] }, TAU, 14);
    for (const s of S2) {
      g.cone(0.05, 0.26, { c: 0xffe08a, glow: 0.8, p: [s * 0.12, 0.42, 0.06], r: [0, 0, -s * 0.3] }, 5);
    }
    g.b(I.armL);
    g.tor(0.3, 0.035, { c: 0xffe08a, p: [0, -0.62, 0.22], r: [0, 1.57, 0] }, Math.PI * 1.4, 14);
    for (let i = -2; i < 3; i++) {
      g.cyl(0.008, 0.008, 0.5, { c: 0xffffff, glow: 0.6, p: [0, -0.62, 0.2 + i * 0.07] }, 4);
    }
  }),
  urchin: vary('crab', (g, I) => {
    g.b(I.body);
    g.sph(0.52, { c: 0x4a2a7a, c2: 0x1c0f3a, p: [0, 0.28, -0.06], s: [1.1, 0.85, 1.05] }, 11);
    for (let i = 0; i < 22; i++) {
      const y = 0.12 + (i / 22) * 0.88;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.4;
      g.cone(
        0.045,
        0.62,
        {
          c: 0xffc8f0,
          c2: 0x8a3ab0,
          p: [Math.sin(a) * r * 0.72, 0.28 + y * 0.62, Math.cos(a) * r * 0.7 - 0.06],
          r: [Math.cos(a) * Math.acos(y), 0, -Math.sin(a) * Math.acos(y)],
        },
        4,
      );
    }
  }),
  blindeye: vary('watcher', (g, I) => {
    g.b(I.body);
    g.tor(0.54, 0.11, { c: 0xe8e0f0, c2: 0x8a80a8, p: [0, 0.02, 0.06], r: [0.25, 0, 0] }, TAU, 18);
    g.box(1.02, 0.34, 0.12, { c: 0xe8e0f0, c2: 0xa098b8, p: [0, 0.02, 0.5], r: [0, 0, 0.12] });
    g.ext(
      [
        [-0.12, 0],
        [0.12, 0],
        [0.18, -0.7],
        [0.02, -0.55],
        [-0.14, -0.75],
      ],
      0.03,
      { c: 0xe8e0f0, c2: 0x6a6090, p: [0.42, 0.0, -0.36], r: [0.3, 0.5, 0.2] },
    );
    for (const [x, l] of [
      [-0.18, 0.34],
      [0.12, 0.5],
      [0.24, 0.28],
    ]) {
      g.box(0.05, l, 0.03, { c: 0x5a2aa0, glow: 0.8, p: [x, -0.12 - l / 2, 0.55] });
    }
    ringN(8, (a) =>
      g.cone(0.06, 0.5, { c: 0x2a1c4a, p: [Math.sin(a) * 0.62, Math.cos(a) * 0.62, -0.1], r: [0, 0, -a] }, 4),
    );
  }),
  // ---- anywhere
  magpie: vary('moth', (g, I) => {
    g.b(I.body);
    g.sph(0.3, { c: 0xe0a830, c2: 0x7a4a18, p: [0, -0.38, -0.08], s: [1, 1.15, 1] }, 9);
    g.tor(0.13, 0.04, { c: 0x7a4a18, p: [0, -0.06, -0.06], r: [1.57, 0, 0] }, TAU, 10);
    ringN(6, (a, i) =>
      g.cyl(
        0.1,
        0.1,
        0.03,
        {
          c: 0xffe070,
          glow: 0.8,
          p: [Math.sin(a) * 0.2, -0.05 + (i % 2) * 0.05, Math.cos(a) * 0.2 - 0.08],
          r: [1.2, a, 0],
        },
        10,
      ),
    );
    g.b(I.head).cone(0.05, 0.24, { c: 0x2a2430, p: [0, 0.03, 0.2], r: [1.57, 0, 0] }, 5);
  }),
});
