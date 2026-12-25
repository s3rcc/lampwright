// What becomes of a hall when its boss gets up a second time: the light, the ground and the things that stand there turn
// into something else while the player looks. A second form names its turn (`hall` in its entry); it works in every hall,
// because it paints the models it finds and builds nothing. Rules are not touched: walls, cover and hazards stay.
import { G } from '../core/state.js';
import { TAU, clamp, hypot, lerp, rgb } from '../core/utils.js';
import { PROPS } from '../models/props.js';
import { recast } from '../models/recast.js';
import { fx } from '../render/fx.js';
import { FLOW } from '../render/flow.js';
import { U } from '../render/materials.js';
import { R } from '../render/renderer.js';

const TIME = 1.8; // seconds until the hall is another
const FIRE = [1.15, 0.36, 0.06];
const COAL = [0.4, 0.07, 0.02];
const PALE = [0.42, 0.8, 1.35];
const DEEP = [0.16, 0.42, 0.75];
const WAX = [1.15, 0.66, 0.24];
const WAX2 = [0.36, 0.1, 0.01];
const SLAG = [0.7, 0.16, 0.02];
const BONE = [0.86, 0.86, 1.1];
const ROT = [0.62, 0.95, 0.26];
const SOIL = [0.3, 0.22, 0.15];
const INK = [0.5, 0.26, 0.95];
const WET = [0.05, 0.02, 0.12];
const PAPER = [0.74, 0.66, 0.5];
const STORM = [0.42, 1.05, 0.78];
const STORM2 = [0.02, 0.16, 0.14];
const GUM = [0.62, 0.2, 0.26];
const BILE = [0.95, 1.0, 0.28];
const ALARM = [1.35, 0.24, 0.08];
const STEAM = [0.6, 0.62, 0.68];
const GREY = [0.13, 0.13, 0.18];
const PEARL = [0.95, 0.84, 1.1];
const LAMP = [1.3, 0.86, 0.36];
const PIPE = [0.66, 0.74, 0.82];
const GILT = [1.2, 0.76, 0.24];
const NOTE = [0.36, 0.8, 1.2];
const CLAY = [0.4, 0.16, 0.1];
const EMBER = [1.3, 0.5, 0.12];
const CORAL = [1.05, 0.42, 0.44];
const SPAWN = [1.25, 0.6, 0.95];
const SPAWN2 = [0.3, 0.03, 0.2];
const FROST = [0.7, 0.92, 0.88];
const BANK = [0.36, 0.48, 0.47];
const MOON = [0.62, 1.05, 0.95];
const HOT = [1.35, 0.5, 0.12];
const COOL = [0.45, 0.85, 1.35];
const PLASTER = [1.02, 0.92, 0.74];
const SONG = [0.6, 1.2, 1.1];
const SONG2 = [0.01, 0.16, 0.18];

// ---------------------------------------------------------------- paint: what happens to the points of a model
const chance = (i) => (Math.sin(i * 127.1) * 43758.5453) % 1;
const light = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const into = (c, a, b, d) => {
  c[0] = a;
  c[1] = b;
  c[2] = d;
};

/** what grew here is charcoal, and glows where it is thin */
const burnt = (c, glow, y, i) => {
  const l = light(c);
  if (glow > 0.5 || chance(i) > 0.95) {
    into(c, 0.8, 0.2, 0.03);
    return 0.6;
  }
  into(c, 0.012 + l * 0.2, 0.01 + l * 0.13, 0.01 + l * 0.1);
  return 0;
};

/** soot on stone: no moss left, no colour. What shone is a coal */
const scorched = (c, glow) => {
  const l = light(c);
  if (glow > 0) {
    into(c, l * 1.3, l * 0.42, l * 0.08);
    return glow * 0.8;
  }
  into(c, c[0] * 0.2 + l * 0.52, c[1] * 0.14 + l * 0.4, c[2] * 0.14 + l * 0.36);
  return 0;
};

/** what shone keeps shining, in this colour. The rest takes a little of it */
const shines =
  (to, stays = 1, dim = 0.85) =>
  (c, glow) => {
    if (glow > 0) {
      const l = Math.max(...c) * stays;
      into(c, to[0] * l, to[1] * l, to[2] * l);
      return glow * stays;
    }
    const l = light(c) * 0.35;
    into(c, c[0] * dim * 0.65 + l * to[0], c[1] * dim * 0.65 + l * to[1], c[2] * dim * 0.65 + l * to[2]);
    return 0;
  };

/** iron that has stood in the fire too long: red at the foot, grey at the top */
const heated = (c, glow, y, i) => {
  const l = light(c);
  const k = clamp(1.05 - y / 1.7 + chance(i) * 0.12, 0, 1);
  if (glow > 0) {
    into(c, l * 1.2, l * 0.3, l * 0.04);
    return glow * 0.35;
  }
  into(c, l * 0.5 + k * k * 0.5, l * 0.4 + k * k * 0.09, l * 0.42 + k * k * 0.01);
  return k * k * 0.4;
};

/** nothing left of it but where it ends */
const emptied = (c, glow) => {
  const l = light(c);
  if (glow > 0) {
    into(c, BONE[0] * l * 0.7, BONE[1] * l * 0.7, BONE[2] * l * 0.7);
    return glow * 0.3;
  }
  into(c, l * 0.2, l * 0.18, l * 0.3);
  return 0;
};

/** earth as high as a knee on everything, and above it no colour left */
const buried = (c, glow, y, i) => {
  const l = light(c);
  if (glow > 0) {
    into(c, ROT[0] * l * 1.1, ROT[1] * l * 1.1, ROT[2] * l * 1.1);
    return glow * 0.7;
  }
  const k = clamp(1.35 - y / 1.5 + chance(i) * 0.35, 0, 1);
  const pale = 0.05 + l * 0.75;
  into(c, lerp(pale * 0.95, SOIL[0] * 0.55, k), lerp(pale * 0.94, SOIL[1] * 0.55, k), lerp(pale * 0.78, SOIL[2] * 0.55, k)); // prettier-ignore
  return 0;
};

