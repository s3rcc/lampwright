// Nine Lampwrights: how each is built and how each moves. A body is one mesh on up to 24 bones; a motion is
// a set of poses.
// Tell them apart from the outline alone: a scarf, a hood, a headstone, antlers, a bell, a boiler, a sou'wester,
// a crown of candles, a fish's tail.
import { Geo } from '../render/geo.js';
import { Rig } from '../render/rig.js';
import { TAU } from '../core/utils.js';
import { pilgrimDef } from './pilgrim.js';
import { styliteDef } from './stylite.js';
import { votive } from './votives.js';
import { arm } from './weapons.js';

const GOLD = 0xffc65a;
const LEA = 0x5a3428;
const HOT = 0xffa030;
const IRON = 0x5a5e74;
const IRON2 = 0x2c2e40;

/** one skeleton, different proportions: w shoulders, l legs, a arms, t torso, h hip width */
const bones = ({ w = 1, l = 1, a = 1, t = 1, h = 1, lamp = [0.27, 0, 0.02], ...more } = {}) => ({
  hips: [null, 0, 0.92 * l, 0],
  torso: ['hips', 0, 0.1, 0],
  head: ['torso', 0, 0.62 * t, 0.01],
  hair: ['head', 0, 0.2, -0.16],
  armL: ['torso', 0.25 * w, 0.5 * t, 0],
  foreL: ['armL', 0.02, -0.3 * a, 0],
  armR: ['torso', -0.25 * w, 0.5 * t, 0],
  foreR: ['armR', -0.02, -0.3 * a, 0],
  wR: ['foreR', 0, -0.32 * a, 0],
  wL: ['foreL', 0, -0.32 * a, 0],
  legL: ['hips', 0.12 * h, 0, 0],
  shinL: ['legL', 0, -0.43 * l, 0],
  legR: ['hips', -0.12 * h, 0, 0],
  shinR: ['legR', 0, -0.43 * l, 0],
  sc1: ['torso', 0.06, 0.52 * t, -0.16],
  sc2: ['sc1', 0, -0.05, -0.36],
  sc3: ['sc2', 0, -0.05, -0.36],
  skF: ['hips', 0, 0, 0.1],
  skB: ['hips', 0, 0, -0.1],
  lamp: ['hips', ...lamp],
  ...more,
  footL: ['shinL', 0, -0.4 * l, 0],
  footR: ['shinR', 0, -0.4 * l, 0],
});

/** how high the foam climbs toward the middle of a swell */
const S5 = [0, 0.015, 0.035, 0.06, 0.09, 0.11];

/** two arms and two legs in one go */
const limbs = (g, I, o) => {
  const {
    a = 1,
    l = 1,
    r = 1,
    q = 1,
    sleeve,
    cuff,
    cuff2,
    hand,
    handL,
    thigh,
    boot,
    boot2,
    ring = GOLD,
    foot = 0x4a2a20,
  } = o;
  for (const [A, F, s] of [
    [I.armL, I.foreL, 1],
    [I.armR, I.foreR, -1],
  ]) {
    g.b(A);
    g.cap(0.065 * r, 0.22 * a, { c: (s > 0 && o.sleeveL) || sleeve, p: [0, -0.14 * a, 0] });
    g.b(F);
    g.cyl(0.075 * r, 0.06 * r, 0.22 * a, { c: cuff, c2: cuff2, p: [0, -0.13 * a, 0] }, 8);
    const lit = s > 0 && handL;
    g.sph(0.062 * r, { c: lit || hand, glow: lit ? 0.7 : 0, p: [0, -0.3 * a, 0] }, 8);
    if (ring) g.cyl(0.08 * r, 0.08 * r, 0.03, { c: ring, p: [0, -0.03, 0] }, 8);
  }
  for (const [A, F, T] of [
    [I.legL, I.shinL, I.footL],
    [I.legR, I.shinR, I.footR],
  ]) {
    g.b(A);
    g.cap(0.085 * q, 0.28 * l, { c: thigh, p: [0, -0.2 * l, 0] });
    g.b(F);
    g.cyl(0.085 * q, 0.065 * q, 0.38 * l, { c: boot, c2: boot2, p: [0, -0.2 * l, 0] }, 8);
    if (ring) g.cyl(0.097 * q, 0.097 * q, 0.04, { c: ring, p: [0, -0.04, 0] }, 8);
    g.b(T);
    g.box(0.11 * q, 0.09, 0.24 * q, { c: foot, p: [0, -0.04 * l, 0.045], t: [0.85, 0.85] });
  }
};

const lantern = (g, I, c = 0xffc050, m = GOLD, k = 1) => {
  g.b(I.lamp);
  g.tor(0.05 * k, 0.012, { c: m, p: [0, -0.04 * k, 0] }, TAU, 8);
  g.cone(0.095 * k, 0.08 * k, { c: m, p: [0, -0.1 * k, 0] }, 6);
  g.cyl(0.065 * k, 0.055 * k, 0.14 * k, { c, glow: 2.4, p: [0, -0.2 * k, 0] }, 6);
  g.cyl(0.085 * k, 0.085 * k, 0.03, { c: m, p: [0, -0.28 * k, 0] }, 6);
};

const eyes = (g, c, { x = 0.065, y = 0.155, z = 0.165, w = 0.045, h = 0.03, glow = 1.2, brow } = {}) => {
  for (const s of [-1, 1]) {
    g.box(w, h, 0.02, { c, glow, p: [s * x, y, z] });
    if (brow) g.box(w * 1.35, 0.013, 0.02, { c: brow, p: [s * x * 1.05, y + 0.04, z], r: [0, 0, s * 0.12] });
  }
};

/** a long cloth of three parts that streams behind */
const tail = (g, I, w, c, c2, len = 0.38, tip = 0.44) => {
  const p = (b, a, z) => {
    g.b(b);
    g.ext(
      [
        [-a, 0],
        [a, 0],
        [z, len],
        [-z, len],
      ],
      0.035,
      { c, c2, r: [-1.7, 0, 0] },
    );
  };
  p(I.sc1, w[0], w[1]);
  p(I.sc2, w[1], w[2]);
  g.b(I.sc3);
  g.ext(
    [
      [-w[2], 0],
      [w[2], 0],
      [w[3], len],
      [w[3] * 0.2, len * 0.72],
      [-w[3] * 0.8, tip],
    ],
    0.03,
    { c, c2, r: [-1.7, 0, 0] },
  );
};

const SKIN = 0xf0c0a0;

