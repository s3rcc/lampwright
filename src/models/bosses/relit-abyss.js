// The bosses of the Tidal Abyss as they get up again: Orrhal, Vael, Holm, Ormgrath, Ysmere, Ygrith.
import { model } from '../../render/sculpt.js';
import { FOES } from '../foes.js';
import { TAU } from '../../core/utils.js';
import { SL, SPINE } from './abyss.js';

const S2 = [-1, 1];
const sin = Math.sin;
const cos = Math.cos;

const ringN = (n, f) => {
  for (let i = 0; i < n; i++) f((i / n) * TAU, i);
};

const leg = (a, b, end, home, pole, grp, o = {}) => ({ a, b, end, home, pole, grp, y: 0.1, ...o });

// ================================================================ ORRHAL: the water that wore a king
FOES.orrhalRelit = model(
  {
    hips: [null, 0, 2.3, 0],
    spine: ['hips', 0, 0.55, 0],
    chest: ['spine', 0, 1.0, 0.05],
    head: ['chest', 0, 1.3, 0.3],
    g1: ['hips', 0, -0.6, 0],
    g2: ['hips', 0, -1.25, 0],
    g3: ['hips', 0, -1.9, 0],
    armL: ['chest', 1.05, 0.7, 0],
    foreL: ['armL', 0.05, -1.6, 0],
    haL: ['foreL', 0, -1.6, 0.05],
    armR: ['chest', -1.05, 0.7, 0],
    foreR: ['armR', -0.05, -1.6, 0],
    wpn: ['foreR', 0, -1.6, 0.05],
    v1: ['chest', 0, -0.2, -0.75],
    v2: ['v1', 0, 1.5, -0.55],
    v3: ['v2', 0, 1.35, 0.35],
    v4: ['v3', 0, 0.7, 0.95],
    b1: ['head', 0, -0.25, 0.3],
    b2: ['b1', 0, -0.7, 0.08],
    d1: ['foreL', 0, -0.5, -0.1],
    d2: ['d1', 0, -0.7, -0.15],
    e1: ['foreR', 0, -0.5, -0.1],
    e2: ['e1', 0, -0.7, -0.15],
  },
  (S) => {
    const K = 0x1a2c5c;
    const K2 = 0x03050f;
    const A = 0xe8b860;
    const A2 = 0x5a3418;
    const C = 0x8af0ff;
    const F = 0xd4ecff;
    const F2 = 0x4a86c0;

    // he stands on nothing but his own weight, going round
    S.paint(K, K2).b('hips').ball([0, 0, 0], 0.75, { k: 0.35 });
    ringN(8, (a) => {
      const s = sin(a);
      const c = cos(a);
      const s1 = sin(a + 0.7);
      const c1 = cos(a + 0.7);
      S.b('hips')
        .cap3([s * 0.35, 0.1, c * 0.35], [s1 * 0.85, -1.1, c1 * 0.85], 0.42, 0.5, { k: 0.22 })
        .cap3([s1 * 0.85, -1.1, c1 * 0.85], [sin(a + 1.4) * 1.6, -2.05, cos(a + 1.4) * 1.6], 0.5, 0.32, { k: 0.2 });
    });
    S.skin({ cell: 0.17, rough: 0.12, freq: 2.2, soft: 0.25 });
    [
      ['g1', 1.02, 0.12],
      ['g2', 1.5, -0.1],
      ['g3', 2.05, 0.06],
    ].forEach(([b, r, tilt], k) => {
      S.b(b).tor(r, 0.09, { c: F, c2: F2, r: [1.57 + tilt, 0, 0] }, TAU, 26);
      ringN(9 + k * 2, (a, i) => {
        if (i % 3 === 2) return;
        S.b(b).tube(
          [
            [sin(a) * r, 0, cos(a) * r],
            [sin(a + 0.12) * (r + 0.2), 0.16, cos(a + 0.12) * (r + 0.2)],
            [sin(a + 0.3) * (r + 0.26), 0.34, cos(a + 0.3) * (r + 0.26)],
            [sin(a + 0.42) * (r + 0.1), 0.3, cos(a + 0.42) * (r + 0.1)],
          ],
          0.09,
          { c: F, c2: F2 },
          6,
          0.02,
        );
      });
    });

    // a body with a hole in it, the shape of what was taken
    S.paint(K, K2)
      .b('spine')
      .cap3([0, -0.6, 0], [0, 0.75, 0], 0.6, 0.62, { s: [1.05, 1, 0.8], k: 0.35 })
      .b('chest')
      .ball([0, 0.35, -0.1], 0.95, { s: [1.2, 0.98, 0.72], k: 0.35 })
      .ball([0.8, 0.65, 0], 0.46, { k: 0.3 })
      .ball([-0.8, 0.65, 0], 0.46, { k: 0.3 })
      .cap3([0, 0.9, 0.05], [0, 1.3, 0.25], 0.34, 0.27)
      .cut([0, 0.05, 1.2], [0, 0.05, 0.2], 0.62, 0.52, { k: 0.08 })
      .skin({ cell: 0.13, rough: 0.09, freq: 2.4 });
    S.b('chest').sph(0.5, { c: 0x02040c, p: [0, 0.05, 0.05], s: [1, 1, 0.5] }, 10);
    for (const s of S2) {
      for (let i = 0; i < 4; i++) {
        // the ribs were a cage; he has bent them open himself
        S.b('chest').tube(
          [
            [s * 0.62, 0.62 - i * 0.36, 0.62],
            [s * (0.78 + i * 0.03), 0.66 - i * 0.38, 0.98],
            [s * (0.7 + (i % 2) * 0.22), 0.72 - i * 0.42, 1.4],
          ],
          0.075,
          { c: A, c2: A2 },
          6,
          0.025,
        );
      }
    }
    S.b('chest').tor(0.6, 0.06, { c: C, glow: 1.3, p: [0, 0.05, 0.62] }, TAU, 22);

    // the face has gone; two lights and the crown are left
    S.paint(K, K2)
      .b('head')
      .ball([0, 0.3, 0.02], 0.46, { s: [0.86, 1.15, 0.98] })
      .cap3([0, 0.02, 0.18], [0, -0.18, 0.25], 0.3, 0.2)
      .cap3([-0.24, 0.42, 0.38], [0.24, 0.42, 0.38], 0.1, 0.1)
      .cut([0.18, 0.26, 0.6], [0.19, 0.26, 0.38], 0.13, 0.11, { k: 0.05 })
      .cut([-0.18, 0.26, 0.6], [-0.19, 0.26, 0.38], 0.13, 0.11, { k: 0.05 })
      .skin({ cell: 0.08, rough: 0.05, freq: 4 });
    for (const s of S2) S.b('head').sph(0.1, { c: C, glow: 3.6, p: [s * 0.18, 0.26, 0.4] }, 7);
    S.b('head').tor(0.47, 0.1, { c: A, c2: A2, p: [0, 0.62, 0], r: [1.4, 0, 0.12] }, TAU, 20);
    ringN(9, (a, i) => {
      const h = i === 0 ? 1.3 : i % 2 ? 0.6 : 0.95;
      S.ext(
        [
          [-0.1, 0],
          [0.1, 0],
          [0.14, h * 0.45],
          [0, h],
          [-0.14, h * 0.45],
        ],
        0.08,
        {
          c: A,
          c2: A2,
          p: [sin(a) * 0.47, 0.64 - sin(a) * 0.06, cos(a) * 0.47],
          r: [cos(a) * 0.22, a, -sin(a) * 0.22 + 0.1],
        },
        0.01,
      );
    });
    S.rope(['b1', 'b2'], [0, -1.0, 0.1], [0.2, 0.26, 0.18, 0.04], { c: F, c2: F2 }, 5, 7);

    // arms as long as a tide, and foam where the hands are
    S.mir((q, s) => {
      S.paint(K, K2)
        .b('arm' + q)
        .ball([0, 0, 0], 0.4)
        .cap3([0, -0.1, 0], [s * 0.05, -1.55, 0], 0.32, 0.22)
        .b('fore' + q)
        .cap3([0, 0, 0], [0, -1.45, 0.04], 0.23, 0.3)
        .ball([0, -1.6, 0.06], 0.34, { s: [1.1, 1, 0.75] })
        .skin({ cell: 0.12, rough: 0.09, freq: 3 });
      for (let i = 0; i < 4; i++) {
        const k = (i - 1.5) * 0.18;
        const pts = [
          [k, -1.72, 0.08],
          [k * 1.8, -2.15, 0.2],
          [k * 1.7, -2.45, 0.55],
        ];
        S.b('fore' + q).tube(pts, 0.12, { c: K, c2: K2 }, 6, 0.03);
        S.sph(0.07, { c: F, c2: F2, p: pts[2] }, 5);
      }
      S.b('fore' + q)
        .tor(0.33, 0.07, { c: F, c2: F2, p: [0, -1.1, 0.03], r: [1.4, 0, 0.2] }, TAU, 14)
        .b('arm' + q)
        .tor(0.36, 0.08, { c: A, c2: A2, p: [s * 0.03, -0.62, 0], r: [1.57, 0, s * 0.15] }, TAU, 16);
      const names = s > 0 ? ['d1', 'd2'] : ['e1', 'e2'];
      S.rope(names, [0, -0.6, -0.1], [0.2, 0.15, 0.09, 0.02], { c: K, c2: F2 }, 4, 6);
    });

    // the wave behind him, always about to come down
    const rows = [
      ['v1', -0.7, 0.05, 0.95],
      ['v1', 0.5, -0.35, 1.45],
      ['v2', 0.0, 0.0, 1.8],
      ['v2', 0.8, 0.0, 2.05],
      ['v3', 0.1, 0.1, 2.1],
      ['v3', 0.6, 0.55, 1.95],
      ['v4', 0.0, 0.25, 1.7],
      ['v4', -0.35, 0.8, 1.4],
    ];
    S.web(
      rows.map(([b, y, z, w]) =>
        Array.from({ length: 9 }, (_, j) => {
          const k = (j / 8 - 0.5) * 2;
          return [b, [k * w, y - k * k * 0.25, z + k * k * w * 0.38]];
        }),
      ),
      { c: 0x16264e, c2: 0x070c22, t: 0.09 },
    );
    for (let j = 0; j < 9; j++) {
      const k = (j / 8 - 0.5) * 2;
      const w = 1.4;
      const x = k * w;
      const y = -0.35 - k * k * 0.25;
      const z = 0.8 + k * k * w * 0.38;
      S.b('v4').tube(
        [
          [x, y + 0.1, z - 0.1],
          [x * 1.05, y - 0.05, z + 0.3],
          [x * 1.1, y - 0.5 - (j % 2) * 0.25, z + 0.4],
          [x * 1.05, y - 0.8 - (j % 2) * 0.3, z + 0.2],
        ],
        0.17,
        { c: F, c2: F2 },
        7,
        0.03,
      );
    }
    for (const s of S2) {
      // foam up both edges
      for (const [b, y, z, w] of rows.slice(1, 7)) {
        S.b(b).ico(0.2, { c: F, c2: F2, p: [s * w, y - 0.25, z + w * 0.38], s: [0.8, 1.5, 0.8] }, 1);
      }
    }

    // the trident has gone green
    S.b('wpn')
      .cyl(0.1, 0.1, 6.6, { c: 0x5a8a78, c2: 0x1c3430, p: [0, 0, 0.7], r: [1.57, 0, 0] }, 8)
      .box(1.7, 0.18, 0.22, { c: 0x5a8a78, c2: 0x1c3430, p: [0, 0, 3.9] })
      .oct(0.3, { c: C, glow: 2.2, p: [0, 0, 3.9] });
    for (const x of [-0.76, 0, 0.76]) {
      const l = x ? 0 : 0.5;
      S.ext(
        [
          [-0.12, 0],
          [0.12, 0],
          [0.15, 1.1 + l],
          [0.36, 0.9 + l],
          [0, 1.85 + l],
          [-0.36, 0.9 + l],
          [-0.15, 1.1 + l],
        ],
        0.12,
        { c: 0xb8dcf0, c2: 0x2f5f98, p: [x, 0, 3.9], r: [1.57, 0, 0] },
        0.015,
      );
    }
  },
  {
    outline: 0.06,
    springs: [
      { n: ['b1', 'b2'], tip: [0, -1, 0.1], k: 30, d: 4, g: 4 },
      { n: ['d1', 'd2'], tip: [0, -0.6, -0.1], k: 26, d: 3.5, g: 6 },
      { n: ['e1', 'e2'], tip: [0, -0.6, -0.1], k: 26, d: 3.5, g: 6 },
    ],
  },
);

