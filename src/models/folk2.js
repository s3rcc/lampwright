// The three who came with the new island: a knight whose shield is a door, a gardener made mostly of garden,
// and the keeper of the Spire's stair.
import { FOLK, mk, man, heed, S, LR, ring } from './folk.js';
import { TAU } from '../core/utils.js';
const K = Math.cos;

// ------------------------------------------------ Tamsin: dented plate, and the door they would not let go of
FOLK.tamsin = mk(
  man({
    sh: 0.42,
    hip: 0.92,
    arm: 0.36,
    sy: 0.56,
    neck: 0.72,
    lx: 0.19,
    more: {
      plume: ['head', 0, 0.42, -0.08],
      cape: ['torso', 0, 0.62, -0.2],
      door: [null, 0.72, 0, 0.34],
      sword: ['foreR', 0, -0.4, 0.02],
    },
  }),
  (g, I) => {
    const P = 0x9aa4bc;
    const P2 = 0x4c5470;
    const D = 0x2e2436;
    const R = 0xc8323c;
    const R2 = 0x6a1424;
    const GO = 0xe8b050;
    const SK = 0xd89a74;
    g.b(I.hips);
    g.ico(0.28, { c: D, s: [1.15, 0.7, 0.95] }, 1);
    g.tor(0.29, 0.05, { c: 0x6a4028, p: [0, 0.08, 0], r: [1.57, 0, 0] }, TAU, 12);
    g.box(0.13, 0.12, 0.05, { c: GO, p: [0, 0.08, 0.3] });
    for (const q of [-1, 0, 1]) {
      g.box(0.22, 0.34, 0.06, {
        c: q ? P : R,
        c2: q ? P2 : R2,
        p: [q * 0.22, -0.16, 0.24 - Math.abs(q) * 0.05],
        r: [-0.12, q * 0.5, 0],
        t: [0.84],
      });
    }
    g.b(I.torso);
    g.lathe(
      [
        [0.27, 0.02],
        [0.36, 0.22],
        [0.42, 0.44],
        [0.3, 0.62],
        [0.15, 0.7],
      ],
      { c: P, c2: P2, s: [1, 1, 0.82] },
      10,
    );
    g.box(0.07, 0.42, 0.04, { c: GO, p: [0, 0.34, 0.335], r: [-0.1, 0, 0] });
    g.lathe(
      [
        [0.3, 0.6],
        [0.24, 0.74],
        [0.17, 0.76],
      ],
      { c: R, c2: R2 },
      10,
    );
    g.b(I.head);
    g.sph(0.2, { c: SK, p: [0, 0.13, 0.03], s: [0.95, 1.08, 1] }, 9);
    g.dome(0.25, { c: P, c2: P2, p: [0, 0.16, -0.01] }, 1.65, 10);
    g.box(0.42, 0.13, 0.16, { c: P, c2: P2, p: [0, 0.35, 0.16], r: [-0.7, 0, 0], t: [0.86] });
    for (const q of [-1, 1]) {
      g.box(0.055, 0.032, 0.03, { c: 0x2a1410, p: [q * 0.08, 0.15, 0.215] });
      g.box(0.08, 0.025, 0.03, { c: 0xb8b0b8, p: [q * 0.08, 0.2, 0.215], r: [0, 0, -q * 0.15] });
      g.box(0.07, 0.24, 0.13, { c: P2, p: [q * 0.2, 0.06, 0.05] });
    }
    g.box(0.05, 0.05, 0.06, { c: SK, p: [0, 0.11, 0.24] });
    g.tube(
      [
        [0.12, 0.0, -0.16],
        [0.2, -0.16, -0.12],
        [0.2, -0.4, 0.02],
      ],
      0.06,
      { c: 0xc8c0cc, c2: 0x8a8090 },
      6,
      0.03,
    );
    g.b(I.plume);
    g.tube(
      [
        [0, -0.02, 0.06],
        [0, 0.18, 0],
        [0, 0.2, -0.2],
        [0, -0.04, -0.4],
      ],
      0.09,
      { c: 0xff4a4a, c2: R2 },
      6,
      0.03,
    );
    g.b(I.cape);
    g.ext(
      [
        [-0.34, 0],
        [0.34, 0],
        [0.42, -1.02],
        [0.2, -1.16],
        [0.02, -0.98],
        [-0.18, -1.2],
        [-0.42, -1.0],
      ],
      0.05,
      { c: R, c2: R2, r: [0.12, 0, 0] },
    );
    for (const [n, q] of LR) {
      g.b(I['arm' + n])
        .sph(0.19, { c: P, c2: P2, p: [q * 0.02, 0.02, 0], s: [1, 0.85, 1] }, 8)
        .tor(0.17, 0.025, { c: GO, p: [q * 0.02, -0.06, 0], r: [1.57, 0, 0] }, TAU, 10)
        .cap(0.11, 0.2, { c: D, p: [0, -0.18, 0] }, 7)
        .b(I['fore' + n])
        .cyl(0.14, 0.11, 0.28, { c: P, c2: P2, p: [0, -0.16, 0] }, 8)
        .sph(0.11, { c: 0x6a4028, p: [0, -0.36, 0] }, 7);
      g.b(I['leg' + n])
        .cyl(0.15, 0.13, 0.36, { c: P, c2: P2, p: [0, -0.22, 0] }, 8)
        .b(I['shin' + n])
        .sph(0.13, { c: P, p: [0, 0, 0.03] }, 7)
        .cyl(0.12, 0.14, 0.34, { c: P, c2: P2, p: [0, -0.2, 0] }, 8)
        .box(0.2, 0.12, 0.36, { c: P2, p: [0, -0.38, 0.06], t: [0.8] });
    }
    g.b(I.door);
    for (let i = 0; i < 5; i++) {
      g.box(0.21, 1.86 + (i === 2 ? 0.12 : i % 4 ? 0.06 : 0), 0.11, {
        c: [0x8a5a34, 0x7a4c2c, 0x946038, 0x7e5030, 0x8a5a34][i],
        c2: 0x3e2418,
        p: [-0.44 + i * 0.22, 0.96 + (i === 2 ? 0.06 : 0), 0],
      });
    }
    for (const y of [0.42, 1.44]) {
      g.box(1.16, 0.13, 0.05, { c: P2, p: [0, y, 0.075] });
      for (const x of [-0.45, 0, 0.45]) g.sph(0.045, { c: P, p: [x, y, 0.11] }, 5);
    }
    g.tor(0.13, 0.03, { c: GO, p: [0.3, 0.92, 0.12] }, TAU, 10);
    g.box(0.05, 0.5, 0.05, { c: 0x2a1812, p: [-0.24, 1.0, 0.055], r: [0, 0, 0.7] });
    g.box(0.05, 0.42, 0.05, { c: 0x2a1812, p: [-0.1, 0.74, 0.055], r: [0, 0, 0.55] });
    g.b(I.sword);
    g.cyl(0.035, 0.035, 0.26, { c: 0x6a4028, p: [0, 0, -0.02], r: [1.57, 0, 0] }, 6);
    g.box(0.36, 0.06, 0.07, { c: GO, p: [0, 0, 0.13] });
    g.box(0.13, 0.035, 1.0, { c: 0xe8eefc, c2: 0x9aa4bc, p: [0, 0, 0.66] });
    g.cone(0.075, 0.16, { c: 0xe8eefc, p: [0, 0, 1.23], r: [1.57, 0, 0], s: [1, 1, 0.3] }, 4);
  },
  (r, n) => {
    const t = n.t;
    const b = S(t * 1.5);
    const z = 1 - n.near;
    r.pos('hips', 0, 0, 0);
    r.set('hips', 0, 0.12, -0.03);
    r.set('torso', 0.02 + b * 0.02, -0.12 * z, 0.03);
    heed(r, n, 0.05);
    r.set('plume', b * 0.06);
    r.set('cape', 0.1 + S(t * 1.1) * 0.06, 0, S(t * 0.8) * 0.03);
    r.set('door', -0.06, 0.32, 0.05);
    r.set('armL', -0.42, 0, 0.36);
    r.set('foreL', -0.7, 0, -0.1);
    r.set('legL', -0.05, 0.1, 0.1);
    r.set('legR', 0.08, -0.2, -0.12);
    r.set('shinL', 0.05);
    r.set('shinR', 0.1);
    // left alone they practise a slow cut; with company the sword goes over the shoulder
    if (z > 0.5) {
      const c = (t % 3.2) / 3.2;
      const k = c < 0.45 ? c / 0.45 : Math.max(0, 1 - (c - 0.45) / 0.09);
      r.set('armR', -0.7 - k * 1.6, 0, -0.16);
      r.set('foreR', -0.5 - k * 0.5);
      r.set('sword', 0.2, 0, 0);
      r.rate = 18;
    } else {
      r.set('armR', -0.55 - (n.talk > 0 ? S(t * 5) * 0.06 : 0), 0, -0.3);
      r.set('foreR', -1.7, 0, 0.1);
      r.set('sword', -0.75, 0, 0.2);
    }
  },
  0.034,
);

