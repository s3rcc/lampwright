// The bosses of the Brass Necropolis as they get up again: Halvard.
import { model } from '../../render/sculpt.js';
import { FOES } from '../foes.js';
import { TAU } from '../../core/utils.js';

const sin = Math.sin;
const cos = Math.cos;

const ringN = (n, f) => {
  for (let i = 0; i < n; i++) f((i / n) * TAU, i);
};

const leg = (a, b, end, home, pole, grp, o = {}) => ({ a, b, end, home, pole, grp, y: 0.1, ...o });

/** letters as a mason cuts them, one unit high */
const LETTER = {
  H: [-0.3, 0.5, -0.12, 0.5, -0.12, 0.1, 0.12, 0.1, 0.12, 0.5, 0.3, 0.5, 0.3, -0.5, 0.12, -0.5, 0.12, -0.1],
  A: [-0.1, 0.5, 0.1, 0.5, 0.34, -0.5, 0.15, -0.5, 0.09, -0.2, -0.09, -0.2, -0.15, -0.5, -0.34, -0.5],
  L: [-0.25, 0.5, -0.05, 0.5, -0.05, -0.32, 0.27, -0.32, 0.27, -0.5, -0.25, -0.5],
  V: [-0.34, 0.5, -0.15, 0.5, 0, -0.18, 0.15, 0.5, 0.34, 0.5, 0.1, -0.5, -0.1, -0.5],
  R: [-0.27, 0.5, 0.1, 0.5, 0.28, 0.34, 0.28, 0.12, 0.1, -0.03, 0.32, -0.5, 0.1, -0.5, -0.07, -0.08, -0.08, -0.5],
  D: [-0.27, 0.5, 0.05, 0.5, 0.3, 0.22, 0.3, -0.22, 0.05, -0.5, -0.27, -0.5],
};
LETTER.H.push(-0.12, -0.1, -0.12, -0.5, -0.3, -0.5);
LETTER.R.push(-0.27, -0.5);
const NAME = [...'HALVARD'];

const cut = Object.fromEntries(
  Object.entries(LETTER).map(([k, l]) => [k, Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2], l[i * 2 + 1]])]),
);

