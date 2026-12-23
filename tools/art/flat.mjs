// Effects that lie in the world: slashes at the height of the blade, rings and pools on the floor. Drawn from
// straight above, facing right, so the camera gives them their perspective and they always cover what they hit.
import * as Q from './kit.mjs';
const { S, K, TAU, tone, clamp, smooth, rand, noise2, out3, mix, rng } = Q;

const crescent = (s) => Math.sin(Math.PI * clamp(s * 0.9 + 0.07)) ** 0.75;
const slash = (o) => ({ at: 'lay', ref: o.R, size: [o.R * 2 + 26, o.R * 2 + 26], ...o });

/** three claws, one after the other */
const claws = (p, t) => {
  for (const [i, R] of [56, 42, 28].entries()) {
    const o = { R, W: 13, span: 2.1, sweep: 0.07, tear: 0.16, hold: 0.03, seed: i * 7 };
    Q.smear(p, t - i * 0.018, { ...o, width: crescent, look: (q, s, age, u, r, n) => Q.blade(q, n, 0.2) });
    Q.flecks(p, t - i * 0.018, { ...o, n: 7, v: 90, life: 0.24, len: 5 });
  }
};

/** ring of dust lumps rolling outward */
const dust = (p, R, r, n, seed, i = 3) =>
  Q.fume(
    p,
    Array.from({ length: n }, (_, j) => {
      const a = ((j + rand(j, seed) * 0.9) / n) * TAU;
      const d = R * (0.74 + rand(j, seed, 2) * 0.26);
      return [K(a) * d, S(a) * d, r * (0.35 + rand(j, seed, 3) * 0.9)];
    }),
    i,
    seed,
  );

