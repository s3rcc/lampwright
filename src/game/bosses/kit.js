// Shared boss building blocks: move picker, phase changes, pose tables, and the big attack shapes every fight
// draws from.
import { go } from '../foes/poses.js';
import { afflict } from '../afflict.js';
import * as THREE from 'three';
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { hazard, zone, heroInside } from '../combat/hazards.js';
import { eachHero, alive, inLine } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { rgb, rand, chance, clamp, hypot, angOf, angDiff, weighted, TAU } from '../../core/utils.js';
import { DEF } from '../foes/registry.js';
import { RED, dmgOf, snd, done, strike, shot, shockring } from '../foes/attacks.js';
import { dist, aimAt, turn, wait, strafe } from '../foes/steering.js';
import { spawnFoe } from '../foes/spawn.js';
import { FLOW, DUST, stuff, deep, smash, ground, soul } from './ink.js';

export const T = rgb(0x4dffcf);
export const FI = rgb(0xff6a24);
export const IC = rgb(0x86e6ff);
export const VI = rgb(0xb070ff);
export const AQ = rgb(0x5fc8ff);
export const GO = rgb(0xffc850);
export const PK = rgb(0xff8ae0);
export const BN = [0.5, 0.42, 0.32];
export const RK = [0.3, 0.26, 0.28];
export const v = new THREE.Vector3();
export const mid = () => G.arena.shapes[0];

export const add = (id, n, e, near = 4, r = 1.2) => {
  for (let i = 0; i < n; i++) {
    const q = G.arena.randomPoint(r, e.target, near);
    spawnFoe(id, q.x, q.z, { minion: e.uid });
  }
};

export const count = (id) => G.enemies.filter((o) => o.id === id && alive(o)).length;

export const boss = (id, o) => {
  DEF[id] = Object.assign({ boss: true, mass: 14, cost: 0, legs: 2.2 }, o);
};

/**
 * pose = idle motion, then a named table on top. '$bone' moves instead of turning. Wind-ups shiver so a held
 * pose stays alive.
 */
export const poser = (idle, tab) => (r, e, dt) => {
  r.zero();
  idle(r, e, dt);
  const n = e.stun > 0 ? 'hurt' : e.pn;
  const t = tab[n];
  if (!t) return;
  if (typeof t === 'function') return t(r, e, dt);
  for (const k in t) k[0] === '$' ? r.pos(k.slice(1), ...t[k]) : r.set(k, ...t[k]);
  if (/^(wind|up|crouch|aim|inhale)/.test(n)) {
    r.add(r.ix.chest !== undefined ? 'chest' : r.names[0], Math.sin(e.t * 41) * 0.014, Math.cos(e.t * 37) * 0.012, 0);
  }
};

/** weighted move picker that never repeats a move; each phase adds moves. rest() is what the boss does between them */
export function* fight(e, moves, rest) {
  for (;;) {
    if (e.shift) {
      const f = e.shift;
      e.shift = null;
      yield* f(e);
      done(e);
    }
    const l = moves.filter((m) => m.n !== e.last && e.phase >= (m.p || 1) && (!m.if || m.if(e)));
    const m = G.force
      ? moves.find((q) => q.n === G.force) || l[0]
      : weighted(
          l,
          (q) =>
            (q.w || 1) *
            (q.n === e.last2 ? 0.4 : 1) *
            (q.near ? (dist(e) < q.near ? 2.2 : 0.35) : q.far ? (dist(e) > q.far ? 2.2 : 0.4) : 1),
        );
    e.last2 = e.last;
    e.last = m.n;
    e.tok = true;
    yield* m.f(e);
    done(e);
    const t = rand(0.35, 0.8) * (e.phase > 1 ? 0.65 : 1);
    if (rest) {
      yield* rest(e, t);
    } else {
      yield* strafe(e, t, 5, 9);
    }
  }
}