// ================================================================ VAEL: a star that fell once more, this time inward
const VAEL_ARMS = 6;
/** how long the pieces of an arm are: from the middle to the shoulder, to the elbow, to the wrist */
const REACH = [1.15, 2.4, 2.5];

FOES.vaelRelit = model(
  {
    core: [null, 0, 3.5, 0],
    head: ['core', 0, -0.05, 0.86],
    jaw: ['head', 0, -0.2, 0.02],
    edge: [null, 0, 3.5, 0], // turned to the camera by its pose, whichever way the body looks
    ring: ['core', 0, 0, 0],
    ...Object.fromEntries(
      Array.from({ length: VAEL_ARMS }, (_, i) => [
        ['o' + i, ['core', 0, 0, 0]],
        ['u' + i, ['o' + i, 0, 0, REACH[0]]],
        ['f' + i, ['u' + i, 0, 0, REACH[1]]],
        ['g' + i, ['f' + i, 0, 0, REACH[2]]],
      ]).flat(),
    ),
  },
  (S) => {
    const N = 0x3a3468;
    const N2 = 0x07050f;
    const W = 0xeef0ff;
    const V = 0x9a86e8;
    const V2 = 0x1c1240;
    const B = 0xe9e4f2;
    const B2 = 0x4a4462;

    // nothing at all, and the last light going round it
    S.b('core').ico(0.98, { c: 0x020106, c2: 0x000000 }, 3);
    S.b('edge')
      .tor(1.24, 0.055, { c: W, c2: W, glow: 2.4 }, TAU, 48)
      .tor(1.42, 0.02, { c: V, c2: V, glow: 1.2 }, TAU, 40);
    // seven points it used to have. They are black now
    ringN(7, (a, i) => {
      const h = [1.35, 0.85, 1.05, 0.55, 0.75, 1.1, 0.8][i];
      const out = 1.3 + h / 2;
      S.b('edge')
        .cone(
          0.2,
          h,
          { c: 0x100c22, c2: 0x000000, p: [sin(a) * out, cos(a) * out, -0.12], r: [0, 0, -a], s: [1, 1, 0.4] },
          4,
        )
        .box(0.028, h * 0.8, 0.03, {
          c: W,
          c2: V,
          glow: 1.3,
          p: [sin(a) * (out - 0.02), cos(a) * (out - 0.02), 0.0],
          r: [0, 0, -a],
        });
    });
    // what is going round and has not fallen in yet
    ringN(11, (a, i) => {
      const r = 1.72 + (i % 3) * 0.14;
      S.b('ring').ico(0.07 + (i % 4) * 0.045, {
        c: i % 3 ? N : V,
        c2: N2,
        glow: i % 3 ? 0 : 0.6,
        p: [sin(a) * r, sin(a * 2) * 0.1, cos(a) * r],
        r: [i, i * 2, 0],
        s: [1.5, 0.7, 0.9],
      });
    });

    // the skull. It is the only thing that did not go in
    S.paint(B, B2)
      .b('head')
      .ball([0, 0.2, 0.02], 0.42, { s: [0.9, 1.05, 0.95] })
      .cap3([0, 0.02, 0.18], [0, -0.16, 0.26], 0.24, 0.17)
      .cap3([-0.27, 0, 0.14], [0.27, 0, 0.14], 0.1, 0.1)
      .cut([0.17, 0.12, 0.5], [0.17, 0.11, 0.2], 0.145, 0.12, { k: 0.04, s: [0.95, 1.25, 1] })
      .cut([-0.17, 0.12, 0.5], [-0.17, 0.11, 0.2], 0.145, 0.12, { k: 0.04, s: [0.95, 1.25, 1] })
      .cut([0, -0.06, 0.56], [0, -0.04, 0.32], 0.055, 0.04, { k: 0.02, s: [0.9, 1.6, 1] })
      .skin({ cell: 0.06, rough: 0.025, freq: 6 });
    S.paint(B, B2)
      .b('jaw')
      .cap3([0.2, 0.06, 0.06], [0.08, -0.2, 0.32], 0.07, 0.08)
      .cap3([-0.2, 0.06, 0.06], [-0.08, -0.2, 0.32], 0.07, 0.08)
      .cap3([-0.08, -0.2, 0.33], [0.08, -0.2, 0.33], 0.08, 0.08)
      .skin({ cell: 0.055, rough: 0.02 });
    for (const s of S2) S.b('head').sph(0.06, { c: W, glow: 3.4, p: [s * 0.17, 0.12, 0.3] }, 6);
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.07;
      S.b('head').box(0.045, 0.1, 0.05, { c: B, c2: B2, p: [x, -0.28, 0.4 - x * x * 1.5] });
      S.b('jaw').box(0.045, 0.09, 0.05, { c: B, c2: B2, p: [x, -0.1, 0.39 - x * x * 1.5] });
    }
    // a crack from the brow back, white inside
    S.b('head').tube(
      [
        [0.05, 0.36, 0.4],
        [-0.03, 0.5, 0.27],
        [0.08, 0.61, 0.08],
        [0.0, 0.62, -0.15],
      ],
      0.028,
      { c: W, glow: 1.7 },
      8,
      0.01,
    );

    // six arms on nothing, long enough for the whole hall
    for (let i = 0; i < VAEL_ARMS; i++) {
      const s = i % 2 ? -1 : 1;
      const [, u, f] = REACH;
      S.paint(N, N2)
        .b('u' + i)
        .ball([0, 0, 0], 0.24)
        .cap3([0, 0, 0], [0, 0.04, u], 0.19, 0.12)
        .b('f' + i)
        .ball([0, 0, 0], 0.17)
        .cap3([0, 0, 0], [0, 0.02, f], 0.145, 0.085)
        .b('g' + i)
        .ball([0, 0, 0.05], 0.15, { s: [1.1, 0.7, 1] })
        .skin({ cell: 0.09, rough: 0.07, freq: 4 });
      S.b('u' + i)
        .cone(0.13, 0.75, { c: V, c2: V2, glow: 0.3, p: [0, 0.34, 0.12], r: [-0.7, 0, 0] }, 4)
        .cone(0.09, 0.55, { c: V, c2: V2, glow: 0.3, p: [s * 0.1, 0.24, 0.62], r: [-0.8, 0, -s * 0.3] }, 4)
        .b('f' + i)
        .cone(0.11, 0.95, { c: V, c2: V2, glow: 0.3, p: [0, 0.32, -0.16], r: [-1.0, 0, 0] }, 4);
      for (let j = 0; j < 5; j++) {
        S.b('u' + i).sph(0.032, { c: W, glow: 1.8, p: [s * (0.11 - j * 0.03), 0.12, 0.35 + j * 0.4] }, 4);
        S.b('f' + i).sph(0.028, { c: W, glow: 1.8, p: [-s * (0.08 - j * 0.03), 0.1, 0.3 + j * 0.42] }, 4);
      }
      // four fingers of broken light and a thumb
      for (let j = 0; j < 4; j++) {
        const k = j - 1.5;
        S.b('g' + i).tube(
          [
            [k * 0.08, 0, 0.1],
            [k * 0.2, 0.09, 0.55],
            [k * 0.24, -0.02, 1.0],
            [k * 0.2, -0.22, 1.35],
          ],
          0.075,
          { c: V, c2: W, glow: 0.45 },
          6,
          0.01,
        );
      }
      S.b('g' + i).tube(
        [
          [s * 0.12, 0, 0.05],
          [s * 0.36, 0.03, 0.28],
          [s * 0.38, -0.1, 0.62],
        ],
        0.065,
        { c: V, c2: W, glow: 0.45 },
        5,
        0.01,
      );
    }
  },
  { outline: 0.05 },
);

// ================================================================ HOLM: the ship took him back
const HOLM_RIBS = [
  ['1', 0.5, 0.5, -0.3],
  ['2', 0.42, 0.2, -0.42],
  ['3', 0.34, -0.12, -0.46],
];

