// What a siren's music looks like, and who comes to hear it: notes, the staff they stand on, strings that ring, and a bubble with a breath in it.
import { tone, smoke, clamp, smooth, rand, noise2, fbm, weave, mix, spark, glint, LUX, S, K, TAU } from './kit.mjs';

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
  // one of the drowned choir: cold light in the shape of somebody who sings, and below the waist only wisps
  soul: {
    at: 'stand',
    ref: 24,
    size: [72, 82],
    origin: [36, 66],
    d: 0.9,
    n: 12,
    loop: 1,
    draw(p, t) {
      const f = t / 0.9;
      const h = f * TAU;
      const sing = 0.5 + 0.5 * S(h); // how wide the mouth is, and how high the arms
      const drift = (y) => S(h - y * 0.13) * 2.6 * clamp((y + 34) / 34) ** 1.4;
      const seg = (x, y, a, b, w, v) => {
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy));
        return 1 - Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u) / mix(w, v, u);
      };
      const hy = -37 - sing;
      p.shade(-32, -62, 32, 12, (x, y, o) => {
        const m = x - drift(y);
        // the threads it is made of climb for ever
        const at = (k) => fbm((m + 90) * 0.17, (y + 200 + k * 26) * 0.075, 3);
        const n = at(f) * (1 - f) + at(f - 1) * f;
        let v = 1 - Math.hypot(m / 8.6, (y - hy) / 9.8); // the head, and the hood that ends in a wisp
        const tip = (hy - 5 - y) / 13;
        if (tip > 0 && tip < 1)
          v = Math.max(v, 0.6 * (1 - Math.abs(x - S(h + 1) * 3 * tip * tip) / (6.4 * (1 - tip) ** 0.8 + 0.5)));
        const down = (y + 30) / 38; // 0 at the shoulders, 1 where nothing is left
        if (down > -0.06) v = Math.max(v, (1 - Math.abs(m) / (8.6 + S(clamp(down) * 2.6) * 4)) * (1 - down * 0.55));
        for (const s of [-1, 1]) {
          const el = [s * 14, -29 - sing * 2.5];
          const ha = [s * (23 - sing * 1.5), -43 - sing * 5];
          v = Math.max(v, seg(x, y, [s * 5, -27], el, 4.4, 3.4), seg(x, y, el, ha, 3, 1.5));
          // the sleeve hangs from it, torn at the hem
          const u = (x * s - 5) / 14;
          const under = y - (-29 - sing * 2.5 - Math.max(0, u - 0.6) * 22);
          const hang = 15 - Math.abs(u - 0.62) * 15 + S(h - u * 3) * 2;
          if (u > 0 && u < 1.12 && under > 0 && under < hang) v = Math.max(v, 0.62 * (1 - under / hang));
        }
        const rag = 0.18 + clamp(down) * 0.95;
        const w = v + (n - 0.55) * rag * 1.5 - clamp(down - 0.55) * 0.9;
        if (w < 0.04 + weave(x, y) * 0.16 * (1 + clamp(down) * 2)) return;
        // hollow: the light sits at the rim, the inside is deep; the face is what one sees
        const rim = clamp(1 - w * 2.3);
        let c = 2.1 + rim * 2.8 + (n - 0.5) * 4.4 + clamp((-x - y - 26) / 50) * 0.9;
        const e = Math.hypot(m / 5.4, (y - hy - 1) / 6.8);
        if (e < 1) {
          c = 6.5 - e * 1.5;
          const eye = Math.hypot((Math.abs(m) - 2.7) / 1.5, (y - hy + 1.4 + Math.abs(m) * 0.25) / 1.9);
          const mouth = Math.hypot(m / 1.9, (y - hy - 4) / (1.2 + sing * 1.9));
          if (eye < 1 || mouth < 1) c = 0.9;
        }
        // the open hands hold a little of the light
        const palm = Math.hypot(Math.abs(x) - 23 + sing * 1.5, y + 43 + sing * 5);
        if (palm < 4) c = Math.max(c, 6.6 - palm * 0.6);
        o.c = tone(c);
      });
      // what comes off it, upward
      for (let i = 0; i < 9; i++) {
        const u = (f + rand(i, 1)) % 1;
        const x = (rand(i, 2) - 0.5) * 34 + S(u * 6 + i) * 3;
        p.px(x, 4 - u * (24 + rand(i, 3) * 26), tone(6.4 - u * 4));
      }
      p.glow(0, hy, 13, LUX, 0.34);
      p.glow(0, -16, 22, LUX, 0.12);
    },
  },
  // the ship they went down with: black timber that lies over, and everything on it burns
  wreck: {
    at: 'stand',
    ref: 56,
    size: [148, 142],
    origin: [70, 122],
    d: 0.96,
    n: 12,
    loop: 1,
    glow: 0.4,
    draw(p, t) {
      const f = t / 0.96;
      const h = f * TAU;
      const lie = -0.13 + S(h) * 0.025; // bow up
      const [c, s] = [K(lie), S(lie)];
      const deck = (x) => -21 - (x / 50) ** 2 * (x > 0 ? 17 : 11);
      // fire that climbs for ever
      const rise = (x, y, z) => {
        const at = (k) => noise2((x + 300) * z, (y + 400 + k * 58) * z * 0.5, 5);
        return at(f) * (1 - f) + at(f - 1) * f;
      };
      const fire = (x, y) => {
        let v = 0;
        for (const [m, tall, half, leap] of [
          [-42, 30, 8, 1],
          [-25, 52, 11, 2],
          [-9, 38, 9, 1],
          [13, 62, 13, 1],
          [30, 40, 9, 2],
          [45, 25, 7, 1],
        ]) {
          const up = deck(m) + 9 - y;
          const H = tall * (0.9 + 0.2 * S(h * leap + m));
          const q = up / H;
          if (q > 1 || q < -0.12) continue;
          const lean = -14 * clamp(q) ** 1.5 + S(h + m - up * 0.09) * 5 * clamp(q);
          const w = half * (1 - q) ** 0.8 * (1 + 0.5 * S(clamp(q * 1.5) * Math.PI));
          v = Math.max(v, (1.12 - (Math.abs(x - m - lean) / Math.max(w, 0.6)) ** 1.6) * (1.1 - q * 0.75));
        }
        if (v <= 0) return 0;
        return v + (rise(x, y, 0.13) - 0.5) * 1.7 + (rise(x + 40, y, 0.31) - 0.5) * 0.9;
      };
      const box = (f_) => p.shade(-70, -114, 74, 8, (X, Y, o) => f_(X * c + Y * s, -X * s + Y * c, X, Y, o));
      const flame = (low, high) =>
        box((x, y, X, Y, o) => {
          const v = fire(x, y);
          if (v < 0.26 + weave(X, Y) * 0.2) return;
          o.c = tone(low + clamp(v * 0.7) * high);
        });
      flame(1.4, 4.4); // behind the timber, deeper
      // masts, a yard, and rags of a sail with fire along the edge
      box((x, y, X, Y, o) => {
        const mast = (m, top_, lean) => {
          const u = (deck(m) - y) / top_;
          return u > 0 && u < 1 && Math.abs(x - m - u * lean) < 2.3 - u * 1.1;
        };
        let wood = mast(4, 72, -9) || mast(-31, 34 + noise2(x, 2) * 6, 7);
        const yd = y + 76 + (x + 4) * 0.22;
        if (Math.abs(yd) < 1.3 && x > -30 && x < 24) wood = true;
        const n = fbm(x * 0.11 + 4, y * 0.11, 3);
        const hem = 30 * n + 7 + S(x * 0.23 + h) * 2.4;
        if (!wood && yd > 0 && yd < hem && x > -27 && x < 21) {
          const e = hem - yd;
          if (e < 3.2) o.c = tone(6.2 - e * 0.9);
          else if (n > 0.38 + weave(X, Y) * 0.05) o.c = smoke(46 + n * 46 - yd * 0.7);
          return;
        }
        if (wood) o.c = smoke(34 + noise2(x * 0.7, y * 0.14, 2) * 46);
      });
      // the hull: strakes, gaps where they are gone, and the fire that shows through
      box((x, y, X, Y, o) => {
        const top_ = deck(x);
        const keel = 5 - Math.max(0, x / 50) ** 3 * 27 - Math.max(0, -x / 50) ** 4 * 15;
        const u = (y - top_) / Math.max(1, keel - top_);
        if (u < 0 || u > 1 || x < -52 || x > 56) return;
        const row = Math.floor(u * 5);
        const hole = noise2(x * 0.1 + row * 3.1, row * 1.7 + 8, 3);
        const rib = Math.abs(((((x + 60) % 11) + 11) % 11) - 5.5) < 1.3;
        const torn = clamp((-x - 14) / 34) * 0.34; // the stern half is broken open
        if (!rib && hole < 0.34 + torn) {
          const v = rise(x, y, 0.16);
          if (v > 0.34) o.c = tone(2 + (v - 0.34) * 6 + (1 - u) * 0.7);
          return;
        }
        const seam = (u * 5) % 1 < 0.17;
        const g = 78 - u * 44 + noise2(x * 0.09, row * 5, 4) * 34 + (seam ? -30 : 0);
        o.c = u < 0.06 ? tone(4.8 + noise2(x * 0.4, f * 6) * 1.6) : smoke(clamp(g, 16, 118));
      });
      // before the timber only the hottest tongues, low on the deck
      box((x, y, X, Y, o) => {
        const v = fire(x, y) - 0.62 - clamp((deck(x) - y - 8) / 26) * 0.7;
        if (y > deck(x) + 5 || v < 0.1 + weave(X, Y) * 0.2) return;
        o.c = tone(3.4 + clamp(v * 1.2) * 3.2);
      });
      for (let i = 0; i < 16; i++) {
        const u = (f + rand(i, 2)) % 1;
        const x = (rand(i, 3) - 0.5) * 84 - u * 16 + S(u * 7 + i) * 4;
        p.px(x, -24 - u * (46 + rand(i, 4) * 36), tone(6.8 - u * 4.2));
      }
      p.glow(8, -34, 40, LUX, 0.16);
      p.glow(-26, -30, 26, LUX, 0.1);
    },
  },
};
