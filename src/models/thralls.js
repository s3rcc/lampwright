// The dead who walk with the Necromancer. Everybody has a lit candle on their head: that is what tells them from the
// foes, together with a rim of light in the same colour (game/thralls/thralls.js).
// Tell the kinds apart from the outline alone: a small stooped figure in a winding sheet with a spade, a lean dog, a
// giant with a tomb door on one arm, a king.
import { Geo } from '../render/geo.js';
import { TAU } from '../core/utils.js';

const S = Math.sin;
const K = Math.cos;
const BONE = 0xe4dcc0;
const BONE2 = 0x7c7660;
const TALLOW = 0xf2e6c4;
const TALLOW2 = 0xb09a6c;
const IRON = 0x6a6e80;
const IRON2 = 0x2c2c3a;
const RUST = 0x8a5434;
const GOLD = 0xffc65a;

const LR = [
  ['L', 1],
  ['R', -1],
];

/** somebody who stands on two legs. w shoulders, h hips, a arms, t torso, top: where the candle stands */
const upright = ({ w = 0.26, h = 0.62, a = 0.28, t = 0.42, top = 0.34 } = {}) => ({
  hips: [null, 0, h, 0],
  torso: ['hips', 0, 0.06, 0],
  head: ['torso', 0, t, 0.05],
  candle: ['head', 0, top + 0.26, 0],
  armL: ['torso', w, t * 0.85, 0],
  foreL: ['armL', 0, -a, 0],
  armR: ['torso', -w, t * 0.85, 0],
  foreR: ['armR', 0, -a, 0],
  legL: ['hips', 0.12, 0, 0],
  shinL: ['legL', 0, -(h - 0.05) / 2, 0],
  legR: ['hips', -0.12, 0, 0],
  shinR: ['legR', 0, -(h - 0.05) / 2, 0],
  rag: ['torso', 0, t * 0.8, -0.12],
});

const model = (bones, f) => ({
  bones,
  outline: 0.034,

  geo: (I) => {
    const g = new Geo();
    f(g, I);
    return g.build();
  },
});

/** a stump of tallow with a flame, its foot at y. c: the light */
const candle = (g, y, h, r, c, x = 0, z = 0) => {
  g.cyl(r * 0.85, r, h, { c: TALLOW, c2: TALLOW2, p: [x, y + h / 2, z] }, 7);
  g.tor(r * 0.95, r * 0.35, { c: TALLOW, p: [x, y + 0.02, z], r: [1.57, 0, 0] }, TAU, 7);
  g.cap(r * 0.3, h * 0.35, { c: TALLOW, p: [x + r * 0.8, y + h * 0.62, z + r * 0.3] }, 4); // a run of wax
  g.oct(r * 0.75, { c, glow: 2.4, p: [x, y + h + r * 1.1, z], s: [0.7, 1.9, 0.7] });
};

/** a skull that looks along +z, its light in the sockets */
const skull = (g, r, c, y = 0.12) => {
  g.sph(r, { c: BONE, c2: BONE2, p: [0, y, 0], s: [0.94, 1, 1.02] }, 9);
  g.box(r * 1.15, r * 0.5, r * 0.8, { c: BONE, c2: BONE2, p: [0, y - r * 0.82, r * 0.38], t: [0.8, 0.9] });
  for (const s of [-1, 1]) g.sph(r * 0.24, { c, glow: 2, p: [s * r * 0.4, y - r * 0.02, r * 0.86] }, 5);
};

const ribs = (g, r, y, n, step) => {
  for (let i = 0; i < n; i++) {
    g.tor(
      r * (1 - i * 0.07),
      0.024,
      { c: BONE, c2: BONE2, p: [0, y - i * step, 0.01], r: [1.45, 0, 0], s: [1, 0.75, 1] },
      TAU,
      9,
    );
  }
};

