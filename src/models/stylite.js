// The Iron Stylite: a lighthouse that has learned to walk. Taller and thinner than the Pilgrim, on the legs of a heron,
// with a gun as long as itself where the right arm should be. Its hero sits behind the window in its tower.
import { Geo } from '../render/geo.js';
import { TAU } from '../core/utils.js';
import { SIDES, assemble, fallApart, fold, skeleton, soles, suffer, wait, wearer } from './engine.js';

const S = Math.sin;
const K = Math.cos;
const A = Math.abs;
const M = Math.max;
const H = Math.PI / 2;

const LIME = 0xe9dfc6; // whitewash
const LIME2 = 0x8f8a86;
const SLATE = 0x2f8088;
const SLATE2 = 0x123640;
const BRASS = 0xe0a84c;
const BRASS2 = 0x7a4a20;
const IRON = 0x4a5064;
const IRON2 = 0x1d2029;
const STEEL = 0xcfd9ee;
const DARK = 0x100e18;
const BEAM = 0x9ff4e6;
const FIRE = 0xffc06a;

const BIG = 1.7; // how much larger the scarf is than a hero's
const THIGH = 1.0;
const SHIN = 1.18;

/** where its joints are, measured from the joint before */
const JOINTS = {
  hips: [0, 2.2, 0],
  torso: [0, 0.16, 0],
  head: [0, 1.44, 0],
  hair: [0, 1.02, 0],
  armL: [0.66, 0.92, 0.04],
  foreL: [0.05, -0.62, 0],
  armR: [-0.7, 0.92, 0.04],
  foreR: [-0.06, -0.5, 0],
  wR: [0, -2.1, 0],
  wL: [0, -0.6, 0],
  legL: [0.34, -0.06, 0],
  shinL: [0, -THIGH, 0],
  legR: [-0.34, -0.06, 0],
  shinR: [0, -THIGH, 0],
  sc1: [0.05, 1.2, -0.46],
  sc2: [0, -0.05 * BIG, -0.36 * BIG],
  sc3: [0, -0.05 * BIG, -0.36 * BIG],
  skF: [0, -0.02, 0.3],
  skB: [0, -0.02, -0.3],
  lamp: [0.5, 0.0, 0.26],
  stL: [0.3, 0.9, 0.4],
  stR: [-0.3, 0.9, 0.4],
};

function tower(g, I) {
  g.b(I.hips);
  g.cyl(0.36, 0.26, 0.34, { c: IRON, c2: IRON2, p: [0, 0, 0] }, 9);
  g.cyl(0.05, 0.05, 0.9, { c: STEEL, p: [0, -0.06, 0], r: [0, 0, H] }, 6); // the axle both legs hang from
  g.tor(0.38, 0.06, { c: BRASS, c2: BRASS2, p: [0, 0.13, 0], r: [H, 0, 0] }, TAU, 12);
  for (const [n, s] of [
    [I.skF, 1],
    [I.skB, -1],
  ]) {
    g.b(n);
    for (const x of [-0.17, 0.17])
      g.box(0.3, 0.56, 0.05, {
        c: SLATE,
        c2: SLATE2,
        p: [x, -0.24, s * 0.04],
        r: [s * -0.14, 0, x * 0.4],
        t: [0.8, 1],
      });
  }

  // whitewashed and banded like any other lighthouse, narrower towards the top
  g.b(I.torso);
  for (const [y, r0, r1, c, c2] of [
    [0.16, 0.5, 0.42, LIME, LIME2],
    [0.48, 0.55, 0.5, SLATE, SLATE2],
    [0.8, 0.53, 0.55, LIME, LIME2],
    [1.1, 0.44, 0.53, SLATE, SLATE2],
  ])
    g.cyl(r1 * 0.98, r0, 0.33, { c, c2, p: [0, y, 0], s: [1, 1, 0.9] }, 12);
  // the window its hero looks out of
  g.sph(0.31, { c: DARK, p: [0, 0.76, 0.33], s: [1, 1.1, 0.72] }, 9);
  g.tor(0.3, 0.055, { c: BRASS, c2: BRASS2, p: [0, 0.76, 0.5], s: [1, 1.12, 1] }, TAU, 12);
  g.cyl(0.18, 0.2, 0.04, { c: FIRE, glow: 1, p: [0, 0.48, 0.42] }, 7);
  // the gallery under the lamp, with its railing
  g.cyl(0.68, 0.46, 0.14, { c: BRASS, c2: BRASS2, p: [0, 1.33, 0] }, 12);
  g.tor(0.66, 0.025, { c: BRASS, p: [0, 1.62, 0], r: [H, 0, 0] }, TAU, 14);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    g.cyl(0.02, 0.02, 0.24, { c: BRASS2, p: [S(a) * 0.66, 1.5, K(a) * 0.66] }, 4);
  }
  // what it lives on: a keg of oil and one crooked chimney
  g.cyl(0.29, 0.29, 0.86, { c: BRASS, c2: BRASS2, p: [0, 0.62, -0.58] }, 9);
  for (const y of [0.34, 0.9]) g.tor(0.3, 0.035, { c: IRON, p: [0, y, -0.58], r: [H, 0, 0] }, TAU, 10);
  g.tube(
    [
      [0, 1.0, -0.62],
      [0, 1.2, -0.86],
      [0.05, 1.5, -0.9],
      [0.02, 1.84, -0.86],
    ],
    0.1,
    { c: IRON, c2: IRON2 },
    6,
    0.13,
  );
  g.oct(0.09, { c: FIRE, glow: 2, p: [0.02, 1.84, -0.86] });
}

