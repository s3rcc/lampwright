// Things that stand or move on the set of a scene (src/game/scenes). One bone each, so a rig can carry them about.
import { Geo } from '../render/geo.js';
import { TAU } from '../core/utils.js';

const IRON = 0x4a4c62;
const DARK = 0x282a3a;
const GOLD = 0xffc65a;
const WOOD = 0x7a5136;
const HOT = 0xffa030;

const one = (draw) => ({
  bones: { root: [null, 0, 0, 0] },
  outline: 0.03,
  geo() {
    const g = new Geo();
    draw(g.b(0));
    return g.build();
  },
});

export const STAGECRAFT = {
  /** a round floor for four on a chain that goes up out of the picture, with a lamp in the crown. The floor is at 0.22 */
  lift: one((g) => {
    g.cyl(2.1, 1.9, 0.22, { c: WOOD, c2: 0x43291c, p: [0, 0.11, 0] }, 16);
    g.tor(2.08, 0.07, { c: GOLD, p: [0, 0.2, 0], r: [Math.PI / 2, 0, 0] }, TAU, 20);
    g.tor(1.2, 0.03, { c: DARK, p: [0, 0.22, 0], r: [Math.PI / 2, 0, 0] }, TAU, 16);
    // the posts stand behind and at the sides, so that nobody's face is covered
    for (const a of [Math.PI, Math.PI * 1.45, Math.PI * 0.55]) {
      const x = Math.sin(a);
      const z = Math.cos(a);
      g.tube(
        [
          [x * 1.95, 0.2, z * 1.95],
          [x * 2.0, 1.6, z * 2.0],
          [x * 1.5, 2.9, z * 1.5],
          [x * 0.2, 3.6, z * 0.2],
        ],
        0.075,
        { c: IRON, c2: DARK },
        7,
        0.05,
      );
    }
    g.cyl(0.3, 0.42, 0.16, { c: GOLD, p: [0, 3.66, 0] }, 8);
    g.oct(0.24, { c: HOT, glow: 1.8, p: [0, 3.32, 0], s: [1, 1.5, 1] });
    for (let i = 0; i < 26; i++) {
      g.tor(
        0.13,
        0.035,
        { c: i % 2 ? IRON : DARK, p: [0, 3.86 + i * 0.36, 0], r: [0, (i % 2) * 1.57, 0], s: [1, 1.6, 1] },
        TAU,
        6,
      );
    }
  }),

  /** a heap of wax with one candle that is still good */
  candle: one((g) => {
    g.cyl(0.24, 0.36, 0.1, { c: 0xe8d2a4, c2: 0xa5835a, p: [0, 0.05, 0] }, 9);
    g.cyl(0.1, 0.14, 0.4, { c: 0xf6e6c4, c2: 0xc9a873, p: [0, 0.28, 0] }, 8);
    g.cyl(0.07, 0.09, 0.18, { c: 0xe8d2a4, p: [0.19, 0.15, 0.05] }, 7);
    g.cyl(0.06, 0.08, 0.11, { c: 0xe8d2a4, p: [-0.16, 0.13, 0.12] }, 7);
  }),
};
