// The Last Ferry and what stands along its road. The bow points to +z. The deck lies at 0.5 and has the shape of
// onDeck() in world/field.js: whoever sees planks can stand on them.
import { TAU } from '../core/utils.js';
import { Geo } from '../render/geo.js';
import { FOES, mk } from './foes.js';
import { addProp } from './props.js';

const WOOD = { c: 0x7a4e34, c2: 0x33201c };
const PLANK = { c: 0xa87444, c2: 0x8a5c38 };
const DARK = { c: 0x4a3028, c2: 0x241614 };
const IRON = { c: 0x5c6070, c2: 0x2a2c38 };
const GOLD = { c: 0xd8a24a, c2: 0x7a5020 };
const LAMP = { c: 0xffc85a, c2: 0xffb040, glow: 1.7 };
const SHELL = { c: 0x3a3458, c2: 0x14121f };
const STAR = { c: 0xffe6a0, c2: 0xffb84a, glow: 1.6 };
const FLAT = [-Math.PI / 2, 0, 0]; // an outline drawn in x and -z, laid down and raised by its thickness

/** the outline of the ferry, w and l times its size */
const plan = (w, l) =>
  [
    [-0.82, -3.9],
    [0.82, -3.9],
    [1, -3.3],
    [1, 2.14],
    [0.2, 3.9],
    [-0.2, 3.9],
    [-1, 2.14],
    [-1, -3.3],
  ].map(([x, z]) => [x * 1.75 * w, -z * l]);

const memo = new Map();

/** a thing that is built once, when it is first needed */
const M = (id, make) =>
  addProp(id, () => {
    if (!memo.has(id)) {
      const g = new Geo();
      make(g);
      memo.set(id, g.build());
    }
    return memo.get(id);
  });

const bell = (g, x, y, z, s = 1) =>
  g.lathe(
    [
      [0.32, 0],
      [0.2, 0.18],
      [0.16, 0.46],
      [0.02, 0.5],
    ].map(([w, h]) => [w * s, h * s]),
    { ...GOLD, p: [x, y, z] },
    9,
  );

M('lastferry', (g) => {
  g.ext(plan(0.92, 0.97), 0.3, { ...DARK, p: [0, 0, 0], r: FLAT });
  g.ext(plan(1.04, 1.02), 0.13, { ...WOOD, p: [0, 0.28, 0], r: FLAT });
  g.ext(plan(1, 1), 0.1, { ...PLANK, p: [0, 0.4, 0], r: FLAT });
  // seams between the planks
  for (const x of [-1.05, -0.35, 0.35, 1.05]) g.box(0.04, 0.02, 5.6, { ...DARK, p: [x, 0.5, -0.8] });
  // a rail of posts and rope: low, for foes climb over it wherever they like
  for (const s of [-1, 1]) {
    const posts = [-3.4, -1.7, 0, 1.9];
    for (const z of posts) g.box(0.14, 0.5, 0.14, { ...WOOD, p: [s * 1.68, 0.72, z] });
    g.tube(
      posts.flatMap((z, i) => [[s * 1.68, 0.92, z], ...(i < 3 ? [[s * 1.7, 0.74, z + 0.85]] : [])]),
      0.035,
      { c: 0xe4d2a4, c2: 0x8a7048 },
      12,
    );
  }
  // the bow: a stem bent back over an iron ram
  g.tube(
    [
      [0, 0.1, 3.7],
      [0, 0.9, 4.35],
      [0, 1.9, 4.2],
      [0, 2.3, 3.7],
    ],
    0.17,
    WOOD,
    8,
    0.08,
  );
  g.cone(0.42, 1.5, { ...IRON, p: [0, 0.36, 4.7], r: [Math.PI / 2, 0, 0] }, 6);
  for (const z of [3.7, 4.1]) g.tor(0.36, 0.06, { ...GOLD, p: [0, 0.36, z] }, TAU, 8);
  // the mast, with the lamp that has to arrive
  g.cyl(0.09, 0.15, 4.2, { ...WOOD, p: [0, 2.5, 0.9] }, 7);
  g.box(1.5, 0.1, 0.1, { ...WOOD, p: [0, 4.3, 0.9] });
  g.cyl(0.26, 0.2, 0.5, { ...LAMP, p: [0, 3.62, 1.24] }, 6);
  g.cone(0.36, 0.3, { ...IRON, p: [0, 4.0, 1.24] }, 6);
  g.box(0.05, 0.05, 0.5, { ...IRON, p: [0, 4.18, 1.08] });
  for (const s of [-1, 1]) {
    g.ext(
      [
        [0, 0],
        [0.5, 0],
        [0.4, -0.7],
        [0.25, -0.5],
        [0.08, -0.85],
      ],
      0.03,
      { c: 0x3f8a80, c2: 0x1c4448, p: [s * 0.62 - 0.25, 4.26, 0.9] },
    );
  }
  // the bell at the stern
  for (const s of [-1, 1]) g.box(0.13, 1.7, 0.13, { ...WOOD, p: [s * 0.46, 1.35, -3.5] });
  g.box(1.2, 0.14, 0.18, { ...WOOD, p: [0, 2.2, -3.5] });
  bell(g, 0, 1.58, -3.5);
  // a rack for the casks
  for (const s of [-1, 1]) g.box(0.1, 0.24, 1.9, { ...DARK, p: [s * 1.42, 0.6, -2.3] });
});