/** cut in wood and printed: there is paper, and there is ink */
const printed = (c, glow, y, i) => {
  const l = light(c) + chance(i) * 0.02;
  if (glow > 0) {
    const m = Math.max(...c);
    into(c, INK[0] * m, INK[1] * m, INK[2] * m);
    return glow * 0.8;
  }
  const k = l > 0.17 ? 1 : l > 0.07 ? 0.62 : 0.06;
  into(c, PAPER[0] * k, PAPER[1] * k, PAPER[2] * k * 0.94 + 0.02);
  return 0;
};

/** chewed: raw and wet from the floor up to where he could reach, and bare wood above it */
const chewed = (c, glow, y, i) => {
  const l = light(c);
  if (glow > 0) {
    into(c, BILE[0] * l, BILE[1] * l, BILE[2] * l);
    return glow * 0.75;
  }
  const k = clamp(1.3 - y / 2.6 + chance(i) * 0.3, 0, 1);
  const dry = 0.06 + l * 0.8;
  into(c, lerp(dry * 0.92, GUM[0] * (0.25 + l), k), lerp(dry * 0.78, GUM[1] * (0.22 + l * 0.8), k), lerp(dry * 0.6, GUM[2] * (0.25 + l * 0.8), k)); // prettier-ignore
  return 0;
};

/** scoured by steam: the soot is gone and the metal is bright, and every light on it says stop */
const scoured = (c, glow) => {
  const l = light(c);
  if (glow > 0) {
    into(c, ALARM[0] * l * 1.2, ALARM[1] * l, ALARM[2] * l);
    return glow * 0.9;
  }
  const warm = c[0] > c[2] * 1.25 ? 1 : 0;
  into(c, 0.04 + l * (0.8 + warm * 0.3), 0.04 + l * (0.78 - warm * 0.1), 0.05 + l * (0.9 - warm * 0.4));
  return 0;
};

/** mother-of-pearl, and the lamps of a ball that is nearly over */
const pearled = (c, glow, y, i) => {
  if (glow > 0) {
    const m = Math.max(...c);
    into(c, LAMP[0] * m, LAMP[1] * m, LAMP[2] * m);
    return glow * 0.85;
  }
  const l = 0.05 + light(c) * 0.8;
  const k = 0.5 + 0.5 * Math.sin(y * 2.3 + chance(i) * 0.8);
  into(c, l * PEARL[0], l * (PEARL[1] - k * 0.16), l * (PEARL[2] - (1 - k) * 0.12));
  return 0;
};

/** pipe metal from the floor to the roof, with a gilt ring round it every few feet */
const piped = (c, glow, y) => {
  if (glow > 0) {
    const m = Math.max(...c);
    into(c, GILT[0] * m, GILT[1] * m, GILT[2] * m);
    return glow * 0.8;
  }
  const l = 0.03 + light(c) * 0.85;
  const [r, g, b] = Math.abs(((y * 0.62) % 1) - 0.5) < 0.07 ? GILT : PIPE;
  into(c, l * r, l * g, l * b);
  return 0;
};

/** pulled out of the ground: red clay where it stood in it, and dry as a bone above */
const uprooted = (c, glow, y, i) => {
  const l = light(c);
  if (glow > 0) {
    into(c, EMBER[0] * l * 1.2, EMBER[1] * l, EMBER[2] * l);
    return glow * 0.8;
  }
  const k = clamp(1.5 - y / 1.25 + chance(i) * 0.4, 0, 1);
  const dry = 0.05 + l * 0.85;
  into(c, lerp(dry, CLAY[0] * (0.3 + l), k), lerp(dry * 0.88, CLAY[1] * (0.3 + l), k), lerp(dry * 0.72, CLAY[2] * (0.3 + l), k)); // prettier-ignore
  return 0;
};

/** the reef has grown over it: coral on every edge, and the tips of it have a light of their own */
const overgrown = (c, glow, y, i) => {
  const m = Math.max(...c);
  if (glow > 0) {
    into(c, SPAWN[0] * m * 0.6, SPAWN[1] * m * 0.4, SPAWN[2] * m * 0.6);
    return glow * 0.5;
  }
  const l = 0.03 + light(c) * 0.8;
  const k = 0.5 + 0.5 * Math.sin(y * 1.7 + chance(i) * 2.4);
  into(c, l * lerp(0.62, CORAL[0], k), l * lerp(0.5, CORAL[1], k), l * lerp(0.86, CORAL[2], k));
  return k > 0.97 ? 0.35 : 0;
};

/** mist lies on it: silver from the ground up, and only what is high keeps its colour */
const misted = (c, glow, y, i) => {
  const l = light(c);
  if (glow > 0) {
    into(c, MOON[0] * l, MOON[1] * l, MOON[2] * l);
    return glow * 0.7;
  }
  const k = clamp(1.25 - y / 3.2 + chance(i) * 0.2, 0, 1);
  const pale = 0.07 + l * 0.6;
  into(c, lerp(c[0] * 0.5, FROST[0] * pale, k), lerp(c[1] * 0.55, FROST[1] * pale, k), lerp(c[2] * 0.6, FROST[2] * pale, k)); // prettier-ignore
  return 0;
};

/** the sun stands right above it: everything white as plaster, and one half of it glows while the other half freezes */
const bleached = (c, glow, y, i) => {
  if (glow > 0) {
    const to = chance(i) > 0 ? HOT : COOL;
    const m = Math.max(...c);
    into(c, to[0] * m, to[1] * m, to[2] * m);
    return glow * 0.9;
  }
  const l = 0.03 + light(c) * 0.95;
  into(c, l * PLASTER[0], l * PLASTER[1], l * PLASTER[2]);
  return 0;
};

