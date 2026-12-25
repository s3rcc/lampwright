// The bosses of the Brass Necropolis as they get up again: Halvard, Vharok, Quillon, Brannock, Ossuar, Noon.
import { Euler, Matrix4, Vector3 } from 'three';
import { model } from '../../render/sculpt.js';
import { FOES } from '../foes.js';
import { TAU } from '../../core/utils.js';

const S2 = [-1, 1];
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

// ================================================================ VHAROK: the scales have run off him. This is what they hung on
const DOOR = [0.52, -0.12, 1.02]; // hinge of the left furnace door on the chest, right one mirrored

FOES.vharokRelit = model(
  {
    body: [null, 0, 2.35, 0],
    chest: ['body', 0, 0.15, 1.35],
    rear: ['body', 0, -0.05, -1.3],
    core: ['chest', 0, -0.12, 0.35],
    doorL: ['chest', ...DOOR],
    doorR: ['chest', -DOOR[0], DOOR[1], DOOR[2]],
    n1: ['chest', 0, 0.45, 0.75],
    n2: ['n1', 0, 0.65, 0.75],
    n3: ['n2', 0, 0.55, 0.8],
    head: ['n3', 0, 0.2, 0.8],
    jaw: ['head', 0, -0.18, 0.15],
    t1: ['rear', 0, 0.1, -0.9],
    t2: ['t1', 0, -0.1, -1.1],
    t3: ['t2', 0, -0.15, -1.1],
    t4: ['t3', 0, -0.15, -1.1],
    t5: ['t4', 0, -0.05, -1.1],
    waL: ['chest', 0.62, 0.75, -0.15],
    waR: ['chest', -0.62, 0.75, -0.15],
    flL: ['chest', 0.85, -0.15, 0.15],
    fsL: ['flL', 0.15, -1.1, -0.35],
    flR: ['chest', -0.85, -0.15, 0.15],
    fsR: ['flR', -0.15, -1.1, -0.35],
    rlL: ['rear', 0.7, 0, -0.1],
    rsL: ['rlL', 0.12, -1.05, 0.45],
    rlR: ['rear', -0.7, 0, -0.1],
    rsR: ['rlR', -0.12, -1.05, 0.45],
  },
  (S) => {
    const I = 0x6e5a58; // iron, and iron in its own shadow
    const I2 = 0x140c0e;
    const D = 0x40343a;
    const H = 0xff6a1a; // iron on its way to being water
    const W = 0xa8361a;
    const W2 = 0x2c0c0a;
    const B = 0xb08a5a;
    const B2 = 0x3a2016;
    const iron = (o = {}) => ({ c: I, c2: I2, ...o });
    const hot = (glow = 1.6, o = {}) => ({ c: H, c2: 0xc83208, glow, ...o });

    // one bone of the spine: a block, two wings, a thorn, and what is molten running through all of them
    const vert = (bone, z, y, k, thorn) => {
      S.b(bone)
        .box(0.42 * k, 0.36 * k, 0.26 * k, iron({ p: [0, y, z] }))
        .box(0.95 * k, 0.12 * k, 0.17 * k, { c: D, c2: I2, p: [0, y + 0.06 * k, z] })
        .ext(
          [
            [-0.16 * k, 0],
            [0.16 * k, 0],
            [-0.06 * k, thorn * 0.7],
            [-0.24 * k, thorn],
          ],
          0.1 * k,
          iron({ p: [0, y + 0.14 * k, z], r: [0, -1.57, 0] }),
          0.012,
        );
    };
    const vein = (bone, a, b, r) => S.b(bone).tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.05, (a[2] + b[2]) / 2], b], r, hot(1.5), 5, r * 0.9); // prettier-ignore

    for (let i = 0; i < 4; i++) vert('chest', 0.55 - i * 0.42, 0.78 - i * 0.02, 1.15, 0.85);
    for (let i = 0; i < 4; i++) vert('body', 0.6 - i * 0.42, 0.82 - i * 0.05, 1.05, 0.75 - i * 0.05);
    for (let i = 0; i < 4; i++) vert('rear', 0.42 - i * 0.4, 0.6 - i * 0.1, 0.95, 0.6 - i * 0.05);
    vein('chest', [0, 0.72, 0.9], [0, 0.7, -0.75], 0.16);
    vein('body', [0, 0.74, 0.85], [0, 0.62, -0.95], 0.15);
    vein('rear', [0, 0.58, 0.6], [0, 0.2, -0.95], 0.13);

    // ribs like the bars of a grate, and the fire behind them
    for (const [bone, n, z0, y0, w, deep] of [
      ['chest', 4, 0.62, 0.8, 1.02, 1.02],
      ['body', 4, 0.62, 0.8, 0.88, 0.8],
    ]) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < n; i++) {
          const z = z0 - i * 0.42;
          const k = 1 - (bone === 'body' ? i * 0.09 : 0);
          S.b(bone).tube(
            [
              [s * 0.18, y0, z],
              [s * w * 0.82 * k, y0 - 0.12, z - 0.05],
              [s * w * k, y0 - 0.75, z - 0.02],
              [s * w * 0.62 * k, y0 - 0.85 - deep * 0.55, z + 0.1],
              [s * 0.14, y0 - 0.95 - deep * 0.68, z + 0.18],
            ],
            0.115,
            { c: i % 2 ? I : D, c2: W },
            10,
            0.06,
          );
        }
      }
    }
    S.b('core')
      .ico(0.62, hot(1.9, { p: [0, 0, -0.1], s: [1, 1.05, 1.15] }), 2)
      .ico(0.34, { c: 0xffc070, glow: 2.6, p: [0, 0.05, 0.3] }, 1);
    S.b('body').ico(0.5, hot(1.3, { p: [0, 0, 0.35], s: [0.95, 0.85, 1.5] }), 2);
    S.b('body').tube(
      [
        [0, -0.05, -0.2],
        [0.12, -0.1, -0.7],
        [0, 0.02, -1.2],
      ],
      0.26,
      hot(1.2),
      6,
      0.12,
    );

    // the door of the furnace. It was always there, under the scales
    S.b('chest')
      .tor(0.68, 0.13, { c: B, c2: B2, p: [0, -0.12, 0.96], r: [-0.08, 0, 0] }, TAU, 18)
      .cyl(0.6, 0.6, 0.06, hot(1.7, { p: [0, -0.12, 0.88], r: [1.5, 0, 0] }), 16);
    ringN(10, (a) => S.b('chest').sph(0.06, { c: B, c2: B2, p: [sin(a) * 0.68, -0.12 + cos(a) * 0.68, 1.09] }, 5));
    for (const s of [-1, 1]) {
      const half = [];
      for (let i = 0; i <= 8; i++) {
        const a = -Math.PI / 2 + (i / 8) * Math.PI;
        half.push([-s * DOOR[0] + s * cos(a) * 0.62, sin(a) * 0.62]);
      }
      S.b(s > 0 ? 'doorL' : 'doorR')
        .ext(s > 0 ? half : half.reverse(), 0.12, { c: D, c2: I2, p: [0, 0, 0.06] }, 0.02)
        .box(0.1, 0.95, 0.07, { c: B, c2: B2, p: [-s * 0.1, 0, 0.15] })
        .box(0.4, 0.09, 0.07, { c: B, c2: B2, p: [-s * 0.27, 0.3, 0.15] })
        .box(0.4, 0.09, 0.07, { c: B, c2: B2, p: [-s * 0.27, -0.3, 0.15] })
        .tor(0.1, 0.035, { c: B, c2: B2, p: [-s * 0.4, 0, 0.18] }, TAU, 10)
        .box(0.03, 0.9, 0.05, hot(1.5, { p: [-s * 0.51, 0, 0.08] }));
    }

    // neck and skull
    for (const [bone, n, k] of [
      ['n1', 3, 0.95],
      ['n2', 3, 0.82],
      ['n3', 3, 0.72],
    ]) {
      const [dy, dz] = bone === 'n1' ? [0.6, 0.72] : bone === 'n2' ? [0.52, 0.76] : [0.2, 0.75];
      for (let i = 0; i < n; i++) {
        const f = (i + 0.3) / n;
        S.b(bone)
          .box(0.4 * k, 0.34 * k, 0.24 * k, iron({ p: [0, dy * f, dz * f], r: [-0.65, 0, 0] }))
          .box(0.8 * k, 0.1, 0.16, { c: D, c2: I2, p: [0, dy * f + 0.05, dz * f], r: [-0.65, 0, 0] })
          .cone(0.11 * k, 0.5 * k, iron({ p: [0, dy * f + 0.36 * k, dz * f - 0.12], r: [-0.5, 0, 0] }), 4);
      }
      vein(bone, [0, 0, 0], [0, dy, dz], 0.13 * k);
    }
    S.paint(I, I2)
      .b('head')
      .ball([0, 0.14, 0.02], 0.4, { s: [1, 0.86, 1.05] })
      .cap3([0, 0.06, 0.3], [0, -0.03, 1.28], 0.29, 0.17, { s: [1, 0.7, 1], k: 0.14 })
      .cap3([0.3, 0.3, 0.05], [0.22, 0.2, 0.66], 0.1, 0.06)
      .cap3([-0.3, 0.3, 0.05], [-0.22, 0.2, 0.66], 0.1, 0.06)
      .cut([0.34, 0.12, 0.36], [0.2, 0.1, 0.4], 0.17, 0.12, { k: 0.05 })
      .cut([-0.34, 0.12, 0.36], [-0.2, 0.1, 0.4], 0.17, 0.12, { k: 0.05 })
      .cut([0.13, 0.1, 1.42], [0.09, 0.06, 1.2], 0.09, 0.06, { k: 0.03 })
      .cut([-0.13, 0.1, 1.42], [-0.09, 0.06, 1.2], 0.09, 0.06, { k: 0.03 })
      .skin({ cell: 0.07, rough: 0.05, freq: 6 });
    S.paint(I, I2)
      .b('jaw')
      .cap3([0.2, -0.04, 0], [0.07, -0.08, 1.05], 0.1, 0.08)
      .cap3([-0.2, -0.04, 0], [-0.07, -0.08, 1.05], 0.1, 0.08)
      .skin({ cell: 0.07, rough: 0.04 });
    S.b('jaw').box(0.22, 0.05, 0.8, hot(1.5, { p: [0, -0.06, 0.45] }));
    S.b('head').sph(0.22, hot(1.7, { p: [0, -0.1, 0.25], s: [1, 0.7, 1.7] }), 8);
    for (const s of [-1, 1]) {
      S.b('head').sph(0.1, { c: 0xffd040, glow: 3.4, p: [s * 0.23, 0.12, 0.42], s: [0.7, 0.8, 1.1] }, 7);
      S.tube(
        [
          [s * 0.25, 0.32, -0.05],
          [s * 0.52, 0.62, -0.6],
          [s * 0.64, 0.7, -1.25],
          [s * 0.5, 1.1, -1.8],
        ],
        0.14,
        { c: D, c2: I2 },
        9,
        0.02,
      ).tube(
        [
          [s * 0.34, 0.05, -0.1],
          [s * 0.6, 0, -0.5],
          [s * 0.68, 0.15, -0.95],
        ],
        0.09,
        { c: D, c2: I2 },
        7,
        0.015,
      );
      for (let i = 0; i < 7; i++) {
        S.b('head').cone(
          0.05,
          0.24 + (i === 5 ? 0.16 : 0),
          { c: B, c2: B2, p: [s * (0.23 - i * 0.015), -0.17, 0.45 + i * 0.12], r: [3.14, 0, 0] },
          4,
        );
        S.b('jaw').cone(0.045, 0.2, { c: B, c2: B2, p: [s * (0.19 - i * 0.015), 0.08, 0.3 + i * 0.11] }, 4);
      }
    }

    // a tail of links, and the hammer that shut every mould in the foundry
    ['t1', 't2', 't3', 't4', 't5'].forEach((bone, k) => {
      const w = 0.9 - k * 0.13;
      for (let i = 0; i < 3; i++) vert(bone, -0.1 - i * 0.38, 0.02 - i * 0.04, w, 0.42 - k * 0.05);
      vein(bone, [0, 0, 0.15], [0, -0.12, -1.05], 0.13 * w);
    });
    S.b('t5')
      .box(0.28, 0.28, 0.7, iron({ p: [0, 0, -1.25] }))
      .box(1.5, 0.78, 0.8, { c: D, c2: I2, p: [0, 0, -1.65] })
      .box(0.16, 0.9, 0.92, { c: B, c2: B2, p: [0.42, 0, -1.65] })
      .box(0.16, 0.9, 0.92, { c: B, c2: B2, p: [-0.42, 0, -1.65] })
      .box(0.09, 0.64, 0.66, hot(1.2, { p: [0.77, 0, -1.65] }))
      .box(0.09, 0.64, 0.66, hot(1.2, { p: [-0.77, 0, -1.65] }))
      .cone(0.3, 0.6, iron({ p: [0, 0, -2.3], r: [-1.57, 0, 0] }), 5);

    // legs: two long bones each, a hot joint between them, claws
    const toes = (bone, y, z) => {
      for (let i = -1; i < 2; i++) {
        S.b(bone)
          .tube(
            [
              [i * 0.12, y + 0.05, z],
              [i * 0.27, y + 0.02, z + 0.36],
              [i * 0.33, y - 0.06, z + 0.6],
            ],
            0.1,
            iron(),
            5,
            0.06,
          )
          .cone(0.075, 0.36, { c: B, c2: B2, p: [i * 0.34, y - 0.09, z + 0.74], r: [1.8, 0, 0] }, 5);
      }
    };
    const bone = (n, a, b, r) => {
      const at = (f, o = 0) => a.map((v, i) => v + (b[i] - v) * f + (i ? 0 : o));
      S.paint(I, W2)
        .b(n)
        .cap3(at(0.05), at(0.95), r * 0.62, r * 0.55)
        .ball(at(0.04, r * 0.3), r * 0.85)
        .ball(at(0.04, -r * 0.3), r * 0.85)
        .ball(at(0.96, r * 0.25), r * 0.72)
        .ball(at(0.96, -r * 0.25), r * 0.72)
        .skin({ cell: 0.08, rough: 0.05, freq: 5 });
    };
    S.mir((q, s) => {
      S.b('chest')
        .ext(
          [
            [-0.42, 0.5],
            [0.3, 0.62],
            [0.45, 0.1],
            [0.14, -0.5],
            [-0.16, -0.42],
          ],
          0.12,
          iron({ p: [s * 0.84, 0.35, 0.1], r: [0.1, s * 1.57, 0] }),
          0.02,
        )
        .b('rear')
        .ext(
          [
            [-0.5, 0.35],
            [0.35, 0.5],
            [0.5, 0],
            [0.1, -0.4],
            [-0.4, -0.2],
          ],
          0.12,
          iron({ p: [s * 0.55, 0.15, -0.05], r: [0, s * 1.5, s * 0.2] }),
          0.02,
        );
      bone('fl' + q, [0, 0, 0], [s * 0.15, -1.1, -0.35], 0.3);
      bone('fs' + q, [0, 0, 0], [0, -1.02, 0.35], 0.24);
      bone('rl' + q, [0, 0, 0], [s * 0.12, -1.05, 0.45], 0.33);
      S.b('fs' + q).sph(0.2, hot(1.4, { p: [0, 0, 0.02] }), 7);
      S.b('rs' + q).sph(0.2, hot(1.4, { p: [0, 0, 0] }), 7);
      toes('fs' + q, -1.1, 0.38);
      S.paint(I, W2)
        .b('rs' + q)
        .cap3([0, 0, 0], [0, -0.72, -0.48], 0.15, 0.12)
        .ball([0, -0.74, -0.5], 0.17)
        .cap3([0, -0.76, -0.48], [0, -1.14, -0.1], 0.12, 0.12)
        .skin({ cell: 0.08, rough: 0.05, freq: 5 });
      toes('rs' + q, -1.18, -0.05);
      // two broken spars where a wing was
      S.b('wa' + q)
        .tube(
          [
            [0, 0, 0],
            [s * 0.75, 0.6, -0.35],
            [s * 1.35, 0.85, -0.8],
          ],
          0.19,
          { c: D, c2: I2 },
          7,
          0.1,
        )
        .tube(
          [
            [s * 1.3, 0.84, -0.78],
            [s * 1.55, 0.6, -1.4],
            [s * 1.35, 0.45, -1.95],
          ],
          0.09,
          { c: D, c2: I2 },
          7,
          0.02,
        )
        .tube(
          [
            [s * 1.3, 0.84, -0.78],
            [s * 1.95, 1.15, -0.85],
            [s * 2.25, 1.1, -1.2],
          ],
          0.09,
          { c: D, c2: I2 },
          7,
          0.02,
        )
        .sph(0.14, hot(1.2, { p: [s * 1.33, 0.84, -0.79] }), 6);
    });
  },
  {
    outline: 0.055,
    legs: [
      leg('flL', 'fsL', [0, -1.1, 0.38], [1.25, 1.75], [0.45, 0, -1], 0, { y: 0.2 }),
      leg('flR', 'fsR', [0, -1.1, 0.38], [-1.25, 1.75], [-0.45, 0, -1], 1, { y: 0.2 }),
      leg('rlL', 'rsL', [0, -1.16, -0.1], [1.2, -1.3], [0.35, 0, 1], 1, { y: 0.16 }),
      leg('rlR', 'rsR', [0, -1.16, -0.1], [-1.2, -1.3], [-0.35, 0, 1], 0, { y: 0.16 }),
    ],
  },
);

