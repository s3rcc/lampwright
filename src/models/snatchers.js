// Foes that seize a hero (src/game/foes/snatchers.js). Their outline shows where the hero ends up: in the vines, in
// the cage, under the bell. Faces nobody can see are left out; bars and vines have few sides.
import { FOES, mk, ringN, eyes } from './foes.js';
import { TAU } from '../core/utils.js';

const VINE = { c: 0x8fc25a, c2: 0x2f5a30 };
const BRASS = { c: 0xd09a48, c2: 0x5a3420 };
const IRON = { c: 0x6a4a52, c2: 0x2a181e };
const HIDE = { c: 0x2f9a94, c2: 0x12305a };

const CAGE = { r: 0.78, h: 2, door: 0.62 }; // half the opening, in radians

Object.assign(FOES, {
  // ---- Sunken Wood: a white trumpet flower on a stalk, with two long vines for arms
  bindweed: mk(
    {
      bulb: [null, 0, 0.3, 0],
      stalk: ['bulb', 0, 0.25, 0],
      neck: ['stalk', 0, 0.8, 0],
      head: ['neck', 0, 0.6, 0.05],
      armL: ['stalk', 0.12, 0.6, 0.05],
      foreL: ['armL', 0.62, 0, 0],
      armR: ['stalk', -0.12, 0.6, 0.05],
      foreR: ['armR', -0.62, 0, 0],
    },
    (g, I) => {
      g.b(I.bulb).ico(0.42, { c: 0x6a5238, c2: 0x2c2018, s: [1, 0.8, 1] }, 1);
      ringN(5, (a) => {
        const [x, z] = [Math.sin(a), Math.cos(a)];
        g.tube(
          [
            [x * 0.3, 0, z * 0.3],
            [x * 0.62, 0.02, z * 0.62],
            [x * 0.95, -0.28, z * 0.95],
          ],
          0.1,
          { c: 0x5a4430, c2: 0x2c2018 },
          3,
          0.02,
        );
      });
      g.b(I.stalk).cyl(0.09, 0.16, 0.85, { ...VINE, p: [0, 0.4, 0] }, 6);
      g.b(I.neck).cyl(0.07, 0.09, 0.66, { ...VINE, p: [0, 0.3, 0.02] }, 6);
      for (const s of [-1, 1]) {
        g.b(I.stalk).ext(
          [
            [0, 0],
            [s * 0.3, 0.2],
            [s * 0.62, 0.05],
            [s * 0.3, -0.16],
          ],
          0.04,
          { ...VINE, p: [0, 0.18, -0.08], r: [-0.4, 0, 0] },
        );
      }
      g.b(I.head)
        .lathe(
          [
            [0.08, -0.12],
            [0.15, 0.16],
            [0.3, 0.34],
            [0.62, 0.44],
          ],
          { c: 0xfff4f8, c2: 0xc88ab0, r: [1.15, 0, 0] },
          10,
        )
        // the inside, seen from the front: the same way back down
        .lathe(
          [
            [0.61, 0.45],
            [0.26, 0.34],
            [0.01, 0.12],
          ],
          { c: 0xd8b0cc, c2: 0x6a1f5a, r: [1.15, 0, 0] },
          10,
        )
        .cone(0.13, 0.5, { c: 0xffe070, glow: 1.4, p: [0, 0.14, 0.32], r: [1.15, 0, 0] }, 5);
      for (const [n, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        g.b(I['arm' + n]).cyl(0.075, 0.085, 0.66, { ...VINE, p: [s * 0.31, 0, 0], r: [0, 0, 1.57] }, 5);
        g.b(I['fore' + n]).tube(
          [
            [0, 0, 0],
            [s * 0.35, 0.04, 0.05],
            [s * 0.62, 0, 0.3],
            [s * 0.5, -0.02, 0.62],
          ],
          0.075,
          VINE,
          6,
          0.025,
        );
        g.cone(0.07, 0.26, { c: 0xe8f0a0, p: [s * 0.4, 0.13, 0.08] }, 4);
      }
    },
  ),

  // ---- Brass Necropolis: a cage that walks. The front is a double door
  gaoler: mk(
    {
      body: [null, 0, 0.34, 0],
      roof: ['body', 0, CAGE.h, 0],
      doorL: ['body', Math.sin(CAGE.door) * CAGE.r, 0, Math.cos(CAGE.door) * CAGE.r],
      doorR: ['body', -Math.sin(CAGE.door) * CAGE.r, 0, Math.cos(CAGE.door) * CAGE.r],
      lFL: ['body', 0.5, 0, 0.45],
      lFR: ['body', -0.5, 0, 0.45],
      lBL: ['body', 0.5, 0, -0.45],
      lBR: ['body', -0.5, 0, -0.45],
    },
    (g, I) => {
      const { r, h, door } = CAGE;
      const bar = (x, z) => g.cyl(0.045, 0.045, h, { ...BRASS, p: [x, h / 2, z] }, 4);
      g.b(I.body).cyl(r + 0.1, r - 0.06, 0.2, { ...IRON }, 10);
      for (let i = 0; i < 8; i++) {
        const a = door + (i / 7) * (TAU - 2 * door);
        bar(Math.sin(a) * r, Math.cos(a) * r);
      }
      g.tor(r, 0.05, { c: 0xe8b860, p: [0, h * 0.55, 0], r: [-1.57, 0, Math.PI * 1.5 + door] }, TAU - 2 * door, 10);
      g.b(I.roof)
        .cyl(r + 0.08, r + 0.12, 0.16, { ...IRON }, 10)
        .cone(r + 0.02, 0.62, { ...BRASS, p: [0, 0.38, 0] }, 8)
        .tor(0.17, 0.05, { c: 0xe8b860, p: [0, 0.82, 0] }, TAU, 8)
        .box(0.6, 0.24, 0.16, { c: 0x2a181e, p: [0, 0.14, r - 0.08] });
      eyes(g, 0.15, 0.15, r + 0.02, 0.075, 0xff5030, 2.4);
      for (const [n, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        // each half hangs on its hinge and reaches to the middle
        const w = Math.sin(door) * r - 0.03;
        g.b(I['door' + n]);
        for (const k of [0.5, 1]) bar(-s * w * k, 0.14 * k);
        for (const y of [0.25, h * 0.55, h - 0.15]) {
          g.box(w, 0.07, 0.05, { c: 0xe8b860, p: [(-s * w) / 2, y, 0.08], r: [0, s * 0.28, 0] });
        }
      }
      for (const k of ['lFL', 'lFR', 'lBL', 'lBR']) {
        g.b(I[k])
          .cyl(0.1, 0.07, 0.26, { ...IRON, p: [0, -0.14, 0] }, 5)
          .box(0.24, 0.1, 0.32, { ...BRASS, p: [0, -0.28, 0.05] });
      }
    },
    0.04,
  ),

  // ---- Tidal Abyss: a bell with teeth, and a lamp to look at
  swallower: mk(
    {
      body: [null, 0, 1.75, 0],
      lure: ['body', 0, 0.62, 0.3],
      a1: ['body', 0.5, -0.08, 0.45],
      a2: ['body', -0.5, -0.08, 0.45],
      a3: ['body', 0.5, -0.08, -0.45],
      a4: ['body', -0.5, -0.08, -0.45],
    },
    (g, I) => {
      g.b(I.body)
        .dome(0.86, { ...HIDE, s: [1, 0.95, 1.08] }, 1.57, 12)
        .cyl(0.9, 0.8, 0.16, { c: 0xff8aa8, c2: 0x7a2448, p: [0, -0.06, 0], s: [1, 1, 1.08], open: true }, 12);
      ringN(10, (a) =>
        g.cone(0.11, 0.5, { c: 0xf4f0d8, p: [Math.sin(a) * 0.8, -0.32, Math.cos(a) * 0.86], r: [Math.PI, 0, 0] }, 4),
      );
      eyes(g, 0.44, 0.3, 0.72, 0.13, 0xffe070, 1.1);
      g.ext(
        [
          [0, 0],
          [-0.5, 0.42],
          [-0.62, 0],
        ],
        0.06,
        { ...HIDE, p: [0, 0.6, -0.35], r: [0, -1.57, 0] },
      );
      g.b(I.lure)
        .tube(
          [
            [0, 0, 0],
            [0, 0.62, 0.3],
            [0, 0.5, 1.05],
          ],
          0.05,
          HIDE,
          5,
          0.025,
        )
        .sph(0.13, { c: 0x9affd8, glow: 2.2, p: [0, 0.4, 1.1] }, 7);
      for (const k of ['a1', 'a2', 'a3', 'a4']) {
        g.b(I[k]).tube(
          [
            [0, 0, 0],
            [0.08, -0.5, 0.05],
            [-0.06, -1.15, 0],
          ],
          0.09,
          { c: 0x3fb0a0, c2: 0x12305a },
          5,
          0.02,
        );
      }
    },
    0.04,
  ),
});
