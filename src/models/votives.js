// The arms hung on the One-Armed Saint: ten weapons for the second hand (game/spare/votives.js). Like the heroes' own
// they hang from the right wrist and point along +z, under 450 triangles each. All of them are too large for a person,
// and every one has its own outline: a sun, a bell, a spool, an anchor, a crescent, a barrel, a spiked wheel, a row of
// pipes, a smoking lantern on a crook, an open book.
import { TAU } from '../core/utils.js';
import { band, blade, each, lite, plate, wrap } from './weapons.js';

const S = Math.sin;
const K = Math.cos;
const H = Math.PI / 2;
const FWD = [H, 0, 0];

const GOLD = 0xffc65a;
const BRASS = 0xc08a3a;
const BRONZE = 0x7a4e20;
const VERDIGRIS = 0x4f9a84;
const IRON = 0x565a72;
const DARK = 0x2a2838;
const LEATHER = 0x6a3c2a;
const WOOD = 0x6a4430;
const WOOD2 = 0x35201a;
const BONE = 0xeadcbc;
const ICE = 0xa8ecff;

const haft = (g, z0, z1, r = 0.045, c = WOOD, c2 = WOOD2) =>
  g.cyl(r, r, z1 - z0, { c, c2, p: [0, 0, (z0 + z1) / 2], r: FWD }, 6);