/** the lamp itself, its shutters, and a roof like a candle snuffer */
function lampRoom(g, I, cloth) {
  g.b(I.head);
  g.cyl(0.29, 0.31, 0.52, { c: BEAM, c2: FIRE, glow: 1.3, p: [0, 0.28, 0] }, 8);
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * TAU;
    g.box(0.05, 0.56, 0.05, { c: IRON, c2: IRON2, p: [S(a) * 0.32, 0.28, K(a) * 0.32], r: [0, a, 0] });
  }
  g.cyl(0.21, 0.21, 0.08, { c: BRASS, c2: BRASS2, p: [0, 0.28, 0.36], r: [H, 0, 0] }, 9); // the eye it aims with
  g.cyl(0.15, 0.15, 0.03, { c: 0xe8fffa, glow: 2.2, p: [0, 0.28, 0.41], r: [H, 0, 0] }, 9);
  g.cone(0.52, 0.56, { c: SLATE, c2: SLATE2, p: [0, 0.82, 0] }, 9);
  g.tor(0.5, 0.045, { c: BRASS, c2: BRASS2, p: [0, 0.55, 0], r: [H, 0, 0] }, TAU, 12);
  g.sph(0.09, { c: BRASS, p: [0, 1.12, 0] }, 7);
  // a pennant in the colour of whoever is in it
  g.b(I.hair);
  g.cyl(0.018, 0.018, 0.62, { c: STEEL, p: [0, 0.32, 0] }, 4);
  g.tube(
    [
      [0, 0.56, 0],
      [0, 0.52, -0.24],
      [0, 0.56, -0.5],
      [0, 0.46, -0.8],
    ],
    0.1,
    { c: cloth },
    7,
    0.02,
  );
}

/** the right arm: a gun. It lies along the forearm, so that whoever points points with it */
function gun(g, I) {
  g.b(I.armR);
  g.sph(0.29, { c: BRASS, c2: BRASS2, p: [-0.02, 0, 0] }, 9);
  g.cyl(0.13, 0.15, 0.48, { c: IRON, c2: IRON2, p: [-0.04, -0.26, 0] }, 7);
  g.b(I.foreR);
  g.box(0.36, 0.72, 0.4, { c: SLATE, c2: SLATE2, p: [0, -0.16, 0], t: [0.86, 0.86] }); // the breech
  g.cyl(0.24, 0.24, 0.26, { c: BRASS, c2: BRASS2, p: [-0.02, -0.1, -0.26], r: [0, 0, H] }, 9); // a drum of shells
  g.cyl(0.13, 0.17, 1.1, { c: IRON, c2: IRON2, p: [0, -0.98, 0] }, 9);
  g.cyl(0.085, 0.11, 0.86, { c: STEEL, c2: IRON, p: [0, -1.78, 0] }, 8);
  for (const y of [-0.56, -0.98, -1.4]) g.tor(0.16, 0.035, { c: BRASS, p: [0, y, 0], r: [H, 0, 0] }, TAU, 9);
  g.cyl(0.03, 0.03, 1.0, { c: BRASS2, p: [0, -0.92, 0.2] }, 5); // the rail it slides back on
  g.b(I.wR);
  g.cyl(0.15, 0.19, 0.26, { c: BRASS, c2: BRASS2, p: [0, -0.06, 0] }, 9);
  g.cyl(0.11, 0.11, 0.03, { c: BEAM, glow: 1.6, p: [0, -0.2, 0] }, 8);
}

