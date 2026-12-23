// Stone, wood, metal, bone, ice and water: things with a body, lit instead of outlined (see form.mjs).
import * as Q from './kit.mjs';
import { form, bar, top, ball, flames, embers, rock } from './form.mjs';
const { S, K, TAU, tone, clamp, smooth, rand, noise2, fbm, out3, mix, weave, speck, LUX } = Q;

/** earth thrown up round the foot of something that comes out of the floor */
const clods = (p, t, n, w, seed, life = 0.5) => {
  for (let i = 0; i < n; i++) {
    const u = t - rand(i, seed) * 0.05;
    if (u < 0 || u > life) continue;
    const x = (rand(i, seed, 1) - 0.5) * w + (rand(i, seed, 2) - 0.5) * 130 * u;
    const y = -(70 + rand(i, seed, 3) * 110) * u + 330 * u * u;
    const r = (1 + rand(i, seed, 4) * 2.6) * (1 - (u / life) ** 3);
    if (y < 3) r > 2.2 ? rock(p, x, y, r, u * 9 + i, { seed: i }) : Q.blob(p, x, y, r, 2.6);
  }
};
const dust = (p, t, n, w, w1, seed, r, end) => {
  const l = [];
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1) - 0.5) * 2;
    l.push([
      a * (w + w1 * out3(t / 0.3)),
      1 - rand(i, seed) * 5,
      (r + rand(i, seed, 5) * r) * (1 - smooth(end * 0.25, end, t)),
    ]);
  }
  Q.fume(p, l, 3, seed + t * 1.5);
};
/** a sphere turning: where on it a pixel lies */
const globe = (x, y, r, h) => {
  const z = Math.sqrt(Math.max(0, r * r - x * x - y * y));
  return [x * K(h) + z * S(h), y, -x * S(h) + z * K(h)];
};

const cask = (p, x0, y0, h, k = 1) => {
  const c = K(h);
  const s = S(h);
  const uv = (X, Y) => [((X - x0) * c + (Y - y0) * s) / k, (-(X - x0) * s + (Y - y0) * c) / k];
  const hoop = (y) => Math.abs(Math.abs(y) - 10.5) < 1.7 || Math.abs(y) > 16.6;
  form(
    p,
    x0 - 25 * k,
    y0 - 25 * k,
    x0 + 25 * k,
    y0 + 25 * k,
    (X, Y) => {
      const [x, y] = uv(X, Y);
      const w = 13 * Math.sqrt(Math.max(0, 1 - (y / 31) ** 2));
      if (Math.abs(y) > 18.6 || Math.abs(x) > w) return null;
      const a = Math.asin(x / w);
      const gap = Math.abs(((a * 3.2 + 40.5) % 1) - 0.5) < 0.09;
      return Math.sqrt(w * w - x * x) + (hoop(y) ? 0.9 : gap ? -0.9 : 0);
    },
    {
      bump: 0.35,
      grain: (X, Y) => {
        const [x, y] = uv(X, Y);
        return fbm(x * 0.9 + 5, y * 0.09, 4);
      },
      skin: (X, Y) => {
        const [x, y] = uv(X, Y);
        return hoop(y) ? 0.62 + 0.3 * fbm(x * 0.4, y, 2) : 0.42 + 0.42 * fbm(x * 0.8 + 5, y * 0.08, 4);
      },
      gloss: 0.16,
      plain: 0.95,
    },
  );
};

const RING = 12.6;
/** an iron gauntlet, clenched, knuckles to the right, with the cold light it is made of coming through the joints */
const gauntlet = (p, x0, k = 1, hot = 0) => {
  const at = (X, Y) => {
    const x = (X - x0) / k;
    const y = Y / k;
    const l = [];
    // the cuff: two bands and a flare
    if (x > -31 && x < -15) {
      const w = 11 + (x < -26 ? (-26 - x) * 0.5 : 0);
      if (Math.abs(y) < w)
        l.push(Math.sqrt(w * w - y * y) + (Math.abs(x + 27) < 1.4 || Math.abs(x + 17.4) < 1.5 ? 1.1 : 0));
    }
    l.push(bar(x, y, -12, -5, 2, -6, 9.5, 8.5, 2), bar(x, y, -12, 6, 2, 6, 9, 8, 2)); // the back of the hand
    for (let i = 0; i < 4; i++) {
      const v = -12 + i * 7.6;
      const e = i === 3 ? 2.6 : i === 0 ? 1.4 : 0;
      l.push(bar(x, y, 5, v, 9.6 - e, v, 4.3, 4.6, 4.6), bar(x, y, 12.4 - e, v + 0.4, 14.6 - e, v + 0.6, 4, 3.5, 4.2));
    }
    l.push(bar(x, y, -6, 11, 4, 7.6, 4.4, 4.2, 6.2), bar(x, y, 4.6, 7.4, 9.4, 4.6, 3.7, 3, 6.6)); // the thumb
    return top(...l);
  };
  const x1 = x0 - 32 * k;
  form(p, x1, -19 * k, x0 + 20 * k, 19 * k, at, {
    bump: 0.32,
    scale: 0.42,
    gloss: 0.62,
    rim: 1.1,
    skin: (X, Y) => 0.42 + 0.3 * fbm(X * 0.2 + 3, Y * 0.2, 3),
    // light in the seams: where the plates drop away
    glow: (X, Y, z) => {
      const x = (X - x0) / k;
      const low = clamp(1 - (z - 3) / 5) * (x > -13 ? 1 : 0.25);
      return hot * 2.4 + low * 2.6 * (0.6 + 0.4 * noise2(X * 0.3, Y * 0.3)) + clamp((x - 4) / 14) * 0.9;
    },
  });
  p.glow(x0 + 4 * k, 0, 26 * k, LUX, 0.16 + hot * 0.2);
};

/** the moon, or one like it: seas, craters with lit walls, and a night side */
const moon = (p, r, h = 0) => {
  const pits = [
    [-0.36, 0.2, 0.22],
    [0.26, 0.46, 0.17],
    [0.2, -0.3, 0.2],
    [-0.5, -0.34, 0.13],
    [0.5, 0.08, 0.12],
    [-0.05, 0.66, 0.1],
    [-0.14, -0.62, 0.11],
    [0.02, 0.1, 0.08],
    [0.55, -0.42, 0.09],
  ];
  form(
    p,
    -r,
    -r,
    r,
    r,
    (x, y) => {
      let z = ball(x, y, r);
      if (z === null) return null;
      for (const [a, b, c] of pits) {
        const d = Math.hypot(x / r - a, y / r - b) / c;
        if (d < 1.25) z += d < 0.8 ? -1.5 * (1 - (d / 0.8) ** 4) - 0.2 : 0.9 * (1 - Math.abs(d - 1) / 0.25);
      }
      return z;
    },
    {
      bump: 0.5,
      scale: 0.36,
      skin: (x, y) => 0.98 - 0.4 * smooth(0.5, 0.66, fbm(x * 0.09 + 12, y * 0.09 + h, 3)),
      glow: () => 0.75,
      rim: 1.3,
      dirt: 0.12,
    },
  );
  for (const [a, q] of [
    [2.6, 0.32],
    [1, 0.18],
  ])
    p.glow(0, 0, r * a, LUX, q);
};

