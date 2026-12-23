// What the bosses draw with. Their blows are six to twelve steps wide, so these are painted larger than the ones for
// heroes: a pixel stays about the same size on the screen.
import * as Q from './kit.mjs';
const { S, K, TAU, tone, clamp, smooth, rand, noise2, out3, mix } = Q;

const crescent = (s) => Math.sin(Math.PI * clamp(s * 0.9 + 0.07)) ** 0.7;
const big = (o) => ({ at: 'lay', ref: 88, size: [204, 204], ...o });

/** a solid with a dark outline: the outline of every piece first, then the pieces. l: [points, tone] */
const solid = (p, l, w = 1.5) => {
  for (const [q] of l) {
    const m = q.reduce((a, b) => [a[0] + b[0] / q.length, a[1] + b[1] / q.length], [0, 0]);
    p.poly(
      q.map(([x, y]) => {
        const d = Math.hypot(x - m[0], y - m[1]) || 1;
        return [x + ((x - m[0]) / d) * w, y + ((y - m[1]) / d) * w];
      }),
      tone(0),
    );
  }
  for (const [q, c] of l) p.poly(q, tone(c));
};

/** a stone turned by h, with facets that keep their light */
const stone = (p, x, y, r, h, i = 4) => {
  const n = 8;
  const at = (j, k = 1) => {
    const a = (j / n) * TAU + h;
    const q = r * (0.82 + rand(j % n, 5) * 0.3) * k;
    return [x + K(a) * q, y + S(a) * q];
  };
  const l = [];
  for (let j = 0; j < n; j++) {
    const a = ((j + 0.5) / n) * TAU + h;
    const lit = -K(a) * 0.55 - S(a) * 0.8;
    l.push([[at(j), at(j + 1), [x - r * 0.16, y - r * 0.2]], i + (lit > 0.5 ? 2 : lit > 0 ? 1 : lit > -0.6 ? -1 : -2)]);
  }
  p.poly(
    Array.from({ length: n }, (_, j) => at(j, 1 + 1.7 / r)),
    tone(0),
  );
  for (const [q, c] of l) p.poly(q, tone(c));
};

export const GIANT = {
  // ------------------------------------------------------------ swings
  // something very heavy going past: a white lip, long gouges, splinters
  rend: big({
    d: 0.42,
    n: 9,
    draw(p, t) {
      const o = { R: 88, W: 47, span: 2.6, sweep: 0.12, tear: 0.26, hold: 0.07, cool: 1.1, seed: 4, rough: 2 };
      Q.smear(p, t, {
        ...o,
        width: (s) => crescent(s) * (0.72 + s * 0.32),
        look: (q, s, age, u, r, n) => Q.blade(q, n, 0.045) + (n > 0.62 ? (n - 0.62) * (1 - q) * 1.6 : 0),
      });
      Q.flecks(p, t, { ...o, n: 20, v: 190, life: 0.3, len: 12, seed: 6, late: 0.05 });
      Q.flecks(p, t, { ...o, n: 13, v: 120, life: 0.34, round: 1, seed: 7, deep: 26 });
    },
  }),
  // four claws of something with a hand as wide as a door
  rake: big({
    d: 0.4,
    n: 9,
    draw(p, t) {
      for (const [i, R] of [88, 73, 58, 43].entries()) {
        const o = { R, W: 13 - i, span: 2.45 - i * 0.12, sweep: 0.09, tear: 0.2, hold: 0.05, seed: i * 7, rough: 1 };
        Q.smear(p, t - i * 0.014, { ...o, width: crescent, look: (q, s, age, u, r, n) => Q.blade(q, n, 0.17) });
        Q.flecks(p, t - i * 0.014, { ...o, n: 8, v: 130, life: 0.28, len: 8, seed: i + 2 });
      }
    },
  }),
  // a wall of water swung like a blade
  swell: big({
    d: 0.46,
    n: 10,
    draw(p, t) {
      const o = { R: 85, W: 44, span: 2.8, sweep: 0.14, tear: 0.27, hold: 0.07, cool: 1.1, seed: 12, rough: 4 };
      Q.smear(p, t, {
        ...o,
        width: crescent,
        look: (q, s, age, u, r, n) => {
          // foam on the crest, and water drawn out thin behind it
          const foam = Q.fbm(u * 13, r * 0.22, 3);
          return Math.max((0.26 - q) * 2.9 * (0.35 + foam * 1.3), (1 - q) ** 1.2 * (0.18 + n * 0.62));
        },
      });
      Q.flecks(p, t, { ...o, n: 34, v: 170, life: 0.38, round: 1, seed: 8, deep: 6, away: 1.6 });
    },
  }),
  // what follows a limb that goes round: the limb is at the right, the trail behind it. Turned in the game
  trail: big({
    d: 0.21,
    n: 3,
    loop: 1,
  }),

  // ------------------------------------------------------------ on the floor
  // a floor that burns: crust, and what glows between the plates
  burn: {
    veil: [0.75, 0.9, 1],
    at: 'lay',
    ref: 40,
    size: [92, 92],
    d: 0.8,
    n: 8,
    loop: 1,
  },

  // ------------------------------------------------------------ in the air
  // a gobbet of the sea
  drop: {
    veil: [0.7, 0.85, 1],
    at: 'along',
    ref: 11,
    size: [58, 34],
    origin: [40, 17],
    d: 0.32,
    n: 6,
    loop: 1,
  },
  // a pearl with somebody's face in it, nearly
  pearl: {
    veil: [0.55, 0.7, 0.9],
    at: 'stand',
    ref: 12,
    size: [38, 38],
    d: 0.6,
    n: 6,
    loop: 1,
  },
  // a block out of somebody's tomb
  boulder: {
    solid: 1,
    at: 'stand',
    ref: 16,
    size: [44, 44],
    d: 0.6,
    n: 8,
    loop: 1,
  },
  // a cask from the hold, end over end
  cask: {
    solid: 1,
    at: 'stand',
    ref: 16,
    size: [52, 52],
    d: 0.6,
    n: 8,
    loop: 1,
  },
  // a puffball that is about to: played by how near it is
  pod: {
    solid: 1,
    at: 'stand',
    ref: 20,
    size: [64, 60],
    origin: [32, 48],
    d: 1,
    n: 10,
    hold: 1,
  },

  // ------------------------------------------------------------ out of the floor
  // living rock, thrust up and gone again
  spike: {
    solid: 1,
    at: 'stand',
    ref: 40,
    size: [92, 84],
    origin: [46, 74],
    d: 0.8,
    n: 12,
  },
  // ice does the same, but it breaks
  icespike: {
    at: 'stand',
    ref: 40,
    size: [92, 84],
    origin: [46, 74],
    d: 0.7,
    n: 11,
  },
  // a headstone comes up out of its row
  tomb: {
    solid: 1,
    at: 'stand',
    ref: 40,
    size: [76, 84],
    origin: [38, 74],
    d: 1,
    n: 13,
  },
  // every grave has two hands
  hand: {
    solid: 1,
    at: 'stand',
    ref: 40,
    size: [92, 104],
    origin: [46, 92],
    d: 0.9,
    n: 14,
  },
  // spines that stay where they fell
  spines: {
    solid: 1,
    at: 'stand',
    ref: 40,
    size: [88, 76],
    origin: [44, 66],
    d: 1.1,
    n: 11,
  },
};