/** arms and legs of bare bone */
const bones = (g, I, { a, l, r = 0.045, foot = 0.17 }) => {
  for (const [n] of LR) {
    g.b(I['arm' + n]).cap(r, a * 0.75, { c: BONE, c2: BONE2, p: [0, -a / 2, 0] }, 5);
    g.b(I['fore' + n]).cap(r * 0.9, a * 0.7, { c: BONE, c2: BONE2, p: [0, -a / 2, 0] }, 5);
    g.sph(r * 1.5, { c: BONE, p: [0, -a, 0] }, 5);
    g.b(I['leg' + n]).cap(r * 1.1, l * 0.75, { c: BONE, c2: BONE2, p: [0, -l / 2, 0] }, 5);
    g.b(I['shin' + n]).cap(r, l * 0.75, { c: BONE, c2: BONE2, p: [0, -l / 2, 0] }, 5);
    g.box(r * 2.1, 0.05, foot, { c: BONE, c2: BONE2, p: [0, -l + 0.015, foot * 0.24] });
  }
};

const WAKE = 0xc6f25a;
const PALE = 0xffd890;
const WARM = 0xffb878;

export const THRALLS = {
  // ------------------------------------------------ somebody's neighbour, in a winding sheet, with their own spade
  walker: model(upright(), (g, I) => {
    const SHEET = 0x8a8ca4;
    const SHEET2 = 0x3a3a54;
    g.b(I.hips);
    g.lathe(
      [
        [0.25, -0.42],
        [0.21, -0.2],
        [0.14, 0.08],
      ],
      { c: SHEET, c2: SHEET2, s: [1, 1, 0.8] },
      8,
    );
    g.b(I.torso);
    g.cap(0.035, 0.36, { c: BONE2, p: [0, 0.2, -0.03] }, 4);
    ribs(g, 0.17, 0.34, 3, 0.085);
    g.sph(0.075, { c: WAKE, glow: 1.5, p: [0, 0.24, 0.02] }, 6);
    // the sheet over both shoulders, knotted in front
    g.lathe(
      [
        [0.3, 0.2],
        [0.27, 0.32],
        [0.13, 0.45],
      ],
      { c: SHEET, c2: SHEET2, s: [1, 1, 0.82] },
      8,
    );
    g.oct(0.06, { c: SHEET, p: [0.05, 0.3, 0.22], s: [1.3, 0.9, 0.7] });
    g.b(I.rag).ext(
      [
        [-0.22, 0],
        [0.22, 0],
        [0.26, -0.5],
        [0.1, -0.42],
        [-0.02, -0.6],
        [-0.13, -0.44],
        [-0.27, -0.56],
      ],
      0.03,
      { c: SHEET, c2: SHEET2, r: [0.2, 0, 0] },
    );
    g.b(I.head);
    skull(g, 0.17, WAKE);
    candle(g, 0.25, 0.26, 0.062, WAKE);
    bones(g, I, { a: 0.28, l: 0.285 });
    g.b(I.foreR);
    g.cyl(0.022, 0.022, 0.95, { c: 0x7a5a3a, c2: 0x3c2a1c, p: [0, -0.28, 0.2], r: [1.57, 0, 0] }, 5);
    g.ext(
      [
        [-0.1, 0],
        [0.1, 0],
        [0.115, 0.2],
        [0, 0.34],
        [-0.115, 0.2],
      ],
      0.025,
      { c: IRON, c2: RUST, p: [0, -0.28, 0.64], r: [1.57, 0, 0] },
    );
  }),

  // ------------------------------------------------ a dog that waited at the grave until it was let in
  hound: model(
    {
      body: [null, 0, 0.56, 0],
      chest: ['body', 0, 0.02, 0.22],
      head: ['chest', 0, 0.16, 0.24],
      jaw: ['head', 0, -0.05, 0.06],
      candle: ['chest', 0, 0.46, -0.06],
      tail: ['body', 0, 0.08, -0.32],
      tail2: ['tail', 0, 0, -0.24],
      legFL: ['chest', 0.12, -0.06, 0.04],
      shinFL: ['legFL', 0, -0.25, 0],
      legFR: ['chest', -0.12, -0.06, 0.04],
      shinFR: ['legFR', 0, -0.25, 0],
      legBL: ['body', 0.11, 0, -0.26],
      shinBL: ['legBL', 0, -0.26, 0],
      legBR: ['body', -0.11, 0, -0.26],
      shinBR: ['legBR', 0, -0.26, 0],
    },
    (g, I) => {
      const HIDE = 0x6a5648;
      const HIDE2 = 0x2e2420;
      g.b(I.body);
      g.cap(0.075, 0.34, { c: HIDE, c2: HIDE2, p: [0, 0.03, -0.08], r: [1.57, 0, 0] }, 6);
      g.sph(0.12, { c: HIDE, c2: HIDE2, p: [0, 0.02, -0.27], s: [0.95, 0.9, 1.1] }, 7);
      for (let i = 0; i < 4; i++) g.cone(0.03, 0.11, { c: BONE, p: [0, 0.13, 0.06 - i * 0.1], r: [-0.4, 0, 0] }, 4);
      g.b(I.chest);
      for (let i = 0; i < 3; i++) {
        g.tor(
          0.15 - i * 0.012,
          0.022,
          { c: BONE, c2: BONE2, p: [0, -0.03, 0.04 - i * 0.1], s: [0.8, 1.15, 1] },
          TAU,
          9,
        );
      }
      g.sph(0.07, { c: PALE, glow: 1.5, p: [0, -0.02, -0.02] }, 6);
      g.sph(0.115, { c: HIDE, c2: HIDE2, p: [0, 0.07, 0.08], s: [1, 0.9, 1.2] }, 7);
      candle(g, 0.17, 0.2, 0.05, PALE, 0, -0.06);
      g.b(I.head);
      g.sph(0.095, { c: BONE, c2: BONE2, p: [0, 0.03, 0.03], s: [0.95, 0.9, 1.1] }, 7);
      g.box(0.1, 0.075, 0.24, { c: BONE, c2: BONE2, p: [0, 0, 0.19], r: [0.12, 0, 0], t: [0.7, 0.8] });
      for (const s of [-1, 1]) {
        g.sph(0.026, { c: PALE, glow: 2.2, p: [s * 0.055, 0.05, 0.11] }, 4);
        g.cone(0.045, 0.2, { c: HIDE, c2: HIDE2, p: [s * 0.075, 0.14, -0.05], r: [-0.7, 0, -s * 0.25] }, 4);
      }
      g.b(I.jaw).box(0.08, 0.035, 0.2, { c: BONE2, p: [0, -0.02, 0.09], t: [0.7, 1] });
      for (const s of [-1, 1]) g.cone(0.016, 0.06, { c: BONE, p: [s * 0.03, 0.02, 0.17] }, 3);
      g.b(I.tail).cap(0.026, 0.2, { c: HIDE, c2: HIDE2, p: [0, 0, -0.12], r: [1.57, 0, 0] }, 4);
      g.b(I.tail2).cone(0.03, 0.26, { c: BONE, c2: BONE2, p: [0, 0, -0.12], r: [-1.57, 0, 0] }, 4);
      for (const n of ['FL', 'FR', 'BL', 'BR']) {
        const back = n[0] === 'B';
        g.b(I['leg' + n]).cap(back ? 0.055 : 0.042, 0.16, { c: back ? HIDE : BONE, c2: BONE2, p: [0, -0.12, 0] }, 5);
        g.b(I['shin' + n]).cap(0.028, 0.18, { c: BONE, c2: BONE2, p: [0, -0.12, 0] }, 4);
        g.box(0.065, 0.04, 0.12, { c: BONE2, p: [0, -0.235, 0.03] });
      }
    },
  ),

  // ------------------------------------------------ whoever was buried with the door
  warden: model(upright({ w: 0.44, h: 0.68, a: 0.36, t: 0.6, top: 0.3 }), (g, I) => {
    const STONE = 0x8c8a94;
    const STONE2 = 0x44424e;
    g.b(I.hips);
    g.sph(0.24, { c: IRON, c2: IRON2, s: [1.1, 0.8, 0.9] }, 8);
    for (const a of [-0.6, 0, 0.6]) {
      g.box(0.18, 0.36, 0.05, { c: IRON, c2: RUST, p: [S(a) * 0.24, -0.2, K(a) * 0.2], r: [-0.1, a, 0], t: [0.9, 1] });
    }
    g.b(I.torso);
    g.lathe(
      [
        [0.24, 0],
        [0.33, 0.26],
        [0.42, 0.46],
        [0.2, 0.64],
      ],
      { c: 0x585c70, c2: IRON2, s: [1, 1, 0.74] },
      9,
    );
    g.box(0.06, 0.34, 0.06, { c: WARM, glow: 1.5, p: [0, 0.3, 0.27] }); // light between the plates
    for (const s of [-1, 1]) {
      g.dome(0.2, { c: IRON, c2: RUST, p: [s * 0.46, 0.5, 0], s: [1, 0.8, 1] }, 1.57, 8);
      candle(g, 0.62, 0.14, 0.05, WARM, s * 0.46, 0);
    }
    g.b(I.rag).ext(
      [
        [-0.3, 0],
        [0.3, 0],
        [0.36, -0.8],
        [0.12, -0.68],
        [-0.1, -0.86],
        [-0.36, -0.72],
      ],
      0.04,
      { c: 0x7a4030, c2: 0x34181a, p: [0, 0, -0.16], r: [0.14, 0, 0] },
    );
    g.b(I.head);
    skull(g, 0.17, WARM, 0.1);
    g.cyl(0.2, 0.19, 0.13, { c: IRON, c2: RUST, p: [0, 0.18, 0] }, 9);
    candle(g, 0.24, 0.22, 0.075, WARM);
    bones(g, I, { a: 0.36, l: 0.315, r: 0.08, foot: 0.26 });
    // the door, worn on the arm
    g.b(I.foreL);
    g.ext(
      [
        [-0.36, -0.6],
        [0.36, -0.6],
        [0.36, 0.34],
        [0.2, 0.56],
        [0, 0.64],
        [-0.2, 0.56],
        [-0.36, 0.34],
      ],
      0.12,
      { c: STONE, c2: STONE2, p: [0.13, -0.18, 0.05], r: [0, 1.57, 0] },
      0.02,
    );
    g.tor(0.13, 0.03, { c: RUST, p: [0.23, -0.16, 0.05], r: [0, 1.57, 0] }, TAU, 9);
    g.box(0.03, 0.4, 0.05, { c: STONE2, p: [0.21, 0.14, 0.05] });
    // and the lintel, for everybody else
    g.b(I.foreR);
    g.cyl(0.045, 0.045, 0.9, { c: 0x5a4030, c2: 0x2a1c18, p: [0, -0.36, 0.26], r: [1.57, 0, 0] }, 6);
    g.box(0.34, 0.5, 0.34, { c: STONE, c2: STONE2, p: [0, -0.36, 0.78], t: [0.86, 0.86] });
    for (const y of [-0.52, -0.2]) g.box(0.37, 0.06, 0.37, { c: IRON, c2: RUST, p: [0, y, 0.78] });
  }),

  // ------------------------------------------------ the oldest one down there. He was not asked, he was reminded
  king: model(upright({ w: 0.36, h: 0.72, a: 0.36, t: 0.58, top: 0.34 }), (g, I) => {
    const ROBE = 0x3a4a3a;
    const ROBE2 = 0x141e1c;
    g.b(I.hips);
    g.lathe(
      [
        [0.42, -0.66],
        [0.32, -0.3],
        [0.2, 0.08],
      ],
      { c: ROBE, c2: ROBE2, s: [1, 1, 0.85] },
      10,
    );
    g.tor(0.23, 0.035, { c: GOLD, p: [0, 0.02, 0], r: [1.57, 0, 0], s: [1, 0.8, 1] }, TAU, 10);
    g.b(I.torso);
    g.cap(0.05, 0.5, { c: BONE2, p: [0, 0.28, -0.03] }, 4);
    ribs(g, 0.24, 0.46, 4, 0.1);
    g.sph(0.13, { c: WAKE, glow: 1.8, p: [0, 0.3, 0.02] }, 8);
    // ermine, what the moths have left of it
    g.lathe(
      [
        [0.4, 0.47],
        [0.34, 0.55],
        [0.15, 0.63],
      ],
      { c: 0xb8b8a4, c2: 0x5c6458, s: [1.05, 1, 0.76] },
      10,
    );
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) / 10) * TAU;
      const drop = 0.13 + 0.12 * ((i * 7) % 3);
      g.ext(
        [
          [-0.12, 0],
          [0.12, 0],
          [0.05, -drop],
          [-0.06, -drop * 0.6],
        ],
        0.03,
        { c: 0x9c9c88, c2: 0x4a5248, p: [S(a) * 0.41, 0.49, K(a) * 0.3], r: [-0.14, a, 0] },
      );
    }
    g.b(I.rag).ext(
      [
        [-0.34, 0],
        [0.34, 0],
        [0.52, -1.0],
        [0.26, -0.9],
        [0.05, -1.12],
        [-0.2, -0.92],
        [-0.5, -1.06],
      ],
      0.04,
      { c: ROBE, c2: ROBE2, p: [0, 0, -0.14], r: [0.2, 0, 0] },
    );
    g.b(I.head);
    skull(g, 0.19, WAKE);
    g.ext(
      [
        [-0.1, 0],
        [0.1, 0],
        [0.06, -0.26],
        [0, -0.4],
        [-0.06, -0.26],
      ],
      0.05,
      { c: 0xd8dcc8, c2: 0x7c8a70, p: [0, -0.04, 0.16], r: [-0.15, 0, 0] },
    );
    g.cyl(0.21, 0.19, 0.08, { c: GOLD, c2: 0x8a5a20, p: [0, 0.24, 0] }, 10);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      candle(g, 0.27, i % 2 ? 0.13 : 0.2, 0.036, WAKE, S(a) * 0.17, K(a) * 0.17);
    }
    bones(g, I, { a: 0.36, l: 0.335, r: 0.06, foot: 0.24 });
    // a sword nobody alive could lift
    g.b(I.foreR);
    g.cyl(0.035, 0.035, 0.34, { c: 0x4a3020, p: [0, -0.36, 0.04], r: [1.57, 0, 0] }, 6);
    g.box(0.44, 0.07, 0.07, { c: GOLD, c2: 0x8a5a20, p: [0, -0.36, 0.22] });
    g.ext(
      [
        [-0.09, 0],
        [0.09, 0],
        [0.12, 0.9],
        [0, 1.22],
        [-0.12, 0.9],
      ],
      0.04,
      { c: 0xc8d4c0, c2: 0x4a5a50, p: [0, -0.36, 0.24], r: [1.57, 0, 0] },
      0.01,
    );
    g.box(0.03, 0.05, 0.8, { c: WAKE, glow: 1.4, p: [0, -0.36, 0.7] });
  }),
};

