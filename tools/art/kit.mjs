// Drawing helpers for the effects of the weapon Aspects. Everything is painted with PixelFX's own painter in eight
// greys; the game turns the greys into colours (see render/art.js), so one drawing serves every blessing.
// Opacity and light follow PixelFX's own numbers (tools/fxstat.mjs measures them): shapes of light are solid pixels,
// a fifth of them white and hardly any dark; smoke is see-through, about a half, with a lit cap; water and veils
// 0.4 to 0.6; and light reaches four to ten times as far as the shape, soft, with its peak at the core.
import { rgb, bolt, noise2 as wave2, rand, clamp, smooth, rng, TAU } from 'pixelfx/core/index';

/** ink, shadow, deep, body-dark, body, light, pale, white; and everything between: the baker sets the steps */
const G = [0x12, 0x2c, 0x50, 0x78, 0xa0, 0xc8, 0xe8, 0xff];
export const tone = (i) => {
  const k = clamp(i, 0, 7);
  const a = Math.min(6, Math.floor(k));
  const v = Math.round(G[a] + (G[a + 1] - G[a]) * (k - a));
  return rgb(v, v, v);
};
/** smoke has no colour of its own: the missing blue tells the baker */
export const smoke = (v) => rgb(v, v, 0);
export const LUX = rgb(255, 255, 255);
export { rand, clamp, smooth, rng, TAU };
/** smooth noise, 0 to 1 */
export const noise2 = (x, y, seed) => wave2(x, y, seed) * 0.5 + 0.5;
/** the same with fine detail in it, 0 to 1 */
export const fbm = (x, y, n = 4) => {
  let v = 0;
  let a = 0.5;
  let s = 0;
  for (let i = 0; i < n; i++) {
    v += noise2(x, y, i * 7) * a;
    s += a;
    a *= 0.55;
    [x, y] = [x * 1.62 + y * 1.22 + 3.1, y * 1.62 - x * 1.22 + 7.7];
  }
  return clamp((v / s - 0.5) * 1.5 + 0.5);
};
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** the pattern pixels break up in, 0 to 1 */
export const weave = (x, y) => (B4[(Math.floor(x) & 3) + (Math.floor(y) & 3) * 4] + 0.5) / 16;
/** one value per pixel, 0 to 1 */
export const speck = (x, y, s = 0) => rand(Math.floor(x) + 512, Math.floor(y) + 512, s);
export const S = Math.sin;
export const K = Math.cos;
export const out3 = (x) => 1 - (1 - clamp(x)) ** 3;
export const mix = (a, b, k) => a + (b - a) * k;

/**
 * A blade's path seen from above, swept clockwise. o: R rim, W width, span, sweep and tear in seconds, hold,
 * width(s, lead), look(q, s, age, u, r): how much light a pixel holds, 0 to 1; rough (how far the rim wanders), seed.
 * It is motion, not a shape: threads of light, each as long as it likes, that thin out pixel by pixel.
 */
