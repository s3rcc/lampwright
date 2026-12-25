// The One-Armed Saint: a drowned reliquary as tall as two people. Behind a pane in the chest three drums turn, and the arm
// that is left, lifted with a lamp in the hand, is the lever. +z is the front.
import { TAU } from '../core/utils.js';
import { mk, ring } from './folk.js';

const BRASS = 0xe0ab52;
const BRASS2 = 0x7a4a20;
const GREEN = 0x4f9a86; // what the sea has made of the brass
const GREEN2 = 0x16363a;
const STONE = 0x6c7488;
const STONE2 = 0x2c3044;
const DARK = 0x140c18;
const WAX = 0xf4e4c0;
const CORAL = 0xd8604a;

/** where the drums are, seen from the foot of the Saint: a game puts its pictures there */
export const DRUMS = { y: 1.52, z: 0.86, gap: 0.47 };
/** how far the arm comes down, in radians */
export const PULL = 1.75;

const drum = (g, x) => {
  g.cyl(0.33, 0.33, 0.4, { c: 0xf0dcb0, c2: 0xc09a60, p: [x, 0, 0], r: [0, 0, Math.PI / 2] }, 10);
  for (const s of [-1, 1]) g.cyl(0.35, 0.35, 0.03, { c: BRASS2, p: [x + s * 0.2, 0, 0], r: [0, 0, Math.PI / 2] }, 10);
};

const candle = (g, x, y, z, h) => {
  g.cyl(0.045, 0.055, h, { c: WAX, c2: 0xb09060, p: [x, y + h / 2, z] }, 5);
  g.cone(0.04, 0.14, { c: 0xffd070, glow: 2.2, p: [x, y + h + 0.08, z] }, 5);
};

function plinth(g) {
  g.cyl(1.3, 1.45, 0.24, { c: STONE, c2: STONE2, p: [0, 0.12, 0] }, 8);
  g.cyl(1.05, 1.2, 0.2, { c: STONE, c2: STONE2, p: [0, 0.34, 0] }, 8);
  for (const [x, z, h] of [
    [-1.0, 0.55, 0.3],
    [-0.8, 0.86, 0.18],
    [1.02, 0.5, 0.22],
    [0.76, 0.88, 0.34],
  ])
    candle(g, x, 0.24, z, h);
  // the bowl that offerings go into
  g.lathe(
    [
      [0.1, 0],
      [0.16, 0.12],
      [0.4, 0.3],
      [0.34, 0.3],
      [0.1, 0.16],
    ],
    { c: BRASS, c2: BRASS2, p: [0, 0.4, 1.0] },
    8,
  );
  g.cyl(0.31, 0.31, 0.02, { c: 0xffc050, glow: 0.5, p: [0, 0.67, 1.0] }, 8);
}

function robe(g) {
  g.lathe(
    [
      [1.02, 0.4],
      [0.92, 0.7],
      [0.84, 1.3],
      [0.8, 1.95],
      [0.62, 2.35],
      [0.3, 2.55],
    ],
    { c: GREEN, c2: GREEN2, s: [1, 1, 0.82] },
    10,
  );
  ring(5, (a) => {
    if (Math.cos(a) > 0.5) return; // the front has its window
    g.box(0.12, 1.7, 0.1, {
      c: BRASS,
      c2: BRASS2,
      p: [Math.sin(a) * 0.88, 1.25, Math.cos(a) * 0.74],
      r: [-0.1, a, 0],
      t: [0.6],
    });
  });
  // the window: a deep dark box in a brass frame with a pointed head
  g.box(1.56, 0.86, 0.3, { c: DARK, p: [0, DRUMS.y, 0.62] });
  for (const s of [-1, 1]) {
    g.box(0.13, 1.06, 0.26, { c: BRASS, c2: BRASS2, p: [s * 0.82, DRUMS.y, 0.8] });
    g.box(1.78, 0.13, 0.26, { c: BRASS, c2: BRASS2, p: [0, DRUMS.y + s * 0.49, 0.8] });
    g.box(0.05, 0.86, 0.1, { c: BRASS2, p: [s * 0.235, DRUMS.y, 0.86] });
    g.oct(0.09, { c: 0xff5a4a, glow: 1, p: [s * 0.82, DRUMS.y + 0.49, 0.94] });
  }
  g.ext(
    [
      [-0.86, 0],
      [0, 0.44],
      [0.86, 0],
    ],
    0.16,
    { c: BRASS, c2: BRASS2, p: [0, DRUMS.y + 0.54, 0.74] },
  );
  g.oct(0.13, { c: 0xffc65a, glow: 1.4, p: [0, DRUMS.y + 0.72, 0.86] });
  // the shoulder that lost its arm, bound with a chain, and what grew on it
  g.sph(0.28, { c: GREEN, c2: GREEN2, p: [-0.74, 2.1, 0] }, 7);
  g.cyl(0.19, 0.15, 0.24, { c: BRASS, c2: BRASS2, p: [-0.94, 2.06, 0], r: [0, 0, 1.4] }, 7);
  g.cyl(0.13, 0.13, 0.04, { c: DARK, p: [-1.06, 2.04, 0], r: [0, 0, 1.4] }, 7);
  for (const [x, y, z, s] of [
    [-0.7, 2.36, 0.1, 0.16],
    [-0.86, 2.3, -0.06, 0.12],
    [-0.52, 0.64, 0.78, 0.15],
    [0.9, 0.62, 0.36, 0.13],
  ])
    g.ico(s, { c: CORAL, c2: 0x6a2430, p: [x, y, z] });
  // arms that were never fetched: a blade and an axe hang from the hem
  for (const [x, a] of [
    [-0.98, 0.25],
    [0.98, -0.2],
  ]) {
    g.box(0.07, 0.62, 0.04, { c: 0xb8c4d8, c2: 0x5a6480, p: [x, 1.0, 0.36], r: [0, 0, a], t: [1.5, 1] });
    g.box(0.24, 0.05, 0.07, { c: BRASS, p: [x, 1.3, 0.36], r: [0, 0, a] });
  }
}

