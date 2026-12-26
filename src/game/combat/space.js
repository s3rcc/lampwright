// Where things are: who stands inside a circle, an arc or a line, and who is closest.
import { G } from '../../core/state.js';
import { angDiff, angOf, hypot } from '../../core/utils.js';
import { wardPoints } from './ward.js';

export const alive = (e) => e && !e.dead && !e.gone;

/**
 * asks f(hero) of everyone a foe could touch: alone that is the hero, in co-op the friends too, and what they guard
 * (ward.js). True if any answer was.
 * f must use the hero it is given: G.player is only ever the one at this screen
 */
export function eachHero(f) {
  let any = false;
  if (!G.net.heroes) {
    any = f(G.player);
  } else {
    for (const hero of G.net.heroes) {
      if (!hero.dead) any = f(hero) || any;
    }
  }
  for (const point of wardPoints()) any = f(point) || any;
  return any;
}

export const gap = (e, x, z) => {
  let d = hypot(e.x - x, e.z - z) - e.r;
  if (e.limbs) for (const q of e.limbs) d = Math.min(d, hypot(q.x - x, q.z - z) - q.r);
  return d;
};

/** the closest thing to strike of a foe: its body, or for the giants a limb on the floor. All of them have x, z and r */
export function closestPart(e, x, z) {
  let best = e;
  let least = hypot(e.x - x, e.z - z) - e.r;
  for (const q of e.limbs || []) {
    const d = hypot(q.x - x, q.z - z) - q.r;
    if (d < least) [best, least] = [q, d];
  }
  return best;
}

export function eachIn(x, z, r, f) {
  const E = G.enemies;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    if (e.dead || e.ghost) continue;
    const d = gap(e, x, z) + e.r;
    if (d < r + e.r) f(e, d);
  }
}

export function nearest(x, z, r, not) {
  let b = null;
  let bd = r;
  for (const e of G.enemies) {
    if (!e.dead && !e.ghost && e !== not && !(not instanceof Set && not.has(e))) {
      const d = gap(e, x, z);
      if (d < bd) {
        bd = d;
        b = e;
      }
    }
  }
  return b;
}

export function inArc(e, x, z, ang, arc, r) {
  const dx = e.x - x;
  const dz = e.z - z;
  const d = hypot(dx, dz);
  if (d > r + e.r) return false;
  if (d < e.r + 0.7) return true;
  return Math.abs(angDiff(ang, angOf(dx, dz))) < arc / 2 + Math.atan2(e.r, d);
}

export function inLine(e, x, z, ang, len, w) {
  const dx = e.x - x;
  const dz = e.z - z;
  const s = Math.sin(ang);
  const c = Math.cos(ang);
  const f = dx * s + dz * c;
  const l = Math.abs(dx * c - dz * s);
  return f > -e.r && f < len + e.r && l < w + e.r;
}