// ================================================================ QUILLON: all the ink there was, and the last page
FOES.quillonRelit = model(
  {
    hips: [null, 0, 2.4, 0],
    chest: ['hips', 0, 0.3, 0.55],
    n1: ['chest', 0, 0.4, 0.5],
    n2: ['n1', 0, 0.6, 0.3],
    n3: ['n2', 0, 0.62, 0.05],
    head: ['n3', 0, 0.5, 0.12],
    mask: ['head', 0, 0.0, 0.26],
    ...Object.fromEntries(
      [
        ['L', 1],
        ['R', -1],
      ].flatMap(([q, s]) => [
        ['wa' + q, ['chest', s * 0.42, 0.35, -0.05]],
        ['wb' + q, ['wa' + q, s * 1.15, 0.12, 0.05]],
        ['wc' + q, ['wb' + q, s * 1.3, -0.02, -0.05]],
        ['pa' + q, ['wa' + q, s * 0.55, -0.02, -0.12]],
        ['pb' + q, ['wb' + q, s * 0.6, -0.02, -0.12]],
        ['pc' + q, ['wc' + q, s * 0.3, -0.02, -0.1]],
        ['pd' + q, ['wc' + q, s * 0.95, -0.02, -0.06]],
        ['l' + q, ['hips', s * 0.34, -0.2, 0.08]],
        ['s' + q, ['l' + q, s * 0.05, -1.0, -0.3]],
        ['u' + q, ['hips', s * 0.28, 0.02, -0.75]],
      ]),
    ),
    t1: ['hips', 0, 0.05, -0.8],
    t2: ['t1', 0, -0.05, -0.95],
    d1: ['chest', 0.12, -0.5, 0.1],
    d2: ['hips', -0.1, -0.5, -0.2],
    lost: [null, 0, 0.3, 0],
  },
  (S) => {
    const I = 0x241a3c;
    const I2 = 0x06040e;
    const P = 0xcbb988;
    const P2 = 0x5a4428;
    const X = 0x0e0a18; // writing
    const G = 0xb070ff;
    const B = 0xb4aa9c;
    const B2 = 0x5a5058;
    const A = 0xd0a048;
    const A2 = 0x4a2a10;

    // ink that has decided to be a bird
    S.paint(I, I2)
      .b('hips')
      .ball([0, 0, 0], 0.52, { s: [0.95, 0.85, 1.15], k: 0.3 })
      .cap3([0, 0.02, -0.4], [0, 0.05, -1.0], 0.34, 0.14, { k: 0.3 })
      .b('chest')
      .ball([0, 0.05, 0.02], 0.56, { s: [0.95, 1, 1.05], k: 0.3 })
      .ball([0.32, 0.3, -0.05], 0.27)
      .ball([-0.32, 0.3, -0.05], 0.27)
      .cap3([0, 0.2, 0.25], [0, 0.42, 0.5], 0.32, 0.22, { k: 0.25 })
      .cap3([0, -0.25, 0.2], [0, -0.62, 0.1], 0.24, 0.05, { k: 0.25 })
      .skin({ cell: 0.1, rough: 0.09, freq: 4 });
    S.rope(['n1', 'n2', 'n3', 'head'], [0, 0.12, 0.1], [0.24, 0.19, 0.15, 0.15, 0.2], { c: I, c2: I2 }, 5, 8);
    S.paint(I, I2)
      .b('head')
      .ball([0, 0.06, 0.02], 0.25, { s: [0.9, 0.95, 1.15] })
      .cap3([0, 0.12, -0.1], [0, 0.42, -0.55], 0.15, 0.02, { k: 0.1 })
      .cap3([0.08, 0.1, -0.1], [0.2, 0.22, -0.6], 0.1, 0.02, { k: 0.1 })
      .cap3([-0.08, 0.1, -0.1], [-0.2, 0.22, -0.6], 0.1, 0.02, { k: 0.1 })
      .skin({ cell: 0.055, rough: 0.03 });
    // his ruff was a book's edge; a few leaves still stick to the neck
    ringN(9, (a, i) =>
      S.b('n1').ext(
        [
          [-0.13, 0],
          [0.13, 0],
          [0.17, 0.4],
          [0.03, 0.52],
          [-0.14, 0.42],
        ],
        0.025,
        { c: i % 2 ? P : 0xb8a472, c2: P2, p: [sin(a) * 0.2, -0.02, cos(a) * 0.2], r: [1.15, a, 0] },
      ),
    );

    // the white mask, far too small for all this. Once more, lying down: he can lose it
    const face = (bone, k, r = [0, 0, 0]) => {
      const m = new Matrix4().makeRotationFromEuler(new Euler(...r));
      const at = (x, y, z) => new Vector3(x * k, y * k, z * k).applyMatrix4(m).toArray();
      S.paint(B, B2)
        .b(bone)
        .ball(at(0, 0.06, -0.06), 0.18 * k)
        .cap3(at(0, 0.0, 0.02), at(0, -0.22, 0.6), 0.11 * k, 0.022 * k, { k: 0.1 })
        .cut(at(0.1, 0.09, 0.2), at(0.11, 0.09, 0.05), 0.06 * k, 0.055 * k, { k: 0.03 })
        .cut(at(-0.1, 0.09, 0.2), at(-0.11, 0.09, 0.05), 0.06 * k, 0.055 * k, { k: 0.03 })
        .skin({ cell: 0.045 * Math.sqrt(k), rough: 0.015 });
      S.b(bone)
        .tor(0.105 * k, 0.024 * k, { c: A, c2: A2, p: at(0.105, 0.09, 0.12), r }, TAU, 14)
        .sph(0.075 * k, { c: G, glow: 2.6, p: at(0.105, 0.09, 0.09) }, 9)
        .sph(0.045 * k, { c: G, glow: 2.8, p: at(-0.105, 0.09, 0.1) }, 6);
    };
    face('mask', 1);
    face('lost', 2.3, [-1.15, 0, 0]);

    // a page: torn at the end, written on both sides. n lines of writing, and one of them shines
    const page = (bone, s, x, l, w, turn, up, i) => {
      const o = { p: [s * x, up, 0], r: [-1.5, s * turn, 0] };
      const c = [P, 0xd8c898, 0xb8a472][i % 3];
      S.b(bone).ext(
        [
          [-w * 0.5, 0],
          [w * 0.5, 0],
          [w * 0.56, l * 0.5],
          [w * 0.52, l * 0.94],
          [w * 0.24, l * 0.88],
          [w * 0.06, l],
          [-w * 0.2, l * 0.9],
          [-w * 0.36, l * 1.02],
          [-w * 0.55, l * 0.92],
          [-w * 0.52, l * 0.4],
        ],
        0.028,
        { c, c2: P2, ...o },
      );
      const n = Math.round(l / 0.24);
      for (let j = 1; j < n; j++) {
        const y = (j / n) * l * 0.94;
        const long = w * (0.78 - Math.abs(Math.sin(j * 5.3 + i * 2)) * 0.34);
        const lit = (j + i * 3) % 9 === 4;
        const sh = -(w * 0.78 - long) / 2;
        for (const z of S2) {
          S.ext(
            [
              [sh - long / 2, y],
              [sh + long / 2, y],
              [sh + long / 2, y + 0.065],
              [sh - long / 2, y + 0.065],
            ],
            0.012,
            { c: lit ? G : X, glow: lit ? 1.2 : 0, ...o, p: [s * x, up + z * 0.024, 0] },
          );
        }
      }
    };

    S.mir((q, s) => {
      // the arm of the wing: wet, and pointed at the wrist
      S.paint(I, I2)
        .b('wa' + q)
        .cap3([0, 0, 0], [s * 1.15, 0.12, 0.05], 0.22, 0.14)
        .b('wb' + q)
        .ball([0, 0, 0], 0.17)
        .cap3([0, 0, 0], [s * 1.3, -0.02, -0.05], 0.14, 0.1)
        .b('wc' + q)
        .ball([0, 0, 0], 0.13)
        .cap3([0, 0, 0], [s * 1.5, 0, -0.35], 0.1, 0.025)
        .cap3([0, 0, 0], [s * 0.12, 0.08, 0.5], 0.09, 0.015)
        .skin({ cell: 0.07, rough: 0.04, freq: 6 });
      page('pa' + q, s, -0.3, 1.5, 0.62, 0.05, -0.05, 0);
      page('pa' + q, s, 0.18, 1.75, 0.66, -0.02, 0.0, 1);
      page('pb' + q, s, -0.28, 1.95, 0.68, -0.08, -0.05, 2);
      page('pb' + q, s, 0.22, 2.1, 0.68, -0.16, 0.0, 3);
      page('pc' + q, s, 0.02, 2.25, 0.66, -0.3, -0.05, 4);
      page('pc' + q, s, 0.36, 2.35, 0.62, -0.46, 0.0, 5);
      page('pd' + q, s, 0.02, 2.4, 0.58, -0.68, -0.05, 6);
      page('pd' + q, s, 0.24, 2.3, 0.5, -0.95, 0.0, 7);
      // thighs and legs, drawn with one stroke of the pen
      S.paint(I, I2)
        .b('l' + q)
        .cap3([0, 0.05, 0], [s * 0.05, -0.95, -0.28], 0.27, 0.08, { k: 0.14 })
        .b('s' + q)
        .ball([0, 0, 0], 0.09)
        .cap3([0, 0, 0], [0, -1.15, 0.28], 0.07, 0.05)
        .cap3([0, -1.15, 0.28], [s * 0.04, -1.2, 0.85], 0.06, 0.02)
        .cap3([0, -1.15, 0.28], [s * 0.36, -1.2, 0.66], 0.055, 0.02)
        .cap3([0, -1.15, 0.28], [-s * 0.3, -1.2, 0.66], 0.055, 0.02)
        .cap3([0, -1.15, 0.28], [0, -1.2, -0.08], 0.055, 0.02)
        .skin({ cell: 0.055, rough: 0.02 });
      page('u' + q, s, 0.05, 1.55, 0.42, -0.2, 0, 8 + (s > 0 ? 1 : 0));
    });
    // the tail: two quills he used to write with, and ink running off them
    page('t1', 1, 0, 1.3, 0.55, 0, 0.04, 3);
    for (const s of S2) {
      S.b('t1').tube(
        [
          [s * 0.08, 0.02, 0],
          [s * 0.26, 0.06, -0.8],
          [s * 0.5, 0.28, -1.9],
        ],
        0.045,
        { c: 0xf0e8d4, c2: P2 },
        7,
        0.015,
      );
      S.ext(
        [
          [0, 0.5],
          [s * 0.17, 0.7],
          [s * 0.24, 1.2],
          [s * 0.12, 1.3],
          [s * 0.24, 1.5],
          [s * 0.14, 2.0],
          [0, 2.2],
        ],
        0.025,
        { c: 0x8a5ad0, c2: I2, p: [s * 0.08, 0.06, 0], r: [-1.45, -s * 0.24, 0] },
      );
    }
    S.rope(['t1', 't2'], [0, -0.1, -0.9], [0.17, 0.12, 0.015], { c: I, c2: I2 }, 5, 6);
    // it drips
    for (const [n, l] of [
      ['d1', 0.8],
      ['d2', 0.6],
    ]) {
      S.b(n)
        .cone(0.11, l, { c: I, c2: I2, p: [0, -l * 0.42, 0], r: [Math.PI, 0, 0] }, 6)
        .sph(0.075, { c: G, c2: I, glow: 0.7, p: [0, -l * 1.05, 0], s: [1, 1.5, 1] }, 6);
    }
  },
  {
    outline: 0.045,
    legs: [
      leg('lL', 'sL', [0, -1.18, 0.28], [0.42, 0.15], [0.1, 0, -1], 0),
      leg('lR', 'sR', [0, -1.18, 0.28], [-0.42, -0.05], [-0.1, 0, -1], 1),
    ],
    springs: [
      { n: ['t1', 't2'], tip: [0, -0.1, -0.9], k: 44, d: 6, g: 2 },
      { n: ['uL'], tip: [0.3, -0.1, -1.4], k: 40, d: 5, g: 3 },
      { n: ['uR'], tip: [-0.3, -0.1, -1.4], k: 40, d: 5, g: 3 },
      { n: ['d1'], tip: [0, -0.9, 0], k: 26, d: 2.5, g: 14 },
      { n: ['d2'], tip: [0, -0.7, 0], k: 26, d: 2.5, g: 14 },
    ],
  },
);

