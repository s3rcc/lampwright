// Something besides the heroes that foes may go for: the ferry of an escort. To a foe it looks like a hero who never
// dodges: a few points { x, z, r, vx, vz } on it, which blows and shots can touch. Only foes that are out for it do it
// any harm, so a shot meant for a hero does not break the hull they stand on. The host decides; a guest has none.
import { G } from '../../core/state.js';
import { hypot } from '../../core/utils.js';

const DRAWN = 3; // seconds a foe that has been struck goes for a hero instead
const nothing = { points: [], struck: null };
let ward = nothing;

/** n points to go for. struck(damage, foe): what a blow does; true if it did something */
export function setWard(n, struck) {
  const point = () => ({
    planks: true, // and no hero: `ward` is a protection some of them have
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    yaw: 0, // some foes come up behind whoever they are after
    aim: 0,
    gy: 0,
    r: 1.7,
    inv: 0,
    dead: false,
    dashT: 0,
    nearMiss() {},
  });
  ward = { points: Array.from({ length: n }, point), struck };
  return ward.points;
}

export const clearWard = () => {
  ward = nothing;
};

export const wardPoints = () => ward.points;

/** is this foe after the ward right now? e.boards: it came for it */
export const isAfterWard = (e) => !!e?.boards && !!ward.struck && !(G.time - (e.lastHit ?? -9) < DRAWN);

/** the part of it this foe goes for, or null */
export function wardFor(e) {
  if (!isAfterWard(e)) return null;
  let best = null;
  let least = 1e9;
  for (const q of ward.points) {
    const d = hypot(q.x - e.x, q.z - e.z);
    if (d < least) [best, least] = [q, d];
  }
  return best;
}

export const hurtWard = (damage, from) => (isAfterWard(from) ? !!ward.struck(damage, from) : false);