// ------------------------------------------------------------ how they move
/** out of the ground: both arms first */
const climb = (r, k) => {
  r.pos('hips', 0, -0.9 * (1 - k), 0);
  r.set('torso', 0.7 * (1 - k));
  r.set('armL', -2.8 + k * 2, 0, 0.3);
  r.set('armR', -2.8 + k * 2, 0, -0.3);
  r.set('head', -0.5 * (1 - k));
};

/** two legs. o: hunch, stride, heavy */
const gait = (r, t, o) => {
  const m = t.moveAmt;
  const w = S(t.walk * o.step);
  const c = K(t.walk * o.step);
  const idle = S(t.phaseAge * 2.2 + t.uid) * (1 - m);
  r.set('hips', 0.12 * m, w * 0.12 * m, w * o.roll * m);
  r.pos('hips', 0, Math.abs(c) * 0.05 * m + idle * 0.012, 0);
  r.set('torso', o.hunch + idle * 0.03, -w * 0.16 * m, 0);
  r.set('head', -o.hunch * 0.6, S(t.phaseAge * 0.9 + t.uid) * 0.25 * (1 - m), idle * 0.06);
  r.set('legL', -w * 0.75 * m);
  r.set('legR', w * 0.75 * m);
  r.set('shinL', 0.12 + Math.max(0, c) * 0.8 * m);
  r.set('shinR', 0.12 + Math.max(0, -c) * 0.8 * m);
  r.set('armL', w * 0.5 * m - 0.25, 0, 0.22);
  r.set('foreL', -0.45);
  r.set('armR', -w * 0.35 * m - 0.3, 0, -0.2);
  r.set('foreR', -0.5);
  r.set('rag', 0.25 * m + w * 0.08);
};