FOES.holmRelit = model(
  {
    hips: [null, 0, 1.75, 0],
    torso: ['hips', 0, 0.3, 0],
    chest: ['torso', 0, 0.6, 0.05],
    head: ['chest', 0, 0.62, 0.38],
    ...Object.fromEntries(
      [
        ['L', 1],
        ['R', -1],
      ].flatMap(([q, s]) => [
        ['arm' + q, ['chest', s * 0.92, 0.32, 0.05]],
        ['fore' + q, ['arm' + q, s * 0.06, -0.82, 0]],
        ['anc' + q, ['fore' + q, 0, -0.8, 0.03]],
        ['leg' + q, ['hips', s * 0.36, -0.08, 0]],
        ['sh' + q, ['leg' + q, s * 0.04, -0.8, 0.06]],
        ...HOLM_RIBS.map(([n, x, y, z]) => ['r' + n + q, ['chest', s * x, y, z]]),
      ]),
    ),
    mast: ['chest', 0, 0.45, -0.5],
    bell: ['mast', 0.52, 1.52, 0.1],
    lamp: ['mast', -0.62, 1.5, 0.1],
    c1: ['mast', 0, 1.25, -0.12],
    c2: ['c1', 0, -1.0, -0.28],
    c3: ['c2', 0, -1.0, -0.3],
    b1: ['head', 0, -0.1, 0.2],
    b2: ['b1', 0, -0.42, 0.08],
    b3: ['b2', 0, -0.4, 0.02],
    bow: [null, 0, 0.2, 0],
  },
  (S) => {
    const B = 0x26405f;
    const B2 = 0x070c18;
    const P = 0x8ab0a8;
    const P2 = 0x22383c;
    const A = 0xd8b060;
    const A2 = 0x4a3418;
    const I = 0x707884;
    const I2 = 0x14161c;
    const W = 0x8a5c38;
    const W2 = 0x241408;
    const M = 0x4a8a6a;
    const M2 = 0x10281f;
    const L = 0xffd070;
    const E = 0x9affea;
    const V = 0xa8a088; // the sail
    const V2 = 0x34343a;
    const barnacle = (bone, p, r = 0.07) =>
      S.b(bone).cone(r, r * 1.3, { c: 0xb8b0a0, c2: 0x4a463c, p, r: [p[2] > 0 ? 1.2 : -1.2, 0, -p[0]] }, 6);

    // the man in the middle, planked over
    S.paint(B, B2)
      .b('hips')
      .ball([0, 0.05, 0], 0.5, { s: [1.05, 0.85, 0.85] })
      .b('torso')
      .cap3([0, -0.05, 0], [0, 0.45, 0.02], 0.48, 0.58, { s: [1.05, 1, 0.85] })
      .b('chest')
      .ball([0, 0.08, 0], 0.7, { s: [1.15, 0.92, 0.82], k: 0.22 })
      .ball([0.7, 0.32, 0], 0.33)
      .ball([-0.7, 0.32, 0], 0.33)
      .ball([0, 0.45, -0.2], 0.42, { s: [1.4, 0.8, 1] })
      .skin({ cell: 0.1, rough: 0.08, freq: 4 });
    // strakes round the chest, a keel down the front
    for (const s of S2) {
      for (let i = 0; i < 6; i++) {
        const y = 0.52 - i * 0.21;
        const w = [0.86, 0.92, 0.9, 0.8, 0.68, 0.58][i];
        S.b(i < 4 ? 'chest' : 'torso').tube(
          [
            [0.03 * s, y - (i < 4 ? 0 : -0.6), 0.86 - i * 0.045],
            [s * w * 0.62, y + 0.02 - (i < 4 ? 0 : -0.6), 0.62 - i * 0.03],
            [s * w, y + 0.1 - (i < 4 ? 0 : -0.6), 0.02],
            [s * w * 0.6, y + 0.14 - (i < 4 ? 0 : -0.6), -0.55],
          ],
          0.115,
          { c: i % 2 ? W : 0x74492c, c2: W2 },
          8,
          0.09,
        );
      }
      S.b('chest').cyl(0.36, 0.42, 0.13, { c: W, c2: W2, p: [s * 0.86, 0.6, 0.02], r: [0, 0, -s * 0.3] }, 9);
      for (let i = 0; i < 6; i++) {
        const a = (i / 5) * Math.PI;
        S.box(0.045, 0.28, 0.045, {
          c: A,
          c2: A2,
          p: [s * (0.88 + sin(a) * 0.36), 0.42, cos(a) * 0.36 + 0.02],
          r: [cos(a) * -0.2, 0, s * sin(a) * 0.25],
        });
      }
    }
    S.b('chest').tube(
      [
        [0, 0.72, 0.62],
        [0, 0.35, 0.98],
        [0, -0.15, 0.92],
        [0, -0.62, 0.62],
      ],
      0.13,
      { c: 0x5a3820, c2: W2 },
      9,
      0.09,
    );
    // the lantern light of the hold, between two planks
    for (const s of S2)
      S.b('chest').box(0.36, 0.05, 0.03, { c: L, glow: 1.7, p: [s * 0.33, 0.2, 0.77], r: [0, s * 0.45, 0] });
    barnacle('chest', [0.5, -0.05, 0.68]);
    barnacle('chest', [0.62, 0.06, 0.6], 0.055);
    barnacle('chest', [-0.55, -0.3, 0.62], 0.08);
    barnacle('chest', [-0.42, -0.36, 0.7], 0.05);
    S.b('hips')
      .tor(0.5, 0.09, { c: W, c2: W2, p: [0, 0.16, 0], r: [1.57, 0, 0], s: [1.06, 0.88, 1] }, TAU, 18)
      .box(0.32, 0.27, 0.08, { c: A, c2: A2, p: [0, 0.16, 0.47] });

    // hull ribs out of his shoulders, as if a ship had been built round him and torn away
    HOLM_RIBS.forEach(([n], i) => {
      S.mir((q, s) => {
        const l = [1.5, 1.3, 1.05][i];
        const up = [1.25, 0.85, 0.4][i];
        S.b('r' + n + q)
          .tube(
            [
              [0, 0, 0],
              [s * l * 0.55, up * 0.25, -0.35],
              [s * l, up * 0.75, -0.2],
              [s * l * 0.95, up * 1.35, 0.25],
              [s * l * 0.62, up * 1.75, 0.55],
            ],
            0.17 - i * 0.015,
            { c: W, c2: W2 },
            10,
            0.05,
          )
          .tube(
            [
              [s * l * 0.55, up * 0.25, -0.45],
              [s * l * 1.06, up * 0.75, -0.3],
              [s * l * 1.03, up * 1.3, 0.16],
            ],
            0.05,
            { c: A, c2: A2 },
            7,
            0.03,
          );
        // what is left of the planking
        if (i < 2) {
          S.ext(
            [
              [0, 0],
              [0.62, -0.08],
              [0.55, 0.16],
              [0.05, 0.2],
            ],
            0.06,
            { c: 0x74492c, c2: W2, p: [s * l * 0.95, up * 0.7, -0.25], r: [0.4, s * 1.2, 1.2] },
          );
        }
        S.tube(
          [
            [s * l * 0.95, up * 1.2, 0.2],
            [s * l * 0.98, up * 0.8, 0.28],
            [s * l * 0.9, up * 0.35, 0.22],
          ],
          0.055,
          { c: M, c2: M2 },
          6,
          0.012,
        );
      });
    });

    // under the hat: weed, one eye, and very little captain
    S.paint(P, P2)
      .b('head')
      .ball([0, 0.1, 0], 0.3, { s: [0.95, 1.1, 1] })
      .cap3([0, 0.0, 0.1], [0, -0.1, 0.2], 0.22, 0.14)
      .cap3([0, 0.1, 0.27], [0, 0.0, 0.38], 0.06, 0.08)
      .cut([0.12, 0.14, 0.34], [0.13, 0.14, 0.24], 0.085, 0.075, { k: 0.03 })
      .cut([-0.12, 0.14, 0.34], [-0.13, 0.14, 0.24], 0.085, 0.075, { k: 0.03 })
      .skin({ cell: 0.055, rough: 0.03, freq: 7 });
    S.b('head')
      .sph(0.075, { c: E, glow: 3.4, p: [-0.12, 0.14, 0.25] }, 7)
      .sph(0.045, { c: E, glow: 2.4, p: [0.12, 0.14, 0.25] }, 6)
      .dome(0.33, { c: 0x1c2c4c, c2: 0x070b16, p: [0, 0.27, -0.02], s: [1, 0.95, 1] }, 1.57, 12);
    for (const d of S2) {
      S.ext(
        [
          [-0.7, 0.02],
          [-0.45, -0.06],
          [0, -0.09],
          [0.45, -0.06],
          [0.7, 0.02],
          [0.45, 0.32],
          [0, 0.52],
          [-0.45, 0.32],
        ],
        0.05,
        { c: 0x1c2c4c, c2: 0x070b16, p: [0, 0.3, d * 0.19], r: [-d * 0.22, 0, 0.05] },
        0.012,
      );
      S.tube(
        [
          [-0.68, 0.33, d * 0.19 + 0.02],
          [0, 0.84, d * 0.17],
          [0.68, 0.4, d * 0.19 + 0.02],
        ],
        0.032,
        { c: A, c2: A2 },
        9,
      );
    }
    ringN(5, (a, i) =>
      S.b('b1').tube(
        [
          [(i - 2) * 0.1, 0.02, 0.0],
          [(i - 2) * 0.13, -0.28, 0.1 - Math.abs(i - 2) * 0.02],
          [(i - 2) * 0.1, -0.6 + Math.abs(i - 2) * 0.09, 0.06],
        ],
        0.09,
        { c: M, c2: M2 },
        6,
        0.03,
      ),
    );
    S.rope(['b1', 'b2', 'b3'], [0.03, -0.4, -0.02], [0.16, 0.15, 0.11, 0.015], { c: M, c2: M2 }, 4, 7);

    // her mast is his spine now: a yard, a bell, a lamp, and the sail he wears
    S.b('mast')
      .cyl(0.11, 0.16, 2.6, { c: W, c2: W2, p: [0, 0.75, -0.04], r: [-0.08, 0, 0] }, 8)
      .cone(0.12, 0.42, { c: 0xa87848, c2: W2, p: [0.04, 2.18, -0.17], r: [-0.1, 0, -0.3] }, 5)
      .cyl(0.065, 0.065, 2.3, { c: W, c2: W2, p: [0, 1.55, -0.02], r: [0, 0, 1.5] }, 7)
      .tor(0.19, 0.04, { c: A, c2: A2, p: [0, 0.35, 0], r: [1.5, 0, 0] }, TAU, 12)
      .tor(0.17, 0.04, { c: A, c2: A2, p: [0, 1.0, -0.05], r: [1.5, 0, 0] }, TAU, 12);
    S.b('bell')
      .cyl(0.02, 0.02, 0.2, { c: I2, p: [0, -0.08, 0] }, 4)
      .lathe(
        [
          [0.02, 0],
          [0.13, -0.03],
          [0.17, -0.2],
          [0.2, -0.36],
          [0.28, -0.46],
          [0.25, -0.47],
          [0.02, -0.4],
        ],
        { c: A, c2: A2, p: [0, -0.16, 0] },
        12,
      )
      .sph(0.065, { c: I, c2: I2, p: [0, -0.66, 0] }, 6);
    S.b('lamp')
      .cone(0.18, 0.17, { c: A, c2: A2, p: [0, -0.16, 0] }, 8)
      .cyl(0.12, 0.12, 0.3, { c: L, glow: 2.4, p: [0, -0.38, 0] }, 8)
      .cyl(0.17, 0.18, 0.07, { c: A, c2: A2, p: [0, -0.56, 0] }, 8);
    const row = (bone, y, z, w) =>
      [-1, -0.5, 0, 0.5, 1].map((x, i) => [bone, [x * w, y, z - (i % 2 ? 0.14 : 0) + Math.abs(x) * 0.12]]);
    S.web(
      [
        row('c1', 0.28, 0.12, 1.0),
        row('c1', -0.4, -0.12, 1.12),
        row('c2', 0, -0.05, 1.18),
        row('c2', -0.55, -0.15, 1.15),
        row('c3', 0, 0, 1.12),
        row('c3', -0.5, -0.12, 1.05),
        [-1, -0.5, 0, 0.5, 1].map((x, i) => ['c3', [x * 0.95, [-0.7, -1.05, -0.75, -1.2, -0.85][i], -0.25]]),
      ],
      { c: V, c2: V2, t: 0.035 },
    );
    for (const [bone, x, y, w, h] of [
      ['c1', 0.45, -0.35, 0.3, 0.34],
      ['c2', -0.5, -0.5, 0.36, 0.3],
    ]) {
      S.b(bone).ext(
        [
          [-w, -h],
          [w, -h * 0.8],
          [w * 0.9, h],
          [-w * 0.85, h * 0.85],
        ],
        0.03,
        { c: 0x6e5a48, c2: 0x241c1c, p: [x, y, -0.2], r: [0.2, 0, 0.1] },
      );
    }

    S.mir((q, s) => {
      S.paint(B, B2)
        .b('arm' + q)
        .ball([0, 0, 0], 0.33)
        .cap3([0, 0, 0], [s * 0.06, -0.8, 0], 0.27, 0.23)
        .b('fore' + q)
        .cap3([0, 0, 0], [0, -0.58, 0.01], 0.23, 0.29, { k: 0.08 })
        .cut([0, -0.85, 0.01], [0, -0.66, 0.01], 0.26, 0.2, { k: 0.04 })
        .skin({ cell: 0.085, rough: 0.05 });
      S.paint(P, P2)
        .b('fore' + q)
        .cap3([0, -0.5, 0.01], [0, -0.72, 0.02], 0.14, 0.13)
        .ball([0, -0.82, 0.03], 0.2, { s: [1, 1, 0.9] })
        .skin({ cell: 0.065 });
      // staves and hoops, like a cask
      S.b('fore' + q)
        .tor(0.27, 0.055, { c: A, c2: A2, p: [0, -0.6, 0.01], r: [1.57, 0, 0] }, TAU, 14)
        .tor(0.25, 0.045, { c: A, c2: A2, p: [0, -0.18, 0.01], r: [1.57, 0, 0] }, TAU, 14);
      ringN(6, (a) =>
        S.box(0.15, 0.42, 0.06, { c: W, c2: W2, p: [sin(a) * 0.25, -0.39, cos(a) * 0.25], r: [0, a, 0] }),
      );
      // an anchor for every hand
      S.b('anc' + q)
        .cyl(0.08, 0.1, 2.5, { c: I, c2: I2, p: [0, 0, 0.95], r: [1.57, 0, 0] }, 8)
        .tor(0.18, 0.05, { c: I, c2: I2, p: [0, 0, -0.45], r: [0, 1.57, 0] }, TAU, 12)
        .cyl(0.065, 0.065, 1.1, { c: W, c2: W2, p: [0, 0, 0.2], r: [0, 0, 1.57] }, 7)
        .cone(0.17, 0.38, { c: I, c2: I2, p: [0, 0, 2.38], r: [1.57, 0, 0] }, 6);
      for (const v of S2) {
        S.tube(
          [
            [0, 0, 2.2],
            [v * 0.45, 0, 2.15],
            [v * 0.86, 0, 1.75],
            [v * 0.98, 0, 1.35],
          ],
          0.14,
          { c: I, c2: I2 },
          9,
          0.075,
        ).ext(
          [
            [-0.22, 0],
            [0.22, 0],
            [0, 0.55],
          ],
          0.1,
          { c: 0x8a929e, c2: I2, p: [v * 0.93, 0, 1.55], r: [-1.57, 0, v * 0.35] },
          0.02,
        );
      }
      S.tube(
        [
          [0.05, 0.1, 1.5],
          [0.2, -0.15, 1.75],
          [0.1, -0.55, 1.9],
        ],
        0.055,
        { c: M, c2: M2 },
        6,
        0.015,
      );
      // both legs are spars now
      S.paint(0x3a3040, 0x0c0810)
        .b('leg' + q)
        .cap3([0, 0, 0], [s * 0.04, -0.74, 0.05], 0.28, 0.2)
        .skin({ cell: 0.085, rough: 0.04 });
      S.b('sh' + q)
        .cyl(0.25, 0.17, 0.34, { c: W, c2: W2, p: [0, -0.04, 0] }, 9)
        .cyl(0.13, 0.1, 0.72, { c: W, c2: W2, p: [0, -0.5, -0.02] }, 8)
        .tor(0.2, 0.045, { c: A, c2: A2, p: [0, -0.18, 0], r: [1.57, 0, 0] }, TAU, 12)
        .cyl(0.15, 0.17, 0.12, { c: I, c2: I2, p: [0, -0.86, -0.03] }, 8);
      barnacle('sh' + q, [s * 0.1, -0.4, 0.08], 0.06);
    });

    // the bow of the Mercy, for when she comes up through the deck
    S.paint(0x74492c, W2)
      .b('bow')
      .cap3([0, 0.35, -2.6], [0, 0.75, 1.0], 1.05, 0.55, { s: [0.92, 1.1, 1], k: 0.3 })
      .cap3([0, 0.9, 0.8], [0, 1.6, 2.1], 0.5, 0.16, { s: [0.75, 1, 1], k: 0.35 })
      .cut([0, 1.55, -3.6], [0, 1.85, 0.7], 0.86, 0.42, { s: [0.95, 0.95, 1], k: 0.08 })
      .skin({ cell: 0.17, rough: 0.05 });
    S.b('bow')
      .cyl(0.07, 0.13, 2.6, { c: W, c2: W2, p: [0, 2.05, 2.7], r: [1.1, 0, 0] }, 7)
      .tube(
        [
          [0, -0.2, -2.4],
          [0, -0.15, 0.6],
          [0, 0.75, 1.75],
          [0, 1.75, 2.3],
        ],
        0.13,
        { c: 0x5a3820, c2: W2 },
        10,
        0.09,
      )
      .sph(0.22, { c: L, glow: 1.6, p: [0, 1.95, 2.05], s: [0.8, 1.2, 0.8] }, 8)
      .tor(0.26, 0.035, { c: A, c2: A2, p: [0, 1.95, 2.05] }, TAU, 12);
    // her deck, a mast that is only a stump, and the hold open under it
    for (let i = 0; i < 6; i++) {
      S.box(1.45 - Math.max(0, i - 2) * 0.2, 0.08, 0.34, {
        c: i % 2 ? 0xa87848 : W,
        c2: W2,
        p: [(i % 3) * 0.04, 0.86 + i * 0.03, -2.5 + i * 0.5 + (i > 2 ? 0.25 : 0)],
        r: [0, (i % 3) * 0.06 - 0.06, 0],
      });
    }
    S.cyl(0.15, 0.19, 1.3, { c: W, c2: W2, p: [0, 1.4, -1.0], r: [-0.25, 0, 0.12] }, 8)
      .cone(0.15, 0.4, { c: 0xa87848, c2: W2, p: [-0.09, 2.2, -1.2], r: [-0.3, 0, 0.5] }, 5)
      .box(0.5, 0.05, 0.3, { c: L, glow: 1.3, p: [0, 0.84, -1.05] });
    for (const s of S2) {
      for (let i = 0; i < 4; i++) {
        S.tube(
          [
            [s * (1.02 - i * 0.07), 1.12 - i * 0.36, -2.5],
            [s * (0.98 - i * 0.09), 1.2 - i * 0.34, -0.9],
            [s * (0.68 - i * 0.05), 1.32 - i * 0.3, 0.65],
            [s * 0.1, 1.62 - i * 0.28, 1.9 - i * 0.22],
          ],
          0.085,
          { c: i ? W : A, c2: i ? W2 : A2 },
          9,
          0.05,
        );
      }
      for (let i = 0; i < 4; i++) barnacle('bow', [s * (0.92 - i * 0.05), 0.2 + (i % 2) * 0.24, -1.8 + i * 0.7], 0.11);
    }
  },
  {
    outline: 0.05,
    legs: [
      leg('legL', 'shL', [0, -0.88, -0.03], [0.5, 0.15], [0.12, 0, 1], 0),
      leg('legR', 'shR', [0, -0.88, -0.03], [-0.5, -0.1], [-0.12, 0, 1], 1),
    ],
    springs: [
      { n: ['b1', 'b2', 'b3'], tip: [0.03, -0.4, -0.02], k: 40, d: 4, g: 6 },
      { n: ['c1', 'c2', 'c3'], tip: [0, -0.9, -0.3], k: 36, d: 5.5, g: 4 },
      { n: ['bell'], tip: [0, -0.6, 0], k: 26, d: 1.6, g: 14 },
      { n: ['lamp'], tip: [0, -0.6, 0], k: 26, d: 2, g: 14 },
    ],
  },
);

