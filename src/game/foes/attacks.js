// The building blocks of attacks. A foe's plan (def.ai) strings them together with yield*.
import { go } from './poses.js';
import * as THREE from 'three';
import { G } from '../../core/state.js';
import { fx, warnWith } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { C } from '../combat/colors.js';
import { hurtHero } from '../combat/blows.js';
import { brace } from '../combat/poise.js';
import { drawShape, heroInside, zone } from '../combat/hazards.js';
import { eachHero } from '../combat/space.js';
import { shoot } from '../combat/projectiles.js';
import { rgb, rand, chance, hypot, angOf, angDiff, TAU } from '../../core/utils.js';
import { stuff, soul, flying, gash, smash, vanish, level } from '../bosses/ink.js';
import { strafe, turn, move, wait, dist } from './steering.js';

export const v3 = new THREE.Vector3();

export const RED = C.enemy;

warnWith(RED);

export const dmgOf = (e, m = 1) => e.def.dmg * m * e.dm;

export const snd = (e, n, v = 0.6, p = 1) => audio.play(n, { x: e.x, z: e.z, v, p });

/** wait for an attack slot, so a crowd takes turns instead of piling on */
export function* token(e, near = 3.5, far = 6.5) {
  while (G.atk >= (G.maxAtk || 4)) yield* strafe(e, rand(0.35, 0.7), near, far);
  e.tok = true;
  brace(e);
  G.atk++;
}

/** does it use its trick this time? A foe that knows none draws no random number, so its fights stay as they were */
export const tricky = (e) => e.sharp && chance(0.5);

export function done(e) {
  e.firm = false;
  if (e.tok) {
    e.tok = false;
    G.atk--;
  }
  go(e, null);
}

// ------------------------------------------------------------ attack building blocks
export const glint = (e, h) => {
  const y = h ?? e.h * 0.8;
  fx.glow(e.x + Math.sin(e.yaw) * e.r, y, e.z + Math.cos(e.yaw) * e.r, 1.5, C.white, 1.5, 9);
};

function place(s, e, o) {
  s.ang = e.yaw + (o.da || 0);
  s.x = e.x + Math.sin(e.yaw) * (o.off || 0);
  s.z = e.z + Math.cos(e.yaw) * (o.off || 0);
}

/** telegraphed melee: o{shape,r,half,len,w,off,t,m,wind,hit,rec,lunge,track,tr,fn(shape, did it hurt anybody),snd,keep,
 * touch(hero) instead of hurting them; true if it did something} */
export function* strike(e, o) {
  const s = {
    own: 1,
    shape: o.shape || 'cone',
    c: o.c || RED,
    r: o.r,
    half: o.half ?? 0.9,
    len: o.len,
    w: o.w,
    th: o.th,
  };
  const T = o.t;
  const great = e.boss || e.mini;
  const touch = o.touch || ((hero) => hurtHero(hero, dmgOf(e, o.m), e));
  let k = 0;
  let g = false;
  go(e, o.wind || 'wind', 11);
  while (k < T) {
    k += e.dt;
    brace(e);
    if (k < T * (o.track ?? 0.65)) turn(e, o.tr ?? 6);
    place(s, e, o);
    drawShape(s, Math.min(1, k / T));
    if (o.back) move(e, e.yaw + Math.PI, o.back);
    if (!g && k > T - 0.13) {
      g = true;
      glint(e);
      snd(e, 'blip', 0.35, 1.3);
    }
    yield;
  }
  go(e, o.hit || 'hit', 42);
  if (o.lunge) {
    e.kx += Math.sin(e.yaw) * o.lunge;
    e.kz += Math.cos(e.yaw) * o.lunge;
  }
  place(s, e, o);
  const hit = eachHero((hero) => heroInside(hero, s) && touch(hero));
  snd(e, o.snd || 'swing2', 0.6);
  if (great && o.noSlash) {
    // it draws its own
  } else if (great && s.shape === 'cone') {
    gash(e, s.x, s.z, s.ang, s.r, o.dir || 1, o.hue, o.art);
  } else if (great && s.shape === 'circle') {
    smash(s.x, s.z, s.r, o.hue || soul(e));
  } else if (great && s.shape === 'line') {
    const c = o.hue || soul(e);
    fx.art(o.art || 'lance', s.x, 1, s.z, c, s.len, s.ang, stuff(c).deep);
  } else if (s.shape === 'cone' && !o.noSlash) {
    fx.slash({
      x: s.x,
      z: s.z,
      y: Math.min(1.4, e.h * 0.55),
      ang: s.ang,
      arc: s.half * 2,
      r0: s.r * 0.25,
      r1: s.r,
      c: s.c,
      d: 0.24,
      dir: o.dir || 1,
      follow: e,
    });
  } else if (s.shape === 'circle') {
    fx.boom(s.x, s.z, s.r, s.c, 0.5);
    fx.shards(s.x, s.z, 6, { r: s.r * 0.6, h: 0.7, w: 0.2, c: [0.25, 0.2, 0.22], d: 0.55, lean: 0.8 });
  }
  o.fn?.(s, hit);
  e.firm = false;
  yield* wait(e, o.rec ?? 0.35);
}

