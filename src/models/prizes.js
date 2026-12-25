// What falls out of the One-Armed Saint, as things one could pick up: its arms, a handful of coins, a heart of silver,
// and what it gives those it does not like (game/saint/dooms.js). Each is a small rig around its own middle; how it
// falls and turns is up to game/saint/prizes.js.
import { TAU } from '../core/utils.js';
import { mk, ring } from './folk.js';
import { votive } from './votives.js';

const S = Math.sin;
const K = Math.cos;
const H = Math.PI / 2;

const GOLD = 0xffc65a;
const GOLD2 = 0x9a5a1c;
const BRASS = 0xc08a3a;
const BRONZE = 0x6a4220;
const IRON = 0x5a5f74;
const IRON2 = 0x22222e;
const RUST = 0xb0603a;
const RUST2 = 0x4a2018;
const WAX = 0xf0e2c0;
const BONE = 0xe4d8b8;
const BAD = 0xb070ff; // the light in everything that means harm

const one = (f) => mk({ body: [null, 0, 0, 0] }, (g) => f(g), null);

/** one of the arms, hung up by its middle. It lies along +z, as in a hand */
const HANG = -0.55;
export const armsPrize = (id) =>
  mk(
    { body: [null, 0, 0, 0], arms: ['body', 0, 0, HANG] },
    (g, I) => {
      votive(g, I.arms, id);
    },
    null,
  );

export const COINS = 12;
export const coinsPrize = mk(
  Object.fromEntries([
    ['body', [null, 0, 0, 0]],
    ...Array.from({ length: COINS }, (_, i) => ['c' + i, ['body', 0, 0, 0]]),
  ]),
  (g, I) => {
    for (let i = 0; i < COINS; i++) {
      g.b(I['c' + i]);
      g.cyl(0.2, 0.2, 0.05, { c: GOLD, c2: GOLD2, glow: 0.25 }, 9);
      g.cyl(0.13, 0.13, 0.065, { c: 0xffe49a, c2: GOLD, glow: 0.3 }, 6);
    }
  },
  null,
);

/** two halves of a heart: a turned outline, thick in the middle */
const heart = (g, r, o) => {
  for (const s of [-1, 1]) g.sph(r * 0.62, { ...o, p: [s * r * 0.44, r * 0.3, 0], s: [1, 1, 0.72] }, 9);
  g.cone(r * 0.99, r * 1.35, { ...o, p: [0, -r * 0.48, 0], r: [Math.PI, 0, 0], s: [1, 1, 0.6] }, 9);
};

/** a votive heart as they hang in chapels, with a flame on top and a wreath of rays */
export const heartPrize = one((g) => {
  heart(g, 0.5, { c: 0xe83a52, c2: 0x8a1028, glow: 0.25 });
  g.cone(0.15, 0.42, { c: 0xffe08a, c2: 0xff8a2a, glow: 2, p: [0, 0.74, 0] }, 6);
  g.tor(0.17, 0.05, { c: GOLD, c2: GOLD2, p: [0, 0.54, 0], r: [H, 0, 0] }, TAU, 9);
  ring(11, (a, i) => {
    if (K(a) > 0.86) return; // there the flame stands
    const l = i % 2 ? 0.3 : 0.2;
    g.cone(0.05, l, { c: GOLD, c2: GOLD2, p: [S(a) * 0.76, K(a) * 0.76 - 0.04, -0.06], r: [0, 0, -a] }, 4);
  });
});

