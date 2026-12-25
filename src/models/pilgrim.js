// The Iron Pilgrim: a wanderer of iron, more than twice as tall as whoever wears it. It is a figure like the heroes: the
// same bones, by name and in the same order, and two more for the feet. So every pose, every emote and every message to a
// friend's game fits it. Its hero looks out through the cage in its chest, and its plume and scarf have their colour.
import { Geo } from '../render/geo.js';
import { TAU } from '../core/utils.js';

const S = Math.sin;
const K = Math.cos;
const A = Math.abs;
const M = Math.max;

const BRASS = 0xe0a84c;
const BRASS2 = 0x7a4a20;
const PLATE = 0x6a789c; // blue iron, so that it stands off from brass floors and from its own fire
const PLATE2 = 0x272c42;
const IRON = 0x474c60;
const IRON2 = 0x1e2029;
const STEEL = 0xcfd9ee;
const HIDE = 0x7a4630;
const HIDE2 = 0x33201c;
const DARK = 0x120c14;
const FIRE = 0xff8a2a;
const LIGHT = 0xffcf70;

const BIG = 1.6; // how much larger the scarf is than a hero's
const SIDES = [
  ['L', 1],
  ['R', -1],
];

/** where its joints are, measured from the joint before */
const JOINTS = {
  hips: [0, 1.62, 0],
  torso: [0, 0.2, 0],
  head: [0, 1.3, 0.1],
  hair: [0, 0.62, -0.1],
  armL: [0.98, 1.0, 0],
  foreL: [0.06, -0.66, 0],
  armR: [-0.98, 1.0, 0],
  foreR: [-0.06, -0.66, 0],
  wR: [0, -0.68, 0],
  wL: [0, -0.68, 0],
  legL: [0.4, -0.04, 0],
  shinL: [0, -0.74, 0],
  legR: [-0.4, -0.04, 0],
  shinR: [0, -0.74, 0],
  sc1: [0.1, 1.2, -0.5],
  sc2: [0, -0.05 * BIG, -0.36 * BIG],
  sc3: [0, -0.05 * BIG, -0.36 * BIG],
  skF: [0, 0, 0.36],
  skB: [0, 0, -0.36],
  lamp: [0.72, 0.02, 0.24],
  stL: [0.34, 0.9, 0.5],
  stR: [-0.34, 0.9, 0.5],
};

const boneOf = ([name, [parent, ...at]]) => [name, [parent, ...(JOINTS[name] || at)]];

/** a hero's skeleton, stretched, with ankles at the end of the list */
const skeleton = (body) => ({
  ...Object.fromEntries(Object.entries(body.bones).map(boneOf)),
  footL: ['shinL', 0, -0.72, 0],
  footR: ['shinR', 0, -0.72, 0],
});

const rivets = (g, l, r = 0.035) => {
  for (const p of l) g.oct(r, { c: BRASS, p });
};