// ------------------------------------------------ Fen: a hat like a hillside, and something growing in every pocket
FOLK.fen = mk(
  {
    body: [null, 0, 0, 0],
    torso: ['body', 0, 0.62, 0],
    head: ['torso', 0, 0.5, 0.08],
    hat: ['head', 0, 0.3, -0.12],
    armL: ['torso', 0.34, 0.36, 0.04],
    foreL: ['armL', 0, -0.34, 0],
    armR: ['torso', -0.34, 0.36, 0.04],
    foreR: ['armR', 0, -0.34, 0],
    can: ['foreR', 0, -0.36, 0.06],
    pack: ['torso', 0, 0.2, -0.3],
  },
  (g, I) => {
    const M = 0x6a9a44;
    const M2 = 0x284a2c;
    const B = 0x8a5e3a;
    const B2 = 0x3c2618;
    const SK = 0x9aa86a;
    g.b(I.body);
    for (const q of [-1, 1]) g.box(0.24, 0.2, 0.42, { c: B, c2: B2, p: [q * 0.19, 0.1, 0.1], t: [0.8] });
    g.lathe(
      [
        [0.5, 0.1],
        [0.56, 0.3],
        [0.46, 0.6],
        [0.36, 0.76],
      ],
      { c: B, c2: B2 },
      9,
    );
    ring(9, (a, i) =>
      g.ico(0.13 + (i % 3) * 0.04, { c: M, c2: M2, p: [S(a) * 0.5, 0.2 + (i % 2) * 0.12, K(a) * 0.5] }, 0),
    );
    g.b(I.torso);
    g.lathe(
      [
        [0.38, 0],
        [0.42, 0.2],
        [0.34, 0.42],
        [0.16, 0.54],
      ],
      { c: 0xb07a44, c2: 0x5a3a24 },
      9,
    );
    g.box(0.42, 0.5, 0.06, { c: 0x4a6a8a, c2: 0x2a3c54, p: [0, 0.12, 0.37], r: [-0.08, 0, 0], t: [0.8] });
    g.box(0.24, 0.16, 0.06, { c: 0x5a7c9c, p: [0, 0.06, 0.42] });
    for (const x of [-0.06, 0.05]) {
      g.cyl(0.014, 0.014, 0.2, { c: M, p: [x, 0.2, 0.44], r: [0.1, 0, x * 3] }, 4);
      g.sph(0.045, { c: x > 0 ? 0xffd060 : 0xff8ab0, glow: 0.9, p: [x * 1.4, 0.31, 0.45] }, 6);
    }
    g.lathe(
      [
        [0.4, 0.26],
        [0.34, 0.44],
        [0.18, 0.54],
      ],
      { c: M, c2: M2 },
      9,
    );
    g.b(I.head);
    g.sph(0.29, { c: SK, c2: 0x6a7c4c, p: [0, 0.14, 0], s: [1.05, 0.95, 1] }, 9);
    g.cone(0.075, 0.3, { c: 0xb0b878, c2: 0x8a7a4a, p: [0, 0.1, 0.34], r: [1.75, 0, 0] }, 6);
    for (const q of [-1, 1]) {
      g.sph(0.058, { c: 0x1c2414, p: [q * 0.125, 0.21, 0.25], s: [1, 1.3, 0.6] }, 6);
      g.sph(0.02, { c: 0xffffff, glow: 1, p: [q * 0.125 + 0.015, 0.24, 0.29] }, 4);
      g.cone(0.07, 0.24, { c: SK, p: [q * 0.29, 0.12, 0], r: [0, 0, -q * 1.3] }, 5);
    }
    ring(7, (a, i) => {
      if (K(a) > -0.2) {
        g.cone(
          0.07,
          0.24 + (i % 2) * 0.1,
          {
            c: M,
            c2: 0xb8c878,
            p: [S(a) * 0.17, -0.1, 0.02 + K(a) * 0.16],
            r: [Math.PI - 0.2, 0, S(a) * 0.3],
          },
          4,
        );
      }
    });
    g.b(I.hat);
    g.lathe(
      [
        [0.72, -0.05],
        [0.6, 0.03],
        [0.4, 0.14],
        [0.36, 0.3],
        [0.22, 0.52],
        [0.02, 0.56],
      ],
      { c: M, c2: M2, s: [1, 1, 0.94] },
      11,
    );
    g.tor(0.385, 0.05, { c: 0xc89048, p: [0, 0.17, 0], r: [1.57, 0, 0] }, TAU, 12);
    for (const [a, d, y, s, c] of [
      [1.2, 0.5, 0.08, 1, 0xffd060],
      [2.4, 0.52, 0.06, 0.8, 0xff8ab0],
      [4.0, 0.5, 0.08, 1.1, 0xffd060],
      [5.0, 0.48, 0.1, 0.8, 0x9ae0ff],
    ]) {
      const x = S(a) * d;
      const z = K(a) * d;
      g.cyl(0.015, 0.02, 0.24 * s, { c: 0x8ac850, p: [x, y + 0.12 * s, z] }, 4);
      g.cone(0.085 * s, 0.14 * s, { c, c2: 0xfff0c0, glow: 1.1, p: [x, y + 0.26 * s, z], r: [Math.PI, 0, 0.3] }, 6);
    }
    g.dome(0.11, { c: 0xe85a4a, c2: 0x8a2c2c, p: [-0.12, 0.5, 0.06], r: [0, 0, 0.2] }, 1.6, 8);
    for (const [n] of LR) {
      g.b(I['arm' + n])
        .cap(0.12, 0.22, { c: 0xb07a44, c2: 0x5a3a24, p: [0, -0.16, 0] }, 7)
        .b(I['fore' + n])
        .cyl(0.11, 0.15, 0.24, { c: 0xb07a44, c2: 0x5a3a24, p: [0, -0.14, 0] }, 7)
        .sph(0.12, { c: SK, p: [0, -0.32, 0] }, 7);
    }
    g.b(I.can);
    g.cyl(0.19, 0.22, 0.34, { c: 0x5ab0a8, c2: 0x2a5a5e, p: [0, -0.18, 0.06] }, 9);
    g.tube(
      [
        [0, -0.24, 0.24],
        [0, -0.14, 0.46],
        [0, 0.04, 0.6],
      ],
      0.045,
      { c: 0x5ab0a8 },
      6,
    );
    g.cyl(0.11, 0.05, 0.1, { c: 0xe0ab52, p: [0, 0.08, 0.63], r: [0.7, 0, 0] }, 8);
    g.tor(0.15, 0.028, { c: 0xe0ab52, p: [0, 0.02, 0.04], r: [0, 1.57, 0] }, Math.PI, 8);
    g.b(I.pack);
    g.cyl(0.24, 0.2, 0.42, { c: 0xb87048, c2: 0x6a3824, p: [0, 0.06, -0.06] }, 8);
    for (const [x, h, a] of [
      [-0.1, 0.6, 0.3],
      [0.04, 0.85, -0.05],
      [0.13, 0.55, -0.35],
    ]) {
      g.cyl(0.02, 0.03, h, { c: 0x6a9a44, p: [x - S(a) * h * 0.4, 0.2 + h / 2, -0.06], r: [0, 0, a] }, 4);
      g.oct(0.13, {
        c: 0x9ad860,
        c2: 0x3c7a34,
        p: [x - S(a) * h * 0.85, 0.2 + h, -0.06],
        s: [0.7, 1.4, 0.35],
        r: [0, 0, a],
      });
    }
  },
  (r, n) => {
    const t = n.t;
    const b = S(t * 1.4);
    const z = 1 - n.near;
    r.pos('body', 0, 0, 0);
    r.set('body', 0, 0, S(t * 0.7) * 0.03);
    r.set('torso', 0.1 + z * 0.2 + b * 0.02);
    heed(r, n, 0.12);
    r.set('hat', -0.5 + b * 0.03 + S(n.nod * 9) * 0.1, 0, S(t * 1.1) * 0.03);
    r.set('pack', 0, 0, S(t * 1.2) * 0.05);
    r.set('armR', -0.95 - n.near * 0.1, 0, -0.1 + S(t * 0.9) * 0.1 * z);
    r.set('foreR', -0.45, 0, 0);
    r.set('can', 1.25 + z * 0.35, 0, 0);
    r.set('armL', -0.3 - (n.talk > 0 ? 0.5 + S(t * 4) * 0.2 : 0), 0, 0.3);
    r.set('foreL', -0.8, 0, -0.1);
  },
  0.034,
);