// ================================================================ BRANNOCK: the boiler has burst, and he was in it
const BRA_LEGS = [
  ['1', 1, 1],
  ['2', -1, 1],
  ['3', -1, -1],
  ['4', 1, -1],
];
/** the five plates of the boiler, and which way each has fallen. None lies in front of the furnace */
export const PETALS = [0.62, 1.7, 2.85, -2.35, -0.95];

FOES.brannockRelit = model(
  {
    hips: [null, 0, 2.15, 0],
    ...Object.fromEntries(
      BRA_LEGS.flatMap(([n, x, z]) => [
        ['p' + n, ['hips', x * 0.42, -0.15, z * 0.36]],
        ['s' + n, ['p' + n, x * 0.72, 0.42, z * 0.56]],
      ]),
    ),
    ...Object.fromEntries(PETALS.map((a, i) => ['pl' + i, ['hips', sin(a) * 0.72, 0.12, cos(a) * 0.62]])),
    torso: ['hips', 0, 0.3, 0],
    chest: ['torso', 0, 0.72, 0],
    core: ['chest', 0, 0.02, 0.06],
    head: ['chest', 0.03, 0.82, 0.26],
    jaw: ['head', 0, -0.04, 0.12],
    gauge: ['chest', 0, 0.55, -0.62],
    dial: ['gauge', 0, 0.08, -0.1],
    vL: ['chest', 0.62, 0.12, -0.62],
    vR: ['chest', -0.62, 0.12, -0.62],
    armL: ['chest', 0.72, 0.42, 0],
    foreL: ['armL', 0.08, -0.82, 0],
    haL: ['foreL', 0, -0.8, 0.04],
    armR: ['chest', -0.72, 0.42, 0],
    foreR: ['armR', -0.08, -0.82, 0],
    fist: ['foreR', 0, -0.72, 0.02],
    h1: ['head', 0.2, -0.02, -0.18],
    h2: ['h1', 0.05, -0.4, -0.15],
  },
  (S) => {
    const I = 0x66606a;
    const I2 = 0x120e12;
    const A = 0xc8883c;
    const A2 = 0x4a2412;
    const C = 0xa83a2c;
    const C2 = 0x240a08;
    const F = 0xffa030;
    const B = 0xb8b4bc; // bright rod, still oiled
    const B2 = 0x4a4650;
    const P = 0x8a5c40; // copper pipe
    const P2 = 0x24120c;

    // the floor of the boiler is all he has for hips
    S.b('hips')
      .lathe(
        [
          [0.02, -0.38],
          [0.42, -0.34],
          [0.72, -0.12],
          [0.8, 0.12],
          [0.7, 0.14],
          [0.02, 0.05],
        ],
        { c: C, c2: C2, s: [1, 1, 0.88] },
        18,
      )
      .tor(0.77, 0.075, { c: A, c2: A2, p: [0, 0.12, 0], r: [1.57, 0, 0], s: [1.02, 0.88, 1] }, TAU, 22)
      .cyl(0.55, 0.6, 0.05, { c: F, c2: 0xff5a18, glow: 1.5, p: [0, 0.09, 0], s: [1, 1, 0.86] }, 14);
    ringN(14, (a) => S.b('hips').sph(0.05, { c: 0xe0b060, p: [sin(a) * 0.86, 0.12, cos(a) * 0.76] }, 5));

    // iron petals: sheets that were torn from top to bottom
    PETALS.forEach((a, i) => {
      const n = 'pl' + i;
      const tall = [1.25, 1.5, 1.35, 1.55, 1.2][i];
      const put = (u, v) => {
        // u: across, -1 to 1, v: up, 0 to 1. It bellies out as the boiler did
        const w = a + u * (0.5 - v * 0.1 + (v > 0.95 ? (Math.abs(u * 7) % 2) * 0.03 : 0));
        const r = 0.1 + sin(v * 2.4) * 0.2 + v * 0.16;
        const y = v * tall - (v > 0.95 ? Math.abs(sin(u * 5 + i)) * 0.24 : 0);
        return [sin(w) * (0.72 + r) - sin(a) * 0.72, y, cos(w) * (0.62 + r) - cos(a) * 0.62];
      };
      const us = [-1, -0.6, -0.2, 0.2, 0.6, 1];
      S.web(
        us.map((u) => [0, 0.25, 0.5, 0.75, 1].map((v) => [n, put(u, v)])),
        { c: C, c2: 0x5a1a16, t: 0.045 },
      );
      for (const v of [0.3, 0.72]) {
        S.b(n).tube(
          us.map((u) => put(u, v).map((q, j) => q * (j === 1 ? 1 : 1.05))),
          0.06,
          { c: A, c2: A2 },
          8,
          0.06,
        );
      }
      for (const u of [-0.75, 0, 0.75]) S.sph(0.05, { c: 0xe0b060, p: put(u, 0.5).map((q) => q * 1.06) }, 5);
      // the torn edge is still hot
      S.tube(
        us.map((u) => put(u, 1)),
        0.035,
        { c: F, c2: 0xc03a10, glow: 1.1 },
        10,
        0.035,
      );
      S.sph(0.13, { c: A, c2: A2 }, 8);
    });

    // spine and gut: pipes, and nothing else
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      S.b('torso').tube(
        [
          [sin(a) * 0.34, -0.3, cos(a) * 0.28],
          [sin(a + 0.6) * 0.2, 0.1, cos(a + 0.6) * 0.18],
          [sin(a + 1.2) * 0.24, 0.45, cos(a + 1.2) * 0.2],
          [sin(a + 1.6) * 0.34, 0.75, cos(a + 1.6) * 0.26],
        ],
        i ? 0.085 : 0.12,
        { c: i % 2 ? P : I, c2: i % 2 ? P2 : I2 },
        9,
        0.075,
      );
    }
    S.b('torso').tor(0.27, 0.05, { c: A, c2: A2, p: [0, 0.22, 0], r: [1.57, 0, 0] }, TAU, 14);

    // ribs with the fire behind them
    S.b('core')
      .sph(0.4, { c: 0xffc060, c2: 0xff5a18, glow: 2.6, s: [1, 1.15, 0.85] }, 12)
      .sph(0.5, { c: 0x7a1c08, c2: 0x2a0804, glow: 0.5, p: [0, 0, -0.14], s: [1, 1.1, 0.7] }, 10);
    for (const s of S2) {
      for (let i = 0; i < 4; i++) {
        const y = 0.42 - i * 0.25;
        const w = [0.6, 0.66, 0.6, 0.46][i];
        S.b('chest').tube(
          [
            [s * 0.06, y + 0.12, -0.46],
            [s * w, y + 0.1, -0.2],
            [s * w * 1.02, y - 0.02, 0.22],
            [s * w * 0.55, y - 0.1, 0.55],
            [s * (i > 2 ? 0.2 : 0.09), y - 0.12, 0.6],
          ],
          0.075,
          { c: i % 2 ? I : A, c2: i % 2 ? I2 : A2 },
          11,
          0.05,
        );
      }
      // collar bones: a pipe with a flange at each end
      S.b('chest')
        .cyl(0.085, 0.085, 0.75, { c: P, c2: P2, p: [s * 0.36, 0.5, 0.12], r: [0, 0, s * 1.4] }, 8)
        .cyl(0.17, 0.17, 0.08, { c: A, c2: A2, p: [s * 0.68, 0.45, 0.1], r: [0, 0, s * 1.4] }, 10);
    }
    S.b('chest')
      .tube(
        [
          [0, 0.62, 0.42],
          [0, 0.3, 0.63],
          [0, -0.2, 0.62],
        ],
        0.08,
        { c: I, c2: I2 },
        7,
        0.06,
      )
      .tube(
        [
          [0, 0.66, -0.4],
          [0, 0.2, -0.52],
          [0, -0.4, -0.42],
          [0, -0.75, -0.2],
        ],
        0.13,
        { c: I, c2: I2 },
        8,
        0.11,
      );
    // two stacks, one of them only a stump
    for (const [x, h, r] of [
      [0.32, 1.15, 0.15],
      [-0.34, 0.5, 0.17],
    ]) {
      S.b('chest')
        .cyl(r, r * 1.15, h, { c: I, c2: I2, p: [x, 0.55 + h / 2, -0.38], r: [-0.22, 0, -x * 0.4] }, 9)
        .cyl(
          r * 0.72,
          r * 0.72,
          0.06,
          { c: F, glow: 1.3, p: [x * 1.25, 0.56 + h, -0.4 - h * 0.12], r: [-0.22, 0, -x * 0.4] },
          8,
        )
        .tor(r * 1.1, 0.045, { c: A, c2: A2, p: [x * 1.22, 0.5 + h, -0.39 - h * 0.11], r: [1.35, 0, 0] }, TAU, 11);
    }

    // the gauge between his shoulders: whoever stands behind him can read it
    S.b('gauge')
      .cyl(0.42, 0.42, 0.14, { c: A, c2: A2, p: [0, 0.08, 0], r: [-1.1, 0, 0] }, 18)
      .cyl(0.35, 0.35, 0.05, { c: 0xf4e8cc, c2: 0xc8b48c, p: [0, 0.12, -0.075], r: [-1.1, 0, 0] }, 18)
      .tor(0.38, 0.05, { c: 0xe0a850, c2: A2, p: [0, 0.13, -0.09], r: [0.47, 0, 0] }, TAU, 18);
    for (let i = 0; i < 7; i++) {
      const a = -1.9 + i * 0.63;
      const [x, y] = [-sin(a) * 0.27, cos(a) * 0.27];
      S.box(0.035, 0.09, 0.02, {
        c: i > 4 ? 0xd02018 : 0x2a1a14,
        p: [x, 0.14 + y * 0.89, -0.12 + y * 0.45],
        r: [0.47, 0, a],
      });
    }
    S.b('dial')
      .box(0.045, 0.28, 0.025, { c: 0xc01c1c, p: [0, 0.16, 0.03], r: [0.47, 0, 0] })
      .sph(0.055, { c: A, c2: A2, p: [0, 0.05, -0.02] }, 7);
    // and a valve on each side of it, big enough to be struck
    for (const [n, s] of [
      ['vL', 1],
      ['vR', -1],
    ]) {
      const face = { r: [0.3, s * 0.55, 0] };
      S.b('chest').tube(
        [
          [s * 0.2, 0.0, -0.42],
          [s * 0.5, -0.12, -0.5],
          [s * 0.62, 0.12, -0.62],
        ],
        0.1,
        { c: P, c2: P2 },
        7,
        0.1,
      );
      S.b(n)
        .tor(0.31, 0.06, { c: 0xe04428, c2: 0x4a100a, p: [s * 0.1, 0, -0.18], ...face }, TAU, 16)
        .cyl(0.1, 0.12, 0.3, { c: A, c2: A2, p: [s * 0.05, 0, -0.1], r: [1.27, s * 0.55, 0] }, 9)
        .sph(0.085, { c: 0xffe0a0, glow: 1.8, p: [s * 0.13, 0, -0.26] }, 8);
      for (let i = 0; i < 2; i++) {
        S.box(0.06, 0.58, 0.05, {
          c: 0xe04428,
          c2: 0x4a100a,
          p: [s * 0.1, 0, -0.18],
          r: [0.3, s * 0.55, i * 1.57 + 0.5],
        });
      }
    }

    // the lamp, the cap, and under them a jaw that was never needed before
    S.b('head')
      .cyl(0.09, 0.12, 0.42, { c: P, c2: P2, p: [0, -0.22, -0.1], r: [0.4, 0, 0] }, 8)
      .ico(0.27, { c: I, c2: I2, p: [0, 0.16, -0.02], s: [0.95, 1.05, 1.05] }, 1)
      .cyl(0.17, 0.2, 0.14, { c: A, c2: A2, p: [0.05, 0.18, 0.24], r: [1.57, 0, 0] }, 12)
      .sph(0.15, { c: F, glow: 3.2, p: [0.05, 0.18, 0.29], s: [1, 1, 0.5] }, 9)
      .sph(0.055, { c: F, glow: 2.8, p: [-0.17, 0.2, 0.23] }, 6)
      .cyl(0.32, 0.34, 0.12, { c: 0x4a3a34, c2: 0x181010, p: [0, 0.4, -0.04], r: [0.02, 0, 0.2] }, 12)
      .dome(0.33, { c: 0x5a463c, c2: 0x181010, p: [0.01, 0.45, -0.06], s: [1, 0.5, 1], r: [0.02, 0, 0.2] }, 1.57, 12)
      .box(0.48, 0.045, 0.24, { c: 0x181010, p: [0, 0.36, 0.3], r: [0.2, 0, 0.17] });
    S.b('jaw').box(0.36, 0.12, 0.26, { c: I, c2: I2, p: [0, -0.06, 0.04], t: [0.85, 0.85] });
    for (let i = 0; i < 4; i++) {
      S.b('jaw').box(0.045, 0.09, 0.03, { c: 0xe8d8b0, p: [-0.12 + i * 0.08, 0.03, 0.17] });
    }
    S.rope(['h1', 'h2'], [0.05, -0.45, -0.05], [0.055, 0.05, 0.035], { c: P, c2: P2 }, 4, 6);

    // the arm that throws: two pipes and three fingers
    S.b('armL')
      .sph(0.2, { c: A, c2: A2 }, 10)
      .cyl(0.085, 0.085, 0.72, { c: P, c2: P2, p: [0.1, -0.42, 0.04], r: [0, 0, 0.1] }, 7)
      .cyl(0.06, 0.06, 0.72, { c: B, c2: B2, p: [-0.04, -0.42, -0.03], r: [0, 0, 0.1] }, 6);
    S.b('foreL')
      .sph(0.16, { c: A, c2: A2 }, 8)
      .cyl(0.08, 0.13, 0.66, { c: I, c2: I2, p: [0, -0.38, 0.02] }, 9)
      .cyl(0.04, 0.04, 0.62, { c: P, c2: P2, p: [0.13, -0.38, 0.04] }, 6)
      .tor(0.14, 0.04, { c: A, c2: A2, p: [0, -0.68, 0.02], r: [1.57, 0, 0] }, TAU, 11);
    S.b('haL').sph(0.13, { c: I, c2: I2 }, 8);
    for (const [x, z] of [
      [0.13, 0.08],
      [-0.13, 0.08],
      [0, -0.14],
    ]) {
      S.tube(
        [
          [x * 0.6, -0.05, z * 0.6],
          [x * 2.1, -0.24, z * 2.1],
          [x * 1.3, -0.5, z * 1.3],
        ],
        0.06,
        { c: I, c2: I2 },
        6,
        0.022,
      );
    }
    // and the press, on a bare rod
    S.b('armR')
      .sph(0.27, { c: A, c2: A2 }, 11)
      .cyl(0.15, 0.17, 0.72, { c: I, c2: I2, p: [-0.05, -0.42, 0], r: [0, 0, -0.1] }, 9)
      .cyl(0.05, 0.05, 0.7, { c: P, c2: P2, p: [-0.2, -0.42, 0.05], r: [0, 0, -0.1] }, 6);
    S.b('foreR')
      .sph(0.22, { c: A, c2: A2 }, 9)
      .cyl(0.24, 0.2, 0.42, { c: C, c2: C2, p: [0, -0.24, 0.02] }, 11)
      .cyl(0.12, 0.12, 0.6, { c: B, c2: B2, p: [0, -0.52, 0.02] }, 9);
    S.b('fist')
      .box(0.82, 0.55, 0.78, { c: I, c2: I2, p: [0, -0.2, 0], t: [0.72, 0.72] })
      .box(0.9, 0.14, 0.86, { c: 0x8a848e, c2: 0x2a262c, p: [0, -0.48, 0] })
      .box(0.6, 0.05, 0.05, { c: F, glow: 1.6, p: [0, -0.16, 0.37], r: [0.13, 0, 0] });

    // four pistons to stand on
    BRA_LEGS.forEach(([n, x, z]) => {
      const w = Math.atan2(x, z);
      S.b('p' + n)
        .sph(0.2, { c: A, c2: A2 }, 9)
        .tube(
          [
            [0, 0, 0],
            [x * 0.32, 0.34, z * 0.25],
            [x * 0.72, 0.42, z * 0.56],
          ],
          0.16,
          { c: C, c2: C2 },
          8,
          0.13,
        )
        .tube(
          [
            [x * 0.1, -0.14, z * 0.08],
            [x * 0.42, 0.06, z * 0.34],
            [x * 0.7, 0.2, z * 0.55],
          ],
          0.05,
          { c: B, c2: B2 },
          6,
          0.05,
        );
      S.b('s' + n)
        .sph(0.23, { c: A, c2: A2 }, 10)
        .cyl(0.21, 0.24, 0.95, { c: I, c2: I2, p: [0, -0.5, 0] }, 11)
        .tor(0.24, 0.05, { c: A, c2: A2, p: [0, -0.2, 0], r: [1.57, 0, 0] }, TAU, 13)
        .tor(0.265, 0.055, { c: A, c2: A2, p: [0, -0.95, 0], r: [1.57, 0, 0] }, TAU, 13)
        .cyl(0.12, 0.12, 1.1, { c: B, c2: B2, p: [0, -1.5, 0] }, 9)
        .cyl(0.04, 0.04, 1.0, { c: P, c2: P2, p: [x * 0.27, -0.55, z * 0.1] }, 5)
        .cyl(0.3, 0.44, 0.24, { c: I, c2: I2, p: [0, -2.06, 0] }, 10)
        .cyl(0.46, 0.46, 0.09, { c: 0x8a848e, c2: 0x2a262c, p: [0, -2.2, 0] }, 12)
        .box(0.12, 0.05, 0.05, { c: F, glow: 1.5, p: [sin(w) * 0.23, -0.62, cos(w) * 0.23], r: [0, w, 0] });
    });
  },
  {
    outline: 0.045,
    legs: BRA_LEGS.map(([n, x, z], i) =>
      leg('p' + n, 's' + n, [0, -2.16, 0], [x * 1.55, z * 1.35], [x, 1.4, z], i % 2),
    ),
    springs: [{ n: ['h1', 'h2'], tip: [0.05, -0.45, -0.05], k: 30, d: 2.5, g: 10 }],
  },
);