/** the left one is only there to carry shells and to hold on */
function hand(g, I) {
  g.b(I.armL);
  g.dome(0.34, { c: LIME, c2: LIME2, p: [0.03, 0, 0], r: [0, 0, -0.35] }, 1.7, 9);
  g.tor(0.32, 0.04, { c: BRASS, c2: BRASS2, p: [0.05, -0.02, 0], r: [H, 0, 0] }, TAU, 10);
  g.cyl(0.11, 0.1, 0.56, { c: IRON, c2: IRON2, p: [0, -0.32, 0] }, 7);
  g.b(I.foreL);
  g.sph(0.14, { c: BRASS, c2: BRASS2 }, 8);
  g.cyl(0.13, 0.17, 0.5, { c: LIME, c2: LIME2, p: [0, -0.31, 0] }, 8);
  g.tor(0.17, 0.03, { c: BRASS, p: [0, -0.52, 0], r: [H, 0, 0] }, TAU, 9);
  g.b(I.wL);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    g.box(0.07, 0.3, 0.08, {
      c: IRON,
      c2: IRON2,
      p: [S(a) * 0.1, -0.12, K(a) * 0.1],
      r: [K(a) * 0.25, 0, S(a) * -0.25],
    });
  }
}

function leg(g, I, n) {
  g.b(I['leg' + n]);
  g.cyl(0.23, 0.23, 0.2, { c: BRASS, c2: BRASS2, r: [0, 0, H] }, 9);
  g.cyl(0.17, 0.11, THIGH - 0.1, { c: LIME, c2: LIME2, p: [0, -THIGH / 2, 0] }, 8);
  g.cyl(0.03, 0.03, THIGH - 0.2, { c: STEEL, p: [0, -THIGH / 2, 0.19] }, 5);
  g.b(I['shin' + n]);
  g.cyl(0.15, 0.15, 0.18, { c: BRASS, c2: BRASS2, r: [0, 0, H] }, 9);
  g.cyl(0.09, 0.07, SHIN - 0.1, { c: IRON, c2: IRON2, p: [0, -SHIN / 2, 0] }, 7);
  g.b(I['foot' + n]);
  g.sph(0.11, { c: BRASS2 }, 7);
  // three toes and a heel
  for (const [a, l] of [
    [0, 0.5],
    [0.6, 0.42],
    [-0.6, 0.42],
    [Math.PI, 0.3],
  ])
    g.box(0.12, 0.09, l, { c: SLATE, c2: SLATE2, p: [S(a) * l * 0.5, -0.05, K(a) * l * 0.5], r: [0, a, 0] });
}

/** body: the hero's own entry in BODY */
export const styliteDef = (body) => ({
  bones: skeleton(body, JOINTS, SHIN),
  outline: 0.04,

  geo: (I) => {
    const { hero, cloth } = wearer(body, I);
    const g = new Geo();
    tower(g, I);
    lampRoom(g, I, cloth);
    gun(g, I);
    hand(g, I);
    for (const [n] of SIDES) leg(g, I, n);
    g.b(I.lamp);
    g.cone(0.15, 0.12, { c: BRASS, c2: BRASS2, p: [0, -0.12, 0] }, 6);
    g.cyl(0.1, 0.09, 0.24, { c: FIRE, glow: 2, p: [0, -0.3, 0] }, 6);
    g.take(hero, new Set([I.head]), { to: I.torso, at: [0, 0.56, 0.34], s: 1 });
    return g.take(hero, new Set([I.sc1, I.sc2, I.sc3]), { s: BIG }).build();
  },
});

// ------------------------------------------------------------ how it moves
/** the knees of a heron bend backwards. k: how deep */
export function crouch(r, k) {
  r.pos('hips', 0, -0.72 * k, 0.04 * k);
  for (const [n, s] of SIDES) {
    r.set('leg' + n, 0.82 * k, s * 0.12 * k, s * 0.16);
    r.set('shin' + n, -1.5 * k);
  }
  soles(r);
}

/** the feet wide apart, one in front: it stands like a gun carriage. k: how deep */
export function planted(r, k = 1) {
  r.pos('hips', 0, -0.42 * k, -0.06 * k);
  r.set('legL', -0.5 * k, 0, 0.24);
  r.set('shinL', -0.2 * k);
  r.set('legR', 0.85 * k, 0, -0.24);
  r.set('shinR', -0.75 * k);
  soles(r);
}

/** the gun level, the other hand under the barrel. kick: how much of the last shot is still in the arm, 0 to 1 */
export function aim(r, kick = 0) {
  r.set('torso', 0.06 - kick * 0.24, 0.16 + kick * 0.14, 0);
  r.set('head', -0.02 + kick * 0.1, -0.16, 0);
  r.set('armR', -0.32, 0, -0.1);
  r.pos('armR', 0, 0, -0.42 * kick);
  r.set('foreR', -1.25 - kick * 0.22);
  r.set('armL', -0.95, 0, -0.5);
  r.set('foreL', -0.75);
}