function trunk(g, I) {
  g.b(I.hips);
  g.cyl(0.46, 0.38, 0.34, { c: IRON, c2: IRON2, p: [0, 0, 0] }, 9);
  g.tor(0.47, 0.075, { c: HIDE, p: [0, 0.14, 0], r: [1.57, 0, 0], s: [1, 0.86, 1] }, TAU, 12);
  g.box(0.24, 0.22, 0.09, { c: BRASS, c2: BRASS2, p: [0, 0.13, 0.42] });
  // a skirt of iron tongues, as pilgrims wear leather
  for (const [n, s] of [
    [I.skF, 1],
    [I.skB, -1],
  ]) {
    g.b(n);
    for (const x of [-0.27, 0, 0.27]) {
      g.box(0.25, 0.62, 0.06, {
        c: x ? HIDE : PLATE,
        c2: x ? HIDE2 : PLATE2,
        p: [x, -0.24, s * (0.08 - A(x) * 0.25)],
        r: [s * -0.12, 0, x * 0.35],
        t: [0.8, 1],
      });
    }
    g.box(0.1, 0.3, 0.04, { c: BRASS, c2: BRASS2, p: [0, -0.16, s * 0.12], r: [s * -0.12, 0, 0] });
  }

  g.b(I.torso);
  g.cyl(0.4, 0.42, 0.34, { c: IRON, c2: IRON2, p: [0, 0.06, 0], s: [1, 1, 0.85] }, 10); // the waist
  for (const y of [-0.04, 0.08, 0.2])
    g.tor(0.42, 0.035, { c: BRASS2, p: [0, y, 0], r: [1.57, 0, 0], s: [1, 0.86, 1] }, TAU, 10);
  g.lathe(
    [
      [0.44, 0.22],
      [0.66, 0.44],
      [0.78, 0.76],
      [0.76, 1.02],
      [0.54, 1.2],
      [0.26, 1.28],
    ],
    { c: PLATE, c2: PLATE2, s: [1, 1, 0.74] },
    12,
  );
  g.tor(0.44, 0.085, { c: BRASS, c2: BRASS2, p: [0, 1.17, 0], r: [1.57, 0, 0], s: [1, 0.76, 1] }, TAU, 14); // collar
  cage(g);
  boiler(g);
  // a strap across it, with the badge of a pilgrim
  for (const s of [-1, 1]) {
    g.box(0.15, 0.62, 0.08, { c: PLATE, c2: PLATE2, p: [s * 0.55, 0.62, 0.42], r: [-0.1, s * 0.55, 0], t: [1.1, 1] });
    rivets(g, [
      [s * 0.6, 0.9, 0.44],
      [s * 0.56, 0.4, 0.42],
    ]);
  }
}

/** the opening in the chest: dark, with the glow of the hero's lantern in it, and bars that swing open like a door */
function cage(g) {
  g.sph(0.4, { c: DARK, p: [0, 0.74, 0.28], s: [1, 1.05, 0.78] }, 10);
  g.tor(0.37, 0.06, { c: BRASS, c2: BRASS2, p: [0, 0.74, 0.52], r: [-0.08, 0, 0], s: [1, 1.08, 1] }, TAU, 14);
  g.cyl(0.24, 0.26, 0.05, { c: LIGHT, glow: 1, p: [0, 0.42, 0.42] }, 8);
  for (const x of [-0.24, 0.24]) g.cyl(0.02, 0.02, 0.66, { c: STEEL, p: [x, 0.74, 0.62], r: [-0.08, 0, 0] }, 5);
}

/** what drives it, on its back like a pack: a boiler, two chimneys, a rolled blanket on top */
function boiler(g) {
  g.cyl(0.42, 0.46, 0.96, { c: BRASS, c2: BRASS2, p: [0, 0.66, -0.66] }, 10);
  g.dome(0.42, { c: BRASS, p: [0, 1.14, -0.66], s: [1, 0.5, 1] }, 1.57, 10);
  for (const y of [0.36, 0.96]) g.tor(0.45, 0.04, { c: IRON, p: [0, y, -0.66], r: [1.57, 0, 0] }, TAU, 12);
  g.cyl(0.2, 0.2, 0.08, { c: IRON, c2: IRON2, p: [0, 0.6, -1.1], r: [1.57, 0, 0] }, 8);
  g.cyl(0.14, 0.14, 0.03, { c: FIRE, glow: 1.8, p: [0, 0.6, -1.15], r: [1.57, 0, 0] }, 8);
  g.cyl(0.17, 0.17, 1.04, { c: HIDE, c2: HIDE2, p: [0, 1.36, -0.66], r: [0, 0, 1.57] }, 8);
  for (const s of [-1, 1]) {
    g.tor(0.175, 0.03, { c: BRASS, p: [s * 0.34, 1.36, -0.66], r: [0, 1.57, 0] }, TAU, 8);
    g.cyl(0.12, 0.16, 1.0, { c: IRON, c2: IRON2, p: [s * 0.5, 1.18, -0.78], r: [-0.12, 0, s * -0.16] }, 8);
    g.tor(0.14, 0.045, { c: BRASS, p: [s * 0.58, 1.66, -0.84], r: [1.45, 0, 0] }, TAU, 8);
    g.oct(0.09, { c: FIRE, glow: 2, p: [s * 0.58, 1.66, -0.84] });
    // where the fire comes out when it jumps
    g.cone(0.17, 0.3, { c: IRON, c2: IRON2, p: [s * 0.26, 0.1, -0.72] }, 8);
  }
}

