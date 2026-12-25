// Everything in a place that is not a fight: people, chests, doors, things to use.
import { G } from '../core/state.js';
import { tickChests } from './chests.js';
import { tickFolk } from './folk.js';
import { updateHub } from './hub.js';
import { drawInteractables, findInteractable, useInteractable } from './interactables.js';
import { drawDoors } from './run/doors.js';
import { drawRestless } from './run/restless.js';
import { tickSaint } from './saint/saint.js';
import { tickShells } from './spare/shells.js';
import { tickSet } from './setpieces.js';

export function updateWorld(dt) {
  const closest = findInteractable();
  drawInteractables(dt);
  tickFolk(dt);
  tickChests(dt);
  tickShells(dt);
  if (G.mode !== 'run') {
    updateHub(dt);
  } else {
    drawDoors();
    drawRestless();
    tickSaint(dt);
    if (dt > 0) tickSet(dt);
  }
  useInteractable(closest);
}