/** a crystal standing on (x, 2): flat faces, clouded inside, bright where it is thin */
const crystal = (p, x, h, w, q, seed, i = 0, cut = 0) => {
  if (h < 3) return;
  const lean = h * q;
  p.shade(x - w * 2 - Math.abs(lean), -h - 1, x + w * 2 + Math.abs(lean), 3, (X, Y, o) => {
    const v = (2 - Y) / (h + 2);
    if (v < 0 || v > 1) return;
    const c = X - x - lean * v;
    const e = w * (v < 0.66 ? 0.72 + v * 0.42 : (1 - v) * 2.95);
    const s = c / Math.max(0.4, e);
    if (Math.abs(s) > 1) return;
    if (cut && fbm(X * 0.22 + seed, Y * 0.22, 3) < cut) return;
    const n = fbm(s * 2 + seed * 3, v * 5 + seed, 4);
    const crack = Math.abs(fbm(X * 0.12 + seed, Y * 0.08 + s, 3) - 0.5) < 0.022 ? 1.6 : 0;
    // three faces: lit, front, turned away
    const face = s < -0.42 ? 5.2 : s < 0.34 ? 3.6 : 1.9;
    const edge = Math.min(Math.abs(s + 0.42), Math.abs(s - 0.34), 1 - Math.abs(s)) * e < 0.7 ? 1.1 : 0;
    o.c = tone(face + edge + crack + (n - 0.5) * 2.4 + v * 1.4 - 0.5 + i);
  });
  p.glow(x + lean, -h, 8, LUX, 0.3);
  p.glow(x + lean * 0.5, -h * 0.5, h * 0.55, LUX, 0.1);
};

/** a thorn, a spine: from a to b, thinning to a point */
const thorn = (x, y, ax, ay, bx, by, w) => bar(x, y, ax, ay, bx, by, w, 0.5);