// ================================================================ HALVARD: no armour, no stone; only what was cut in it
FOES.halvardRelit = model(
  {
    hips: [null, 0, 1.82, 0],
    torso: ['hips', 0, 0.22, 0],
    chest: ['torso', 0, 0.48, 0.02],
    head: ['chest', 0, 0.62, 0.05],
    halo: ['head', 0, 0.36, -0.3],
    armL: ['chest', 0.42, 0.34, 0],
    foreL: ['armL', 0.03, -0.58, 0],
    armR: ['chest', -0.42, 0.34, 0],
    foreR: ['armR', -0.03, -0.58, 0],
    wpn: ['foreR', 0, -0.58, 0.03],
    legL: ['hips', 0.2, -0.06, 0],
    shL: ['legL', 0.03, -0.86, 0.06],
    legR: ['hips', -0.2, -0.06, 0],
    shR: ['legR', -0.03, -0.86, 0.06],
    t1: ['hips', 0, -0.02, 0.2],
    t2: ['t1', 0, -0.6, 0.02],
    c1: ['chest', 0, 0.36, -0.26],
    c2: ['c1', 0, -0.8, -0.3],
    c3: ['c2', 0, -0.8, -0.35],
    f0: ['chest', 0.95, 0.75, -0.35],
    f1: ['chest', -0.95, 0.85, -0.4],
    f2: ['chest', 1.1, -0.1, -0.5],
    f3: ['chest', -1.1, -0.05, -0.5],
  },
  (S) => {
    const P = 0xe4ecf8;
    const P2 = 0x55688c;
    const D = 0x3a4668;
    const D2 = 0x0c1020;
    const W = 0xbfe8ff;
    const G = 0xb4ae9c;
    const G2 = 0x4a4640;
    let n = 0;
    /** the next letter of his name. glow: written, not cut */
    const write = (bone, p, r, size, glow = 0) =>
      S.b(bone).ext(cut[NAME[n++ % 7]], 0.1, { c: glow ? W : P, c2: glow ? W : P2, glow, p, r, s: [size, size, 0.5] });
    /** letters all round a limb, on a slant */
    const wrap = (bone, y, rx, rz, count, size, slant = 0.2, glow = 0) =>
      ringN(count, (a) => write(bone, [sin(a) * rx, y + sin(a) * slant * rx, cos(a) * rz], [0, a, -slant], size, glow));

    // what holds the letters: hardly more than a shadow with shoulders
    S.paint(D, D2)
      .b('hips')
      .ball([0, 0.03, 0], 0.24, { s: [1.05, 0.9, 0.85] })
      .b('torso')
      .cap3([0, -0.05, 0], [0, 0.4, 0], 0.19, 0.22, { s: [1.05, 1, 0.8] })
      .b('chest')
      .ball([0, 0.14, 0.02], 0.34, { s: [1.15, 1, 0.76], k: 0.2 })
      .cap3([-0.42, 0.34, 0], [0.42, 0.34, 0], 0.14, 0.14)
      .cap3([0, 0.35, 0.02], [0, 0.58, 0.04], 0.1, 0.09)
      .skin({ cell: 0.06, rough: 0.02, freq: 8 });
    wrap('hips', 0.06, 0.31, 0.27, 7, 0.24);
    wrap('torso', 0.14, 0.27, 0.23, 6, 0.24, -0.2);
    wrap('torso', 0.42, 0.33, 0.27, 7, 0.25, 0.15);
    wrap('chest', 0.14, 0.44, 0.33, 9, 0.29, -0.15);
    write('chest', [0, 0.3, 0.33], [-0.2, 0, 0], 0.46, 0.7);

    // the helm has split, and there is a light where the face was
    S.paint(P, P2)
      .b('head')
      .ball([0, 0.17, -0.03], 0.235, { s: [0.9, 1.2, 1] })
      .cut([0, 0.14, 0.36], [0, 0.12, 0.1], 0.17, 0.13, { k: 0.03, s: [0.8, 1.3, 1] })
      .skin({ cell: 0.042 });
    S.b('head').sph(0.12, { c: W, glow: 2.6, p: [0, 0.14, 0.07], s: [0.8, 1.25, 0.7] }, 9);
    for (const s of [-1, 1]) {
      S.sph(0.035, { c: 0xffffff, glow: 4, p: [s * 0.06, 0.18, 0.17], s: [1.5, 0.7, 0.6] }, 5).ext(
        [
          [-0.05, -0.32],
          [0.08, -0.2],
          [0.1, 0.16],
          [0.02, 0.34],
          [-0.05, 0.1],
        ],
        0.05,
        { c: P, c2: P2, p: [s * 0.19, 0.1, 0.14], r: [0, s * 0.9, 0], s: [s, 1, 1] },
      );
    }
    // the crack runs over the top, and the crest has only half stayed
    S.tube(
      [
        [0.02, 0.3, 0.2],
        [-0.03, 0.44, 0.1],
        [0.04, 0.47, -0.04],
        [-0.02, 0.4, -0.2],
      ],
      0.03,
      { c: W, glow: 1.6 },
      8,
      0.012,
    ).ext(
      [
        [-0.3, 0.1],
        [-0.26, 0.42],
        [-0.12, 0.62],
        [-0.04, 0.5],
        [0.02, 0.56],
        [0.06, 0.4],
        [0.2, 0.3],
        [0.1, 0.26],
      ],
      0.06,
      { c: 0xc89a4c, c2: 0x4a2c14, p: [0.09, 0.06, -0.06], r: [0, 1.57, 0] },
      0.01,
    );
    // his name, where a crown would be
    NAME.forEach((k, i) => {
      const a = (i - 3) * 0.46;
      S.b('halo').ext(cut[k], 0.12, {
        c: W,
        c2: W,
        glow: 0.35,
        p: [sin(a) * 0.86, cos(a) * 0.86 - 0.1, 0],
        r: [0, 0, -a],
        s: [0.44, 0.44, 0.7],
      });
    });
    S.tor(0.6, 0.03, { c: P, c2: P2, p: [0, -0.1, -0.02], r: [0, 0, -0.18] }, 3.5, 18);

    S.mir((q, s) => {
      S.paint(D, D2)
        .b('arm' + q)
        .ball([0, 0, 0], 0.13)
        .cap3([0, 0, 0], [s * 0.03, -0.56, 0], 0.105, 0.08)
        .b('fore' + q)
        .cap3([0, 0, 0], [0, -0.5, 0.02], 0.09, 0.065)
        .ball([0, -0.57, 0.03], 0.09, { s: [1, 1.1, 0.9], c: P, c2: P2 })
        .b('leg' + q)
        .cap3([0, 0, 0], [s * 0.03, -0.84, 0.05], 0.145, 0.095)
        .b('sh' + q)
        .cap3([0, 0, 0], [0, -0.72, -0.03], 0.095, 0.065)
        .cap3([0, -0.77, -0.02], [0, -0.79, 0.24], 0.07, 0.045, { c: P, c2: P2 })
        .skin({ cell: 0.05, rough: 0.015 });
      wrap('arm' + q, -0.05, 0.18, 0.17, 5, 0.23, s * 0.3);
      wrap('arm' + q, -0.32, 0.15, 0.15, 4, 0.2, -s * 0.2);
      wrap('fore' + q, -0.14, 0.13, 0.13, 4, 0.19, s * 0.2);
      wrap('fore' + q, -0.36, 0.12, 0.12, 4, 0.18, -s * 0.2, 0.6);
      wrap('leg' + q, -0.2, 0.2, 0.19, 5, 0.23, s * 0.2);
      wrap('leg' + q, -0.52, 0.17, 0.16, 5, 0.21, -s * 0.2);
      wrap('sh' + q, -0.2, 0.14, 0.14, 4, 0.19, s * 0.2);
      wrap('sh' + q, -0.46, 0.12, 0.12, 4, 0.18, -s * 0.2);
    });

    // strips of rubbing paper, written over and over
    const strip = (bone, x, w, H, last, r, z = 0) =>
      S.b(bone).ext(
        last
          ? [
              [-w, 0.03],
              [w, 0.03],
              [w * 0.9, -H * 0.8],
              [w * 0.2, -H * 0.95],
              [-w * 0.3, -H * 0.7],
              [-w * 0.8, -H * 1.1],
            ]
          : [
              [-w, 0.03],
              [w, 0.03],
              [w, -H],
              [-w, -H],
            ],
        0.03,
        { c: P, c2: P2, p: [x, 0, z], r: [r, 0, x * 0.2] },
      );
    strip('t1', 0, 0.15, 0.62, false, -0.04);
    strip('t2', 0, 0.15, 0.6, true, -0.04);
    for (const x of [-0.3, 0, 0.3]) {
      strip('c1', x, 0.12, 0.85, false, 0.34, x ? 0 : -0.05);
      strip('c2', x * 1.25, 0.12, 0.88, false, 0.4, x ? 0 : -0.05);
      strip('c3', x * 1.5, 0.12, 0.9, true, 0.42, x ? 0 : -0.05);
      write('c1', [x, -0.42, -0.21], [-0.34, 3.14, 0], 0.2);
      write('c2', [x * 1.25, -0.42, -0.24], [-0.4, 3.14, 0], 0.2);
      write('c3', [x * 1.5, -0.35, -0.22], [-0.42, 3.14, 0], 0.2);
    }

    // four pieces of the stone. They have carried the name so long that they go on doing it
    const piece = [
      [
        [-0.3, -0.42],
        [0.2, -0.5],
        [0.34, 0.1],
        [0.12, 0.46],
        [-0.28, 0.34],
      ],
      [
        [-0.34, -0.3],
        [0.3, -0.42],
        [0.26, 0.28],
        [0, 0.52],
        [-0.22, 0.2],
      ],
      [
        [-0.2, -0.5],
        [0.24, -0.3],
        [0.3, 0.25],
        [-0.1, 0.4],
        [-0.32, 0.05],
      ],
      [
        [-0.28, -0.35],
        [0.12, -0.48],
        [0.32, -0.05],
        [0.18, 0.38],
        [-0.24, 0.42],
      ],
    ];
    piece.forEach((p, i) => {
      S.b('f' + i).ext(p, 0.15, { c: G, c2: G2, r: [0, 0, i * 0.4] }, 0.025);
      write('f' + i, [0, 0, 0.1], [0, 0, i % 2 ? 0.2 : -0.2], 0.5, 0.6);
    });

    // the greatsword as it was before it was ever notched, held in both hands
    S.b('wpn')
      .cyl(0.035, 0.035, 0.95, { c: D, c2: D2, p: [0, 0, -0.2], r: [1.57, 0, 0] }, 6)
      .sph(0.08, { c: P, c2: P2, p: [0, 0, -0.7] }, 7)
      .ext(
        [
          [-0.62, 0.16],
          [-0.52, -0.04],
          [0, 0.02],
          [0.52, -0.04],
          [0.62, 0.16],
          [0, 0.13],
        ],
        0.08,
        { c: P, c2: P2, p: [0, 0, 0.3], r: [1.57, 0, 0] },
        0.012,
      )
      .ext(
        [
          [-0.17, 0],
          [0.17, 0],
          [0.2, 0.5],
          [0.15, 0.7],
          [0.17, 3.4],
          [0, 4.15],
          [-0.17, 3.4],
          [-0.15, 0.7],
          [-0.2, 0.5],
        ],
        0.045,
        { c: 0x8fa2c6, c2: 0x2c3858, p: [0, 0, 0.4], r: [1.57, 0, 0] },
        0.015,
      );
    for (const side of [1, -1]) {
      for (let i = 0; i < 10; i++) {
        write('wpn', [0, side * 0.05, 1.2 + i * 0.3], [side * -1.57, 0, side > 0 ? 1.57 : -1.57], 0.26, 0.55);
      }
    }
  },
  {
    outline: 0.04,
    legs: [
      leg('legL', 'shL', [0, -0.82, -0.04], [0.28, 0.24], [0.1, 0, 1], 0),
      leg('legR', 'shR', [0, -0.82, -0.04], [-0.28, -0.2], [-0.1, 0, 1], 1),
    ],
    springs: [
      { n: ['c1', 'c2', 'c3'], tip: [0, -0.7, -0.4], k: 34, d: 4.5, g: 3 },
      { n: ['t1', 't2'], tip: [0, -0.6, 0.05], k: 40, d: 5, g: 4 },
    ],
  },
);