/** phase change beat: hold, roar, shockwave, music lift. Shots clear so the player gets a breath. */
export function* roar(e, c, line) {
  for (const q of G.proj) if (q.own) q.life = 0;
  G.haz = G.haz.filter((h) => !h.own);
  e.inv = 2.2;
  e.stun = 0;
  e.hop = 0;
  go(e, 'kneel', 8);
  G.ui?.bark(e.def.name, line);
  yield* wait(e, 0.85, (k) => {
    fx.rune(e.x, e.z, 3.5, c, k, 1, 3);
    fx.lamp(e.x, 2, e.z, c, 9, k * 2);
    fx.show('closing', e.x, 0.6, e.z, c, 6, k, (k * 3 * 0.34) % 0.34, 1, deep(c));
  });
  e.vein = 1;
  go(e, 'roar', 26);
  snd(e, 'roar', 1, 0.8);
  fx.climax(e.x, e.z, 1);
  fx.shake(1);
  fx.punch(2.5);
  fx.ripple(stuff(c).flow, e.x, e.z, 1, 15, 0.8, c, deep(c), 0.9);
  fx.ripple(FLOW.light, e.x, e.z, 0.5, 11, 0.7, c, deep(c), 0.3);
  smash(e.x, e.z, 4.5, c);
  fx.light(e.x, 3, e.z, c, 16, 0.7, 5);
  eachHero((p) => {
    const a = angOf(p.x - e.x, p.z - e.z);
    if (dist(e, p) < 11) {
      p.kx += Math.sin(a) * 13;
      p.kz += Math.cos(a) * 13;
    }
  });
  yield* wait(e, 1);
}

export const phases = (e, cuts, fns) => {
  e.phase = 1;
  e.onDamage = () => {
    const i = e.phase - 1;
    if (cuts[i] && e.hp < e.maxHp * cuts[i]) {
      e.phase++;
      e.shift = fns[i];
    }
  };
  if (G.run?.vowBoss) {
    e.phase = 2;
    e.shift = fns[0];
  }
};

/** world point of a bone, copied */
export const at = (e, n, x = 0, y = 0, z = 0) => {
  e.rig.at(n, v, x, y, z);
  return [v.x, v.y, v.z];
};

/** world point -> the rig's own space, for hands and feet that aim at the ground */
export const local = (e, x, y, z) => {
  const dx = x - e.x;
  const dz = z - e.z;
  const s = Math.sin(e.yaw);
  const c = Math.cos(e.yaw);
  const S = e.scale;
  return [(dx * c - dz * s) / S, y / S, (dx * s + dz * c) / S];
};

/** several blows in one breath. base: what they share; each step says only what is different about it */
export function* combo(e, base, steps) {
  for (const s of steps) yield* strike(e, { ...base, ...s });
}

/** jump onto the hero (or o.x, o.z): shadow follows, then locks, then the ground breaks */
export function* leap(e, o = {}) {
  const p = e.target;
  const H = o.h || 6;
  const R = o.r || 3.8;
  go(e, o.up || 'crouch', 9);
  snd(e, 'charge', 0.35, 0.7);
  yield* wait(e, o.t0 ?? 0.45, () => turn(e));
  const x0 = e.x;
  const z0 = e.z;
  let tx = o.x ?? p.x;
  let tz = o.z ?? p.z;
  snd(e, 'dash', 0.8, 0.55);
  go(e, o.air || 'air', 16);
  fx.art('rubble', e.x, 0, e.z, DUST, e.r * 1.1, 0, [0.1, 0.06, 0.06]);
  e.free = true;
  yield* wait(e, o.t || 0.95, (k) => {
    if (o.x === undefined && k < 0.6) {
      const f = (o.f || 8) * e.dt;
      tx += clamp(p.x - tx, -f, f);
      tz += clamp(p.z - tz, -f, f);
    }
    e.hop = Math.sin(k * 3.1416) * H;
    e.x = x0 + (tx - x0) * k;
    e.z = z0 + (tz - z0) * k;
    fx.circ(tx, tz, R, RED, 0.95, k);
  });
  e.hop = 0;
  e.free = false;
  crash(e, e.x, e.z, R, o);
  go(e, o.land || 'slam', 42);
  e.rig.squash(0.8, 0.3);
  G.crush?.(e);
  eachHero((hero) => dist(e, hero) < R + 0.3 && hurtHero(hero, dmgOf(e, o.m || 1.3), e));
  o.fn?.(e);
  yield* wait(e, o.rec ?? 0.5);
}

/** the look of something enormous hitting the floor */
export const crash = (e, x, z, r, o = {}) => {
  audio.play('slam', { x, z, v: 1, p: o.p || 0.8 });
  fx.shake(0.75);
  smash(x, z, r, o.c || soul(e), o.stone);
  if (r > 3.2) {
    fx.climax(x, z, 0.35 + r * 0.05);
    fx.punch(0.6 + r * 0.12);
  }
};