export const MATTER = {
  boulder: { draw: (p, t) => rock(p, 0, 0, 17, (t / 0.6) * TAU, { seed: 3 }) },
  cask: { draw: (p, t) => cask(p, 0, 0, (t / 0.6) * TAU) },
  moon: {
    draw(p, t) {
      flames(
        p,
        -22,
        -82,
        22,
        4,
        (x, y) => {
          const u = -y / 80;
          return 1.02 - u * 1.12 - (Math.abs(x) / (18 * (1 - u * 0.55))) ** 2 * 0.62 - (y > 0 ? 9 : 0);
        },
        t,
        { v: [0, 100], sx: 1.5, sy: 0.42 },
      );
      moon(p, 17);
      // the side it falls on is hot
      p.shade(-17, 6, 17, 18, (x, y, o) => {
        const r = Math.hypot(x, y);
        if (r > 17.2 || r < 13.5) return;
        if ((r - 13.5) / 3.7 + (y - 9) * 0.06 > 0.35 + weave(x, y) * 0.7) o.c = tone(6.8);
      });
      embers(p, t, 9, 26, 190, 4, -8);
    },
  },
  orb: { draw: (p) => moon(p, 17) },
  // a pearl with somebody's face in it, nearly
  pearl: {
    draw(p, t) {
      const h = (t / 0.6) * TAU;
      form(p, -13, -13, 13, 13, (x, y) => ball(x, y, RING), {
        bump: 0,
        gloss: 1.1,
        rim: 1.5,
        a: 0.82,
        dirt: 0.05,
        skin: (x, y) => 0.4 + 0.42 * fbm(x * 0.1 + K(h) * 0.5, y * 0.16 + S(h) * 0.5 + x * 0.06, 3),
        glow: (x, y) => 1.3 * clamp((x * 0.6 + y * 0.8) / RING) ** 2,
      });
      p.px(-4, -6, tone(7));
      p.px(-5, -5, tone(7));
      p.glow(0, 0, 26, LUX, 0.24);
    },
  },
  // a gobbet of the sea
  drop: {
    draw(p, t) {
      const h = (t / 0.32) * TAU;
      p.shade(-36, -15, 13, 15, (x, y) => {
        const v = x < 0 ? -x / 34 : 0;
        const n = fbm(x * 0.13 + t * 30, y * 0.26 + 3, 3);
        const e =
          (x < 0 ? 11 * (1 - v) ** 0.75 : Math.sqrt(Math.max(0, 121 - x * x))) * (0.86 + n * 0.34 * (0.3 + v * 2));
        const d = Math.abs(y) / Math.max(0.5, e);
        if (d > 1 || v > 1) return;
        const l = -y / Math.max(1, e);
        const run = noise2(x * 0.09 + t * 22, y * 0.55);
        const c = 2.2 + l * 1.7 + (run - 0.4) * 3 + (d > 0.8 ? 1.9 : 0) + (x > 5 ? 1 : 0);
        p.blend(x, y, tone(c + (speck(x, y) - 0.5) * 0.8), 0.6 + 0.35 * Math.max(d ** 3, l));
      });
      for (const [x, y] of [
        [2, -6],
        [3, -6],
        [4, -5],
        [1, -6],
        [3, -5],
      ])
        p.px(x, y, tone(7));
      for (let i = 0; i < 9; i++) {
        const u = (t / 0.32 + rand(i, 2)) % 1;
        Q.blob(p, -10 - u * 24, (rand(i, 3) - 0.5) * 24 * (0.4 + u) + S(h + i), 1.9 * (1 - u), 5);
      }
      p.glow(0, 0, 24, LUX, 0.2);
    },
  },
  // lightning that has not decided yet: gas in a ball, and threads in the gas
  ball: {
    veil: 0,
    draw(p, t) {
      const f = Math.round((t / 0.4) * 7);
      const q = Q.rng(f, 8);
      p.shade(-18, -18, 18, 18, (x, y) => {
        const r = Math.hypot(x, y);
        if (r > 16.8) return;
        const [a, b, c] = globe(x, y, 17, f * 0.5);
        const w = fbm(a * 0.1 + 5, b * 0.1 + c * 0.1, 3);
        const n = fbm(a * 0.13 + w * 2, b * 0.13 + c * 0.13 + f * 0.13, 4);
        const thread = Math.exp(-(((n - 0.5) / 0.045) ** 2));
        const rim = (r / 16.8) ** 7;
        const core = Math.exp(-((r / 6.5) ** 2));
        const v = thread * 0.8 + rim * 0.75 + core * 1.1 + n * 0.25;
        p.blend(x, y, tone(1.6 + clamp(v) * 5.6), clamp(0.3 + v * 0.8));
      });
      for (let i = 0; i < 5; i++) {
        const a = ((i + rand(i, f)) / 5) * TAU;
        const r = 21 + rand(i, f, 2) * 9;
        Q.zig(p, q, K(a) * 14, S(a) * 14, K(a + 0.4) * r, S(a + 0.4) * r, { jag: 0.34, depth: 3, i: 7 });
      }
      p.glow(0, 0, 34, LUX, 0.35);
      p.glow(0, 0, 11, LUX, 0.5);
    },
  },
  // a puffball that is about to: played by how near it is
  pod: {
    draw(p, t) {
      const g = 0.3 + 0.7 * out3(t * 1.4);
      const q = t > 0.55 ? S(t * 60) * 0.05 * (t - 0.4) * 3 : 0;
      const W = 22 * g * (1 + q);
      const H = 34 * g * (1 - q);
      const sacs = Array.from({ length: 15 }, (_, i) => {
        const a = rand(i, 3) * 2 - 1;
        const v = 0.16 + rand(i, 4) * 0.7;
        return [a * W * 0.78 * Math.sqrt(1 - (v - 0.3) ** 2), -v * H, (1.7 + rand(i, 5) * 2.6) * g * (1 + t * 0.55)];
      });
      form(
        p,
        -27,
        -40,
        27,
        3,
        (x, y) => {
          const v = -y / H;
          if (v < 0 || v > 1) return null;
          const e = W * Math.sqrt(Math.max(0, 1 - (v * 1.16 - 0.22) ** 2 * 1.05));
          if (Math.abs(x) > e) return null;
          let z = Math.sqrt(e * e - x * x) * 0.8;
          for (const [a, b, r] of sacs) {
            const d = r * r - (x - a) ** 2 - (y - b) ** 2;
            if (d > 0) z += Math.sqrt(d) * 1.1;
          }
          return z;
        },
        {
          bump: 0.45,
          scale: 0.34,
          gloss: 0.35,
          rim: 1.1,
          skin: (x, y) => 0.5 + 0.35 * fbm(x * 0.16, y * 0.05 + 8, 3),
          glow: (x, y) => {
            let m = 0;
            for (const [a, b, r] of sacs) m = Math.max(m, 1 - Math.hypot(x - a, y - b) / (r * 1.3));
            return Math.max(0, m) * (1.4 + t * 2.6 + (t > 0.6 ? S(t * 50) * 0.8 : 0)) + clamp(t - 0.4) * 1.1;
          },
        },
      );
      for (const [a, b, r] of sacs) p.glow(a, b, r * 2.4 + 2, LUX, 0.12 + t * 0.16);
    },
  },
  // living rock, thrust up and gone again
  spike: {
    draw(p, t) {
      const k = t / 0.8;
      const down = smooth(0.62, 1, k);
      const l = [
        [-15, 36, 8, -0.26, 0.05],
        [16, 40, 9, 0.24, 0.04],
        [1, 62, 12, 0.03, 0],
        [-7, 27, 8, -0.12, 0.08],
        [9, 22, 7, 0.14, 0.09],
      ]
        .map(([x, h, w, q, late]) => [x, h * out3((t - late) / 0.09) * (1 - down), w, q])
        .filter((s) => s[1] > 4);
      form(
        p,
        -34,
        -66,
        34,
        4,
        (x, y) => {
          let z = null;
          for (const [i, [a, h, w, q]] of l.entries()) {
            const v = (3 - y) / (h + 3);
            if (v < 0 || v > 1) continue;
            const n = fbm(v * 5 + i * 9, i * 3 + 1, 3) - 0.5;
            const e = w * (1 - v) ** 0.72 + n * 3 * (1 - v);
            const s = (x - a - h * q * v) / Math.max(0.4, e);
            if (Math.abs(s) > 1) continue;
            // split faces, a ridge that wanders
            const rd = -0.12 + n * 0.9;
            const c = e * (s < rd ? (s + 1) / (rd + 1) : (1 - s) / (1 - rd)) * 0.95 + (i === 2 ? 3 : i < 2 ? 1 : 5);
            if (z === null || c > z) z = c;
          }
          return z;
        },
        {
          plain: 0.95,
          bump: 0.8,
          scale: 0.3,
          grain: (x, y) => fbm(x * 0.34 + 3, y * 0.13, 4),
          skin: (x, y) => 0.52 + 0.45 * fbm(x * 0.15, y * 0.09 + 4, 3),
          rim: 1,
          // still hot where it came through the floor
          glow: (x, y) =>
            (clamp(1 + y / 26) * 2.6 + clamp(0.16 - t) * 22) * (1 - k * 0.7) * fbm(x * 0.25 + 9, y * 0.25, 2),
        },
      );
      dust(p, t, 11, 16, 22, 4, 5.4, 0.7);
      clods(p, t, 16, 36, 3);
      p.glow(0, -4, 34, LUX, 0.4 * (1 - k));
    },
  },
  // ice does the same, but it breaks
  icespike: {
    draw(p, t) {
      const k = t / 0.7;
      const br = smooth(0.58, 1, k);
      for (const [i, [x, h, w, q]] of [
        [-19, 34, 5.5, -0.42],
        [20, 32, 5.5, 0.44],
        [-9, 53, 7, -0.16],
        [10, 60, 8, 0.13],
        [-2, 38, 7.5, 0.02],
        [15, 22, 5, 0.3],
        [-14, 20, 5, -0.26],
      ].entries()) {
        const g = out3((t - i * 0.012) / 0.07);
        if (g > 0.05) crystal(p, x, h * g, w, q, i + 1, t < 0.07 ? 2 : -br * 1.4, br * 0.95);
      }
      for (let i = 0; i < 26; i++) {
        const u = i < 10 ? t : t - 0.4 - rand(i, 8) * 0.1;
        if (u < 0 || u > 0.34) continue;
        const x = (rand(i, 6) - 0.5) * 40 + (rand(i, 7) - 0.5) * 130 * u;
        const y = (i < 10 ? 0 : -rand(i, 9) * 48) - 110 * u * rand(i, 10) + 260 * u * u;
        if (y < 3) Q.spark(p, x, y, 1.2 + rand(i, 3), 3.4 * (1 - u * 2), 1 - u * 1.6);
      }
      const l = [];
      for (let i = 0; i < 9; i++)
        l.push([(i / 8 - 0.5) * (44 + 40 * out3(k * 1.4)), 0, (3.4 + rand(i, 2) * 3.4) * (1 - smooth(0.3, 0.95, k))]);
      Q.fume(p, l, 5, t, 1, 0.5);
      if (t < 0.08) Q.glint(p, 0, -20, 18);
    },
  },
  // a headstone comes up out of its row
  tomb: {
    draw(p, t) {
      const g = out3(t / 0.11) * (1 - smooth(0.72, 1, t));
      const H = 58 * g;
      const q = 0.07 * S(Math.min(1, t * 4) * 9) * (1 - Math.min(1, t * 2.5)) + 0.05;
      const w = 16;
      const deep = (x, Y) => {
        // a flame cut into it, two lines of a name, a crack
        const f = Math.hypot(x * 1.5, Y - 20 - Math.abs(x) * 0.4);
        if (f < 7.4 && f > 4.6) return 1;
        if (
          (Math.abs(Y - 32) < 1 && Math.abs(x) < 9 && noise2(x * 1.3, 1) > 0.3) ||
          (Math.abs(Y - 37) < 1 && Math.abs(x) < 6 && noise2(x * 1.3, 4) > 0.3)
        )
          return 0.9;
        const c = Math.abs(x - 5 - (fbm(Y * 0.16, 2, 3) - 0.5) * 13);
        return c < 0.9 && Y < 30 && x > -2 ? 1.2 : 0;
      };
      if (H > 3)
        form(
          p,
          -25,
          -66,
          27,
          3,
          (X, y) => {
            const x = X + y * q;
            const Y = H + y;
            if (y > 1.6 || Y < 0) return null;
            const chip = (fbm(Y * 0.2 + (x > 0 ? 9 : 0), 6, 3) - 0.5) * 2.6;
            const e = (Y < w ? Math.sqrt(Math.max(0, w * w - (w - Y) ** 2)) : w) + chip;
            const d = e - Math.abs(x);
            if (d < 0) return x > 0 && d > -6 && Y > 7 ? 1 + d * 1.5 : null; // the side of the slab
            return 9 + Math.min(3, d) * 1.1 - deep(x, Y) * 1.5;
          },
          {
            plain: 1,
            bump: 0.75,
            scale: 0.3,
            rim: 0.9,
            skin: (x, y) => (0.5 + 0.42 * fbm(x * 0.13 + 2, y * 0.13, 4)) * (y > -9 ? 0.72 : 1),
            glow: (X, y) => (deep(X + y * q, H + y) > 0.5 ? 2.9 * (1 - t * 0.6) : 0) + clamp(0.1 - t) * 20,
          },
        );
      p.glow(0, -H * 0.62, 24, LUX, 0.3 * g * (1 - t * 0.6));
      dust(p, t, 11, 17, 15, 4, 5, 0.95);
      clods(p, t, 14, 34, 8);
    },
  },
  // every grave has two hands
  hand: {
    draw(p, t) {
      const g = out3(t / 0.12) * (1 - smooth(0.74, 1, t / 0.9));
      const shut = smooth(0.12, 0.26, t);
      const y0 = 66 * (1 - g);
      const l = [
        [-4, 6 + y0, -5, -22 + y0, 3.2, 0],
        [5, 6 + y0, 4, -22 + y0, 2.8, 0],
        [-5, -26 + y0, 4, -26 + y0, 4.4, 0],
      ];
      for (let i = 0; i < 5; i++) {
        const a = (i / 4 - 0.5) * 2;
        const x0 = a * 6;
        const x1 = a * 17;
        const L = 1 - Math.abs(a) * 0.18;
        const y1 = -43 * L + y0 - 2;
        l.push([x0, -28 + y0, x1, y1, 2.1, 1]);
        const x2 = x1 + a * 11 * (1 - shut) - a * shut;
        const y2 = -60 * L + y0 + shut * 3;
        l.push(
          [x1, y1, x2, y2, 1.9, 2 + shut],
          [
            x2,
            y2,
            x2 + a * 7 * (1 - shut) - (a * 10 + 0.01) * shut,
            y2 - 13 * (1 - shut) - 5 * shut,
            1.5,
            3 + shut * 2,
          ],
        );
      }
      const bone = (x, y, [a, b, c, d, r, z]) => {
        // knuckles at both ends
        const m = bar(x, y, a, b, c, d, r, r, z);
        return top(
          m,
          bar(x, y, a, b, a + 0.01, b, r * 1.38, r * 1.38, z),
          bar(x, y, c, d, c + 0.01, d, r * 1.32, r * 1.32, z),
        );
      };
      form(p, -46, -92, 46, 2, (x, y) => top(...l.map((q) => bone(x, y, q))), {
        plain: 1.05,
        bump: 0.35,
        scale: 0.4,
        gloss: 0.18,
        rim: 1,
        skin: (x, y) => 0.98 - 0.35 * fbm(x * 0.24, y * 0.12, 3) - clamp((y + 24) / 26) * 0.4,
        glow: (x, y) => clamp((y + 18) / 20) * 1.5,
      });
      for (const q of l.slice(5)) p.glow(q[2], q[3], 5, LUX, 0.1);
      p.glow(0, 0, 34, LUX, 0.34 * (1 - t));
      dust(p, t, 13, 20, 18, 4, 5.4, 0.9);
      clods(p, t, 16, 40, 5);
    },
  },
  // spines that stay where they fell: the broad end is up
  spines: {
    draw(p, t) {
      const g = out3((t + 0.03) / 0.06) * (1 - smooth(0.78, 1, t / 1.1));
      const l = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 8 - 0.5) * 2 + (rand(i, 1) - 0.5) * 0.2;
        const H = (30 + rand(i, 2) * 30) * g;
        const q = a * 0.34 + S(t * 60 + i) * 0.05 * Math.max(0, 1 - t * 5);
        l.push([a * 17, H, a * 17 + H * q, rand(i, 4) * 4]);
      }
      if (g > 0.08)
        form(
          p,
          -42,
          -66,
          42,
          3,
          (x, y) =>
            top(
              ...l.map(([a, H, b, z]) => {
                const v = (2 - y) / (H + 2);
                if (v < 0 || v > 1) return null;
                const e = 3.3 * Math.min(1, v * 2.4 + 0.15) * (v > 0.8 ? (1 - v) / 0.2 : 1);
                const c = x - mix(a, b, v);
                return Math.abs(c) > e ? null : Math.sqrt(e * e - c * c) * 1.3 + z;
              }),
            ),
          {
            bump: 0.4,
            grain: (x, y) => fbm(x * 0.6, y * 0.12, 3),
            gloss: 0.55,
            rim: 1.2,
            skin: (x, y) => 0.55 + 0.4 * (noise2(x * 0.1, y * 0.42) > 0.55 ? 1 : 0.3),
          },
        );
      if (t < 0.12) Q.glint(p, 0, -6, 17 * (1 - t / 0.16));
      dust(p, t, 9, 14, 20, 4, 4, 0.5);
      clods(p, t, 14, 30, 6, 0.4);
    },
  },
  // brambles bursting out of the ground, holding, withering
  thorns: {
    draw(p, t) {
      const k = t / 0.95;
      const g = out3(t / 0.14) * (1 - smooth(0.66, 1, k));
      const l = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 7 - 0.5) * 2;
        const x0 = a * 19;
        const dx = a * 30 + (rand(i, 1) - 0.5) * 14;
        const h = 36 + rand(i, 2) * 30 - Math.abs(a) * 14;
        const c = (rand(i, 3) - 0.5) * 50;
        const at = (u) => [x0 + dx * u + S(u * 3) * c * 0.4, 2 - h * (u * 1.5 - u * u * 0.5)];
        const n = 13;
        for (let j = 0; j < n * g; j++) {
          const u = j / n;
          const v = Math.min(g, (j + 1) / n);
          const A = at(u);
          const B = at(v);
          l.push([...A, ...B, 4 * (1 - u * 0.8), 4 * (1 - v * 0.8), (i % 3) * 3]);
          if (j % 2 && v < g) {
            const d = (j + i) % 4 < 2 ? 1 : -1;
            const L = 10.5 * (1 - u * 0.5);
            l.push([...A, A[0] + d * L, A[1] - L * 0.5, 2.6 * (1 - u * 0.4), 0.45, (i % 3) * 3 + 1.4]);
          }
        }
      }
      form(
        p,
        -56,
        -74,
        56,
        3,
        (x, y) => {
          let z = null;
          for (const [a, b, c, d, r, R, f] of l) {
            if (x < Math.min(a, c) - 5 || x > Math.max(a, c) + 5 || y < Math.min(b, d) - 5 || y > Math.max(b, d) + 5)
              continue;
            const m = bar(x, y, a, b, c, d, r, R, f);
            if (m !== null && (z === null || m > z)) z = m;
          }
          return z;
        },
        {
          bump: 0.55,
          scale: 0.42,
          gloss: 0.22,
          rim: 1.1,
          skin: (x, y) => 0.5 + 0.45 * fbm(x * 0.3, y * 0.18, 3),
          glow: (x, y) => clamp(-y / 70) * 1.1 + clamp(0.14 - t) * 16,
        },
      );
      dust(p, t, 11, 20, 20, 7, 4.4, 0.6);
      clods(p, t, 16, 44, 5);
      p.glow(0, -14, 36, LUX, 0.3 * (1 - k));
    },
  },
  // a splinter of ice, standing on its point
  icicle: {
    draw(p, t) {
      const f = t > 0.07 ? 1 : 0;
      for (let i = 0; i < 26; i++) {
        const x = (rand(i, 1) - 0.5) * 11;
        const y = -44 - rand(i, 2, f) * 42;
        p.px(x, y, tone(3 + rand(i, 3) * 3 * (1 + (y + 40) / 60)));
        if (i % 3 === 0) p.px(x, y - 1, tone(3));
      }
      form(
        p,
        -8,
        -45,
        8,
        3,
        (x, y) => {
          const v = (3 - y) / 47;
          const e = 7 * (v < 0.72 ? v / 0.72 : (1 - v) / 0.28);
          const s = x / Math.max(0.3, e);
          if (Math.abs(s) > 1) return null;
          return e * (s < -0.35 ? (s + 1) * 1.4 : s < 0.3 ? 0.91 : (1 - s) * 1.3);
        },
        {
          bump: 0.4,
          grain: (x, y) => fbm(x * 0.4 + 2, y * 0.1, 3),
          gloss: 0.8,
          rim: 1.4,
          skin: () => 0.62,
          glow: (x, y) => 1 + clamp((y + 14) / 17) * 2.4,
        },
      );
      p.glow(0, 0, 14, LUX, 0.4);
    },
  },
  // the bell from the tower that is not there any more
  bell: {
    draw(p) {
      const w = (y) =>
        y < 8 ? 9 + 5 * Math.sqrt(y / 8) : y < 38 ? 14 + ((y - 8) / 30) ** 1.8 * 7 : 21 + ((y - 38) / 14) ** 1.5 * 8;
      const cut = (x, y) => (Math.abs(y - 24 - 3 * S(x * 0.5)) < 1 && Math.abs(x) < 15 ? 1 : 0);
      form(
        p,
        -32,
        -70,
        32,
        0,
        (x, Y) => {
          const y = Y + 55;
          const r = Math.hypot(x, Y + 61);
          if (y < 0) return r < 7 && r > 2.8 ? 4 - Math.abs(r - 4.9) * 1.6 : null;
          if (y > 53) return null;
          const W = w(Math.min(52, y));
          if (Math.abs(x) > W) return null;
          const band = [10.5, 35.5, 49.5].some((b) => Math.abs(y - b) < 1.9);
          return Math.sqrt(W * W - x * x) * 0.95 + (band ? 1.7 : 0) - cut(x, y) * 1.2 - y * 0.12;
        },
        {
          bump: 0.3,
          scale: 0.4,
          gloss: 0.8,
          rim: 1.3,
          skin: (x, y) => 0.36 + 0.34 * fbm(x * 0.13 + 7, y * 0.1, 4),
          glow: (x, Y) => cut(x, Y + 55) * 3 + clamp((Y + 9) / 9) * 1.6,
        },
      );
      p.glow(0, -30, 32, LUX, 0.16);
      p.glow(0, 0, 30, LUX, 0.3);
    },
  },
  // a mast with weather round its head
  mast: {
    draw(p, t) {
      const f = Math.round((t / 0.4) * 6);
      const q = Q.rng(f, 4);
      const lit = (i) => (f + i) % 6 === 0;
      form(
        p,
        -14,
        -86,
        14,
        4,
        (x, y) => {
          const z = [bar(x, y, 0, -66, 0, -6, 3, 3)];
          if (y > -10) {
            const e = mix(4.5, 13, clamp((y + 10) / 13));
            if (y < 4 && Math.abs(x) < e) z.push(Math.sqrt(e * e - x * x) * 0.8);
          }
          for (let i = 0; i < 6; i++) {
            const b = 1 - (x / (10.5 - i * 0.7)) ** 2 - ((y + 18 + i * 8) / 2.9) ** 2;
            if (b > 0) z.push(4 + Math.sqrt(b) * 5);
          }
          z.push(ball(x, y + 74, 9.8));
          return top(...z);
        },
        {
          bump: 0.3,
          scale: 0.4,
          gloss: 0.6,
          rim: 1.2,
          skin: (x, y) => 0.38 + 0.3 * fbm(x * 0.3, y * 0.2, 3),
          glow: (x, y) => {
            if (y < -63) return 2.6 * (1 - Math.hypot(x + 1, y + 75) / 13);
            for (let i = 0; i < 6; i++) if (Math.abs(y + 18 + i * 8) < 3) return lit(i) ? 3.4 : 0.3;
            return 0;
          },
        },
      );
      for (let i = 0; i < 6; i++) if (lit(i)) p.glow(0, -18 - i * 8, 18, LUX, 0.45);
      p.glow(0, -74, 34, LUX, 0.4);
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI * rand(i, f) + 0.2;
        const r = 20 + rand(i, f, 3) * 14;
        Q.zig(p, q, K(a) * 9, -74 + S(a) * 9, K(a) * r, -74 + S(a) * r * 0.7, { jag: 0.34, depth: 3, i: 7 });
      }
      const y = -20 - rand(f, 3) * 30;
      Q.zig(p, q, -9, y, 9, y - 14, { jag: 0.4, depth: 3, i: 7 });
    },
  },
  // a fist as big as a door, for as long as it takes to land
  blow: {
    draw(p, t) {
      const k = t / 0.32;
      const x = 14 + 52 * out3((t + 0.02) / 0.07);
      if (k < 0.6) {
        const f = 1 - smooth(0.2, 0.6, k);
        flames(
          p,
          x - 78,
          -26,
          x - 8,
          26,
          (X, Y) => {
            const u = (x - 12 - X) / 66;
            return (1.05 - u * 1.1 - (Math.abs(Y) / (19 * (1 - u * 0.5))) ** 2 * 0.8) * f - (1 - f) * 0.3;
          },
          t,
          { v: [190, 0], sx: 0.5, sy: 1.9 },
        );
        gauntlet(p, x, 1.12, clamp(0.09 - t) * 9 + (k > 0.45 ? 0.6 : 0));
      }
      if (t > 0.03) {
        const u = clamp((t - 0.03) / 0.27);
        // the front of it: a bow of pressed air that tears
        p.shade(x - 4, -46, x + 38, 46, (X, Y, o) => {
          const r = Math.hypot((X - x) / 0.52, Y);
          const R = 18 + 25 * out3(u);
          const w = 11 * (1 - u) + 1;
          const q = (R - r) / w;
          if (X < x + 1 || q < 0 || q > 1) return;
          const n = fbm(Math.atan2(Y, X - x) * 5, r * 0.12, 3);
          const v = 1 - q * 0.9 + (n - 0.5) * 1.5 - u * 1.05;
          if (v > 0.14 + weave(X, Y) * 0.3) o.c = tone(2 + v * 5.4);
        });
        for (let i = 0; i < 26; i++) {
          const a = (rand(i, 6) - 0.5) * 2.8;
          const d = 14 + 44 * out3(u) * (0.35 + rand(i, 7) * 0.75);
          if (u < 0.6 + rand(i, 8) * 0.4)
            Q.spark(p, x + K(a) * 0.7 * d, S(a) * d, a, (9 + rand(i, 4) * 8) * (1 - u), 1 - u);
        }
        const l = [];
        for (let i = 0; i < 12; i++) {
          const a = (i / 11 - 0.5) * 3;
          const d = 12 + 26 * out3(u);
          l.push([x + K(a) * 0.4 * d, S(a) * d, (3 + rand(i, 2) * 6) * S(Math.PI * clamp(u * 1.05)) ** 0.6]);
        }
        Q.fume(p, l, 4, u * 2, 1, 0.55);
        p.glow(x + 12, 0, 46, LUX, 0.6 * (1 - u) ** 2);
      }
    },
  },
  // the same fist on its way to somebody else
  fist: {
    draw(p, t) {
      flames(
        p,
        -66,
        -20,
        0,
        20,
        (X, Y) => {
          const u = (-4 - X) / 60;
          return 1.1 - u * 1.12 - (Math.abs(Y) / (16 * (1 - u * 0.55))) ** 2 * 0.8;
        },
        t,
        { v: [230, 0], sx: 0.5, sy: 1.9 },
      );
      gauntlet(p, 4, 1);
      for (let i = 0; i < 9; i++) {
        const u = (t / 0.24 + rand(i, 1)) % 1;
        Q.spark(p, -16 - u * 48, (rand(i, 2) - 0.5) * 30 * (1 - u * 0.4), Math.PI, 4, 1 - u);
      }
    },
  },
  // the moment of a heavy hit: light, not a drawing of a star
  star: {
    draw(p, t) {
      const k = t / 0.26;
      const g = out3((t + 0.03) / 0.07);
      const rays = Array.from({ length: 13 }, (_, i) => [
        (i / 13) * TAU + rand(i, 1) * 0.4,
        (18 + rand(i, 2) * 24) * g,
        1.4 + rand(i, 3) * 2.8,
      ]);
      p.shade(-42, -42, 42, 42, (x, y, o) => {
        const r = Math.hypot(x, y);
        let v = 1.5 * Math.exp(-((r / (12 * (1 - k * 0.7))) ** 2)) * (1 - k);
        for (const [a, L, w] of rays) {
          const u = x * K(a) + y * S(a);
          if (u < 0 || u > L) continue;
          const q = Math.abs(-x * S(a) + y * K(a)) / (w * (1 - u / L) + 0.35);
          v = Math.max(v, (1 - q * 0.7) * (1.15 - (u / L) * 0.75) - smooth(0.1, 1, k) * (1.35 - u / L));
        }
        v += (speck(x, y, Math.floor(t * 40)) - 0.5) * 0.16;
        if (v > 0.12 + weave(x, y) * 0.22) o.c = tone(2.2 + v * 5.2);
      });
      for (let i = 0; i < 22; i++) {
        const a = rand(i, 1) * TAU;
        const d = 8 + 34 * out3(k * 1.3) * (0.3 + rand(i, 2) * 0.7);
        if (k < 0.5 + rand(i, 3) * 0.5) Q.spark(p, K(a) * d, S(a) * d, a, 6 * (1 - k), 1 - k);
      }
      p.glow(0, 0, 40, LUX, 0.8 * (1 - k) ** 2);
    },
  },
  // a floor that burns: a crust, cooled in clouds, and the melt under it
  burn: {
    veil: 0,
    draw(p, t) {
      const h = (t / 0.8) * TAU;
      p.shade(-46, -46, 46, 46, (x, y) => {
        const r = Math.hypot(x, y);
        const e = 41 - (fbm(x * 0.07 + 5, y * 0.07, 4) - 0.3) * 17;
        if (r > e) return;
        const wx = (fbm(x * 0.06, y * 0.06 + 20, 3) - 0.5) * 17;
        const wy = (fbm(x * 0.06 + 40, y * 0.06, 3) - 0.5) * 17;
        let d1 = 1e9;
        let d2 = 1e9;
        for (let i = 0; i < 21; i++) {
          const b = i * 2.39996;
          const q = 9.2 * Math.sqrt(i + 0.3);
          const d = Math.hypot(x + wx - K(b) * q, y + wy - S(b) * q);
          if (d < d1) [d2, d1] = [d1, d];
          else if (d < d2) d2 = d;
        }
        const beat = 0.62 + 0.38 * S(h + x * 0.08 + fbm(x * 0.08, y * 0.08, 2) * 9);
        const seam = Math.exp(-(((d2 - d1) / (1.9 + beat)) ** 1.3));
        const heat = fbm(x * 0.1 + K(h) * 0.35, y * 0.1 + S(h) * 0.35, 4);
        const v = seam * (0.5 + beat * 0.55) + heat * 0.34 + (speck(x, y) - 0.5) * 0.13;
        const fade = clamp((e - r) / 7);
        if (fade < weave(x, y) * 0.9) return;
        p.blend(x, y, tone(0.9 + clamp(v) * 6), 0.72 + 0.28 * clamp(v));
      });
      for (let i = 0; i < 9; i++) {
        const u = (t / 0.8 + rand(i, 1)) % 1;
        const a = rand(i, 2) * TAU;
        const d = rand(i, 3) * 32;
        p.px(K(a) * d, S(a) * d - u * 13, tone(3.5 + 3.5 * (1 - u)));
        p.glow(K(a) * d, S(a) * d - u * 13, 5, LUX, 0.35 * (1 - u));
      }
      p.glow(0, 0, 52, LUX, 0.13);
    },
  },
  // what follows a limb that goes round: the limb is at the right, the trail behind it. Turned in the game
  trail: {
    draw(p, t) {
      const f = Math.round((t / 0.21) * 3);
      p.shade(-93, -93, 93, 93, (x, y, o) => {
        const r = Math.hypot(x, y);
        const a = -Math.atan2(y, x);
        if (a < -0.05 || a > 2.1 || r > 90 || r < 16) return;
        const s = Math.max(0, a) / 2.1;
        const n = fbm(a * 3 + f * 1.3, r * 0.17 + f * 9, 4);
        const ring = noise2(r * 0.8 + f * 5, a * 1.2);
        const rim = 89 - n * 4 - s * 5;
        const in0 = 18 + s * 58;
        if (r > rim || r < in0) return;
        const q = (rim - r) / (rim - in0);
        const v =
          Math.exp(-((a / 0.09) ** 2)) * 0.6 +
          Math.exp(-((q / 0.07) ** 2)) * 0.5 +
          (1 - q) * (0.2 + ring * 0.6) -
          s * 0.85 +
          (n - 0.5) * 0.6;
        if (v < 0.09 + weave(x, y) * 0.24) return;
        o.c = tone(1.8 + Math.min(1, v) * 5.4);
      });
      for (let r = 24; r < 88; r += 8) p.glow(r, 0, 14, LUX, 0.16);
    },
  },
  // the sea, coming up through the floor: a column drawn out into threads, foam at the head, falling back as drops
  gush: {
    draw(p, t) {
      const k = t / 0.72;
      const H = 90 * out3(t / 0.16) * (1 - smooth(0.36, 0.95, k));
      const W = 19 * Math.min(1, t / 0.05) * (1 - k * 0.4);
      const thin = smooth(0.4, 1, k);
      if (H > 3)
        p.shade(-46, -H - 24, 46, 6, (x, y) => {
          const u = -y / H;
          const n = fbm(x * 0.12 + 5, y * 0.045 + t * 7, 4);
          const e = W * (0.7 + 0.42 * clamp(u) ** 3 + 0.6 * (1 - clamp(u)) ** 5) * (0.74 + n * 0.62);
          const d = Math.abs(x) / e;
          let v = 1 - d ** 2.2 - clamp((u - 0.92) * 5) - (y > 2 ? 0.5 : 0);
          // the head breaks and leans over on both sides
          const hx = (Math.abs(x) - W * 0.45) / (W * 1.25);
          const hy = (y + H - 3) / 13;
          v = Math.max(
            v,
            1.12 - Math.hypot(hx, hy - Math.abs(hx) * 0.5) + (fbm(x * 0.13, y * 0.13 + t * 5, 4) - 0.5) * 1.7 - thin,
          );
          v += (n - 0.5) * 0.7 - thin * 0.55;
          if (v < 0.06 + weave(x, y) * 0.16) return;
          const run = noise2(x * 0.42 + 2, y * 0.05 + t * 9);
          const foam = clamp((u - 0.72) * 3.2) * fbm(x * 0.2 + 7, y * 0.2 + t * 5, 3) + clamp(d - 0.6) * 1.4 * n;
          const c = 1.9 + run * 2.6 + foam * 2.7 + (run > 0.7 ? 1 : 0) + (speck(x, y, Math.floor(t * 30)) - 0.5) * 0.9;
          p.blend(x, y, tone(c), clamp(0.42 + run * 0.35 + foam));
        });
      const mist = [];
      for (let i = 0; i < 9; i++) {
        const a = (i / 8 - 0.5) * 2;
        mist.push([
          a * (18 + 26 * out3(t / 0.4)),
          1 - rand(i, 2) * 5,
          (4 + rand(i, 3) * 6) * Math.min(1, t / 0.08) * (1 - smooth(0.4, 1, k)),
        ]);
      }
      Q.fume(p, mist, 5.6, t * 2, 1, 0.55);
      for (let i = 0; i < 54; i++) {
        const u = t - rand(i, 1) * 0.16;
        if (u < 0) continue;
        const x = (rand(i, 2) - 0.5) * 165 * u + (rand(i, 3) - 0.5) * 22;
        const y = -(120 + rand(i, 4) * 240) * u + 430 * u * u - 6;
        const vy = -(120 + rand(i, 4) * 240) + 860 * u;
        if (y > 4) continue;
        const r = rand(i, 5);
        if (r > 0.7) Q.blob(p, x, y, 1.1 + (r - 0.7) * 5, 5);
        else
          Q.spark(
            p,
            x,
            y,
            Math.atan2(vy, (rand(i, 2) - 0.5) * 165),
            Math.min(5, Math.abs(vy) * 0.02),
            0.35 + 0.6 * (1 - k),
          );
      }
      // it spreads over the floor
      p.shade(-52, -11, 52, 14, (x, y, o) => {
        const r = Math.hypot(x, (y - 2) / 0.24);
        const a = Math.atan2((y - 2) / 0.24, x);
        for (const [R, q] of [
          [50, 0],
          [36, 0.08],
        ]) {
          const u = clamp((t - q) / 0.55);
          const w = (R * out3(u) - r) / 9;
          if (u <= 0 || w < 0 || w > 1) continue;
          const v = 1 - w - u * 0.9 + (fbm(a * 4 + R, r * 0.1, 3) - 0.4) * 1.1;
          if (v > 0.1 + weave(x, y) * 0.3) o.c = tone(2.6 + v * 5);
        }
      });
      p.glow(0, -H * 0.8, 40, LUX, 0.25 * (1 - k));
      p.glow(0, 0, 38, LUX, 0.24 * (1 - k));
    },
  },
  // stones and dust thrown up by something heavy
  rubble: {
    draw(p, t) {
      const k = t / 0.7;
      const l = [];
      for (let i = 0; i < 17; i++) {
        const a = (i / 16 - 0.5) * 2;
        l.push([
          a * 47 * out3(t / 0.4),
          -3 - (1 - a * a) * 26 * out3(t / 0.3) * (0.5 + rand(i, 2) * 0.7),
          (7 + rand(i, 1) * 9) * Math.min(1, t / 0.07) * (1 - smooth(0.3, 0.98, k)),
        ]);
      }
      Q.fume(p, l, 3.4, k * 1.2);
      if (t < 0.17) {
        // the flash under it, and what shoots out of the flash
        const f = 1 - t / 0.17;
        p.shade(-34, -30, 34, 8, (x, y, o) => {
          const r = Math.hypot(x * 0.75, y * 1.25);
          const v = f * 1.5 - r / 24 + (fbm(x * 0.14, y * 0.14 + t * 12, 3) - 0.5) * 0.9;
          if (v > 0.12 + weave(x, y) * 0.24) o.c = tone(2.6 + v * 4.6);
        });
        for (let i = 0; i < 20; i++) {
          const a = -Math.PI * ((i + rand(i, 8)) / 20);
          const d = (24 + rand(i, 3) * 54) * out3((t + 0.02) / 0.13);
          Q.spark(p, K(a) * d, S(a) * d * 0.85, a, 4 + 13 * f * rand(i, 4), 0.3 + f * 0.7);
        }
        p.glow(0, -4, 52, LUX, 0.8 * f * f);
      }
      for (let i = 0; i < 24; i++) {
        const x = (rand(i, 4) - 0.5) * 200 * t;
        const y = -(110 + rand(i, 5) * 210) * t + 440 * t * t - 4;
        const r = (1.3 + rand(i, 6) ** 2 * 4.6) * (1 - smooth(0.8, 1, k));
        if (y > 2 || r < 0.6) continue;
        if (r > 2) rock(p, x, y, r, t * 9 + i, { seed: i });
        else Q.blob(p, x, y, r, 3);
      }
    },
  },
  // a wave that stands and does not fall
  crest: {
    veil: 0,
    draw(p, t) {
      const h = (t / 0.5) * TAU;
      const hill = (x) =>
        33 * Math.max(0, 1 - (Math.abs(x) / 60) ** 5) * (0.9 + 0.1 * S(x * 0.1 + h)) + 1.6 * S(x * 0.27 - h * 2);
      p.shade(-62, -48, 62, 7, (x, y) => {
        const n = fbm(x * 0.09, y * 0.07 + S(h) * 0.12 + 3, 4);
        const lace = fbm(x * 0.17 + K(h) * 0.35, y * 0.17 + S(h) * 0.35, 4);
        const H = hill(x) + (lace - 0.5) * 7;
        const d = H + y; // down from the crest
        if (H < 3 || d < 0 || y > 3 + (n - 0.5) * 8) return;
        const u = clamp(d / H);
        const run = noise2(x * 0.3 + (n - 0.5) * 4, y * 0.035 + 2);
        // foam: thick on the lip, torn into lace below it
        const foam =
          clamp(1.25 - d / (6 + lace * 9)) + clamp((lace - 0.56) * 6) * (1 - u) * 0.8 + clamp((u - 0.8) * 4) * lace;
        const c = 1.7 + run * 2.6 + (1 - u) * 0.9 + foam * 3.7 + (speck(x, y) - 0.5) * 0.7;
        if (foam < 0.5 && clamp((60 - Math.abs(x)) / 9) < weave(x, y)) return;
        p.blend(x, y, tone(c), clamp(0.46 + foam * 0.55 + run * 0.18));
      });
      const l = [];
      for (let i = 0; i < 19; i++) {
        const x = -54 + i * 6;
        l.push([x, 2 + S(h + i * 1.7), (4 + S(h * 2 + i) * 1.2) * (1 - (Math.abs(x) / 62) ** 4)]);
      }
      Q.fume(p, l, 6.2, S(h) * 0.15, 1, 0.75);
      for (let i = 0; i < 26; i++) {
        const u = (t / 0.5 + rand(i, 1)) % 1;
        const x = (rand(i, 2) - 0.5) * 104 + u * 5;
        const y = -hill(x) - (5 + rand(i, 3) * 11) * S(u * Math.PI);
        p.px(x, y, tone(7 - u * 2));
        if (i % 3 === 0) p.glow(x, y, 4, LUX, 0.35 * (1 - u));
      }
      p.glowLine(-44, -26, 44, -26, 16, LUX, 0.02);
    },
  },
};
