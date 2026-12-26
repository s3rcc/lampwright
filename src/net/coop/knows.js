// Which ways to play a friend's version of the game has. A version from before these messages says nothing, and has the
// first two. Without this somebody who has not loaded the new page would wait for ever for a place they cannot build.
import { G } from '../../core/state.js';
import { GAME_MODE } from '../../constants/modes.js';
import { hear, list, tell } from './messages.js';
import { tr } from '../../lang/index.js';

const FIRST = [GAME_MODE.DESCENT, GAME_MODE.SPIRE];

/** said once to everybody who comes into the room */
export const tellWays = (f) => tell(f, 'ways', { l: Object.values(GAME_MODE) });

hear('ways', { when: 'always' }, (m, f) => {
  f.ways = list(m.l, 20).filter((w) => typeof w === 'string');
});

export const knows = (f, kind) => (f.ways || FIRST).includes(kind);

/** false, and the host is told who has to load the page again, when one of these friends cannot come along */
export function canAll(friends, kind) {
  const left = [...friends].filter((f) => !knows(f, kind));
  if (!left.length) return true;
  G.ui.toast(tr('vigil.old.name'), tr('vigil.old.d', { name: left.map((f) => f.name).join(', ') }));
  return false;
}