export const BODY = {
  // -------------------------------------------------------- a long blue coat, a red scarf, one arm that never went out
  maren: {
    bones: bones(),

    geo(g, I) {
      const COAT = 0x3a4a9a;
      const COAT2 = 0x1c2050;
      const SCARF = 0xe0343e;
      const HAIR = 0xe8823a;
      g.b(I.hips);
      g.cyl(0.17, 0.21, 0.2, { c: COAT2, p: [0, 0.02, 0] });
      g.cyl(0.215, 0.215, 0.07, { c: LEA, p: [0, 0.08, 0] }, 12);
      g.box(0.09, 0.09, 0.03, { c: GOLD, glow: 0.2, p: [0, 0.08, 0.21] });
      for (const s of [-1, 1]) {
        g.box(0.12, 0.5, 0.3, {
          c: COAT,
          c2: COAT2,
          p: [s * 0.21, -0.2, 0],
          r: [0, 0, s * 0.14],
          t: [0.6, 0.8],
        });
      }
      g.b(I.skF);
      for (const s of [-1, 1]) {
        g.box(0.17, 0.5, 0.04, {
          c: COAT,
          c2: COAT2,
          p: [s * 0.11, -0.22, 0.08],
          r: [-0.12, 0, s * 0.1],
          t: [0.8, 1],
        });
        g.box(0.03, 0.5, 0.05, { c: GOLD, p: [s * 0.03, -0.22, 0.09], r: [-0.12, 0, s * 0.06] });
      }
      g.b(I.skB);
      g.ext(
        [
          [-0.2, 0],
          [0.2, 0],
          [0.3, -0.72],
          [0.12, -0.62],
          [0, -0.78],
          [-0.12, -0.62],
          [-0.3, -0.72],
        ],
        0.05,
        { c: COAT, c2: COAT2, p: [0, 0.03, -0.09], r: [0.16, 0, 0] },
      );
      g.ext(
        [
          [-0.025, 0],
          [0.025, 0],
          [0.02, -0.7],
          [-0.02, -0.7],
        ],
        0.06,
        { c: GOLD, p: [0, 0.03, -0.1], r: [0.16, 0, 0] },
      );
      g.b(I.torso);
      g.lathe(
        [
          [0.17, 0],
          [0.155, 0.14],
          [0.2, 0.34],
          [0.21, 0.46],
          [0.1, 0.58],
          [0.06, 0.62],
        ],
        { c: COAT, c2: COAT2, s: [1, 1, 0.78] },
        12,
      );
      g.box(0.05, 0.44, 0.03, { c: GOLD, p: [0, 0.28, 0.15], r: [-0.05, 0, 0] });
      g.tor(0.13, 0.055, { c: SCARF, p: [0, 0.56, 0], r: [1.4, 0, 0] }, TAU, 14);
      g.tor(0.11, 0.05, { c: 0xb8202c, p: [0, 0.5, 0.03], r: [1.2, 0, 0] }, TAU, 12);
      g.box(0.07, 0.6, 0.38, { c: LEA, p: [0, 0.26, 0], r: [0, 0, 0.62], s: [0.9, 1, 1] });
      for (const s of [-1, 1]) {
        g.dome(0.13, { c: s > 0 ? GOLD : COAT, p: [s * 0.25, 0.47, 0], s: [1, 0.8, 1] });
      }
      g.b(I.head);
      g.sph(0.17, { c: SKIN, p: [0, 0.14, 0.01], s: [0.95, 1.08, 0.98] }, 14);
      g.cone(0.025, 0.05, { c: SKIN, p: [0, 0.12, 0.185], r: [1.57, 0, 0] }, 4);
      eyes(g, 0xffe0a0, { brow: 0x7a3a1a });
      g.sph(0.2, { c: HAIR, c2: 0xa84420, p: [0, 0.19, -0.035], s: [1.04, 1, 1] }, 14);
      g.ext(
        [
          [-0.13, 0.08],
          [0.12, 0.08],
          [0.13, -0.03],
          [0.07, 0.02],
          [0.02, -0.04],
          [-0.05, 0.03],
          [-0.13, -0.06],
        ],
        0.05,
        { c: HAIR, p: [0, 0.27, 0.135], r: [-0.25, 0, 0] },
      );
      for (const s of [-1, 1]) {
        g.cone(0.055, 0.34, { c: HAIR, c2: 0xa84420, p: [s * 0.165, 0.07, 0.055], r: [Math.PI, 0, s * 0.08] }, 5);
        g.cone(0.045, 0.24, { c: 0xd87430, c2: 0xa84420, p: [s * 0.185, 0.1, -0.03], r: [Math.PI, 0, s * 0.16] }, 5);
      }
      g.tor(0.19, 0.016, { c: GOLD, p: [0, 0.25, 0], r: [1.45, 0, 0] }, TAU, 16);
      g.oct(0.035, { c: HOT, glow: 2, p: [0, 0.27, 0.19] });
      g.b(I.hair);
      g.tube(
        [
          [0, 0.04, 0],
          [0, -0.05, -0.12],
          [0.02, -0.3, -0.16],
          [0, -0.55, -0.1],
        ],
        0.085,
        { c: HAIR, c2: 0x9a3a1c },
        8,
        0.035,
      );
      g.tor(0.05, 0.02, { c: GOLD, p: [0.01, -0.42, -0.14], r: [1.4, 0, 0] }, TAU, 8);
      limbs(g, I, {
        sleeve: COAT,
        sleeveL: COAT2,
        cuff: LEA,
        cuff2: 0x3a1f1a,
        hand: SKIN,
        handL: HOT,
        thigh: 0x2a2440,
        boot: LEA,
        boot2: 0x3a2018,
      });
      g.b(I.foreL);
      for (let i = 0; i < 3; i++) {
        g.box(0.02, 0.07, 0.16, { c: HOT, glow: 1.8, p: [0, -0.07 - i * 0.07, 0], r: [0.4, 0, 0] });
      }
      tail(g, I, [0.08, 0.1, 0.12, 0.15], SCARF, 0xa81a2a);
      lantern(g, I);
    },
  },
  // --------------------------------------------- a deep hood with two lights in it, a ragged half-cape, stolen candles
  sorrel: {
    bones: bones({ w: 0.86, h: 0.9, l: 1.02, a: 0.98, t: 0.96, lamp: [-0.2, 0, -0.1] }),

    geo(g, I) {
      const PLUM = 0x8a3f7c;
      const PLUM2 = 0x3f1c44;
      const ROSE = 0xd84a78;
      const LEATHER = 0x3c2430;
      const WAX = 0xf6e6c4;
      g.b(I.hips);
      g.cyl(0.145, 0.18, 0.18, { c: LEATHER, p: [0, 0.02, 0] });
      g.tor(0.185, 0.03, { c: ROSE, p: [0, 0.08, 0], r: [1.57 + 0.16, 0.1, 0] }, TAU, 12);
      for (const [x, z, h] of [
        [-0.13, 0.13, 0.1],
        [-0.06, 0.17, 0.13],
        [0.12, 0.14, 0.08],
      ]) {
        g.cyl(0.026, 0.028, h, { c: WAX, p: [x, 0.03, z] }, 6);
        g.oct(0.018, { c: HOT, glow: 1.6, p: [x, 0.05 + h / 2, z], s: [1, 1.7, 1] });
      }
      g.b(I.skF);
      g.ext(
        [
          [-0.13, 0],
          [0.13, 0],
          [0.05, -0.42],
          [-0.04, -0.34],
        ],
        0.035,
        { c: PLUM, c2: PLUM2, p: [0, 0.02, 0.07], r: [-0.1, 0, 0] },
      );
      g.b(I.skB);
      for (const s of [-1, 1]) {
        g.ext(
          [
            [0, 0],
            [0.17, 0],
            [0.2, -0.5],
            [0.08, -0.66],
          ],
          0.035,
          { c: PLUM, c2: PLUM2, p: [s * 0.01, 0.03, -0.06], r: [0.14, 0, 0], s: [s, 1, 1] },
        );
      }
      g.b(I.torso);
      g.lathe(
        [
          [0.14, 0],
          [0.12, 0.14],
          [0.155, 0.33],
          [0.165, 0.44],
          [0.08, 0.56],
          [0.05, 0.6],
        ],
        { c: 0x6a3a62, c2: PLUM2, s: [1, 1, 0.76] },
        11,
      );
      for (const s of [-1, 1]) g.box(0.045, 0.56, 0.3, { c: LEA, p: [0, 0.26, 0], r: [0, 0, s * 0.55] });
      g.oct(0.045, { c: GOLD, glow: 0.4, p: [0, 0.27, 0.145] });
      g.cone(0.27, 0.3, { c: PLUM, c2: PLUM2, p: [0, 0.46, -0.01], s: [1, 1, 0.82] }, 9);
      g.tor(0.115, 0.05, { c: ROSE, p: [0, 0.55, 0.02], r: [1.35, 0, 0] }, TAU, 11);
      g.b(I.head);
      g.sph(0.145, { c: 0xd8a888, p: [0, 0.12, 0.02], s: [0.95, 1.05, 0.95] }, 11);
      g.box(0.2, 0.12, 0.12, { c: ROSE, c2: 0x8a2444, p: [0, 0.055, 0.1], t: [1, 0.8] });
      eyes(g, 0xffa8c8, { x: 0.058, y: 0.15, z: 0.155, w: 0.06, h: 0.026, glow: 2.2 });
      // the hood: an open shell with a point that falls back
      g.lathe(
        [
          [0.2, -0.05],
          [0.225, 0.08],
          [0.205, 0.23],
          [0.12, 0.33],
          [0.012, 0.37],
        ],
        { c: PLUM, c2: PLUM2, p: [0, 0, -0.045], s: [1, 1, 1.05] },
        10,
      );
      g.ext(
        [
          [-0.17, -0.08],
          [-0.2, 0.12],
          [-0.1, 0.27],
          [0, 0.31],
          [0.1, 0.27],
          [0.2, 0.12],
          [0.17, -0.08],
          [0.115, 0.02],
          [0.125, 0.14],
          [0.06, 0.215],
          [0, 0.23],
          [-0.06, 0.215],
          [-0.125, 0.14],
          [-0.115, 0.02],
        ],
        0.07,
        { c: 0xb866a4, c2: PLUM, p: [0, 0.01, 0.15] },
      );
      g.b(I.hair);
      g.cone(0.13, 0.42, { c: PLUM, c2: PLUM2, p: [0, 0.04, -0.13], r: [-2.05, 0, 0] }, 7);
      g.tube(
        [
          [0.1, -0.16, 0.1],
          [0.17, -0.3, 0.2],
          [0.13, -0.52, 0.22],
        ],
        0.036,
        { c: 0xf4f0ee, c2: 0xb0a0b0 },
        6,
        0.016,
      );
      limbs(g, I, {
        a: 0.98,
        l: 1.02,
        r: 0.86,
        q: 0.88,
        sleeve: 0x6a3a62,
        cuff: LEATHER,
        cuff2: 0x1c1018,
        hand: 0xd8a888,
        thigh: 0x2c1a2c,
        boot: LEATHER,
        boot2: 0x1c1018,
        ring: ROSE,
        foot: 0x2a1820,
      });
      tail(g, I, [0.17, 0.2, 0.18, 0.2], PLUM, PLUM2, 0.37, 0.5);
      lantern(g, I, 0xff9ac0, 0x8a5a6a, 0.8);
    },
  },
  // ------------------------- as wide as a door: iron half-helm, a tombstone on one shoulder, a beard, a chained shovel
  bram: {
    bones: bones({ w: 1.42, h: 1.3, l: 0.94, a: 1.1, t: 1.06, lamp: [0.36, 0.02, 0.08] }),

    geo(g, I) {
      const HIDE = 0x4a4058;
      const HIDE2 = 0x221c30;
      const STONE = 0x8a86a0;
      const STONE2 = 0x4a4660;
      const BEARD = 0xa49eac;
      const FLESH = 0xc99a80;
      const VIO = 0xb08aff;
      g.b(I.hips);
      g.cyl(0.26, 0.3, 0.24, { c: HIDE2, p: [0, 0.01, 0] }, 11);
      g.cyl(0.315, 0.315, 0.1, { c: LEA, p: [0, 0.09, 0] }, 12);
      g.cyl(0.09, 0.09, 0.05, { c: IRON, p: [0, 0.09, 0.3], r: [1.57, 0, 0] }, 8);
      g.oct(0.04, { c: VIO, glow: 1.4, p: [0, 0.09, 0.335] });
      g.b(I.skF);
      g.box(0.36, 0.62, 0.05, {
        c: 0x6a4a3a,
        c2: 0x2e1d18,
        p: [0, -0.26, 0.17],
        r: [-0.08, 0, 0],
        t: [0.86, 1],
      });
      g.box(0.3, 0.05, 0.06, { c: IRON, p: [0, -0.5, 0.2] });
      g.b(I.skB);
      g.ext(
        [
          [-0.27, 0],
          [0.27, 0],
          [0.32, -0.56],
          [0.1, -0.5],
          [-0.06, -0.62],
          [-0.32, -0.52],
        ],
        0.06,
        { c: HIDE, c2: HIDE2, p: [0, 0.03, -0.17], r: [0.12, 0, 0] },
      );
      g.b(I.torso);
      g.lathe(
        [
          [0.27, 0],
          [0.3, 0.16],
          [0.35, 0.36],
          [0.33, 0.5],
          [0.17, 0.62],
          [0.1, 0.66],
        ],
        { c: HIDE, c2: HIDE2, s: [1, 1, 0.8] },
        13,
      );
      g.box(0.42, 0.42, 0.06, {
        c: 0x6a4a3a,
        c2: 0x3c281e,
        p: [0, 0.2, 0.245],
        r: [-0.12, 0, 0],
        t: [0.8, 1],
      });
      for (const [x, y] of [
        [-0.14, 0.34],
        [0.14, 0.34],
        [-0.17, 0.07],
        [0.17, 0.07],
      ]) {
        g.oct(0.028, { c: IRON, p: [x, y, 0.29] });
      }
      for (let i = 0; i < 6; i++) {
        g.tor(
          0.042,
          0.014,
          {
            c: IRON,
            p: [-0.27 + i * 0.105, 0.5 - i * 0.075, 0.22 + Math.sin((i / 5) * 3.14) * 0.06],
            r: [i % 2 ? 0.3 : 1.4, 0.4, 0.6],
          },
          TAU,
          6,
        );
      }
      // the stone he carries: a headstone for a pauldron
      g.box(0.31, 0.4, 0.13, { c: STONE, c2: STONE2, p: [0.43, 0.63, 0], r: [0, 0, -0.32], t: [0.94, 1] });
      g.cyl(0.146, 0.146, 0.13, { c: STONE, p: [0.493, 0.815, 0], r: [1.57, 0.32, 0] }, 12);
      g.oct(0.075, { c: VIO, glow: 1.3, p: [0.45, 0.7, 0.03], r: [0, 0, -0.32], s: [0.62, 1.5, 0.8] });
      g.dome(0.17, { c: IRON, c2: IRON2, p: [-0.36, 0.5, 0], s: [1.05, 0.85, 1.05] }, 1.57, 10);
      g.tor(0.17, 0.022, { c: STONE, p: [-0.36, 0.5, 0], r: [1.57, 0, 0] }, TAU, 10);
      // a shovel across the back
      g.cyl(0.028, 0.028, 1.15, { c: 0x8a5632, c2: 0x4a2a1a, p: [0.02, 0.34, -0.33], r: [0, 0, 0.75] }, 6);
      g.ext(
        [
          [-0.12, 0.12],
          [0.12, 0.12],
          [0.13, -0.1],
          [0, -0.22],
          [-0.13, -0.1],
        ],
        0.035,
        { c: IRON, c2: 0x9aa0b8, p: [0.44, -0.08, -0.34], r: [0, 0, 0.75] },
      );
      g.box(0.18, 0.04, 0.045, { c: 0x8a5632, p: [-0.37, 0.76, -0.33], r: [0, 0, 0.75] });
      g.b(I.head);
      g.sph(0.19, { c: FLESH, p: [0, 0.13, 0.02], s: [1, 1.02, 0.95] }, 12);
      g.box(0.07, 0.07, 0.07, { c: FLESH, p: [0, 0.12, 0.2], t: [0.6, 0.7] });
      eyes(g, 0xd8c0ff, { x: 0.075, y: 0.155, z: 0.185, w: 0.05, h: 0.028, glow: 1.5, brow: 0x5a5460 });
      g.dome(0.215, { c: IRON, c2: IRON2, p: [0, 0.17, 0.005], s: [1, 1.05, 1.02] }, 1.5, 12);
      g.tor(0.213, 0.022, { c: 0x8a90a8, p: [0, 0.19, 0.005], r: [1.57, 0, 0] }, TAU, 12);
      g.box(0.04, 0.17, 0.03, { c: 0x8a90a8, p: [0, 0.15, 0.222] });
      g.box(0.035, 0.1, 0.4, { c: 0x8a90a8, p: [0, 0.39, 0], s: [1, 0.6, 1] });
      g.dome(
        0.185,
        { c: BEARD, c2: 0x6a6472, p: [0, 0.06, 0.045], r: [Math.PI, 0, 0], s: [0.98, 0.85, 0.95] },
        1.57,
        10,
      );
      for (const [x, y, h, a] of [
        [0, -0.13, 0.34, 0],
        [-0.09, -0.09, 0.26, -0.22],
        [0.09, -0.09, 0.26, 0.22],
      ]) {
        g.cone(0.075, h, { c: BEARD, c2: 0x6a6472, p: [x, y, 0.15], r: [Math.PI - 0.12, 0, a] }, 6);
      }
      for (const s of [-1, 1]) {
        g.cone(0.04, 0.17, { c: 0xb4aebc, p: [s * 0.075, 0.065, 0.205], r: [0, 0, s * 1.85] }, 5);
      }
      g.cyl(0.03, 0.03, 0.05, { c: GOLD, p: [-0.015, -0.16, 0.17] }, 6);
      g.b(I.hair);
      g.tube(
        [
          [0, -0.02, 0.02],
          [0, -0.16, -0.06],
          [0.02, -0.34, -0.05],
        ],
        0.07,
        { c: BEARD, c2: 0x5a5462 },
        5,
        0.03,
      );
      limbs(g, I, {
        a: 1.1,
        l: 0.94,
        r: 1.6,
        q: 1.45,
        sleeve: FLESH,
        cuff: IRON,
        cuff2: IRON2,
        hand: 0x5a4038,
        thigh: 0x342c40,
        boot: IRON,
        boot2: IRON2,
        ring: 0x8a90a8,
        foot: 0x34303c,
      });
      tail(g, I, [0.001, 0.001, 0.001, 0.001], HIDE, HIDE2, 0.02, 0.02);
      lantern(g, I, 0xd0a8ff, IRON, 1.15);
    },
  },
  // ----------------------------------------- tall and pale: a hart's antlers, white hair, a green cloak, a full quiver
  ilse: {
    bones: bones({ w: 0.9, h: 0.92, l: 1.1, a: 1.04, t: 1, lamp: [0.2, 0.02, -0.08] }),

    geo(g, I) {
      const MOSS = 0x3f7a5c;
      const MOSS2 = 0x173a32;
      const LINEN = 0xe8ecdc;
      const HAIR = 0xf2efe2;
      const HAIR2 = 0xa8b0b8;
      const HORN = 0xd8b888;
      g.b(I.hips);
      g.cyl(0.15, 0.2, 0.18, { c: LINEN, c2: 0x9ab09a, p: [0, 0.01, 0] }, 10);
      g.cyl(0.175, 0.175, 0.06, { c: LEA, p: [0, 0.09, 0] }, 11);
      g.oct(0.045, { c: GOLD, glow: 0.6, p: [0, 0.09, 0.18] });
      g.b(I.skF);
      for (const s of [-1, 1]) {
        g.ext(
          [
            [0, 0],
            [0.15, 0],
            [0.19, -0.34],
            [0.06, -0.44],
          ],
          0.03,
          { c: LINEN, c2: 0x8aa890, p: [s * 0.005, 0.03, 0.07], r: [-0.1, 0, 0], s: [s, 1, 1] },
        );
      }
      g.b(I.skB);
      g.ext(
        [
          [-0.17, 0],
          [0.17, 0],
          [0.24, -0.42],
          [0, -0.5],
          [-0.24, -0.42],
        ],
        0.035,
        { c: LINEN, c2: 0x8aa890, p: [0, 0.03, -0.06], r: [0.1, 0, 0] },
      );
      g.b(I.torso);
      g.lathe(
        [
          [0.145, 0],
          [0.13, 0.14],
          [0.17, 0.33],
          [0.175, 0.45],
          [0.08, 0.58],
          [0.05, 0.62],
        ],
        { c: 0x6a4a34, c2: 0x3a261c, s: [1, 1, 0.76] },
        11,
      );
      for (const y of [0.12, 0.22, 0.32]) g.box(0.15, 0.022, 0.02, { c: GOLD, p: [0, y, 0.115 + y * 0.06] });
      // cloak collar, brooch, quiver
      g.lathe(
        [
          [0.31, 0.3],
          [0.27, 0.42],
          [0.17, 0.54],
          [0.1, 0.6],
        ],
        { c: MOSS, c2: MOSS2, s: [1, 1, 0.86] },
        10,
      );
      g.tor(0.13, 0.05, { c: 0xf4f0e4, c2: 0xb8c0b8, p: [0, 0.56, 0], r: [1.45, 0, 0] }, TAU, 11);
      g.oct(0.04, { c: 0xffe08a, glow: 1.6, p: [0.02, 0.5, 0.17] });
      g.cyl(0.085, 0.065, 0.55, { c: LEA, c2: 0x3a2018, p: [-0.12, 0.34, -0.23], r: [0, 0, 0.42] }, 8);
      g.tor(0.086, 0.016, { c: GOLD, p: [-0.232, 0.59, -0.23], r: [1.57, 0.42, 0] }, TAU, 8);
      for (const [x, z, h] of [
        [-0.03, 0.02, 0.2],
        [0.035, -0.02, 0.24],
        [0, -0.05, 0.17],
        [-0.05, -0.03, 0.22],
      ]) {
        g.cyl(0.009, 0.009, h, { c: 0xc89a5a, p: [-0.27 + x, 0.66 + h * 0.3, -0.23 + z], r: [0, 0, 0.42] }, 4);
        g.box(0.05, 0.09, 0.012, {
          c: 0xffe9a0,
          glow: 0.5,
          p: [-0.31 + x, 0.7 + h * 0.6, -0.23 + z],
          r: [0, 0.5, 0.42],
        });
      }
      g.b(I.head);
      g.sph(0.155, { c: 0xf6d6c0, p: [0, 0.14, 0.01], s: [0.92, 1.12, 0.96] }, 13);
      g.cone(0.022, 0.05, { c: 0xf6d6c0, p: [0, 0.12, 0.17], r: [1.57, 0, 0] }, 4);
      eyes(g, 0xa8f0c0, { x: 0.06, z: 0.15, w: 0.046, h: 0.026, brow: 0xb8a890 });
      for (const s of [-1, 1]) {
        g.cone(0.03, 0.13, { c: 0xf6d6c0, p: [s * 0.18, 0.16, -0.01], r: [0, 0, -s * 1.15] }, 4);
      }
      g.sph(0.182, { c: HAIR, c2: HAIR2, p: [0, 0.18, -0.035], s: [1, 1, 1] }, 12);
      for (const s of [-1, 1]) {
        g.ext(
          [
            [0, 0.08],
            [0.15, 0.03],
            [0.15, -0.14],
            [0.1, -0.03],
          ],
          0.05,
          { c: HAIR, p: [s * 0.005, 0.24, 0.13], r: [-0.25, 0, 0], s: [s, 1, 1] },
        );
        g.box(0.05, 0.42, 0.07, { c: HAIR, c2: HAIR2, p: [s * 0.15, 0.02, 0.06], t: [1.4] });
        // the antlers
        g.tube(
          [
            [s * 0.09, 0.3, 0],
            [s * 0.2, 0.44, -0.05],
            [s * 0.3, 0.62, -0.02],
            [s * 0.27, 0.82, 0.06],
          ],
          0.034,
          { c: HORN, c2: 0x8a6a4a },
          7,
          0.012,
        );
        g.tube(
          [
            [s * 0.17, 0.4, -0.04],
            [s * 0.15, 0.52, 0.06],
            [s * 0.18, 0.62, 0.12],
          ],
          0.022,
          { c: HORN },
          4,
          0.008,
        );
        g.tube(
          [
            [s * 0.28, 0.58, -0.02],
            [s * 0.39, 0.66, -0.02],
            [s * 0.45, 0.78, 0.02],
          ],
          0.021,
          { c: HORN },
          4,
          0.008,
        );
      }
      g.tor(0.17, 0.014, { c: GOLD, p: [0, 0.25, 0.0], r: [1.45, 0, 0] }, TAU, 14);
      g.oct(0.03, { c: 0xffe08a, glow: 2, p: [0, 0.265, 0.17] });
      g.b(I.hair);
      g.tube(
        [
          [0, 0.02, 0.02],
          [0, -0.18, -0.06],
          [0.02, -0.46, -0.08],
          [-0.01, -0.78, -0.02],
        ],
        0.1,
        { c: HAIR, c2: HAIR2 },
        8,
        0.03,
      );
      for (const y of [-0.3, -0.52]) {
        g.tor(0.06 + y * 0.03, 0.016, { c: GOLD, p: [0.01, y, -0.08], r: [1.4, 0, 0] }, TAU, 7);
      }
      limbs(g, I, {
        a: 1.04,
        l: 1.1,
        r: 0.86,
        q: 0.84,
        sleeve: LINEN,
        cuff: LEA,
        cuff2: 0x3a2018,
        hand: 0xf6d6c0,
        thigh: 0x5a4a3c,
        boot: 0x7a5236,
        boot2: 0x3a2416,
        foot: 0x4a3020,
      });
      tail(g, I, [0.26, 0.32, 0.36, 0.38], MOSS, MOSS2, 0.38, 0.46);
      lantern(g, I, 0xffe9a0, GOLD, 0.8);
    },
  },
  // ----------- the choir-master the sea kept: a bell off his own tower on his back, coral on his mitre, no feet at all
  odo: {
    bones: bones({
      w: 1.16,
      h: 0.8,
      l: 1.08,
      a: 1.1,
      t: 1.1,
      lamp: [0, 0.3, 0.27],
      stL: ['torso', 0.13, 0.4, 0.33],
      stR: ['torso', -0.13, 0.4, 0.33],
    }),

    geo(g, I) {
      const ROBE = 0x25505a;
      const ROBE2 = 0x0c2028;
      const COPE = 0xb23c2c;
      const COPE2 = 0x4a1420;
      const LACE = 0xe9e0c8;
      const LACE2 = 0x93a698;
      const VERD = 0x4fae94;
      const VERD2 = 0x7a5226;
      const CORAL = 0xff7a58;
      const CORAL2 = 0xa83a48;
      const KELP = 0x4d8a4c;
      const KELP2 = 0x1c3c28;
      const COAL = 0xff8a30;
      const PALE = 0xa9c6bd;
      const TRIM = 0xe0a848;
      // the robe comes to an end before the floor does: what hangs from it is weed and water
      g.b(I.hips);
      g.lathe(
        [
          [0.3, -0.7],
          [0.31, -0.6],
          [0.25, -0.3],
          [0.19, 0.02],
          [0.2, 0.14],
        ],
        { c: ROBE, c2: ROBE2 },
        11,
      );
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.3;
        const l = [0.32, 0.2, 0.36, 0.24, 0.34, 0.18, 0.3, 0.26][i];
        g.ext(
          [
            [-0.12, 0.03],
            [0.12, 0.03],
            [0.07, -l * 0.55],
            [0.01, -l],
            [-0.05, -l * 0.6],
          ],
          0.03,
          {
            c: i % 3 ? ROBE2 : KELP,
            c2: i % 3 ? 0x081418 : KELP2,
            p: [Math.sin(a) * 0.27, -0.66, Math.cos(a) * 0.27],
            r: [-0.12, a, 0],
          },
        );
      }
      g.tor(0.21, 0.04, { c: TRIM, p: [0, 0.08, 0], r: [1.57, 0, 0] }, TAU, 10);
      g.b(I.skF);
      g.ext(
        [
          [-0.11, 0],
          [0.11, 0],
          [0.15, -0.68],
          [0, -0.8],
          [-0.15, -0.68],
        ],
        0.03,
        { c: LACE, c2: LACE2, p: [0, 0.05, 0.15], r: [-0.17, 0, 0] },
      );
      g.box(0.05, 0.3, 0.02, { c: COAL, glow: 1.1, p: [0, -0.42, 0.25], r: [-0.17, 0, 0] });
      g.box(0.17, 0.05, 0.02, { c: COAL, glow: 1.1, p: [0, -0.35, 0.24], r: [-0.17, 0, 0] });
      // the cope: as wide as he is tall, in rags at the hem
      g.b(I.skB);
      g.ext(
        [
          [-0.24, 0.1],
          [0.24, 0.1],
          [0.5, -0.62],
          [0.36, -0.56],
          [0.24, -0.78],
          [0.08, -0.64],
          [-0.06, -0.82],
          [-0.2, -0.62],
          [-0.34, -0.74],
          [-0.5, -0.58],
        ],
        0.04,
        { c: COPE, c2: COPE2, p: [0, 0.06, -0.15], r: [0.26, 0, 0] },
      );
      g.b(I.torso);
      g.lathe(
        [
          [0.19, 0],
          [0.19, 0.16],
          [0.25, 0.4],
          [0.23, 0.52],
          [0.1, 0.66],
        ],
        { c: ROBE, c2: ROBE2, s: [1, 1, 0.82] },
        10,
      );
      // shoulders like a roof
      g.lathe(
        [
          [0.46, 0.27],
          [0.43, 0.36],
          [0.27, 0.55],
          [0.13, 0.64],
        ],
        { c: COPE, c2: COPE2, s: [1, 1, 0.8] },
        11,
      );
      g.tor(0.45, 0.026, { c: TRIM, p: [0, 0.28, 0], r: [1.57, 0, 0], s: [1, 0.8, 1] }, TAU, 13);
      g.oct(0.075, { c: COAL, glow: 1.6, p: [0, 0.46, 0.25], s: [1, 1.3, 0.6] });
      for (const s of ['stL', 'stR']) {
        g.b(I[s]);
        g.box(0.11, 0.62, 0.03, { c: LACE, c2: LACE2, p: [0, -0.32, 0.03], t: [0.85, 1] });
        g.box(0.12, 0.06, 0.04, { c: TRIM, p: [0, -0.6, 0.03] });
      }
      // the bell. It hangs mouth down between his shoulders, from a beam he carries like a yoke
      g.b(I.torso);
      g.cyl(0.036, 0.036, 0.78, { c: 0x7a5a44, c2: 0x3a2a26, p: [0, 0.74, -0.25], r: [0, 0, 1.57] }, 6);
      for (const s of [-1, 1]) g.sph(0.06, { c: TRIM, p: [s * 0.4, 0.74, -0.25] }, 6);
      g.lathe(
        [
          [0.05, 0.36],
          [0.17, 0.32],
          [0.2, 0.1],
          [0.31, -0.1],
          [0.2, -0.05],
        ].reverse(),
        { c: VERD, c2: VERD2, p: [0, 0.35, -0.42], r: [0.12, 0, 0] },
        12,
      );
      g.tor(0.29, 0.026, { c: TRIM, p: [0, 0.27, -0.43], r: [1.69, 0, 0] }, TAU, 12);
      g.sph(0.085, { c: COAL, glow: 1.8, p: [0, 0.2, -0.44] }, 7);
      g.b(I.head);
      g.sph(0.165, { c: PALE, p: [0, 0.13, 0.01], s: [0.9, 1.14, 0.95] }, 10);
      eyes(g, 0xffc070, { x: 0.062, y: 0.155, z: 0.152, w: 0.058, h: 0.024, glow: 2.2, brow: KELP2 });
      // a beard of weed: five strands, none the length of the next
      for (const [x, l, t] of [
        [-0.12, 0.26, -0.3],
        [-0.055, 0.4, -0.1],
        [0.01, 0.48, 0.06],
        [0.07, 0.36, 0.14],
        [0.125, 0.24, 0.3],
      ]) {
        g.tube(
          [
            [x, 0.06, 0.13],
            [x * 1.15 + t * 0.05, 0.04 - l * 0.5, 0.21],
            [x * 1.1 + t * 0.18, 0.02 - l, 0.17],
          ],
          0.045,
          { c: KELP, c2: KELP2 },
          4,
          0.014,
        );
      }
      // the mitre, split by the tower that came down with him. Something has been growing in it since
      for (const z of [0.06, -0.08]) {
        g.ext(
          [
            [-0.18, 0],
            [0.18, 0],
            [0.25, 0.24],
            [0.15, 0.46],
            [0.05, 0.62],
            [0, 0.44],
            [-0.06, 0.58],
            [-0.17, 0.42],
            [-0.25, 0.22],
          ],
          0.06,
          { c: LACE, c2: LACE2, p: [0.01, 0.21, z], r: [z > 0 ? 0.13 : -0.18, 0, 0.05] },
          0.01,
        );
      }
      g.cyl(0.2, 0.19, 0.1, { c: TRIM, c2: 0x8a5a26, p: [0, 0.24, -0.005] }, 11);
      g.box(0.045, 0.26, 0.03, { c: COAL, glow: 1.5, p: [0.01, 0.44, 0.125], r: [0.13, 0, 0.05] });
      g.box(0.15, 0.045, 0.03, { c: COAL, glow: 1.5, p: [0.015, 0.49, 0.13], r: [0.13, 0, 0.05] });
      for (const [x, y, dx, l] of [
        [0.17, 0.42, 0.16, 0.26],
        [-0.16, 0.4, -0.2, 0.32],
        [-0.1, 0.55, -0.1, 0.24],
        [0.11, 0.57, 0.07, 0.2],
      ]) {
        const top = [x + dx, y + l, -0.05];
        g.tube([[x, y, -0.01], [x + dx * 0.75, y + l * 0.4, -0.02], top], 0.036, { c: CORAL, c2: CORAL2 }, 4, 0.018);
        g.tube(
          [
            [x + dx * 0.6, y + l * 0.34, -0.02],
            [x + dx * 0.3, y + l * 0.72, 0.03],
            [x + dx * 0.36, y + l * 0.95, 0.03],
          ],
          0.025,
          { c: CORAL, c2: CORAL2 },
          3,
          0.012,
        );
        g.sph(0.03, { c: 0xffc8a8, p: top }, 5);
      }
      g.b(I.hair);
      for (const s of [-1, 0, 1]) {
        g.ext(
          [
            [-0.06, 0.05],
            [0.06, 0.05],
            [0.05, -0.36],
            [0, -0.5 - s * 0.07],
            [-0.06, -0.3],
          ],
          0.03,
          { c: KELP, c2: KELP2, p: [s * 0.11, 0.02, -0.02], r: [0.14, 0, s * 0.12] },
        );
      }
      limbs(g, I, {
        a: 1.1,
        l: 0.4,
        r: 1.08,
        q: 0.3,
        sleeve: ROBE,
        cuff: ROBE,
        cuff2: ROBE2,
        hand: PALE,
        thigh: ROBE2,
        boot: ROBE2,
        boot2: ROBE2,
        ring: 0,
        foot: ROBE2,
      });
      for (const F of [I.foreL, I.foreR]) {
        g.b(F);
        g.cone(0.175, 0.3, { c: COPE, c2: COPE2, p: [0, -0.13, -0.01], s: [0.85, 1, 1.15] }, 8);
        g.tor(0.16, 0.022, { c: TRIM, p: [0, -0.27, -0.01], r: [1.57, 0, 0], s: [0.85, 1.15, 1] }, TAU, 8);
      }
      tail(g, I, [0.13, 0.11, 0.09, 0.05], KELP, KELP2, 0.3, 0.4); // weed, from under the bell
      // a little censer on his breast, always lit
      g.b(I.lamp);
      g.lathe(
        [
          [0.08, -0.16],
          [0.09, -0.1],
          [0.045, -0.02],
          [0.015, 0.05],
        ],
        { c: TRIM, c2: 0x9a6a2a },
        7,
      );
      g.sph(0.05, { c: COAL, glow: 2.4, p: [0, -0.17, 0] }, 7);
    },
  },
  // ------------------------------- short, square and hot: goggles, singed hair, a boiler strapped on with two chimneys
  tove: {
    bones: bones({ w: 1.12, h: 1.12, l: 0.9, a: 1.02, t: 0.94, lamp: [0.29, 0, 0.06] }),

    geo(g, I) {
      const SHIRT = 0xd8cdb4;
      const APRON = 0x7a4024;
      const APRON2 = 0x3a1c12;
      const COPPER = 0xd8783a;
      const COPPER2 = 0x7a3a1c;
      const HAIR = 0xf0b030;
      const FLESH = 0xd89a74;
      const TEAL = 0x2f8a88;
      g.b(I.hips);
      g.cyl(0.21, 0.24, 0.2, { c: 0x3a4a5a, c2: 0x1c2632, p: [0, 0, 0] }, 11);
      g.cyl(0.25, 0.25, 0.08, { c: LEA, p: [0, 0.08, 0] }, 12);
      g.box(0.1, 0.1, 0.04, { c: COPPER, p: [0, 0.08, 0.245] });
      for (const s of [-1, 1]) g.box(0.1, 0.13, 0.09, { c: 0x6a4430, p: [s * 0.25, 0.01, 0.06] });
      g.cyl(0.02, 0.02, 0.3, { c: IRON, p: [-0.27, -0.08, 0.06], r: [0.15, 0, 0.1] }, 5);
      g.b(I.skF);
      g.box(0.34, 0.42, 0.04, { c: APRON, c2: APRON2, p: [0, -0.17, 0.13], r: [-0.1, 0, 0], t: [0.86, 1] });
      g.box(0.14, 0.13, 0.03, { c: 0x5a2c1a, p: [0.05, -0.12, 0.17], r: [-0.1, 0, 0] });
      g.b(I.skB);
      g.box(0.3, 0.2, 0.04, { c: 0x3a4a5a, c2: 0x1c2632, p: [0, -0.06, -0.14], r: [0.1, 0, 0] });
      g.b(I.torso);
      g.lathe(
        [
          [0.215, 0],
          [0.215, 0.14],
          [0.255, 0.32],
          [0.24, 0.45],
          [0.12, 0.55],
          [0.08, 0.58],
        ],
        { c: SHIRT, c2: 0x9a8a74, s: [1, 1, 0.82] },
        12,
      );
      g.box(0.32, 0.4, 0.05, { c: APRON, c2: APRON2, p: [0, 0.17, 0.195], r: [-0.08, 0, 0], t: [0.72, 1] });
      for (const s of [-1, 1]) {
        g.box(0.05, 0.36, 0.44, { c: LEA, p: [s * 0.13, 0.33, 0], t: [0.8, 0.9] });
        g.oct(0.03, { c: COPPER, p: [s * 0.12, 0.36, 0.215] });
      }
      g.tor(0.13, 0.05, { c: TEAL, p: [0, 0.52, 0.01], r: [1.4, 0, 0] }, TAU, 12);
      // the boiler: a copper drum, a firebox door that glows, two chimneys
      g.cyl(0.21, 0.21, 0.46, { c: COPPER, c2: COPPER2, p: [0, 0.27, -0.33] }, 12);
      for (const y of [0.07, 0.27, 0.47]) {
        g.tor(0.212, 0.018, { c: GOLD, p: [0, y, -0.33], r: [1.57, 0, 0] }, TAU, 12);
      }
      g.dome(0.208, { c: COPPER, p: [0, 0.5, -0.33], s: [1, 0.5, 1] }, 1.57, 12);
      g.cyl(0.095, 0.095, 0.04, { c: IRON2, p: [0, 0.2, -0.54], r: [1.57, 0, 0] }, 10);
      g.cyl(0.066, 0.066, 0.05, { c: HOT, glow: 2.4, p: [0, 0.2, -0.55], r: [1.57, 0, 0] }, 8);
      for (const [s, h] of [
        [-1, 0.42],
        [1, 0.3],
      ]) {
        g.cyl(0.05, 0.05, h, { c: IRON, c2: IRON2, p: [s * 0.1, 0.55 + h / 2, -0.36] }, 7);
        g.cyl(0.066, 0.056, 0.06, { c: COPPER, p: [s * 0.1, 0.55 + h, -0.36] }, 7);
        g.sph(0.036, { c: HOT, glow: 1.8, p: [s * 0.1, 0.59 + h, -0.36] }, 5);
      }
      for (const s of [-1, 1]) {
        g.tube(
          [
            [s * 0.16, 0.36, -0.28],
            [s * 0.36, 0.44, -0.24],
            [s * 0.36, 0.42, -0.04],
          ],
          0.03,
          { c: COPPER2, c2: 0x4a2414 },
          6,
        );
      }
      g.b(I.head);
      g.sph(0.175, { c: FLESH, p: [0, 0.13, 0.01], s: [1.02, 1.02, 0.98] }, 13);
      g.sph(0.034, { c: 0xe88a6a, p: [0, 0.105, 0.18] }, 6);
      g.box(0.09, 0.02, 0.02, { c: 0x8a3a2a, p: [0.012, 0.04, 0.168], r: [0, 0, 0.08] });
      eyes(g, 0xfff0c0, { x: 0.068, y: 0.14, z: 0.168, w: 0.044, h: 0.034, brow: 0xa86a1a });
      for (const s of [-1, 1]) {
        g.cyl(0.06, 0.06, 0.05, { c: COPPER, p: [s * 0.075, 0.245, 0.15], r: [1.35, 0, 0] }, 8);
        g.cyl(0.042, 0.042, 0.06, { c: 0x9af0e8, glow: 0.9, p: [s * 0.075, 0.25, 0.156], r: [1.35, 0, 0] }, 8);
      }
      g.tor(0.182, 0.02, { c: LEA, p: [0, 0.225, 0], r: [1.45, 0, 0] }, TAU, 12);
      g.dome(0.188, { c: HAIR, c2: 0xb86a1a, p: [0, 0.18, -0.03] }, 1.7, 11);
      for (const [x, y, z, a, b, h] of [
        [0, 0.38, -0.02, 0.1, 0, 0.25],
        [0.1, 0.35, 0, 0.1, -0.5, 0.22],
        [-0.1, 0.35, 0, 0.1, 0.5, 0.22],
        [0.05, 0.35, -0.13, -0.6, -0.25, 0.24],
        [-0.06, 0.34, -0.13, -0.6, 0.3, 0.22],
        [0.17, 0.25, -0.06, -0.1, -1.05, 0.18],
        [-0.17, 0.25, -0.06, -0.1, 1.05, 0.18],
      ]) {
        g.cone(0.07, h, { c: HAIR, c2: 0xd87a20, p: [x, y, z], r: [a, 0, b] }, 5);
      }
      g.b(I.hair);
      g.cone(0.07, 0.22, { c: HAIR, c2: 0xb86a1a, p: [0, -0.03, -0.05], r: [-2.4, 0, 0] }, 5);
      limbs(g, I, {
        a: 1.02,
        l: 0.9,
        r: 1.2,
        q: 1.22,
        sleeve: SHIRT,
        cuff: FLESH,
        cuff2: FLESH,
        hand: 0x4a3028,
        thigh: 0x3a4a5a,
        boot: 0x4a3024,
        boot2: 0x241612,
        ring: 0,
        foot: 0x2e1e18,
      });
      for (const F of [I.shinL, I.shinR]) {
        g.b(F);
        g.box(0.15, 0.2, 0.05, { c: COPPER, c2: COPPER2, p: [0, -0.16, 0.09], t: [0.8, 1] });
      }
      tail(g, I, [0.001, 0.001, 0.001, 0.001], TEAL, TEAL, 0.02, 0.02);
      lantern(g, I, 0xffb050, COPPER, 0.9);
    },
  },
  // ------------
  // long yellow oilskin, a sou'wester with the brim down, a coil of rope over the shoulder, a silver plait to
  // the waist
  nerys: {
    bones: bones({ w: 1.04, h: 1.04, l: 1.02, a: 1.04, t: 1.0, lamp: [0.3, 0, 0.02] }),

    geo(g, I) {
      const OIL = 0xf6c42c;
      const OIL2 = 0xa8641a;
      const KNIT = 0x24506a;
      const KNIT2 = 0x122a3c;
      const HAIR = 0xe4ecf4;
      const HAIR2 = 0x8a9ab8;
      const FLESH = 0x9c6446;
      const ROPE = 0xe4d2a4;
      const ROPE2 = 0x9a7a4a;
      const SEA = 0x1f8a94;
      const COAT = 0x1d6a80;
      const COAT2 = 0x0e2c44;
      g.b(I.hips);
      g.cyl(0.18, 0.22, 0.2, { c: KNIT2, p: [0, 0.01, 0] }, 11);
      g.cyl(0.225, 0.225, 0.07, { c: ROPE, c2: ROPE2, p: [0, 0.08, 0] }, 11);
      g.oct(0.06, { c: GOLD, p: [0, 0.08, 0.22] });
      for (const s of [-1, 1]) {
        g.box(0.13, 0.56, 0.32, {
          c: COAT,
          c2: COAT2,
          p: [s * 0.22, -0.23, -0.01],
          r: [0, 0, s * 0.2],
          t: [0.55, 0.7],
        });
      }
      g.cyl(0.055, 0.055, 0.1, { c: 0xe0553a, p: [-0.31, -0.02, 0.12], r: [0.3, 0, 0.3] }, 7);
      g.cyl(0.056, 0.056, 0.035, { c: 0xf4ead4, p: [-0.31, -0.02, 0.12], r: [0.3, 0, 0.3] }, 7);
      g.b(I.skF);
      for (const s of [-1, 1]) {
        g.box(0.15, 0.56, 0.04, {
          c: COAT,
          c2: COAT2,
          p: [s * 0.15, -0.25, 0.07],
          r: [-0.14, 0, s * 0.16],
          t: [0.75, 1],
        });
      }
      g.b(I.skB);
      g.ext(
        [
          [-0.21, 0],
          [0.21, 0],
          [0.34, -0.7],
          [0.05, -0.74],
          [0, -0.5],
          [-0.05, -0.74],
          [-0.34, -0.7],
        ],
        0.05,
        { c: COAT, c2: COAT2, p: [0, 0.03, -0.1], r: [0.2, 0, 0] },
      );
      g.ext(
        [
          [-0.3, -0.62],
          [0.3, -0.62],
          [0.33, -0.69],
          [-0.33, -0.69],
        ],
        0.06,
        { c: OIL, p: [0, 0.03, -0.1], r: [0.2, 0, 0] },
      );
      g.b(I.torso);
      g.lathe(
        [
          [0.18, 0],
          [0.17, 0.14],
          [0.22, 0.34],
          [0.22, 0.46],
          [0.11, 0.58],
          [0.07, 0.62],
        ],
        { c: OIL, c2: OIL2, s: [1, 1, 0.78] },
        12,
      );
      g.box(0.13, 0.46, 0.03, { c: KNIT, c2: KNIT2, p: [0, 0.27, 0.165], r: [-0.06, 0, 0], t: [1.5, 1] });
      for (const y of [0.16, 0.27, 0.38]) {
        g.box(0.13, 0.03, 0.035, { c: 0xe8f0f0, p: [0, y, 0.17], r: [-0.06, 0, 0] });
      }
      g.cyl(0.105, 0.13, 0.13, { c: KNIT, c2: KNIT2, p: [0, 0.58, 0.01] }, 9);
      for (const s of [-1, 1]) {
        g.box(0.09, 0.2, 0.05, { c: OIL, c2: OIL2, p: [s * 0.1, 0.5, 0.13], r: [-0.5, 0, s * 0.5] });
        g.dome(0.125, { c: OIL, c2: OIL2, p: [s * 0.25, 0.46, 0], s: [1, 0.85, 1] }, 1.57, 9);
      }
      // the coil: three turns of good line, worn like a sash
      for (const [o, t] of [
        [0, 0.034],
        [0.055, 0.03],
        [-0.05, 0.03],
      ]) {
        g.tor(
          0.3,
          t,
          {
            c: o ? ROPE2 : ROPE,
            c2: ROPE2,
            p: [-0.02 + o, 0.27, 0.01],
            r: [0, 1.57 + o, 0.62],
            s: [0.82, 1, 1],
          },
          TAU,
          15,
        );
      }
      g.b(I.head);
      g.sph(0.17, { c: FLESH, p: [0, 0.13, 0.01], s: [0.94, 1.08, 0.97] }, 13);
      g.cone(0.024, 0.05, { c: FLESH, p: [0, 0.115, 0.183], r: [1.57, 0, 0] }, 4);
      eyes(g, 0xb8f4ff, { y: 0.15, brow: 0xc8d4e0 });
      g.box(0.08, 0.016, 0.02, { c: 0x6a3428, p: [0.008, 0.045, 0.158], r: [0, 0, 0.1] });
      g.sph(0.18, { c: HAIR, c2: HAIR2, p: [0, 0.14, -0.035], s: [1.02, 1, 0.95] }, 11);
      for (const s of [-1, 1]) {
        g.cone(0.05, 0.26, { c: HAIR, c2: HAIR2, p: [s * 0.155, 0.08, 0.07], r: [Math.PI, 0, s * 0.1] }, 5);
      }
      g.dome(0.208, { c: OIL, c2: 0xd88a1e, p: [0, 0.2, -0.02], s: [1, 0.95, 1.05] }, 1.57, 12);
      g.lathe(
        [
          [0.2, 0.03],
          [0.3, -0.03],
          [0.35, -0.075],
          [0.335, -0.09],
          [0.2, 0],
        ],
        { c: OIL, c2: OIL2, p: [0, 0.21, -0.07], r: [-0.2, 0, 0], s: [0.9, 1, 1.14] },
        13,
      );
      g.tor(0.206, 0.018, { c: SEA, p: [0, 0.225, -0.025], r: [1.57, 0, 0] }, TAU, 12);
      g.oct(0.045, { c: GOLD, p: [0, 0.27, 0.185], s: [1, 1.2, 0.5] });
      g.b(I.hair);
      g.tube(
        [
          [0, -0.02, 0.0],
          [0, -0.14, -0.1],
          [0.03, -0.38, -0.13],
          [0.02, -0.66, -0.08],
        ],
        0.075,
        { c: HAIR, c2: HAIR2 },
        8,
        0.045,
      );
      for (const y of [-0.24, -0.42, -0.6]) {
        g.sph(0.07, { c: HAIR, c2: HAIR2, p: [0.025, y, -0.125], s: [1, 0.8, 1] }, 7);
      }
      g.tor(0.05, 0.02, { c: SEA, p: [0.02, -0.68, -0.08], r: [1.4, 0, 0] }, TAU, 7);
      g.cone(0.05, 0.14, { c: HAIR, c2: HAIR2, p: [0.02, -0.77, -0.07], r: [Math.PI, 0, 0] }, 5);
      limbs(g, I, {
        a: 1.04,
        l: 1.02,
        r: 1.12,
        q: 1.08,
        sleeve: COAT,
        cuff: COAT,
        cuff2: COAT2,
        hand: FLESH,
        thigh: KNIT2,
        boot: 0x2c5a56,
        boot2: 0x16302e,
        ring: 0,
        foot: 0x16302e,
      });
      for (const F of [I.foreL, I.foreR]) {
        g.b(F);
        g.cyl(0.09, 0.095, 0.05, { c: OIL, p: [0, -0.23, 0] }, 8);
      }
      for (const F of [I.shinL, I.shinR]) {
        g.b(F);
        g.cyl(0.118, 0.108, 0.07, { c: 0x4a9a8c, p: [0, -0.02, 0] }, 9);
      }
      tail(g, I, [0.001, 0.001, 0.001, 0.001], SEA, SEA, 0.02, 0.02);
      lantern(g, I, 0xffc050, 0x4a9a8c, 1.05);
    },
  },
  // --- a bishop of the dead: a cowl with nothing but a mask and two lights in it, a crown of candles, ribs worn outside
  morrow: {
    bones: bones({ w: 1.06, l: 1.12, a: 1.1, t: 1.08, h: 0.9, lamp: [0.27, 0, 0.08] }),

    geo(g, I) {
      const COAT = 0x5c4596;
      const COAT2 = 0x1c1440;
      const COWL = 0x35604e;
      const COWL2 = 0x12282a;
      const BONES = 0xeadfc6;
      const BONES2 = 0x8f8066;
      const WAX = 0xf4e8c8;
      const WAX2 = 0xb09a6c;
      const WAKE = 0xc6f25a;
      const OLD = 0x9a8a5a;
      const flame = (x, y, z, k = 1) => g.oct(0.034 * k, { c: WAKE, glow: 1.5, p: [x, y, z], s: [0.75, 1.9, 0.75] });
      g.b(I.hips);
      g.cyl(0.15, 0.2, 0.22, { c: COAT, c2: COAT2, p: [0, 0, 0] }, 9);
      // the belt: finger bones on a cord, and a skull that used to be somebody
      g.tor(0.185, 0.028, { c: OLD, p: [0, 0.08, 0], r: [1.57, 0, 0] }, TAU, 10);
      g.sph(0.075, { c: BONES, c2: BONES2, p: [-0.02, 0.06, 0.2], s: [1, 1.05, 0.8] }, 7);
      for (const s of [-1, 1]) g.oct(0.022, { c: WAKE, glow: 1.8, p: [-0.02 + s * 0.03, 0.06, 0.255] });
      g.b(I.skF);
      for (const s of [-1, 1]) {
        g.ext(
          [
            [0, 0.05],
            [0.17, 0.05],
            [0.32, -0.7],
            [0.2, -0.84],
            [0.15, -0.66],
            [0.08, -0.78],
          ].map(([x, y]) => [x * s, y]),
          0.045,
          { c: COAT, c2: COAT2, p: [0, 0, 0.09], r: [-0.12, 0, 0] },
        );
      }
      g.b(I.skB);
      g.ext(
        [
          [-0.2, 0.05],
          [0.2, 0.05],
          [0.46, -0.72],
          [0.34, -0.94],
          [0.24, -0.76],
          [0.12, -1],
          [0, -0.8],
          [-0.14, -0.98],
          [-0.22, -0.78],
          [-0.36, -0.92],
          [-0.46, -0.7],
        ],
        0.045,
        { c: COAT, c2: COAT2, p: [0, 0, -0.09], r: [0.2, 0, 0] },
      );
      g.b(I.torso);
      g.lathe(
        [
          [0.14, 0],
          [0.125, 0.16],
          [0.19, 0.38],
          [0.18, 0.5],
          [0.08, 0.62],
        ],
        { c: COAT, c2: COAT2, s: [1, 1, 0.76] },
        10,
      );
      // the ribs, buckled on like a breastplate, with a light behind them
      g.sph(0.085, { c: WAKE, glow: 1.5, p: [0, 0.32, 0.1] }, 6);
      g.box(0.05, 0.32, 0.03, { c: BONES, c2: BONES2, p: [0, 0.31, 0.185], r: [-0.1, 0, 0] });
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const y = 0.44 - i * 0.085;
          const w = 0.19 - i * 0.022;
          g.tube(
            [
              [s * 0.02, y, 0.195],
              [s * w * 0.75, y + 0.025, 0.18],
              [s * w * 1.08, y - 0.005, 0.03],
            ],
            0.022,
            { c: BONES, c2: BONES2 },
            4,
            0.014,
          );
        }
        // somebody else's hand on each shoulder. It does not let go
        g.sph(0.115, { c: COWL, c2: COWL2, p: [s * 0.255, 0.5, 0], s: [1.15, 0.8, 1.1] }, 7);
        g.sph(0.05, { c: BONES, c2: BONES2, p: [s * 0.27, 0.59, -0.03], s: [1.2, 0.6, 1.2] }, 6);
        for (let i = 0; i < 4; i++) {
          const x = s * (0.19 + i * 0.055);
          g.tube(
            [
              [x * 0.97, 0.6, 0.0],
              [x, 0.63, 0.075],
              [x * 1.02, 0.53, 0.13],
            ],
            0.017,
            { c: BONES, c2: BONES2 },
            3,
            0.008,
          );
        }
        g.cyl(0.036, 0.044, 0.16, { c: WAX, c2: WAX2, p: [s * 0.3, 0.68, -0.05], r: [0, 0, -s * 0.12] }, 6);
        flame(s * 0.31, 0.82, -0.05, 1.05);
      }
      // the cowl over his shoulders, in points
      g.lathe(
        [
          [0.25, 0.49],
          [0.21, 0.56],
          [0.1, 0.66],
        ],
        { c: COWL, c2: COWL2, s: [1, 1, 0.8] },
        9,
      );
      for (let i = 0; i < 7; i++) {
        const a = ((i + 0.5) / 7) * TAU;
        g.ext(
          [
            [-0.13, 0],
            [0.13, 0],
            [0.02, i % 2 ? -0.2 : -0.13],
          ],
          0.025,
          { c: COWL, c2: COWL2, p: [Math.sin(a) * 0.235, 0.5, Math.cos(a) * 0.19], r: [-0.2, a, 0] },
        );
      }
      g.b(I.head);
      // half a skull for a face, and the dark behind it
      g.sph(0.15, { c: 0x0c0816, p: [0, 0.14, 0.0], s: [0.95, 1.12, 0.95] }, 9);
      g.sph(0.135, { c: BONES, c2: BONES2, p: [0, 0.165, 0.05], s: [0.92, 0.92, 0.9] }, 10);
      g.box(0.13, 0.07, 0.07, { c: BONES, c2: BONES2, p: [0, 0.055, 0.115], t: [1.2, 1] });
      for (const x of [-0.036, 0, 0.036]) g.box(0.009, 0.05, 0.01, { c: 0x3a2f2c, p: [x, 0.045, 0.152] });
      for (const s of [-1, 1]) {
        g.oct(0.045, { c: 0x120d1c, p: [s * 0.055, 0.15, 0.148], s: [1.05, 1.05, 0.6] });
        g.oct(0.024, { c: WAKE, glow: 2.6, p: [s * 0.054, 0.15, 0.176] });
      }
      g.cone(0.02, 0.045, { c: 0x120d1c, p: [0, 0.1, 0.165], s: [1, 1, 0.5] }, 3);
      // the hood: a shell round the skull, open in front, with a peak that falls back
      g.lathe(
        [
          [0.19, -0.06],
          [0.225, 0.1],
          [0.21, 0.26],
          [0.12, 0.37],
          [0.01, 0.4],
        ],
        { c: COWL, c2: COWL2, p: [0, 0, -0.075], s: [0.95, 1, 0.92] },
        10,
      );
      g.cone(0.12, 0.34, { c: COWL, c2: COWL2, p: [0, 0.27, -0.25], r: [-1.95, 0, 0] }, 6);
      for (const s of [-1, 1]) {
        g.tube(
          [
            [0, 0.345, 0.12],
            [s * 0.15, 0.27, 0.115],
            [s * 0.175, 0.1, 0.1],
            [s * 0.1, -0.05, 0.12],
          ],
          0.042,
          { c: COAT, c2: COWL2 },
          5,
          0.03,
        );
      }
      // the crown. A ring of black iron, and as many candles as he has buried friends
      g.tor(0.2, 0.026, { c: OLD, p: [0, 0.32, -0.04], r: [1.45, 0, 0] }, TAU, 11);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        const h = [0.26, 0.14, 0.09, 0.11, 0.17][i];
        const [x, z] = [Math.sin(a) * 0.2, Math.cos(a) * 0.2 - 0.04];
        const y = 0.33 + Math.cos(a) * 0.024;
        g.cyl(0.03, 0.04, h, { c: WAX, c2: WAX2, p: [x, y + h / 2, z] }, 5);
        flame(x, y + h + 0.045, z);
        if (i % 2 === 0) g.cap(0.015, 0.1, { c: WAX, p: [x * 1.15, y - 0.03, z * 1.15 + 0.006] }, 4);
      }
      g.b(I.hair);
      g.ext(
        [
          [-0.1, 0.05],
          [0.1, 0.05],
          [0.06, -0.3],
          [0, -0.44],
          [-0.05, -0.28],
        ],
        0.05,
        { c: COWL, c2: COWL2, p: [0, 0, -0.03], r: [0.2, 0, 0] },
      );
      limbs(g, I, {
        a: 1.1,
        l: 1.12,
        r: 0.88,
        q: 0.9,
        sleeve: COAT,
        cuff: COWL,
        cuff2: COWL2,
        hand: BONES,
        thigh: 0x1c1630,
        boot: 0x3a2f3c,
        boot2: 0x17121e,
        ring: 0,
        foot: 0x241c28,
      });
      for (const F of [I.foreL, I.foreR]) {
        g.b(F);
        // torn sleeves, and fingers too long for a glove
        g.cone(0.15, 0.32, { c: COAT, c2: COAT2, p: [0, -0.12, -0.03], s: [0.75, 1, 1.25] }, 7);
        for (const x of [-0.03, 0, 0.03]) g.cone(0.014, 0.1, { c: BONES, p: [x, -0.39, 0.02], r: [Math.PI, 0, 0] }, 3);
      }
      tail(g, I, [0.16, 0.15, 0.13, 0.1], COAT, COAT2, 0.36, 0.5);
      lantern(g, I, WAKE, OLD, 1.05);
    },
  },
  // ------------------------------------ the last siren: a tail as long as her legs would be, hair like a sail, a crown
  // of coral, and the little piece of sea she takes everywhere
  ligeia: {
    bones: bones({
      w: 0.94,
      a: 1.0,
      t: 1.02,
      lamp: [0.23, 0.02, 0.06],
      sc2: ['sc1', 0, -0.03, -0.2],
      sc3: ['sc2', 0, -0.03, -0.2],
      swell: [null, 0, 0, 0],
    }),

    geo(g, I) {
      const SCALE = 0x22b8a4;
      const SCALE2 = 0x0d4c74;
      const FIN = 0xff8a9a;
      const FIN2 = 0x8a2a78;
      const SKIN = 0xf2cdb8;
      const HAIR = 0xff6a4e;
      const HAIR2 = 0xa02858;
      const SHELL = 0xc58af2;
      const SHELL2 = 0x6234a8;
      const PEARL = 0xfff4ec;
      const CORAL = 0xffb0a0;
      const AWAY = -0.12; // the left leg stands beside the middle; a tail does not
      // a flat fin with rays: points outward along +x
      const fan = (l, w, o) =>
        g.ext(
          [
            [0, -w * 0.18],
            [l * 0.55, -w * 0.62],
            [l * 0.62, -w * 0.3],
            [l * 0.95, -w * 0.28],
            [l * 0.86, w * 0.06],
            [l, w * 0.3],
            [l * 0.6, w * 0.4],
            [0, w * 0.2],
          ],
          0.022,
          { c: FIN, c2: FIN2, ...o },
        );
      g.b(I.hips);
      g.lathe(
        [
          [0.17, -0.12],
          [0.215, -0.02],
          [0.19, 0.08],
          [0.145, 0.16],
        ],
        { c: SCALE, c2: 0x178a96, s: [1, 1, 0.86] },
        10,
      );
      // a girdle of pearls, and a scallop to hold it
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.35;
        g.oct(0.036, { c: PEARL, p: [Math.sin(a) * 0.205, 0.05 - Math.cos(a) * 0.03, Math.cos(a) * 0.18] });
      }
      g.sph(0.075, { c: GOLD, c2: 0xb0702a, p: [0, 0.02, 0.185], s: [1.15, 1, 0.45] }, 7);
      for (const s of [-1, 1])
        fan(0.3, 0.3, { p: [s * 0.17, -0.02, -0.02], r: [0.1, s > 0 ? 0.35 : Math.PI - 0.35, -0.6] });
      // the tail itself, in three pieces that overlap
      g.b(I.legL);
      g.lathe(
        [
          [0.125, -0.47],
          [0.17, -0.28],
          [0.205, -0.08],
          [0.18, 0.05],
        ],
        { c: 0x1ea69c, c2: 0x15829a, p: [AWAY, 0, 0], s: [1, 1, 0.88] },
        10,
      );
      for (const y of [-0.1, -0.22, -0.34]) {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + y * 14;
          const r = 0.2 + (y + 0.1) * 0.22;
          g.oct(0.034, {
            c: 0x7ff0d0,
            c2: SCALE,
            p: [AWAY + Math.sin(a) * r, y, Math.cos(a) * r * 0.88],
            s: [1, 1.3, 0.5],
            r: [0, a, 0],
          });
        }
      }
      g.b(I.shinL);
      g.lathe(
        [
          [0.07, -0.44],
          [0.1, -0.24],
          [0.132, -0.03],
          [0.12, 0.05],
        ],
        { c: 0x15829a, c2: 0x105c84, p: [AWAY, 0, 0], s: [1, 1, 0.88] },
        9,
      );
      for (const s of [-1, 1])
        fan(0.2, 0.2, { p: [AWAY + s * 0.09, -0.12, 0], r: [0, s > 0 ? 0.3 : Math.PI - 0.3, -0.9] });
      g.b(I.footL);
      g.lathe(
        [
          [0.05, -0.2],
          [0.06, -0.12],
          [0.074, 0.05],
        ],
        { c: 0x105c84, c2: FIN2, p: [AWAY, 0, 0], s: [1, 1, 0.7] },
        7,
      );
      // the flukes: as wide as her shoulders and then some
      for (const s of [-1, 1]) {
        g.ext(
          [
            [0, 0.02],
            [0.1, -0.05],
            [0.3, -0.06],
            [0.5, -0.2],
            [0.42, -0.24],
            [0.4, -0.38],
            [0.27, -0.33],
            [0.2, -0.44],
            [0.11, -0.3],
            [0, -0.24],
          ].map(([x, y]) => [x * s, y]),
          0.028,
          { c: FIN2, c2: FIN, p: [AWAY, -0.13, 0] },
        );
        for (const [x, y] of [
          [0.44, -0.2],
          [0.35, -0.34],
          [0.17, -0.38],
        ]) {
          g.tube(
            [
              [AWAY + s * 0.02, -0.16, 0.02],
              [AWAY + s * x * 0.55, -0.13 + y * 0.42, 0.024],
              [AWAY + s * x, -0.13 + y, 0.018],
            ],
            0.016,
            { c: 0xffc4c0 },
            3,
            0.006,
          );
        }
      }
      g.b(I.torso);
      g.lathe(
        [
          [0.14, 0],
          [0.115, 0.14],
          [0.15, 0.32],
          [0.155, 0.44],
          [0.07, 0.57],
          [0.052, 0.62],
        ],
        { c: SKIN, s: [1, 1, 0.76] },
        10,
      );
      // a bodice of scales, laced with weed, and two shells
      g.lathe(
        [
          [0.152, -0.02],
          [0.128, 0.13],
          [0.165, 0.3],
          [0.176, 0.43],
          [0.135, 0.465],
        ],
        { c: 0x2ccab0, c2: SCALE2, s: [1, 1, 0.8] },
        10,
      );
      for (const s of [-1, 1]) {
        g.sph(0.088, { c: SHELL, c2: SHELL2, p: [s * 0.075, 0.36, 0.105], s: [1.05, 1, 0.65], r: [0, s * 0.3, 0] }, 7);
        // scallops for shoulders
        g.sph(
          0.115,
          { c: SHELL, c2: SHELL2, p: [s * 0.225, 0.485, 0], s: [1.05, 0.62, 1.05], r: [0, 0, -s * 0.35] },
          8,
        );
        for (const q of [-0.8, 0, 0.8]) {
          g.cone(0.03, 0.12, { c: SHELL, c2: SHELL2, p: [s * 0.32, 0.47, q * 0.09], r: [q * 0.5, 0, -s * 1.9] }, 4);
        }
      }
      g.tor(0.075, 0.018, { c: GOLD, p: [0, 0.57, 0], r: [1.45, 0, 0] }, TAU, 9);
      g.oct(0.036, { c: PEARL, glow: 0.8, p: [0, 0.5, 0.115] });
      g.b(I.head);
      g.sph(0.158, { c: SKIN, p: [0, 0.13, 0.012], s: [0.92, 1.1, 0.95] }, 9);
      g.cone(0.02, 0.045, { c: SKIN, p: [0, 0.115, 0.168], r: [1.57, 0, 0] }, 4);
      eyes(g, 0x5af0e0, { x: 0.06, y: 0.15, z: 0.152, w: 0.05, h: 0.036, glow: 1.5, brow: HAIR2 });
      g.box(0.05, 0.016, 0.02, { c: 0xc83a50, p: [0, 0.052, 0.152] });
      g.sph(0.185, { c: HAIR, c2: HAIR2, p: [0, 0.17, -0.045], s: [1.02, 1.04, 1] }, 9);
      // it falls over one eye and to the waist on that side
      for (const [x0, x1, x2, l, r] of [
        [0.11, 0.2, 0.17, 0.52, 0.07],
        [-0.13, -0.19, -0.14, 0.34, 0.055],
      ]) {
        g.tube(
          [
            [x0 * 0.3, 0.3, 0.11],
            [x1, 0.17, 0.09],
            [x2 * 1.15, -0.05, 0.1],
            [x2, 0.12 - l, 0.13],
          ],
          r,
          { c: HAIR, c2: HAIR2 },
          5,
          0.016,
        );
      }
      // ears that are fins
      for (const s of [-1, 1]) {
        fan(0.27, 0.24, {
          p: [s * 0.14, 0.13, -0.01],
          r: [0, s > 0 ? 0.5 : Math.PI - 0.5, 0.55],
          c: 0x6af0d8,
          c2: SCALE2,
        });
      }
      // the crown: coral, a star, and the pearl nobody ever got back
      g.tor(0.175, 0.022, { c: GOLD, p: [0, 0.265, -0.01], r: [1.42, 0, 0] }, TAU, 11);
      for (const [a, h] of [
        [0, 0.3],
        [0.55, 0.22],
        [-0.55, 0.24],
        [1.15, 0.17],
        [-1.15, 0.15],
      ]) {
        const [x, z] = [Math.sin(a) * 0.165, Math.cos(a) * 0.165 - 0.01];
        g.tube(
          [
            [x, 0.27, z],
            [x * 1.25, 0.27 + h * 0.5, z * 1.05],
            [x * 1.5, 0.27 + h, z * 0.75],
          ],
          0.028,
          { c: CORAL, c2: 0xe0505a },
          3,
          0.012,
        );
        g.tube(
          [
            [x * 1.2, 0.27 + h * 0.4, z],
            [x * 1.2 + 0.05, 0.27 + h * 0.62, z * 1.1],
            [x * 1.25 + 0.05, 0.27 + h * 0.85, z],
          ],
          0.018,
          { c: CORAL, c2: 0xe0505a },
          2,
          0.008,
        );
      }
      g.sph(0.045, { c: PEARL, glow: 1.1, p: [0, 0.29, 0.185] }, 7);
      // the rest of it: a wave of its own down her back
      g.b(I.hair);
      for (const [x, l, r, c] of [
        [0, 0.72, 0.12, HAIR],
        [0.11, 0.56, 0.085, 0xff8a5a],
        [-0.11, 0.62, 0.085, HAIR],
      ]) {
        g.tube(
          [
            [x * 0.6, 0.08, 0.02],
            [x * 1.1, -l * 0.25, -0.13],
            [x * 1.5, -l * 0.55, -0.06],
            [x * 1.3, -l * 0.8, -0.16],
            [x * 1.9, -l, -0.1],
          ],
          r,
          { c, c2: HAIR2 },
          5,
          0.018,
        );
      }
      g.oct(0.05, { c: GOLD, p: [0.06, -0.02, -0.1], s: [1, 1, 0.5] });
      for (const [A, F] of [
        [I.armL, I.foreL],
        [I.armR, I.foreR],
      ]) {
        const s = A === I.armL ? 1 : -1;
        g.b(A);
        g.cap(0.052, 0.22, { c: SKIN, p: [0, -0.14, 0] }, 5);
        g.b(F);
        g.cyl(0.056, 0.042, 0.24, { c: SKIN, p: [0, -0.13, 0] }, 7);
        g.cyl(0.068, 0.056, 0.13, { c: 0x2ccab0, c2: SCALE2, p: [0, -0.18, 0] }, 7);
        g.tor(0.06, 0.014, { c: GOLD, p: [0, -0.105, 0], r: [1.57, 0, 0] }, TAU, 7);
        g.sph(0.052, { c: SKIN, p: [0, -0.3, 0] }, 7);
        fan(0.2, 0.26, {
          p: [s * 0.03, -0.17, -0.03],
          r: [0, s > 0 ? 0.9 : Math.PI - 0.9, 0.35],
          c: 0x6af0d8,
          c2: SCALE2,
        });
      }
      // a strip of net at her shoulder: no more, or nobody behind her would see that she has a tail
      tail(g, I, [0.09, 0.1, 0.09, 0.06], 0x9af0e8, 0x3a9ac8, 0.2, 0.24);
      lantern(g, I, 0x9affea, GOLD, 0.85);
      // what she stands in: the sea, as much of it as one person needs
      g.b(I.swell);
      const SEA = 0x2f9fd0;
      g.lathe(
        [
          [0.5, 0.0],
          [0.44, 0.05],
          [0.27, 0.075],
          [0.13, 0.13],
          [0.02, 0.14],
        ],
        { c: 0x58d0e8, c2: 0x1a5aa0 },
        10,
      );
      for (let i = 0; i < 3; i++) {
        const arm = [];
        for (let j = 0; j <= 5; j++) {
          const a = (i / 3) * TAU + j * 0.42;
          const r = 0.54 - j * 0.065;
          arm.push([Math.sin(a) * r, 0.045 + S5[j], Math.cos(a) * r]);
        }
        g.tube(arm, 0.045, { c: 0xf0ffff, c2: SEA }, 4, 0.018);
      }
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + 0.4;
        g.oct(0.045 + (i % 3) * 0.012, { c: 0xffffff, c2: 0x9ae0f4, p: [Math.sin(a) * 0.5, 0.05, Math.cos(a) * 0.5] });
      }
    },
  },
};