const lifted = (r, k) => {
  r.set('torso', -0.3 * k, -0.35 * k, 0);
  r.set('armR', -0.3 - 2.5 * k, 0, -0.25);
  r.set('foreR', -0.5 - 0.4 * k);
  r.set('armL', -0.9 * k, 0, 0.35);
};

const struck = (r) => {
  r.set('torso', 0.65, 0.3, 0);
  r.set('armR', -1.05, 0, 0.1);
  r.set('foreR', -0.1);
  r.set('armL', 0.5, 0, 0.4);
  r.set('legL', -0.6);
  r.set('shinL', 0.6);
  r.set('legR', 0.4);
};

const flying = (r) => {
  r.set('hips', 0.5);
  r.set('torso', 0.2);
  r.set('armL', -2.6, 0, 0.5);
  r.set('armR', -2.8, 0, -0.4);
  r.set('foreR', -0.3);
  r.set('legL', 0.6);
  r.set('legR', 0.9);
  r.set('shinL', 0.8);
  r.set('shinR', 0.6);
  r.set('rag', 0.9);
};

const onTwoLegs = (o) => (r, t) => {
  gait(r, t, o);
  if (t.phase === 'rise') climb(r, Math.min(1, t.phaseAge / 0.6));
  else if (t.phase === 'wind') lifted(r, Math.min(1, (t.phaseAge / t.def.wind) * 1.4));
  else if (t.phase === 'leap') flying(r);
  else if (t.strikeTime > 0) struck(r);
  else if (t.phase === 'fall') {
    r.pos('hips', 0, -0.3, 0);
    r.set('torso', 0.9);
    r.set('head', 0.7);
    r.set('legL', -1.2);
    r.set('shinL', 1.9);
    r.set('legR', -1.1);
    r.set('shinR', 1.9);
  }
};