// ================================================================ OSSUAR: he has climbed out of his grave, and there is
// nothing below his ribs but the spine
/** the hands he walks on: which side, front or back */
export const PALMS = [
  ['1', 1, 1],
  ['2', -1, 1],
  ['3', -1, -1],
  ['4', 1, -1],
];
/** the bones of the tail; the last one holds the chisel */
export const TAIL = [...Array(9)].map((_, i) => 't' + i);

FOES.ossuarRelit = model(
  {
    base: [null, 0, 3.35, 0],
    chest: ['base', 0, 0, 0],
    neck: ['chest', 0, 0.25, 1.7],
    head: ['neck', 0, 0.3, 0.75],
    jaw: ['head', 0, -0.3, 0.2],
    l1: ['chest', 0, -0.35, 0.1],
    ...Object.fromEntries(
      PALMS.flatMap(([n, x, z]) => [
        ['arm' + n, ['chest', x * (z > 0 ? 1.75 : 1.5), 0.35, z * 1.15]],
        ['fore' + n, ['arm' + n, x * 0.4, -2.3, 0]],
        ['hand' + n, ['fore' + n, 0, -2.45, 0.1]],
        ['fg' + n, ['hand' + n, 0, -0.15, z * 0.7]],
      ]),
    ),
    ...Object.fromEntries(TAIL.map((n, i) => [n, [i ? TAIL[i - 1] : null, 0, 0, i ? 1 : 0]])),
    c1: ['chest', 0, 0.5, -0.2],
    c2: ['c1', 0, -0.5, -1.3],
  },
  (S) => {
    const B = 0xdcc8a0;
    const B2 = 0x4e3826;
    const D2 = 0x180c0a;
    const A = 0xc8923c;
    const A2 = 0x4a2a12;
    const E = 0xff8a2a;
    const ST = 0x8a7a70;
    const ST2 = 0x2c2424;
    const slab = (h, o, d = 0.14) =>
      S.ext(
        [
          [-0.3, 0],
          [0.3, 0],
          [0.32, h * 0.7],
          [0.17, h],
          [-0.17, h],
          [-0.32, h * 0.7],
        ],
        d,
        { c: ST, c2: ST2, ...o },
        0.02,
      );

    // the cage lies on its front now: spine on top, breastbone below
    S.paint(B, B2).b('chest');
    for (let i = 0; i < 7; i++) {
      const z = -1.5 + i * 0.5;
      S.ball([0, 0.55, z], 0.34, { s: [1.15, 0.95, 0.75], k: 0.1 }).cap3([0, 0.7, z], [0, 1.25, z - 0.3], 0.14, 0.05, {
        k: 0.1,
      });
    }
    for (const [n, x, z] of PALMS) {
      void n;
      S.cap3([x * 0.2, 0.6, z * 1.0], [x * (z > 0 ? 1.65 : 1.4), 0.4, z * 1.15], 0.26, 0.24, { k: 0.2 });
    }
    S.b('neck').cap3([0, 0.1, -0.35], [0, 0.35, 0.6], 0.3, 0.25);
    S.skin({ cell: 0.16, rough: 0.12, freq: 2.2, soft: 0.3 });
    S.paint(B, B2).b('chest');
    for (const s of S2) {
      for (let i = 0; i < 6; i++) {
        const z = 1.25 - i * 0.52;
        const w = [1.05, 1.38, 1.55, 1.5, 1.3, 0.95][i];
        S.cap3([s * 0.15, 0.5, z], [s * w, 0.18, z - 0.05], 0.14, 0.14, { k: 0.12 }).cap3(
          [s * w, 0.18, z - 0.05],
          [s * w * 0.94, -0.62, z + 0.12],
          0.14,
          0.13,
          { k: 0.12 },
        );
        if (i < 5) S.cap3([s * w * 0.94, -0.62, z + 0.12], [s * 0.18, -1.12, z + 0.3], 0.13, 0.1, { k: 0.12 });
      }
    }
    S.cap3([0, -1.15, 1.45], [0, -1.15, -0.6], 0.18, 0.12).skin({ cell: 0.145, rough: 0.08 });

    // the grave lamp still burns inside
    S.b('l1').sph(0.5, { c: E, glow: 1.7, s: [1, 0.9, 1.35] }, 12);
    for (const s of S2) {
      for (const y of [0.42, -0.42]) {
        S.tube(
          [
            [s * 0.1, y * 0.6, -0.95],
            [s * 0.62, y, 0],
            [s * 0.1, y * 0.6, 0.95],
          ],
          0.05,
          { c: A, c2: A2 },
          8,
          0.05,
        );
      }
      S.tor(0.6, 0.05, { c: A, c2: A2, p: [0, 0, s * 0.45], s: [1, 0.85, 1] }, TAU, 16);
    }

    // skull, chin up: he looks at you from below his crown
    S.paint(B, B2)
      .b('head')
      .ball([0, 0.35, 0.0], 0.86, { s: [0.92, 0.95, 1.08] })
      .cap3([0, 0.0, 0.48], [0, -0.2, 0.68], 0.52, 0.4)
      .cap3([-0.52, 0.45, 0.68], [0.52, 0.45, 0.68], 0.19, 0.19)
      .ball([0.52, -0.02, 0.48], 0.24)
      .ball([-0.52, -0.02, 0.48], 0.24)
      .cut([0.34, 0.2, 1.0], [0.36, 0.2, 0.66], 0.26, 0.24, { k: 0.08 })
      .cut([-0.34, 0.2, 1.0], [-0.36, 0.2, 0.66], 0.26, 0.24, { k: 0.08 })
      .cut([0, -0.02, 1.14], [0, 0.1, 0.9], 0.13, 0.08, { k: 0.05, s: [0.9, 1.4, 1] })
      // the crack that was only a line before
      .cut([0.2, 1.3, 0.5], [0.45, 0.75, 0.7], 0.09, 0.03, { k: 0.04 })
      .skin({ cell: 0.115, rough: 0.09, freq: 3 });
    S.paint(B, B2)
      .b('jaw')
      .cap3([0.46, 0.05, 0.05], [0.26, -0.3, 0.7], 0.17, 0.18)
      .cap3([-0.46, 0.05, 0.05], [-0.26, -0.3, 0.7], 0.17, 0.18)
      .cap3([-0.26, -0.32, 0.75], [0.26, -0.32, 0.75], 0.2, 0.2)
      .skin({ cell: 0.115, rough: 0.06 });
    for (let i = 0; i < 8; i++) {
      const q = (i - 3.5) * 0.115;
      const o = { c: 0xf4e6c4, c2: B2 };
      S.b('head').box(0.1, 0.24, 0.1, { ...o, p: [q, -0.54, 1.02 - Math.abs(q) * 0.5], t: [1.1, 1] });
      if (i % 7 && i !== 4) {
        S.b('jaw').box(0.1, 0.2, 0.1, { ...o, p: [q, -0.08, 0.86 - Math.abs(q) * 0.5], t: [0.8, 0.8] });
      }
    }
    for (const s of S2) S.b('head').sph(0.14, { c: E, glow: 3.4, p: [s * 0.34, 0.2, 0.68] }, 8);
    S.b('head').tor(0.84, 0.13, { c: A, c2: A2, p: [0, 0.8, -0.02], r: [1.5, 0, 0], s: [0.95, 1.1, 1] }, TAU, 20);
    ringN(9, (a, i) => {
      if (i === 2) return; // one stone has fallen out
      const h = 0.75 + (i % 3) * 0.3;
      slab(h, {
        p: [sin(a) * 0.82, 0.83, cos(a) * 0.9 - 0.02],
        r: [-0.22 * cos(a), a, 0.12 * sin(a)],
        s: [0.68, 1, 1],
      });
    });

    // four arms to walk on. The back pair was under the ground all the time, and there is still earth on it
    for (const [n, x, z] of PALMS) {
      const [c, c2] = z > 0 ? [B, B2] : [0xb89a74, 0x35241a];
      S.paint(c, c2)
        .b('arm' + n)
        .ball([0, 0, 0], 0.42)
        .cap3([x * 0.04, -0.1, 0], [x * 0.37, -2.15, 0], 0.26, 0.2)
        .ball([x * 0.4, -2.3, 0], 0.34, { s: [1, 0.85, 1] })
        .b('fore' + n)
        .cap3([0.12, -0.1, 0], [0.11, -2.25, 0.08], 0.17, 0.14)
        .cap3([-0.12, -0.1, 0], [-0.11, -2.25, 0.08], 0.14, 0.13)
        .b('hand' + n)
        .ball([0, 0, 0.08 * z], 0.36, { s: [1.3, 0.55, 1.1] })
        .skin({ cell: 0.155, rough: 0.1, freq: 2.4 });
      S.paint(c, c2);
      for (let i = 0; i < 4; i++) {
        const u = (i - 1.5) * 0.24;
        S.b('hand' + n)
          .cap3([u, 0, 0.27 * z], [u * 1.35, 0.05, 0.72 * z], 0.12, 0.11, { k: 0.05 })
          .b('fg' + n)
          .cap3([u * 1.35, 0.2, 0.02 * z], [u * 1.7, 0.02, 0.55 * z], 0.12, 0.1, { k: 0.05 })
          .cap3([u * 1.7, 0.02, 0.55 * z], [u * 1.75, -0.16, 0.95 * z], 0.1, 0.035, { k: 0.05 });
      }
      S.b('hand' + n)
        .cap3([-x * 0.36, 0, 0.05 * z], [-x * 0.8, -0.03, 0.4 * z], 0.13, 0.1, { k: 0.05 })
        .cap3([-x * 0.8, -0.03, 0.4 * z], [-x * 0.85, -0.16, 0.8 * z], 0.1, 0.05, { k: 0.05 })
        .skin({ cell: 0.105, rough: 0.04 });
      S.b('fore' + n)
        .tor(0.3, 0.08, { c: A, c2: A2, p: [0, -1.85, 0.07], r: [1.57, 0, 0] }, TAU, 12)
        .tor(0.27, 0.06, { c: A, c2: A2, p: [0, -2.08, 0.08], r: [1.57, 0, 0] }, TAU, 12);
      // a broken chain on two of them
      if (n === '2' || n === '4') {
        for (let i = 0; i < 4; i++) {
          S.tor(
            0.12,
            0.04,
            {
              c: 0x6a6068,
              c2: 0x201a20,
              p: [x * 0.33, -1.85 + i * 0.2, 0.05],
              r: [0, i % 2 ? 1.57 : 0, 0],
              s: [0.8, 1.2, 1],
            },
            TAU,
            8,
          );
        }
      }
      S.b('arm' + n);
      for (let i = 0; i < 2; i++) {
        slab(0.85 - i * 0.12, {
          p: [x * (0.16 + i * 0.14), 0.12 - i * 0.42, 0],
          r: [0, 1.57, -x * (0.55 + i * 0.42)],
          s: [1.25, 1, 1],
        });
      }
    }

    // the spine that used to stand in the ground: joint after joint, and a mason's chisel wired to the end
    TAIL.forEach((n, i) => {
      const last = i === TAIL.length - 1;
      const w = 0.47 - i * 0.032;
      S.paint(B, B2)
        .b(n)
        .cap3([0, 0, 0.12], [0, 0, last ? 0.5 : 0.86], w * 0.82, w * 0.7, { s: [1.12, 0.95, 1], k: 0.08 })
        .ball([0, 0, 0.18], w, { s: [1.2, 0.92, 0.62], k: 0.08 })
        .cap3([0, w * 0.6, 0.35], [0, w * 1.9, 0.02], w * 0.34, w * 0.1, { k: 0.08 })
        .cap3([-w * 1.55, -w * 0.1, 0.25], [w * 1.55, -w * 0.1, 0.25], w * 0.26, w * 0.26, { k: 0.08 });
      if (last) {
        S.skin({ cell: 0.1, rough: 0.05 });
        S.b(n)
          .cyl(0.3, 0.24, 0.42, { c: A, c2: A2, p: [0, 0, 0.68], r: [1.57, 0, 0] }, 10)
          .cyl(0.15, 0.17, 0.62, { c: 0x5a565e, c2: 0x201c24, p: [0, 0, 1.12], r: [1.57, 0, 0] }, 8)
          .ext(
            [
              [-0.15, 0],
              [0.15, 0],
              [0.2, 0.5],
              [0.44, 1.05],
              [0.46, 1.22],
              [-0.46, 1.22],
              [-0.44, 1.05],
              [-0.2, 0.5],
            ],
            0.17,
            { c: 0xd8d4dc, c2: 0x5a5660, p: [0, 0, 1.38], r: [1.57, 0, 0] },
            0.03,
          )
          .box(0.94, 0.05, 0.1, { c: 0xffb060, glow: 1.4, p: [0, 0, 2.63] });
        for (let j = 0; j < 3; j++) {
          S.tor(
            0.27 - j * 0.02,
            0.045,
            { c: 0x6a6068, c2: 0x201a20, p: [0, 0, 0.5 + j * 0.13], r: [0.3, 0, 0] },
            TAU,
            11,
          );
        }
      } else {
        S.skin({ cell: 0.145, rough: 0.05, soft: 0.1 });
      }
    });

    // the shroud, torn off at the ribs
    S.b('c1').ext(
      [
        [-1.0, 0.1],
        [1.0, 0.1],
        [1.35, -1.3],
        [-1.35, -1.3],
      ],
      0.1,
      { c: 0x7a2a2a, c2: D2, p: [0, 0.35, 0], r: [1.2, 0, 0] },
    );
    S.b('c2').ext(
      [
        [-1.35, 0.1],
        [1.35, 0.1],
        [1.45, -0.9],
        [0.8, -0.6],
        [0.45, -1.5],
        [-0.1, -0.8],
        [-0.6, -1.7],
        [-1.0, -0.7],
        [-1.4, -1.2],
      ],
      0.1,
      { c: 0x5a1c22, c2: D2, p: [0, 0.35, 0], r: [0.7, 0, 0] },
    );
  },
  {
    outline: 0.06,
    seg: 1,
    legs: PALMS.map(([n, x, z]) =>
      leg(
        'arm' + n,
        'fore' + n,
        [0, -2.45, 0.1],
        [x * (z > 0 ? 3.2 : 2.9), z * 2.9],
        [x * 1, 0.9, z * 0.5],
        x > 0 === z > 0 ? 0 : 1,
        { y: 0.26, foot: 'hand' + n },
      ),
    ),
    springs: [{ n: ['c1', 'c2'], tip: [0, -1.2, -0.8], k: 30, d: 5, g: 6 }],
  },
);