/** sustained cone from a mouth. tint: when it is darker than its light. o:{len,half,t,d,c,tint,sweep,m,from:[bone,x,y,z],zone,aff} */
export function* breath(e, o) {
  const dir = o.dir || (chance(0.5) ? 1 : -1);
  const sw = o.sweep || 0;
  const D = deep(o.c);
  const F = o.flow ?? FLOW.fire;
  go(e, o.wind || 'inhale', 9);
  snd(e, 'charge', 0.8, 0.7);
  yield* wait(e, o.t || 0.9, (k) => {
    if (k < 0.75) turn(e, 5);
    fx.cone(e.x, e.z, o.len, e.yaw, Math.min(3.1, o.half + sw / 2), RED, 0.9, k);
    const m = at(e, ...o.from);
    fx.show('ball', m[0], m[1], m[2], o.c, 0.35 + k * 0.6, 0, k * 1.5, 1, D);
    fx.lamp(m[0], m[1], m[2], o.c, 6, k * 2);
  });
  go(e, o.hit || 'breath', 18);
  snd(e, 'beam', 1, 0.6);
  fx.shake(0.4);
  const y0 = e.yaw;
  let k = 0;
  let n = 0;
  let zt = 0;
  while (k < o.d) {
    k += e.dt;
    const f = Math.min(1, k / o.d);
    e.yaw = y0 + dir * sw * (f - 0.5) * Math.min(1, k * 5);
    const s = { shape: 'cone', x: e.x, z: e.z, r: o.len, ang: e.yaw, half: o.half };
    fx.cone(e.x, e.z, o.len, e.yaw, o.half, RED, 0.35, 1);
    // from the mouth down to the floor, and over it
    const m = at(e, ...o.from);
    const near = o.len * 0.3;
    const grow = Math.min(1, k * 5) * Math.min(1, (o.d - k) * 6);
    fx.gout(F, e.x, (fx.H(e.x, e.z) || 0) + 0.5, e.z, o.len, e.yaw, o.half, o.tint || o.c, D, grow);
    const X = e.x + Math.sin(e.yaw) * near;
    const Z = e.z + Math.cos(e.yaw) * near;
    if (m[1] > 1.2) fx.ray(F, m[0], m[1], m[2], X, 0.6, Z, 0.75, o.c, D, Math.min(1, grow + 0.1));
    n += e.dt;
    if (n > 0.09) {
      n = 0;
      const a = e.yaw + rand(-1, 1) * o.half * 0.85;
      const d = o.len * rand(0.45, 1);
      const fire = F === FLOW.fire;
      const x = e.x + Math.sin(a) * d;
      const z = e.z + Math.cos(a) * d;
      fx.art(fire ? 'blaze' : 'puff', x, 0, z, o.c, fire ? 0.9 : 1.2, 0, D, chance(0.5), 0.5);
    }
    const q = o.len * 0.5;
    fx.lamp(e.x + Math.sin(e.yaw) * q, 1.5, e.z + Math.cos(e.yaw) * q, o.c, 9, 2.4);
    eachHero((hero) => {
      if (heroInside(hero, s) && hurtHero(hero, dmgOf(e, o.m || 0.9), e) && o.aff) afflict(hero, o.aff, 3, e);
    });
    if (o.zone && (zt += e.dt) > 0.22) {
      zt = 0;
      const d = rand(4, o.len - 1);
      const a = e.yaw + rand(-0.3, 0.3) * o.half;
      const x = e.x + Math.sin(a) * d;
      const z = e.z + Math.cos(a) * d;
      if (G.arena.sdf(x, z) < 0) {
        zone({
          x,
          z,
          r: o.zr || 1.2,
          dur: o.zone,
          every: 0.35,
          own: 1,
          dmg: dmgOf(e, 0.5),
          from: e,
          c: o.c,
          draw: ground(o.c, o.zr || 1.2),
        });
      }
    }
    yield;
  }
  yield* wait(e, o.rec ?? 0.7);
}