const dog = (r, t) => {
  const m = t.moveAmt;
  const w = t.walk * 2.4;
  const idle = 1 - m;
  r.pos('body', 0, Math.abs(S(w)) * 0.09 * m, 0);
  r.set('body', S(w) * 0.16 * m);
  r.set('chest', -S(w) * 0.12 * m);
  for (const [n, a] of [
    ['FL', 0],
    ['FR', 0.5],
    ['BL', 2.6],
    ['BR', 3.1],
  ]) {
    r.set('leg' + n, S(w + a) * 0.95 * m + (n[0] === 'B' ? 0.18 : -0.05));
    r.set('shin' + n, (n[0] === 'B' ? -0.4 : 0.1) + Math.max(0, K(w + a)) * (n[0] === 'B' ? -0.5 : 0.8) * m);
  }
  r.set('head', 0.12 * m + S(t.phaseAge * 1.3 + t.uid) * 0.12 * idle, S(t.phaseAge * 0.8 + t.uid) * 0.4 * idle, 0);
  r.set('jaw', 0.15 + 0.12 * Math.abs(S(t.phaseAge * 5)));
  r.set('tail', -0.5 + 0.3 * m, S(t.phaseAge * 9) * 0.35 * idle, 0);
  r.set('tail2', -0.4, S(t.phaseAge * 9 - 0.8) * 0.4 * idle, 0);
  if (t.phase === 'rise') {
    const k = Math.min(1, t.phaseAge / 0.6);
    r.pos('body', 0, -0.7 * (1 - k), 0);
    r.set('body', -0.7 * (1 - k));
  } else if (t.phase === 'wind') {
    r.pos('body', 0, -0.12, -0.12);
    r.set('body', -0.22);
    r.set('jaw', 0.75);
  } else if (t.phase === 'leap') {
    r.set('body', -0.15);
    r.set('jaw', 0.9);
    for (const n of ['FL', 'FR']) r.set('leg' + n, -1.3);
    for (const n of ['BL', 'BR']) r.set('leg' + n, 1.2);
  } else if (t.strikeTime > 0) {
    r.pos('body', 0, 0.06, 0.2);
    r.set('chest', 0.3);
    r.set('head', 0.35, S(t.phaseAge * 40) * 0.3, 0);
    r.set('jaw', 0);
  } else if (t.phase === 'fall') {
    r.pos('body', 0, -0.34, 0);
    r.set('head', 0.6);
    for (const n of ['FL', 'FR']) r.set('leg' + n, -1.4);
    for (const n of ['BL', 'BR']) r.set('leg' + n, 1.4);
  }
};

const POSES = {
  walker: onTwoLegs({ hunch: 0.32, step: 3.1, roll: 0.09 }),
  hound: dog,
  warden: onTwoLegs({ hunch: 0.16, step: 2, roll: 0.12 }),
  king: onTwoLegs({ hunch: 0.05, step: 1.5, roll: 0.04 }),
};

/** the whole body, every frame. t: the thrall (kind, phase, phaseAge, walk, moveAmt, strikeTime) */
export function poseThrall(rig, t) {
  rig.zero();
  POSES[t.kind](rig, t);
  rig.rate = t.phase === 'go' && !(t.strikeTime > 0) ? 16 : 30;
}
