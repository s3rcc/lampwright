// Emoji: friends see what a player shows over their head. An emote needs no message, the hero's pose is sent anyway.
import { G } from '../../core/state.js';
import { showEmoji } from '../../game/emotes.js';
import { link } from '../link.js';
import { hear, tellAll } from './messages.js';

export function emoji(id) {
  if (link.on) tellAll('emoji', { e: id });
}

// also in the house, where friends see each other too. showEmoji() refuses unknown ones, and too many
hear('emoji', { when: 'always' }, (m, f) => {
  if (!G.swap) showEmoji(f, m.e);
});