/** one of the stones he puts up. It turns over on its foot */
FOES.headstone = model(
  { base: [null, 0, 0, 0], slab: ['base', 0, 0, 0] },
  (S) => {
    const ST = 0xa09084;
    const ST2 = 0x2c2424;
    S.b('base').box(1.5, 0.2, 0.75, { c: 0x5a4a40, c2: 0x1a1412, p: [0, 0.08, 0], t: [0.86, 0.8] });
    ringN(7, (a, i) =>
      S.ico(0.14 + (i % 3) * 0.05, { c: 0x4a3830, c2: 0x140e0c, p: [sin(a) * 0.78, 0.05, cos(a) * 0.46] }),
    );
    S.b('slab')
      .ext(
        [
          [-0.55, 0.1],
          [0.55, 0.1],
          [0.58, 1.55],
          [0.44, 1.95],
          [0.16, 2.2],
          [-0.16, 2.2],
          [-0.44, 1.95],
          [-0.58, 1.55],
        ],
        0.26,
        { c: ST, c2: ST2 },
        0.04,
      )
      .ext(
        [
          [-0.4, 0.42],
          [0.4, 0.42],
          [0.42, 1.5],
          [0.28, 1.82],
          [-0.28, 1.82],
          [-0.42, 1.5],
        ],
        0.32,
        { c: 0x7a6c62, c2: 0x241c1c },
      );
    // the name is still to come: four lines, cut on both sides
    for (const f of S2) {
      for (let i = 0; i < 4; i++) {
        S.box(0.52 - (i % 2) * 0.14, 0.05, 0.03, { c: 0xffa040, glow: 1.1, p: [0, 1.5 - i * 0.24, f * 0.165] });
      }
    }
  },
  { outline: 0.045 },
);