/** a lantern for a face, under the wide hat of somebody who walks far */
function head(g, I, plume) {
  g.b(I.head);
  g.cyl(0.17, 0.22, 0.2, { c: IRON, c2: IRON2, p: [0, 0, 0] }, 8);
  g.cyl(0.24, 0.2, 0.4, { c: LIGHT, c2: FIRE, glow: 1.5, p: [0, 0.27, 0] }, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + TAU / 16;
    g.box(0.05, 0.44, 0.05, { c: IRON, c2: IRON2, p: [S(a) * 0.25, 0.27, K(a) * 0.25], r: [0, a, 0] });
  }
  g.box(0.1, 0.46, 0.08, { c: BRASS, c2: BRASS2, p: [0, 0.27, 0.27] });
  g.tor(0.25, 0.045, { c: BRASS, c2: BRASS2, p: [0, 0.07, 0], r: [1.57, 0, 0] }, TAU, 10);
  g.lathe(
    [
      [0.28, 0.5],
      [0.62, 0.4],
      [0.64, 0.45],
      [0.3, 0.56],
      [0.2, 0.8],
      [0.02, 0.88],
    ],
    { c: PLATE, c2: PLATE2, r: [-0.1, 0, 0] },
    12,
  );
  g.tor(0.28, 0.04, { c: plume, p: [0, 0.58, -0.06], r: [1.47, 0, 0] }, TAU, 12);
  // the scallop shell on its hat
  for (let i = -2; i <= 2; i++)
    g.box(0.05, 0.2, 0.04, { c: 0xf4e4c0, c2: BRASS, p: [i * 0.045, 0.66, 0.24], r: [-0.2, 0, i * -0.26] });
  g.b(I.hair);
  g.tube(
    [
      [0, 0.02, 0],
      [0, 0.2, -0.16],
      [0, 0.1, -0.46],
      [0, -0.3, -0.62],
    ],
    0.12,
    { c: plume },
    8,
    0.04,
  );
}

function arm(g, I, n, s) {
  g.b(I['arm' + n]);
  g.dome(0.5, { c: PLATE, c2: PLATE2, p: [s * 0.06, 0.02, 0], s: [1, 0.92, 1.05], r: [0, 0, s * -0.3] }, 1.65, 10);
  g.tor(0.47, 0.05, { c: BRASS, c2: BRASS2, p: [s * 0.09, 0.0, 0], r: [1.57, 0, 0], s: [1, 1.05, 1] }, TAU, 12);
  // a mortar on each shoulder
  g.cyl(0.19, 0.16, 0.62, { c: IRON, c2: IRON2, p: [s * 0.06, 0.5, 0.04], r: [0.85, 0, 0] }, 9);
  g.tor(0.19, 0.05, { c: BRASS, p: [s * 0.06, 0.7, 0.27], r: [-0.72, 0, 0] }, TAU, 9);
  g.cyl(0.13, 0.13, 0.04, { c: FIRE, glow: 1.4, p: [s * 0.06, 0.71, 0.28], r: [0.85, 0, 0] }, 8);
  g.cyl(0.18, 0.16, 0.6, { c: IRON, c2: IRON2, p: [0, -0.32, 0] }, 8);
  g.cyl(0.035, 0.035, 0.56, { c: STEEL, p: [s * 0.18, -0.34, 0] }, 5);

  g.b(I['fore' + n]);
  g.sph(0.2, { c: BRASS, c2: BRASS2, p: [0, 0, 0] }, 9);
  g.cyl(0.22, 0.31, 0.56, { c: PLATE, c2: PLATE2, p: [0, -0.34, 0] }, 9);
  for (const [y, r] of [
    [-0.12, 0.23],
    [-0.6, 0.31],
  ])
    g.tor(r, 0.045, { c: BRASS, c2: BRASS2, p: [0, y, 0], r: [1.57, 0, 0] }, TAU, 10);
  for (const z of [-0.29, 0.29]) g.cyl(0.04, 0.04, 0.5, { c: STEEL, p: [0, -0.34, z] }, 5); // the rams that drive the fist
  rivets(g, [
    [s * 0.28, -0.3, 0.12],
    [s * 0.28, -0.3, -0.12],
  ]);

  // a hand of four fingers and a thumb, closed
  g.b(I['w' + n]);
  g.box(0.46, 0.3, 0.42, { c: IRON, c2: IRON2, p: [0, -0.14, 0], t: [0.86, 0.86] });
  for (let i = 0; i < 4; i++) {
    const z = -0.165 + i * 0.11;
    g.box(0.36, 0.17, 0.1, { c: PLATE, c2: PLATE2, p: [s * 0.02, -0.34, z], t: [0.95, 0.95] });
    g.box(0.12, 0.2, 0.1, { c: IRON, c2: IRON2, p: [s * -0.2, -0.24, z] });
    g.cone(0.05, 0.1, { c: BRASS, p: [s * 0.04, -0.46, z], r: [Math.PI, 0, 0] }, 4);
  }
  g.cap(0.07, 0.2, { c: PLATE, c2: PLATE2, p: [s * -0.16, -0.16, 0.25], r: [0.3, 0, s * 0.5] }, 6);
}

