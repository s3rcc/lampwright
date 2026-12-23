// What the bosses' attacks are made of. Every boss colour stands for a stuff, and the stuff decides the shadows, the
// shots, the shockwaves and what a burning or drowned floor looks like. Pictures: tools/art, moving shapes: flow.js.
import { fx } from '../../render/fx.js';
import { FLOW } from '../../render/flow.js';
import { rgb, rand, TAU } from '../../core/utils.js';
import { G } from '../../core/state.js';

const S = Math.sin;
const K = Math.cos;
export { FLOW };

// deep: its shadows. shot: [picture, size against the shot's own]. band: its shockwave. up: what stands out of the
// floor where it strikes. floor: what it leaves
const STUFF = {
  fire: { hue: 0xff6a24, deep: [0.34, 0.025, 0.01], shot: ['fire', 1.05], band: 'fire', up: 'blaze', floor: 'burn' },
  gold: { hue: 0xffc850, deep: [0.36, 0.1, 0.01], shot: ['fire', 0.95], band: 'light', up: 'blaze', floor: 'burn' },
  ice: { hue: 0x86e6ff, deep: [0.03, 0.12, 0.4], shot: ['shard', 1.3], band: 'shock', up: 'icespike', floor: 'pool' },
  sea: { hue: 0x4ab4ff, deep: [0.005, 0.07, 0.3], shot: ['drop', 1.05], band: 'surf', up: 'gush', floor: 'pool' },
  hex: { hue: 0xb070ff, deep: [0.09, 0.015, 0.3], shot: ['fire', 1], band: 'shock', up: 'blaze', floor: 'pool' },
  spore: { hue: 0xff8ae0, deep: [0.3, 0.02, 0.2], shot: ['pearl', 0.95], band: 'shock', up: 'splat', floor: 'pool' },
  wild: { hue: 0x4dffcf, deep: [0.005, 0.13, 0.12], shot: ['arrow', 1.7], band: 'shock', up: 'thorns', floor: 'pool' },
  moss: { hue: 0x9ae04a, deep: [0.02, 0.13, 0.03], shot: ['serpent', 1.3], band: 'shock', up: 'thorns', floor: 'pool' },
  blood: { hue: 0xff2c4c, deep: [0.26, 0.008, 0.04], shot: ['fire', 1], band: 'shock', up: 'spike', floor: 'burn' },
  dust: { hue: 0x9aa0b0, deep: [0.08, 0.07, 0.12], shot: ['boulder', 1], band: 'shock', up: 'spike', floor: 'pool' },
};
for (const s of Object.values(STUFF)) {
  s.c = rgb(s.hue);
  s.flow = FLOW[s.band];
}

const near = new WeakMap();
/** the stuff a colour stands for: the nearest one in the table */
export function stuff(c) {
  let s = near.get(c);
  if (s) return s;
  const m = Math.max(...c, 0.001);
  let best = 9;
  for (const q of Object.values(STUFF)) {
    const w = Math.max(...q.c);
    const d = Math.hypot(...c.map((v, i) => v / m - q.c[i] / w));
    if (d < best) {
      best = d;
      s = q;
    }
  }
  near.set(c, s);
  return s;
}
export const deep = (c) => stuff(c).deep;

const souls = new Map();
/** a boss's own colour, always the same list, so that it can be looked up */
export const soul = (e) => {
  if (!souls.has(e.def)) souls.set(e.def, rgb(e.def.hue ?? e.def.soul));
  return souls.get(e.def);
};

/** a shot on its way */
export const flying = (c, size, name) => {
  const s = stuff(c);
  const [n, k] = s.shot;
  const N = name || n;
  return (q) => fx.show(N, q.x, q.y, q.z, q.c, Math.max(0.42, size * k), UP.has(N) ? 0 : q.ang, q.t, 1, s.deep);
};
/** pictures that stand upright however they fly */
export const UP = new Set(['pearl', 'boulder', 'cask', 'meteor', 'orb', 'ball']);

/** something coming straight down onto a warned spot: draw(h, k) of a hazard */
export const fall =
  (name, c, size, H = 15, lean = 0) =>
  (h, k) => {
    const y = (1 - k) * H;
    fx.show(name, h.x + y * lean, y + 0.5, h.z - y * lean, c, size, 0, k, 1, deep(c), false, 0);
  };

/** a sting straight down: spines and needles, point first */
export const needle =
  (c, size = 0.9, H = 14) =>
  (h, k) => {
    const y = (1 - k) * H;
    fx.show('shard', h.x, y + 0.7, h.z, c, size, 0, k, 1, deep(c), false, -1.45);
  };