// ================================================================ NOON: Cinder and Rime, hand in hand, one dancer
const FIRE_SIDE = { c: 0xd8322a, c2: 0x3a0610, h: 0xff7a30, dk: 0x5a121a };
const ICE_SIDE = { c: 0x3f86e8, c2: 0x0c1238, h: 0x8af0ff, dk: 0x1b2656 };
const HALVES = [
  // name, side, colours: left of her is fire, right of her is ice
  ['L', 1, FIRE_SIDE],
  ['R', -1, ICE_SIDE],
];

/** a hand of the great clock, along +z from the wrist. broad: the hour hand; the other one tells the minutes */
const clockHand = (S, bone, { h, broad }) => {
  const l = broad ? 1.75 : 2.5;
  const w = broad ? 0.3 : 0.17;
  S.b(bone)
    .ext(
      [
        [-0.05, 0],
        [0.05, 0],
        [0.05, l * 0.3],
        [w, l * 0.52],
        [w * 0.45, l * 0.72],
        [0, l],
        [-w * 0.45, l * 0.72],
        [-w, l * 0.52],
        [-0.05, l * 0.3],
      ],
      0.05,
      { c: h, c2: 0xd8b880, glow: 0.08, p: [0, 0, 0.05], r: [1.57, 0, 0] },
      0.008,
    )
    .tor(0.13, 0.03, { c: 0xf0bc58, c2: 0x6a3c14, p: [0, 0, l * 0.2], r: [1.57, 0, 0] }, TAU, 12)
    .oct(0.1, { c: h, glow: 2 })
    .cone(0.05, 0.3, { c: 0xf0bc58, p: [0, 0, -0.18], r: [-1.57, 0, 0] }, 4);
};