/** a leap on stilts: gathered, stretched out, gathered again, and down. k: 0 to 1 */
function leap(r, k) {
  const tuck = S(k * Math.PI);
  r.pos('hips', 0, -0.3 * (1 - tuck), 0);
  r.set('hips', 0.42 * tuck, 0, 0);
  r.set('torso', 0.1, 0, 0);
  r.set('head', -0.35 * tuck, 0, 0);
  r.set('legL', 1.15 * tuck, 0, 0.12);
  r.set('shinL', -1.7 * tuck);
  r.set('legR', k < 0.6 ? 0.6 : -0.5 * tuck, 0, -0.12);
  r.set('shinR', k < 0.6 ? -0.2 : -0.7 * tuck);
  r.set('footL', 0.5 * tuck);
  r.set('footR', 0.5 * tuck);
  r.set('armR', 0.35, 0, -0.3);
  r.set('foreR', -1.2);
  r.set('armL', -0.4, 0, 1.1);
  r.set('foreL', -0.5);
}

export const STYLITE = {
  hold(r, p, t) {
    const b = S(t * 1.4) * 0.02;
    r.set('armR', 0.12 + b, 0, -0.14);
    r.set('foreR', -0.95 - b);
    r.set('armL', 0.05 + b, 0, 0.22);
    r.set('foreL', -0.7);
  },

  /** it looks out over the sea, turning its lamp all the way from one side to the other */
  idle(r, p, t) {
    const w = S(t * 0.5);
    crouch(r, 0.3 + S(t * 1.4) * 0.02);
    r.set('hips', 0, 0, w * 0.02);
    r.set('torso', 0.05, 0, -w * 0.03);
    r.set('head', 0, S(t * 0.45) * 0.9, 0);
    r.set('hair', 0, -S(t * 0.45) * 0.4, 0);
  },

  /** long steps, high knees, and the tower nodding over them */
  run(r, p, t, m) {
    const f = 7.4 * (p.sprint ? 1.25 : 1);
    const s = S(t * f);
    const c = K(t * f);
    const a = (p.sprint ? 0.74 : 0.6) * m;
    r.pos('hips', s * 0.05 * m, A(c) * 0.16 - 0.34, 0);
    r.set('hips', (p.sprint ? 0.22 : 0.1) * m, s * 0.1, s * 0.05 * m);
    r.set('torso', 0.04, -s * 0.14, -s * 0.07 * m);
    r.set('head', -0.14 * m - A(c) * 0.06, s * 0.05, 0);
    for (const [n, q, lift] of [
      ['L', s, c],
      ['R', -s, -c],
    ]) {
      r.set('leg' + n, 0.42 - q * a - M(0, lift) * 0.35 * m, 0, n === 'L' ? 0.07 : -0.07);
      r.set('shin' + n, -0.78 - M(0, lift) * 0.75 * m);
    }
    soles(r, 0.8);
    if (!p.pose) {
      r.set('armR', 0.2 + s * 0.12 * m, 0, -0.16);
      r.set('armL', -s * 0.5 * m, 0, 0.3);
      r.set('foreL', -0.8);
    }
    r.set('skF', -0.4 * m * A(s));
    r.set('skB', 0.4 * m * A(s));
    r.set('hair', -0.2 * m);
  },

  after(r, p) {
    if ((p.vy || 0) - (p.gy || 0) > 0.5) leap(r, 0.7);
    const { land = 0 } = p.spare || {};
    if (land > 0) crouch(r, 0.3 + Math.min(1, land * 5) * 0.85);
    suffer(r, p);
  },

  dash(r, p) {
    leap(r, p.spare?.flight ?? 0.5);
  },

  cast(r) {
    planted(r, 0.6);
    r.set('torso', 0.12, -0.35, 0);
    r.set('head', 0, 0.3, 0);
    r.set('armL', -2.3, 0, 0.2);
    r.set('foreL', -0.2);
    r.set('armR', 0.3, 0, -0.3);
    r.set('foreR', -1.1);
  },

  nova(r, p) {
    const q = S((p?.animT || 0) * 46) * 0.03;
    crouch(r, 0.7);
    r.set('torso', -0.3 + q, 0, q);
    r.set('head', -0.5, (p?.animT || 0) * 9, 0);
    r.set('armL', -1.2, 0, 1.3);
    r.set('armR', -0.9, 0, -1.1);
    r.set('foreR', -0.6);
  },

  dead(r, t) {
    const k = Math.min(1, t * 1.5);
    crouch(r, 1.35 * k);
    r.set('torso', 0.7 * k, 0.2 * k, 0.2 * k);
    r.set('head', 0.6 * k);
    r.set('armR', 0.2 * k);
    r.set('foreR', -0.7);
  },

  don: (r, k) => assemble(r, k, crouch),
  fold: (r, k) => fold(r, k, crouch),
  wreck: (r, k) => fallApart(r, k, 3.2),
  wait: (r, t) => wait(r, t, crouch),

  step: { t: 0.42, v: 0.8, p: 0.75 },
  scarf: [0.7, 0.9],
};