// ------------------------------- Cresset: the Spire's doorward. Two horns, no face, and a fire that has never been out
FOLK.cresset = mk(
  {
    body: [null, 0, 0, 0],
    torso: ['body', 0, 1.24, 0],
    head: ['torso', 0, 0.72, 0.12],
    armL: ['torso', 0.42, 0.5, 0.04],
    foreL: ['armL', 0, -0.5, 0],
    armR: ['torso', -0.42, 0.5, 0.04],
    foreR: ['armR', 0, -0.5, 0],
    staff: ['foreR', 0, -0.5, 0],
    fire: ['staff', 0, 1.9, 0],
    veil: ['head', 0, -0.06, 0.2],
  },
  (g, I) => {
    const C = 0x7a1c2a;
    const D = 0x1e0a14;
    const IR = 0x3c3444;
    const IR2 = 0x18121e;
    const HO = 0xe8d4b0;
    const HO2 = 0x7a5238;
    const EM = 0xff7a2a;
    g.b(I.body);
    g.lathe(
      [
        [0.72, 0],
        [0.6, 0.3],
        [0.44, 0.85],
        [0.36, 1.32],
      ],
      { c: C, c2: D },
      9,
    );
    ring(8, (a, i) =>
      g.ext(
        [
          [-0.16, 0],
          [0.16, 0],
          [0.12, -0.3 - (i % 3) * 0.06],
          [0, -0.42 + (i % 2) * 0.1],
          [-0.12, -0.28],
        ],
        0.03,
        { c: 0x4a0e1a, c2: D, p: [S(a) * 0.66, 0.42, K(a) * 0.66], r: [-0.26, a, 0] },
      ),
    );
    g.tor(0.42, 0.055, { c: IR, p: [0, 1.12, 0], r: [1.57, 0, 0] }, TAU, 12);
    for (const q of [-1, 0, 1]) {
      g.cyl(0.02, 0.02, 0.36, { c: IR, p: [q * 0.2, 0.9, 0.46 - Math.abs(q) * 0.05] }, 4);
      g.oct(0.08, {
        c: q ? IR : EM,
        glow: q ? 0 : 1.3,
        p: [q * 0.2, 0.68, 0.48 - Math.abs(q) * 0.05],
        s: [0.8, 1.4, 0.5],
      });
    }
    g.b(I.torso);
    g.lathe(
      [
        [0.36, 0],
        [0.46, 0.28],
        [0.44, 0.52],
        [0.2, 0.74],
      ],
      { c: C, c2: 0x4a0e1a, s: [1, 1, 0.84] },
      9,
    );
    g.lathe(
      [
        [0.74, 0.26],
        [0.62, 0.46],
        [0.36, 0.68],
        [0.18, 0.76],
      ],
      { c: IR, c2: IR2, s: [1, 1, 0.84] },
      9,
    );
    ring(9, (a) =>
      g.cone(
        0.05,
        0.2,
        { c: IR, c2: IR2, p: [S(a) * 0.7, 0.24, K(a) * 0.6], r: [Math.PI - 0.3 * K(a), 0, -0.3 * S(a)] },
        4,
      ),
    );
    for (let i = -1; i < 2; i++) {
      g.box(0.03, 0.18, 0.03, { c: EM, glow: 1.4, p: [i * 0.13, 0.2, 0.405], r: [-0.15, 0, 0] });
    }
    g.b(I.head);
    g.lathe(
      [
        [0.3, -0.12],
        [0.33, 0.08],
        [0.26, 0.34],
        [0.08, 0.5],
      ],
      { c: C, c2: 0x4a0e1a, s: [1, 1, 1.1] },
      9,
    );
    g.sph(0.23, { c: 0x0c0408, p: [0, 0.1, 0.14] }, 8);
    for (const q of [-1, 1]) {
      g.box(0.075, 0.035, 0.03, { c: 0xffb050, glow: 2.4, p: [q * 0.09, 0.14, 0.355], r: [0, 0, q * 0.3] });
      g.tube(
        [
          [q * 0.24, 0.24, 0],
          [q * 0.52, 0.34, 0.02],
          [q * 0.7, 0.62, 0.06],
          [q * 0.6, 0.98, 0.16],
        ],
        0.1,
        { c: HO2, c2: HO },
        7,
        0.02,
      );
      g.tor(0.115, 0.03, { c: IR, p: [q * 0.31, 0.26, 0], r: [0, 1.4, 0] }, TAU, 8);
    }
    g.cone(0.09, 0.3, { c: IR, p: [0, 0.44, 0.16], r: [0.5, 0, 0] }, 4);
    g.b(I.veil);
    for (let i = -2; i < 3; i++) {
      g.box(0.02, 0.34 - Math.abs(i) * 0.05, 0.02, {
        c: IR,
        p: [i * 0.075, -0.16, 0.14 - Math.abs(i) * 0.02],
      });
    }
    for (const [n] of LR) {
      g.b(I['arm' + n])
        .cap(0.14, 0.32, { c: C, c2: 0x4a0e1a, p: [0, -0.22, 0] }, 7)
        .b(I['fore' + n])
        .cyl(0.13, 0.24, 0.46, { c: C, c2: D, p: [0, -0.22, 0] }, 7)
        .sph(0.11, { c: IR, p: [0, -0.5, 0] }, 6);
      for (let i = -1; i < 2; i++) {
        g.cone(0.03, 0.18, { c: IR, p: [i * 0.055, -0.62, 0.03], r: [Math.PI, 0, 0] }, 4);
      }
    }
    g.b(I.staff);
    g.cyl(0.045, 0.055, 3.3, { c: IR, c2: IR2, p: [0, 0.2, 0] }, 7);
    for (const y of [0.5, 1.2]) g.tor(0.07, 0.025, { c: 0xb8803c, p: [0, y, 0], r: [1.57, 0, 0] }, TAU, 8);
    g.lathe(
      [
        [0.06, 1.7],
        [0.26, 1.86],
        [0.34, 2.1],
      ],
      { c: IR, c2: IR2 },
      8,
    );
    ring(6, (a) =>
      g.tube(
        [
          [S(a) * 0.32, 2.05, K(a) * 0.32],
          [S(a) * 0.42, 2.3, K(a) * 0.42],
          [S(a) * 0.3, 2.56, K(a) * 0.3],
        ],
        0.035,
        { c: IR },
        5,
        0.01,
      ),
    );
    g.b(I.fire);
    g.ico(0.24, { c: 0xffc050, c2: EM, glow: 2.2, p: [0, 0.18, 0], s: [1, 0.8, 1] }, 1);
    g.cone(0.19, 0.6, { c: EM, c2: 0xffe080, glow: 2.2, p: [0, 0.52, 0] }, 6);
    for (const [x, z, h] of [
      [0.12, 0.05, 0.36],
      [-0.1, 0.08, 0.44],
      [0, -0.13, 0.34],
    ]) {
      g.cone(0.09, h, { c: 0xff9a3a, glow: 2, p: [x, 0.34, z], r: [0, 0, -x * 2] }, 5);
    }
  },
  (r, n) => {
    const t = n.t;
    const b = S(t * 0.9);
    const z = 1 - n.near;
    r.pos('body', 0, 0, 0);
    r.set('body', 0.02 + b * 0.01, 0, S(t * 0.5) * 0.015);
    r.set('torso', 0.1 - n.near * 0.04 + b * 0.015);
    heed(r, n, 0.18, 0.7);
    r.set('veil', S(t * 1.6) * 0.06);
    r.set('armR', -0.78, 0, -0.26);
    r.set('foreR', -0.62, 0, 0.1);
    r.set('staff', 1.38, 0, 0.2);
    r.pos('fire', 0, S(t * 9) * 0.02, 0);
    r.set('fire', 0, t * 1.3, S(t * 7) * 0.06);
    r.sc('fire', 1 + S(t * 11) * 0.06);
    r.set('armL', -0.2 - n.near * 0.55, 0, 0.16);
    r.set('foreL', -0.75 + z * 0.2 + (n.talk > 0 ? S(t * 3) * 0.12 : 0), 0, -0.3);
  },
  0.038,
);