export const FLAT = {
  // ------------------------------------------------------------ swings
  // a slow dark crescent with a pale edge, torn into wisps
  reap: slash({
    R: 62,
    d: 0.44,
    n: 11,
    draw(p, t) {
      const o = { R: 62, W: 34, span: 3.2, sweep: 0.15, tear: 0.24, hold: 0.05, seed: 3 };
      Q.smear(p, t, {
        ...o,
        width: crescent,
        look: (q, s, age, u, r, n) => Q.blade(q, n, 0.07) * 0.92 + (q > 0.55 ? 0.14 * n : 0),
      });
      Q.flecks(p, t, { ...o, n: 16, v: 70, life: 0.34, len: 7, deep: 14, seed: 2 });
    },
  }),
  // a thin quick cut with a second line inside it
  cut: slash({
    R: 58,
    d: 0.3,
    n: 8,
    draw(p, t) {
      const o = { R: 58, W: 19, span: 2.7, sweep: 0.08, tear: 0.15, hold: 0.03, seed: 5 };
      Q.smear(p, t, { ...o, width: crescent, look: (q, s, age, u, r, n) => Q.blade(q, n, 0.16) });
      Q.smear(p, t - 0.02, {
        ...o,
        R: 41,
        W: 5,
        span: 2.1,
        seed: 8,
        width: crescent,
        look: (q, s, age, u, r, n) => 0.35 + n * 0.45,
      });
      Q.flecks(p, t, { ...o, n: 12, v: 150, life: 0.22, len: 8, seed: 4 });
    },
  }),
  // a heavy blade: a thick wedge, stones and sparks
  chop: slash({
    R: 60,
    d: 0.4,
    n: 10,
    draw(p, t) {
      const o = { R: 60, W: 38, span: 2.7, sweep: 0.11, tear: 0.2, hold: 0.05, seed: 9, rough: 1.5 };
      Q.smear(p, t, {
        ...o,
        width: (s) => crescent(s) * (0.7 + s * 0.35),
        look: (q, s, age, u, r, n) => Q.blade(q, n) * 1.08,
      });
      Q.flecks(p, t, { ...o, n: 14, v: 170, life: 0.28, len: 9, seed: 6, late: 0.05 });
      Q.flecks(p, t, { ...o, n: 9, v: 110, life: 0.34, round: 1, seed: 7, deep: 20 });
    },
  }),
  // water flung off a turning pike: a scalloped foam edge and drops
  tide: slash({
    R: 60,
    d: 0.42,
    n: 10,
    draw(p, t) {
      const o = { R: 58, W: 28, span: 2.9, sweep: 0.12, tear: 0.22, hold: 0.05, seed: 12, rough: 3 };
      Q.smear(p, t, {
        ...o,
        width: crescent,
        look: (q, s, age, u, r, n) => {
          // foam on the crest, and water drawn out thin behind it
          const foam = Q.fbm(u * 13, r * 0.22, 3);
          return Math.max((0.34 - q) * 2.4 * (0.35 + foam * 1.3), (1 - q) ** 1.2 * (0.18 + n * 0.62));
        },
      });
      Q.flecks(p, t, { ...o, n: 22, v: 130, life: 0.36, round: 1, seed: 8, deep: 5, away: 1.6 });
    },
  }),
  claw: { at: 'lay', ref: 56, size: [130, 130], d: 0.32, n: 9, draw: claws },

  // ------------------------------------------------------------ all the way round
  spin: slash({
    R: 58,
    d: 0.38,
    n: 10,
    draw(p, t) {
      const o = { R: 58, W: 21, span: TAU - 0.02, sweep: 0.17, tear: 0.16, hold: 0.03, pw: 1.3, seed: 15 };
      Q.smear(p, t, {
        ...o,
        width: (s, l) => Math.min(1, l * 9 + 0.2) * (0.4 + 0.6 * Math.exp(-l * 3)) * Math.min(1, s * 9 + 0.2),
        look: (q, s, age, u, r, n) => Q.blade(q, n, 0.13),
      });
      Q.smear(p, t - 0.03, { ...o, R: 38, W: 4, seed: 2, width: () => 1, look: (q, s, age, u, r, n) => 0.3 + n * 0.4 });
      Q.flecks(p, t, { ...o, n: 22, v: 140, life: 0.24, len: 8, seed: 9 });
    },
  }),
  reapround: slash({
    R: 60,
    d: 0.46,
    n: 11,
    draw(p, t) {
      const o = { R: 60, W: 28, span: TAU - 0.02, sweep: 0.2, tear: 0.2, hold: 0.05, pw: 1.3, seed: 18 };
      Q.smear(p, t, {
        ...o,
        width: (s, l) => Math.min(1, l * 9 + 0.15) * (0.35 + 0.65 * Math.exp(-l * 2)) * Math.min(1, s * 8 + 0.2),
        look: (q, s, age, u, r, n) => Q.blade(q, n, 0.08) * 0.95,
      });
      Q.flecks(p, t, { ...o, n: 20, v: 80, life: 0.32, len: 7, seed: 11, deep: 16 });
    },
  }),
  tideround: slash({
    R: 60,
    d: 0.46,
    n: 11,
    draw(p, t) {
      const o = { R: 58, W: 21, span: TAU - 0.02, sweep: 0.19, tear: 0.2, hold: 0.05, pw: 1.3, seed: 21, rough: 3 };
      Q.smear(p, t, {
        ...o,
        width: (s, l) => Math.min(1, l * 9 + 0.2) * (0.45 + 0.55 * Math.exp(-l * 2)) * Math.min(1, s * 8 + 0.2),
        look: (q, s, age, u, r, n) => {
          // foam on the crest, and water drawn out thin behind it
          const foam = Q.fbm(u * 13, r * 0.22, 3);
          return Math.max((0.34 - q) * 2.4 * (0.35 + foam * 1.3), (1 - q) ** 1.2 * (0.18 + n * 0.62));
        },
      });
      Q.flecks(p, t, { ...o, n: 34, v: 120, life: 0.34, round: 1, seed: 12, deep: 5, away: 1.6 });
    },
  }),

  // ------------------------------------------------------------ blows into the floor
  // broken ground: a hot flash, cracks that stay, dust that rolls away
  quake: {
    at: 'lay',
    ref: 54,
    size: [136, 136],
    d: 0.62,
    n: 12,
    draw(p, t) {
      const k = t / 0.62;
      const g = out3(t / 0.09);
      if (k < 0.9)
        for (let i = 0; i < 9; i++) {
          const a = ((i + rand(i, 4) * 0.7) / 9) * TAU;
          Q.crack(
            p,
            a,
            50 * g * (0.65 + rand(i, 5) * 0.4) * (k > 0.6 ? 1 - (k - 0.6) * 1.6 : 1),
            i + 3,
            k < 0.16 ? 7 : k < 0.32 ? 5 : k < 0.5 ? 3 : 1,
          );
        }
      if (t < 0.13) {
        // the blow: light bursting out from the middle in rays, hot only where it starts and where it runs
        const u = t / 0.13;
        const R = 24 + 30 * g;
        p.shade(-58, -58, 58, 58, (x, y, o) => {
          const d = Math.hypot(x, y);
          if (d > R + 3) return;
          const a = Math.atan2(y, x);
          const n = Q.fbm(K(a) * 3 + 5, S(a) * 3 + d * 0.03, 4);
          const ray = Q.noise2(K(a) * 9, S(a) * 9 + 4);
          const e = (R - d + (n - 0.5) * 12) / 13;
          const v =
            Math.exp(-(((e - 0.12) / 0.16) ** 2)) * 0.95 +
            Math.exp(-((d / (13 * (1 - u) + 2)) ** 2)) * 1.1 +
            (ray - 0.45) * 0.9 * (1 - u * 0.7) * (e > 0 ? 1 : 0) -
            u * 0.25;
          if (v > 0.1 + Q.weave(x, y) * 0.3) o.c = tone(2 + Math.min(1, v) * 5);
        });
        p.glow(0, 0, 40, Q.LUX, 0.45 * (1 - u));
      }
      const r = 54 * out3(t / 0.32);
      const s = 13 * (1 - k) ** 0.7 * Math.min(1, t / 0.06);
      if (t > 0.03) dust(p, r, s, 30, 3, 3.4);
      for (let i = 0; i < 12; i++) {
        const a = rand(i, 7) * TAU;
        const d = (18 + rand(i, 8) * 44) * out3(t / 0.42);
        Q.blob(p, K(a) * d, S(a) * d, (1.2 + rand(i, 9) * 2.4) * (1 - k * k), 3);
      }
    },
  },
  // lightning let into the ground
  volt: {
    at: 'lay',
    ref: 54,
    size: [132, 132],
    d: 0.42,
    n: 10,
    draw(p, t) {
      const k = t / 0.42;
      const g = out3(t / 0.1);
      const f = Math.floor(t * 24);
      if (k < 0.8)
        for (let i = 0; i < 8; i++) {
          if (rand(i, f, 3) < k * 0.9) continue;
          const a = ((i + rand(i, f >> 1) * 0.8) / 8) * TAU;
          const r = 54 * g * (0.7 + rand(i, f, 5) * 0.35);
          const q = rng(i, f);
          const l = Q.zig(p, q, K(a) * 5, S(a) * 5, K(a) * r, S(a) * r, {
            jag: 0.26,
            w: k < 0.35 ? 2 : 1,
            i: k < 0.5 ? 7 : 6,
          });
          const m = l[(l.length * 0.55) | 0];
          const b = a + (rand(i, f, 6) < 0.5 ? -0.8 : 0.8);
          Q.zig(p, q, m[0], m[1], m[0] + K(b) * 16, m[1] + S(b) * 16, { jag: 0.3, depth: 3, i: 6 });
        }
      Q.hoop(p, 54 * out3(t / 0.2), 7 * (1 - k), (q) => (q < 0.3 ? 7 : q < 0.6 ? 5 : 4), 2.5, f, 0.25 + k * 0.5);
      if (t < 0.09) p.circle(0, 0, 17 * (1 - t / 0.13), tone(7));
    },
  },
  // ice breaking out of the floor in a star
  frost: {
    at: 'lay',
    ref: 54,
    size: [132, 132],
    d: 0.75,
    n: 13,
    draw(p, t) {
      const k = t / 0.75;
      const g = out3(t / 0.13);
      const fall = smooth(0.62, 1, k);
      Q.hoop(p, 54 * out3(t / 0.25), 10 * (1 - k) ** 1.6, (q) => (q < 0.25 ? 7 : q < 0.6 ? 5 : 4), 3, 4, k * 0.9);
      const N = 15;
      for (const [row, R] of [
        [0, 52],
        [1, 33],
      ])
        for (let i = 0; i < N; i++) {
          if (row && i % 2) continue;
          if (rand(i, row, 5) < fall * 1.2 - 0.1) {
            const a = (i / N) * TAU + rand(i, row) * 0.3;
            const d = R * 0.8 + fall * 10;
            if (k < 0.97) Q.blob(p, K(a) * d, S(a) * d, 2.2 * (1 - k), 6);
            continue;
          }
          const a = (i / N) * TAU + rand(i, row) * 0.3;
          const r = R * (0.72 + rand(i, row, 2) * 0.3) * g;
          Q.kite(
            p,
            a,
            r * 0.28,
            r,
            (3.6 + rand(i, row, 3) * 2.6) * Math.min(1, g * 1.2),
            t < 0.08 ? 6.5 : k < 0.5 ? 5 : 4,
          );
        }
      if (t < 0.1) p.circle(0, 0, 18 * (1 - t / 0.12), tone(7));
      for (let i = 0; i < 9; i++) {
        const a = rand(i, 21) * TAU;
        const d = rand(i, 22) * 46;
        const w = (k * 3 + rand(i, 23)) % 1;
        if (k > 0.15 && k < 0.85 && w < 0.4) Q.glint(p, K(a) * d, S(a) * d, 4 * S((w / 0.4) * Math.PI));
      }
    },
  },
  // moonlight breaking: rings, a crescent, stars that stay behind
  moonburst: {
    veil: [0.28, 0.45, 0.7],
    at: 'lay',
    ref: 54,
    size: [136, 136],
    d: 0.6,
    n: 12,
  },
  // one stroke of a bell going out over water
  toll: {
    at: 'lay',
    ref: 56,
    size: [132, 132],
    d: 0.6,
    n: 12,
    draw(p, t) {
      const k = t / 0.6;
      for (const [i, w] of [
        [0, 9],
        [1, 6],
        [2, 4],
      ]) {
        const u = t - i * 0.07;
        if (u <= 0) continue;
        const R = (58 - i * 5) * out3(u / 0.42);
        const f = 1 - clamp(u / 0.52);
        Q.hoop(p, R, w * f + 1, (q) => (q < 0.3 ? 7 - i : q < 0.62 ? 5 - i : 3), 2.2, i * 4, 0.15 + (1 - f) * 0.62);
      }
      if (t < 0.07) p.circle(0, 0, 14 * (1 - t / 0.1), tone(7));
      for (let i = 0; i < 18; i++) {
        const a = rand(i, 41) * TAU;
        const d = (10 + rand(i, 42) * 48) * out3(t / 0.36);
        Q.blob(p, K(a) * d, S(a) * d, (0.8 + rand(i, 43) * 2) * (1 - k), 5);
      }
    },
  },
  // something wet, thrown hard at the floor
  splat: {
    veil: [0.4, 0.55, 0.8],
    at: 'lay',
    ref: 50,
    size: [128, 128],
    d: 0.5,
    n: 11,
  },
  // blades drawn in from a circle
  closing: {
    at: 'lay',
    ref: 60,
    size: [136, 136],
    d: 0.34,
    n: 9,
    draw(p, t) {
      const k = clamp(t / 0.3);
      Q.hoop(p, 62 * (1 - k * k * 0.75), 3 + 3 * (1 - k), (q) => (q < 0.4 ? 6 : 3), 0, 1, 0.35);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + rand(i, 3) * 0.2;
        const r = 62 * (1 - clamp(k * 1.15 - rand(i, 4) * 0.15) ** 1.6);
        const L = 16 * S(Math.PI * clamp(k * 0.9 + 0.1));
        if (r < 4) continue;
        const x = (d, q) => [K(a) * d - S(a) * q, S(a) * d + K(a) * q];
        p.poly([x(r - 2, 0), x(r + L * 0.35, 2.6), x(r + L, 0), x(r + L * 0.35, -2.6)], tone(4));
        p.line(...x(r - 2, 0), ...x(r + L * 0.8, 0), tone(7));
      }
      if (t > 0.26) Q.glint(p, 0, 0, 12);
    },
  },
  // what a wall does to the air in front of it
  shove: {
    at: 'lay',
    ref: 92,
    size: [118, 150],
    origin: [12, 75],
    d: 0.36,
    n: 9,
  },
  // a long breath of smoke
  breath: {
    at: 'lay',
    ref: 92,
    size: [118, 132],
    origin: [10, 66],
    d: 0.7,
    n: 13,
    draw(p, t) {
      const l = [];
      for (let i = 0; i < 26; i++) {
        const u = clamp((t - rand(i, 71) * 0.12) / (0.4 + rand(i, 72) * 0.18));
        if (u <= 0 || u >= 1) continue;
        const a = (rand(i, 73) - 0.5) * 1.35;
        const d = 8 + 82 * out3(u) * (0.35 + rand(i, 74) * 0.65);
        l.push([
          K(a) * d,
          S(a) * d + S(u * 6 + i) * 2,
          (4 + d * 0.17) * S(Math.PI * u ** 0.55) * (0.7 + rand(i, 75) * 0.5),
        ]);
      }
      l.sort((a, b) => a[1] - b[1]);
      Q.fume(p, l, 4, 2 + t * 2, 1);
    },
  },

  // ------------------------------------------------------------ on the floor for as long as they last
  // venom: an uneasy edge and bubbles that burst
  pool: {
    veil: [0.55, 0.7, 0.85],
    at: 'lay',
    ref: 58,
    size: [124, 124],
    d: 1,
    n: 10,
    loop: 1,
  },
  // water going round and down
  whirl: {
    veil: [0.5, 0.62, 0.8],
    at: 'lay',
    ref: 60,
    size: [124, 124],
    d: 0.9,
    n: 9,
    loop: 1,
    // streaks along a wound flow, after PixelFX's whirlpool
  },
  // wind with nothing in it but edges
  gale: {
    at: 'lay',
    ref: 60,
    size: [124, 124],
    d: 0.6,
    n: 8,
    loop: 1,
  },
  // the phases, set round a circle. It turns by itself in the game
  moonring: {
    at: 'lay',
    ref: 60,
    size: [128, 128],
    d: 0.6,
    n: 4,
    loop: 1,
    draw(p, t) {
      const f = Math.round((t / 0.6) * 4);
      Q.hoop(p, 61, 2, (q) => (q < 0.5 ? 6 : 3));
      Q.hoop(p, 42, 1.6, () => 4);
      Q.hoop(p, 38, 1.1, () => 2);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const x = K(a) * 51.5;
        const y = S(a) * 51.5;
        const lit = (i + f) % 4 === 0;
        const w = K(((i + 0.01) / 8) * TAU);
        p.circle(x, y, 7, tone(1));
        p.shade(x - 6, y - 6, x + 6, y + 6, (X, Y, o) => {
          const d = Math.hypot(X - x, Y - y);
          if (d > 5.6) return;
          const dx = (X - x) * K(a) + (Y - y) * S(a);
          const dy = -(X - x) * S(a) + (Y - y) * K(a);
          o.c = tone(dy > w * Math.sqrt(Math.max(0, 31 - dx * dx)) ? (lit ? 7 : 6) : 2);
        });
        const b = a + TAU / 16;
        p.line(K(b) * 45, S(b) * 45, K(b) * 57, S(b) * 57, tone(4));
        Q.blob(p, K(b) * 51, S(b) * 51, 1.6, 5);
      }
      // a star drawn with one line
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const b = ((i + 3) / 8) * TAU;
        p.line(K(a) * 37, S(a) * 37, K(b) * 37, S(b) * 37, tone(3));
      }
    },
  },
  // brambles closing a ring: grows once, then stays
  brier: {
    solid: 1,
    at: 'lay',
    ref: 58,
    size: [136, 136],
    d: 0.42,
    n: 8,
    hold: 1,
  },
  // the edge of a storm
  storm: {
    at: 'lay',
    ref: 60,
    size: [132, 132],
    d: 0.4,
    n: 8,
    loop: 1,
    draw(p, t) {
      const f = Math.round((t / 0.4) * 8);
      const q = rng(f, 5);
      const N = 9;
      const at = (i) => 60 + (rand(i % N, f, 2) - 0.5) * 7;
      for (let i = 0; i < N; i++) {
        if (rand(i, f, 9) < 0.28) continue;
        const a = (i / N) * TAU + f * 0.9;
        const b = ((i + 1) / N) * TAU + f * 0.9;
        const m = (a + b) / 2;
        const l = Q.zig(p, q, K(a) * at(i), S(a) * at(i), K(m) * 61, S(m) * 61, { jag: 0.18, depth: 3, i: 6 });
        Q.zig(p, q, l.at(-1)[0], l.at(-1)[1], K(b) * at(i + 1), S(b) * at(i + 1), { jag: 0.18, depth: 3, i: 6 });
        if (i % 3 === f % 3)
          Q.zig(p, q, K(b) * 59, S(b) * 59, K(b + 0.2) * 40, S(b + 0.2) * 40, { jag: 0.3, depth: 3, i: 7 });
      }
    },
  },
  // three blades round a pin; turned in the game
  disc: {
    at: 'lay',
    ref: 22,
    size: [58, 58],
    d: 0.12,
    n: 2,
    loop: 1,
  },
  // a crescent as long as a cart, with what it leaves in the air
  sickle: {
    at: 'lay',
    ref: 36,
    size: [88, 88],
    d: 0.12,
    n: 2,
    loop: 1,
  },
};