function leg(g, I, n, s) {
  g.b(I['leg' + n]);
  g.sph(0.25, { c: BRASS, c2: BRASS2, p: [0, 0, 0] }, 9);
  g.cyl(0.21, 0.18, 0.66, { c: IRON, c2: IRON2, p: [0, -0.36, 0] }, 8);
  g.box(0.34, 0.54, 0.12, { c: PLATE, c2: PLATE2, p: [s * 0.03, -0.32, 0.19], t: [1.1, 1] });
  g.b(I['shin' + n]);
  g.sph(0.2, { c: IRON, p: [0, 0, 0] }, 8);
  g.dome(0.2, { c: BRASS, c2: BRASS2, p: [0, 0, 0.1], r: [1.57, 0, 0] }, 1.57, 8); // the knee
  g.cyl(0.19, 0.27, 0.58, { c: PLATE, c2: PLATE2, p: [0, -0.36, 0] }, 9);
  g.tor(0.27, 0.045, { c: BRASS, c2: BRASS2, p: [0, -0.62, 0], r: [1.57, 0, 0] }, TAU, 10);
  g.cyl(0.04, 0.04, 0.54, { c: STEEL, p: [0, -0.34, -0.24] }, 5);
  g.b(I['foot' + n]);
  g.sph(0.17, { c: IRON2, p: [0, 0, 0] }, 7);
  g.box(0.46, 0.2, 0.5, { c: IRON, c2: IRON2, p: [0, -0.02, -0.04], t: [0.78, 0.8] });
  g.box(0.48, 0.15, 0.34, { c: PLATE, c2: PLATE2, p: [0, -0.045, 0.36], t: [0.84, 0.7] });
  g.box(0.52, 0.05, 0.9, { c: BRASS2, p: [0, -0.1, 0.1] });
}

/** the colour of what streams behind a hero */
function clothOf(hero, bone) {
  for (let v = 0; v < hero.count; v++) if (hero.a[v * 2 + 1] === bone) return hero.c.slice(v * 3, v * 3 + 3);
  return [0.6, 0.1, 0.1];
}

/** body: the hero's own entry in BODY */
export const pilgrimDef = (body) => ({
  bones: skeleton(body),
  outline: 0.04,

  geo: (I) => {
    const hero = new Geo();
    body.geo(hero, I);
    const cloth = clothOf(hero, I.sc1);
    const g = new Geo();
    trunk(g, I);
    head(g, I, cloth);
    for (const [n, s] of SIDES) {
      arm(g, I, n, s);
      leg(g, I, n, s);
    }
    g.b(I.lamp);
    g.tor(0.1, 0.025, { c: BRASS, p: [0, -0.02, 0] }, TAU, 8);
    g.cone(0.17, 0.14, { c: BRASS, c2: BRASS2, p: [0, -0.14, 0] }, 6);
    g.cyl(0.12, 0.1, 0.26, { c: LIGHT, glow: 2, p: [0, -0.34, 0] }, 6);
    g.cyl(0.15, 0.15, 0.05, { c: BRASS2, p: [0, -0.49, 0] }, 6);
    g.take(hero, new Set([I.head]), { to: I.torso, at: [0, 0.54, 0.3], s: 1.15 });
    return g.take(hero, new Set([I.sc1, I.sc2, I.sc3]), { s: BIG }).build();
  },
});