const FORMS = {
  /** the sun of a monstrance on a lance as long as two people */
  lance(g) {
    haft(g, -1, 0.95, 0.04, BRASS, BRONZE);
    wrap(g, 0.045, -0.2, 0.25, 4, LEATHER);
    g.oct(0.07, { c: GOLD, p: [0, 0, -1.03], s: [1, 1, 1.6] });
    g.tor(0.27, 0.032, { c: GOLD, p: [0, 0, 1.02], r: FWD }, 9);
    g.sph(0.15, { c: 0xffe49a, glow: 2, p: [0, 0, 1.02], s: [1, 0.45, 1] });
    each(8, (a, i) => {
      if (i === 0) return; // there the blade begins
      const l = i % 2 ? 0.2 : 0.3;
      g.cone(0.045, l, { c: GOLD, p: [S(a) * (0.28 + l / 2), 0, 1.02 + K(a) * (0.28 + l / 2)], r: [H, a, 0] });
    });
    blade(
      g,
      [
        [1.26, -0.09, 0.09, 0.04],
        [1.5, -0.13, 0.13, 0.05],
        [2.25, -0.02, 0.02, 0.02],
      ],
      { c: 0xfff0c0, c2: GOLD, glow: 0.9 },
    );
  },

  /** the bell of a drowned church, swung by its beam */
  maul(g) {
    haft(g, -0.85, 1.35, 0.055);
    wrap(g, 0.06, -0.3, 0.3, 4, LEATHER);
    band(g, 0.075, -0.82, 0.1, BRASS, 6);
    for (const x of [-1, 1]) g.box(0.09, 0.14, 0.3, { c: IRON, c2: DARK, p: [x * 0.1, 0, 1.32] });
    // mouth to the left, crown to the right, so that it strikes with the rim
    g.lathe(
      [
        [0.05, -0.36],
        [0.2, -0.34],
        [0.25, -0.2],
        [0.28, 0.08],
        [0.42, 0.34],
        [0.44, 0.4],
        [0.36, 0.38],
      ],
      { c: BRASS, c2: VERDIGRIS, p: [0, 0, 1.38], r: [0, 0, H] },
      8,
    );
    g.tor(0.29, 0.02, { c: GOLD, p: [-0.06, 0, 1.38], r: [0, H, 0] }, 8);
    g.sph(0.13, { c: 0xffa040, glow: 1.6, p: [-0.42, 0, 1.38] });
    g.box(0.12, 0.1, 0.1, { c: IRON, p: [0.4, 0, 1.38] });
  },

  /** a distaff with weather wound round it */
  spindle(g) {
    haft(g, -0.9, 1.9, 0.034, 0x8a7a9a, 0x3a3450);
    wrap(g, 0.04, -0.2, 0.25, 4, BONE);
    for (const z of [0.72, 1.56]) {
      g.cyl(0.25, 0.25, 0.06, { cap: 1, c: BRASS, c2: BRONZE, p: [0, 0, z], r: FWD }, 8);
      each(3, (a) => g.oct(0.04, { c: 0xffe14a, glow: 1.6, p: [S(a) * 0.25, K(a) * 0.25, z] }));
    }
    for (const [z, r] of [
      [0.88, 0.17],
      [1.14, 0.23],
      [1.4, 0.17],
    ]) {
      g.cyl(r, r, 0.22, { c: 0xffe97a, c2: 0x8a6ad0, glow: 0.8, p: [0, 0, z], r: [H + 0.1, 0, 0] }, 7);
    }
    g.cone(0.09, 0.4, { c: 0xfff6c0, glow: 1.8, p: [0, 0, 2.02], r: FWD }, 4);
    g.tube(
      [
        [0.2, 0, 1.3],
        [0.42, 0.05, 1.05],
        [0.3, -0.1, 0.7],
        [0.46, -0.2, 0.45],
      ],
      0.018,
      { c: 0xffe14a, glow: 1.6 },
      6,
    );
  },

  /** what held a ferry that is no longer there */
  anchor(g) {
    haft(g, -0.35, 1.5, 0.06, 0x7a8494, 0x3a4152);
    wrap(g, 0.066, -0.1, 0.3, 3, 0x9a8a6a);
    g.tor(0.13, 0.035, { c: IRON, p: [0, 0, -0.46], r: FWD }, 7);
    g.box(0.74, 0.09, 0.1, { c: WOOD, c2: WOOD2, p: [0, 0, 0.42] });
    g.tube(
      [
        [-0.62, 0, 0.98],
        [-0.42, 0, 1.4],
        [0, 0, 1.58],
        [0.42, 0, 1.4],
        [0.62, 0, 0.98],
      ],
      0.085,
      { c: 0x7a8494, c2: 0x3a4152 },
      8,
    );
    for (const s of [-1, 1]) {
      plate(
        g,
        [
          [s * 0.62, 0.72],
          [s * 0.86, 1.1],
          [s * 0.46, 1.16],
        ],
        0.07,
        { c: 0xa8b4c4, c2: IRON },
      );
      g.sph(0.06, { c: BONE, p: [s * 0.3, 0.06, 1.48] }); // barnacles
    }
    g.sph(0.07, { c: 0x5fd0ff, glow: 1.7, p: [0, 0, 1.6] });
    g.tube(
      [
        [0, 0, -0.55],
        [0.12, -0.25, -0.6],
        [0.05, -0.55, -0.45],
        [0.18, -0.75, -0.55],
      ],
      0.03,
      { c: 0x4a5162 },
      6,
    );
  },

  /** the crescent the frost mows with */
  scythe(g) {
    haft(g, -0.95, 1.5, 0.04, 0x8a93b0, 0x39405c);
    wrap(g, 0.045, -0.15, 0.3, 4, 0xdfe6f6);
    g.box(0.05, 0.05, 0.24, { c: 0x39405c, p: [-0.12, 0, 0.55] });
    band(g, 0.075, 1.42, 0.16, 0xdfe6f6, 6);
    plate(
      g,
      [
        [0.12, 1.62],
        [-0.3, 1.66],
        [-0.8, 1.42],
        [-1.12, 0.98],
        [-1.24, 0.52],
        [-0.96, 0.92],
        [-0.62, 1.2],
        [-0.22, 1.34],
        [0.12, 1.34],
      ],
      0.05,
      { c: 0xf0fbff, c2: 0x7ab8e8, glow: 0.35 },
    );
    for (const [x, z, l] of [
      [0.12, 1.7, 0.34],
      [-0.28, 1.74, 0.28],
      [-0.7, 1.58, 0.22],
    ]) {
      g.cone(0.05, l, { c: ICE, glow: 0.9, p: [x, 0, z + l * 0.3], r: [H, x * -0.7, 0] });
    }
    g.oct(0.09, { c: ICE, glow: 1.6, p: [0, 0.07, 1.42] });
  },

  /** a signal gun, sawn short; it still has its wheel lock and a skull for a sight */
  mortar(g) {
    g.box(0.14, 0.2, 0.62, { c: WOOD, c2: WOOD2, p: [0, -0.05, -0.12], r: [-0.16, 0, 0] });
    g.cyl(0.2, 0.17, 0.75, { c: IRON, c2: DARK, p: [0, 0.04, 0.5], r: FWD }, 8);
    g.cyl(0.31, 0.2, 0.34, { c: BRASS, c2: BRONZE, p: [0, 0.04, 1], r: FWD }, 8);
    g.tor(0.3, 0.045, { c: GOLD, p: [0, 0.04, 1.17] }, 9);
    g.cyl(0.24, 0.24, 0.02, { cap: 1, c: 0xff7a2a, glow: 1.5, p: [0, 0.04, 1.14], r: FWD }, 8);
    for (const z of [0.2, 0.55, 0.84]) band(g, 0.215, z, 0.07, BRASS, 8);
    g.tor(0.14, 0.03, { c: BRASS, p: [-0.22, 0.02, 0.05], r: [0, H, 0] }, 7);
    each(4, (a) => g.box(0.03, 0.26, 0.03, { c: BRONZE, p: [-0.22, 0.02, 0.05], r: [a, 0, 0] }));
    g.sph(0.08, { c: BONE, p: [0, 0.3, 0.8], s: [0.9, 1, 1.1] });
    g.tube(
      [
        [0, 0.12, -0.35],
        [0.1, 0.3, -0.45],
        [0.02, 0.42, -0.4],
      ],
      0.02,
      { c: BONE },
      4,
    );
    g.oct(0.05, { c: 0xffb040, glow: 2.2, p: [0.02, 0.45, -0.4], s: [1, TAU / 4, 1] });
  },

  /** the wheel a saint was to be broken on. It broke first, and has burned ever since */
  wheel(g) {
    haft(g, -0.8, 1.1, 0.048);
    wrap(g, 0.054, -0.25, 0.25, 4, LEATHER);
    for (const s of [-1, 1]) g.box(0.04, 0.05, 0.62, { c: IRON, c2: DARK, p: [s * 0.1, 0, 1.22], r: [0, s * 0.1, 0] });
    g.tor(0.5, 0.055, { c: WOOD, c2: WOOD2, p: [0, 0, 1.5], r: FWD }, 12);
    g.tor(0.565, 0.022, { c: IRON, p: [0, 0, 1.5], r: FWD }, 12);
    g.cyl(0.12, 0.12, 0.22, { c: BRASS, c2: BRONZE, p: [0, 0, 1.5] }, 7);
    g.sph(0.08, { c: 0xff8a2a, glow: 2.2, p: [0, 0.13, 1.5] });
    each(8, (a, i) => {
      const [x, z] = [S(a), K(a)];
      if (i % 2 === 0) g.box(0.05, 0.05, 0.42, { c: WOOD, c2: WOOD2, p: [x * 0.3, 0, 1.5 + z * 0.3], r: [0, a, 0] });
      g.cone(0.05, 0.26, { c: 0xc8d2e4, c2: IRON, p: [x * 0.69, 0, 1.5 + z * 0.69], r: [H, a, 0] });
    });
    for (const a of [0.7, 2.9, 4.6])
      g.oct(0.085, { c: 0xff7a22, glow: 2, p: [S(a) * 0.52, 0.09, 1.5 + K(a) * 0.52], s: [1, 1.7, 1] });
  },

  /** seven pipes out of a chapel, a stock, and a crank */
  organ(g) {
    g.box(0.13, 0.18, 0.6, { c: WOOD, c2: WOOD2, p: [0, -0.06, -0.2], r: [-0.16, 0, 0] });
    g.box(0.8, 0.2, 0.3, { c: WOOD, c2: WOOD2, p: [0, 0, 0.2] });
    g.box(0.86, 0.05, 0.34, { c: BRASS, c2: BRONZE, p: [0, 0.11, 0.2] });
    for (let i = -3; i <= 3; i++) {
      const l = 1.15 - Math.abs(i) * 0.17;
      g.cyl(0.052, 0.052, l, { c: 0xe6e2f4, c2: 0x8078a8, p: [i * 0.112, 0.03, 0.34 + l / 2], r: FWD }, 6);
      g.cyl(0.04, 0.04, 0.02, { c: 0xc89aff, glow: 1.9, p: [i * 0.112, 0.03, 0.35 + l], r: FWD }, 6);
    }
    for (const [z, w] of [
      [0.52, 0.84],
      [0.84, 0.66],
    ])
      g.box(w, 0.17, 0.06, { c: BRASS, c2: BRONZE, p: [0, 0.03, z] });
    g.tor(0.12, 0.028, { c: BRASS, p: [-0.46, 0, 0.18], r: [0, H, 0] }, 8);
    g.sph(0.05, { c: BONE, p: [-0.5, 0.13, 0.18] });
    g.oct(0.07, { c: 0xc89aff, glow: 1.6, p: [0, 0.18, 0.2] });
  },

  /** a crook, and a censer that was never put out */
  censer(g) {
    haft(g, -0.95, 1.25, 0.04, 0x6a7a5a, 0x2c3a2c);
    wrap(g, 0.046, -0.2, 0.25, 4, BONE);
    g.tube(
      [
        [0, 0, 1.2],
        [0.02, 0, 1.6],
        [0.24, 0, 1.86],
        [0.5, 0, 1.72],
        [0.46, 0, 1.46],
      ],
      0.045,
      { c: BRASS, c2: BRONZE },
      9,
      0.03,
    );
    band(g, 0.07, 1.2, 0.1, BRASS, 6);
    // hung from the crook, a little towards the camera so that it is not lost behind the staff
    for (const [x, y] of [
      [0.4, 0],
      [0.52, 0],
      [0.46, 0.06],
    ])
      g.cyl(0.012, 0.012, 0.36, { c: BRASS, p: [x, y, 1.28], r: FWD }, 3);
    g.cone(0.19, 0.2, { c: BRASS, c2: BRONZE, p: [0.46, 0, 1.06], r: FWD }, 7);
    g.sph(0.22, { c: 0xa8f060, c2: 0x3a8a3a, glow: 1.5, p: [0.46, 0, 0.84] }, 8);
    each(5, (a) => g.box(0.03, 0.03, 0.4, { c: BRONZE, p: [0.46 + S(a) * 0.2, K(a) * 0.2, 0.84], r: [0, 0, -a] }));
    g.tor(0.23, 0.03, { c: BRASS, p: [0.46, 0, 0.84] }, 9);
    g.cone(0.1, 0.18, { c: BRONZE, p: [0.46, 0, 0.6], r: [-H, 0, 0] }, 6);
  },

  /** a book nobody closed in time. Its reading stand has become its handle */
  gospel(g) {
    haft(g, -0.75, 0.72, 0.042);
    wrap(g, 0.048, -0.25, 0.2, 4, 0x4a2a3a);
    band(g, 0.075, 0.7, 0.12, BRASS, 6);
    for (const s of [-1, 1]) {
      const tilt = { r: [0, 0, s * 0.3] };
      g.box(0.62, 0.06, 0.92, { c: 0x3a1a2c, c2: 0x180a16, p: [s * 0.3, 0.06, 1.2], ...tilt });
      g.box(0.54, 0.09, 0.82, { c: 0xd6c294, c2: 0x8a7448, p: [s * 0.29, 0.12, 1.2], ...tilt });
      for (const z of [0.78, 1.62]) g.box(0.14, 0.09, 0.14, { c: BRASS, c2: BRONZE, p: [s * 0.57, 0.14, z], ...tilt });
      // what is written there can be read in the dark
      for (let i = 0; i < 4; i++)
        g.box(0.36 - (i % 2) * 0.1, 0.02, 0.05, {
          c: 0xffb050,
          glow: 1.5,
          p: [s * 0.3, 0.18, 0.94 + i * 0.17],
          ...tilt,
        });
    }
    g.cyl(0.05, 0.05, 0.94, { c: 0x3a1a2c, p: [0, 0.02, 1.2], r: FWD }, 6);
    g.box(0.07, 0.02, 0.5, { c: 0xc02a3a, p: [0.05, 0.13, 1.78] });
    // pages that will not stay in it
    for (const [x, y, z, a] of [
      [0.2, 0.42, 1.35, 0.6],
      [-0.24, 0.5, 1.0, -0.8],
    ])
      g.box(0.26, 0.015, 0.34, { c: 0xfff4d8, c2: 0xd8c090, p: [x, y, z], r: [0.3, a, a] });
  },
};

export const VOTIVE_FORMS = Object.keys(FORMS);

/** those that are held like a staff. The others are guns, and are carried at the hip */
export const LONG = new Set(VOTIVE_FORMS.filter((id) => id !== 'mortar' && id !== 'organ'));

/** adds one of them to a geometry, on the bone of the right wrist */
export function votive(geo, wrist, id) {
  const g = lite(geo);
  g.b(wrist);
  FORMS[id](g);
}