export function smear(p, t, o) {
  if (t < 0) return;
  const { R, W, span, sweep, tear } = o;
  const pw = o.pw || 1.7;
  const head = 1 - (1 - clamp(t / sweep)) ** pw;
  const at = (s) => sweep * (1 - (1 - clamp(s)) ** (1 / pw));
  const seed = o.seed || 0;
  const E = R + (o.rough || 0) + 2;
  p.shade(-E, -E, E, E, (x, y, out) => {
    const r = Math.hypot(x, y);
    if (r < R - W - 3 || r > E) return;
    const u = Math.atan2(y, x) + span / 2;
    if (u < 0 || u > span * head) return;
    const s = u / span;
    const w = W * o.width(s, head - s);
    if (w < 0.8) return;
    const rim = R + (o.rough ? (fbm(u * 5 + seed, 3) - 0.5) * 2.4 * o.rough : 0);
    const q = (rim - r) / w;
    if (q < 0 || q > 1) return;
    const age = Math.max(0, t - at(s));
    // threads: every ring of pixels has its own strength, and its own places where it gives out
    const ring = noise2(r * 1.15 + seed * 3, u * 1.1 + 5);
    const fine = fbm(u * 5 + seed, r * 1.7, 3);
    const thread = 0.55 * ring + 0.45 * fine;
    let v = o.look ? o.look(q, s, age, u, r, thread) : blade(q, thread);
    const k = clamp((age - (o.hold || 0)) / tear);
    v *= Math.min(1, s / 0.22 + 0.12);
    v -= age * (o.cool ?? 1.5) * (0.35 + q) + k * (0.3 + (1 - thread) * 1.1);
    if (head < 1) v += 0.45 * clamp(1 - (span * head - u) / 0.4);
    if (v < 0.07 + weave(x, y) * 0.2) return;
    out.c = tone(1.7 + Math.min(1, v) * 5.6);
  });
  const ride = (u, rad, k) => p.glow(K(u - span / 2) * (R - W * 0.25), S(u - span / 2) * (R - W * 0.25), rad, LUX, k);
  if (head < 1) ride(span * head, W * 1.5 + 10, 0.4);
  for (let u = 0.1; u < span * head; u += 0.22) {
    const f = Math.exp(-(t - at(u / span)) / 0.075);
    if (f > 0.06) ride(u, W * 0.8 + 5, 0.24 * f);
  }
  // sparks of it hang where the blade has been
  if (o.trace !== 0)
    for (let u = 0; u < span * head; u += 1 / R) {
      const age = t - at(u / span) - (o.hold || 0) - tear * 0.35;
      const j = Math.floor(u * R);
      if (age < 0 || rand(j, 5, seed) > 0.42) continue;
      const f = 1 - age / (tear + 0.14) - rand(j, 6, seed) * 0.75;
      if (f <= 0) continue;
      const d = R - 1 - rand(j, 7, seed) * W * 0.3 + age * 26 * rand(j, 8, seed);
      p.px(K(u - span / 2) * d, S(u - span / 2) * d, tone(3.4 + f * 4));
    }
}

/** how light sits in the trail of a blade: burning at the edge, falling off inward in threads */
const blade = (q, n, edge = 0.09) => Math.exp(-((q / edge) ** 2)) * 0.62 + (1 - q) ** 1.5 * (0.12 + n * 0.95);
export { blade };

/** short strokes thrown off along a clockwise path of radius R */
export function flecks(p, t, o) {
  const pw = o.pw || 1.7;
  for (let i = 0; i < o.n; i++) {
    const f = (k) => rand(i, k, o.seed || 1);
    const s = f(1);
    const age = t - o.sweep * (1 - (1 - s) ** (1 / pw)) - f(6) * (o.late || 0);
    const life = o.life * (0.5 + f(2) * 0.5);
    if (age < 0 || age > life) continue;
    const a = s * o.span - o.span / 2;
    const v = o.v * (0.4 + f(3) * 0.6);
    const d = v * life * out3(age / life) * 0.6;
    const R = o.R - f(4) * (o.deep ?? 8);
    const dir = a + Math.PI / 2 - (0.25 + f(5) * 0.5) * (o.away ?? 1);
    const x = K(a) * R + K(dir) * d;
    const y = S(a) * R + S(dir) * d;
    const L = (o.len || 6) * (1 - age / life);
    const k = 1 - age / life;
    if (o.round) blob(p, x, y, (0.8 + f(7) * 2) * k + 0.4, 5);
    else spark(p, x, y, dir, L, k);
    // some stay behind as a star
    if (i % 5 === 2 && k < 0.6) glint(p, x, y, 3.6 * S((k / 0.6) * Math.PI));
  }
}

/** PixelFX's spark: a bright head, a tail two steps darker, its own light. k: 1 fresh, 0 gone */
export function spark(p, x, y, dir, L, k = 1) {
  const c = K(dir);
  const s = S(dir);
  const i = k > 0.6 ? 7 : k > 0.3 ? 6 : 5;
  if (L > 1.2) p.line(x - c * L, y - s * L, x - c * L * 0.4, y - s * L * 0.4, tone(i - 2));
  p.line(x - c * L * 0.45, y - s * L * 0.45, x, y, tone(i));
  p.glow(x, y, 4.5, LUX, 0.45 * k);
}

/** a drop or a lump: round, so the light finds its upper left; with its own light if it is bright */
export function blob(p, x, y, r, i = 4) {
  if (r > 0.5 && i > 3) p.glow(x, y, r * 2 + 2.5, LUX, 0.18);
  if (r < 1) return p.px(x, y, tone(i + 1));
  p.shade(x - r, y - r, x + r, y + r, (X, Y, o) => {
    const [a, b] = [(X - x) / r, (Y - y) / r];
    const d = a * a + b * b;
    if (d > 1) return;
    const l = -a * 0.5 - b * 0.66 + Math.sqrt(1 - d) * 0.56;
    o.c = tone(i - 2.4 + l * 4.6 + (l > 0.93 ? 1.5 : 0) + (speck(X, Y) - 0.5) * 0.9);
  });
}

