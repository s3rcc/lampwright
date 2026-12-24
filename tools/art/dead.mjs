// The Necromancer's effects: candle flame, broken ground, and what looks out of it. New drawings go to the end of the
// list in bake-art.mjs, because co-op names some of them by their number.
import * as Q from './kit.mjs';
import { flames, embers } from './form.mjs';
const { S, K, TAU, tone, clamp, smooth, rand, noise2, fbm, out3, mix, weave, smoke, LUX } = Q;

const crescent = (s) => Math.sin(Math.PI * clamp(s * 0.9 + 0.07)) ** 0.75;

/** how far the edge of a dug hole is in this direction: spadefuls, not a circle */
const edge = (a, seed) => 0.8 + 0.2 * noise2(K(a) * 2.2 + seed, S(a) * 2.2 + seed) + 0.07 * noise2(a * 6, seed);

/** clods of earth thrown out and lying round the hole. k: 0 to 1, how far they have come */
const clods = (p, R, n, k, seed) => {
  for (let i = 0; i < n; i++) {
    const a = ((i + rand(i, seed) * 0.8) / n) * TAU;
    const d = R * mix(0.45, 0.8 + rand(i, seed, 2) * 0.2, out3(k));
    const r = (1.6 + rand(i, seed, 3) * 2.6) * (1 - k * 0.35);
    const up = S(Math.min(1, k * 1.6) * Math.PI) * 9 * rand(i, seed, 4);
    const [x, y] = [K(a) * d, S(a) * d - up];
    p.shade(x - r, y - r, x + r, y + r, (X, Y, o) => {
      const [u, v] = [(X - x) / r, (Y - y) / r];
      if (u * u + v * v > 0.7 + 0.3 * noise2(X * 0.6, Y * 0.6)) return;
      o.c = smoke(48 + clamp(-u * 0.4 - v * 0.6 + 0.4) * 110);
    });
  }
};

