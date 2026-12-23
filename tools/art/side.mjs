// Effects seen from the side. 'along' runs from one point of the world to another, 'stand' stands on its spot and
// faces the camera, 'wall' stands across the way the hero looks.
import * as Q from './kit.mjs';
const { S, K, TAU, tone, clamp, smooth, rand, noise2, out3, rng } = Q;

const LINKS = (p, chain) => {
  for (let i = 0; i < 24; i++) {
    const x = i * 9;
    if (chain) {
      if (i % 2) {
        p.rect(x, -1, 10, 3, tone(0));
        p.line(x, 0, x + 9, 0, tone(5));
      } else {
        p.ellipse(x + 4.5, 0.5, 6.4, 3.9, tone(0));
        p.ellipse(x + 4.5, 0.5, 5.4, 2.9, tone(4));
        p.line(x + 1.5, -1.5, x + 7, -1.5, tone(6));
        p.rect(x + 2, 0, 5, 1, tone(0));
      }
    } else {
      for (let q = 0; q < 9; q++) {
        const f = ((x + q) % 6) / 6;
        p.px(x + q, -2, tone(1));
        p.px(x + q, -1, tone(f < 0.5 ? 6 : 3));
        p.px(x + q, 0, tone(f > 0.2 && f < 0.7 ? 5 : 2));
        p.px(x + q, 1, tone(1));
      }
    }
  }
};

/** tongues trailing behind something quick, pointing left */
const tongues = (p, x0, len, w, f, i = 5) => {
  p.shade(x0 - len, -w - 3, x0, w + 3, (x, y, o) => {
    const u = (x0 - x) / len;
    const e = w * (1 - u) ** 0.8 * (0.75 + 0.5 * noise2(u * 5 - f * 1.7, y * 0.35 + 2));
    const v = Math.abs(y) / e;
    if (v > 1) return;
    if (noise2(x * 0.11 + f * 1.3, y * 0.5) < u * 0.75 - 0.1) return;
    o.c = tone((v < 0.35 ? i + 1 : v < 0.7 ? i - 1 : i - 3) - u * 2.2);
  });
};

/** an iron gauntlet, clenched, knuckles to the right: four fingers over each other, the thumb across them */
const fist = (p, x, k = 1, hot = 0) => {
  const box = (x0, y0, x1, y1, r, i) => {
    p.shade(x + x0 * k - 1, y0 * k - 1, x + x1 * k + 1, y1 * k + 1, (X, Y, o) => {
      const u = (X - x) / k;
      const v = Y / k;
      const dx = Math.max(x0 + r - u, u - (x1 - r), 0);
      const dy = Math.max(y0 + r - v, v - (y1 - r), 0);
      const d = r - Math.hypot(dx, dy);
      if (d < 0) return;
      if (d < 1.2) return void (o.c = tone(0));
      const l = (v - y0) / (y1 - y0);
      o.c = tone(clamp(i + hot + (l < 0.3 ? 2 : l > 0.72 ? -1.6 : 0) + (u > x1 - 3.4 ? 1 : 0), 1, 7));
    });
  };
  box(-29, -11, -15, 11, 3, 3); // the cuff
  box(-19, -13.5, -13, 13.5, 2, 5);
  box(-15, -15, 9, 14, 6, 4); // the back of the hand
  for (let i = 0; i < 4; i++) box(3, -16.5 + i * 7.6, 18 - (i === 3 ? 3 : i === 0 ? 1.5 : 0), -7.5 + i * 7.6, 3.6, 4);
  box(-7, 3, 11, 11.5, 4, 5); // the thumb
  for (const y of [-6, 6]) p.rect(x - 24 * k, y * k, 2, 2, tone(6));
};

/** lines of air behind something heavy */
const air = (p, x, w, l, f, i = 6) => {
  for (let j = 0; j < 9; j++) {
    const y = ((j / 8) * 2 - 1) * w;
    const L = l * (0.35 + 0.65 * rand(j, f)) * (1 - Math.abs(y / w) * 0.45);
    p.line(x - L, y, x, y, tone(j % 3 ? i - 2 : i));
    if (j % 2) p.line(x - L * 0.6, y + 1, x, y + 1, tone(i - 3));
  }
};

/** a shaft with a head to the right */
const shaft = (p, L, i = 4) => {
  p.rect(-L, -2, L, 4, tone(0));
  p.rect(-L, -1, L, 2, tone(i));
  p.line(-L, -1, 0, -1, tone(i + 1.4));
};