/** a jagged bolt: a coloured sleeve, a white heart, light all along it */
export function zig(p, rng, x0, y0, x1, y1, o = {}) {
  const pts = bolt(rng, x0, y0, x1, y1, { jag: o.jag ?? 0.2, depth: o.depth ?? 4 });
  const w = o.w ?? 1;
  const i = o.i ?? 7;
  for (const [dx, dy] of w > 1
    ? [
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ]
    : [[0, 1]])
    p.polyline(
      pts.map(([x, y]) => [x + dx, y + dy]),
      tone(i - 2),
    );
  p.polyline(pts, tone(i));
  for (let j = 1; j < pts.length; j++) p.glowLine(...pts[j - 1], ...pts[j], 5 + w * 3, LUX, 0.13 * w);
  p.glow(x1, y1, 7, LUX, 0.35);
  return pts;
}

/** a crystal lying on the floor, pointing away from the middle: two cut faces, clouded, light caught along the ridge */
export function kite(p, a, r0, r1, w, i = 5) {
  if (r1 - r0 < 2) return;
  const c = K(a);
  const s = S(a);
  const L = r1 - r0;
  const lit = -c * 0.35 + s * 0.6; // which face looks at the light
  p.shade(
    Math.min(c * r0, c * r1) - w - 1,
    Math.min(s * r0, s * r1) - w - 1,
    Math.max(c * r0, c * r1) + w + 1,
    Math.max(s * r0, s * r1) + w + 1,
    (x, y, o) => {
      const u = (x * c + y * s - r0) / L;
      if (u < 0 || u > 1) return;
      const q = -x * s + y * c;
      const e = w * (u < 0.38 ? u / 0.38 : (1 - u) / 0.62);
      const v = q / Math.max(0.5, e);
      if (Math.abs(v) > 1) return;
      const vein = fbm(u * 4 + a * 9, q * 0.35 + a * 5, 3);
      const face = v < 0 ? 0.9 + lit : -0.7 - lit;
      const ridge = Math.exp(-((q / 0.8) ** 2)) * 1.8;
      o.c = tone(i - 1.4 + face + ridge + (vein - 0.5) * 2.6 + u * 1.2 + (Math.abs(v) > 0.8 && v < 0 ? 0.8 : 0));
    },
  );
  p.glow(c * r1, s * r1, 7, LUX, 0.3);
  p.glow(c * (r0 + L * 0.4), s * (r0 + L * 0.4), w * 2 + 4, LUX, 0.13);
}

/** a crack running out from the middle: it wanders, forks and thins, and what is under the floor shines through */
export function crack(p, a, r1, seed, hot) {
  let x = K(a) * 2;
  let y = S(a) * 2;
  let b = a;
  const go = (n, w0, fork) => {
    for (let j = 0; j < n; j++) {
      const k = 1 - j / n;
      b += (rand(seed, j, fork) - 0.5) * 0.75 + (a - b) * 0.16;
      x += K(b);
      y += S(b);
      const w = w0 * k;
      const h = hot * (0.55 + 0.45 * k) - rand(seed, j, 9) * 1.2;
      if (h > 1.4) {
        p.px(x, y, tone(h + 1));
        if (w > 0.8) p.px(x + 1, y, tone(h - 0.6));
        if (w > 1.3) p.px(x, y + 1, tone(h - 1.4));
        if (j % 4 === 0) p.glow(x, y, 4 + w * 2, LUX, 0.035 * h);
      } else if (rand(seed, j, 4) < 0.35 + k * 0.5) p.px(x, y, tone(1.6 + hot * 0.3));
      if (fork < 2 && j > 6 && rand(seed, j, 11 + fork) < 0.055) {
        const at = [x, y, b];
        b += rand(seed, j, 12) < 0.5 ? 0.9 : -0.9;
        const was = a;
        a = b;
        go(Math.floor((n - j) * 0.5), w * 0.7, fork + 1);
        a = was;
        [x, y, b] = at;
      }
    }
  };
  go(Math.max(2, Math.floor(r1 * 1.12)), 2, 0);
}