/** wet through and grown pale: driftwood, and in the grain of it something still sings */
const drifted = (c, glow, y, i) => {
  const l = light(c);
  if (glow > 0) {
    into(c, SONG[0] * l, SONG[1] * l, SONG[2] * l);
    return glow * 0.8;
  }
  const dry = 0.04 + l * 0.7;
  into(c, dry * 0.72, dry * 0.92, dry * 1.02);
  if (chance(i) < 0.965) return 0;
  into(c, SONG[0] * 0.35, SONG[1] * 0.35, SONG[2] * 0.35);
  return 0.5;
};

// ---------------------------------------------------------------- more pieces: names and cracks
const NAME = { c: 0x9fd2ff, glow: 0.95 };
const CRACK = { c: 0x5fa8f0, glow: 0.7 };

/** a line of letters nobody can read any more, w wide, on a wall that looks to +z */
const letters = (g, x, y, z, w, h, seed, put = (p) => p) => {
  const n = Math.max(2, Math.round(w / (h * 0.62)));
  for (let i = 0; i < n; i++) {
    const q = Math.abs(chance(seed * 31 + i));
    if (q > 0.88) continue; // a gap between two words
    const tall = h * (0.55 + q * 0.5);
    g.box(h * 0.2, tall, 0.05, { ...NAME, ...put({ p: [x - w / 2 + (i + 0.5) * (w / n), y + (tall - h) / 2, z] }) });
    if (q > 0.35)
      g.box(h * 0.42, h * 0.16, 0.05, {
        ...NAME,
        ...put({ p: [x - w / 2 + (i + 0.5) * (w / n), y + (q - 0.6) * h, z] }),
      });
  }
};

/** a crack through these points of a wall that looks to +z */
const crack = (g, pts, z, w = 0.07) => {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const l = hypot(bx - ax, by - ay);
    g.box(w * (1.2 - i / pts.length), l * 1.06, 0.06, {
      ...CRACK,
      p: [(ax + bx) / 2, (ay + by) / 2, z],
      r: [0, 0, -Math.atan2(bx - ax, by - ay)],
    });
  }
};

const onTomb = (g) => {
  for (let i = 0; i < 5; i++) letters(g, 0, 1.85 - i * 0.34, 0.7, 0.8 - (i % 2) * 0.16, 0.22, i + 1);
  crack(g, [[-0.5, 4.3], [-0.2, 3.95], [-0.42, 3.7], [0.05, 3.5]], 0.67); // prettier-ignore
  crack(g, [[0.68, 3.1], [0.74, 2.5], [0.62, 2], [0.7, 1.3], [0.6, 0.7]], 0.62); // prettier-ignore
  crack(
    g,
    [
      [-0.66, 2.6],
      [-0.72, 1.9],
      [-0.62, 1.4],
    ],
    0.62,
  );
};

const onObelisk = (g) => {
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU;
    const turned = ({ p: [x, y, z] }) => ({
      p: [x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)],
      r: [0, a, 0],
    });
    for (let i = 0; i < 5; i++) letters(g, 0, 2.75 - i * 0.36, 0.36 + i * 0.035, 0.46, 0.2, k * 9 + i, turned);
  }
};

const onSarcophagus = (g) => {
  const lying = ({ p: [x, y, z] }) => ({ p: [x + 0.1, z, 0.42 - y], r: [-Math.PI / 2, 0, 0] });
  letters(g, 0, 0.04, 1.02, 1.9, 0.18, 4, lying);
  letters(g, 0, 0.66, 1.02, 1.7, 0.18, 7, lying);
};

const onWall = (g) => {
  letters(g, 0, 9.6, 0.14, 13, 0.56, 3);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) letters(g, s * 6.45, 7.6 - i * 0.6, -1.16, 1, 0.34, i + 20 * s);
    crack(g, [[s * 8.8, 9], [s * 8.6, 7.4], [s * 9, 6.2], [s * 8.5, 4.4], [s * 8.8, 2]], -1.15, 0.16); // prettier-ignore
  }
  crack(g, [[1.1, 14.2], [0.4, 12.9], [1.6, 11.8], [1.2, 10.4]], -0.55, 0.2); // prettier-ignore
};

// ---------------------------------------------------------------- what moves there afterwards
/** places along the rim, a stride apart, where nobody can walk and no door will open */
function rim(arena, gap) {
  const out = [];
  for (const e of arena.edge) {
    const x = e.x + e.nx * 0.55;
    const z = e.z + e.nz * 0.55;
    if (e.pit || out.some((o) => hypot(o.x - x, o.z - z) < gap)) continue;
    if (arena.doors.some((d) => hypot(d.x - x, d.z - z) < 2.6)) continue;
    // the camera looks from the front: there the flames stay low
    out.push({ x, y: e.y, z, s: e.back > 0.25 ? 1 : 0.55, ph: Math.abs(chance(out.length + 3)) });
  }
  return out;
}

const flame = (x, y, z, s, t) => fx.show('bonfire', x, y, z, FIRE, s, 0, t % 0.96, 1, COAL);

const near = (n) => [R.focus.x + (Math.random() - 0.5) * 26, n, R.focus.z + (Math.random() - 0.5) * 26];

