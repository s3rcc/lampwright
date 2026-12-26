// The course of the Last Ferry (game/run/voyage.js) in plain geometry: a point for every metre, and how far things are
// from it. Seen from the camera it leads from the bottom of the screen to the top. What lies round it is in under.js.
import { angDiff, clamp, hypot, lerp } from '../core/utils.js';

/** half the size of the ferry, and how high its deck lies: a step anybody can climb (STEP in field.js) */
export const FERRY = { hx: 1.75, hz: 3.9, deck: 0.5 };

export const UP = -Math.PI * 0.75; // the way on, away from the camera
export const KEEP = 2.9; // metres to both sides of its course in which nothing stands
const BEND = 0.085; // radians a metre: what a ferry this long can follow in a cave
const CORNER = 0.13; // and where masons have cut the corner for it
const SWING = 0.95; // how far a cave may turn it aside

/** goal(s): the heading it wants at this metre; bend: how fast it may turn */
function follow(long, bend, goal) {
  const pts = [];
  let [x, z, a] = [0, 0, goal(0)];
  for (let s = 0; s <= long; s++) {
    pts.push({ x, z, a });
    a += clamp(angDiff(a, goal(s)), -bend, bend);
    x += Math.sin(a);
    z += Math.cos(a);
  }
  // its middle in the middle of the map
  const [mx, mz] = [x / 2, z / 2];
  for (const q of pts) {
    q.x -= mx;
    q.z -= mz;
  }
  return pts;
}

/** a course that water has found for itself. p: the plan in mapgen.js */
export function winding(p, long) {
  let [goal, next] = [UP, 12];
  return follow(long, BEND, (s) => {
    if (s >= next) {
      goal = UP + p.R(-SWING, SWING);
      next = s + p.R(9, 17);
    }
    return s > long - 16 ? UP : goal; // straight into the lock
  });
}

/** a course that was dug: straight lines along the grid, and a right angle at each of these metres */
export function squared(p, long, turns) {
  const first = p.has(0.5) ? 1 : -1;
  const half = Math.PI / 4 / CORNER; // the turn is made half before the corner and half after it
  return follow(long, CORNER, (s) => {
    const n = turns.filter((t) => s >= t - half).length;
    return UP + first * (n % 2 ? -1 : 1) * (Math.PI / 4);
  });
}

/** does the course run along the grid here? */
export const isStraight = (q) => Math.min(...[1, -1].map((k) => Math.abs(angDiff(q.a, UP + (k * Math.PI) / 4)))) < 0.02;

/** a place on the course, s metres from its beginning */
export function along(path, s) {
  const t = clamp(s, 0, path.length - 1.001);
  const i = Math.floor(t);
  const [a, b, k] = [path[i], path[i + 1], t - i];
  return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k), a: a.a + angDiff(a.a, b.a) * k };
}

/** how far this point is from the course, and beside which metre of it */
export function besides(path, x, z) {
  let best = 0;
  let least = 1e9;
  const look = (i) => {
    const d = hypot(path[i].x - x, path[i].z - z);
    if (d < least) [best, least] = [i, d];
  };
  for (let i = 0; i < path.length; i += 4) look(i);
  const mid = best;
  for (let i = Math.max(0, mid - 3); i <= Math.min(path.length - 1, mid + 3); i++) look(i);
  return { s: best, d: least };
}

/** how much water stands here, 0 to 1 */
export const wetAt = (path, x, z) => clamp((KEEP + 0.5 - besides(path, x, z).d) / 1.1, 0, 1);

/** the point d metres to the side of the course and on metres ahead; positive is starboard */
export const aside = (q, d, on = 0) => ({
  x: q.x - Math.cos(q.a) * d + Math.sin(q.a) * on,
  z: q.z + Math.sin(q.a) * d + Math.cos(q.a) * on,
});
