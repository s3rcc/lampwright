// Finding the way to somebody, keeping a distance, and waiting. Whoever a foe is dealing with is in e.target: the hero,
// or a friend in co-op. Never use G.player in what a foe does.
import { go } from './poses.js';
import { brace } from '../combat/poise.js';
import { G } from '../../core/state.js';
import { chance, hypot, angOf, angTo, angDiff } from '../../core/utils.js';

// Whoever a foe is dealing with is in e.target: the hero, or a friend in co-op. Never use G.player in what a foe does.
export const dist = (e, hero = e.target) => hypot(hero.x - e.x, hero.z - e.z);

export const aimAt = (e, lead = 0, hero = e.target) =>
  angOf(hero.x + hero.vx * lead - e.x, hero.z + hero.vz * lead - e.z);

export const turn = (e, k = 6, lead = 0) => {
  e.yaw = angTo(e.yaw, aimAt(e, lead), k * e.dt);
};

export const fwd = (e, d, side = 0) => ({
  x: e.x + Math.sin(e.yaw) * d + Math.cos(e.yaw) * side,
  z: e.z + Math.cos(e.yaw) * d - Math.sin(e.yaw) * side,
});

// ------------------------------------------------------------ steering
export function move(e, ang, sp) {
  e.mvx = Math.sin(ang) * sp;
  e.mvz = Math.cos(ang) * sp;
}

/** heading that slides around pillars instead of pushing into them */
export function steer(e, ang) {
  const A = G.arena;
  const q = e.r + 1.1;
  const gy = e.fly ? 9 : e.gy;
  if (!e.fly && !e.boss && Math.abs(angDiff(ang, aimAt(e))) < 0.9) {
    if (!(e.pathT > G.time)) {
      e.pathT = G.time + 0.22 + (e.uid % 5) * 0.02;
      e.pathed = !A.walkable(e.x, e.z, e.target.x, e.target.z, e.gy ?? 0, e.r * 0.7);
    }
    if (e.pathed) {
      A.flow(e.target.x, e.target.z);
      const h = A.heading(e.x, e.z);
      if (h !== null) return h;
    }
  }
  for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
    if (!A.blocked(e.x + Math.sin(ang + o) * q, e.z + Math.cos(ang + o) * q, e.r * 0.6, gy)) return ang + o;
  }
  return ang;
}

/** f draws something meanwhile. In somebody whose turn it is to attack, that is a wind-up; without f it is a rest */
export function* wait(e, t, f) {
  const winding = !!f && e.tok;
  let k = 0;
  while (k < t) {
    k += e.dt;
    if (winding) brace(e);
    f?.(Math.min(1, k / t));
    yield;
  }
  if (winding) e.firm = false;
}

export function* approach(e, r, max = 3, sp = 1) {
  let k = 0;
  go(e, null);
  while (dist(e) > r && k < max) {
    k += e.dt;
    turn(e, 7);
    move(e, steer(e, aimAt(e)), e.def.sp * sp);
    yield;
  }
}

export function* strafe(e, t, near = 4, far = 7) {
  let k = 0;
  const s = chance(0.5) ? 1 : -1;
  go(e, null);
  while (k < t) {
    k += e.dt;
    const d = dist(e);
    const a = aimAt(e);
    turn(e, 7);
    move(
      e,
      steer(e, d < near ? a + Math.PI - s * 0.5 : d > far ? a + s * 0.3 : a + s * 1.45),
      e.def.sp * (d < near ? 0.9 : 0.6),
    );
    yield;
  }
}