// ------------------------------------------------------------ how it moves
/** sums up how far a leg has turned and turns the foot back, so that the sole lies on the floor. k: how much of it */
function soles(r, k = 1) {
  const at = (n) => r.bones[r.ix[n]].t[0];
  for (const [n] of SIDES) r.set('foot' + n, -(at('hips') + at('leg' + n) + at('shin' + n)) * k);
}

/** both legs bent, feet apart, the weight low. k: how deep */
export function squat(r, k) {
  r.pos('hips', 0, -0.5 * k, -0.12 * k);
  for (const [n, s] of SIDES) {
    r.set('leg' + n, -0.95 * k, s * 0.25 * k, s * 0.14);
    r.set('shin' + n, 1.6 * k);
  }
  soles(r);
}

/** one foot forward, one back: every blow comes out of the legs. s: 1 the left one is in front */
export function lungeStep(r, s, k = 1) {
  const [front, back] = s > 0 ? ['L', 'R'] : ['R', 'L'];
  r.pos('hips', 0, -0.26 * k, 0.12 * k);
  r.set('leg' + front, -0.85 * k, 0, s * 0.1);
  r.set('shin' + front, 0.85 * k);
  r.set('leg' + back, 0.55 * k, 0, s * -0.16);
  r.set('shin' + back, 0.3 * k);
  soles(r);
}

/** going up, turning over at the top, and coming down with both feet. k: 0 to 1 */
function flight(r, k) {
  if (k < 0.16) {
    squat(r, 1.1);
    r.set('torso', 0.4);
    r.set('head', -0.3);
    for (const [n, s] of SIDES) {
      r.set('arm' + n, 0.95, 0, s * 0.4);
      r.set('fore' + n, -0.5);
    }
  } else if (k < 0.5) {
    r.set('hips', 0.3);
    r.set('torso', -0.2);
    r.set('head', -0.35);
    for (const [n, s] of SIDES) {
      r.set('arm' + n, -2.7, 0, s * 0.35);
      r.set('fore' + n, -0.35);
      r.set('leg' + n, s > 0 ? 0.35 : -0.75);
      r.set('shin' + n, s > 0 ? 0.5 : 1.3);
      r.set('foot' + n, 0.6);
    }
  } else if (k < 0.74) {
    r.set('hips', 0.35);
    r.set('torso', 0.35);
    r.set('head', 0.1);
    for (const [n, s] of SIDES) {
      r.set('arm' + n, -2.2, 0, s * 0.75);
      r.set('fore' + n, -1.2);
      r.set('leg' + n, -1.5, 0, s * 0.2);
      r.set('shin' + n, 1.7);
      r.set('foot' + n, 0.1);
    }
  } else {
    r.set('hips', -0.1);
    r.set('torso', 0.35);
    r.set('head', 0.2);
    for (const [n, s] of SIDES) {
      r.set('arm' + n, -0.7, 0, s * 1.15);
      r.set('fore' + n, -0.6);
      r.set('leg' + n, -0.4, 0, s * 0.18);
      r.set('shin' + n, 0.35);
      r.set('foot' + n, 0.05);
    }
  }
}

/** it has come down: one knee, one fist on the floor, and up again. k: 1 to 0 */
function landing(r, k) {
  squat(r, 1.15 * k);
  r.set('torso', 0.75 * k, 0.25 * k, 0);
  r.set('head', -0.5 * k);
  r.set('armR', -0.9 * k, 0, -0.1);
  r.set('foreR', -0.15);
  r.set('armL', 0.7 * k, 0, 0.7 * k);
  r.set('foreL', -0.5);
}