function burn(arena, dt, k, own) {
  own.rim ||= rim(arena, 2.7 / fx.density);
  const t = G.time;
  own.rim.forEach((q, i) => {
    const up = clamp(k * 2 - i / own.rim.length, 0, 1); // it runs along the hedge
    if (!up) return;
    flame(q.x, q.y - 0.1, q.z, q.s * up * (1.5 + 0.5 * q.ph), t + q.ph);
    fx.ambient(q.x, q.z, 3.4, FIRE, 0.13 * up);
  });
  if (Math.random() < dt * 26 * k) fx.mote(...near(0.3 + Math.random() * 3), FIRE, 0.05, 2.4, 1.3, 0.9);
  if (Math.random() < dt * 20 * k) fx.mote(...near(4 + Math.random() * 3), [0.34, 0.3, 0.3], 0.09, 3.4, -1.1, 0.8); // ash
}

function haunt(arena, dt, k) {
  for (const id of ['tomb', 'obelisk', 'sarco', 'candles']) {
    for (const [x, , z] of arena.inst[id] || []) {
      fx.ambient(x, z, 3, PALE, (0.12 + 0.05 * Math.sin(G.time * 1.7 + x)) * k);
    }
  }
  if (Math.random() < dt * 16 * k) fx.mote(...near(0.2 + Math.random()), PALE, 0.05, 3.4, 0.9, 0.7);
}

function drown(arena, dt, k) {
  if (Math.random() < dt * 22 * k) fx.mote(...near(0.1), DEEP, 0.06, 2.6, 1.5, 0.8); // bubbles
}

/** hundreds of candles, and not one of them stands on anything */
function vigil(arena, dt, k, own) {
  own.rim ||= rim(arena, 2.1 / fx.density);
  const t = G.time;
  own.rim.forEach((q, i) => {
    const up = clamp(k * 2.2 - (i % 7) / 6, 0, 1);
    if (!up) return;
    const y = q.y + (0.7 + q.ph * 3.4 * q.s + Math.sin(t * 0.7 + q.ph * 20) * 0.25) * up;
    fx.show('blaze', q.x, y, q.z, WAX, 0.3 + q.ph * 0.14, 0, (t * 0.8 + q.ph) % 0.5, up, WAX2);
    if (i % 2) fx.ambient(q.x, q.z, 2.6, WAX, 0.16 * up);
  });
  if (Math.random() < dt * 9 * k) fx.mote(...near(0.3 + Math.random() * 2), WAX, 0.04, 3.4, 0.8, 0.7);
}

/** iron comes over the edge of the walls and runs away under the floor */
function pour(arena, dt, k, own) {
  own.rim ||= rim(arena, 5.2 / fx.density).filter((q) => q.s === 1);
  own.rim.forEach((q, i) => {
    const up = clamp(k * 2 - i / own.rim.length, 0, 1);
    if (!up) return;
    const high = q.y + 4.6 + q.ph * 2.4;
    fx.ray(FLOW.fire, q.x, high, q.z, q.x, high - (high - q.y) * up, q.z, 0.12 + q.ph * 0.1, SLAG, COAL, 1);
    fx.ambient(q.x, q.z, 3.2, FIRE, 0.13 * up);
  });
  if (Math.random() < dt * 30 * k) fx.mote(...near(0.2 + Math.random() * 2), FIRE, 0.05, 1.8, 2.2, 0.9);
}

/** dust goes up, and does not come down again */
function empty(arena, dt, k) {
  if (Math.random() < dt * 24 * k) fx.mote(...near(0.1 + Math.random()), BONE, 0.045, 4, 1.1, 0.75);
}

/** the ceiling lets go of its earth, and something under the floor shines through */
function sift(arena, dt, k, own) {
  own.falls ||= rim(arena, 4.4 / fx.density).filter((q) => q.s === 1);
  own.falls.forEach((q, i) => {
    if ((G.time * 0.21 + q.ph * 7) % 1 > 0.6) return;
    if (Math.random() < dt * 9 * k) fx.mote(q.x + Math.random() - 0.5, q.y + 6, q.z, SOIL, 0.12, 1.5, -4.2, 0.95);
    if (i % 3 === 0) fx.ambient(q.x, q.z, 3, ROT, 0.1 * k);
  });
  if (Math.random() < dt * 15 * k) fx.mote(...near(0.1 + Math.random()), ROT, 0.05, 3.2, 0.7, 0.7);
}

/** loose pages: they come down for ever and never lie */
function pages(arena, dt, k, own) {
  own.all ||= Array.from({ length: Math.round(24 * fx.density) }, (_, i) => ({
    x: (chance(i + 1) * 0.5 + 0.5) * 34 - 17,
    z: (chance(i + 60) * 0.5 + 0.5) * 34 - 17,
    ph: Math.abs(chance(i + 9)),
  }));
  const [cx, cz] = arena.shapes[0];
  for (const o of own.all) {
    const u = (G.time * 0.09 + o.ph) % 1;
    const y = 8.5 * (1 - u);
    const x = cx + o.x + Math.sin(G.time * 0.8 + o.ph * 20) * 1.1;
    const z = cz + o.z + Math.cos(G.time * 0.6 + o.ph * 31) * 1.1;
    const a = Math.min(1, u * 8, (1 - u) * 6) * k * 0.85;
    if (arena.sdf(x, z) < -0.4) fx.show('page', x, y, z, PAPER, 0.5, 0, (G.time * 0.7 + o.ph) % 0.9, a, WET);
  }
  if (Math.random() < dt * 8 * k) fx.mote(...near(0.2 + Math.random() * 2), INK, 0.045, 3, 0.6, 0.7);
}

/** rain from one side, and cold fire on everything that stands up */
function storm(arena, dt, k, own) {
  own.rim ||= rim(arena, 3.6 / fx.density);
  const t = G.time;
  own.rim.forEach((q, i) => {
    const up = clamp(Math.sin(t * 0.9 + q.ph * 40) * 1.6 + 0.4, 0, 1) * k;
    if (up < 0.05) return;
    const y = q.y + 1 + q.ph * 2.6 * q.s;
    fx.show('blaze', q.x, y, q.z, STORM, (0.2 + q.ph * 0.14) * up, 0, (t * 1.2 + q.ph) % 0.5, up, STORM2);
    if (i % 2) fx.ambient(q.x, q.z, 2.8, STORM, 0.13 * up);
  });
  for (let n = dt * 90 * k * fx.density; Math.random() < n; n--) {
    fx.mote(...near(5 + Math.random() * 3), [0.5, 0.72, 0.8], 0.035, 0.55, -13, 0.6);
  }
}

