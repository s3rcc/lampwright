// What a siren's music looks like, and who comes to hear it: notes, the staff they stand on, strings that ring, and a bubble with a breath in it.
import { tone, clamp, smooth, rand, spark, glint, LUX, S, K, TAU } from './kit.mjs';

/** the head of a note: an egg that leans, lit from the upper left */
const head = (p, x, y, r) => {
  p.shade(x - r * 1.5, y - r * 1.2, x + r * 1.5, y + r * 1.2, (X, Y, o) => {
    const [a, b] = [X - x, Y - y];
    const u = (a * 0.91 - b * 0.42) / (r * 1.3);
    const v = (a * 0.42 + b * 0.91) / (r * 0.86);
    const d = u * u + v * v;
    if (d > 1) return;
    o.c = tone(d > 0.72 ? 3.6 : 7 - clamp((a + b) / r + 0.6) * 2.4);
  });
  p.glow(x, y, r * 3.2, LUX, 0.4);
};

/** a stem or a beam: light on its left, and an edge of its own */
const stem = (p, x0, y0, x1, y1, w) => {
  for (let i = 0; i < w + 1; i++) p.line(x0 + i, y0, x1 + i, y1, tone(i < w ? 6.6 - i * 0.7 : 3.4));
  p.glowLine(x0, y0, x1, y1, 7, LUX, 0.2);
};

/** how it sways while it flies */
const sway = (t, d) => S((t / d) * TAU);

