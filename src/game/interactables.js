// Things in the world that answer to the use button: gifts, doors, people, wells.
//   { x, z, r, label, sub, mark, act(), draw(dt) }
import { G } from '../core/state.js';
import { input } from '../core/input.js';
import { hypot } from '../core/utils.js';

export const addInteractable = (it) => {
  G.interactables.push(it);
  return it;
};

export const removeInteractable = (it) => {
  const i = G.interactables.indexOf(it);
  if (i >= 0) G.interactables.splice(i, 1);
  if (G.interact === it) G.interact = null;
};

/** the closest one in reach becomes G.interact, if the hero can use anything now */
export function findInteractable() {
  const p = G.player;
  let best = null;
  let bestDistance = 1e9;
  if (!G.swap && !p.dead && !G.cutscene && G.mode !== 'title') {
    for (const it of G.interactables) {
      const d = hypot(it.x - p.x, it.z - p.z);
      if (d < it.r && d < bestDistance) {
        bestDistance = d;
        best = it;
      }
    }
  }
  G.interact = best;
  return best;
}

export function drawInteractables(dt) {
  for (const it of G.interactables) it.draw?.(dt);
}

export function useInteractable(it) {
  if (it && !G.paused && input.take('interact')) it.act();
}