/** what is worn instead of held: the whole body is another one */
const WORN = { pilgrim: pilgrimDef, stylite: styliteDef };

/**
 * a hero to look at. spare: what they hold instead of their own weapon (models/votives.js), or what they wear
 * (models/engine.js); bare: nothing at all
 */
export function heroDef(id, aspect, { spare, bare } = {}) {
  if (Object.hasOwn(WORN, spare || '')) return WORN[spare](BODY[id]);
  const B = BODY[id];
  return {
    bones: B.bones,
    outline: 0.03,

    geo: (I) => {
      const g = new Geo();
      B.geo(g, I);
      if (spare) votive(g, I.wR, spare);
      else if (!bare) arm(g, I.wR, I.wL, ARM[id], aspect.id, aspect.c);
      return g.build();
    },
  };
}

/** one of them, ready to be moved */
export const heroRig = (id, aspect, spare) =>
  Rig.get(`hero_${id}_${aspect.id}${spare ? `+${spare}` : ''}`, heroDef(id, aspect, { spare }));

const ARM = {
  maren: 'staff',
  sorrel: 'daggers',
  bram: 'cleaver',
  ilse: 'bow',
  odo: 'censers',
  tove: 'fists',
  nerys: 'pike',
  morrow: 'crook',
  ligeia: 'harp',
};
