// The light of a Vigil in plain sums: how fast the lamp drinks its oil, how far it shines, what a foe is worth to it,
// and what the dark does to whoever has left it. Nothing is drawn here and nobody is hurt.
import { clamp, lerp } from '../../core/utils.js';

export const FULL = 100;
/** from here on the lamp warns: its flame turns red, and so does its display */
export const LOW = 30;
/** metres the light reaches with no oil at all, and with all of it. It never goes out */
export const REACH = [3.5, 12];
/** oil a second, watch by watch */
export const BURN = [1.65, 1.75, 1.85];
/** oil in one wave, however many foes it has, and in every quarter of a guardian's life */
export const WAVE = 20;
export const QUARTER = 15;
/** seconds somebody may stay in the dark, and how much faster they catch their breath in the light */
export const GRACE = 1.5;
const BREATH = 3;
/** then the dark bites: life lost, and seconds between two bites */
export const BITE = { life: 2, every: 0.5 };

export const reachOf = (oil) => lerp(REACH[0], REACH[1], clamp(oil / FULL, 0, 1));

/** what is left of the oil. night: burn of the difficulty (DIFF) */
export const burnt = (oil, watch, night, dt) => Math.max(0, oil - BURN[clamp(watch, 1, BURN.length) - 1] * night * dt);

export const fed = (oil, more) => Math.min(FULL, oil + more);

/** the oil in one foe of a wave: its share of what the whole wave is worth */
export const oilIn = (mine, all) => (all > 0 ? (WAVE * mine) / all : 0);

/** quarters of its life a guardian has lost */
export const quartersLost = (hp, maxHp) => Math.floor(4 * (1 - clamp(hp / maxHp, 0, 1)) + 1e-6);

/** seconds in the dark, one step later */
export const strayedFor = (time, dark, dt) => (dark ? time + dt : Math.max(0, Math.min(time, GRACE) - dt * BREATH));

/** how many bites fall between these two moments in the dark */
export function bitesBetween(before, now) {
  const count = (t) => (t < GRACE ? 0 : Math.floor((t - GRACE) / BITE.every + 1e-6) + 1);
  return Math.max(0, count(now) - count(before));
}
