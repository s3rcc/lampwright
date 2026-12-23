// Light, water, venom and thrown steel: shapes that noise and distance make, not lines.
import * as Q from './kit.mjs';
import { form, bar, top, flames } from './form.mjs';
const { S, K, TAU, tone, clamp, smooth, rand, noise2, fbm, out3, mix, weave, speck, LUX } = Q;

/** put a pixel if there is enough light in it: thin light breaks up into single pixels */
const lit = (o, x, y, v, lo = 1.8, hi = 5.5, soft = 0.24) => {
  if (v < 0.07 + weave(x, y) * soft) return;
  o.c = tone(lo + Math.min(1, v) * hi);
};

/** a stab: a line of light that is there at once and burns out from the hand to the point */
const lance = (o) => ({
  draw(p, t) {
    const k = t / 0.26;
    const L = 120;
    const head = L * out3((t + 0.03) / 0.06);
    const tail = smooth(0.12, 0.95, k) * 1.25;
    const W = (o.w || 8) * (1 - smooth(0.2, 1, k) * 0.7);
    const mid = (x) => (o.wave ? S((x / L) * 11) * o.wave * (1 - x / L) : 0);
    p.shade(0, -26, L + 4, 26, (x, y, q) => {
      if (x > head) return;
      const u = x / L;
      const w = W * Math.min(1, u * 2.4 + 0.1) * Math.min(1, (1 - u) * 4.5 + 0.04);
      const d = Math.abs(y - mid(x)) / Math.max(0.5, w);
      if (d > 1.9) return;
      const run = noise2(y * 1.1 + 3, x * 0.025 - t * 9);
      const fine = fbm(x * 0.045 - t * 20, y * 0.75, 3);
      const core = Math.exp(-((d / 0.34) ** 2)) * 1.15;
      const v =
        core +
        Math.exp(-d * 1.7) * (0.1 + run * 0.85) -
        clamp((tail - u) * 3.4) * (0.5 + fine) -
        k * 0.3 +
        (fine - 0.5) * 0.25;
      lit(q, x, y, v, 2, 5.4);
    });
    // air torn along on both sides
    for (let i = 0; i < 16; i++) {
      const s = i % 2 ? 1 : -1;
      const y = s * (4 + rand(i, 1) ** 1.6 * 15);
      const x = 8 + rand(i, 2) * 66 + 90 * out3(k * 0.9);
      if (x < L && k < 0.55 + rand(i, 5) * 0.4)
        Q.spark(p, x, y * (1 - (x / L) * 0.35), -s * 0.05, (8 + rand(i, 3) * 20) * (1 - k), 1 - k);
    }
    for (let x = 6; x < head; x += 9) if (x / L > tail - 0.2) p.glow(x, mid(x), W * 1.5 + 5, LUX, 0.13 * (1 - k));
    if (o.volt)
      for (let i = 0; i < 3; i++) {
        const f = Math.floor(t * 30);
        if (rand(i, f) > k)
          Q.zig(p, Q.rng(i, f), 14 + i * 12, 0, L * (0.7 + i * 0.12), (rand(i, 7, f) - 0.5) * 26, { jag: 0.18, i: 7 });
      }
    if (o.drops)
      for (let i = 0; i < 20; i++) {
        const x = 30 + rand(i, 11) * 88;
        Q.blob(
          p,
          x + 12 * k,
          (rand(i, 12) - 0.5) * 8 + (rand(i, 13) - 0.4) * 34 * k + 14 * k * k,
          (0.7 + rand(i, 14) * 1.9) * (1 - k * 0.8),
          5,
        );
      }
    // where the point went in
    const g = t < 0.03 ? 0.5 : 1 - smooth(0.1, 0.8, k);
    if (g > 0.05) {
      const X = Math.min(L, head);
      p.shade(X - 15, -22, X + 18, 22, (x, y, q) => {
        const a = Math.atan2(y, x - X);
        const r = Math.hypot((x - X) * 1.5, y);
        const ray = noise2(K(a) * 5, S(a) * 5 + 9) ** 2;
        lit(
          q,
          x,
          y,
          g * (1.5 * Math.exp(-((r / 4.5) ** 2)) + (0.35 + ray * 1.6) * (1 - r / ((o.star || 15) * (0.6 + ray)))) -
            0.08,
          2.4,
          5,
        );
      });
      p.glow(X, 0, 26, LUX, 0.6 * g);
    }
  },
});

