// A lightwell: one drink, and the water goes dark.
import { G } from '../core/state.js';
import { fx } from '../render/fx.js';
import { cure } from './afflict.js';
import { C } from './combat/colors.js';
import { heal } from './combat/blows.js';
import { addInteractable, removeInteractable } from './interactables.js';
import { gateLight } from './lights.js';
import { tr } from '../lang/index.js';

export function addWell(x, z) {
  const c = C.heal;
  const it = addInteractable({
    x,
    z,
    r: 2.8,
    label: tr('run.spring.lightwell'),
    mark: 'spring',
    own: 1,
    sub: tr('run.spring.drinkOnceRestore30'),

    draw() {
      gateLight(x, z, c, 0, 0, 0.9, 1.1, 3.6);
    },

    act() {
      removeInteractable(it);
      cure();
      heal(G.player.maxHp * 0.3);
      fx.wave(x, z, 3.5, c, 0.6);
    },
  });
}