// ================================================================ ORMGRATH: without the skin she held the court up with
const coilOf = {};
for (let i = 0; i < SPINE; i++) coilOf['s' + i] = [null, 0, 0, -i * SL];
const bare = (f) =>
  f < 0.12 ? 0.6 + f * 2 : f < 0.45 ? 0.84 + (f - 0.12) * 0.4 : 0.96 * (1 - (f - 0.45) / 0.58) ** 0.8;
/** where a pair of fans stands, and how long it is */
const FANS = [
  [3, 2.1],
  [8, 1.75],
  [13, 1.35],
];

FOES.ormgrathRelit = model(
  {
    ...coilOf,
    head: ['s0', 0, 0.12, 0.2],
    jaw: ['head', 0, -0.26, 0.1],
    frL: ['head', 0.42, 0.12, -0.3],
    frR: ['head', -0.42, 0.12, -0.3],
    ring: ['head', 0, 1.3, -0.35],
    ...Object.fromEntries(
      FANS.flatMap(([i]) => [
        ['f' + i + 'L', ['s' + i, 0.6, 0.35, 0]],
        ['f' + i + 'R', ['s' + i, -0.6, 0.35, 0]],
      ]),
    ),
  },
  (S) => {
    const P = 0xa89cdc; // the new skin
    const P2 = 0x2a1f5c;
    const B = 0xe2d8f6;
    const B2 = 0x54468c;
    const F = 0xffa0d8;
    const F2 = 0x5a2a9a;
    const L = 0xffdc94;
    const L2 = 0xff9a50;
    const T = 0x7ffff0;
    const A = 0xd8b070;
    const A2 = 0x5a3c40;

    for (let i = 0; i < SPINE; i++) {
      const f = i / SPINE;
      const r = bare(f);
      const n = 's' + i;
      // two ribs to a joint, open below, and the spine that carries them
      for (let k = 0; k < 2; k++) {
        const z = -0.12 - k * 0.41;
        const pts = [];
        for (let j = 0; j <= 8; j++) {
          const a = 0.35 + (j / 8) * (TAU - 0.7) + Math.PI;
          pts.push([sin(a) * r, cos(a) * r * 0.95, z - (1 + cos(a)) * -0.05]);
        }
        S.b(n).tube(pts, 0.075 * (1.15 - f * 0.5), { c: B, c2: B2 }, 13, 0.075 * (1.15 - f * 0.5));
      }
      S.tube(
        [
          [0, r * 0.92, 0.1],
          [0, r * 1.02, -SL * 0.5],
          [0, r * 0.92, -SL * 1.04],
        ],
        0.2 * (1.1 - f * 0.6),
        { c: P, c2: P2 },
        4,
        0.2 * (1.1 - f * 0.6),
      );
      if (i < SPINE - 1) {
        // clear skin along her sides, and the light comes through between
        for (const s of S2) {
          S.box(0.06, r * 0.5, SL * 0.96, { c: P, c2: P2, p: [s * r * 0.93, -0.02, -SL * 0.45], r: [0, 0, s * 0.05] });
          S.box(0.06, r * 0.34, SL * 0.96, {
            c: P,
            c2: P2,
            p: [s * r * 0.62, -r * 0.72, -SL * 0.45],
            r: [0, 0, -s * 0.85],
          });
        }
      }
      // a lamp of the ballroom behind every other rib
      if (i % 2 === 0 && i < 24) {
        S.sph(r * 0.46, { c: L, c2: L2, glow: 1.75, p: [0, -r * 0.05, -0.32], s: [1, 1.05, 0.9] }, 9)
          .cyl(0.035, 0.035, r * 0.6, { c: A, c2: A2, p: [0, r * 0.6, -0.32] }, 5)
          .cone(r * 0.34, r * 0.26, { c: A, c2: A2, p: [0, r * 0.42, -0.32] }, 8);
      }
      // a crest like folded fans
      if (i > 0 && i < 25 && i % 5 !== 3) {
        const h = (0.95 + (i % 2) * 0.3) * (1.15 - f * 0.8);
        S.ext(
          [
            [-0.36, -0.05],
            [0.28, -0.05],
            [0.12, h * 0.62],
            [-0.2, h * 0.86],
            [-0.52, h],
          ],
          0.05,
          { c: F, c2: F2, glow: 0.2, p: [0, r * 0.98, -0.35], r: [0, -1.57, 0] },
          0.01,
        );
      }
    }
    /** ribs of a fan with skin between them */
    const fan = (n, s, len, a0, a1, m, back) => {
      const rows = [];
      for (let i = 0; i <= m; i++) {
        const a = a0 + ((a1 - a0) * i) / m;
        const l = len * (i % 2 ? 0.86 : 1);
        const p = (k) => [s * cos(a) * l * k, sin(a) * l * k, -l * back * k * k];
        rows.push([0, 0.5, 1].map((k) => [n, p(k)]));
        if (i % 2) continue;
        S.b(n)
          .tube([p(0), p(0.5), p(1.06)], 0.06, { c: B, c2: B2 }, 5, 0.018)
          .sph(0.075, { c: T, glow: 1.7, p: p(1.08) }, 6);
      }
      S.web(rows, { c: F, c2: F2, fade: 1, glow: 0.12 });
    };
    for (const [n, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      fan('fr' + n, s, 2.15, 1.45, -0.95, 8, 0.28);
      for (const [i, len] of FANS) fan(`f${i}${n}`, s, len, 1.25, -0.15, 6, 0.2);
    }

    // a long bare skull
    S.paint(P, P2)
      .b('head')
      .ball([0, 0.08, -0.08], 0.55, { s: [1, 0.86, 1.1] })
      .cap3([0, 0.05, 0.35], [0, -0.06, 1.75], 0.42, 0.2, { s: [1.05, 0.7, 1], k: 0.3 })
      .cap3([0.32, 0.3, 0.05], [0.2, 0.17, 1.0], 0.14, 0.08)
      .cap3([-0.32, 0.3, 0.05], [-0.2, 0.17, 1.0], 0.14, 0.08)
      .cut([0.46, 0.14, 0.5], [0.44, 0.1, 0.74], 0.17, 0.12, { k: 0.05 })
      .cut([-0.46, 0.14, 0.5], [-0.44, 0.1, 0.74], 0.17, 0.12, { k: 0.05 })
      .cut([0.17, 0.12, 1.5], [0.12, 0.1, 1.75], 0.07, 0.05, { k: 0.03 })
      .cut([-0.17, 0.12, 1.5], [-0.12, 0.1, 1.75], 0.07, 0.05, { k: 0.03 })
      .skin({ cell: 0.08, rough: 0.04, freq: 5 });
    S.paint(B, B2)
      .b('jaw')
      .cap3([0.26, -0.03, -0.05], [0.05, -0.05, 1.5], 0.13, 0.09)
      .cap3([-0.26, -0.03, -0.05], [-0.05, -0.05, 1.5], 0.13, 0.09)
      .skin({ cell: 0.08 });
    S.b('head').sph(0.26, { c: L, c2: L2, glow: 1.9, p: [0, -0.16, 0.3], s: [1, 0.6, 1.7] }, 9);
    for (const s of S2) {
      S.b('head').sph(0.12, { c: T, glow: 3.4, p: [s * 0.38, 0.13, 0.6], s: [0.7, 0.8, 1.2] }, 8);
      for (let i = 0; i < 9; i++) {
        const z = 0.45 + i * 0.15;
        const big = i === 7 ? 0.3 : i % 3 === 1 ? 0.1 : 0;
        S.b('head').cone(
          0.045,
          0.24 + big,
          { c: B, c2: B2, p: [s * (0.35 - i * 0.022), -0.2 - big / 2, z], r: [3.05, 0, s * 0.12] },
          4,
        );
        S.b('jaw').cone(
          0.04,
          0.22 + (i === 6 ? 0.2 : 0),
          { c: B, c2: B2, p: [s * (0.27 - i * 0.022), 0.13, z - 0.1], r: [0.05, 0, -s * 0.12] },
          4,
        );
      }
      // the coral broke off, and the horns under it are thin
      S.b('head').tube(
        [
          [s * 0.28, 0.42, -0.1],
          [s * 0.5, 0.95, -0.45],
          [s * 0.95, 1.35, -0.95],
          [s * 1.05, 1.95, -1.5],
        ],
        0.11,
        { c: B, c2: B2 },
        9,
        0.025,
      );
    }
    // the great chandelier came down on her, and she kept it
    S.b('ring')
      .tor(0.92, 0.07, { c: A, c2: A2, r: [1.57, 0, 0] }, TAU, 22)
      .tor(0.5, 0.045, { c: A, c2: A2, p: [0, 0.32, 0], r: [1.57, 0, 0] }, TAU, 16)
      .cone(0.09, 0.5, { c: A, c2: A2, p: [0, 0.62, 0] }, 6);
    ringN(8, (a, i) => {
      const [x, z] = [sin(a), cos(a)];
      S.b('ring')
        .cyl(0.05, 0.06, 0.2, { c: B, c2: B2, p: [x * 0.92, 0.14, z * 0.92] }, 6)
        .cone(0.075, 0.24, { c: L, c2: L2, glow: 2.2, p: [x * 0.92, 0.36, z * 0.92] }, 6);
      S.tube(
        [
          [x * 0.92, -0.02, z * 0.92],
          [x * 0.72, -0.24 - (i % 2) * 0.14, z * 0.72],
          [x * 0.5, 0.3, z * 0.5],
        ],
        0.024,
        { c: A, c2: A2 },
        6,
        0.024,
      );
      if (i % 2) S.oct(0.09, { c: T, c2: 0x3a8ab0, glow: 0.5, p: [x * 0.92, -0.2, z * 0.92], s: [0.7, 1.5, 0.7] });
    });
    // and at the other end a train of silk
    for (const s of S2) {
      S.web(
        [0, 1, 2, 3].map((i) => [
          ['s25', [s * i * 0.06, 0, 0.1]],
          ['s25', [s * (0.1 + i * 0.32), 0.05, -0.9 - (i % 2) * 0.3]],
          ['s25', [s * (0.15 + i * 0.55), 0, -2.1 + i * 0.32 - (i % 2) * 0.3]],
        ]),
        { c: F, c2: F2, fade: 1, glow: 0.15 },
      );
    }
  },
  {
    outline: 0.05,
    springs: [{ n: ['ring'], tip: [0, 0.8, 0], k: 60, d: 4, g: 0 }],
  },
);

// ================================================================ YSMERE and PARTNER: the reef has taught itself to dance
/** the eight breadths of a gown: a bone at the waist and one at the knee for each */
const BREADTHS = 8;
const DANCER = (hip, wide) => ({
  hips: [null, 0, hip, 0],
  torso: ['hips', 0, 0.2, 0],
  chest: ['torso', 0, 0.42, 0.02],
  head: ['chest', 0, 0.6, 0.05],
  armL: ['chest', 0.33, 0.27, 0],
  foreL: ['armL', 0.02, -0.56, 0],
  haL: ['foreL', 0, -0.52, 0.02],
  armR: ['chest', -0.33, 0.27, 0],
  foreR: ['armR', -0.02, -0.56, 0],
  wpn: ['foreR', 0, -0.52, 0.02],
  h1: ['head', 0, 0.1, -0.2],
  h2: ['h1', 0, -0.5, -0.32],
  h3: ['h2', 0, -0.55, -0.4],
  ruff: ['chest', 0, 0.28, -0.14],
  ...Object.fromEntries(
    [...Array(BREADTHS)].flatMap((_, i) => {
      const a = (i / BREADTHS) * TAU;
      return [
        ['s' + i, ['hips', sin(a) * 0.17, -0.04, cos(a) * 0.15]],
        ['q' + i, ['s' + i, sin(a) * wide, -hip * 0.42, cos(a) * wide]],
      ];
    }),
  ),
});

/** cloth between the bones of a gown. o: hip as in DANCER, wide: how far it stands out at the knee, hem: and below */
function gown(S, { hip, wide, hem, c, c2, rib, rib2, glow = 0 }) {
  const drop = hip * 0.42;
  const low = hip * 0.5;
  const n = BREADTHS * 4;
  const rows = [];
  for (let j = 0; j <= n; j++) {
    const i = Math.floor(((j + 1) % n) / 4) % BREADTHS;
    const at = (i / BREADTHS) * TAU;
    const a = (j / n) * TAU - TAU / n / 2;
    const fold = j % 2 ? 1.1 : 0.88;
    const out = (r, m) => [sin(a) * r * m, cos(a) * r * m];
    const [x0, z0] = out(0.2, 1);
    const [x1, z1] = out(0.17 + wide * 0.62, fold);
    const [x2, z2] = out(0.17 + wide, fold);
    const [x3, z3] = out(0.17 + wide + hem, fold);
    const s = [sin(at) * 0.17, cos(at) * 0.15];
    const q = [s[0] + sin(at) * wide, s[1] + cos(at) * wide];
    rows.push([
      ['s' + i, [x0 - s[0], 0.06, z0 - s[1]]],
      ['s' + i, [x1 - s[0], -drop * 0.45, z1 - s[1]]],
      ['q' + i, [x2 - q[0], 0, z2 - q[1]]],
      ['q' + i, [x3 - q[0], -low + (j % 4 === 1 ? 0.16 : j % 2 ? -0.02 : 0.06), z3 - q[1]]],
    ]);
  }
  S.web(rows, { c, c2, glow, t: 0.02 });
  for (let i = 0; i < BREADTHS; i++) {
    const a = (i / BREADTHS) * TAU;
    const [x, z] = [sin(a), cos(a)];
    S.b('s' + i).tube(
      [
        [x * 0.05, 0.05, z * 0.05],
        [x * wide * 0.7, -drop * 0.42, z * wide * 0.7],
        [x * wide * 1.06, -drop, z * wide * 1.06],
      ],
      0.045,
      { c: rib, c2: rib2 },
      7,
      0.035,
    );
    S.b('q' + i).tube(
      [
        [x * 0.06, 0, z * 0.06],
        [x * (hem * 0.75), -low * 0.5, z * (hem * 0.75)],
        [x * (hem * 1.12), -low * 0.98, z * (hem * 1.12)],
      ],
      0.035,
      { c: rib, c2: rib2 },
      6,
      0.02,
    );
  }
}

/** a twig of coral: from p, h high, leaning by l and forking once */
function twig(S, [x, y, z], h, [lx, lz], r, c, c2, tip) {
  S.tube(
    [
      [x, y, z],
      [x + lx * 0.35, y + h * 0.5, z + lz * 0.35],
      [x + lx, y + h, z + lz],
    ],
    r,
    { c, c2 },
    6,
    r * 0.4,
  )
    .sph(r * 0.8, { c: tip, p: [x + lx, y + h, z + lz] }, 5)
    .tube(
      [
        [x + lx * 0.35, y + h * 0.5, z + lz * 0.35],
        [x + lx * 0.35 - lz * 0.6 + 0.06, y + h * 0.82, z + lz * 0.35 + lx * 0.6],
      ],
      r * 0.65,
      { c, c2 },
      4,
      r * 0.3,
    );
}

/** the needle both of them dance with */
function needle(S, hand, c) {
  S.b(hand)
    .cyl(0.024, 0.024, 0.4, { c: 0x1c0618, p: [0, 0, -0.05], r: [1.57, 0, 0] }, 6)
    .lathe(
      [
        [0.02, 0],
        [0.15, 0.03],
        [0.18, 0.09],
        [0.02, 0.05],
      ],
      { c: 0xe8bc68, c2: 0x6a3c1c, p: [0, 0, 0.14], r: [1.57, 0, 0] },
      12,
    )
    .ext(
      [
        [-0.055, 0],
        [0.055, 0],
        [0.065, 1.6],
        [0.035, 2.4],
        [0, 2.9],
        [-0.035, 2.4],
        [-0.055, 1.6],
      ],
      0.024,
      { c: 0xfff0f4, c2: c, glow: 0.4, p: [0, 0, 0.2], r: [1.57, 0, 0] },
      0.008,
    );
}

const TRESSES = [{ n: ['h1', 'h2', 'h3'], tip: [0, -0.5, -0.5], k: 34, d: 4, g: 4 }];

FOES.ysmereRelit = model(
  DANCER(2.15, 0.85),
  (S) => {
    const P = 0xe6d6dc;
    const P2 = 0x7a5a78;
    const D = 0x8a2458;
    const D2 = 0x1c0618;
    const F = 0xff9a62;
    const F2 = 0x8a1c4c;
    const C = 0xff6e5c;
    const C2 = 0x5a1428;
    const A = 0xe8bc68;
    const A2 = 0x6a3c1c;
    const G = 0xff9ad0;
    const J = 0xc8a8ff; // jellyfish
    const J2 = 0x4a2a78;

    S.paint(D, D2)
      .b('hips')
      .ball([0, 0.02, 0], 0.23, { s: [1, 0.85, 0.85] })
      .b('torso')
      .cap3([0, -0.05, 0], [0, 0.3, 0.01], 0.145, 0.165, { s: [1.05, 1, 0.85] })
      .b('chest')
      .ball([0, 0.05, 0.03], 0.23, { s: [1.12, 0.95, 0.85] })
      .cap3([0, 0.2, 0.01], [0, 0.32, 0.02], 0.15, 0.08, { c: P, c2: P2 })
      .ball([0.25, 0.25, 0], 0.1, { c: P, c2: P2 })
      .ball([-0.25, 0.25, 0], 0.1, { c: P, c2: P2 })
      .cap3([0, 0.3, 0.02], [0, 0.54, 0.04], 0.07, 0.055, { c: P, c2: P2 })
      .skin({ cell: 0.045, rough: 0.012, freq: 9 });
    S.b('torso').tor(0.17, 0.028, { c: A, c2: A2, p: [0, 0.0, 0], r: [1.57, 0, 0], s: [1.15, 0.95, 1] }, TAU, 16);
    for (let i = 0; i < 4; i++) {
      S.b('torso').box(0.14 - i * 0.015, 0.018, 0.02, { c: A, p: [0, 0.08 + i * 0.08, 0.15 + i * 0.012] });
    }
    S.b('chest').sph(0.055, { c: G, glow: 2.2, p: [0, 0.2, 0.17] }, 8);

    // there was no face behind the mask. An oval of hair, and light
    S.b('head')
      .sph(0.165, { c: 0xfff0fa, c2: G, glow: 2.7, p: [0, 0.14, 0.06], s: [0.8, 1.18, 0.6] }, 12)
      .tor(0.165, 0.045, { c: A, c2: A2, p: [0, 0.14, 0.1], s: [0.9, 1.25, 1] }, TAU, 20)
      .sph(0.2, { c: 0xa02c50, c2: 0x3a0a24, p: [0, 0.17, -0.06], s: [1.02, 1.2, 0.95] }, 12);
    // half of the mask still hangs from its ribbon
    S.ext(
      [
        [0, -0.04],
        [0.15, 0.01],
        [0.22, 0.15],
        [0.09, 0.1],
        [0, 0.12],
      ],
      0.035,
      { c: A, c2: A2, p: [0.13, -0.09, 0.16], r: [0.2, 0.5, -0.9] },
      0.008,
    );
    for (const s of S2) {
      twig(S, [s * 0.1, 0.32, -0.04], 0.75, [s * 0.34, -0.06], 0.045, C, C2, 0xffd0c0);
      twig(S, [s * 0.16, 0.24, -0.08], 0.48, [s * 0.42, -0.14], 0.038, C, C2, 0xffd0c0);
    }
    twig(S, [0, 0.36, -0.08], 0.9, [0.05, -0.16], 0.045, C, C2, 0xffd0c0);
    S.rope(['h1', 'h2', 'h3'], [0, -0.45, -0.45], [0.17, 0.2, 0.14, 0.03], { c: 0xb03058, c2: 0x2c0820 }, 5, 8);

    // a collar as wide as a sea fan
    S.b('ruff');
    const fan = (r, w) => [sin(w) * r, cos(w) * r * 0.95, -0.12 - r * 0.22];
    S.web(
      [...Array(13)].map((_, i) => {
        const w = -1.75 + (i / 12) * 3.5;
        return [0.16, 0.55, 0.92 + (i % 2) * 0.14].map((r) => ['ruff', fan(r, w)]);
      }),
      { c: F, c2: F2, glow: 0.15, fade: 1, t: 0.015 },
    );
    for (let i = 0; i < 7; i++) {
      const w = -1.75 + (i / 6) * 3.5;
      S.tube([fan(0.12, w), fan(0.6, w), fan(1.02, w)], 0.024, { c: C, c2: C2 }, 6, 0.012);
    }

    // the gown: coral above, and jellyfish where other people have lace
    gown(S, { hip: 2.15, wide: 0.85, hem: 0.62, c: F, c2: F2, rib: C, rib2: C2, glow: 0.08 });
    for (let i = 0; i < BREADTHS; i++) {
      const a = ((i + 0.5) / BREADTHS) * TAU;
      const [x, z] = [sin(a), cos(a)];
      const at = (i / BREADTHS) * TAU;
      const p = [x * 0.95 - sin(at) * 0.85, 0.02, z * 0.95 - cos(at) * 0.85];
      const r = 0.22 + (i % 3) * 0.045;
      S.b('q' + i)
        .lathe(
          [
            [r * 0.35, -0.01],
            [r * 1.05, -0.03],
            [r, r * 0.35],
            [r * 0.62, r * 0.8],
            [0.01, r * 0.95],
          ],
          { c: J, c2: J2, glow: 0.08, p, r: [z * 0.45, 0, -x * 0.45] },
          11,
        )
        .sph(r * 0.4, { c: 0xffb0f0, glow: 0.9, p: [p[0], p[1] - r * 0.1, p[2]] }, 7);
      for (let k = 0; k < 3; k++) {
        const w = a + (k - 1) * 0.7;
        S.tube(
          [
            [p[0] + sin(w) * r * 0.6, p[1], p[2] + cos(w) * r * 0.6],
            [p[0] + sin(w) * r + x * 0.1, p[1] - 0.35, p[2] + cos(w) * r + z * 0.1],
            [p[0] + sin(w) * r * 0.7 + x * 0.25, p[1] - 0.62 - k * 0.07, p[2] + cos(w) * r * 0.7 + z * 0.25],
          ],
          0.022,
          { c: G, c2: J2, glow: 0.3 },
          5,
          0.01,
        );
      }
      // a bustle of coral round the waist
      S.b('s' + i);
      twig(S, [x * 0.08, -0.02, z * 0.08], 0.3 + (i % 2) * 0.12, [x * 0.3, z * 0.3], 0.036, C, C2, 0xffd0c0);
    }

    // skin on the left, reef on the right, and the reef has got further
    S.paint(P, P2)
      .b('armL')
      .cap3([0, 0, 0], [0.02, -0.54, 0], 0.075, 0.055)
      .b('foreL')
      .cap3([0, 0, 0], [0, -0.48, 0.01], 0.055, 0.04)
      .b('haL')
      .ball([0, -0.02, 0], 0.055, { s: [0.8, 1.3, 0.7] })
      .skin({ cell: 0.034 });
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.03;
      S.b('haL').tube(
        [
          [x, -0.05, 0],
          [x * 2.2, -0.24, 0.03],
          [x * 3, -0.42 + Math.abs(i - 2) * 0.05, 0.0],
        ],
        0.017,
        { c: C, c2: C2 },
        4,
        0.006,
      );
    }
    S.paint(C, C2)
      .b('armR')
      .ball([0, 0, 0], 0.12)
      .cap3([0, 0, 0], [-0.02, -0.54, 0], 0.095, 0.075)
      .b('foreR')
      .ball([0, 0, 0], 0.09)
      .cap3([0, 0, 0], [0, -0.48, 0.01], 0.085, 0.06)
      .ball([0, -0.53, 0.02], 0.08)
      .skin({ cell: 0.04, rough: 0.05, freq: 7 });
    for (const [n, y, rx, rz, h] of [
      ['armR', 0.1, 0, 0.7, 0.4],
      ['armR', -0.1, -0.6, 0.9, 0.3],
      ['armR', -0.3, 0.5, 1.1, 0.26],
      ['foreR', -0.1, -0.9, 0.8, 0.3],
      ['foreR', -0.28, -0.6, 0.9, 0.24],
    ]) {
      S.b(n).cone(0.045, h, { c: C, c2: C2, p: [-0.12, y + 0.06, -0.03], r: [rx, 0, rz] }, 5);
    }
    // sleeves like fins, one on each arm
    for (const [n, s] of [
      ['foreL', 1],
      ['foreR', -1],
    ]) {
      S.web(
        [0, 1, 2, 3].map((i) => [
          [n, [0, -0.02 - i * 0.12, -0.03]],
          [n, [s * 0.14, -0.1 - i * 0.2, -0.3 - (i % 2) * 0.1]],
          [n, [s * 0.18, -0.3 - i * 0.26, -0.62 - (i % 2) * 0.16]],
        ]),
        { c: F, c2: F2, fade: 1, glow: 0.12, t: 0.015 },
      );
    }
    needle(S, 'wpn', 0xd89ab8);
  },
  { outline: 0.036, springs: TRESSES },
);