/** what each doom looks like, by its id in DOOMS */
export const DOOM_FORMS = {
  /** a heart with three swords in it */
  blood: one((g) => {
    heart(g, 0.52, { c: 0x8a1c30, c2: 0x2c0814 });
    g.sph(0.2, { c: BAD, glow: 1.4, p: [0, 0.05, 0.22] }, 7);
    for (const a of [-0.8, 0, 0.8]) {
      const at = (d) => [S(a) * d, K(a) * d + 0.05, 0.02];
      g.box(0.09, 0.8, 0.04, { c: 0xd4dcec, c2: IRON, p: at(0.62), r: [0, 0, -a] });
      g.box(0.3, 0.06, 0.08, { c: BRASS, c2: BRONZE, p: at(0.94), r: [0, 0, -a] });
      g.cyl(0.035, 0.035, 0.22, { c: IRON2, p: at(1.07), r: [0, 0, -a] }, 5);
    }
  }),

  /** a ball, a chain and a shackle */
  lead: one((g) => {
    g.sph(0.46, { c: IRON, c2: IRON2, p: [0.08, -0.2, 0] }, 9);
    g.tor(0.47, 0.05, { c: IRON2, p: [0.08, -0.2, 0], r: [H, 0, 0] }, TAU, 9);
    g.oct(0.13, { c: BAD, glow: 1.6, p: [0.08, -0.2, 0.42] });
    for (let i = 0; i < 4; i++)
      g.tor(
        0.1,
        0.032,
        { c: 0x8a90a8, c2: IRON, p: [-0.08 - i * 0.12, 0.3 + i * 0.12, 0], r: [0, i % 2 ? H : 0, 0.7] },
        TAU,
        5,
      );
    g.tor(0.25, 0.07, { c: IRON, c2: IRON2, p: [-0.68, 0.86, 0], r: [0, 0.4, 0] }, 5.2, 7);
  }),

  /** a sword that has been in the sea for longer than it was above it */
  rust: one((g) => {
    g.box(0.2, 0.72, 0.06, { c: RUST, c2: RUST2, p: [0, 0.14, 0] });
    g.ext(
      [
        [-0.1, 0],
        [0.1, 0],
        [0.09, 0.26],
        [0.0, 0.1],
        [-0.08, 0.16],
      ],
      0.06,
      { c: RUST, c2: RUST2, p: [0, 0.5, 0] },
    );
    g.box(0.17, 0.34, 0.06, { c: RUST, c2: RUST2, p: [0.34, 0.68, 0.04], r: [0, 0, -0.7], t: [0.3, 1] }); // the point
    g.box(0.62, 0.1, 0.13, { c: BRONZE, c2: IRON2, p: [0, -0.26, 0] });
    g.cyl(0.05, 0.05, 0.36, { c: IRON2, p: [0, -0.48, 0] }, 6);
    g.sph(0.1, { c: BRONZE, p: [0, -0.7, 0] }, 7);
    g.oct(0.09, { c: BAD, glow: 1.6, p: [0, -0.26, 0.09] });
    for (const [x, y] of [
      [-0.07, 0.2],
      [0.07, 0.36],
      [0.03, -0.02],
    ])
      g.ico(0.07, { c: BONE, c2: 0x8a7a5a, p: [x, y, 0.05] });
  }),

  /** a looking glass with a crack in it */
  glass: one((g) => {
    g.cyl(
      0.46,
      0.46,
      0.05,
      { c: 0xb4a8e8, c2: 0x4a3a8a, glow: 0.4, p: [0, 0.24, 0], r: [H, 0, 0], s: [1, 1, 1.2] },
      12,
    );
    g.tor(0.48, 0.07, { c: BRASS, c2: BRONZE, p: [0, 0.24, 0], s: [1, 1.2, 1] }, TAU, 14);
    g.cyl(0.05, 0.08, 0.5, { c: BRASS, c2: BRONZE, p: [0, -0.56, 0] }, 7);
    g.sph(0.1, { c: BRASS, p: [0, -0.84, 0] }, 7);
    for (const [x, y, l, a] of [
      [0.03, 0.3, 0.5, 0.5],
      [-0.12, 0.12, 0.34, -0.9],
      [0.16, 0.14, 0.32, 1.7],
      [-0.08, 0.5, 0.3, -0.2],
    ])
      g.box(0.03, l, 0.02, { c: BAD, glow: 1.8, p: [x, y, 0.04], r: [0, 0, a] });
  }),

  /** a purse with a hole, and one coin on its way out */
  purse: one((g) => {
    g.lathe(
      [
        [0.02, -0.48],
        [0.34, -0.42],
        [0.48, -0.12],
        [0.38, 0.18],
        [0.16, 0.36],
        [0.26, 0.54],
      ],
      { c: 0x7a4a34, c2: 0x2e1814 },
      10,
    );
    g.tor(0.18, 0.045, { c: GOLD, c2: GOLD2, p: [0, 0.35, 0], r: [H, 0, 0] }, TAU, 9);
    g.sph(0.17, { c: 0x140810, p: [0.12, -0.16, 0.36], s: [1, 1.1, 0.5] }, 8);
    g.tor(0.17, 0.03, { c: BAD, glow: 1.4, p: [0.12, -0.16, 0.42], s: [1, 1.1, 1] }, TAU, 9);
    g.cyl(0.13, 0.13, 0.04, { c: GOLD, c2: GOLD2, p: [0.2, -0.5, 0.44], r: [1.1, 0, 0.4] }, 9);
  }),

  /** a candle that somebody has burned at both ends */
  candle: one((g) => {
    g.cyl(0.42, 0.34, 0.1, { c: BRASS, c2: BRONZE, p: [0, -0.4, 0] }, 10);
    g.tor(0.14, 0.035, { c: BRASS, p: [0.46, -0.34, 0] }, TAU, 8);
    g.cyl(0.2, 0.28, 0.32, { c: WAX, c2: 0x9a8258, p: [0, -0.2, 0] }, 8);
    for (const [a, l] of [
      [0.4, 0.2],
      [2.2, 0.28],
      [4.1, 0.16],
    ])
      g.cap(0.06, l, { c: WAX, c2: 0xb09868, p: [S(a) * 0.23, -0.24, K(a) * 0.23] }, 6);
    g.cyl(0.02, 0.02, 0.16, { c: IRON2, p: [0, 0.02, 0] }, 4);
    g.cone(0.11, 0.44, { c: 0xe6c8ff, c2: BAD, glow: 2, p: [0, 0.3, 0] }, 6);
  }),
};
