// What scenes are told with, besides the camera of bosses/stage.js: a floor plan as the camera sees it, landings, mist,
// a sun, a lift on a chain, words.
import { G } from '../../core/state.js';
import { rgb, rand, chance, clamp, hypot, lerp, TAU } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { Rig } from '../../render/rig.js';
import { STAGECRAFT } from '../../models/stagecraft.js';
import { C } from '../combat/colors.js';
import { Guest } from './cast.js';
import { say } from './foley.js';
import * as stage from '../bosses/stage.js';
import { D, Y0, ease, hold } from '../bosses/stage.js';
import { sidestep } from './sightline.js';
import { tr } from '../../lang/index.js';

export { D, Y0, ease, hold, say };

const Q = Math.SQRT1_2;
/** looking into the room, away from the camera */
export const IN = Y0 + Math.PI;
const WARM = rgb(0xffb45a);

// ------------------------------------------------------------ where things stand
/** side: metres to the right of the picture. depth: metres toward the camera. Seen from the middle of the scene */
export const at = (side, depth = 0) => [D.o.x + (side + depth) * Q, D.o.z + (depth - side) * Q];

/** free floor, as high as the middle of the scene */
const open = (x, z) =>
  G.arena.sdf(x, z) < -0.7 &&
  Math.abs(fx.H(x, z) - fx.H(D.o.x, D.o.z)) < 0.2 &&
  !G.arena.obs.some((o) => !o.gone && hypot(o.x - x, o.z - z) < (o.r || 1) + 0.7);

/** moves the middle of the scene to a free and level row wide enough, as near as there is one to where the heroes came in */
export function clearing(width, from = G.player) {
  const half = width / 2;
  for (let t = 0; t <= 1; t += 0.08) {
    D.o = { x: lerp(from.x, 0, t), z: lerp(from.z, 0, t) };
    let free = true;
    for (let s = -half; s <= half && free; s += 0.7) free = open(...at(s)) && open(...at(s, 1.2));
    if (free) return;
  }
  D.o = { x: from.x, z: from.z };
}

/** places for n heroes side by side, the first in the middle */
export const row = (n, gap = 1.7) =>
  Array.from({ length: n }, (_, i) => {
    const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
    return (k - (n % 2 ? 0 : 0.5)) * gap;
  });

// ------------------------------------------------------------ the camera
const clearYaw = (s, from) => sidestep(s, D.cast, G.arena, [...G.arena.obs, ...G.arena.stands], from);

/** as in bosses/stage.js, but round whatever stands in front of the heroes */
export const cut = (x, y, z, d, pitch, yaw = Y0) => stage.cut(x, y, z, d, pitch, clearYaw({ x, y, z, d, pitch, yaw }));

export const drift = (o, t) => stage.drift({ ...o, yaw: clearYaw({ ...G.shot, ...o }, G.shot) }, t);

/** side, depth and up: what it looks at. d: how far away. turn: to the side of the usual view */
export const shot = (side, depth, up, d, pitch, turn = 0) => {
  const [x, z] = at(side, depth);
  D.eye = null;
  cut(x, fx.H(x, z) + up, z, d, pitch, Y0 + turn);
};

/** on somebody, wherever they go */
export const onto = (who, up, d, pitch, turn = 0) => {
  cut(who.x, fx.H(who.x, who.z) + who.h + up, who.z, d, pitch, Y0 + turn);
  D.eye = { d: who, up };
};

/** the last picture before the game goes on: everybody where they really are, seen almost as the game sees them */
export function* back(me, t = 0.7, d = 19) {
  const p = G.player;
  me.rest();
  me.look = me.spot = null;
  me.deck = false;
  me.h = me.pitch = me.roll = me.veil = 0;
  me.lamp = me.glow = 1;
  me.put(p.x, p.z, p.yaw);
  D.eye = null;
  cut(p.x, fx.H(p.x, p.z), p.z, d, 0.72, Y0);
  drift({ d: d + 5, pitch: 0.86 }, t + 0.5);
  yield* hold(t);
}

/** several at once, until the last is through */
export function* all(...gens) {
  let left = gens;
  while (left.length) {
    left = left.filter((g) => !g.next().done);
    if (left.length) yield;
  }
}

export function* after(t, gen) {
  yield* hold(t);
  yield* gen;
}

// ------------------------------------------------------------ words
/** a hero's name in the corner, a friend's own name over it */
export const nameCard = (d) =>
  d.who.name
    ? G.ui.caption(d.who.name, tr('scenes.friend', { hero: d.who.hero.name }))
    : G.ui.caption(d.who.hero.name, d.who.hero.title);

/** something the hero says at this moment. n: how many lines there are to choose from */
export const speak = (d, moment, n) =>
  G.ui.subtitle(d.who.name || d.who.hero.name, tr(`scenes.say.${d.hid}.${moment}.${Math.floor(rand(n))}`));

export const tell = (text) => G.ui.subtitle('', text);

/** the picture goes this colour, or comes back from it */
export const veil = (k, t, c = 'dark') => G.ui.veil(k, t, c);