const shieldEdge = (y) =>
  y < 26 ? 16 - (y < 3 ? (3 - y) * 1.2 : 0) : 16 * Math.sqrt(Math.max(0, 1 - ((y - 26) / 21) ** 1.9));

/** one tall shield of light. y from the top, 0 to 46 */
const shield = (p, t, broken = 0) => {
  const sweep = ((t / 0.6) % 1) * 90 - 20;
  p.shade(-19, -48, 19, 0, (X, Y, o) => {
    const y = 47 + Y;
    const w = shieldEdge(y);
    let x = X;
    if (broken) {
      const cell = Math.floor((X + 20) / 8) * 7 + Math.floor(y / 9);
      if (rand(cell, 5) < broken * 1.25) return;
    }
    const d = w - Math.abs(x);
    if (d < -1.4) return;
    if (d < 0) return void (o.c = tone(0));
    if (d < 1.6 || y < 2) return void (o.c = tone(5));
    if (d < 3.6 || y < 4) return void (o.c = tone(3));
    if (d < 4.8) return void (o.c = tone(1));
    // the sign: a lamp with rays
    const cx = Math.abs(x);
    const cy = Math.abs(y - 20);
    if (cx + cy < 5.4) return void (o.c = tone(cx + cy < 2.6 ? 7 : 6));
    if (cx + cy < 7) return void (o.c = tone(2));
    if ((cx < 1 && cy < 15) || (cy < 1 && cx < 10)) return void (o.c = tone(5));
    const g = Math.abs(x * 0.7 + y - sweep) < 4;
    if (g) return void (o.c = tone(5));
    // see-through, so what stands behind stays readable
    o.c = tone(y < 20 ? 3 : 2);
    o.a = 0.6;
  });
};

const STAB = { at: 'along', ref: 120, size: [150, 52], origin: [8, 26], d: 0.26, n: 8 };

