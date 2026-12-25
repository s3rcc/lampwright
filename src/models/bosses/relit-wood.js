// The bosses of the Sunken Wood as they get up again: Harrow, Vesper.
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

// ================================================================ HARROW: what is left when the wicker has burned
const HINGE = [0.66, 0, 0.3]; // of the two doors of his chest, right one mirrored

FOES.harrowRelit = model(
  {
    hips: [null, 0, 2.35, 0],
    torso: ['hips', 0, 0.3, 0],
    chest: ['torso', 0, 0.95, 0.05],
    head: ['chest', 0, 1.2, 0.22],
    crown: ['head', 0, 0.55, 0],
    ember: ['chest', 0, 0, 0.06],
    doorL: ['chest', ...HINGE],
    doorR: ['chest', -HINGE[0], HINGE[1], HINGE[2]],
    armL: ['chest', 0.82, 0.7, 0],
    foreL: ['armL', 0.06, -1.2, 0],
    haL: ['foreL', 0, -1.2, 0.05],
    armR: ['chest', -0.82, 0.7, 0],
    foreR: ['armR', -0.06, -1.2, 0],
    scy: ['foreR', 0, -1.2, 0.05],
    legL: ['hips', 0.36, -0.05, 0],
    shL: ['legL', 0.06, -1.15, 0.12],
    legR: ['hips', -0.36, -0.05, 0],
    shR: ['legR', -0.06, -1.15, 0.12],
    a1: ['chest', 0.62, 0.8, -0.3],
    a2: ['a1', 0.25, -0.95, -0.5],
    a3: ['a2', 0.15, -0.95, -0.55],
    b1: ['chest', -0.62, 0.8, -0.3],
    b2: ['b1', -0.25, -0.95, -0.5],
    b3: ['b2', -0.15, -0.95, -0.55],
  },
  (S) => {
    const K = 0x3f3134;
    const K2 = 0x140c0e;
    const J = 0x2a2024;
    const A = 0xb0a49c;
    const A2 = 0x4a4044;
    const E = 0xff7a24;
    const stick = (bone, pts, r, r2 = r, c = K, c2 = K2) => S.b(bone).tube(pts, r, { c, c2 }, 7, r2);

    // the cage. Four staves in front hang on two hinges, the rest stand
    ringN(12, (a, i) => {
      const s = sin(a + 0.26);
      const c = cos(a + 0.26);
      const front = c > 0.45;
      const [hx, hy, hz] = front ? [Math.sign(s) * HINGE[0], HINGE[1], HINGE[2]] : [0, 0, 0];
      const p = [
        [s * 0.42, -0.95, c * 0.36],
        [s * 0.74, -0.45, c * 0.6],
        [s * 0.8, 0.15, c * 0.64],
        [s * 0.56, 0.68, c * 0.44],
        [s * 0.2, 0.92, c * 0.16 + 0.04],
      ].map(([x, y, z]) => [x - hx, y - hy, z - hz]);
      stick(front ? (s > 0 ? 'doorL' : 'doorR') : 'chest', p, 0.075, 0.05, i % 2 ? K : J);
    });
    for (const [y, r, d] of [
      [-0.62, 0.66, 0.05],
      [0.36, 0.75, 0.06],
    ]) {
      S.b('chest').tor(r, d, { c: A, c2: A2, p: [0, y, -0.04], r: [1.57, 0, 0], s: [1, 0.78, 1] }, TAU, 18);
    }
    for (const s of S2) {
      S.b(s > 0 ? 'doorL' : 'doorR')
        .tube(
          [
            [0.02 * s, -0.2, 0.02],
            [-0.24 * s, -0.22, 0.26],
            [-0.56 * s, -0.22, 0.34],
          ],
          0.055,
          { c: A, c2: A2 },
          6,
        )
        .sph(0.09, { c: E, glow: 1.6, p: [-0.56 * s, -0.22, 0.36] }, 6);
    }
    // the one ember, and the pole it sits on
    S.b('ember')
      .ico(0.4, { c: E, glow: 2.2, s: [0.9, 1.15, 0.9] }, 1)
      .ico(0.26, { c: 0xffc070, glow: 2.8, p: [0.02, 0.1, 0.16] }, 1);
    S.paint(K, K2)
      .b('hips')
      .ball([0, 0, 0], 0.36, { s: [1.15, 0.8, 0.85] })
      .b('torso')
      .cap3([0, -0.2, 0], [0, 0.5, 0], 0.2, 0.15)
      .cap3([0, 0.5, 0], [0, 0.95, -0.42], 0.15, 0.13)
      .b('chest')
      .cap3([0, -0.4, -0.42], [0, 0.75, -0.22], 0.13, 0.16)
      .ball([0.66, 0.72, 0], 0.24)
      .ball([-0.66, 0.72, 0], 0.24)
      .cap3([-0.66, 0.76, 0], [0.66, 0.76, 0], 0.15, 0.15)
      .cap3([0, 0.8, 0], [0, 1.15, 0.15], 0.13, 0.12)
      .skin({ cell: 0.085, rough: 0.12, freq: 5 });
    ringN(8, (a, i) =>
      S.b('hips').ext(
        [
          [-0.11, 0],
          [0.11, 0],
          [0.13, -0.6],
          [-0.02, -0.95 - (i % 3) * 0.22],
          [-0.12, -0.7],
        ],
        0.05,
        { c: i % 2 ? J : A, c2: i % 2 ? K2 : A2, p: [sin(a) * 0.36, 0.05, cos(a) * 0.3], r: [-0.2, a, 0] },
      ),
    );

    // a face burned down to the grain
    S.paint(K, K2)
      .b('head')
      .ball([0, 0.2, 0], 0.4, { s: [0.8, 1.2, 0.95] })
      .cap3([0, 0, 0.12], [0, -0.42, 0.24], 0.24, 0.1)
      .cut([0.17, 0.2, 0.46], [0.19, 0.22, 0.2], 0.14, 0.1, { k: 0.04, s: [1, 0.75, 1] })
      .cut([-0.17, 0.2, 0.46], [-0.19, 0.22, 0.2], 0.14, 0.1, { k: 0.04, s: [1, 0.75, 1] })
      .cut([0, -0.2, 0.5], [0, -0.34, 0.24], 0.09, 0.08, { k: 0.04 })
      .skin({ cell: 0.06, rough: 0.09, freq: 7 });
    for (const s of S2) S.b('head').sph(0.085, { c: E, glow: 3.4, p: [s * 0.17, 0.2, 0.29] }, 7);
    S.b('head').sph(0.07, { c: E, glow: 2, p: [0, -0.26, 0.28] }, 6);

    // the crown: coal, broken off all round, still hot where it sits
    S.b('crown')
      .tor(0.43, 0.13, { c: J, c2: K2, r: [1.5, 0, 0], s: [0.95, 1.05, 1] }, TAU, 14)
      .tor(0.45, 0.04, { c: E, glow: 2.2, p: [0, 0.1, 0], r: [1.5, 0, 0], s: [0.95, 1.05, 1] }, TAU, 16);
    ringN(11, (a, i) => {
      const h = [1.15, 0.6, 0.85][i % 3] + (cos(a) < -0.2 ? 0.25 : 0);
      S.ext(
        [
          [-0.13, -0.05],
          [0.13, -0.05],
          [0.15, h * 0.4],
          [0.05, h * 0.55],
          [0.06, h],
          [-0.07, h * 0.7],
          [-0.12, h * 0.45],
        ],
        0.13,
        { c: i % 2 ? K : J, c2: K2, p: [sin(a) * 0.44, 0.02, cos(a) * 0.46], r: [cos(a) * 0.3, a, -sin(a) * 0.3] },
      );
      if (!(i % 3)) S.sph(0.055, { c: E, glow: 2, p: [sin(a) * 0.52, 0.32, cos(a) * 0.54] }, 5);
    });

    // arms of charred poles. The left one ends in roots, the right one in what he was reaped with
    S.mir((q, s) => {
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        const x = sin(a);
        const z = cos(a);
        stick(
          'arm' + q,
          [
            [x * 0.12, 0.1, z * 0.12],
            [x * 0.17 + s * 0.04, -0.6, z * 0.17],
            [x * 0.09 + s * 0.06, -1.24, z * 0.09],
          ],
          0.085,
          0.07,
          i % 2 ? K : J,
        );
        stick(
          'fore' + q,
          [
            [x * 0.09, 0.05, z * 0.09],
            [x * 0.19, -0.6, z * 0.19 + 0.03],
            [x * 0.1, -1.24, z * 0.1 + 0.05],
          ],
          0.085,
          0.075,
          i % 2 ? J : K,
        );
      }
      S.b('arm' + q)
        .tor(0.2, 0.05, { c: A, c2: A2, p: [s * 0.03, -0.55, 0], r: [1.57, 0, 0] }, TAU, 12)
        .b('fore' + q)
        .tor(0.22, 0.05, { c: A, c2: A2, p: [0, -0.9, 0.04], r: [1.57, 0, 0] }, TAU, 12)
        .sph(0.1, { c: E, glow: 1.7, p: [0, -0.5, 0.14] }, 6);
      S.paint(K, K2)
        .b('leg' + q)
        .ball([0, 0, 0], 0.25)
        .cap3([0, 0, 0], [s * 0.06, -1.15, 0.12], 0.23, 0.14)
        .b('sh' + q)
        .cap3([0, 0, 0], [0, -1.02, -0.08], 0.15, 0.13)
        .cap3([0, -1.05, -0.08], [0, -1.08, 0.3], 0.13, 0.08)
        .skin({ cell: 0.085, rough: 0.12, freq: 5 });
      S.b('sh' + q)
        .tor(0.18, 0.045, { c: A, c2: A2, p: [0, -0.4, -0.03], r: [1.57, 0, 0] }, TAU, 12)
        .cone(0.1, 0.45, { c: J, c2: K2, p: [0, 0.05, 0.2], r: [1.1, 0, 0] }, 5);
      for (const k of [-0.16, 0.16]) {
        stick(
          'sh' + q,
          [
            [k * 0.4, -1.06, 0.15],
            [k * 1.6, -1.08, 0.42],
            [k * 2, -1.12, 0.62],
          ],
          0.08,
          0.02,
          J,
        );
      }
    });
    for (let i = 0; i < 4; i++) {
      const k = (i - 1.5) * 0.12;
      stick(
        'haL',
        [
          [k, 0.05, 0.02],
          [k * 2, -0.45, 0.1],
          [k * 1.8, -0.95, 0.42],
        ],
        0.075,
        0.015,
        i % 2 ? K : J,
      );
    }
    const blade = [
      [-0.2, 0.25],
      [0.12, 0.2],
      [0.3, -0.45],
      [0.85, -1.2],
      [1.75, -1.7],
      [2.45, -1.75],
      [1.55, -1.98],
      [0.6, -1.75],
      [0.02, -1.05],
      [-0.22, -0.3],
    ];
    S.b('scy')
      .ext(blade, 0.11, { c: 0x8e8488, c2: K2, p: [0, 0, 0.05], r: [0, -1.57, 0] }, 0.02)
      .ico(0.24, { c: J, c2: K2, p: [0, 0.02, 0.04] }, 1);
    // the edge is still hot
    S.tube(
      [
        [0, -0.42, 0.33],
        [0, -1.14, 0.88],
        [0, -1.62, 1.72],
        [0, -1.75, 2.4],
      ],
      0.045,
      { c: E, glow: 2.2 },
      9,
      0.02,
    );

    // ash that has not yet noticed there is nothing under it
    for (const [n, s] of [
      ['a', 1],
      ['b', -1],
    ]) {
      const names = [n + '1', n + '2', n + '3'];
      S.rope(names, [s * 0.1, -0.7, -0.5], [0.1, 0.13, 0.09, 0.02], { c: A2, c2: K2 }, 4, 5);
      names.forEach((b, i) => {
        const w = 0.42 - i * 0.05;
        const H = 1.15 - i * 0.1;
        for (let j = 0; j < 3; j++) {
          S.b(b).ext(
            [
              [-w * 0.5, 0.08],
              [w * 0.5, 0.05],
              [w * 0.62, -H * 0.6],
              [w * 0.15, -H * (0.8 + (j % 2) * 0.35)],
              [-w * 0.2, -H * 0.62],
              [-w * 0.55, -H * (1.05 - (j % 2) * 0.2)],
            ],
            0.05,
            {
              c: (i + j) % 3 ? A : 0x7a6e70,
              c2: A2,
              p: [s * (j - 1) * 0.36, 0, -0.03 * j],
              r: [0.48, s * 0.2, s * (0.16 + (j - 1) * 0.14)],
            },
          );
        }
        S.sph(0.05, { c: E, glow: 1.8, p: [s * 0.2, -H * 0.5, -0.28] }, 5);
      });
    }
  },
  {
    outline: 0.05,
    legs: [
      leg('legL', 'shL', [0, -1.12, -0.08], [0.5, 0.2], [0.1, 0, 1], 0),
      leg('legR', 'shR', [0, -1.12, -0.08], [-0.5, -0.1], [-0.1, 0, 1], 1),
    ],
    springs: [
      { n: ['a1', 'a2', 'a3'], tip: [0.15, -0.8, -0.5], k: 34, d: 4.5, g: 3 },
      { n: ['b1', 'b2', 'b3'], tip: [-0.15, -0.8, -0.5], k: 34, d: 4.5, g: 3 },
    ],
  },
);

