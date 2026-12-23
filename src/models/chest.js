// The chest a gift comes in. Two bones and few triangles: a box, and a lid that swings on its back edge.
// +z is the side with the lock.
import { mk } from './folk.js';

const WOOD = 0x8a4f2c;
const DARK = 0x3a1c18;
const IRON = 0xe0ab52;
const IRON2 = 0x8a5a24;
const W = 1.5;
const D = 0.96;
const HINGE = 0.62;

/** a slice through the lid, seen from the side; the hinge is at 0, 0 */
const arch = (r) =>
  [0, 0.25, 0.5, 0.75, 1].map((k) => {
    const a = Math.PI * (1 - k);
    return [D / 2 + Math.cos(a) * (D / 2 + r), Math.sin(a) * (0.4 + r)];
  });

export const CHEST = mk(
  { body: [null, 0, 0, 0], lid: ['body', 0, HINGE, -D / 2] },
  (g, I) => {
    g.b(I.body);
    g.box(W, HINGE - 0.08, D, { c: WOOD, c2: DARK, p: [0, HINGE / 2 + 0.04, 0] });
    g.box(W + 0.12, 0.12, D + 0.12, { c: IRON2, c2: DARK, p: [0, 0.06, 0] });
    // what is inside is only ever seen as light
    g.box(W - 0.2, 0.03, D - 0.2, { c: 0xe8923a, glow: 0.35, p: [0, HINGE + 0.005, 0] });
    for (const s of [-1, 1]) {
      g.box(0.17, HINGE - 0.1, D + 0.07, { c: IRON, c2: IRON2, p: [s * 0.52, HINGE / 2 + 0.05, 0] });
      g.box(0.08, 0.1, 0.34, { c: IRON, p: [s * (W / 2 + 0.05), 0.38, 0] });
    }
    g.box(W + 0.05, 0.09, 0.06, { c: IRON, c2: IRON2, p: [0, HINGE - 0.05, D / 2 + 0.01] });

    // from here on measured from the hinge
    g.b(I.lid);
    // the slice runs along z, so it is drawn sideways and turned
    const side = (r, w, x, o) => g.ext(arch(r), w, { p: [x, 0, 0], r: [0, -Math.PI / 2, 0], ...o });
    side(0, W, 0, { c: 0xa8623a, c2: 0x6a3820 });
    for (const s of [-1, 1]) side(0.05, 0.17, s * 0.52, { c: IRON, c2: IRON2 });
    g.box(0.34, 0.36, 0.1, { c: 0xffd070, c2: IRON, p: [0, 0.02, D + 0.07] });
    g.box(0.08, 0.15, 0.04, { c: 0x2a1010, p: [0, 0, D + 0.13] });
  },
  () => {},
);