/** it drips from above, and the whole hall breathes with him */
function digest(arena, dt, k, own) {
  own.falls ||= rim(arena, 3.8 / fx.density);
  const breath = 0.5 + 0.5 * Math.sin(G.time * 1.4);
  own.falls.forEach((q, i) => {
    if (i % 2) fx.ambient(q.x, q.z, 3.2, GUM, (0.12 + breath * 0.12) * k);
    if (q.s === 1 && Math.random() < dt * 0.9 * k) fx.mote(q.x, q.y + 5.5, q.z, BILE, 0.085, 1.3, -4.4, 0.95);
  });
  if (Math.random() < dt * 13 * k) fx.mote(...near(0.1 + Math.random()), BILE, 0.05, 3, 0.8, 0.65);
}

/** every joint in the walls blows, one after another, and the lamps go round */
function blowOff(arena, dt, k, own) {
  own.jets ||= rim(arena, 4.6 / fx.density);
  const t = G.time;
  own.jets.forEach((q, i) => {
    const on = (t * 0.23 + q.ph * 5) % 1;
    if (on < 0.32) {
      const up = Math.min(1, on * 12, (0.32 - on) * 9) * k;
      const high = (2.2 + q.ph * 1.8) * q.s;
      fx.ray(FLOW.cloud, q.x, q.y + 0.2, q.z, q.x, q.y + 0.2 + high, q.z, 0.3 + q.ph * 0.15, STEAM, GREY, 0.75 * up);
    }
    if (i % 2) fx.ambient(q.x, q.z, 3.2, ALARM, 0.2 * k * Math.max(0, Math.sin(t * 3.1 + i * 0.9)));
  });
  if (Math.random() < dt * 14 * k) fx.mote(...near(0.3 + Math.random() * 3), STEAM, 0.08, 2.6, 1.2, 0.4);
}

/** lamps on their way down through the water, and light that goes up */
function ball(arena, dt, k, own) {
  own.lamps ||= rim(arena, 3.3 / fx.density);
  const t = G.time;
  own.lamps.forEach((q, i) => {
    const y = q.y + 0.8 + (((q.ph * 7 - t * 0.12) % 1) + 1) * 2.6 * q.s;
    const a = k * (0.75 + 0.25 * Math.sin(t * 2.3 + q.ph * 30));
    fx.show('blaze', q.x, y, q.z, LAMP, 0.26 + q.ph * 0.1, 0, (t * 0.9 + q.ph) % 0.5, a, WAX2);
    if (i % 2) fx.ambient(q.x, q.z, 2.8, LAMP, 0.15 * a);
  });
  if (Math.random() < dt * 20 * k) fx.mote(...near(0.1 + Math.random()), LAMP, 0.045, 3.2, 1.2, 0.8);
}

/** an organ as wide as the hall. Nobody sits at it, and it cannot keep time either */
function sound(arena, dt, k, own) {
  own.pipes ||= rim(arena, 2.4 / fx.density).filter((q) => q.s === 1);
  own.t = (own.t || 0) + dt * (1.5 + Math.sin(G.time * 0.42));
  own.pipes.forEach((q, i) => {
    const up = Math.max(0, Math.sin(own.t * 2.2 - i * 0.55)) * k;
    if (up < 0.04) return;
    const c = i % 2 ? NOTE : GILT;
    fx.ray(FLOW.light, q.x, q.y + 0.2, q.z, q.x, q.y + 0.4 + up * (2.4 + q.ph * 2), q.z, 0.17, c, i % 2 ? DEEP : WAX2, 0.75 * up); // prettier-ignore
    if (i % 2) fx.ambient(q.x, q.z, 3, c, 0.16 * up);
  });
  if (Math.random() < dt * 14 * k) fx.mote(...near(0.2 + Math.random() * 2), Math.random() < 0.5 ? GILT : NOTE, 0.05, 3, 1.4, 0.8); // prettier-ignore
}

/** the ground has not settled yet: it runs down the walls, and there is a light under it */
function settleDown(arena, dt, k, own) {
  own.falls ||= rim(arena, 3.6 / fx.density);
  const t = G.time;
  own.falls.forEach((q, i) => {
    const glow = 0.5 + 0.5 * Math.sin(t * 1.1 + q.ph * 30);
    if (i % 2) fx.ambient(q.x, q.z, 3.2, EMBER, (0.08 + glow * 0.12) * k);
    if (q.s === 1 && (t * 0.17 + q.ph * 5) % 1 < 0.5 && Math.random() < dt * 12 * k) {
      fx.mote(q.x + Math.random() - 0.5, q.y + 5 + Math.random() * 2, q.z, CLAY, 0.13, 1.4, -4.4, 0.95);
    }
  });
  if (Math.random() < dt * 16 * k) fx.mote(...near(0.1 + Math.random()), EMBER, 0.045, 2.8, 1, 0.75);
}

/** one night in the year the whole reef lets go of its eggs, and they all go up */
function spawning(arena, dt, k, own) {
  own.eggs ||= rim(arena, 2.8 / fx.density);
  const t = G.time;
  own.eggs.forEach((q, i) => {
    const u = (t * 0.1 + q.ph * 7) % 1;
    const a = Math.min(1, u * 6, (1 - u) * 5) * k;
    const x = q.x + Math.sin(t * 0.7 + q.ph * 20) * 0.4;
    fx.show('pearl', x, q.y + 0.4 + u * 5.5 * q.s, q.z, SPAWN, 0.2 + q.ph * 0.16, 0, (t + q.ph) % 0.5, a, SPAWN2);
    if (i % 2) fx.ambient(q.x, q.z, 2.8, SPAWN, 0.13 * a);
  });
  if (Math.random() < dt * 26 * k) fx.mote(...near(0.1 + Math.random()), SPAWN, 0.055, 3.6, 1.3, 0.85);
}

