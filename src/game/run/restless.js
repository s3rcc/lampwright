// Restless bosses: somebody who has fallen to this player before may not stay down. It is thrown when the door to them
// is built, so the door can say so, and told apart from the run's own dice, so nothing else in a run moves.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { rgb, rng, TAU } from '../../core/utils.js';
import { ROOM_TYPE } from '../../constants/rooms.js';
import { RELIT } from '../bosses.js';
import { diff } from '../rules.js';
import { tr } from '../../lang/index.js';

export const EMBER = rgb(0xff5a1e);
const SALT = 0x51f15e;

/**
 * @param {string} id of the boss behind the door
 * @param {{beaten: Object<string, number>, odds: number, seed: number}} o beaten: how often each has fallen;
 *   odds: of this night (DIFF.restless); seed: of the place the door stands in
 */
export const isRestless = (id, { beaten, odds, seed }) =>
  Object.hasOwn(RELIT, id) && beaten[id] > 0 && rng(seed ^ SALT)() < odds;

/** throws for the boss behind this door, and writes it over the door */
export function bossDoor(door, id) {
  const r = G.run;
  r.restless = isRestless(id, { beaten: G.save.bossKills, odds: diff().restless, seed: G.arena.opt.seed });
  return r.restless ? { ...door, restless: true, sub: tr('run.restless.sign') } : door;
}

/** embers that find their way up through the floor of the hall, and out of whoever waits in it */
export function drawRestless() {
  const r = G.run;
  if (r.type !== ROOM_TYPE.BOSS || !r.restless || r.cleared || !(G.dt > 0)) return;
  const spread = (x, z, d, y) => {
    const a = Math.random() * TAU;
    const w = Math.sqrt(Math.random()) * d;
    fx.mote(x + Math.sin(a) * w, y, z + Math.cos(a) * w, EMBER, 0.05 + Math.random() * 0.05, 2.2, 1.1);
  };
  if (Math.random() < 0.5) spread(0, 0, 14, 0.1);
  for (const e of G.bosses || []) {
    if (!e.dead && Math.random() < 0.35) spread(e.x, e.z, e.r, e.h * Math.random() * 0.8);
  }
}
