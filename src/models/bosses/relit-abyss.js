// The bosses of the Tidal Abyss as they get up again: Orrhal, Vael.
import { model } from '../../render/sculpt.js';
import { FOES } from '../foes.js';
import { TAU } from '../../core/utils.js';

const S2 = [-1, 1];
const sin = Math.sin;
const cos = Math.cos;

const ringN = (n, f) => {
  for (let i = 0; i < n; i++) f((i / n) * TAU, i);
};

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