/** water thrown up where something goes in or comes out */
export const plunge = (x, z, r, c) => {
  const d = deep(c);
  fx.art('gush', x, 0, z, c, r, 0, d);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + rand(0.8);
    fx.art('gush', x + S(a) * r * 0.75, 0, z + K(a) * r * 0.75, c, r * 0.6, 0, d, i % 2);
  }
  fx.ripple(FLOW.surf, x, z, r * 0.5, r * 1.9, 0.6, c, d, 0.6);
};

/** a swing with claws, a blade or a limb */
export const gash = (e, x, z, ang, r, dir = 1, c, name) => {
  const C = c || soul(e);
  fx.art(name || e.def.swing || 'rend', x, Math.min(1.3, e.h * 0.5), z, C, r, ang, deep(C), dir > 0, 0, e);
  fx.light(x + S(ang) * r * 0.6, 1.4, z + K(ang) * r * 0.6, C, r, 0.2, 2);
};

/** something that burns, drowns or rots for a while, instead of a plain circle */
export const ground = (c, r) => {
  const s = stuff(c);
  const h = rand(TAU);
  let next = 0;
  return (z, k, a) => {
    fx.show(s.floor, z.x, 0, z.z, c, r * Math.min(1, a * 0.6 + 0.4) * 1.05, h, z.t, a < 1 ? a * 1.2 : 1, s.deep);
    fx.pool(z.x, z.z, r * 1.5, c, 0.35 * a);
    if (z.t < next || a < 0.9) return;
    next = z.t + 0.34;
    const w = rand(TAU);
    const d = r * 0.55 * rand();
    const X = z.x + S(w) * d;
    const Z = z.z + K(w) * d;
    if (s.floor === 'burn') fx.art('blaze', X, 0, Z, c, r * 0.42, 0, s.deep, rand() < 0.5, 0.6);
    else fx.art('puff', X, 0.1, Z, c, r * 0.32, 0, s.deep, rand() < 0.5, 0.8);
  };
};

/** the look of a blow into the floor. stone: what the floor is made of there */
export const DUST = [0.5, 0.42, 0.36];
export const WOOD = [0.56, 0.35, 0.18];
const EARTH = [0.1, 0.06, 0.06];
export const smash = (x, z, r, c, stone = DUST) => {
  const s = stuff(c);
  fx.art('quake', x, 0, z, c, r * 1.08, rand(TAU), s.deep);
  fx.art('rubble', x, 0, z, stone, r * 0.62, 0, EARTH, rand() < 0.5);
  if (s.up !== 'spike' && s.up !== 'splat') fx.art(s.up, x, 0, z, c, r * 0.6, 0, s.deep, rand() < 0.5);
  if (s.up === 'splat') fx.art('splat', x, 0, z, c, r, rand(TAU), s.deep);
  fx.light(x, 1.6, z, c, r * 2.4, 0.4, 4);
  fx.scorch(x, z, r * 0.95);
};

/** where a thrown or fallen thing breaks */
export const burst = (x, z, r, c) => {
  const s = stuff(c);
  if (s.up === 'blaze') {
    fx.art('quake', x, 0, z, c, r * 1.05, rand(TAU), s.deep);
    fx.art('blaze', x, 0, z, c, r * 0.72, 0, s.deep, rand() < 0.5);
  } else if (s.up === 'splat') {
    fx.art('splat', x, 0, z, c, r * 1.05, rand(TAU), s.deep);
    fx.art('puff', x, 0.2, z, c, r * 0.55, 0, s.deep);
  } else {
    fx.art('quake', x, 0, z, c, r * 1.05, rand(TAU), s.deep);
    fx.art(s.up, x, 0, z, c, r * 0.6, 0, s.deep, rand() < 0.5);
  }
  fx.light(x, 1.3, z, c, r * 2, 0.35, 3);
  fx.scorch(x, z, r * 0.8);
  fx.shake(0.12);
};

/** smoke where a body was a moment ago, or comes to be */
export const vanish = (e) => {
  const c = soul(e);
  const s = deep(c);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(0.6);
    const d = e.r * 0.8;
    fx.art('puff', e.x + S(a) * d, i % 2 ? 1.6 : 0.2, e.z + K(a) * d, c, e.r * 0.75, 0, s, i % 2, rand(0.6, 0.9));
  }
};

/** pixel rings need level ground: small guardians also fight on stairs */
export const level = () => !G.arena?.top;