/** a wave seen from above. f(q: 0 rim, 1 inside; a): its light as a tone; it frays and gives out by the pixel */
export function hoop(p, R, th, f, rough = 0, seed = 0, gapK = 0) {
  const E = R + rough + 1;
  p.shade(-E, -E, E, E, (x, y, out) => {
    const r = Math.hypot(x, y);
    const c = x / (r || 1);
    const s = y / (r || 1);
    const n = rough ? fbm(c * 3 + seed, s * 3 + seed, 3) - 0.5 : 0;
    const q = (R + n * 2.4 * rough - r) / th;
    if (q < 0 || q > 1) return;
    const m = fbm(c * R * 0.2 + seed, s * R * 0.2 + q * 1.4, 3);
    // bright where the front is, ever thinner behind it
    const v = 1 - q * 0.75 + (m - 0.5) * 1.3 - gapK * 1.25;
    if (v < 0.12 + weave(x, y) * 0.3) return;
    out.c = tone(f(q, Math.atan2(y, x)) + (m - 0.5) * 2.4 - gapK * 0.8);
  });
  const k = clamp(th / 7) * (1 - gapK * 0.6);
  if (k > 0.05 && p.glowRing) p.glowRing(0, 0, R - th * 0.4, 7 + th, LUX, 0.3 * k);
}

/** four long arms and a white heart */
export function glint(p, x, y, L, i = 7) {
  for (const [dx, dy, k] of [
    [1, 0, 1],
    [-1, 0, 1],
    [0, -1, 0.7],
    [0, 1, 0.7],
  ]) {
    for (let d = 1; d <= L * k; d++) {
      p.px(x + dx * d, y + dy * d, tone(d < L * k * 0.45 ? i : i - 2));
      if (d < L * k * 0.3) {
        p.px(x + dx * d + dy, y + dy * d + dx, tone(i - 1));
        p.px(x + dx * d - dy, y + dy * d - dx, tone(i - 1));
      }
    }
  }
  p.px(x, y, tone(7));
  p.glow(x, y, 4 + L * 1.1, LUX, 0.5);
}

/**
 * Smoke, dust or spores: lumps [x, y, r] melt into one body of vapour. Noise eats it from the edges, the light comes from
 * the upper left, and it is see-through: about a half, thinner where it ends. own: it has the effect's colour.
 */
export function fume(p, l, i = 4, seed = 0, own = 0, thick = 0.72) {
  l = l.filter((q) => q[2] > 0.8);
  if (!l.length) return;
  const m = (f) => l.map(f);
  const x0 = Math.min(...m((q) => q[0] - q[2] * 1.4));
  const x1 = Math.max(...m((q) => q[0] + q[2] * 1.4));
  const y0 = Math.min(...m((q) => q[1] - q[2] * 1.4));
  const y1 = Math.max(...m((q) => q[1] + q[2] * 1.4));
  const body = (x, y) => {
    let v = 0;
    let f = 0;
    for (const [a, b, r] of l) {
      const d = ((x - a) ** 2 + (y - b) ** 2) / (r * r * 1.7);
      if (d >= 1) continue;
      v += (1 - d) ** 2;
      f = Math.max(f, (1 - d) * Math.min(1, r / 4));
    }
    return v ? Math.min(1.25, v) * 0.75 + f * 0.35 : 0;
  };
  const at = (x, y) => {
    const v = body(x, y);
    return v ? v - (1 - fbm(x * 0.13 + seed, y * 0.13 - seed * 1.3, 4)) * 0.85 : -1;
  };
  p.shade(x0, y0, x1, y1, (x, y) => {
    const v = at(x, y);
    if (v < 0.03) return;
    const lit = clamp(0.5 + (v - at(x - 2.5, y - 3)) * 0.85 + (v - 0.4) * 0.25);
    const a = Math.min(1, v * 2.6) * thick;
    const c = lit * 0.8 + fbm(x * 0.3 + seed, y * 0.3, 2) * 0.2;
    p.blend(x, y, own ? tone(i - 2.4 + c * 4.2) : smoke(26 + clamp(c * 0.85 + (i - 3) * 0.06) * 190), a);
  });
}

/** the same painter somewhere else, for what draws round 0, 0 */
export const shift = (p, x, y) => ({
  shade: (a, b, c, d, f) => p.shade(a + x, b + y, c + x, d + y, (X, Y, o) => f(X - x, Y - y, o)),
  glow: (a, b, ...l) => p.glow(a + x, b + y, ...l),
});