/** banks of mist that go round the wood, and now and then a pair of eyes that is not his */
function mist(arena, dt, k, own) {
  own.banks ||= rim(arena, 3 / fx.density);
  const t = G.time;
  own.banks.forEach((q, i) => {
    const x = q.x + Math.sin(t * 0.23 + q.ph * 30) * 1.6;
    const z = q.z + Math.cos(t * 0.19 + q.ph * 50) * 1.6;
    const y = q.y + 0.2;
    fx.show(
      'puff',
      x,
      y,
      z,
      BANK,
      (1.5 + q.ph) * q.s,
      0,
      0.3 + 0.12 * Math.sin(t * 0.5 + q.ph * 9),
      0.5 * k,
      STORM2,
      i % 2,
    );
    if (i % 5 || q.s < 1 || (t * 0.11 + q.ph * 6) % 1 > 0.4) return;
    for (const s of [-0.17, 0.17]) fx.glow(q.x + s, q.y + 1.3, q.z - s, 0.2, MOON, 0.9 * k);
  });
  if (Math.random() < dt * 16 * k) fx.mote(...near(0.2 + Math.random() * 1.4), FROST, 0.09, 4, 0.25, 0.3);
}

/** noon: fire along one half of the wall, ice along the other, and once a minute they have changed places */
function noon(arena, dt, k, own) {
  own.rim ||= rim(arena, 2.7 / fx.density);
  const [x, z] = arena.shapes[0];
  const t = G.time;
  own.rim.forEach((q, i) => {
    const hot = Math.sin(Math.atan2(q.x - x, q.z - z) - t * 0.105) > 0;
    const c = hot ? HOT : COOL;
    const high = 0.6 + 0.4 * Math.sin(t * 2 + q.ph * 30);
    if (hot)
      fx.show(
        'blaze',
        q.x,
        q.y,
        q.z,
        c,
        (0.5 + q.ph * 0.3) * q.s * (0.7 + high * 0.3),
        0,
        (t * 1.1 + q.ph) % 0.5,
        k,
        COAL,
      );
    else fx.show('icespike', q.x, q.y, q.z, c, (0.55 + q.ph * 0.4) * q.s, 0, 0.16, k, DEEP, i % 2);
    if (i % 2) fx.ambient(q.x, q.z, 3, c, 0.16 * k * high);
  });
  if (Math.random() < dt * 22 * k) {
    const up = Math.random() < 0.5;
    fx.mote(...near(up ? 0.2 : 5 + Math.random() * 2), up ? HOT : COOL, 0.05, 3, up ? 1.5 : -1.4, 0.8);
  }
}

/** two hundred voices, on their way up out of the ship */
function voices(arena, dt, k, own) {
  own.lights ||= rim(arena, 2.9 / fx.density);
  const t = G.time;
  own.lights.forEach((q, i) => {
    const u = (t * 0.075 + q.ph * 7) % 1;
    const a = Math.min(1, u * 6, (1 - u) * 4) * k;
    const x = q.x + Math.sin(t * 0.6 + q.ph * 25) * 0.6;
    fx.show(
      'wisp',
      x,
      q.y + 0.3 + u * 6.5 * q.s,
      q.z,
      SONG,
      0.34 + q.ph * 0.2,
      0,
      (t * 0.8 + q.ph) % 0.6,
      a * 0.9,
      SONG2,
    );
    if (i % 2) fx.ambient(q.x, q.z, 3, SONG, 0.13 * a);
  });
  if (Math.random() < dt * 20 * k) fx.mote(...near(0.1 + Math.random()), SONG, 0.05, 3.6, 1.2, 0.8);
}

/**
 * look: colours that take the place of the hall's own, as in REALMS. floor: cracks round the rim (red, green, blue, how
 * much) or flood (0 to 1). cast: how a model is painted, by its name, with `else` for all others; more: pieces for it
 */