FOES.partner = model(
  DANCER(2.45, 0.42),
  (S) => {
    const C = 0xe85a58;
    const C2 = 0x3c0c24;
    const W = 0xf0dcd4; // bleached coral
    const W2 = 0x7a4458;
    const D = 0x3a1a44;
    const D2 = 0x0a0414;
    const G = 0xff9ad0;
    const A = 0xe8bc68;
    const A2 = 0x6a3c1c;

    // a tailcoat, or what a reef takes for one
    S.paint(D, D2)
      .b('hips')
      .ball([0, 0.02, 0], 0.22, { s: [1, 0.9, 0.85] })
      .b('torso')
      .cap3([0, -0.05, 0], [0, 0.32, 0.01], 0.17, 0.2, { s: [1.08, 1, 0.85] })
      .b('chest')
      .ball([0, 0.08, 0.02], 0.26, { s: [1.3, 1, 0.85] })
      .ball([0.3, 0.26, 0], 0.14)
      .ball([-0.3, 0.26, 0], 0.14)
      .cap3([0, 0.3, 0.02], [0, 0.52, 0.04], 0.09, 0.075, { c: C, c2: C2 })
      .skin({ cell: 0.05, rough: 0.02, freq: 8 });
    S.b('chest')
      .ext(
        [
          [-0.13, 0.3],
          [0.13, 0.3],
          [0.05, -0.12],
          [0, -0.2],
          [-0.05, -0.12],
        ],
        0.04,
        { c: W, c2: W2, p: [0, 0, 0.23], r: [-0.05, 0, 0] },
      )
      .sph(0.05, { c: G, glow: 2.2, p: [0, 0.16, 0.27] }, 8);
    for (const s of S2) {
      for (let i = 0; i < 3; i++) S.b('chest').sph(0.026, { c: A, c2: A2, p: [s * 0.13, 0.08 - i * 0.12, 0.23] }, 5);
      // antlers for epaulettes
      twig(S, [s * 0.36, 0.32, 0], 0.5, [s * 0.35, 0.06], 0.06, C, C2, W);
      twig(S, [s * 0.4, 0.28, -0.1], 0.36, [s * 0.5, -0.16], 0.05, C, C2, W);
      twig(S, [s * 0.3, 0.34, 0.08], 0.32, [s * 0.18, 0.2], 0.042, C, C2, W);
    }

    // a head grown out of one branch. Its hollow holds the same light as hers
    S.paint(C, C2)
      .b('head')
      .ball([0, 0.15, 0], 0.18, { s: [0.9, 1.25, 1] })
      .cap3([0, 0.02, 0.02], [0, -0.1, 0.02], 0.12, 0.09)
      .cut([0, 0.16, 0.24], [0, 0.14, 0.06], 0.13, 0.11, { k: 0.05, s: [0.85, 1.3, 1] })
      .skin({ cell: 0.034, rough: 0.03, freq: 9 });
    S.b('head').sph(0.1, { c: 0xfff0fa, c2: G, glow: 2.5, p: [0, 0.15, 0.06], s: [0.85, 1.35, 0.6] }, 9);
    for (const [x, z, h, lx, lz] of [
      [0.1, 0, 0.55, 0.3, 0.02],
      [-0.1, 0, 0.62, -0.22, 0.03],
      [0.02, -0.1, 0.72, 0.06, -0.26],
      [0.13, -0.08, 0.36, 0.38, -0.2],
      [-0.13, -0.08, 0.4, -0.4, -0.16],
    ]) {
      twig(S, [x, 0.32, z], h, [lx, lz], 0.046, C, C2, W);
    }
    S.rope(['h1', 'h2', 'h3'], [0, -0.4, -0.4], [0.05, 0.07, 0.05, 0.02], { c: W, c2: W2 }, 4, 6);
    S.b('ruff').tor(0.19, 0.06, { c: W, c2: W2, p: [0, 0.02, 0.14], r: [1.3, 0, 0], s: [1.15, 0.9, 1] }, TAU, 14);

    // long tails to the floor, wet and heavy
    gown(S, { hip: 2.45, wide: 0.42, hem: 0.34, c: D, c2: D2, rib: C, rib2: C2 });
    for (let i = 0; i < BREADTHS; i++) {
      const a = (i / BREADTHS) * TAU;
      S.b('q' + i);
      twig(
        S,
        [sin(a) * 0.36, -1.18, cos(a) * 0.36],
        0.34 + (i % 3) * 0.12,
        [sin(a) * 0.3, cos(a) * 0.3],
        0.045,
        C,
        C2,
        W,
      );
    }

    for (const q of ['L', 'R']) {
      const s = q === 'L' ? 1 : -1;
      S.paint(D, D2)
        .b('arm' + q)
        .ball([0, 0, 0], 0.13)
        .cap3([0, 0, 0], [s * 0.02, -0.54, 0], 0.11, 0.085)
        .b('fore' + q)
        .cap3([0, 0, 0], [0, -0.36, 0.01], 0.085, 0.095)
        .skin({ cell: 0.045, rough: 0.02 });
      S.paint(W, W2)
        .b('fore' + q)
        .cap3([0, -0.34, 0.01], [0, -0.52, 0.02], 0.05, 0.065)
        .skin({ cell: 0.034 });
      S.b('fore' + q).tor(0.1, 0.022, { c: A, c2: A2, p: [0, -0.36, 0.01], r: [1.57, 0, 0] }, TAU, 11);
      twig(S, [s * 0.05, -0.05, -0.04], 0.26, [s * 0.18, -0.2], 0.034, C, C2, W);
    }
    for (let i = 0; i < 4; i++) {
      S.b('wpn').tube(
        [
          [(i - 1.5) * 0.03, -0.03, 0],
          [(i - 1.5) * 0.06, -0.16, 0.03],
          [(i - 1.5) * 0.07, -0.26, 0.01],
        ],
        0.02,
        { c: W, c2: W2 },
        4,
        0.01,
      );
    }
    needle(S, 'haL', 0xb87ad8);
  },
  { outline: 0.036, springs: TRESSES },
);

