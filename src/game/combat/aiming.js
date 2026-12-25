// Aim assist: which foe a blow turns to. Only sums; when the hero asks is in player.js.
import { angDiff, angOf, hypot } from '../../core/utils.js';

/** how far from the aim a foe may stand, in radians. A thumb on the stick cannot aim as well, so there it is all round */
export const SPREAD = { mouse: 0.42, pad: 1, touch: 3.2 };

/** how far assist looks for a foe, by what the hero is doing. An attack looks as far as its weapon reaches */
export const LOOK = { special: 9, cast: 9, nova: 14, dashAttack: 4 };

/** what the foe already aimed at is worth, so that a thumb that trembles does not swing a beam between two foes */
const STAY = 1;

/**
 * the foe closest to the aim, and the direction of the part to strike; near ones count for a little more, null if none.
 * What is only there to stand behind (def.cover) can be struck, but nobody is turned towards it
 * @param {{x: number, z: number, aim: number}} from
 * @param {object[]} foes
 * @param {{range: number, spread: number, held?: object|null}} o held: the foe aimed at until now
 */
export function assisted(from, foes, { range, spread, held = null }) {
  let best = null;
  let least = 1e9;
  for (const foe of foes) {
    if (foe.dead || foe.ghost || foe.def?.cover) continue;
    for (const part of foe.limbs?.length ? [foe, ...foe.limbs] : [foe]) {
      const dx = part.x - from.x;
      const dz = part.z - from.z;
      const d = hypot(dx, dz);
      if (d > range + part.r) continue;
      const off = Math.abs(angDiff(from.aim, angOf(dx, dz)));
      const score = off * 4 + d * 0.3 - (foe === held ? STAY : 0);
      if (off < spread && score < least) {
        least = score;
        best = { foe, aim: angOf(dx, dz) };
      }
    }
  }
  return best;
}