export const TURNS = {
  fire: {
    look: {
      sun: [1.2, 0.88, 0.68],
      shade: [0.16, 0.07, 0.09],
      sky: [0.2, 0.1, 0.09],
      rim: [1.6, 0.6, 0.2],
      fog: 0x160604,
      a: 0x160604,
      b: 0x4a2408,
      lift: 0x220a08,
      orn: 0xff7a26,
      lamp: 0xff7a2a,
      tone: [0.6, 0.55, 0.58],
    },
    split: [1.7, 0.42, 0.08, 0.8],
    cast: {
      ...Object.fromEntries(
        ['tree', 'bramblearch', 'fern', 'mush', 'bigmush', 'hedge', 'log', 'stump', 'L_briar'].map((id) => [id, burnt]),
      ),
      else: scorched,
    },
    live: burn,
  },
  names: {
    look: {
      sun: [0.98, 1.12, 1.42],
      shade: [0.08, 0.09, 0.2],
      sky: [0.12, 0.2, 0.36],
      rim: [0.75, 1.1, 1.6],
      fog: 0x060a16,
      a: 0x060a16,
      b: 0x1f3f74,
      lift: 0x0c1428,
      orn: 0xbfe4ff,
      lamp: 0xa8d8ff,
      tone: [0.8, 0.84, 0.95],
    },
    split: [0.55, 0.95, 1.5, 0.55],
    cast: { else: shines(PALE, 0.5) },
    more: { tomb: onTomb, obelisk: onObelisk, sarco: onSarcophagus, L_tombs: onWall },
    live: haunt,
  },
  flood: {
    look: {
      sun: [0.5, 0.72, 1.35],
      shade: [0.03, 0.05, 0.17],
      sky: [0.07, 0.16, 0.36],
      rim: [0.35, 0.75, 1.3],
      fog: 0x020612,
      a: 0x020612,
      b: 0x0a2a5e,
      lift: 0x050d22,
      orn: 0x2f6fb0,
      lamp: 0x2f6aa8,
      tone: [0.72, 0.86, 1.05],
    },
    flood: 1,
    cast: { else: shines(DEEP, 0.12, 0.6) },
    live: drown,
  },
  vigil: {
    look: {
      sun: [0.42, 0.66, 0.72],
      shade: [0.02, 0.05, 0.08],
      sky: [0.05, 0.14, 0.18],
      rim: [1.25, 0.85, 0.45],
      fog: 0x020709,
      a: 0x020709,
      b: 0x0c2e34,
      lift: 0x050e12,
      orn: 0xc89048,
      lamp: 0xffc060,
      tone: [0.72, 0.8, 0.84],
    },
    cast: { else: shines(WAX, 0.55, 0.62) },
    live: vigil,
  },
  molten: {
    look: {
      sun: [1.02, 0.84, 0.78],
      shade: [0.13, 0.05, 0.06],
      sky: [0.16, 0.08, 0.08],
      rim: [1.4, 0.45, 0.14],
      fog: 0x120403,
      a: 0x1c0502,
      b: 0x6e1c06,
      lift: 0x140605,
      orn: 0xff6418,
      lamp: 0xff6a20,
      tone: [0.56, 0.52, 0.56],
    },
    split: [1.9, 0.5, 0.07, 0.95],
    cast: { L_foundry: scorched, cogs: scorched, else: heated },
    live: pour,
  },
  void: {
    look: {
      sun: [0.82, 0.82, 1.08],
      shade: [0.02, 0.015, 0.05],
      sky: [0.09, 0.08, 0.16],
      rim: [1.1, 1.1, 1.5],
      fog: 0x010103,
      a: 0x000001,
      b: 0x120c26,
      lift: 0x06050e,
      orn: 0xc8c8f0,
      lamp: 0xb0aee0,
      tone: [0.92, 0.72, 0.4],
    },
    split: [0.75, 0.74, 1.1, 0.4],
    cast: { else: emptied },
    live: empty,
  },
  opened: {
    look: {
      sun: [0.94, 1.0, 0.74],
      shade: [0.07, 0.05, 0.08],
      sky: [0.12, 0.13, 0.1],
      rim: [0.8, 1.15, 0.4],
      fog: 0x080705,
      a: 0x080705,
      b: 0x2c2a12,
      lift: 0x100d08,
      orn: 0x9ac04a,
      lamp: 0xb4e050,
      tone: [0.74, 0.64, 0.56],
    },
    split: [0.62, 0.95, 0.24, 0.6],
    cast: { else: buried },
    live: sift,
  },
  paper: {
    look: {
      sun: [1.12, 1.0, 0.86],
      shade: [0.09, 0.06, 0.13],
      sky: [0.16, 0.13, 0.2],
      rim: [1.05, 0.8, 1.35],
      fog: 0x08050f,
      a: 0x06030c,
      b: 0x281a44,
      lift: 0x0d0916,
      orn: 0x8a62d8,
      lamp: 0xa880ff,
      tone: [0.82, 0.76, 0.7],
    },
    split: [0.42, 0.2, 0.8, 0.45],
    cast: { else: printed },
    live: pages,
  },
  gale: {
    look: {
      sun: [0.66, 0.86, 0.92],
      shade: [0.03, 0.06, 0.09],
      sky: [0.1, 0.18, 0.2],
      rim: [0.65, 1.35, 1.05],
      fog: 0x040a0c,
      a: 0x040a0c,
      b: 0x123840,
      lift: 0x081316,
      orn: 0x5fc0a0,
      lamp: 0x7affc8,
      tone: [0.76, 0.84, 0.88],
    },
    flood: 0.4,
    cast: { else: shines(STORM, 0.55, 0.72) },
    live: storm,
  },
  eaten: {
    look: {
      sun: [1.12, 0.94, 0.7],
      shade: [0.12, 0.03, 0.07],
      sky: [0.18, 0.09, 0.1],
      rim: [1.2, 1.15, 0.4],
      fog: 0x0e0407,
      a: 0x12040a,
      b: 0x54162a,
      lift: 0x16070c,
      orn: 0xc8d048,
      lamp: 0xd8e060,
      tone: [0.92, 0.62, 0.6],
    },
    split: [0.85, 0.16, 0.24, 0.6],
    cast: { else: chewed },
    live: digest,
  },
  steam: {
    look: {
      sun: [1.12, 1.06, 1.04],
      shade: [0.12, 0.09, 0.12],
      sky: [0.2, 0.18, 0.2],
      rim: [1.5, 0.4, 0.2],
      fog: 0x1c1a1e,
      a: 0x141216,
      b: 0x4a4048,
      lift: 0x141216,
      orn: 0xff4a28,
      lamp: 0xff4422,
      tone: [0.86, 0.86, 0.92],
    },
    split: [1.3, 0.24, 0.08, 0.5],
    cast: { else: scoured },
    live: blowOff,
  },
  gala: {
    look: {
      sun: [0.86, 0.78, 1.18],
      shade: [0.05, 0.04, 0.16],
      sky: [0.13, 0.12, 0.28],
      rim: [1.4, 0.95, 0.5],
      fog: 0x070516,
      a: 0x060414,
      b: 0x2a2066,
      lift: 0x0c0920,
      orn: 0xffc070,
      lamp: 0xffd080,
      tone: [0.9, 0.86, 1.08],
    },
    cast: { else: pearled },
    live: ball,
  },
  pipes: {
    look: {
      sun: [1.0, 0.96, 0.9],
      shade: [0.05, 0.06, 0.12],
      sky: [0.12, 0.16, 0.24],
      rim: [1.3, 0.95, 0.4],
      fog: 0x04070e,
      a: 0x04060c,
      b: 0x1a2c48,
      lift: 0x090d16,
      orn: 0xf0b850,
      lamp: 0xffc860,
      tone: [0.74, 0.78, 0.88],
    },
    split: [1.2, 0.76, 0.24, 0.35],
    cast: { else: piped },
    live: sound,
  },
  uprooted: {
    look: {
      sun: [1.16, 0.9, 0.72],
      shade: [0.1, 0.05, 0.06],
      sky: [0.16, 0.11, 0.1],
      rim: [1.4, 0.6, 0.22],
      fog: 0x0d0605,
      a: 0x100604,
      b: 0x3c180c,
      lift: 0x140a08,
      orn: 0xd87a38,
      lamp: 0xff9038,
      tone: [0.8, 0.62, 0.54],
    },
    split: [1.0, 0.36, 0.08, 0.75],
    cast: { else: uprooted },
    live: settleDown,
  },
  spawning: {
    look: {
      sun: [0.98, 0.7, 0.98],
      shade: [0.07, 0.02, 0.13],
      sky: [0.16, 0.09, 0.24],
      rim: [1.45, 0.6, 0.95],
      fog: 0x0a0312,
      a: 0x0a0210,
      b: 0x4a1650,
      lift: 0x120720,
      orn: 0xff8ac0,
      lamp: 0xff9ad8,
      tone: [0.86, 0.7, 0.96],
    },
    flood: 0.25,
    cast: { else: overgrown },
    live: spawning,
  },
  mist: {
    look: {
      sun: [0.72, 0.94, 0.98],
      shade: [0.07, 0.11, 0.13],
      sky: [0.16, 0.24, 0.25],
      rim: [0.8, 1.25, 1.15],
      fog: 0x1a2a2c,
      a: 0x0e1a1c,
      b: 0x3d5c5c,
      lift: 0x101c1e,
      orn: 0x9fe8d4,
      lamp: 0xb8fff0,
      tone: [0.78, 0.9, 0.9],
    },
    cast: { else: misted },
    live: mist,
  },
  noon: {
    look: {
      sun: [1.32, 1.16, 0.88],
      shade: [0.13, 0.1, 0.12],
      sky: [0.24, 0.2, 0.18],
      rim: [1.5, 1.2, 0.75],
      fog: 0x1a120c,
      a: 0x140e0a,
      b: 0x6a4a20,
      lift: 0x1a120c,
      orn: 0xffd890,
      lamp: 0xffe0a0,
      tone: [0.8, 0.74, 0.7],
    },
    cast: { else: bleached },
    live: noon,
  },
  voices: {
    look: {
      sun: [0.62, 0.94, 1.12],
      shade: [0.03, 0.07, 0.13],
      sky: [0.09, 0.2, 0.28],
      rim: [0.6, 1.3, 1.3],
      fog: 0x030d14,
      a: 0x030d14,
      b: 0x114452,
      lift: 0x06161e,
      orn: 0x9fffe9,
      lamp: 0xa8fff0,
      tone: [0.72, 0.9, 0.98],
    },
    flood: 0.7,
    cast: { else: drifted },
    live: voices,
  },
};

