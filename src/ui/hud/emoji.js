// The picture a player shows over their head: this one's here, a friend's on their name tag (online/hud.js).
import { G } from '../../core/state.js';
import { R } from '../../render/renderer.js';
import { signOf } from '../../game/emotes.js';
import { tallOf } from '../../game/spare/spares.js';
import { $, el, img } from '../parts.js';
import { H, change } from '../page.js';

const STAY = 2.6; // seconds; the animation in wheel.css is as long

/** o remembers what it shows. host: the element it stands over */
export function drawEmoji(o, host, hero) {
  const e = hero.emoji;
  const on = !!e && G.real - e.at < STAY;
  change(o, 'emoji', on ? e.at : null, () => {
    $('.emo', host)?.remove();
    if (on) host.append(el(`<em class="emo">${img(signOf(e.id).icon)}</em>`));
  });
  return on;
}

const shown = { emoji: null };

export const EMOJI_MARK = {
  tickEmoji() {
    const p = G.player;
    if (!drawEmoji(shown, H.own, p)) return;
    const z = this.zoom || 1;
    const q = R.toScreen(p.x, (p.vy || 0) + p.y + tallOf(p) + 0.1, p.z);
    H.own.style.transform = `translate(${(q.x / z).toFixed(1)}px, ${(q.y / z).toFixed(1)}px)`;
  },
};
