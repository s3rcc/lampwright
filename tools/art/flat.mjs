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
    Q.smear(p, t - i * 0.018, { ...o, width: crescent, tones: Q.steel(10) });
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
    0.8,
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
        tones: (q, s, age, u, r) => {
          const i = q < 0.07 ? 7 : q < 0.15 ? 6 : q < 0.24 ? 5 : q < 0.36 ? 3 : q < 0.72 ? 2 : 1;
          const g = q > 0.3 && noise2(u * 5, r * 0.7) > 0.64 ? 1 : 0;
          return i + g - Math.min(2, age * 7) * (q < 0.24 ? 1 : 0.2);
        },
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
      Q.smear(p, t, { ...o, width: crescent, tones: Q.steel(12) });
      Q.smear(p, t - 0.02, { ...o, R: 41, W: 5, span: 2.1, seed: 8, width: crescent, tones: (q) => (q < 0.4 ? 5 : 3) });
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
      Q.smear(p, t, { ...o, width: (s) => crescent(s) * (0.7 + s * 0.35), tones: Q.steel(8) });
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
        tones: (q, s, age, u, r) => {
          const foam = 0.16 + noise2(u * 9, 2) * 0.16;
          if (q < foam) return q < 0.06 ? 6 : 7;
          const l = Math.abs(((q * 4 + noise2(u * 3, 6) * 1.6) % 1) - 0.5) < 0.13;
          return l ? 6 - age * 5 : q < 0.5 ? 4 : q < 0.78 ? 3 : 2;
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
        tones: Q.steel(9),
      });
      Q.smear(p, t - 0.03, { ...o, R: 38, W: 4, seed: 2, width: () => 1, tones: () => 4 });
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
        tones: (q, s, age, u, r) =>
          (q < 0.08 ? 7 : q < 0.17 ? 6 : q < 0.28 ? 5 : q < 0.42 ? 3 : 2) +
          (q > 0.3 && noise2(u * 5, r * 0.7) > 0.62 ? 1 : 0) -
          (q < 0.28 ? Math.min(2, age * 6) : 0),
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
        tones: (q, s, age, u) => {
          if (q < 0.17 + noise2(u * 9, 2) * 0.16) return q < 0.06 ? 6 : 7;
          const l = Math.abs(((q * 4 + noise2(u * 3, 6) * 1.6) % 1) - 0.5) < 0.13;
          return l ? 6 - age * 5 : q < 0.5 ? 4 : q < 0.78 ? 3 : 2;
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
      if (t < 0.11) {
        Q.hoop(p, 20 + 26 * g, 12 * (1 - t / 0.14), (q) => (q < 0.4 ? 7 : 5), 3, 2);
        if (t < 0.05) p.circle(0, 0, 20, tone(7));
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
    at: 'lay',
    ref: 54,
    size: [136, 136],
    d: 0.6,
    n: 12,
    draw(p, t) {
      const k = t / 0.6;
      const g = out3(t / 0.24);
      if (k < 0.75)
        p.shade(-52, -52, 52, 52, (x, y, o) => {
          const r = Math.hypot(x, y);
          const R = 52 * g;
          if (r > R) return;
          const n = noise2(x * 0.09 + 3, y * 0.09 + 7);
          if (n * 0.6 + (r / 52) * 0.4 < k * 1.25) return;
          o.c = tone(r > R - 4 ? 3 : 1.6 + (n > 0.6 ? 1 : 0));
        });
      Q.hoop(p, 55 * g, 9 * (1 - k) ** 1.2, (q) => (q < 0.25 ? 7 : q < 0.55 ? 6 : 4), 1, 2, k * 0.7);
      Q.hoop(p, 38 * out3(t / 0.34), 4 * (1 - k), (q) => (q < 0.5 ? 5 : 3), 0, 6, k * 0.8);
      if (k < 0.62) {
        const r = 25 * out3(t / 0.12) * (1 - smooth(0.4, 0.62, k) * 0.5);
        p.shade(-r, -r, r, r, (x, y, o) => {
          if (Math.hypot(x, y) > r || Math.hypot(x - r * 0.42, y + r * 0.12) < r * 0.82) return;
          o.c = tone(t < 0.12 ? 7 : Math.hypot(x, y) > r - 2 ? 7 : 5);
        });
      }
      for (let i = 0; i < 14; i++) {
        const a = rand(i, 31) * TAU;
        const d = (14 + rand(i, 32) * 46) * out3(t / 0.3);
        const w = clamp(1 - Math.abs(k * 1.5 - 0.3 - rand(i, 33) * 0.7) * 3);
        if (w > 0) Q.glint(p, K(a) * d, S(a) * d, 6 * w);
      }
    },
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
    at: 'lay',
    ref: 50,
    size: [128, 128],
    d: 0.5,
    n: 11,
    draw(p, t) {
      const k = t / 0.5;
      const g = out3(t / 0.12);
      if (k < 0.85)
        p.shade(-62, -62, 62, 62, (x, y, o) => {
          const r = Math.hypot(x, y);
          const a = Math.atan2(y, x);
          const j = Math.floor(((a + Math.PI) / TAU) * 13) % 13;
          const c = K((((a + Math.PI) / TAU) * 13 - j - 0.5) * Math.PI) ** 1.6; // thirteen tongues, no two alike
          const R = (22 + (6 + 30 * rand(j, 77)) * c + 3 * S(a * 3 + 1)) * g;
          if (r > R) return;
          const n = noise2(x * 0.13, y * 0.13 + 4);
          if (k > 0.35 && n * 0.7 + (1 - r / 60) * 0.3 < (k - 0.35) * 1.9) return;
          o.c = tone(r > R - 2 ? (t < 0.1 ? 7 : 5) : r > R - 5 ? 2 : t < 0.07 ? 7 : n > 0.62 ? 5 : 3.4);
        });
      for (let i = 0; i < 20; i++) {
        const a = rand(i, 51) * TAU;
        const d = (22 + rand(i, 52) * 40) * out3(t / 0.26);
        Q.blob(p, K(a) * d, S(a) * d, (0.9 + rand(i, 53) * 2.8) * (1 - k), 5);
      }
    },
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
    draw(p, t) {
      const k = t / 0.36;
      for (let i = 0; i < 3; i++) {
        const u = clamp((t - i * 0.045) / 0.26);
        if (u <= 0 || u >= 1) continue;
        const R = 18 + 76 * out3(u) - i * 5;
        const w = (13 - i * 3) * (1 - u) + 1.5;
        p.shade(0, -72, 104, 72, (x, y, o) => {
          const a = Math.atan2(y, x);
          const f = Math.abs(a) / 0.86;
          if (f > 1) return;
          const r = Math.hypot(x, y) + f * f * 9;
          const q = (R - r) / (w * (1 - f * f * 0.7));
          if (q < 0 || q > 1) return;
          if (noise2(a * 7, i * 5 + q * 2) < u * 0.8 - 0.1) return;
          o.c = tone((q < 0.22 ? 7 : q < 0.5 ? 6 : q < 0.75 ? 4 : 2) - i);
        });
      }
      for (let i = 0; i < 13; i++) {
        const a = (rand(i, 61) - 0.5) * 1.6;
        const d = 14 + 84 * out3((t + rand(i, 62) * 0.06) / 0.34) * (0.6 + rand(i, 63) * 0.4);
        const L = 13 * (1 - k);
        p.line(K(a) * (d - L), S(a) * (d - L), K(a) * d, S(a) * d, tone(k < 0.4 ? 7 : 5));
      }
    },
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
      Q.fume(p, l, 4, 2 + t * 2, 0.45);
    },
  },

  // ------------------------------------------------------------ on the floor for as long as they last
  // venom: an uneasy edge and bubbles that burst
  pool: {
    at: 'lay',
    ref: 58,
    size: [124, 124],
    d: 1,
    n: 10,
    loop: 1,
    draw(p, t) {
      const h = t * TAU;
      p.shade(-61, -61, 61, 61, (x, y, o) => {
        const r = Math.hypot(x, y);
        const a = Math.atan2(y, x);
        const R = 53 + 3 * S(a * 5 + 1) + 2.4 * S(a * 8 + h) + 1.6 * S(a * 3 - h);
        if (r > R) return;
        const n = noise2(x * 0.075 + K(h) * 0.35, y * 0.075 + S(h) * 0.35);
        const v = noise2(x * 0.2 + 30 - S(h) * 0.3, y * 0.2 + K(h) * 0.3);
        if (r > R - 1.6) o.c = tone(6);
        else if (r > R - 4) o.c = tone(4);
        else if (r > R - 7) o.c = tone(1);
        else o.c = tone(Math.abs(n - 0.5) < 0.035 ? 4 : v > 0.78 ? 3 : 2);
      });
      for (let i = 0; i < 11; i++) {
        const u = (t + rand(i, 81)) % 1;
        const a = rand(i, 82) * TAU;
        const d = 8 + rand(i, 83) * 34;
        const x = K(a) * d;
        const y = S(a) * d;
        const r = (3 + rand(i, 84) * 4.5) * Math.min(1, u * 1.7);
        if (u < 0.62) {
          p.circle(x, y, r + 1, tone(1));
          p.circle(x, y, r, tone(4));
          p.circle(x - r * 0.15, y - r * 0.15, r * 0.7, tone(3));
          p.circle(x - r * 0.35, y - r * 0.4, Math.max(0.7, r * 0.26), tone(7));
        } else if (u < 0.8)
          Q.hoop(
            {
              ...p,
              shade: (a0, b0, a1, b1, f) => p.shade(x + a0, y + b0, x + a1, y + b1, (X, Y, o) => f(X - x, Y - y, o)),
            },
            r + (u - 0.6) * 22,
            1.6,
            () => 6,
            0,
            0,
            u - 0.4,
          );
      }
    },
  },
  // water going round and down
  whirl: {
    at: 'lay',
    ref: 60,
    size: [124, 124],
    d: 0.9,
    n: 9,
    loop: 1,
    // streaks along a wound flow, after PixelFX's whirlpool
    draw(p, t) {
      const h = (t / 0.9) * (TAU / 3);
      p.shade(-60, -60, 60, 60, (x, y, o) => {
        const r = Math.hypot(x, y) / 60;
        if (r > 1) return;
        const a = Math.atan2(y, x);
        const l = Math.log(Math.max(r, 0.03));
        const e = 0.95 + 0.05 * S(a * 6 + h * 3);
        if (r > e) return;
        if (r < 0.13) return void (o.c = tone(r > 0.1 ? 6 : 0));
        const one = (0.5 + 0.5 * K(6 * (a + 2.3 * l + h))) ** 9;
        const two = (0.5 + 0.5 * K(9 * (a + 3.1 * l + h * 2) + 1)) ** 14;
        const v = (one + two * 0.7) * (0.6 + 0.4 * S(l * 14 + a * 3));
        o.c = tone(r > e - 0.03 ? 6 : v > 0.62 ? 7 : v > 0.36 ? 5 : v > 0.16 ? 4 : r < 0.3 ? 1 : r < 0.62 ? 2 : 3);
      });
    },
  },
  // wind with nothing in it but edges
  gale: {
    at: 'lay',
    ref: 60,
    size: [124, 124],
    d: 0.6,
    n: 8,
    loop: 1,
    draw(p, t) {
      for (let i = 0; i < 15; i++) {
        const u = (t / 0.6 + rand(i, 91)) % 1;
        const R = 20 + rand(i, 92) * 38;
        const a0 = rand(i, 93) * TAU + u * 2.4;
        const len = (0.5 + rand(i, 94) * 0.9) * S(Math.PI * u);
        const w = rand(i, 95) > 0.6 ? 2 : 1;
        for (let a = 0; a < len; a += 0.7 / R) {
          const f = a / len;
          for (let j = 0; j < w; j++)
            p.px(K(a0 + a) * (R + j), S(a0 + a) * (R + j), tone(f > 0.75 ? 7 : f > 0.4 ? 5 : 3));
        }
      }
    },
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
    at: 'lay',
    ref: 58,
    size: [136, 136],
    d: 0.42,
    n: 8,
    hold: 1,
    draw(p, t) {
      const g = clamp((t + 0.05) / 0.4);
      const N = 330;
      const at = (a, s) => 54 + 5 * S(a * 6 * s + (s < 0 ? 2 : 0));
      // two stems wound round each other: first the dark of both, then what lies over it
      for (const pass of [0, 1])
        for (const s of [1, -1]) {
          const o = s < 0 ? 1 : 0;
          for (let i = 0; i < 16 * g; i++) {
            const a = ((i + 0.5) / 16) * TAU * s + o;
            const r = at(a, s);
            const d = i % 2 ? 1 : -1;
            const L = pass ? 8 : 10;
            const w = pass ? 2 : 3.4;
            p.poly(
              [
                [K(a) * r - S(a) * w, S(a) * r + K(a) * w],
                [K(a) * r + S(a) * w, S(a) * r - K(a) * w],
                [K(a) * (r + L * d) - S(a) * 3, S(a) * (r + L * d) + K(a) * 3],
              ],
              tone(pass ? 6 : 0),
            );
          }
          for (let i = 0; i < N * g; i++) {
            const a = (i / N) * TAU * s + o;
            const r = at(a, s);
            p.circle(K(a) * r, S(a) * r, pass ? 2.3 : 3.7, tone(pass ? (s > 0 ? 4 : 3) : 0));
          }
          if (pass)
            for (let i = 0; i < N * g; i++) {
              const a = (i / N) * TAU * s + o;
              const r = at(a, s);
              if (i % 12 < 8) p.px(K(a) * r - 1, S(a) * r - 1, tone(5));
            }
        }
    },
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
    draw(p, t) {
      const f = t > 0.05 ? 0.35 : 0;
      p.shade(-27, -27, 27, 27, (x, y, o) => {
        const r = Math.hypot(x, y);
        const a = ((((Math.atan2(y, x) + f - r * 0.055) % (TAU / 3)) + TAU) % (TAU / 3)) / (TAU / 3);
        const R = 10 + 14 * a ** 1.3;
        if (r > 24 + 1 || r < 4) return void (r < 4 && (o.c = tone(r < 2 ? 7 : 1)));
        if (r < R) o.c = tone(r > R - 2.4 ? 7 : r > R - 5 ? 5 : a > 0.55 ? 4 : 3);
        else if (r < R + 1.3) o.c = tone(1);
      });
      Q.hoop(p, 27, 1.2, (q, a) => 5, 0, f * 9, 0.52);
    },
  },
  // a crescent as long as a cart, with what it leaves in the air
  sickle: {
    at: 'lay',
    ref: 36,
    size: [88, 88],
    d: 0.12,
    n: 2,
    loop: 1,
    draw(p, t) {
      const f = t > 0.05 ? 1 : 0;
      p.shade(-42, -42, 42, 42, (x, y, o) => {
        const r = Math.hypot(x, y);
        const R = 36;
        const h = Math.hypot(x - 11, y - 4);
        if (r < R + 1.4 && r > R && x < 14) return void (o.c = tone(0));
        if (r <= R && h > 27) {
          const e = Math.min(R - r, h - 27);
          o.c = tone(
            R - r < 2.2 ? 7 : R - r < 4.6 ? 6 : e < 1.6 ? 5 : noise2(Math.atan2(y, x) * 6, r * 0.6) > 0.6 ? 3 : 2,
          );
          return;
        }
        if (h <= 27 && h > 25.6 && r < R) return void (o.c = tone(0));
        // the smear behind the points
        const a = Math.atan2(y, x);
        if (r > 22 && r < R && a > -1.1 && a < 1.3 && noise2(a * 3 + f * 5, r * 0.6) > 0.55 + Math.abs(a) * 0.14)
          o.c = tone(r > 31 ? 5 : 3);
      });
    },
  },
};