/** rotating beams from the caster, with a full telegraph before they burn. o.from: bone the light leaves from */
export function* spinBeams(e, o) {
  let a = o.a ?? aimAt(e) + Math.PI / o.n;
  const D = deep(o.c);
  const F = o.flow ?? FLOW.light;
  const hot = F === FLOW.surf ? 'gush' : stuff(o.c).up === 'icespike' ? 'icespike' : 'blaze';
  const L = (i) => (o.lens?.[i] || 1) * o.L;
  const hit = () =>
    eachHero((p) => {
      for (let i = 0; i < o.n; i++) {
        if (inLine({ x: p.x, z: p.z, r: 0.25 }, e.x, e.z, a + (i / o.n) * TAU, L(i), o.w)) {
          return hurtHero(p, dmgOf(e, o.m || 1), e);
        }
      }
      return false;
    });
  go(e, o.wind || 'wind');
  snd(e, 'charge', 0.7, 0.9);
  yield* wait(e, o.t, (k) => {
    for (let i = 0; i < o.n; i++) fx.line(e.x, e.z, a + (i / o.n) * TAU, L(i), o.w, RED, 0.9, k);
    if (o.face) e.yaw = a;
  });
  go(e, o.hit || 'hit');
  snd(e, 'beam', 0.9);
  fx.shake(0.35);
  let k = 0;
  while (k < o.d) {
    k += e.dt;
    a += o.sp * Math.min(1, k * 2.5) * e.dt;
    if (o.face) {
      e.yaw = a;
    } else if (!o.still) {
      e.spinA = (e.spinA || 0) + o.sp * e.dt;
    }
    const m = o.from ? at(e, ...o.from) : [e.x, 1.2, e.z];
    for (let i = 0; i < o.n; i++) {
      const b = a + (i / o.n) * TAU;
      const s = Math.sin(b);
      const c = Math.cos(b);
      const l = L(i);
      fx.line(e.x, e.z, b, l, o.w, RED, 0.45, 1);
      fx.ray(
        F,
        m[0],
        m[1],
        m[2],
        e.x + s * l,
        0.6,
        e.z + c * l,
        o.w,
        o.c,
        D,
        Math.min(1, k * 6 + 0.2, (o.d - k) * 6 + 0.2),
      );
      if (i < 2) fx.lamp(e.x + s * 5, 1, e.z + c * 5, o.c, 7, 1.4);
      if (chance(0.16)) {
        const end = chance(0.6) ? l : rand(l);
        fx.art(hot, e.x + s * end, 0, e.z + c * end, o.c, o.w * 1.3, 0, D, chance(0.5), 0.45);
      }
    }
    hit();
    yield;
  }
  e.spinA = 0;
  yield* wait(e, o.rec ?? 0.6);
}

/** one danger lane across the floor. o.f: which picture comes up along it (a ROW below), or false for none */
export const lane = (e, x, z, ang, len, w, o = {}) =>
  hazard({
    shape: 'line',
    x,
    z,
    ang,
    len,
    w,
    wait: o.wait || 0,
    delay: o.delay || 0.95,
    dmg: dmgOf(e, o.m || 1),
    from: e,
    draw: o.draw,

    fn: (h) => {
      if (o.f !== false) (o.f || rock)(h.x, h.z, w, ang, len, o.step);
      if (!o.quiet) {
        audio.play(o.snd || 'slam', { v: 0.6, x: h.x, z: h.z });
        fx.shake(0.25);
      }
      o.fn?.(h);
    },
  });

const BARK = [0.46, 0.29, 0.15];
const SOIL = [0.09, 0.05, 0.02];
/** what breaks out of the floor: (x, z, width) in one spot, or (x, z, width, angle, length) in a row */
const comesUp =
  (name, c, d, size, step) =>
  (x, z, w = 1, ang, len, gap) => {
    if (ang === undefined) return fx.art(name, x, 0, z, c, size * (0.55 + w * 0.45), 0, d, chance(0.5));
    fx.row(name, x, z, ang, len, Math.round(len / (gap || step)), c, size * (0.55 + w * 0.45), d, 0.012, w * 0.6);
  };
export const rock = comesUp('spike', DUST, [0.1, 0.06, 0.07], 1.15, 2);
export const spray = comesUp('gush', AQ, deep(AQ), 0.95, 2.4);
export const root = comesUp('thorns', BARK, SOIL, 1.2, 1.7);
export const ice = comesUp('icespike', IC, deep(IC), 1.15, 2.2);
export const pyre = comesUp('blaze', FI, deep(FI), 1.05, 2.2);
export const gild = comesUp('blaze', GO, deep(GO), 1.05, 2.4);

/** circle strike that something falls onto, or bursts out of */
export const spot = (e, x, z, r, o = {}) =>
  hazard({
    x,
    z,
    r,
    wait: o.wait || 0,
    delay: o.delay || 0.9,
    dmg: dmgOf(e, o.m || 1),
    from: e,
    draw: o.draw,

    fn: (h) => {
      (
        o.f ||
        ((X, Z, R) => {
          crash(e, X, Z, R, { c: o.c });
        })
      )(h.x, h.z, h.r);
      o.fn?.(h);
    },
  });