export const SONG = {
  // one that sings by itself: a head, a stem and a flag
  note: {
    at: 'stand',
    ref: 15,
    size: [44, 48],
    origin: [21, 25],
    d: 0.4,
    n: 8,
    loop: 1,
    draw(p, t) {
      const k = sway(t, 0.4);
      const x = k * 1.6;
      head(p, -4 + x, 10, 6);
      stem(p, 2 + x, 9, 2 + x * 0.4, -14, 1);
      // the flag streams behind
      for (let i = 0; i < 13; i++) {
        const q = i / 12;
        const X = 3 + x * 0.4 + q * 9 - q * q * 3;
        const Y = -14 + q * 14 + S(q * 4 + (t / 0.4) * TAU) * 1.3;
        for (let j = 0; j < 4 - q * 3; j++) p.px(X, Y + j, tone(6.8 - q * 2 - j * 0.7));
      }
      for (let i = 0; i < 4; i++) {
        const f = (t / 0.4 + i / 4) % 1;
        p.px(-8 - f * 8 + rand(i, 2) * 5, 14 - rand(i, 3) * 22, tone(6.5 - f * 4));
      }
    },
  },
  // two under one beam: what the last blow of a chord looks like
  chord: {
    at: 'stand',
    ref: 17,
    size: [56, 52],
    origin: [28, 27],
    d: 0.4,
    n: 8,
    loop: 1,
    draw(p, t) {
      const k = sway(t, 0.4) * 1.5;
      head(p, -13 + k, 12, 6);
      head(p, 8 + k, 8, 6);
      stem(p, -8 + k, 11, -8 + k * 0.4, -12, 1);
      stem(p, 13 + k, 7, 13 + k * 0.4, -16, 1);
      for (let i = 0; i < 4; i++) p.line(-8 + k * 0.4, -12 + i, 14 + k * 0.4, -16 + i, tone(7 - i));
      p.glow(3, -12, 14, LUX, 0.24);
    },
  },
  // five lines that open like a fan, and the notes that ride on them
  strain: {
    at: 'lay',
    ref: 60,
    size: [146, 146],
    d: 0.42,
    n: 11,
    draw(p, t) {
      const go = 1 - (1 - clamp(t / 0.3)) ** 2;
      const gone = smooth(0.2, 0.42, t);
      const span = 1.15;
      for (let i = 0; i < 5; i++) {
        const R = 18 + go * (22 + i * 7) - i * 2 * (1 - go);
        const n = Math.ceil(R * span * 2);
        for (let j = 0; j <= n; j++) {
          const q = (j / n) * 2 - 1;
          const wave = S(q * 7 + i * 0.5 - t * 26) * 1.7 * (1 - Math.abs(q));
          const a = q * span;
          const lit = (1 - Math.abs(q) ** 2.4) * (1 - gone) - (rand(j, i, 4) < gone * 1.2 ? 1 : 0);
          if (lit < 0.1) continue;
          const [x, y] = [K(a) * (R + wave), S(a) * (R + wave)];
          p.px(x, y, tone(2.4 + lit * (i === 4 ? 4.8 : 3.4)));
          p.px(x - K(a), y - S(a), tone(1.6 + lit * 2.4));
          if (i === 4 && j % 5 === 0) p.glow(x, y, 9, LUX, 0.17 * lit);
        }
      }
      for (let i = 0; i < 6; i++) {
        const a = (rand(i, 7) - 0.5) * 1.9;
        const R = 18 + go * (22 + (i % 5) * 7) + 1;
        if (gone > 0.75) continue;
        head(p, K(a) * R, S(a) * R, 3.4 * (1 - gone * 0.6));
      }
      for (let i = 0; i < 9; i++) {
        const a = (rand(i, 11) - 0.5) * 2.2;
        const R = 22 + go * 42 + rand(i, 12) * 6;
        if (t > 0.1) spark(p, K(a) * R, S(a) * R, a, 6 * (1 - gone), 1 - gone);
      }
    },
  },
  // the same all the way round: a refrain, heard by everybody in the room
  refrain: {
    at: 'lay',
    ref: 66,
    size: [160, 160],
    d: 0.6,
    n: 13,
    draw(p, t) {
      const go = 1 - (1 - clamp(t / 0.42)) ** 2.2;
      const gone = smooth(0.28, 0.6, t);
      for (let i = 0; i < 5; i++) {
        const R = 8 + go * (30 + i * 6.6);
        const n = Math.ceil(R * TAU);
        for (let j = 0; j < n; j++) {
          const a = (j / n) * TAU;
          const lit = 1 - gone - (rand(j, i, 9) < gone * 1.3 ? 1 : 0);
          if (lit < 0.1) continue;
          const r = R + S(a * 9 + i * 0.6 + t * 9) * 1.5;
          p.px(K(a) * r, S(a) * r, tone(2 + lit * (i === 4 ? 5 : 3.2)));
          p.px(K(a) * (r - 1), S(a) * (r - 1), tone(1.6 + lit * 2.2));
          if (i === 4 && j % 6 === 0) p.glow(K(a) * r, S(a) * r, 10, LUX, 0.15 * lit);
        }
      }
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * TAU + go * 0.9 + rand(i, 3) * 0.3;
        const R = 8 + go * (30 + (i % 5) * 6.6);
        if (gone < 0.8) head(p, K(a) * R, S(a) * R, 3.7 * (1 - gone * 0.7));
      }
    },
  },
  // a string from one place to another, and it still rings
  string: {
    at: 'along',
    ref: 100,
    crop: 1,
    size: [216, 14],
    origin: [0, 7],
    d: 0.12,
    n: 4,
    loop: 1,
    draw(p, t) {
      const f = (t / 0.12) * TAU;
      for (const [a, i] of [
        [K(f) * 3.4, 4],
        [-K(f) * 2.4, 5],
        [S(f) * 1.2, 7],
      ])
        for (let x = 0; x < 216; x++) p.px(x, S((x / 36) * Math.PI) * a, tone(i));
    },
  },
  // a breath with a skin round it
  bubble: {
    at: 'stand',
    ref: 24,
    size: [66, 66],
    origin: [33, 33],
    d: 0.9,
    n: 10,
    loop: 1,
    veil: [0.12, 0.28, 0.5],
    draw(p, t) {
      const f = (t / 0.9) * TAU;
      const [rx, ry] = [23 + S(f) * 1.6, 23 - S(f) * 1.6];
      p.shade(-27, -27, 27, 27, (x, y, o) => {
        const d = Math.hypot(x / rx, y / ry);
        if (d > 1) return;
        const a = Math.atan2(y, x);
        // thin in the middle; at the rim the light runs round it
        const rim = clamp((d - 0.78) / 0.22);
        const sheen = 0.5 + 0.5 * S(a * 3 + f + d * 5);
        const lit = clamp(-(x + y) / 34);
        const v = rim ** 1.5 * (2.6 + sheen * 1.8 + lit * 1.6) + sheen * 0.9 * d + 1.3;
        o.c = tone(v);
      });
      p.shade(-17, -17, -5, -5, (x, y, o) => {
        if (Math.hypot((x + 11) / 5, (y + 11) / 3.4) < 1) o.c = tone(7);
      });
      p.px(12, 12, tone(6));
      p.px(13, 11, tone(6));
      p.glow(0, 0, 30, LUX, 0.24);
    },
  },
  // and the breath let go
  pop: {
    at: 'stand',
    ref: 28,
    size: [90, 90],
    origin: [45, 45],
    d: 0.34,
    n: 8,
    draw(p, t) {
      const go = 1 - (1 - clamp(t / 0.26)) ** 3;
      const k = 1 - clamp(t / 0.34);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + rand(i, 1) * 0.3;
        const R = 20 + go * (14 + rand(i, 2) * 8);
        spark(p, K(a) * R, S(a) * R + go * go * 5, a, 10 * k, k);
      }
      if (t < 0.12) glint(p, 0, 0, 24 * (1 - t / 0.14));
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU;
        if (rand(i, 5) < go) continue;
        p.px(K(a) * (23 + go * 10), S(a) * (23 + go * 10), tone(6 * k + 1));
      }
      p.glow(0, 0, 32, LUX, 0.5 * k);
    },
  },
  // a small fish, on its way out of the water or back into it
  fish: {
    solid: 1,
    at: 'along',
    ref: 13,
    size: [36, 24],
    origin: [18, 12],
    d: 0.22,
    n: 6,
    loop: 1,
    draw(p, t) {
      const f = (t / 0.22) * TAU;
      const mid = (x) => S(f + x * 0.2) * clamp((4 - x) / 14) * 2.6; // the tail beats, the head does not
      const thick = (x) => 5.6 * Math.sqrt(Math.max(0, 1 - ((x - 2.5) / 10.5) ** 2)) * (x < 0 ? 0.92 + x * 0.045 : 1);
      p.shade(-9, -8, 14, 8, (x, y, o) => {
        const w = thick(x);
        const v = (y - mid(x)) / Math.max(0.6, w);
        if (w < 0.7 || Math.abs(v) > 1) return;
        const scale = (Math.floor(x) + Math.floor(y)) % 3 === 0 ? 0.7 : 0;
        o.c = tone(v < -0.5 ? 2.8 : v < 0.25 ? 4.2 + scale : 5.8);
      });
      // the fork of the tail, a fin above and one below
      for (let i = 0; i < 7; i++) {
        const x = -7 - i;
        for (const s of [-1, 1])
          for (let j = 0; j < 2.4; j++) p.px(x, mid(x) + s * (i * 0.85 + 0.4) - s * j, tone(4.8 - j));
      }
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 4 - i * 0.6; j++) p.px(3 - i, mid(3 - i) - 5 - j, tone(4.2 - j * 0.6));
      p.px(-1, 5, tone(4.6));
      p.px(-2, 6, tone(4));
      p.px(8, -2, tone(0.6));
      p.px(9, -2, tone(0.6));
      p.px(8, -3, tone(7));
      p.glow(1, 0, 14, LUX, 0.1);
    },
  },
  // five lines that stream behind a note from a bow
  stave: {
    at: 'along',
    ref: 50,
    size: [60, 26],
    origin: [54, 13],
    d: 0.3,
    n: 8,
    loop: 1,
    draw(p, t) {
      const f = (t / 0.3) * TAU;
      for (let i = -2; i <= 2; i++) {
        const long = 50 - Math.abs(i) * 7;
        for (let j = 0; j < long; j++) {
          const q = j / long;
          if (rand(j, i + 4, Math.floor(t * 27)) < (q - 0.45) * 1.5) continue;
          const y = i * (1.1 + q * 2.3) + S(q * 6 - f) * 2.6 * q;
          p.px(-j, y, tone(6.8 - q * 3.6 - Math.abs(i) * 0.3));
        }
      }
      p.glow(-8, 0, 18, LUX, 0.24);
      p.glow(-26, 0, 14, LUX, 0.1);
    },
  },
};