// ================================================================ YGRITH: without the ship there is not much of her
/** her eight arms. Bound straight along +z, laid on curves by the fight */
export const SOFT_ARMS = Array.from({ length: 8 }, (_, a) => Array.from({ length: 4 }, (_, i) => `s${a}_${i}`));

FOES.ygrithRelit = model(
  {
    head: [null, 0, 1.35, 0],
    m1: ['head', 0, 0.55, -0.7],
    m2: ['m1', 0, 0.35, -1.0],
    m3: ['m2', 0, -0.05, -0.95],
    eye: ['head', 0, 0.66, 0.6],
    pupil: ['eye', 0, 0, 0],
    lidU: ['eye', 0, 0, 0],
    lidL: ['eye', 0, 0, 0],
    bkU: ['head', 0, -0.62, 0.62],
    mast: [null, 0, 0, 0],
    ...Object.fromEntries(SOFT_ARMS.flatMap((l, a) => l.map((n, i) => [n, [null, 12 + a * 3, 0, i]]))),
  },
  (S) => {
    const C = 0xb09ab4;
    const C2 = 0x3e2450;
    const P = 0xc87e96;
    const V = 0x6a3f80;
    const E = 0xffe04a;
    const L = 0x7affe8;
    const W = 0x8a6448;
    const W2 = 0x2a1a18;

    // soft and white, and it has never been out of the dark
    S.paint(C, C2)
      .b('head')
      .ball([0, 0, 0], 0.95, { s: [1.1, 0.95, 1] })
      .ball([0, 0.4, 0.3], 0.92, { s: [1.05, 1, 0.95], k: 0.35 })
      .b('m1')
      .cap3([0, -0.1, 0.4], [0, 0.25, -0.7], 0.92, 0.95, { s: [1.1, 0.95, 1], k: 0.45 })
      .b('m2')
      .cap3([0, 0, 0], [0, -0.05, -0.7], 0.9, 0.62, { s: [1.1, 0.9, 1], k: 0.45 })
      .b('m3')
      .cap3([0, 0, 0], [0, -0.12, -0.75], 0.55, 0.16, { s: [1.15, 0.85, 1], k: 0.35 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.39;
      S.b('head').cap3([sin(a) * 0.55, -0.35, cos(a) * 0.5], [sin(a) * 1.12, -1.1, cos(a) * 1.05], 0.4, 0.36, {
        k: 0.25,
      });
    }
    S.b('head')
      .cut([0, 1.15, 1.6], [0, 0.72, 0.85], 0.68, 0.6, { k: 0.1 })
      .skin({ cell: 0.125, rough: 0.09, freq: 1.8, soft: 0.4 });
    // what is inside of her shines through, and what the ship has left on her
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4;
      const n = ['m1', 'm2', 'm3'][i % 3];
      const r = [1.0, 0.85, 0.5][i % 3];
      const up = 0.35 + (i % 4) * 0.18;
      S.b(n).sph(
        0.045 + (i % 3) * 0.028,
        { c: L, glow: 1.5, p: [sin(a) * r * 0.95, up * r, cos(a) * 0.35 - 0.3], s: [1, 0.7, 1] },
        6,
      );
    }
    for (const s of S2) {
      for (let i = 0; i < 3; i++) {
        S.b('m1').tube(
          [
            [s * (0.35 + i * 0.2), 0.88 - i * 0.12, 0.35],
            [s * (0.5 + i * 0.22), 0.96 - i * 0.2, -0.2],
            [s * (0.4 + i * 0.24), 0.95 - i * 0.24, -0.8],
          ],
          0.03,
          { c: V, c2: C2 },
          7,
          0.012,
        );
      }
      // two frills to swim with
      S.b('m2').ext(
        [
          [0, 0.35],
          [0.5, 0.2],
          [0.72, -0.25],
          [0.55, -0.45],
          [0.45, -0.8],
          [0, -0.7],
        ],
        0.05,
        { c: P, c2: V, p: [s * 0.86, 0.02, -0.25], r: [1.57, s > 0 ? 0 : 3.14, s * 0.25] },
      );
    }

    // one eye. It is as big as her head
    S.b('eye').sph(0.68, { c: E, c2: 0xc85a10, glow: 0.8, s: [1.06, 1, 0.9] }, 20);
    ringN(14, (a, i) =>
      S.box(0.035, i % 2 ? 0.2 : 0.3, 0.03, {
        c: 0xff9a2a,
        c2: 0x9a3a08,
        p: [sin(a) * 0.36, cos(a) * 0.36, 0.5],
        r: [0.72 * -cos(a), 0.72 * sin(a), -a],
      }),
    );
    S.b('pupil')
      .cap(0.17, 0.46, { c: 0x080408, p: [0, 0, 0.62], r: [0, 0, 1.57], s: [1, 1, 0.5] }, 9)
      .sph(0.07, { c: 0xffffff, glow: 1.6, p: [0.26, 0.24, 0.56] }, 6);
    S.b('lidU').dome(0.77, { c: C, c2: P, s: [1.06, 1, 0.95] }, 1.5, 16);
    S.b('lidL').dome(0.75, { c: C, c2: P, r: [3.14, 0, 0], s: [1.06, 1, 0.95] }, 1.5, 16);
    for (let i = 0; i < 7; i++) {
      const a = -1.05 + i * 0.35;
      S.b('lidU').cone(0.04, 0.26, { c: V, c2: C2, p: [sin(a) * 0.8, 0.02, cos(a) * 0.72], r: [1.9, a, 0] }, 4);
    }

    S.b('bkU')
      .cyl(0.17, 0.26, 0.5, { c: P, c2: V, p: [0, 0, 0.18], r: [1.75, 0, 0] }, 9)
      .cyl(0.12, 0.12, 0.06, { c: 0x1a0c1a, p: [0, -0.04, 0.44], r: [1.75, 0, 0] }, 8);

    // where the Mercy sat on her: a ring that never healed, five planks and a bit of the gold
    for (let i = 0; i < 5; i++) {
      const a = [-2.5, -1.7, -0.9, 1.3, 2.2][i];
      S.b('m1').box(0.26, [0.7, 1.05, 0.55, 0.85, 0.6][i], 0.07, {
        c: i % 2 ? W : 0x6e4e3a,
        c2: W2,
        p: [sin(a) * 0.92, 0.72, cos(a) * 0.72 - 0.15],
        r: [-0.35 * cos(a), a, 0.35 * sin(a)],
      });
    }
    S.b('m1').tor(
      0.98,
      0.05,
      { c: 0xc8963c, c2: 0x4a3014, p: [0, 0.55, -0.15], r: [1.57, 0, 0.5], s: [1, 0.8, 1] },
      3.6,
      20,
    );

    // what she picks up to defend herself. Along +z
    S.b('mast')
      .cyl(0.17, 0.12, 7.2, { c: W, c2: W2, p: [0, 0, 1.2], r: [1.57, 0, 0] }, 8)
      .cone(0.17, 1.5, { c: 0xe8d8b0, c2: W, p: [0, 0, 5.5], r: [1.57, 0, 0] }, 5)
      .cone(0.07, 0.8, { c: 0xe8d8b0, c2: W, p: [0.13, 0.05, 4.9], r: [1.35, 0.25, 0] }, 4)
      .cyl(0.08, 0.08, 2.6, { c: W, c2: W2, p: [0, 0, 2.6], r: [0, 0, 1.75] }, 6)
      .ext(
        [
          [-1.1, 0],
          [1.05, 0],
          [0.8, -0.7],
          [0.35, -0.5],
          [0.1, -1.25],
          [-0.4, -0.6],
          [-0.9, -1.0],
        ],
        0.05,
        { c: 0xb8c4b0, c2: 0x3a4a4a, p: [0, 0, 2.55], r: [1.3, 0, 0.15] },
      );
    for (let i = 0; i < 4; i++) S.tor(0.17, 0.04, { c: 0xc8963c, p: [0, 0, 3.4 + i * 0.2] }, TAU, 9);

    SOFT_ARMS.forEach((l) => {
      const r0 = 0.36;
      S.rope(
        l,
        [0, 0, 1],
        [1.05, 0.95, 0.8, 0.62, 0.44, 0.2].map((v) => v * r0),
        { c: C, c2: P, ring: 0.05 },
        7,
        9,
      );
      l.forEach((n, i) => {
        for (let k = 0; k < 4; k++) {
          const f = (i + (k + 0.5) / 4) / l.length;
          const r = r0 * (1.02 - f * 0.72);
          for (const s of S2) {
            S.b(n).cyl(
              r * 0.24,
              r * 0.32,
              0.1,
              { c: P, c2: V, p: [s * r * 0.42, -r * 0.86, (k + 0.5) / 4], r: [0, 0, s * 0.45] },
              6,
            );
          }
        }
      });
    });
  },
  { outline: 0.05, seg: 1 },
);
