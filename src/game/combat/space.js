// Where things are: who stands inside a circle, an arc or a line, and who is closest.
import { G } from '../../core/state.js';
import { angDiff, angOf, hypot } from '../../core/utils.js';

export const alive = (e) => e && !e.dead && !e.gone;

/**
 * run a foe's test against everyone it could touch. Alone that is the hero; in co-op G.net.heroes also holds the
 * friends, and each of them stands in as G.player for the length of the test
 */
export function eachHero(f) {
  if (!G.net.heroes) return f();
  const me = G.player;
  let r = false;
  for (const h of G.net.heroes) {
    if (h.dead) continue;
    G.player = h;
    r = f() || r;
  }
  G.player = me;
  return r;
}

export const gap = (e, x, z) => {
  let d = hypot(e.x - x, e.z - z) - e.r;
  if (e.limbs) for (const q of e.limbs) d = Math.min(d, hypot(q.x - x, q.z - z) - q.r);
  return d;
};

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