export const SIDE = {
  // ------------------------------------------------------------ along
  lance: STAB,
  jab: STAB,
  fang: STAB,
  arc: {
    at: 'along',
    ref: 128,
    size: [140, 48],
    origin: [6, 24],
    d: 0.24,
    n: 7,
    draw(p, t) {
      const f = Math.round(t * 100);
      const k = t / 0.24;
      const q = rng(f, 2);
      const l = Q.zig(p, q, 0, 0, 128, 0, { jag: 0.13, depth: 5, w: k < 0.5 ? 2 : 1, i: k < 0.7 ? 7 : 5 });
      if (k < 0.75)
        for (let i = 0; i < 4; i++) {
          const [x, y] = l[4 + ((q.next() * (l.length - 10)) | 0)];
          Q.zig(p, q, x, y, x + 10 + q.next() * 10, y + (i % 2 ? 1 : -1) * (7 + q.next() * 9), {
            jag: 0.3,
            depth: 3,
            i: 6,
          });
        }
      if (k < 0.5) Q.glint(p, 128, 0, 7);
    },
  },
  rope: {
    solid: 1,
    at: 'along',
    ref: 100,
    crop: 1,
    size: [216, 8],
    origin: [0, 4],
    d: 1,
    n: 1,
    loop: 1,
    draw: (p) => LINKS(p, 0),
  },
  chain: {
    solid: 1,
    at: 'along',
    ref: 100,
    crop: 1,
    size: [216, 10],
    origin: [0, 5],
    d: 1,
    n: 1,
    loop: 1,
    draw: (p) => LINKS(p, 1),
  },
  // the hunter's arrow: broad head, feathers, the air closing behind it
  arrow: {
    solid: 1,
    at: 'along',
    ref: 40,
    size: [112, 26],
    origin: [88, 13],
    d: 0.24,
    n: 4,
    loop: 1,
  },
  // a splinter of ice
  shard: {
    at: 'along',
    ref: 20,
    size: [66, 20],
    origin: [50, 10],
    d: 0.2,
    n: 3,
    loop: 1,
  },
  // a knife that swims, and drips
  serpent: {
    at: 'along',
    ref: 30,
    size: [78, 26],
    origin: [58, 13],
    d: 0.32,
    n: 4,
    loop: 1,
  },
  // the whaler's iron: a barb on a long shank
  iron: {
    solid: 1,
    at: 'along',
    ref: 46,
    size: [104, 28],
    origin: [80, 14],
    d: 0.2,
    n: 3,
    loop: 1,
  },
  // a fist as big as a door, for as long as it takes to land
  blow: {
    at: 'along',
    ref: 70,
    size: [160, 112],
    origin: [40, 56],
    d: 0.32,
    n: 9,
  },
  // the same fist on its way to somebody else
  fist: {
    solid: 1,
    at: 'along',
    ref: 40,
    size: [92, 48],
    origin: [66, 24],
    d: 0.24,
    n: 4,
    loop: 1,
  },

  // ------------------------------------------------------------ standing
  // the moon, coming down
  moon: {
    at: 'stand',
    ref: 17,
    size: [52, 104],
    origin: [26, 82],
    d: 0.32,
    n: 4,
    loop: 1,
  },
  // the same moon, not falling
  orb: {
    at: 'stand',
    ref: 17,
    size: [40, 40],
    origin: [20, 20],
    d: 0.32,
    n: 1,
    loop: 1,
  },
  // moonlight standing on the floor
  pillar: {
    glow: 1,
    at: 'stand',
    ref: 32,
    size: [76, 190],
    origin: [38, 178],
    d: 0.6,
    n: 7,
    loop: 1,
  },
  // lightning that has not decided yet
  ball: {
    veil: [0.45, 0.65, 0.9],
    at: 'stand',
    ref: 17,
    size: [64, 64],
    d: 0.4,
    n: 7,
    loop: 1,
  },
  // a mast with weather round its head
  mast: {
    solid: 1,
    at: 'stand',
    ref: 34,
    size: [80, 110],
    origin: [40, 100],
    d: 0.4,
    n: 6,
    loop: 1,
  },
  // one breath of smoke: swells, lifts, comes apart
  puff: {
    at: 'stand',
    ref: 24,
    size: [76, 74],
    origin: [38, 58],
    d: 0.95,
    n: 12,
    draw(p, t) {
      const k = t / 0.95;
      const l = [];
      for (let i = 0; i < 9; i++) {
        const a = rand(i, 1) * TAU;
        const d = (8 + rand(i, 2) * 10) * (0.45 + out3(k * 1.5) * 0.9);
        const r = (9 + rand(i, 3) * 7) * Math.min(1, k * 7 + 0.25) * (1 - smooth(0.35 + rand(i, 4) * 0.3, 1, k));
        l.push([K(a) * d * 1.25, -11 + S(a) * d * 0.6 - k * (10 + rand(i, 5) * 16), r]);
      }
      Q.fume(p, l, 4, 5 + k * 1.2, 1);
    },
  },
  // the bell from the tower that is not there any more
  bell: {
    solid: 1,
    at: 'stand',
    ref: 28,
    size: [70, 74],
    origin: [35, 70],
    d: 1,
    n: 1,
    loop: 1,
  },
  icicle: {
    at: 'stand',
    ref: 6,
    size: [22, 96],
    origin: [11, 90],
    d: 0.16,
    n: 2,
    loop: 1,
  },
  // the sea, coming up through the floor
  gush: {
    at: 'stand',
    ref: 30,
    size: [120, 124],
    origin: [60, 108],
    d: 0.72,
    n: 14,
  },
  // stones and dust thrown up by something heavy
  rubble: {
    at: 'stand',
    ref: 40,
    size: [128, 104],
    origin: [64, 90],
    d: 0.7,
    n: 13,
  },
  // the moment of a heavy hit
  star: {
    at: 'stand',
    ref: 30,
    size: [84, 84],
    d: 0.26,
    n: 7,
  },
  // brambles bursting out of the ground, holding, withering
  thorns: {
    solid: 1,
    at: 'stand',
    ref: 40,
    size: [112, 88],
    origin: [56, 78],
    d: 0.95,
    n: 14,
  },

  // ------------------------------------------------------------ across
  gate: {
    solid: 0,
    veil: [0.45, 0.6, 0.85],
    at: 'wall',
    ref: 17,
    size: [42, 52],
    origin: [21, 49],
    d: 0.6,
    n: 5,
    loop: 1,
  },
  gatebreak: {
    veil: [0.45, 0.6, 0.85],
    at: 'wall',
    ref: 17,
    size: [70, 72],
    origin: [35, 60],
    d: 0.34,
    n: 8,
  },
  crest: {
    veil: [0.6, 0.75, 0.9],
    at: 'wall',
    ref: 52,
    size: [140, 72],
    origin: [70, 60],
    d: 0.5,
    n: 8,
    loop: 1,
  },
};