/** every model of this hall as it looks after the turn, one at a time */
export function* castsOf(arena, name) {
  const { cast, more } = TURNS[name];
  for (const id in arena.im) yield [id, recast(`${name} ${id}`, PROPS[id](), cast[id] || cast.else, more?.[id])];
}

/** one hall on its way from what it was to what it becomes */
export class Turn {
  constructor(arena, name) {
    const turn = TURNS[name];
    this.arena = arena;
    this.turn = turn;
    this.t = 0;
    this.own = {}; // what `live` keeps
    this.colors = colorsOf(arena, turn.look).map(([u, to]) => ({ u, from: u.toArray(), to }));
    arena.realm = { ...arena.realm, ...turn.look };
    const [r, g, b] = turn.split || [0, 0, 0];
    arena.floorU.uSplit.value.set(r, g, b, 0);
    for (const [id, model] of castsOf(arena, name)) for (const mesh of arena.im[id]) mesh.geometry = model;
  }

  update(dt) {
    const { turn, arena } = this;
    if (this.t < TIME) {
      this.t = Math.min(TIME, this.t + dt);
      const k = this.k;
      for (const { u, from, to } of this.colors) u.setRGB(...from.map((v, i) => lerp(v, to[i], k)));
      if (turn.split) arena.floorU.uSplit.value.w = turn.split[3] * k;
      if (turn.flood) arena.floorU.uFlood.value = turn.flood * k;
    }
    if (dt > 0) turn.live(arena, dt, this.k, this.own);
  }

  /** 0 to 1, soft at both ends */
  get k() {
    const x = this.t / TIME;
    return x * x * (3 - 2 * x);
  }
}

/** every colour of the picture that belongs to the hall, and what it is to become */
const colorsOf = (arena, look) => [
  [U.uSunCol.value, look.sun],
  [U.uShadeCol.value, look.shade],
  [U.uSkyCol.value, look.sky],
  [U.uRimCol.value, look.rim],
  [U.uFogCol.value, rgb(look.fog)],
  [R.mOut.uniforms.uLift.value, rgb(look.lift)],
  [arena.seaU.uA.value, rgb(look.a)],
  [arena.seaU.uB.value, rgb(look.b)],
  [arena.floorU.uOrnCol.value, rgb(look.orn)],
  [arena.floorU.uTone.value, look.tone],
];