/** what a quick thing leaves in the air behind it; it flies right, foot of the trail at x0 */
const wake = (p, t, x0, len, w, hot = 1) =>
  flames(
    p,
    x0 - len,
    -w * 1.5,
    x0,
    w * 1.5,
    (x, y) => {
      const u = (x0 - x) / len;
      return hot * (1.02 - u * 1.15) - (Math.abs(y) / (w * (1 - u * 0.6))) ** 2 * 0.75;
    },
    t,
    { v: [230, 0], sx: 0.55, sy: 2.2, rag: 0.95 },
  );

const METAL = { bump: 0.22, scale: 0.5, gloss: 0.8, rim: 1.4, dirt: 0.07 };
/** an arrow's or iron's shaft: round, with a grain */
const shaft = (x, y, L, r) => (x < -L || x > 2 || Math.abs(y) > r ? null : Math.sqrt(r * r - y * y));
/** a flat blade: thick along the middle, thin at the edge. l: half width at x */
const plate = (x, y, w, h = 2.6) => (Math.abs(y) > w ? null : h * (1 - Math.abs(y) / Math.max(0.4, w)) + 0.6);

/** one tall shield of light. y from the top, 0 to 46 */
const edge = (y) =>
  y < 26 ? 16 - (y < 3 ? (3 - y) * 1.2 : 0) : 16 * Math.sqrt(Math.max(0, 1 - ((y - 26) / 21) ** 1.9));
const shield = (p, t, broken = 0) => {
  const h = (t / 0.6) * TAU;
  p.shade(-18, -47, 18, 0, (x, Y) => {
    const y = 47 + Y;
    const d = edge(y) - Math.abs(x);
    if (d < 0) return;
    const n = fbm(x * 0.1 + K(h) * 0.3, y * 0.08 + S(h) * 0.3, 4);
    if (broken && noise2(x * 0.2 + 7, y * 0.2) < broken * 1.15) return;
    const rim = Math.exp(-((d / 1.7) ** 2)) + Math.exp(-(((d - 5) / 0.8) ** 2)) * 0.45;
    const [cx, cy] = [Math.abs(x), Math.abs(y - 20)];
    const lamp =
      Math.exp(-(((cx + cy) / 3.6) ** 2)) * 1.3 +
      Math.exp(-((cx / 0.8) ** 2)) * clamp(1 - cy / 17) * 0.75 +
      Math.exp(-((cy / 0.8) ** 2)) * clamp(1 - cx / 12) * 0.75;
    // threads of light rising through it
    const run = noise2(x * 0.8 + 3, 2) * noise2(y * 0.11 + S(h) * 0.5, x * 0.3 + K(h) * 0.5);
    const v = rim * 0.95 + lamp + run * 0.75 + (n - 0.35) * 0.4;
    p.blend(x, Y, tone(1.9 + clamp(v) * 5.4), clamp(0.2 + v * 0.75));
  });
  p.glow(0, -27, 24, LUX, 0.16 * (1 - broken));
  p.glow(0, -27, 9, LUX, 0.35 * (1 - broken));
};