// ================================================================ VESPER: nobody ever answered, so she has come to ask
/** three pairs of arms from the top down: how far out, high and back the shoulder sits, upper arm, forearm */
const VESPER_ARMS = [
  ['a', 0.5, 0.55, 0.02, 1.3, 1.3],
  ['b', 0.47, 0.22, -0.08, 1.25, 1.25],
  ['c', 0.4, -0.12, -0.14, 1.15, 1.2],
];
const VESPER_HAIR = [
  ['h', 0.02, 0.42, -0.16, [0, 0.95, -0.42]],
  ['i', 0.24, 0.32, -0.12, [0.42, 0.85, -0.25]],
  ['j', -0.24, 0.32, -0.12, [-0.42, 0.85, -0.25]],
  ['l', 0.05, 0.2, -0.28, [0.08, 0.7, -0.75]],
];

FOES.vesperRelit = model(
  {
    hips: [null, 0, 2.62, 0],
    spine: ['hips', 0, 0.45, 0],
    chest: ['spine', 0, 0.85, 0.02],
    neck: ['chest', 0, 0.72, 0.03],
    head: ['neck', 0, 0.42, 0.1],
    ...Object.fromEntries(
      VESPER_ARMS.flatMap(([n, x, y, z, u, f]) =>
        [
          ['L', 1],
          ['R', -1],
        ].flatMap(([q, s]) => [
          [n + q, ['chest', s * x, y, z]],
          [n + 'f' + q, [n + q, 0, -u, 0]],
          [n + 'c' + q, [n + 'f' + q, 0, -f, 0.04]],
        ]),
      ),
    ),
    legL: ['hips', 0.24, -0.1, 0],
    shL: ['legL', 0.05, -1.22, 0.12],
    legR: ['hips', -0.24, -0.1, 0],
    shR: ['legR', -0.05, -1.22, 0.12],
    ...Object.fromEntries(
      VESPER_HAIR.flatMap(([n, x, y, z, d]) => [
        [n + '1', ['head', x, y, z]],
        [n + '2', [n + '1', ...d]],
        [n + '3', [n + '2', ...d]],
      ]),
    ),
    k0: ['hips', 0, 0, 0.26],
    k1: ['hips', 0.3, 0, -0.08],
    k2: ['hips', 0, 0, -0.26],
    k3: ['hips', -0.3, 0, -0.08],
  },
  (S) => {
    const K = 0x2a2230;
    const K2 = 0x08050c;
    const P = 0xe2e6dc;
    const P2 = 0x5f7480;
    const X = 0xf2e4c2; // wax
    const X2 = 0x9a7a4c;
    const A = 0xd8b060;
    const A2 = 0x5a3c1c;
    const E = 0xffc860;
    const H = 0x74bdb2;
    const H2 = 0x16343c;

    // what the stone was poured round: skin over bone, black as a wick
    S.paint(K, K2)
      .b('hips')
      .ball([0, 0.02, 0], 0.3, { s: [1.15, 0.85, 0.85] })
      .b('spine')
      .cap3([0, -0.3, 0], [0, 0.55, 0.02], 0.17, 0.2, { s: [1.1, 1, 0.85] })
      .b('chest')
      .ball([0, 0.18, 0.02], 0.42, { s: [1.08, 1.25, 0.74], k: 0.2 })
      .cap3([-0.48, 0.55, 0], [0.48, 0.55, 0], 0.15, 0.15)
      .cap3([-0.4, 0.2, -0.08], [0.4, 0.2, -0.08], 0.15, 0.15)
      .cap3([-0.32, -0.12, -0.12], [0.32, -0.12, -0.12], 0.14, 0.14)
      .b('neck')
      .cap3([0, -0.1, 0], [0, 0.4, 0.08], 0.12, 0.1)
      .skin({ cell: 0.075, rough: 0.05, freq: 6 });
    for (const s of S2) {
      for (let i = 0; i < 5; i++) {
        S.b('chest').tube(
          [
            [s * 0.06, 0.44 - i * 0.15, 0.32 - i * 0.012],
            [s * 0.3, 0.42 - i * 0.16, 0.27],
            [s * 0.42, 0.52 - i * 0.16, 0.02],
          ],
          0.032,
          { c: 0x5a4c60, c2: K2 },
          6,
          0.016,
        );
      }
    }
    // some of the stone is still on her
    const shell = (bone, p, r, w, h) =>
      S.b(bone).ext(
        [
          [-w, h * 0.35],
          [-w * 0.3, h],
          [w * 0.7, h * 0.75],
          [w, -h * 0.1],
          [w * 0.35, -h],
          [-w * 0.75, -h * 0.55],
        ],
        0.07,
        { c: P, c2: P2, p, r },
        0.015,
      );
    shell('chest', [0.5, 0.72, 0.05], [-0.5, 0.35, -0.55], 0.27, 0.26);
    shell('chest', [-0.18, 0.5, 0.34], [-0.15, -0.25, 0.2], 0.2, 0.22);
    shell('hips', [-0.26, 0.05, 0.22], [0.1, -0.6, 0.1], 0.2, 0.26);
    shell('hips', [0.3, 0, 0.12], [0.1, 0.9, 0], 0.17, 0.3);
    // a third of the great wheel hangs on her back
    S.b('chest')
      .tor(1.0, 0.055, { c: A, c2: A2, p: [0, 0.75, -0.42], r: [0.12, 0, 0.55] }, 2.5, 18)
      .tor(0.72, 0.032, { c: A, c2: A2, p: [0, 0.75, -0.42], r: [0.12, 0, 0.75] }, 1.9, 14);
    for (let i = 0; i < 6; i++) {
      const a = 0.62 + i * 0.46;
      S.box(0.04, 0.32, 0.035, {
        c: A,
        c2: A2,
        p: [cos(a) * 0.86, 0.75 + sin(a) * 0.86, -0.42 + sin(a) * 0.1],
        r: [0, 0, a - 1.57],
      });
    }

    // the face behind the mask, and wax over it
    S.paint(K, K2)
      .b('head')
      .ball([0, 0.16, 0.0], 0.29, { s: [0.84, 1.25, 0.98] })
      .cap3([0, 0.02, 0.14], [0, -0.2, 0.2], 0.17, 0.08)
      .cut([0.11, 0.14, 0.34], [0.12, 0.14, 0.2], 0.09, 0.07, { k: 0.04, s: [0.9, 1.35, 1] })
      .cut([-0.11, 0.14, 0.34], [-0.12, 0.14, 0.2], 0.09, 0.07, { k: 0.04, s: [0.9, 1.35, 1] })
      .cut([0, -0.12, 0.36], [0, -0.1, 0.2], 0.075, 0.06, { k: 0.04, s: [0.8, 1.9, 1] })
      .skin({ cell: 0.05, rough: 0.02, freq: 8 });
    S.b('head').ext(
      [
        [0.02, 0.42],
        [0.24, 0.3],
        [0.27, 0.02],
        [0.17, -0.22],
        [0.06, -0.3],
        [0.1, -0.05],
        [0.03, 0.08],
      ],
      0.05,
      { c: P, c2: P2, p: [0, 0.14, 0.25], r: [-0.08, 0.35, 0] },
      0.012,
    );
    for (const s of S2) S.b('head').sph(0.05, { c: E, glow: 3.4, p: [s * 0.115, 0.14, 0.22], s: [0.8, 1.3, 0.7] }, 6);
    S.b('head').sph(0.045, { c: E, glow: 1.4, p: [0, -0.12, 0.2], s: [0.7, 1.8, 0.6] }, 6);
    S.paint(X, X2)
      .b('head')
      .ball([0, 0.42, 0], 0.27, { s: [1, 0.55, 1] })
      .cap3([-0.16, 0.42, 0.17], [-0.2, -0.02, 0.22], 0.07, 0.035)
      .cap3([0.04, 0.42, 0.24], [0.03, 0.22, 0.29], 0.06, 0.035)
      .cap3([-0.27, 0.38, -0.02], [-0.3, -0.1, 0.02], 0.07, 0.03)
      .cap3([0.27, 0.38, 0.02], [0.29, 0.05, 0.05], 0.07, 0.035)
      .skin({ cell: 0.055, rough: 0.02, freq: 7 });
    ringN(7, (a, i) => {
      const h = [0.42, 0.22, 0.34, 0.16, 0.38, 0.2, 0.3][i];
      const p = [sin(a) * 0.2, 0.5 + h / 2, cos(a) * 0.2];
      S.b('head')
        .cyl(0.045, 0.065, h, { c: X, c2: X2, p, r: [cos(a) * 0.16, 0, -sin(a) * 0.16] }, 6)
        .cone(0.03, 0.12, { c: E, glow: 2.4, p: [sin(a) * 0.235, 0.55 + h, cos(a) * 0.235] }, 5);
    });
    // hair that never noticed the water has gone
    VESPER_HAIR.forEach(([n, , , , d], i) => {
      const names = [n + '1', n + '2', n + '3'];
      S.rope(names, d, i === 3 ? [0.13, 0.17, 0.12, 0.02] : [0.1, 0.14, 0.1, 0.015], { c: H, c2: H2 }, 4, 6);
      names.forEach((b, j) => {
        for (const s of S2) {
          const w = 0.12 - j * 0.02;
          S.b(b).tube(
            [
              [s * w * 0.5, -0.05, 0],
              [s * w * 1.7 + d[0] * 0.4, d[1] * 0.5, d[2] * 0.4 + s * 0.06],
              [s * w * 1.2 + d[0] * 1.1, d[1] * 1.15, d[2] * 1.1],
            ],
            0.045,
            { c: j ? H : H2, c2: H2 },
            6,
            0.008,
          );
        }
      });
    });

    // six arms, and in every hand a light as long as a sword
    VESPER_ARMS.forEach(([n, , , , u, f], k) => {
      const w = 1 - k * 0.1;
      S.mir((q, s) => {
        S.paint(K, K2)
          .b(n + q)
          .ball([0, 0, 0], 0.13 * w)
          .cap3([0, 0, 0], [0, -u, 0], 0.1 * w, 0.075 * w)
          .b(n + 'f' + q)
          .ball([0, 0, 0], 0.095 * w)
          .cap3([0, 0, 0], [0, -f, 0.04], 0.085 * w, 0.055)
          .ball([0, -f, 0.04], 0.1, { s: [1, 1.1, 0.9] })
          .skin({ cell: 0.06, rough: 0.02 });
        S.b(n + q).cone(
          0.17 * w,
          u * 0.5,
          { c: P, c2: P2, p: [0, -u * 0.24, 0], r: [0.05, k * 1.3, s * 0.05], s: [1, 1, 0.9] },
          6,
        );
        S.b(n + 'f' + q).tor(0.09, 0.03, { c: X, c2: X2, p: [0, -f * 0.7, 0.03], r: [1.57, 0, 0] }, TAU, 9);
        // the stick for a hilt, the pan for a guard, the flame for a point
        S.b(n + 'c' + q)
          .cyl(0.045, 0.045, 0.62, { c: A, c2: A2, p: [0, 0, -0.05], r: [1.57, 0, 0] }, 6)
          .oct(0.09, { c: A, c2: A2, p: [0, 0, -0.42] })
          .cyl(0.25, 0.14, 0.09, { c: A, c2: A2, p: [0, 0, 0.3], r: [1.57, 0, 0] }, 10)
          .cyl(0.055, 0.125, 2.3, { c: X, c2: X2, p: [0, 0, 1.45], r: [1.57, 0, 0] }, 8)
          .cyl(0.014, 0.014, 0.12, { c: K2, p: [0, 0, 2.64], r: [1.57, 0, 0] }, 4)
          .sph(0.05, { c: E, glow: 1.8, p: [0, 0, 2.62] }, 5);
        for (let i = 0; i < 4; i++) {
          const a = i * 2.1 + k + s;
          const z = 0.62 + i * 0.4;
          S.tube(
            [
              [sin(a) * 0.1, cos(a) * 0.1, z + 0.3],
              [sin(a) * 0.135, cos(a) * 0.135, z],
              [sin(a) * 0.12, cos(a) * 0.12, z - 0.18],
            ],
            0.03,
            { c: X, c2: X2 },
            4,
            0.02,
          );
        }
      });
    });

    // legs nobody had ever seen, and what is left of the habit
    S.mir((q, s) => {
      S.paint(K, K2)
        .b('leg' + q)
        .ball([0, 0, 0], 0.17)
        .cap3([0, 0, 0], [s * 0.05, -1.2, 0.12], 0.15, 0.09)
        .b('sh' + q)
        .cap3([0, 0, 0], [0, -1.12, -0.12], 0.095, 0.06)
        .cap3([0, -1.16, -0.1], [0, -1.22, 0.3], 0.065, 0.035)
        .skin({ cell: 0.06, rough: 0.02 });
      shell('leg' + q, [s * 0.08, -0.45, 0.13], [0.1, s * 0.5, s * 0.2], 0.13, 0.28);
    });
    ringN(4, (a, i) => {
      for (let j = -1; j < 2; j++) {
        const w = 0.17;
        const l = 1.5 - Math.abs(j) * 0.35 + (i % 2) * 0.25;
        S.b('k' + i).ext(
          [
            [-w * 0.7, 0.12],
            [w * 0.7, 0.12],
            [w * 1.15, -l * 0.6],
            [w * 0.5, -l],
            [w * 0.1, -l * 0.72],
            [-w * 0.5, -l * 1.12],
            [-w * 1.1, -l * 0.55],
          ],
          0.04,
          {
            c: j ? 0x33505a : 0x26404a,
            c2: 0x0a161c,
            p: [j * 0.22 * cos(a) * 1, 0, -j * 0.22 * sin(a)],
            r: [-0.16, a + j * 0.25, 0],
          },
        );
      }
    });
    S.b('hips').tor(0.33, 0.05, { c: A, c2: A2, p: [0, 0.1, 0], r: [1.5, 0, 0.12], s: [1.05, 0.85, 1] }, TAU, 16);
  },
  {
    outline: 0.045,
    legs: [
      leg('legL', 'shL', [0, -1.18, -0.1], [0.32, 0.2], [0.1, 0, 1], 0),
      leg('legR', 'shR', [0, -1.18, -0.1], [-0.32, -0.1], [-0.1, 0, 1], 1),
    ],
    springs: [
      ...VESPER_HAIR.map(([n, , , , d]) => ({ n: [n + '1', n + '2', n + '3'], tip: d, k: 22, d: 3.2, g: -5 })),
      ...[0, 1, 2, 3].map((i) => ({
        n: ['k' + i],
        tip: [sin((i / 4) * TAU) * 0.35, -1.3, cos((i / 4) * TAU) * 0.35],
        k: 34,
        d: 5,
        g: 3,
      })),
    ],
  },
);