function hood(g) {
  g.sph(0.46, { c: GREEN, c2: GREEN2, p: [0, 0.3, -0.04], s: [0.95, 1.12, 1] }, 9);
  g.cone(0.3, 0.42, { c: GREEN, c2: GREEN2, p: [0, 0.82, -0.12], r: [-0.25, 0, 0] }, 7);
  g.sph(0.33, { c: DARK, p: [0, 0.26, 0.19], s: [0.92, 1.12, 0.8] }, 8);
  for (const s of [-1, 1]) {
    g.sph(0.055, { c: 0xffd890, glow: 2.4, p: [s * 0.12, 0.3, 0.43] }, 5);
    g.box(0.07, 0.62, 0.1, { c: BRASS, c2: BRASS2, p: [s * 0.32, 0.26, 0.32], r: [0, 0, s * 0.12] });
  }
}

function crown(g) {
  g.tor(0.74, 0.05, { c: BRASS, c2: BRASS2 }, TAU, 18);
  g.tor(0.56, 0.025, { c: BRASS2 }, TAU, 16);
  ring(9, (a) => {
    if (Math.cos(a) < -0.7) return;
    const x = Math.sin(a) * 0.74;
    const y = Math.cos(a) * 0.74;
    g.box(0.05, 0.2, 0.05, { c: BRASS, p: [x * 0.88, y * 0.88, 0], r: [0, 0, -a] });
    candle(g, x, y, 0, 0.16);
  });
}

function lever(g) {
  g.sph(0.3, { c: BRASS, c2: BRASS2 }, 8);
  g.cap(0.14, 0.42, { c: GREEN, c2: GREEN2, p: [0.06, 0.36, 0], r: [0, 0, -0.14] }, 7);
  g.sph(0.15, { c: BRASS, c2: BRASS2, p: [0.12, 0.7, 0] }, 7);
  g.cyl(0.1, 0.13, 0.56, { c: BRASS, c2: BRASS2, p: [0.12, 1.02, 0] }, 7);
  g.box(0.24, 0.2, 0.16, { c: GREEN, c2: GREEN2, p: [0.12, 1.36, 0] });
  for (let i = 0; i < 3; i++) g.cap(0.04, 0.16, { c: GREEN, p: [0.03 + i * 0.09, 1.52, 0.09], r: [0.35, 0, 0] }, 5);
  g.sph(0.21, { c: 0xff6a4a, c2: 0xc02030, glow: 0.8, p: [0.12, 1.66, 0] }, 9);
}

export const SAINT = mk(
  {
    body: [null, 0, 0, 0],
    head: ['body', 0, 2.42, 0.1],
    halo: ['head', 0, 0.42, -0.34],
    arm: ['body', 0.86, 2.1, 0.05],
    r0: ['body', -DRUMS.gap, DRUMS.y, 0.62],
    r1: ['body', 0, DRUMS.y, 0.62],
    r2: ['body', DRUMS.gap, DRUMS.y, 0.62],
  },
  (g, I) => {
    g.b(I.body);
    plinth(g);
    robe(g);
    g.b(I.head);
    hood(g);
    g.b(I.halo);
    crown(g);
    g.b(I.arm);
    lever(g);
    for (const n of ['r0', 'r1', 'r2']) {
      g.b(I[n]);
      drum(g, 0);
    }
  },
  () => {},
);