export const DEAD = {
  // a grave left open: dark, and far down there is somebody with a light
  pit: {
    at: 'lay',
    ref: 60,
    size: [132, 132],
    d: 1.6,
    n: 12,
    loop: 1,
    glow: 0.5,
    draw(p, t) {
      const turn = (t / 1.6) * TAU;
      p.shade(-62, -62, 62, 62, (x, y, o) => {
        const r = Math.hypot(x, y);
        const a = Math.atan2(y, x);
        const q = r / (60 * edge(a, 3));
        if (q > 1) return;
        // light drifts round below, in two slow arms that close into a loop
        const drift = fbm(x * 0.055 + K(turn) * 0.5, y * 0.055 + S(turn) * 0.5, 4);
        const arm = 0.5 + 0.5 * S(a * 2 + r * 0.11 - turn);
        const deep = (1 - q) ** 0.7 * (0.35 + 0.65 * drift) * (0.45 + 0.55 * arm);
        // torn sods: broad in places, gone in others
        const torn = fbm(K(a) * 5 + 3, S(a) * 5 + q * 6, 3);
        const rim = Math.exp(-(((1 - q) / (0.05 + torn * 0.13)) ** 2)) * clamp(torn * 1.7 - 0.28);
        const v = deep * 0.75 + rim * (0.35 + 0.5 * noise2(r * 0.8, a * 9));
        // it thins out toward the middle by the pixel, so a warning on the floor shows through
        if (v < 0.13 + weave(x, y) * 0.3) return;
        o.c = tone(1 + clamp(v) * 5);
        o.a = 0.5 + rim * 0.4;
      });
      clods(p, 60, 13, 1, 31);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + 0.3;
        const u = (t / 1.6 + rand(i, 5)) % 1;
        const d = 48 * edge(a, 3) * (1 - u * 0.25);
        p.px(K(a) * d, S(a) * d - u * 9, tone(3 + S(u * Math.PI) * 4));
      }
    },
  },

  // the ground bursts, light comes up through the cracks, and the earth lies where it fell
  grave: {
    at: 'lay',
    ref: 58,
    size: [136, 136],
    d: 0.62,
    n: 12,
    draw(p, t) {
      const k = clamp(t / 0.62);
      const open = out3(k / 0.3);
      const fade = smooth(0.14, 0.86, k);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + rand(i, 3) * 0.5;
        Q.crack(p, a, (34 + rand(i, 4) * 22) * open, 20 + i, 5 * (1 - fade) + 0.5);
      }
      Q.hoop(p, 14 + 43 * open, 15 * (1 - fade * 0.97), (q) => 5.7 - q * 4.4 - fade * 2.4, 7, 4, 0.22 + fade * 0.78);
      // the hole itself glows a moment longer than the rest
      p.shade(-26, -26, 26, 26, (x, y, o) => {
        const r = Math.hypot(x, y) / (25 * edge(Math.atan2(y, x), 9) * Math.min(1, open * 1.3));
        const v = (1 - r) * 0.85 + (fbm(x * 0.12, y * 0.12 + t * 4, 3) - 0.5) * 1.3 - fade;
        if (r > 1 || v < 0.1 + weave(x, y) * 0.3) return;
        o.c = tone(1.6 + clamp(v) * 4.9);
      });
      if (k < 0.9) clods(p, 56, 17, k, 6);
      p.glow(0, 0, 46 * open, LUX, 0.26 * (1 - fade));
    },
  },

  // a flame goes up once more, lets go of its wick, and leaves a thread of smoke
  snuff: {
    at: 'stand',
    ref: 46,
    size: [84, 118],
    origin: [42, 104],
    d: 0.8,
    n: 13,
    draw(p, t) {
      const k = t / 0.8;
      const off = smooth(0.18, 0.5, k); // lifts off and shrinks
      const high = 62 * out3(k / 0.16) * (1 - off * 0.55);
      const y0 = -off * 44;
      if (k < 0.62) {
        const wide = (17 - off * 9) * (1 - smooth(0.45, 0.62, k));
        flames(
          p,
          -30,
          y0 - high - 12,
          30,
          y0 + 5,
          (x, y) => {
            const u = (y0 - y) / high;
            if (u < -0.06 || u > 1.15) return -1;
            // the outline of a candle flame: round at the foot, drawn out to one point
            const w = wide * Math.sqrt(clamp(u + 0.06)) * (1 - u) ** 0.85 * 2;
            const sway = S(u * 4 - t * 16) * 5 * u;
            const belly = Math.exp(-(((u - 0.34) / 0.3) ** 2)) * 0.42;
            return 0.68 + belly - (Math.abs(x - sway) / Math.max(1, w)) ** 1.5 * 0.85 - off * 0.2 - clamp(0.12 - u) * 2;
          },
          t,
          { v: [0, 90], rag: 0.62 },
        );
        p.glow(0, y0 - high * 0.35, 24 * (1 - off * 0.5), LUX, 0.42 * (1 - off * 0.6));
      }
      // the thread: it curls more the higher it gets
      const smokeUp = smooth(0.22, 0.75, k);
      if (smokeUp > 0) {
        const l = [];
        for (let i = 0; i < 27; i++) {
          const u = i / 26;
          if (u > smokeUp) break;
          const x = S(u * 7.5 + t * 3) * (2 + u * 13);
          l.push([x, -18 - u * 74, (1.9 + u * 4.6) * (1 - smooth(0.7, 1, k) * 0.45)]);
        }
        Q.fume(p, l, 4.4, 3, 1, 0.55 * (1 - smooth(0.7, 1, k) * 0.6));
      }
      embers(p, t, k < 0.8 ? 11 : 4, 34, 95, 5, -6);
    },
  },

  // a small flame that knows where it is going. Two hollows in it, if you look
  wisp: {
    at: 'along',
    ref: 44,
    size: [96, 56],
    origin: [68, 28],
    d: 0.4,
    n: 8,
    loop: 1,
    draw(p, t) {
      const f = t / 0.4;
      p.shade(-66, -26, 24, 26, (x, y, o) => {
        // head: a drop. Tail: tongues that wave, longer in the middle
        const u = -x / 60;
        const wave = S(f * TAU + u * 7) * 5 * clamp(u);
        const w = x > 0 ? 15 * Math.sqrt(clamp(1 - (x / 17) ** 2)) : 15 * (1 - clamp(u)) ** 1.25;
        if (w < 0.5) return;
        const q = Math.abs(y - wave) / w;
        if (q > 1.25) return;
        const tongue = noise2(x * 0.1 + S(f * TAU) * 1.2 + 9, y * 0.24 + K(f * TAU) * 1.2);
        let v =
          0.52 +
          0.45 * Math.exp(-(((x - 1) / 9) ** 2) - (y / 5) ** 2) -
          q ** 1.7 * 0.62 -
          clamp(u) * 0.5 +
          (tongue - 0.5) * (0.5 + clamp(u) * 1.7);
        // the face
        const eye = Math.min(Math.hypot((x - 6) / 1.25, y - 5.4), Math.hypot((x - 6) / 1.25, y + 5.4));
        if (v < 0.1 + weave(x, y) * 0.2) return;
        if (eye < 3.6) return void (o.c = tone(eye < 2.6 ? 0.9 : 2.4));
        o.c = tone(1.6 + clamp(v) * 5.5);
      });
      for (let i = 0; i < 6; i++) {
        const u = (f + rand(i, 2)) % 1;
        p.px(-14 - u * 46, (rand(i, 3) - 0.5) * 30, tone(6.6 - u * 4));
      }
      p.glow(3, 0, 24, LUX, 0.34);
      p.glow(-22, 0, 17, LUX, 0.2);
    },
  },

  // a scythe's round, and small flames stand up where it has been
  harvest: {
    at: 'lay',
    ref: 62,
    size: [150, 150],
    d: 0.56,
    n: 13,
    draw(p, t) {
      const o = { R: 62, W: 27, span: 4.6, sweep: 0.2, tear: 0.24, hold: 0.03, seed: 12, rough: 1 };
      Q.smear(p, t, {
        ...o,
        width: (s, lead) => crescent(s) * (0.75 + 0.35 * clamp(1 - lead * 2)),
        look: (q, s, age, u, r, n) => Q.blade(q, n, 0.06) + (q > 0.5 ? 0.12 * n : 0),
      });
      // a second, thinner edge inside: the crook has a hook
      Q.smear(p, t - 0.03, {
        ...o,
        R: 40,
        W: 6,
        span: 3.7,
        seed: 21,
        trace: 0,
        width: crescent,
        look: (q, s, age, u, r, n) => 0.25 + n * 0.5,
      });
      for (let i = 0; i < 11; i++) {
        const s = (i + 0.5) / 11;
        const age = t - 0.2 * (1 - (1 - s) ** (1 / 1.7)) - 0.05;
        if (age < 0 || age > 0.32) continue;
        const a = s * 4.6 - 2.3;
        const grow = S((age / 0.32) * Math.PI);
        const R = 47 + rand(i, 8) * 9;
        const [x, y] = [K(a) * R, S(a) * R];
        const h = (5 + rand(i, 9) * 4) * grow;
        // drawn from above, a flame is a drop that points outward
        p.shade(x - h - 2, y - h - 2, x + h + 2, y + h + 2, (X, Y, out) => {
          const u = ((X - x) * K(a) + (Y - y) * S(a)) / h;
          const v = (-(X - x) * S(a) + (Y - y) * K(a)) / h;
          const w = 0.55 * Math.sqrt(clamp((u + 1) / 0.8)) * clamp((1 - u) / 1.2);
          if (u < -1 || u > 1 || Math.abs(v) > w) return;
          out.c = tone(7 - (Math.abs(v) / w) * 2.4 - (1 - grow) * 1.5);
        });
        p.glow(x, y, 9 * grow, LUX, 0.3 * grow);
      }
    },
  },

  // leather that runs out in a wave and cracks at the very end
  lash: {
    at: 'along',
    ref: 124,
    size: [164, 72],
    origin: [8, 36],
    d: 0.3,
    n: 9,
    draw(p, t) {
      const run = out3(t / 0.085);
      const gone = smooth(0.11, 0.3, t);
      const L = 124 * run;
      const at = (u) => S(u * 5.4 - run * 4.6) * 15 * (1 - run * 0.75) * S(Math.min(1, u * 1.2) * Math.PI);
      p.shade(0, -26, 126, 26, (x, y, o) => {
        const u = x / 124;
        if (x > L) return;
        const d = Math.abs(y - at(u));
        const w = 2.3 * (1 - u * 0.5);
        const near = Math.exp(-((d / w) ** 2));
        const trail = Math.exp(-((d / 9) ** 2)) * 0.32 * fbm(x * 0.09, y * 0.3, 3);
        const v = near * (0.36 + 0.6 * u) + trail - gone * (1.35 - u * 0.5) * (0.5 + noise2(x * 0.14, 4));
        if (v < 0.1 + weave(x, y) * 0.24) return;
        o.c = tone(1.7 + clamp(v) * 5);
      });
      for (let u = 0.1; u < run; u += 0.1) p.glow(u * 124, at(u), 8, LUX, 0.12 * (1 - gone));
      // the crack
      const c = t - 0.07;
      if (c < 0) return;
      const k = clamp(c / 0.2);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9 - 0.5) * 4.6 + rand(i, 4) * 0.3;
        const d = (7 + rand(i, 5) * 17) * out3(k);
        Q.spark(p, 124 + K(a) * d, S(a) * d, a, 9 * (1 - k), 1 - k);
      }
      if (k < 0.7) Q.glint(p, 124, 0, 13 * S(((k / 0.7) * 0.7 + 0.3) * Math.PI));
      p.glow(124, 0, 22, LUX, 0.55 * (1 - k));
    },
  },
};