// ------------------------------------------------------------ things that happen
export function thud(x, z, c = C.gold, k = 1) {
  fx.wave(x, z, 4.5 * k, c, 0.45, 0.16, 1.2);
  fx.shake(0.45 * k);
  fx.light(x, 1, z, c, 8, 0.4, 3);
  fx.burst({
    n: 14 * k,
    x,
    z,
    y: 0.2,
    c: [0.3, 0.27, 0.25],
    kind: 2,
    sp: 5,
    up: 1.6,
    size: 0.55,
    life: 0.9,
    a: 0.5,
    drag: 3,
  });
  fx.burst({ n: 12 * k, x, z, y: 0.2, c, sp: 6, up: 5, life: 0.6, size: 0.1 });
  say('settle', Math.min(1, 0.8 * k));
}

/** where the camera is: for whoever looks into it */
export const lens = (d) => ({ x: d.x + 9 * Q, z: d.z + 9 * Q, y: d.h + 2.2 });

export const spark = (x, y, z, c, n = 10) => {
  fx.burst({ n, x, z, y, c, sp: 4, up: 4, life: 0.7, size: 0.1 });
  fx.light(x, y, z, c, 7, 0.3, 3);
};

/** a wall of lit mist between two sides. k: how thick */
export function mist(side, depth, wide, k = 1, c = WARM) {
  for (let i = 0; i < 3; i++) {
    if (!chance(0.8 * k)) continue;
    const [x, z] = at(side + rand(-wide, wide) / 2, depth + rand(-0.5, 0.5));
    fx.burst({
      n: 1,
      x,
      z,
      y: rand(0.1, 2.6),
      sp: 0.4,
      up: 0.5,
      grav: -0.1,
      drag: 0.3,
      c: c.map((v) => v * 0.32),
      kind: 2,
      size: rand(1.1, 2),
      life: 1.5,
      a: 0.4 * k,
    });
  }
  const [x, z] = at(side, depth);
  fx.lamp(x, 1.8, z, c, 8, 1.4 * k);
  fx.pool(x, z, wide * 0.7, c, 0.45 * k);
}

/** rises from the floor round somebody. c: what it is made of */
export const rising = (x, z, c, rad = 1.2, up = 3) => {
  if (!chance(0.7)) return;
  fx.burst({ n: 1, x, z, y: 0.1, rad, c, sp: 0.4, up, grav: -1.6, life: 1.1, kind: 0, size: rand(0.12, 0.24) });
};

/** a small sun in the air */
export function sun(x, y, z, s, k = 1) {
  const f = 1 + Math.sin(G.time * 7) * 0.04;
  fx.glow(x, y, z, s * 4.4 * f, C.ember, 0.35 * k);
  fx.glow(x, y, z, s * 2.4 * f, C.gold, 0.7 * k);
  fx.glow(x, y, z, s * 1.2, C.white, 0.95 * k);
  fx.lamp(x, y, z, C.gold, 8 + s * 14, 2.4 * k);
  fx.pool(x, z, 2 + s * 4, C.gold, 0.4 * k);
  if (chance(0.5)) fx.mote(x + rand(-s, s), y, z + rand(-s, s), C.gold, 0.08, 1.4, 1.4);
}

/** the light of the place on its way to morning */
const MORNING = {
  sun: [1.5, 1.12, 0.78],
  shade: [0.46, 0.34, 0.5],
  sky: [0.62, 0.46, 0.5],
  rim: [1.2, 0.82, 0.5],
  fog: 0x6a3f4a,
};
export const morning = (k) => G.arena.shine(MORNING, clamp(k, 0, 1));

/** the lights go down. k: 1 is dark */
const NIGHT = {
  sun: [0.16, 0.17, 0.26],
  shade: [0.05, 0.06, 0.11],
  sky: [0.05, 0.07, 0.12],
  rim: [0.2, 0.3, 0.45],
  fog: 0x020308,
};
export const night = (k) => G.arena.shine(NIGHT, clamp(k, 0, 1));

/** back to the light of the place, in t seconds */
export function* dayAgain(t) {
  yield* hold(t, (k) => night(1 - ease(k)));
}

// ------------------------------------------------------------ a thing on the set
class Piece {
  constructor(id) {
    this.rig = Rig.get(`set_${id}`, STAGECRAFT[id]);
    this.x = this.z = this.h = this.yaw = this.swing = 0;
    this.lit = 1;
  }

  tick(dt) {
    const r = this.rig;
    Object.assign(r, { x: this.x, z: this.z, y: this.h, yaw: this.yaw, roll: this.swing, base: fx.H(this.x, this.z) });
    r.update(dt);
    if (this.lit) fx.lamp(this.x, this.h + 3, this.z, WARM, 9, 1.3 * this.lit);
    if (this.lit) fx.glow(this.x, this.h + 3.35, this.z, 0.9, WARM, 0.5 * this.lit);
  }

  free() {
    this.rig.free();
  }
}

/** puts a piece from models/stagecraft.js on the set */
export function piece(id, x, z, h = 0) {
  const q = new Piece(id);
  Object.assign(q, { x, z, h });
  D.props.push(q);
  return q;
}

/** somebody of the isle comes to watch, or to help */
export function guest(id, x, z, yaw) {
  const n = new Guest(id).put(x, z, yaw);
  D.props.push(n);
  return n;
}

export const STEP_UP = 0.22; // metres from the floor to the boards of the lift

/** carries heroes along: they stand on it where they stood when it was called */
export const aboard = (lift, heroes) => {
  for (const d of heroes) {
    d.h = lift.h + STEP_UP;
    d.deck = true;
  }
};

export const around = (n, r, turn = 0) =>
  Array.from({ length: n }, (_, i) => [Math.sin((i / n) * TAU + turn) * r, Math.cos((i / n) * TAU + turn) * r]);
