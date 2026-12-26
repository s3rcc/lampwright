// What thralls decide, as sums: whom they go for, where they walk beside their hero, how many may stand. Values go in,
// values come out, and nothing is drawn or changed, so a test can ask it whatever it likes. thralls.js carries it out.
import { gap } from '../combat/space.js';
import { angDiff, angOf, clamp } from '../../core/utils.js';

/** @typedef {import('../types.js').Thrall} Thrall */

/** never more than this at once, whatever adds to them: more is noise, and too much for a slow computer */
export const CROWD = 14;
/** a thrall forgets a foe that is further than this from its hero */
export const LEASH = 13;
/** and is fetched when it is left behind this far */
export const LOST = 17;

const GROWTH = 0.25; // how much stronger each feeding makes a kind that grows
const FULL = 3; // how often it can be fed
const FURY = 1.5; // how much harder a wild one strikes

/** a foe a thrall may go for. ghost: still appearing */
const open = (foe) => !!foe && !foe.dead && !foe.gone && !foe.ghost;

/**
 * Whom to go for: the foe the hero struck last, or else the closest one. Foes far from the hero are left alone, so
 * nobody wanders off.
 * @param {{x: number, z: number}} from where the thrall stands
 * @param {{x: number, z: number}} hero
 * @param {import('../types.js').Foe[]} foes
 * @param {import('../types.js').Foe|null} [marked] the one the hero points out
 */
export function quarryOf(from, hero, foes, marked) {
  const near = (foe) => gap(foe, hero.x, hero.z) < LEASH;
  if (open(marked) && near(marked)) return marked;
  let best = null;
  let least = Infinity;
  for (const foe of foes) {
    if (!open(foe) || !near(foe)) continue;
    const d = gap(foe, from.x, from.z);
    if (d < least) {
      least = d;
      best = foe;
    }
  }
  return best;
}

/** the i-th of n places in a half circle behind the hero */
export function placeOf(i, n, hero, far = 2) {
  const spread = Math.min(2.4, 0.8 * (n - 1));
  const a = hero.yaw + Math.PI + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0);
  const d = far + (i % 2) * 0.5;
  return { x: hero.x + Math.sin(a) * d, z: hero.z + Math.cos(a) * d };
}

/** thralls of a kind that may stand at once. Extra ones, which a move calls for a short time, are not counted */
export const capOf = (kind, st) => kind.cap + (kind.grows ? 0 : st.f_more || 0);

/** @param {Thrall[]} list */
export const counted = (list) => list.filter((t) => !t.extra && t.phase !== 'fall');

/** how long a candle lasts in the hands of this hero */
export const waxOf = (kind, st) => kind.wax * (1 + (st.f_wax || 0));

/** the one whose candle is lowest, or null */
export const lowest = (list) => list.reduce((a, t) => (!a || t.wax < a.wax ? t : a), null);

/** what a blow of it does before the hero's own gifts */
export const strengthOfThrall = (t) =>
  t.def.dmg * (1 + GROWTH * (t.fed || 0)) * (t.wildTime > 0 ? FURY : 1);

/** fed once more, if it is of a kind that grows */
export const fedOnce = (t) => (t.def.grows ? Math.min(FULL, (t.fed || 0) + 1) : 0);

/** how fast its time runs. swiftTime, wildTime: countdowns while it hurries */
export const paceOfThrall = (t, st) => (1 + (st.f_brisk || 0)) * (t.swiftTime > 0 || t.wildTime > 0 ? 1.6 : 1);

/** where the i-th of n goes that answer one call: side by side, across the way their hero looks */
export function rankOf(i, n, at, yaw) {
  const o = (i - (n - 1) / 2) * 1.1;
  return { x: at.x + Math.cos(yaw) * o, z: at.z - Math.sin(yaw) * o };
}

/** where a leaping thrall is, k from 0 to 1: on the floor, and how high above it */
export function leapAt(leap, k) {
  const q = clamp(k, 0, 1);
  return {
    x: leap.x0 + (leap.x - leap.x0) * q,
    z: leap.z0 + (leap.z - leap.z0) * q,
    y: Math.sin(q * Math.PI) * leap.high,
  };
}

/** turns towards something, no faster than it can */
export const turned = (yaw, x, z, most) => yaw + clamp(angDiff(yaw, angOf(x, z)), -most, most);
