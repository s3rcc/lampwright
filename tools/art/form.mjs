// Things with a body. Each is described by its height toward the eye, and light does the rest: a key from the upper
// left, a rim from behind on the right, and grain in the surface. No outlines.
import * as Q from './kit.mjs';
const { S, K, TAU, tone, clamp, rand, fbm, noise2, speck, mix, weave, smoke } = Q;

const N3 = (x, y, z) => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const KEY = N3(-0.52, -0.66, 0.54);
const RIM = N3(0.8, 0.42, -0.25);
const HALF = N3(KEY[0], KEY[1], KEY[2] + 1);

/**
 * h(x, y): height, or null outside. o.skin(x, y, z) -> its own brightness 0..1.  o.gloss: how hard it shines.
 * o.bump: how rough it is, o.scale: how fine. o.glow(x, y): light it gives off itself, in tones. o.a: opacity.
 * o.plain: stone, wood, bone: grey of its own, coloured only where the effect's light falls on it
 */
export function form(p, x0, y0, x1, y1, h, o = {}) {
  const bump = o.bump ?? 1;
  const sc = o.scale ?? 0.24;
  const g = o.grain || ((x, y) => fbm(x * sc + 40, y * sc + 40, 4));
  const at = (x, y) => {
    const z = h(x, y);
    return z === null || z === undefined ? null : z + (bump ? g(x, y) * bump * 3 : 0);
  };
  p.shade(x0, y0, x1, y1, (x, y, out) => {
    const z = at(x, y);
    if (z === null) return;
    const e = 0.8;
    const dx = ((at(x + e, y) ?? z - 2.2) - (at(x - e, y) ?? z - 2.2)) / (2 * e);
    const dy = ((at(x, y + e) ?? z - 2.2) - (at(x, y - e) ?? z - 2.2)) / (2 * e);
    const n = N3(-dx, -dy, 1);
    const dot = (l) => Math.max(0, n[0] * l[0] + n[1] * l[1] + n[2] * l[2]);
    const skin = o.skin ? o.skin(x, y, z) : 0.8;
    let v = (0.13 + 0.09 * (1 - n[1]) + dot(KEY) * 0.86) * skin;
    const rim = (1 - n[2]) ** 1.5 * dot(RIM) * (o.rim ?? 0.75);
    v += rim;
    v += dot(HALF) ** (o.gloss ? 10 + o.gloss * 30 : 9) * (o.gloss ?? 0.1) * 0.95;
    v += (speck(x, y, 3) - 0.5) * (o.dirt ?? 0.09);
    const own = o.glow ? o.glow(x, y, z) : 0;
    if (o.plain && own * 0.3 + rim * 2.4 < 0.32 + weave(x, y) * 0.3)
      return void (out.c = smoke(16 + clamp(v * o.plain) * 236));
    const c = 0.7 + v * 5.9 + own;
    if (o.a) p.blend(x, y, tone(c), o.a);
    else out.c = tone(c);
  });
}

/** height of a round bar from a to b, w wide at a and w2 at b; null beside it */
export const bar = (x, y, ax, ay, bx, by, w, w2 = w, lift = 0) => {
  const dx = bx - ax;
  const dy = by - ay;
  const u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  const r = mix(w, w2, u);
  const d = Math.hypot(x - ax - dx * u, y - ay - dy * u);
  return d > r ? null : Math.sqrt(r * r - d * d) + lift;
};
export const top = (...l) => {
  let z = null;
  for (const v of l) if (v !== null && (z === null || v > z)) z = v;
  return z;
};
export const ball = (x, y, r) => {
  const d = r * r - x * x - y * y;
  return d < 0 ? null : Math.sqrt(d);
};

/** fire: heat rises, breaks into tongues and goes out by the pixel. f(x, y) -> how hot without the noise, about 0..1.2 */
export function flames(p, x0, y0, x1, y1, f, t, o = {}) {
  const [vx, vy] = o.v || [0, 60];
  const sc = o.scale || 0.11;
  const sx = o.sx || 1;
  const sy = o.sy || 0.5;
  p.shade(x0, y0, x1, y1, (x, y, out) => {
    let v = f(x, y);
    if (v <= -0.5) return;
    const a = (x + vx * t) * sc * sx;
    const b = (y + vy * t) * sc * sy;
    const w = noise2(a * 0.7 + 9, b * 0.7) - 0.5;
    const n = fbm(a + w * 1.5, b + w, 4);
    v += (n - 0.55) * (o.rag ?? 1.05);
    if (v < 0.1 + weave(x, y) * 0.16) return;
    out.c = tone(1.6 + clamp(v) * 5.8);
  });
}
/** sparks that rise out of a fire */
export const embers = (p, t, n, w, up, seed, y0 = 0) => {
  for (let i = 0; i < n; i++) {
    const life = 0.3 + rand(i, seed, 2) * 0.35;
    const u = (t + rand(i, seed) * life * 3) % (life * 1.6);
    if (u > life) continue;
    const k = 1 - u / life;
    const x = (rand(i, seed, 3) - 0.5) * w + S(u * 13 + i) * 4 * (1 - k);
    p.px(x, y0 - up * (0.4 + rand(i, seed, 4)) * u, tone(3 + k * 4.4));
    p.glow(x, y0 - up * (0.4 + rand(i, seed, 4)) * u, 3.5, Q.LUX, 0.3 * k);
  }
};

/** rock: a lump turned by h. Its grain turns with it, the light does not */
export const rock = (p, x, y, r, h, o = {}) => {
  const c = K(h);
  const s = S(h);
  const z0 = o.seed || 0;
  form(
    p,
    x - r * 1.3,
    y - r * 1.3,
    x + r * 1.3,
    y + r * 1.3,
    (X, Y) => {
      const u = (X - x) * c + (Y - y) * s;
      const v = -(X - x) * s + (Y - y) * c;
      const a = Math.atan2(v, u);
      const R = r * (0.86 + 0.32 * (noise2(K(a) * 1.4 + z0, S(a) * 1.4 + z0) - 0.35));
      const d = Math.hypot(u, v) / R;
      if (d > 1) return null;
      // broken faces: the lowest of a few planes cut into the ball
      let z = R * Math.sqrt(1 - d * d);
      for (let i = 0; i < 7; i++) {
        const b = i * 2.4 + z0;
        z = Math.min(z, R * (0.86 + rand(i, z0) * 0.3) - (u * K(b) + v * S(b)) * (0.45 + rand(i, z0, 1) * 0.4));
      }
      return z;
    },
    {
      plain: 0.86,
      bump: r * 0.09,
      scale: 2.6 / r,
      grain: (X, Y) =>
        fbm(((X - x) * c + (Y - y) * s) * (2.8 / r) + z0, (-(X - x) * s + (Y - y) * c) * (2.8 / r) + 9, 4),
      skin: (X, Y) => 0.55 + 0.4 * fbm(((X - x) * c + (Y - y) * s) * 0.12 + 30, (-(X - x) * s + (Y - y) * c) * 0.12, 2),
      ...o,
    },
  );
};
