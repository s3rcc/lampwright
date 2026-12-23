// Drawing helpers for the effects of the weapon Aspects. Everything is painted with PixelFX's own painter in eight
// greys; the game turns the greys into colours (see render/art.js), so one drawing serves every blessing.
import { rgb, bolt, noise2 as wave2, rand, clamp, smooth, rng, TAU } from 'pixelfx/core/index';

/** ink, shadow, deep, body-dark, body, light, pale, white */
export const G = [0x12, 0x2c, 0x50, 0x78, 0xa0, 0xc8, 0xe8, 0xff].map((v) => rgb(v, v, v));
export const tone = (i) => G[clamp(Math.round(i), 0, 7)];
export { rand, clamp, smooth, rng, TAU };
/** smooth noise, 0 to 1 */
export const noise2 = (x, y, seed) => wave2(x, y, seed) * 0.5 + 0.5;
export const S = Math.sin;
export const K = Math.cos;
export const out3 = (x) => 1 - (1 - clamp(x)) ** 3;
export const mix = (a, b, k) => a + (b - a) * k;

/**
 * A blade's path seen from above, swept clockwise. o: R rim, W width, span, sweep and tear in seconds, hold,
 * width(s, lead), tones(q, s, age, u, r), rough (how far the rim wanders), seed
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
    const rim = R + (o.rough ? (noise2(u * 5 + seed, 3) - 0.5) * 2 * o.rough : 0);
    const q = (rim - r) / w;
    if (q < 0 || q > 1) return;
    const age = t - at(s);
    // torn from the inside out, in long strokes that follow the blade
    const n = noise2(u * 2.6 + seed, r * 0.5 + seed);
    const k = clamp((age - (o.hold || 0)) / tear);
    if (k >= 1 || (k > 0 && n * 0.6 + (1 - q) * 0.4 < k * 1.12)) return;
    out.c = tone(o.tones(q, s, age, u, r));
  });
}

/** steel: a white edge that cools, then steps down to a dark inside with strokes in it */
export const steel =
  (cool = 9, dark = 0) =>
  (q, s, age, u, r) => {
    const i = q < 0.09 ? 7 : q < 0.22 ? 6 : q < 0.4 ? 5 : q < 0.6 ? 4 : q < 0.8 ? 3 : 2;
    const g = q > 0.16 && noise2(u * 4, r * 0.8 + 9) > 0.58 ? 1.4 : 0;
    return Math.max(1, i - Math.min(3, age * cool) - g - (q > 0.2 ? dark : 0));
  };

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
    const c = tone(age / life < 0.35 ? 7 : age / life < 0.7 ? 5 : 3);
    if (o.round) blob(p, x, y, (0.8 + f(7) * 2) * (1 - age / life) + 0.4, 5);
    else p.line(x - K(dir) * L, y - S(dir) * L, x, y, c);
  }
}

/** a lump with a dark rim and a lit side */
export function blob(p, x, y, r, i = 4) {
  if (r < 0.9) return p.px(x, y, tone(i + 1));
  p.circle(x, y, r + 0.6, tone(i - 2));
  p.circle(x, y, r - 0.4, tone(i));
  if (r > 1.8) p.circle(x - r * 0.26, y - r * 0.3, r * 0.5, tone(i + 1));
}

/** a bank of smoke lumps: every rim first, so they melt into one mass */
export function bank(p, l, i = 4) {
  for (const [x, y, r] of l) if (r > 0.5) p.circle(x, y, r + 1, tone(i - 3));
  for (const [x, y, r] of l) if (r > 0.5) p.circle(x, y, r, tone(i - 1));
  for (const [x, y, r] of l) if (r > 1.2) p.circle(x - r * 0.16, y - r * 0.2, r * 0.76, tone(i));
  for (const [x, y, r] of l) if (r > 2.4) p.circle(x - r * 0.3, y - r * 0.4, r * 0.42, tone(i + 1));
}

