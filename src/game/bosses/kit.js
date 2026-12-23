// Shared boss building blocks: move picker, phase changes, pose tables, and the big attack shapes every fight
// draws from.
import * as THREE from 'three';
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { C, hazard, eachHero, hurtPlayer, zone, alive, inLine, playerInside } from '../combat.js';
import { rgb, rand, chance, clamp, hypot, angOf, angDiff, weighted, TAU } from '../../core/utils.js';
import {
  DEF,
  RED,
  P,
  dist,
  aimAt,
  turn,
  dmgOf,
  go,
  snd,
  wait,
  strafe,
  done,
  shot,
  shockring,
  spawnFoe,
} from '../foekit.js';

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
    const q = G.arena.randomPoint(r, P(), near);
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
    if (chance(0.7)) {
      const a = rand(TAU);
      fx.burst({
        n: 1,
        x: e.x + Math.sin(a) * 5,
        z: e.z + Math.cos(a) * 5,
        y: 1.5,
        ang: a + Math.PI,
        spread: 0,
        sp: 11,
        up: 0,
        grav: 0,
        drag: 0,
        life: 0.4,
        c,
        kind: 0,
        size: 0.16,
      });
    }
  });
  e.vein = 1;
  go(e, 'roar', 26);
  snd(e, 'roar', 1, 0.8);
  fx.climax(e.x, e.z, 1);
  fx.shake(1);
  fx.punch(2.5);
  fx.wave(e.x, e.z, 14, c, 0.9, 0.14, 1.6);
  fx.light(e.x, 3, e.z, c, 16, 0.7, 5);
  eachHero(() => {
    const p = P();
    const a = angOf(p.x - e.x, p.z - e.z);
    if (dist(e) < 11) {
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

/** jump onto the hero (or o.x, o.z): shadow follows, then locks, then the ground breaks */
export function* leap(e, o = {}) {
  const p = P();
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
  fx.burst({
    n: 14,
    x: e.x,
    z: e.z,
    y: 0.2,
    sp: 6,
    up: 2,
    c: [0.24, 0.21, 0.24],
    kind: 2,
    size: 0.7,
    life: 0.6,
    a: 0.5,
  });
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
  eachHero(() => dist(e) < R + 0.3 && hurtPlayer(dmgOf(e, o.m || 1.3), e));
  o.fn?.(e);
  yield* wait(e, o.rec ?? 0.5);
}

/** the look of something enormous hitting the floor */
export const crash = (e, x, z, r, o = {}) => {
  audio.play('slam', { x, z, v: 1, p: o.p || 0.8 });
  fx.shake(0.75);
  fx.boom(x, z, r, o.c || rgb(e.def.soul), 0.9);
  fx.shards(x, z, 16, { r: r * 0.7, h: 1.6, w: 0.32, c: o.rock || RK, d: 0.9, lean: 0.8 });
  fx.burst({
    n: 18,
    x,
    z,
    y: 0.2,
    rad: r * 0.6,
    sp: 7,
    up: 3,
    c: [0.24, 0.21, 0.24],
    kind: 2,
    size: 0.9,
    life: 0.8,
    a: 0.5,
  });
  fx.scorch(x, z, r * 0.95);
};

/** sustained cone from a mouth. o:{len,half,t,d,c,sweep,m,from:[bone,x,y,z],zone,aff} */
export function* breath(e, o) {
  const dir = o.dir || (chance(0.5) ? 1 : -1);
  const sw = o.sweep || 0;
  go(e, o.wind || 'inhale', 9);
  snd(e, 'charge', 0.8, 0.7);
  yield* wait(e, o.t || 0.9, (k) => {
    if (k < 0.75) turn(e, 5);
    fx.cone(e.x, e.z, o.len, e.yaw, Math.min(3.1, o.half + sw / 2), RED, 0.9, k);
    const m = at(e, ...o.from);
    if (chance(0.8)) {
      const a = rand(TAU);
      fx.burst({
        n: 1,
        x: m[0] + Math.sin(a) * 2,
        z: m[2] + Math.cos(a) * 2,
        y: m[1],
        ang: a + Math.PI,
        spread: 0,
        sp: 6,
        up: 0,
        grav: 0,
        drag: 0,
        life: 0.32,
        c: o.c,
        kind: 0,
        size: 0.16,
      });
    }
    fx.glow(m[0], m[1], m[2], 1 + k * 1.5, o.c, k);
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
    n += e.dt;
    if (n > 0.03) {
      n = 0;
      const m = at(e, ...o.from);
      const L = o.len;
      for (let i = 0; i < 4; i++) {
        const a = e.yaw + rand(-o.half, o.half) * 0.85;
        const sp = rand(0.7, 1.15) * L * 1.7;
        fx.burst({
          n: 1,
          x: m[0],
          z: m[2],
          y: m[1] * rand(0.7, 1),
          ang: a,
          spread: 0.05,
          sp,
          up: -m[1] * 1.6,
          grav: 0,
          drag: 0.4,
          life: rand(0.45, 0.62),
          c: o.c,
          kind: i ? 0 : 2,
          size: rand(0.5, 1.1),
          a: 0.9,
        });
      }
      fx.glow(m[0], m[1], m[2], 1.8, o.c, 1.2);
    }
    const q = o.len * 0.5;
    fx.lamp(e.x + Math.sin(e.yaw) * q, 1.5, e.z + Math.cos(e.yaw) * q, o.c, 9, 2.4);
    eachHero(() => {
      if (playerInside(s) && hurtPlayer(dmgOf(e, o.m || 0.9), e) && o.aff) G.afflict?.(o.aff, 3, e);
    });
    if (o.zone && (zt += e.dt) > 0.22) {
      zt = 0;
      const d = rand(4, o.len - 1);
      const a = e.yaw + rand(-0.3, 0.3) * o.half;
      const x = e.x + Math.sin(a) * d;
      const z = e.z + Math.cos(a) * d;
      if (G.arena.sdf(x, z) < 0) {
        zone({ x, z, r: o.zr || 1.2, dur: o.zone, every: 0.35, own: 1, dmg: dmgOf(e, 0.5), from: e, c: o.c });
      }
    }
    yield;
  }
  yield* wait(e, o.rec ?? 0.7);
}

/** rotating beams from the caster, with a full telegraph before they burn. o.from: bone the light leaves from */
export function* spinBeams(e, o) {
  let a = o.a ?? aimAt(e) + Math.PI / o.n;
  const L = (i) => (o.lens?.[i] || 1) * o.L;
  const hit = () =>
    eachHero(() => {
      const p = P();
      for (let i = 0; i < o.n; i++) {
        if (inLine({ x: p.x, z: p.z, r: 0.25 }, e.x, e.z, a + (i / o.n) * TAU, L(i), o.w)) {
          return hurtPlayer(dmgOf(e, o.m || 1), e);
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
      fx.beam(m[0], m[1], m[2], e.x + s * l, 0.7, e.z + c * l, o.w * 1.25, o.c, 1.2);
      fx.beam(m[0], m[1], m[2], e.x + s * l, 0.7, e.z + c * l, o.w * 0.4, C.white, 1.3);
      if (i < 2) fx.lamp(e.x + s * 5, 1, e.z + c * 5, o.c, 7, 1.4);
      if (chance(0.4)) {
        const d = rand(l);
        fx.burst({ n: 1, x: e.x + s * d, z: e.z + c * d, y: 0.4, c: o.c, sp: 2, up: 4, life: 0.4 });
      }
    }
    hit();
    yield;
  }
  e.spinA = 0;
  yield* wait(e, o.rec ?? 0.6);
}

/** one danger lane across the floor; f(i, x, z) draws what comes up at each step */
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
      const n = Math.round(len / (o.step || 2));
      for (let i = 0; i < n; i++) {
        (o.f || rock)(h.x + Math.sin(ang) * (i + 0.5) * (len / n), h.z + Math.cos(ang) * (i + 0.5) * (len / n), w);
      }
      if (!o.quiet) {
        audio.play(o.snd || 'slam', { v: 0.6, x: h.x, z: h.z });
        fx.shake(0.25);
      }
      o.fn?.(h);
    },
  });

export const rock = (x, z, w) => fx.shards(x, z, 3, { r: w * 0.7, h: 1.8, w: 0.3, c: RK, d: 0.7, lean: 0.35, fill: 1 });

export const spray = (x, z, w) => {
  fx.shards(x, z, 2, { r: w * 0.6, h: 1.9, w: 0.36, c: C.tide, d: 0.5, lean: 0.5 });
  fx.burst({ n: 3, x, z, y: 0.2, c: AQ, sp: 3, up: 7, life: 0.6 });
};

export const root = (x, z, w) => {
  fx.shards(x, z, 5, { r: w * 0.5, h: 2.3, w: 0.24, c: [0.28, 0.2, 0.13], d: 0.8, lean: 0.25, fill: 1 });
};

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
        fx.wave(X, Z, r + 1.5, o.c || RED, 0.35, 0.3);
        const m = Math.round(r * 1.8) + 5;
        for (let j = 0; j < m; j++) {
          const a = (j / m) * TAU;
          fx.shards(X + Math.sin(a) * r, Z + Math.cos(a) * r, 2, {
            r: 0.6,
            h: 1.4,
            w: 0.3,
            c: o.rock || RK,
            d: 0.6,
            lean: 0.4,
          });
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
      eachHero(() => hypot(P().x - z.x, P().z - z.z) > r(z.t) + 0.2 && hurtPlayer(dmgOf(e, 0.7), e, { dot: true }));
    },

    draw: (z, k, a) => {
      const R = r(z.t);
      const c = o.c || RED;
      fx.ring(z.x, z.z, R + 0.25, c, 1.3 * a, 0.5 / R);
      for (let i = 0; i < 3; i++) {
        fx.ring(z.x, z.z, R + 1.6 + i * 1.7, RED, 0.45 * a, 1.5 / (R + 1.6 + i * 1.7));
      }
      if (z.t - (z.sp || 0) > 0.05) {
        z.sp = z.t;
        for (let i = 0; i < 2; i++) {
          const w = rand(TAU);
          const d = R + rand(0.3, 3.5);
          (o.f || root)(z.x + Math.sin(w) * d, z.z + Math.cos(w) * d, 1);
        }
      }
    },
  });
};

export { TAU, shockring, clamp, angDiff };
