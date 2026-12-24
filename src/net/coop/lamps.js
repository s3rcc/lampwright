// The lamps of Two Roads (src/game/run/two-roads.js). The host says when a road is clear and when a lamp burns; a
// guest who uses a lamp asks the host to light it.
import { showClear, showLit, lightLamp } from '../../game/run/two-roads.js';
import { guesting } from './session.js';
import { hear, num, tellAll, tellHost } from './messages.js';

/** the host's word to everybody: 'clear' or 'lit' */
export const lamp = (i, word) => tellAll('lamp', { i, v: word });

/** true: this player has to ask */
export function light(i) {
  if (!guesting()) return false;
  tellHost('light', { i });
  return true;
}

const which = (m) => Math.round(num(m.i, 0, 1));

hear('lamp', { from: 'host' }, (m) => (m.v === 'lit' ? showLit : showClear)(which(m)));
hear('light', { from: 'guest' }, (m) => lightLamp(which(m)));