export const PILGRIM = {
  hold(r, p, t) {
    const b = S(t * 1.7) * 0.03;
    for (const [n, s] of SIDES) {
      r.set('arm' + n, -0.12 + b, 0, s * 0.26);
      r.set('fore' + n, -0.62 - b);
      r.set('w' + n, 0, s * -0.35, 0);
    }
  },

  /** the weight from one leg to the other, the furnace breathing, and a look around under the hat */
  idle(r, p, t) {
    const b = S(t * 1.7);
    const w = S(t * 0.6);
    r.pos('hips', w * 0.05, -0.08 + b * 0.018, 0);
    r.set('hips', 0, 0.06, w * 0.025);
    r.set('torso', 0.08 + b * 0.02, -0.06, -w * 0.03);
    r.set('head', -0.04 - b * 0.02, S(t * 0.43) * 0.4, 0);
    r.set('legL', -0.24, 0.24, 0.1 - w * 0.025);
    r.set('legR', 0.06, -0.3, -0.12 - w * 0.025);
    r.set('shinL', 0.4);
    r.set('shinR', 0.3);
    r.set('hair', b * 0.05);
    soles(r);
  },

  run(r, p, t, m) {
    const f = 9 * (p.sprint ? 1.25 : 1);
    const s = S(t * f);
    const c = K(t * f);
    const a = (p.sprint ? 0.86 : 0.7) * m;
    r.set('hips', (p.sprint ? 0.26 : 0.12) * m, s * 0.14, s * 0.05 * m);
    r.pos('hips', s * 0.06 * m, A(c) * 0.15 - 0.2, 0);
    r.set('torso', 0.1, -s * 0.3, -s * 0.05 * m);
    r.set('head', -0.16 * m, s * 0.14, 0);
    r.set('legL', -s * a - 0.12, 0, 0.05);
    r.set('legR', s * a - 0.12, 0, -0.05);
    r.set('shinL', 0.32 + M(0, c) * 1.05 * m);
    r.set('shinR', 0.32 + M(0, -c) * 1.05 * m);
    soles(r, 0.75);
    if (!p.pose) {
      r.set('armR', s * 0.75 * m - 0.1, 0, -0.24);
      r.set('armL', -s * 0.75 * m - 0.1, 0, 0.24);
      r.set('foreR', -0.95 + s * 0.25);
      r.set('foreL', -0.95 - s * 0.25);
    }
    r.set('skF', -0.45 * m * A(s));
    r.set('skB', 0.45 * m * A(s));
    r.set('hair', -0.35 * m + c * 0.12);
  },

  /** what comes on top of standing and walking: it falls, it has landed, it gets up */
  after(r, p) {
    if ((p.vy || 0) - (p.gy || 0) > 0.5) flight(r, 0.9);
    const { land = 0 } = p.spare || {};
    if (land > 0) landing(r, Math.min(1, land * 5));
  },

  /** it does not dodge, it jumps */
  dash(r, p) {
    flight(r, p.spare?.flight ?? 0.4);
  },

  /** the lamp from its belt, thrown from high up */
  cast(r) {
    lungeStep(r, -1, 0.8);
    r.set('torso', 0.15, 0.55, 0);
    r.set('head', 0, -0.45, 0);
    r.set('armL', -2.1, 0, 0.1);
    r.set('foreL', -0.15);
    r.set('armR', 0.5, 0, -0.4);
    r.set('foreR', -1);
  },

  /** the cage opens, and all of the light comes out at once */
  nova(r, p) {
    const q = S((p?.animT || 0) * 46) * 0.03;
    squat(r, 0.55);
    r.set('torso', -0.42 + q, 0, q);
    r.set('head', -0.5, 0, q);
    for (const [n, s] of SIDES) {
      r.set('arm' + n, -1.5 + q, 0, s * 1.25);
      r.set('fore' + n, -0.5);
    }
  },

  dead(r, t) {
    const k = Math.min(1, t * 1.6);
    squat(r, 1.2 * k);
    r.set('torso', 0.9 * k, 0, 0.15 * k);
    r.set('head', 0.7 * k);
    for (const [n, s] of SIDES) {
      r.set('arm' + n, -0.6 * k, 0, s * 0.3);
      r.set('fore' + n, -0.2);
    }
  },

  step: { t: 0.35, v: 1, p: 0.5 },
  scarf: [0.7, 0.9],
};