// ------------------------------------------------ the keeper of the One-Armed Saint: a belly, and a man somewhere behind it
FOLK.brian = mk(
  man({
    sh: 0.5,
    hip: 0.62,
    arm: 0.38,
    sy: 0.74,
    neck: 0.98,
    lx: 0.24,
    more: {
      belly: ['torso', 0, 0.32, 0.16],
      hat: ['head', 0, 0.42, -0.03],
      coin: ['foreL', 0, -0.44, 0.06],
      bucket: [null, 0.95, 0, 0.35],
    },
  }),
  (g, I) => {
    const RED = 0xc23a3e;
    const RED2 = 0x7a1e2c;
    const CREAM = 0xf2dfb8;
    const PINK = 0xe6a07c;
    const PINK2 = 0xb0644e;
    const PLUM = 0x5a2f5c;
    const PLUM2 = 0x2c1734;
    const TROUSERS = 0x3a4662;
    const BOOT = 0x3a221c;
    const GOLD = 0xffc65a;
    g.b(I.hips);
    g.sph(0.46, { c: TROUSERS, c2: 0x1c2236, p: [0, 0.02, 0], s: [1.15, 0.72, 1] }, 10);

    g.b(I.torso);
    g.lathe(
      [
        [0.5, 0.05],
        [0.62, 0.34],
        [0.58, 0.68],
        [0.36, 0.92],
        [0.16, 1.0],
      ],
      { c: PLUM, c2: PLUM2, s: [1, 1, 0.84] },
      11,
    );

    // the shirt gave up halfway: rings of red and cream, and below them the belly itself
    g.b(I.belly);
    g.sph(0.62, { c: PINK, c2: PINK2, s: [1.04, 0.98, 1] }, 14);
    g.dome(0.645, { c: CREAM, c2: 0xc8a880, p: [0, 0.02, 0], s: [1.04, 0.98, 1] }, 1.5, 14);
    for (const y of [0.1, 0.28, 0.44]) {
      const r = Math.sqrt(0.645 * 0.645 - y * y);
      g.tor(r, 0.045, { c: RED, c2: RED2, p: [0, y, 0], r: [1.57, 0, 0], s: [1.04, 1, 1] }, TAU, 16);
    }
    g.sph(0.045, { c: 0x6a3430, p: [0, -0.16, 0.6], s: [1, 1.3, 0.5] }, 6);
    for (const s of [-1, 1]) {
      g.tube(
        [
          [s * 0.3, 0.52, -0.1],
          [s * 0.36, 0.42, 0.36],
          [s * 0.35, 0.08, 0.55],
          [s * 0.3, -0.3, 0.48],
        ],
        0.045,
        { c: PLUM, c2: PLUM2 },
        6,
        0.045,
      );
      g.cyl(0.06, 0.06, 0.03, { c: GOLD, p: [s * 0.3, -0.29, 0.52], r: [1.9, 0, 0] }, 8);
    }
    g.tor(0.55, 0.06, { c: BOOT, p: [0, -0.35, -0.02], r: [1.42, 0, 0] }, TAU, 14);
    g.box(0.24, 0.18, 0.07, { c: GOLD, c2: 0x9a6424, p: [0, -0.42, 0.53], r: [0.35, 0, 0] });

    g.b(I.head);
    g.sph(0.27, { c: PINK, c2: PINK2, p: [0, 0.18, 0], s: [1.08, 1, 1] }, 11);
    g.sph(0.25, { c: PINK, c2: PINK2, p: [0, 0.0, 0.06], s: [1.25, 0.62, 1.05] }, 10); // the second chin
    g.sph(0.085, { c: 0xd8604e, p: [0, 0.18, 0.28] }, 7);
    for (const s of [-1, 1]) {
      g.sph(0.09, { c: 0xe07a62, p: [s * 0.18, 0.12, 0.2] }, 6);
      g.sph(0.034, { c: 0x201018, p: [s * 0.1, 0.27, 0.245] }, 6);
      g.box(0.13, 0.045, 0.06, { c: 0x5a2f22, p: [s * 0.11, 0.34, 0.23], r: [0, 0, s * 0.25] });
      g.sph(0.07, { c: PINK, c2: PINK2, p: [s * 0.29, 0.18, 0] }, 6);
      g.tube(
        [
          [0, 0.09, 0.29],
          [s * 0.14, 0.05, 0.29],
          [s * 0.28, 0.09, 0.22],
          [s * 0.33, 0.21, 0.2],
        ],
        0.055,
        { c: 0x5a2f22, c2: 0x8a4a2c },
        6,
        0.016,
      );
    }
    g.tor(0.2, 0.05, { c: RED, c2: RED2, p: [0, -0.1, 0.06], r: [1.4, 0, 0], s: [1.2, 1, 1] }, TAU, 10);

    // a hat two sizes too small, with a candle for working hours
    g.b(I.hat);
    g.cyl(0.29, 0.29, 0.035, { c: PLUM, c2: PLUM2, p: [0, 0, 0] }, 12);
    g.cyl(0.17, 0.19, 0.2, { c: PLUM, c2: PLUM2, p: [0, 0.11, 0] }, 10);
    g.tor(0.19, 0.028, { c: GOLD, p: [0, 0.05, 0], r: [1.57, 0, 0] }, TAU, 10);
    g.cyl(0.045, 0.055, 0.16, { c: CREAM, c2: 0xb09060, p: [0, 0.29, 0] }, 6);
    g.cone(0.045, 0.14, { c: 0xffd070, glow: 2.2, p: [0, 0.44, 0] }, 6);

    for (const [n] of LR) {
      g.b(I['arm' + n]);
      g.cap(0.17, 0.2, { c: CREAM, c2: 0xc8a880, p: [0, -0.15, 0] }, 8);
      g.tor(0.17, 0.035, { c: RED, p: [0, -0.1, 0], r: [1.57, 0, 0] }, TAU, 9);
      g.tor(0.16, 0.035, { c: RED, p: [0, -0.25, 0], r: [1.57, 0, 0] }, TAU, 9);
      g.b(I['fore' + n]);
      g.cyl(0.15, 0.11, 0.3, { c: PINK, c2: PINK2, p: [0, -0.16, 0] }, 8);
      g.sph(0.13, { c: PINK, c2: PINK2, p: [0, -0.36, 0] }, 8);
      for (let i = -1; i < 2; i++) g.cap(0.042, 0.08, { c: PINK, p: [i * 0.07, -0.47, 0.02] }, 5);
      g.b(I['leg' + n]);
      g.cap(0.2, 0.12, { c: TROUSERS, c2: 0x1c2236, p: [0, -0.14, 0] }, 8);
      g.b(I['shin' + n]);
      g.cyl(0.18, 0.15, 0.24, { c: TROUSERS, c2: 0x1c2236, p: [0, -0.08, 0] }, 8);
      g.box(0.26, 0.15, 0.42, { c: BOOT, p: [0, -0.21, 0.07], t: [0.85] });
    }
    g.b(I.coin);
    g.cyl(0.11, 0.11, 0.03, { c: GOLD, glow: 0.8, r: [1.57, 0, 0] }, 10);

    // what other people lost
    g.b(I.bucket);
    g.cyl(0.36, 0.27, 0.44, { c: 0x8a5c3a, c2: 0x3e2418, p: [0, 0.22, 0] }, 10);
    for (const y of [0.1, 0.36]) g.tor(0.275 + y * 0.2, 0.025, { c: 0x8a8aa4, p: [0, y, 0], r: [1.57, 0, 0] }, TAU, 12);
    g.dome(0.32, { c: GOLD, c2: 0xb87a2c, glow: 0.25, p: [0, 0.42, 0], s: [1, 0.55, 1] }, 1.57, 9);
    ring(7, (a, i) =>
      g.cyl(0.09, 0.09, 0.03, { c: GOLD, glow: 0.3, p: [S(a) * 0.2, 0.53, Math.cos(a) * 0.2], r: [a, i, 0.5] }, 8),
    );
  },
  (r, n) => {
    const { t, cheer } = n;
    const b = S(t * 1.5);
    const up = Math.min(1, cheer * 3); // both arms in the air
    const laugh = Math.max(up, Math.min(1, n.talk * 2)) * S(t * 17);
    r.pos('hips', 0, up * Math.abs(S(t * 11)) * 0.16, 0);
    r.set('torso', -0.1 - up * 0.12 + b * 0.015, 0, S(t * 0.8) * 0.035);
    r.sc('belly', 1 + b * 0.02 + laugh * 0.03);
    r.pos('belly', 0, laugh * 0.035, 0);
    heed(r, n, 0.12);
    r.set('hat', -0.06, 0, -0.14 + laugh * 0.05);
    for (const [q, s] of LR) r.set('leg' + q, 0, s * 0.35, s * 0.1);

    // a coin goes up from the left hand and comes back; the right hand rests on what it is proud of
    const k = (t * 0.8) % 1;
    const toss = up > 0 ? 0 : Math.max(0, S(k * 5.2)) * (k < 0.6 ? 1 : 0);
    r.set('armL', -0.75 - up * 2.1, 0, 0.32 + up * 0.2);
    r.set('foreL', -1.15 + up * 0.85 - toss * 0.15);
    r.pos('coin', 0, 0, 0.12 + toss * 0.95);
    r.set('coin', toss * 9, 0, 0);
    const show = n.talk > 0 && !up ? 1 : 0; // "look at her"
    r.set('armR', -0.55 - up * 2.3 - show * 0.5, 0, -0.42 - show * 0.75 - up * 0.1);
    r.set('foreR', -1.25 + up * 0.95 + show * 0.9, 0, 0.75 * (1 - show) * (1 - up));
  },
);