FOES.twinsRelit = model(
  {
    hips: [null, 0, 1.62, 0],
    torso: ['hips', 0, 0.12, 0],
    chest: ['torso', 0, 0.42, 0],
    head: ['chest', 0, 0.66, 0.03],
    ...Object.fromEntries(
      HALVES.flatMap(([q, s]) => [
        ['arm' + q, ['chest', s * 0.36, 0.38, 0]],
        ['fore' + q, ['arm' + q, 0, -0.5, 0]],
        ['w' + q, ['fore' + q, 0, -0.5, 0]],
        ['low' + q, ['chest', s * 0.3, 0.08, -0.06]],
        ['elb' + q, ['low' + q, 0, -0.46, 0]],
        ['v' + q, ['elb' + q, 0, -0.46, 0]],
        ['leg' + q, ['hips', s * 0.12, -0.1, 0]],
        ['toe' + q, ['leg' + q, 0, -0.68, 0]],
      ]),
    ),
    dial: ['hips', 0, 0.0, 0],
    hour: ['hips', 0, 0.12, 0],
    minute: ['hips', 0, 0.16, 0],
    halo: ['chest', 0, 0.42, -0.34],
    rb1: ['chest', 0.15, 0.4, -0.2],
    rb2: ['rb1', 0.12, -0.6, -0.3],
    rb3: ['chest', -0.15, 0.4, -0.2],
    rb4: ['rb3', -0.12, -0.6, -0.3],
  },
  (S) => {
    const W = 0xc8b49c;
    const W2 = 0x54403c;
    const A = 0xf0bc58;
    const A2 = 0x6a3c14;
    const LIGHT = 0xffe6a8;

    // down the middle they have grown together, and one can see where
    for (const [, s, { c, c2 }] of HALVES) {
      S.paint(c, c2)
        .b('hips')
        .ball([s * 0.09, 0.05, 0], 0.19)
        .b('torso')
        .cap3([s * 0.06, -0.02, 0], [s * 0.06, 0.3, 0], 0.14, 0.13)
        .b('chest')
        .ball([s * 0.13, 0.14, 0.02], 0.24, { s: [1, 1.05, 0.85] })
        .ball([s * 0.31, 0.38, 0], 0.13)
        .ball([s * 0.24, 0.08, -0.05], 0.13)
        .cap3([s * 0.03, 0.4, 0], [s * 0.03, 0.62, 0.02], 0.08, 0.07, { c: W, c2: W2 });
    }
    S.skin({ cell: 0.05, rough: 0.02, freq: 6 });
    S.b('chest').tube(
      [
        [0, 0.5, 0.12],
        [0.03, 0.3, 0.21],
        [-0.03, 0.1, 0.24],
        [0.01, -0.12, 0.2],
      ],
      0.022,
      { c: LIGHT, glow: 2.4 },
      7,
      0.018,
    );
    S.b('torso').tube(
      [
        [0.01, 0.3, 0.19],
        [-0.03, 0.15, 0.16],
        [0.02, 0, 0.18],
      ],
      0.018,
      { c: LIGHT, glow: 2.2 },
      5,
      0.014,
    );
    // two hearts, one cage
    for (const [, s, { h }] of HALVES) {
      S.b('chest').sph(0.1, { c: h, glow: 1.7, p: [s * 0.12, 0.14, 0.2] }, 9);
      for (let i = 0; i < 3; i++) {
        S.b('torso').tube(
          [
            [s * 0.05, 0.36 - i * 0.1, 0.17],
            [s * 0.18, 0.4 - i * 0.1, 0.1],
            [s * 0.2, 0.44 - i * 0.1, -0.06],
          ],
          0.018,
          { c: A },
          5,
          0.01,
        );
      }
    }
    S.b('chest').tor(0.27, 0.03, { c: A, c2: A2, p: [0, 0.14, 0.22] }, TAU, 18);

    // two halves of a mask that do not quite meet
    for (const [, s, { h, dk }] of HALVES) {
      S.paint(W, W2)
        .b('head')
        .ball([s * 0.09, 0.14 + s * 0.012, 0.02], 0.16, { s: [0.85, 1.35, 1.05] })
        .cap3([s * 0.05, 0.02, 0.07], [s * 0.035, -0.06, 0.1], 0.08, 0.045)
        .cut([s * 0.09, 0.16, 0.24], [s * 0.095, 0.16, 0.19], 0.055, 0.045, { k: 0.02 })
        .skin({ cell: 0.038 });
      S.sph(0.04, { c: h, glow: 3.6, p: [s * 0.09, 0.16, 0.165] }, 6).dome(
        0.215,
        { c: dk, c2: 0x080408, p: [s * 0.05, 0.16, -0.05], r: [0, 0, -s * 0.12], s: [0.9, 1.2, 0.95] },
        1.6,
        12,
      );
    }
    S.b('head').box(0.016, 0.4, 0.02, { c: LIGHT, glow: 2.6, p: [0, 0.13, 0.19] });
    // every ray of the crown points straight up: it is noon
    ringN(9, (a, i) => {
      const q = -1.0 + i * 0.25;
      const h = 0.34 + (4 - Math.abs(i - 4)) * 0.2;
      const side = i === 4 ? null : HALVES[i < 4 ? 1 : 0][2];
      S.b('head').ext(
        [
          [-0.03, 0],
          [0.03, 0],
          [0.05, h * 0.75],
          [0, h],
          [-0.05, h * 0.75],
        ],
        0.03,
        {
          c: side ? A : 0xffe0a0,
          c2: side ? side.c : A,
          glow: side ? 0 : 0.6,
          p: [Math.sin(q) * 0.22, 0.3, Math.cos(q) * 0.12 - 0.05],
          r: [-0.12, q * 0.6, -q * 0.3],
        },
      );
    });

    // the skirt is the face of the clock itself: half of it burns, half of it is ice
    S.b('dial');
    for (const [, s, { c, c2, h, dk }] of HALVES) {
      for (let i = 0; i < 6; i++) {
        const a = s * (((i + 0.5) / 12) * TAU);
        S.ext(
          [
            [-0.08, 0.28],
            [0.08, 0.28],
            [0.33, 1.28],
            [0, 1.4],
            [-0.33, 1.28],
          ],
          0.05,
          { c: i % 2 ? c : dk, c2, r: [1.42, a, 0], p: [0, 0.02, 0] },
        );
      }
      for (let i = 0; i < 7; i++) {
        const a = s * ((i / 12) * TAU);
        const big = i % 3 === 0;
        if (s < 0 && i % 6 === 0) continue;
        S.box(big ? 0.09 : 0.05, 0.05, big ? 0.34 : 0.2, {
          c: h,
          glow: 1.6,
          p: [sin(a) * 1.14, -0.13, cos(a) * 1.14],
          r: [0.15, a, 0],
        });
      }
    }
    S.tor(1.36, 0.045, { c: A, c2: A2, p: [0, -0.17, 0], r: [1.57, 0, 0] }, TAU, 36).tor(
      0.5,
      0.035,
      { c: A, c2: A2, p: [0, 0.0, 0], r: [1.57, 0, 0] },
      TAU,
      20,
    );
    ringN(24, (a) => S.box(0.07, 0.07, 0.1, { c: A, c2: A2, p: [sin(a) * 1.43, -0.18, cos(a) * 1.43], r: [0, a, 0] }));
    // and under it two layers of petals, one for each of them
    for (const [, s, { c, c2, dk }] of HALVES) {
      for (let i = 0; i < 6; i++) {
        const a = s * (((i + 0.5) / 12) * TAU);
        S.b('hips').ext(
          [
            [-0.08, 0],
            [0.08, 0],
            [0.2, -0.55],
            [0, -0.82],
            [-0.2, -0.55],
          ],
          0.03,
          { c: i % 2 ? dk : c, c2, p: [sin(a) * 0.24, -0.05, cos(a) * 0.24], r: [-0.7, a, 0] },
        );
      }
    }
    for (const [n, l, w] of [
      ['hour', 0.85, 0.13],
      ['minute', 1.25, 0.08],
    ]) {
      S.b(n)
        .ext(
          [
            [-0.03, 0],
            [0.03, 0],
            [w, l * 0.6],
            [0, l],
            [-w, l * 0.6],
          ],
          0.05,
          { c: 0xffe2a0, c2: A, glow: 0.35, r: [1.5, 0, 0] },
        )
        .sph(0.09, { c: A, c2: A2 }, 8);
    }

    // halo: only half a wheel is left of each, and they do not turn the same way round
    S.b('halo');
    for (const [, s, { h }] of HALVES) {
      S.tor(0.86, 0.045, { c: A, c2: A2, glow: 0.3, r: [0, 0, s > 0 ? -1.57 : 1.57] }, 3.14, 20);
      for (let i = 0; i < 6; i++) {
        const a = s * ((i + 0.5) / 12) * TAU;
        S.ext(
          [
            [-0.05, 0],
            [0.05, 0],
            [0, i % 2 ? 0.3 : 0.55],
          ],
          0.04,
          { c: h, c2: A, glow: 0.6, p: [sin(a) * 0.86, cos(a) * 0.86, 0], r: [0, 0, -a] },
        );
      }
    }

    for (const [q, s, { c, c2, h }] of HALVES) {
      for (const [up, mid, hand, l1, l2, broad] of [
        ['arm' + q, 'fore' + q, 'w' + q, 0.44, 0.44, true],
        ['low' + q, 'elb' + q, 'v' + q, 0.4, 0.4, false],
      ]) {
        S.paint(W, W2)
          .b(up)
          .ball([0, 0, 0], 0.09)
          .cap3([0, 0, 0], [0, -l1, 0], 0.078, 0.056)
          .b(mid)
          .cap3([0, -0.02, 0], [0, -l2, 0], 0.062, 0.046)
          .skin({ cell: 0.042 });
        S.b(up)
          .ico(0.15, { c: broad ? A : c, c2: broad ? A2 : c2, p: [s * 0.03, 0.04, 0], s: [1, 0.7, 1] }, 1)
          .b(mid)
          .sph(0.075, { c: A }, 7)
          .tor(0.075, 0.025, { c: h, glow: 0.8, p: [0, -0.34, 0], r: [1.57, 0, 0] }, TAU, 10);
        clockHand(S, hand, { h, broad });
      }
      S.paint(W, W2)
        .b('leg' + q)
        .cap3([0, 0, 0], [0, -0.62, 0], 0.11, 0.07)
        .skin({ cell: 0.05 });
      S.b('toe' + q)
        .sph(0.09, { c: A }, 7)
        .ext(
          [
            [-0.03, 0],
            [0.03, 0],
            [0.1, -0.22],
            [0, -0.86],
            [-0.1, -0.22],
          ],
          0.05,
          { c: A, c2: h, p: [0, -0.02, 0] },
        );
    }
    S.rope(['rb1', 'rb2'], [0.12, -0.8, -0.25], [0.06, 0.09, 0.015], { c: FIRE_SIDE.c, c2: FIRE_SIDE.c2 }, 5, 5).rope(
      ['rb3', 'rb4'],
      [-0.12, -0.8, -0.25],
      [0.06, 0.09, 0.015],
      { c: ICE_SIDE.c, c2: ICE_SIDE.c2 },
      5,
      5,
    );
  },
  {
    outline: 0.032,
    springs: [
      { n: ['rb1', 'rb2'], tip: [0.12, -0.8, -0.25], k: 32, d: 4, g: 4 },
      { n: ['rb3', 'rb4'], tip: [-0.12, -0.8, -0.25], k: 32, d: 4, g: 4 },
    ],
  },
);