/** a jagged bolt: dark sleeve, coloured body, white heart */
export function zig(p, rng, x0, y0, x1, y1, o = {}) {
  const pts = bolt(rng, x0, y0, x1, y1, { jag: o.jag ?? 0.2, depth: o.depth ?? 4 });
  const w = o.w ?? 1;
  const i = o.i ?? 7;
  if (w > 1) {
    for (const [dx, dy] of [
      [0, -2],
      [0, 2],
      [-2, 0],
      [2, 0],
    ])
      p.polyline(
        pts.map(([x, y]) => [x + dx, y + dy]),
        tone(i - 4),
      );
  }
  for (const [dx, dy] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ])
    p.polyline(
      pts.map(([x, y]) => [x + dx, y + dy]),
      tone(i - 2.6),
    );
  p.polyline(pts, tone(i));
  return pts;
}

/** a crystal lying on the floor, pointing away from the middle */
export function kite(p, a, r0, r1, w, i = 5) {
  if (r1 - r0 < 2) return;
  const c = K(a);
  const s = S(a);
  const m = r0 + (r1 - r0) * 0.38;
  const at = (d, q) => [c * d - s * q, s * d + c * q];
  p.poly([at(r0 - 1, 0), at(m, w + 1.4), at(r1 + 1.5, 0), at(m, -w - 1.4)], tone(i - 4));
  p.poly([at(r0, 0), at(m, w), at(r1, 0)], tone(i - 1.6));
  p.poly([at(r0, 0), at(m, -w), at(r1, 0)], tone(i + 1));
  p.line(...at(r0, 0), ...at(r1, 0), tone(i + 2));
}

/** a crack running out from the middle: dark first, and what glows in it over that */
export function crack(p, a, r1, seed, hot) {
  const at = [];
  const n = 7;
  for (let i = 1; i <= n; i++) {
    const r = (r1 * i) / n;
    const b = a + (rand(seed, i) - 0.5) * 0.5;
    at.push([K(b) * r, S(b) * r]);
  }
  for (let i = 1; i < n; i++) {
    const [x, y] = at[i - 1];
    const [X, Y] = at[i];
    for (const [q, w] of i < 5
      ? [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ]
      : [
          [0, 0],
          [0, 1],
        ])
      p.line(x + q, y + w, X + q, Y + w, tone(0));
  }
  if (hot > 1.5) for (let i = 1; i < n - 1; i++) p.line(...at[i - 1], ...at[i], tone(hot));
}

/** a band of a circle with a broken outer edge. tones(q: 0 rim, 1 inside; a) */
export function hoop(p, R, th, f, rough = 0, seed = 0, gapK = 0) {
  const E = R + rough + 1;
  p.shade(-E, -E, E, E, (x, y, out) => {
    const r = Math.hypot(x, y);
    const a = Math.atan2(y, x);
    const n = rough ? noise2(K(a) * 3 + seed, S(a) * 3 + seed) - 0.5 : 0;
    const q = (R + n * 2 * rough - r) / th;
    if (q < 0 || q > 1) return;
    if (gapK && noise2(K(a) * 7 + seed + 5, S(a) * 7 + q) < gapK) return;
    out.c = tone(f(q, a));
  });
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
}

/** smoke, dust or foam: lumps [x, y, r] melted together, with a ragged edge, lit from the upper left. i: middle tone */
export function fume(p, l, i = 4, seed = 0, rag = 0.5) {
  const L = l.filter((q) => q[2] > 0.7);
  if (!L.length) return;
  const b = [1e9, 1e9, -1e9, -1e9];
  for (const [x, y, r] of L) {
    b[0] = Math.min(b[0], x - r * 1.4);
    b[1] = Math.min(b[1], y - r * 1.4);
    b[2] = Math.max(b[2], x + r * 1.4);
    b[3] = Math.max(b[3], y + r * 1.4);
  }
  p.shade(b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1, (x, y, o) => {
    const n = noise2(x * 0.24 + seed, y * 0.24 + seed * 3) * 0.65 + noise2(x * 0.55 + 9, y * 0.55 + seed) * 0.35 - 0.5;
    let m = -9;
    let li = 0;
    for (const [X, Y, r] of L) {
      const dx = (x - X) / r;
      const dy = (y - Y) / r;
      const d = 1 - Math.hypot(dx, dy);
      if (d > m) {
        m = d;
        li = -dx * 0.5 - dy * 0.85;
      }
    }
    m += n * rag;
    if (m < 0) return;
    if (m < 0.09) return void (o.c = tone(i - 3));
    const v = li + n * 0.45;
    o.c = tone(v > 0.5 ? i + 1.6 : v > 0.14 ? i + 0.6 : v > -0.34 ? i - 0.6 : i - 1.8);
  });
}
