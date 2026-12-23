// The light of places you can use. One look for all of them: a shaft of light over the spot, a patch of it on the
// floor in front, sparks climbing. A gate, a tower door and a healing spring differ only in colour and size.
import { fx } from '../render/fx.js';
import { rand, chance } from '../core/utils.js';

/**
 * An open gate at x, z in colour c. ox, oz: which way the light falls out of it onto the floor.
 * k: how strong; w: half its width; h: its height
 */
export function gateLight(x, z, c, ox = 0, oz = 0, k = 1, w = 1.35, h = 6) {
  fx.shaft(x, 0, z, w, h, c, 1.1 * k);
  fx.pool(x + ox, z + oz, w * 2.2, c, 0.5 * k);
  fx.lamp(x + ox * 0.6, 2, z + oz * 0.6, c, 7, 1.2 * k);
  if (chance(0.12 * k)) {
    fx.mote(x + ox + rand(-w, w), 0.2, z + oz + rand(-w, w), c, 0.07, 1.5, 1.3);
  }
}