M('oilcask', (g) => {
  g.lathe(
    [
      [0, 0],
      [0.26, 0],
      [0.36, 0.38],
      [0.26, 0.76],
      [0, 0.76],
    ],
    { c: 0x9a6238, c2: 0x4a2c20 },
    9,
  );
  for (const y of [0.16, 0.6]) g.tor(0.325, 0.035, { ...GOLD, p: [0, y, 0], r: [Math.PI / 2, 0, 0] }, TAU, 9);
});

/** the bell at the harbour that calls the ferry: a post with an arm, a coil of rope and a cask at its foot */
M('bellpost', (g) => {
  g.cyl(0.62, 0.72, 0.22, { c: 0x6a566c, c2: 0x2a2034, p: [0, 0.11, 0] }, 8);
  g.box(0.24, 2.9, 0.24, { ...WOOD, p: [-0.3, 1.6, 0] });
  g.box(1.3, 0.18, 0.22, { ...WOOD, p: [0.12, 2.95, 0] });
  g.box(0.12, 0.8, 0.14, { ...DARK, p: [-0.02, 2.62, 0], r: [0, 0, -0.75] });
  g.cone(0.2, 0.3, { ...GOLD, p: [-0.3, 3.2, 0] }, 4);
  g.cyl(0.03, 0.03, 0.3, { ...IRON, p: [0.5, 2.75, 0] }, 5);
  bell(g, 0.5, 1.85, 0, 1.5);
  g.cyl(0.02, 0.02, 0.5, { c: 0xe4d2a4, c2: 0x8a7048, p: [0.5, 1.62, 0] }, 4);
  g.oct(0.16, { ...LAMP, p: [-0.3, 2.3, 0.24] });
  for (const y of [0.28, 0.38]) g.tor(0.26, 0.06, { c: 0xe4d2a4, c2: 0x8a7048, p: [0.34, y, 0.2], r: FLAT }, TAU, 9);
});

/** an oil seep: a ring of stones round something black that shines */
M('seep', (g) => {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.2;
    g.ico(
      0.24 + (i % 3) * 0.05,
      {
        c: 0x6a6a74,
        c2: 0x2a2a34,
        p: [Math.sin(a) * 1.08, 0.06, Math.cos(a) * 1.08],
        r: [i, a, 0],
        s: [1.2, 0.7, 0.9],
      },
      0,
    );
  }
  g.cyl(0.98, 1, 0.05, { c: 0x120e14, c2: 0x120e14, p: [0, 0.03, 0] }, 14);
  for (const [x, z, r] of [
    [0.3, 0.2, 0.17],
    [-0.35, 0.3, 0.11],
    [-0.05, -0.42, 0.13],
  ]) {
    g.sph(r, { c: 0xe8a040, c2: 0x6a3a10, glow: 0.8, p: [x, 0.04, z], s: [1, 0.5, 1] }, 6);
  }
});

/** one pile of a sluice; they stand side by side across the road */
M('sluice', (g) => {
  g.box(1.24, 2.1, 0.22, { ...WOOD, p: [0, 0.85, 0] });
  for (const y of [0.55, 1.5]) g.box(1.3, 0.16, 0.32, { ...IRON, p: [0, y, 0] });
  g.cone(0.17, 0.4, { ...GOLD, p: [0, 2.08, 0] }, 4);
});

/** the shell a star has grown round itself: black plates, and light in the cracks between them */
M('starshell', (g) => {
  g.sph(2.5, { ...STAR, p: [0, 1.5, 0], s: [1, 0.92, 1] }, 12);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 26; i++) {
    const y = 1 - (i / 25) * 1.45;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = i * golden;
    const [X, Y, Z] = [Math.sin(a) * r, y, Math.cos(a) * r];
    g.ico(
      0.95 + (i % 4) * 0.1,
      { ...SHELL, p: [X * 2.4, 1.5 + Y * 2.2, Z * 2.4], r: [Math.acos(Y), a, i], s: [1, 0.42, 1] },
      0,
    );
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3;
    g.oct(0.5, { ...SHELL, p: [Math.sin(a) * 3.1, 0.2, Math.cos(a) * 3.1], r: [0.4, a, 0.3], s: [0.6, 1.5, 0.6] });
  }
});

// ------------------------------------------------------------ what the star answers with
Object.assign(FOES, {
  starstone: mk({ body: [null, 0, 0.6, 0] }, (g, I) => {
    g.b(I.body).ico(0.42, { ...STAR }, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      g.oct(0.34, { ...SHELL, p: [Math.sin(a) * 0.4, (i % 2) * 0.3 - 0.12, Math.cos(a) * 0.4], r: [i, a, 0] });
    }
  }),
  starspire: mk({ body: [null, 0, 0, 0] }, (g, I) => {
    g.b(I.body).cone(0.44, 2.9, { c: 0x9a8ae0, c2: 0x2a2450, p: [0, 1.4, 0] }, 5);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.5;
      g.cone(
        0.24,
        1.1 + (i % 2) * 0.4,
        { c: 0x7a6ac8, c2: 0x221e40, p: [Math.sin(a) * 0.5, 0.45, Math.cos(a) * 0.5], r: [0.35, a, 0] },
        4,
      );
    }
    g.oct(0.24, { ...STAR, p: [0, 3.05, 0], s: [0.8, 1.5, 0.8] });
  }),
});
