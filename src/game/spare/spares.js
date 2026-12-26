// What fits into the second hand, and the sums about it. An entry has
//   id, icon, name, d, c (its colour), most (how much is in it), costs (what an Attack and a Special take),
//   moves (range, attack(p, n), special(p)); and what is worn also hull, burns, r, tall, speed, stacks (where it
//   smokes, seen from its feet), dash and blast.
// `most` and `costs` are blows, or for something that burns seconds of fuel.
import { PILGRIM } from './pilgrim.js';
import { STYLITE } from './stylite.js';
import { VOTIVES } from './votives.js';

/** ids go into saves and to friends: they never change. Their order is the one the Saint draws by */
export const SPARES = Object.fromEntries([...VOTIVES, PILGRIM, STYLITE].map((s) => [s.id, s]));

export const isWorn = (def) => !!def?.hull;

const HERO = 2.2;
/** how tall somebody stands, a friend as well: what hangs over a head has to clear an engine */
export const tallOf = (who) => SPARES[who.held || (who.spare?.out && who.spare.id)]?.tall || HERO;

/**
 * one that has never been used, folded away
 * @returns {import('../types.js').Spare}
 */
export const fresh = (def) => ({ id: def.id, left: def.most, hull: def.hull || 0, out: false, def });

/** what a save says about it; anything that makes no sense is nothing */
export function kept(saved) {
  const def = saved && Object.hasOwn(SPARES, saved.id) ? SPARES[saved.id] : null;
  if (!def) return null;
  const within = (v, most) => (Number.isFinite(v) ? Math.min(v, most) : most);
  const spare = { ...fresh(def), left: within(saved.left, def.most), hull: within(saved.hull, def.hull || 0) };
  return isUsedUp(spare) ? null : spare;
}

/** what is written into a save */
export const toKeep = (spare) => (spare ? { id: spare.id, left: spare.left, hull: spare.hull } : null);

export const isUsedUp = (spare) => spare.left <= 0 || (isWorn(spare.def) && spare.hull <= 0);

/** how much is left, 0 to 1 */
export const shareOf = (spare) => Math.max(0, spare.left / spare.def.most);

/** how much is left, to be read: a clock for what burns, else how many blows. A second or blow that has begun counts */
export function countOf(spare) {
  const n = Math.max(0, Math.ceil(spare.left));
  return spare.def.burns ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : `${n}`;
}

/** after a blow that cost so much */
export const after = (left, cost) => Math.max(0, left - cost);