/** telegraphed charge along a line: o{t,len,v,w,m,wall(stun s),wind,run,draw,touch as in strike} */
export function* rush(e, o) {
  const T = o.t;
  const touch = o.touch || ((hero) => hurtHero(hero, dmgOf(e, o.m), e));
  let k = 0;
  go(e, o.wind || 'wind', 11);
  while (k < T) {
    k += e.dt;
    brace(e);
    if (k < T * (o.track ?? 0.75)) turn(e, o.tr ?? 7, o.lead || 0);
    fx.line(e.x, e.z, e.yaw, o.len, o.w || e.r + 0.3, RED, 0.95, Math.min(1, k / T));
    yield;
  }
  glint(e);
  snd(e, o.snd || 'dash', 0.7, 0.8);
  go(e, o.run || 'hit', 30);
  let d = 0;
  let hit = false;
  const s = Math.sin(e.yaw);
  const c = Math.cos(e.yaw);
  const stop = o.stop ? Math.min(o.len, dist(e) + o.stop) : o.len;
  while (d < stop) {
    const q = o.v * e.dt;
    d += q;
    e.x += s * q;
    e.z += c * q;
    if (!hit) hit = eachHero((hero) => dist(e, hero) < e.r + 0.75 && touch(hero));
    fx.burst({
      n: 1,
      x: e.x,
      z: e.z,
      y: 0.2,
      sp: 2,
      up: 1,
      c: [0.2, 0.17, 0.2],
      kind: 2,
      size: 0.4,
      life: 0.4,
      a: 0.4,
    });
    o.draw?.(e);
    if (G.arena.collide(e, e.r) && !G.crush?.(e)) {
      if (o.wall) {
        snd(e, 'slam', 0.7);
        fx.shake(0.3);
        fx.wave(e.x, e.z, 2, C.armor, 0.3);
        e.stun = o.wall;
      }
      break;
    }
    yield;
  }
  o.end?.(e);
  e.firm = false;
  yield* wait(e, o.rec ?? 0.35);
}

export function shot(e, o) {
  const h = o.off ?? e.r + 0.3;
  snd(e, o.snd || 'fire', 0.45, o.p || 1);
  if (e.boss || e.mini) {
    o = {
      style: 'art',
      draw: flying(o.c || soul(e), o.size || 0.4, o.art),
      ...o,
      ...(o.style === 'blade' && { style: 'art' }),
    };
  }
  return shoot({
    own: 1,
    from: e,
    gy: e.gy,
    x: e.x + Math.sin(o.ang) * h,
    z: e.z + Math.cos(o.ang) * h,
    r: 0.28,
    life: 3,
    c: RED,
    dmg: dmgOf(e, o.m),
    sp: 9,
    size: 0.4,
    ...o,
  });
}

/** expanding ring on the floor; dash through it. gap = {ang, half} leaves a safe door */
export function shockring(x, z, o) {
  const c = o.c || RED;
  const th = o.th || 0.45;
  const pix = (o.from?.boss || o.from?.mini) && level() ? stuff(c) : null;
  return zone({
    x,
    z,
    r: o.r0 || 0.5,
    dur: 9,
    every: 99,
    own: 1,

    move: (q, d) => {
      q.r += (o.v || 8) * d;
      if (q.r > (o.r1 || 9)) q.kill = true;
      eachHero((p) => {
        const dd = hypot(p.x - x, p.z - z);
        if (
          !q.hit?.has(p) &&
          Math.abs(dd - q.r) < th + 0.2 &&
          !(o.gap && Math.abs(angDiff(o.gap.ang, angOf(p.x - x, p.z - z))) < o.gap.half) &&
          hurtHero(p, o.dmg, o.from)
        ) {
          (q.hit ||= new Set()).add(p);
        }
      });
    },

    draw: (q) => {
      const a = Math.min(1, ((o.r1 || 9) - q.r) / 1.5 + 0.2);
      const t = Math.min(0.5, (th * 2) / q.r);
      if (pix) {
        fx.band(o.flow ?? pix.flow, x, z, q.r, th, c, pix.deep, a * 2, o.gap?.half, o.gap?.ang);
        if (o.gap || !chance(0.3)) return;
        const w = rand(TAU);
        return void fx.art('puff', x + Math.sin(w) * q.r, 0, z + Math.cos(w) * q.r, c, 0.4, 0, pix.deep, false, 0.5);
      }
      if (o.gap) {
        fx.gapRing(x, z, q.r + th, c, 1.5 * a, t, o.gap.half, o.gap.ang);
      } else {
        fx.ring(x, z, q.r + th, c, 1.5 * a, t);
      }
      if (chance(0.5)) {
        const w = rand(TAU);
        fx.burst({
          n: 1,
          x: x + Math.sin(w) * q.r,
          z: z + Math.cos(w) * q.r,
          y: 0.1,
          c,
          sp: 0.6,
          up: 4,
          life: 0.35,
          size: 0.08,
        });
      }
    },
  });
}

export function* blink(e, x, z, t = 0.22) {
  snd(e, 'dash', 0.5, 1.4);
  const great = e.boss || e.mini;
  if (great) vanish(e);
  else fx.burst({ n: 14, x: e.x, z: e.z, y: 1, c: rgb(e.def.soul), sp: 4, kind: 0, size: 0.16 });
  e.ghost = true;
  let k = 0;
  while (k < t) {
    k += e.dt;
    e.fadeV = k / t;
    yield;
  }
  e.x = x;
  e.z = z;
  e.gy = e.vy = fx.H(x, z);
  if (!e.free) G.arena.collide(e, Math.min(e.r, 1.4));
  if (great) vanish(e);
  else fx.wave(e.x, e.z, 1.8, rgb(e.def.soul), 0.25);
  k = 0;
  while (k < t) {
    k += e.dt;
    e.fadeV = 1 - k / t;
    yield;
  }
  e.fadeV = 0;
  e.ghost = false;
}