/** rows of slow shots with a doorway in them */
export const walls = (e, n, c, o = {}) => {
  const q = mid();
  const a = o.a ?? rand(TAU);
  const s = a + Math.PI / 2;
  const gap = rand(-7, 7);
  for (let w = 0; w < n; w++) {
    for (let i = -7; i <= 7; i++) {
      if (Math.abs(i * 2 - gap * (w % 2 ? -1 : 1)) < 2.4) continue;
      const X = q[0] + Math.sin(s) * i * 2 - Math.sin(a) * 15;
      const Z = q[1] + Math.cos(s) * i * 2 - Math.cos(a) * 15;
      later(0.7 + w * 1.25, () => {
        if (alive(e)) {
          shot(e, {
            x: X,
            z: Z,
            off: 0,
            ang: a,
            sp: o.sp || 8.5,
            life: 3.6,
            c,
            size: 0.6,
            r: 0.42,
            wall: false,
            snd: i ? 'blip' : 'water',
          });
        }
      });
      if (!w) {
        hazard({ shape: 'line', x: X, z: Z, ang: a, len: 8, w: 0.9, delay: 0.7, from: e, fn: () => {} });
      }
    }
  }
};

/** three rings of ground, struck in turn */
export function* quake(e, o = {}) {
  const X = e.x;
  const Z = e.z;
  const n = o.n || 3;
  for (let i = 0; i < n; i++) {
    const r = (o.r0 || 2.2) + i * (o.step || 3.8);
    hazard({
      shape: 'ring',
      x: X,
      z: Z,
      r,
      th: 1.5,
      delay: (o.t || 0.75) + i * (o.gap || 0.42),
      dmg: dmgOf(e, o.m || 1),
      from: e,

      fn: () => {
        fx.shake(0.4);
        audio.play('slam', { x: X, z: Z, v: 0.7, p: 0.8 + i * 0.1 });
        const c = o.c || soul(e);
        fx.ripple(stuff(c).flow, X, Z, r - 1.2, r + 1.5, 0.4, c, deep(c), 1);
        const m = Math.round(r * 1.15) + 4;
        for (let j = 0; j < m; j++) {
          const a = ((j + rand(0.5)) / m) * TAU;
          rock(X + Math.sin(a) * r, Z + Math.cos(a) * r, 1);
        }
      },
    });
  }
  yield* wait(e, (o.t || 0.75) + n * (o.gap || 0.42) + (o.rec ?? 0.5));
}

/** the floor outside a shrinking circle hurts */
export const noose = (e, o = {}) => {
  const q = mid();
  const D = o.d || 9;
  const r = (t) => 15.5 - (15.5 - (o.r || 7.5)) * clamp(Math.min(t / 2.4, (D - t) / 1.2), 0, 1);
  return zone({
    x: q[0],
    z: q[1],
    r: 1,
    dur: D,
    every: 0.4,
    own: 1,
    tick: (z) => {
      eachHero(
        (hero) => hypot(hero.x - z.x, hero.z - z.z) > r(z.t) + 0.2 && hurtHero(hero, dmgOf(e, 0.7), e, { dot: true }),
      );
    },

    draw: (z, k, a) => {
      const R = r(z.t);
      const c = o.c || [0.62, 0.36, 0.2];
      const D = [0.1, 0.03, 0.02];
      // the hedge itself, two rows behind it, and the floor it has taken
      for (let i = 0; i < 3; i++) fx.band(FLOW.thorn, z.x, z.z, R + 0.35 + i * 1.5, 0.6, c, D, a * 2);
      fx.ring(z.x, z.z, R + 3.4, RED, 0.4 * a, 3.2 / (R + 3.4));
      if (z.t - (z.sp || 0) > 0.07) {
        z.sp = z.t;
        const w = rand(TAU);
        const d = R + rand(0.6, 3.5);
        (o.f || root)(z.x + Math.sin(w) * d, z.z + Math.cos(w) * d, 1.1);
      }
    },
  });
};

export { TAU, shockring, clamp, angDiff };

/** an attack of the first form that the second one still knows. Which strength it has is up to e.phase */
export const again = (moves, name, o) => ({ ...moves.find((m) => m.n === name), p: 1, ...o });