export const LIGHT = {
  lance: lance({ w: 8, star: 19 }),
  jab: lance({ w: 4.6, star: 15, volt: 1 }),
  fang: lance({ w: 5, star: 13, wave: 5, drops: 1 }),
  // the hunter's arrow
  arrow: {
    draw(p, t) {
      wake(p, t, -14, 74, 6);
      form(
        p,
        -44,
        -8,
        18,
        8,
        (x, y) => {
          const f = x < -25 && x > -43 ? plate(x, y, 5.6 * clamp((-24 - x) / 8) * clamp((x + 44) / 3), 1.4) : null;
          return top(
            shaft(x, y, 40, 1.5),
            x > 1 ? plate(x, y, x < 4 ? (x - 1) * 1.9 : 5.6 * (1 - (x - 4) / 12.6)) : null,
            f,
          );
        },
        {
          ...METAL,
          skin: (x, y) => (x > 1 ? 0.75 : x < -25 ? 0.5 + 0.35 * (((x * 1.6 + Math.abs(y) * 2 + 90) % 3) / 3) : 0.45),
          glow: (x) => clamp((x - 1) / 9) * 2.2 + 0.5,
        },
      );
      p.glow(11, 0, 12, LUX, 0.5);
      p.glow(-12, 0, 20, LUX, 0.12);
    },
  },
  // the whaler's iron: a barb on a long shank
  iron: {
    draw(p, t) {
      wake(p, t, -18, 58, 7);
      form(
        p,
        -48,
        -11,
        21,
        11,
        (x, y) => {
          const a = Math.abs(y);
          // two barbs swept back
          const c = 8.2 - (x - 0.5) * 0.46;
          const barb =
            x > -9 && x < 19 && a < c && a > c - 3.4 - clamp((x - 2) / 10) * 6
              ? 2.4 * (1 - Math.abs(a - c + 1.9) / 6) + 1
              : null;
          return top(shaft(x, y, 47, 1.7), barb, x > -12 && x < -7 && a < 3 ? 3.4 : null);
        },
        {
          ...METAL,
          bump: 0.45,
          skin: (x, y) => 0.42 + 0.35 * fbm(x * 0.2, y * 0.4, 3),
          glow: (x) => clamp((x + 4) / 20) * 2 + 0.4,
        },
      );
      p.glow(12, 0, 14, LUX, 0.4);
    },
  },
  // a splinter of ice
  shard: {
    draw(p, t) {
      wake(p, t, -4, 44, 5, 0.95);
      form(
        p,
        -16,
        -7,
        15,
        7,
        (x, y) => {
          const w = x < 0 ? 5.6 * (1 + x / 15) : 5.6 * (1 - x / 14);
          if (Math.abs(y) > w) return null;
          const s = y / Math.max(0.3, w);
          return w * (s < -0.25 ? (s + 1) * 1.1 : (1 - s) * 0.66);
        },
        {
          bump: 0.4,
          grain: (x, y) => fbm(x * 0.16, y * 0.5, 3),
          gloss: 1,
          rim: 1.6,
          skin: () => 0.7,
          glow: (x) => 1.2 + clamp(x / 12) * 1.5,
        },
      );
      for (let i = 0; i < 7; i++) {
        const u = (t / 0.2 + rand(i, 1)) % 1;
        p.px(-10 - u * 34, (rand(i, 2) - 0.5) * 13 * (0.5 + u), tone(7 - u * 4));
      }
      p.glow(3, 0, 13, LUX, 0.42);
    },
  },
  // a knife that swims, and drips
  serpent: {
    draw(p, t) {
      const h = (t / 0.32) * TAU;
      const mid = (x) => S(x * 0.16 + h) * 4 * clamp(-x / 30);
      p.shade(-56, -12, 6, 12, (x, y, o) => {
        const u = clamp((4 - x) / 56);
        const w = 4 * (1 - u) ** 0.7 + 0.4;
        const d = Math.abs(y - mid(x)) / w;
        const n = fbm(x * 0.11 + t * 14, y * 0.4, 3);
        const l = (mid(x) - y) / w;
        lit(o, x, y, 1 - d ** 2 * 0.9 - u * 0.5 + (n - 0.5) * 0.9 + l * 0.22, 1.9, 4.4);
      });
      form(p, -6, -6, 15, 6, (x, y) => plate(x, y, x < 1 ? 4.8 * clamp((x + 6) / 7) : 4.8 * (1 - (x - 1) / 13.5)), {
        ...METAL,
        skin: () => 0.7,
        glow: (x) => 0.6 + clamp(x / 12) * 1.8,
      });
      for (let i = 0; i < 6; i++) {
        const u = (t / 0.32 + rand(i, 1)) % 1;
        Q.blob(p, -10 - rand(i, 2) * 34 - u * 8, 3 + u * 8, 1.5 * (1 - u), 5);
      }
      p.glow(4, 0, 12, LUX, 0.35);
    },
  },
  // moonlight standing on the floor
  pillar: {
    glow: 1,
    draw(p, t) {
      const h = t / 0.6;
      p.shade(-37, -178, 37, 12, (x, y) => {
        const u = clamp(-y / 178);
        const W = 31 + 1.5 * S(y * 0.045 + h * TAU);
        const v = Math.abs(x) / W;
        const foot = y > 0 ? (x / W) ** 2 + (y / 10) ** 2 : 0;
        if (v > 1.12 || foot > 1) return;
        // curtains of light, each with its own strength, sliding slowly
        const c = noise2(x * 0.22 + 9, S(h * TAU) * 0.25 + y * 0.004);
        const f = noise2(x * 0.75 + 30, y * 0.006 + K(h * TAU) * 0.2);
        const run = (((y * 0.011 + noise2(Math.floor(x) * 0.8, 5) * 7 + h) % 1) + 1) % 1;
        const comet = f > 0.52 ? clamp(1 - run / 0.42) ** 2 : 0;
        const rim = Math.exp(-(((v - 0.97) / 0.045) ** 2));
        let a =
          Math.exp(-((v / 0.3) ** 2)) * 0.62 +
          (1 - v ** 3) * 0.12 +
          c * f * 0.55 * (1 - v * 0.4) +
          rim * 0.4 +
          comet * 0.6;
        a *= (1 - smooth(0.42, 1, u)) * (1 + clamp(1 + y / 22) * 0.5);
        if (a < 0.05) return;
        p.blend(x, y, tone(3.4 + clamp(a * 1.15) * 3.6), clamp(a));
      });
      for (let i = 0; i < 18; i++) {
        const u = (h + rand(i, 1)) % 1;
        const x = (rand(i, 2) - 0.5) * 62;
        const s = S(u * Math.PI);
        if (i % 4 === 0) Q.glint(p, x, -6 - u * 110, 3.6 * s);
        else p.px(x, -4 - u * 130, tone(3 + s * 4));
      }
      for (let y = 0; y > -150; y -= 22) p.glow(0, y, 40, LUX, 0.13 * (1 + y / 170));
      p.glow(0, 0, 44, LUX, 0.3);
    },
  },
  gate: { veil: 0, draw: (p, t) => shield(p, t) },
  gatebreak: {
    veil: 0,
    draw(p, t) {
      const k = t / 0.34;
      if (k < 0.55) shield(p, 0.1, k * 1.6);
      for (let i = 0; i < 40; i++) {
        const x = (rand(i, 1) - 0.5) * 30;
        const y = -4 - rand(i, 2) * 40;
        const X = x * (1 + k * 1.5);
        const Y = y - 14 * k * rand(i, 5) + 42 * k * k;
        const r = (0.8 + rand(i, 3) ** 2 * 3.4) * (1 - k);
        if (r < 0.9 || i % 3) Q.spark(p, X, Y, Math.atan2(60 * k - 14, x), 3.5 * (1 - k), 1 - k);
        else Q.kite(Q.shift(p, X, Y), i + k * 6, -r, r * 1.3, r * 0.7, 5);
      }
      p.glow(0, -26, 34, LUX, 0.55 * (1 - k) ** 2);
    },
  },
  // moonlight breaking: a disc of it going out in veils, a crescent, stars that stay behind
  moonburst: {
    veil: 0,
    draw(p, t) {
      const k = t / 0.6;
      const g = out3(t / 0.24);
      const R = 55 * g;
      p.shade(-58, -58, 58, 58, (x, y) => {
        const r = Math.hypot(x, y);
        if (r > R + 1) return;
        const c = x / (r || 1);
        const s = y / (r || 1);
        const n = fbm(c * 2.6 + 3, s * 2.6 + r * 0.02 - t, 4);
        const veil = fbm(x * 0.05 + 3, y * 0.05 + 7, 4);
        const front = Math.exp(-(((R - r) / (3 + 9 * n * (1 - k))) ** 2)) * (1.15 - k * 0.9);
        const inner = Math.exp(-(((37 * out3(t / 0.34) - r) / 2.2) ** 2)) * 0.5 * (1 - k) * (n > 0.42 ? 1 : 0.2);
        const v = front * (0.55 + n * 0.8) + inner + (veil - 0.36) * 0.75 * (1 - k * 1.05) * (0.35 + r / 60);
        if (v < 0.05 + weave(x, y) * 0.08) return;
        p.blend(x, y, tone(1.9 + clamp(v) * 5.4), clamp(v * 1.35));
      });
      if (k < 0.7) {
        const r = 25 * out3(t / 0.12);
        const f = 1 - smooth(0.25, 0.7, k);
        p.shade(-r - 2, -r - 2, r + 2, r + 2, (x, y, o) => {
          const d = r - Math.hypot(x, y);
          const e = Math.hypot(x - r * 0.42, y + r * 0.12) - r * 0.82;
          if (d < 0 || e < 0) return;
          const n = fbm(x * 0.16, y * 0.16, 3);
          lit(
            o,
            x,
            y,
            Math.min(d / 5, e / 6, 1) * 0.35 +
              Math.exp(-d / 2.4) * 0.7 +
              (n - 0.4) * 0.55 -
              (1 - f) * 1.15 +
              (t < 0.12 ? 0.6 : 0.12),
            2.4,
            5,
          );
        });
        p.glow(-r * 0.5, 0, 26, LUX, 0.4 * f);
      }
      for (let i = 0; i < 22; i++) {
        const a = rand(i, 31) * TAU;
        const d = (12 + rand(i, 32) * 48) * out3(t / 0.3);
        const w = clamp(1 - Math.abs(k * 1.5 - 0.3 - rand(i, 33) * 0.7) * 3);
        if (w > 0) Q.glint(p, K(a) * d, S(a) * d, (i % 3 ? 2 : 5.4) * w);
      }
      p.glow(0, 0, 56, LUX, 0.35 * (1 - k) ** 2);
    },
  },
  // something wet, thrown hard at the floor
  splat: {
    veil: 0,
    draw(p, t) {
      const k = t / 0.5;
      const g = out3(t / 0.12);
      form(
        p,
        -62,
        -62,
        62,
        62,
        (x, y) => {
          const r = Math.hypot(x, y);
          const a = Math.atan2(y, x);
          const j = Math.floor(((a + Math.PI) / TAU) * 13) % 13;
          const c = K((((a + Math.PI) / TAU) * 13 - j - 0.5) * Math.PI) ** 1.5;
          const n = fbm(x * 0.09 + 4, y * 0.09, 4);
          const R = (21 + (4 + 31 * rand(j, 77)) * c + (n - 0.5) * 15) * g;
          if (r > R) return null;
          const h = Math.min(1, (R - r) / 9) + (n - 0.5) * 1.1 - smooth(0.3, 1, k) * 1.7 + 0.2;
          return h < 0 ? null : Math.sqrt(h) * 6;
        },
        {
          bump: 0.5,
          scale: 0.13,
          gloss: 1,
          rim: 1.2,
          dirt: 0.05,
          a: 0.86,
          skin: (x, y) => 0.5 + 0.3 * fbm(x * 0.12, y * 0.12 + 9, 3),
          glow: () => clamp(0.09 - t) * 50 + 0.5,
        },
      );
      for (let i = 0; i < 42; i++) {
        const a = rand(i, 51) * TAU;
        const d = (18 + rand(i, 52) * 46) * out3(t / 0.26);
        Q.blob(p, K(a) * d, S(a) * d, (0.7 + rand(i, 53) ** 2 * 3.4) * (1 - k), 5);
      }
      p.glow(0, 0, 50, LUX, 0.6 * (1 - k) ** 3);
      p.glow(0, 0, 44, LUX, 0.13 * (1 - k));
    },
  },
  // venom: thick, slow, lit from below, with bubbles that burst
  pool: {
    veil: 0,
    draw(p, t) {
      const h = t * TAU;
      const bub = Array.from({ length: 13 }, (_, i) => {
        const u = (t + rand(i, 81)) % 1;
        const a = rand(i, 82) * TAU;
        const d = 7 + rand(i, 83) * 36;
        return [K(a) * d, S(a) * d, (2.6 + rand(i, 84) * 4.6) * Math.min(1, u * 1.7), u];
      });
      const deep = (x, y) => {
        const w = fbm(x * 0.035 + K(h) * 0.18, y * 0.035 + S(h) * 0.18, 2);
        return fbm(x * 0.045 + w * 1.6, y * 0.045 + w * 1.3 + 5, 2);
      };
      p.shade(-62, -62, 62, 62, (x, y) => {
        const r = Math.hypot(x, y);
        const R = 55 - (fbm(x * 0.06 + 11 + K(h) * 0.1, y * 0.06 + S(h) * 0.1, 3) - 0.3) * 15;
        const d = R - r;
        if (d < 0) return;
        const n = deep(x, y);
        // folds that catch the light, as on oil
        const sl = clamp((n - deep(x - 2, y - 2.6)) * 7 - 0.12);
        const fold = Math.exp(-(((n - 0.52) / 0.035) ** 2)) * 0.45;
        const shore = Math.exp(-((d / 2.6) ** 2)) * 0.62 + Math.exp(-(((d - 6) / 2.4) ** 2)) * 0.16;
        let v = 0.04 + n * 0.24 + sl * 0.5 + fold * 0.55 + shore * (0.6 + n * 0.8);
        let a = 0.42 + n * 0.16 + shore * 0.35 + sl * 0.3;
        for (const [bx, by, br, u] of bub) {
          const q = Math.hypot(x - bx, y - by);
          if (u < 0.62 && q < br) {
            const [e, f] = [(x - bx) / br, (y - by) / br];
            v =
              0.16 + (q / br) ** 5 * 0.6 + clamp(-e * 0.55 - f * 0.7) ** 4 * 1.8 + clamp(e * 0.6 + f * 0.6) ** 3 * 0.55;
            a = 0.62 + (q / br) ** 4 * 0.3;
          } else if (u >= 0.62 && u < 0.86) {
            const w = Math.abs(q - br - (u - 0.6) * 20);
            v += Math.exp(-(w * w)) * (0.86 - u) * 4 * (speck(x, y) > 0.35 ? 1 : 0);
          }
        }
        if (d < 3 && d / 3 < weave(x, y) * 0.8) return;
        p.blend(x, y, tone(1.2 + clamp(v) * 6), clamp(a));
      });
      for (let i = 0; i < 9; i++) {
        const u = (t + rand(i, 71)) % 1;
        const a = rand(i, 72) * TAU;
        const d = rand(i, 73) * 46;
        p.px(K(a) * d, S(a) * d - u * 14, tone(6.4 - u * 3));
        p.glow(K(a) * d, S(a) * d - u * 14, 5, LUX, 0.3 * (1 - u));
      }
      p.glowRing(0, 0, 50, 13, LUX, 0.2);
      p.glow(0, 0, 58, LUX, 0.1);
    },
  },
  // water going round and down
  whirl: {
    veil: 0,
    draw(p, t) {
      const h = (t / 0.9) * (TAU / 3);
      p.shade(-61, -61, 61, 61, (x, y) => {
        const r = Math.hypot(x, y) / 60;
        const a = Math.atan2(y, x);
        const l = Math.log(Math.max(r, 0.03));
        // wound three times, so a third of a turn brings it back
        const b = 3 * (a + 2.6 * l + h);
        const c = 3 * (a + 1.7 * l + h);
        const n = fbm(K(b) * 1.1 + 5, S(b) * 1.1 + l * 2.3, 4);
        const m = fbm(K(c) * 2.4 + 15, S(c) * 2.4 + l * 5, 4);
        const e = 1.0 - n * 0.13;
        if (r > e) return;
        const foam = clamp((m - 0.52) * 4) * (0.4 + r * 0.7) + clamp((n - 0.6) * 4.5) * 0.8;
        const lip = Math.exp(-(((e - r) / 0.035) ** 2)) * (0.45 + m * 0.7);
        const hole = Math.exp(-((r / 0.13) ** 2));
        const wall = Math.exp(-(((r - 0.2) / 0.06) ** 2)) * 0.4 * m;
        const v = 0.05 + m * 0.26 + r * 0.1 + foam * 0.62 + lip + wall - hole * 0.6;
        if ((e - r) * 26 < weave(x, y)) return;
        p.blend(x, y, tone(1.1 + clamp(v) * 6), clamp(0.55 + v * 0.45 + hole));
      });
      for (let i = 0; i < 24; i++) {
        const u = (t / 0.9 + rand(i, 1)) % 1;
        const R = 58 * (1 - u) ** 0.7 * (0.7 + rand(i, 2) * 0.3);
        const a = rand(i, 3) * TAU - u * 5;
        p.px(K(a) * R, S(a) * R, tone(7 - u * 2));
        if (i % 3 === 0) p.glow(K(a) * R, S(a) * R, 5, LUX, 0.35 * (1 - u));
      }
      p.glow(0, 0, 58, LUX, 0.1);
    },
  },
  // what a wall does to the air in front of it
  shove: {
    draw(p, t) {
      const k = t / 0.36;
      p.shade(0, -72, 106, 72, (x, y, o) => {
        const a = Math.atan2(y, x);
        const f = Math.abs(a) / 0.86;
        if (f > 1) return;
        const r = Math.hypot(x, y) + f * f * 9;
        const n = fbm(a * 5, r * 0.06 - t * 3, 4);
        const thr = noise2(a * 17, r * 0.03);
        let v = 0;
        for (let i = 0; i < 3; i++) {
          const u = clamp((t - i * 0.045) / 0.27);
          if (u <= 0 || u >= 1) continue;
          const q = (18 + 78 * out3(u) - i * 5 - r) / ((19 - i * 4) * (1 - u * 0.6));
          if (q < 0 || q > 1) continue;
          v = Math.max(
            v,
            Math.exp(-((q / 0.12) ** 2)) * 0.55 +
              (1 - q) ** 1.6 * (0.15 + thr * 0.8) +
              (n - 0.5) * 0.6 -
              u * 0.85 -
              i * 0.12,
          );
        }
        lit(o, x, y, v - f ** 4 * 0.7, 2, 5.4);
      });
      for (let i = 0; i < 24; i++) {
        const a = (rand(i, 61) - 0.5) * 1.6;
        const d = 14 + 86 * out3((t + rand(i, 62) * 0.06) / 0.34) * (0.45 + rand(i, 63) * 0.55);
        if (k < 0.55 + rand(i, 64) * 0.4) Q.spark(p, K(a) * d, S(a) * d, a, 13 * (1 - k), 1 - k);
      }
      p.glow(30 + 50 * out3(k), 0, 44, LUX, 0.5 * (1 - k) ** 2);
    },
  },
  // wind with nothing in it but what it carries
  gale: {
    draw(p, t) {
      const f = t / 0.6;
      p.shade(-61, -61, 61, 61, (x, y, o) => {
        const r = Math.hypot(x, y);
        if (r < 12 || r > 60) return;
        const a = Math.atan2(y, x);
        let v = 0;
        for (const j of [0, 1]) {
          // two layers of threads, each fading in and out while it turns
          const u = (f + j * 0.5) % 1;
          const b = a - u * 2.6 + r * 0.012;
          const n = fbm(K(b) * 1.5 + j * 9, S(b) * 1.5 + r * 0.21, 3);
          const w = noise2(r * 0.95 + j * 30, K(b) + S(b) * 1.7);
          v = Math.max(v, (n * 0.6 + w * 0.65 - 0.76) * 3.2 * S(Math.PI * u));
        }
        lit(o, x, y, v * smooth(12, 24, r) * (1 - smooth(52, 60, r)), 2.2, 4.8);
      });
      for (let i = 0; i < 18; i++) {
        const u = (f + rand(i, 91)) % 1;
        const R = 18 + rand(i, 92) * 40;
        const a = rand(i, 93) * TAU + u * 2.6;
        Q.spark(p, K(a) * R, S(a) * R, a + Math.PI / 2, 5 * S(Math.PI * u), S(Math.PI * u));
      }
      p.glowRing(0, 0, 40, 20, LUX, 0.13);
    },
  },
  // brambles closing a ring: grows once, then stays
  brier: {
    draw(p, t) {
      const g = clamp((t + 0.05) / 0.4);
      const at = (a, s) => 54 + 4.5 * S(a * 6 * s + (s < 0 ? 2 : 0));
      const near = [];
      for (const s of [1, -1]) {
        const N = 120;
        for (let i = 0; i < N * g; i++) {
          const a = (i / N) * TAU * s + (s < 0 ? 1 : 0);
          const b = ((i + 1) / N) * TAU * s + (s < 0 ? 1 : 0);
          const lift = 2.4 * S(a * 6 + (s < 0 ? 1.5 : 0)) * s;
          near.push([K(a) * at(a, s), S(a) * at(a, s), K(b) * at(b, s), S(b) * at(b, s), 2.9, 2.9, lift]);
          if (i % 6 === 2) {
            const d = i % 12 === 2 ? 1 : -1;
            const r = at(a, s);
            near.push([
              K(a) * r,
              S(a) * r,
              K(a + 0.09 * s) * (r + 10 * d),
              S(a + 0.09 * s) * (r + 10 * d),
              2.1,
              0.4,
              lift + 1,
            ]);
          }
        }
      }
      // sort the pieces into cells so every pixel only looks at its neighbours
      const cell = new Map();
      const key = (x, y) => Math.floor(x / 12) * 100 + Math.floor(y / 12);
      for (const q of near)
        for (let i = -1; i < 2; i++)
          for (let j = -1; j < 2; j++) {
            const k = key((q[0] + q[2]) / 2 + i * 12, (q[1] + q[3]) / 2 + j * 12);
            cell.has(k) ? cell.get(k).push(q) : cell.set(k, [q]);
          }
      form(
        p,
        -68,
        -68,
        68,
        68,
        (x, y) => {
          let z = null;
          for (const q of cell.get(key(x, y)) || []) {
            const m = bar(x, y, ...q);
            if (m !== null && (z === null || m > z)) z = m;
          }
          return z;
        },
        {
          bump: 0.6,
          scale: 0.4,
          gloss: 0.2,
          rim: 1.2,
          skin: (x, y) => 0.45 + 0.45 * fbm(x * 0.3, y * 0.3, 3),
          glow: (x, y) => 0.3 + clamp((Math.abs(Math.hypot(x, y) - 54) - 5) / 7) * 2.2,
        },
      );
      p.glowRing(0, 0, 54, 13, LUX, 0.12 * g);
    },
  },
  // three blades round a pin; turned in the game
  disc: {
    draw(p, t) {
      const f = t > 0.05 ? 0.35 : 0;
      p.shade(-29, -29, 29, 29, (x, y, o) => {
        const r = Math.hypot(x, y);
        if (r > 28) return;
        const a = ((((Math.atan2(y, x) + f - r * 0.055) % (TAU / 3)) + TAU) % (TAU / 3)) / (TAU / 3);
        const R = 10 + 14.5 * a ** 1.3;
        const n = noise2(r * 1.3, a * 2 + f * 9);
        if (r < 4) return void (o.c = tone(7 - r * 1.1));
        // steel, blurred by its own speed; beyond it the light it throws round
        const v =
          r < R
            ? Math.exp(-(((R - r) / 1.8) ** 2)) * 0.75 + 0.16 + a * 0.3 + (n - 0.5) * 0.7
            : (n - 0.45) * 1.1 * (1 - (r - R) / 15) - 0.1;
        lit(o, x, y, v, 1.7, 5.6);
      });
      p.glow(0, 0, 30, LUX, 0.3);
      p.glowRing(0, 0, 23, 7, LUX, 0.2);
    },
  },
  // a crescent as long as a cart, with what it leaves in the air
  sickle: {
    draw(p, t) {
      const f = t > 0.05 ? 1 : 0;
      p.shade(-43, -43, 43, 43, (x, y, o) => {
        const r = Math.hypot(x, y);
        const a = Math.atan2(y, x);
        const h = Math.hypot(x - 11, y - 4);
        const n = noise2(r * 1.05 + f * 7, a * 2.4);
        const m = fbm(a * 4 + f * 3, r * 0.35, 3);
        let v = 0;
        if (r <= 37 && h > 26.4) {
          const e = Math.min(1, (h - 26.4) / 2.5);
          v = (Math.exp(-(((37 - r) / 2.1) ** 2)) * 0.8 + 0.12 + n * 0.45 + (m - 0.5) * 0.45) * e;
        } else if (r > 19 && r < 38 && a > -1.25 && a < 1.45)
          v = (n * 0.6 + m * 0.6 - 0.42 - Math.abs(a) * 0.2) * smooth(19, 30, r) * 1.2;
        lit(o, x, y, v, 1.8, 5.5);
      });
      for (let a = 1.6; a < 4.8; a += 0.35) p.glow(K(a) * 33, S(a) * 33, 11, LUX, 0.2);
    },
  },
};
