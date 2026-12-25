export const TAU = Math.PI * 2;
export const PI = Math.PI;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);

export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// All randomness goes through one seedable stream so runs and captures can be reproduced.
let seedA = (Date.now() ^ 0x9e3779b9) >>> 0;

export const seedRandom = (n) => {
  seedA = n >>> 0;
};

export function rnd() {
  seedA = (seedA + 0x6d2b79f5) | 0;
  let t = Math.imul(seedA ^ (seedA >>> 15), 1 | seedA);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

let asideA = 0x5eed1e;

/**
 * runs something that only draws, with a chance of its own: the stream the rules ask is left as it was, however much
 * there is to see
 */
export function aside(fn) {
  const kept = seedA;
  seedA = asideA;
  try {
    return fn();
  } finally {
    asideA = seedA;
    seedA = kept;
  }
}

export const rand = (a = 1, b) => (b === undefined ? rnd() * a : a + rnd() * (b - a));

/** deterministic noise in [-1,1] */
export const noise1 = (t, seed) => {
  const i = Math.floor(t);
  const f = t - i;
  const h = (n) => {
    const x = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
    return (x - Math.floor(x)) * 2 - 1;
  };
  const u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
};

export const easeOutBack = (t) => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2;
export const irand = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (a) => a[(rnd() * a.length) | 0];
export const chance = (p) => rnd() < p;
export const hypot = (x, z) => Math.sqrt(x * x + z * z);
export const angOf = (dx, dz) => Math.atan2(dx, dz); // yaw such that forward = (sin, cos)

export const angDiff = (a, b) => {
  let d = (b - a) % TAU;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  return d;
};

/** which of n equal parts of a circle a direction on the screen (y down) lies in: 0 is at the top, then clockwise */
export const sector = (dx, dy, n) => (Math.round((Math.atan2(dx, -dy) / TAU) * n) + n) % n;

export const angTo = (a, b, max) => a + clamp(angDiff(a, b), -max, max);

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (rnd() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function weighted(items, w) {
  let s = 0;
  for (const i of items) s += w(i);
  let r = rnd() * s;
  for (const i of items) {
    r -= w(i);
    if (r <= 0) return i;
  }
  return items[items.length - 1];
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const s2l = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const cache = new Map();

/** hex int -> linear [r,g,b] (cached; do not mutate) */
export function rgb(hex) {
  if (Array.isArray(hex)) return hex;
  let c = cache.get(hex);
  if (!c) {
    c = [s2l(((hex >> 16) & 255) / 255), s2l(((hex >> 8) & 255) / 255), s2l((hex & 255) / 255)];
    cache.set(hex, c);
  }
  return c;
}

export const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
