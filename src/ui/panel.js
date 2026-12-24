// A panel over the game: a head with a picture, a name and a short count, and a body of rows that folds away under it.
// Errands, friends, the chat and the key list are all this one piece, so they look and fold alike. How it looks is
// panel.css, where it stands is up to whoever makes it, and what is folded is remembered in the settings.
//   const p = panel('track', { icon: 'quest', title: tr('…') });   column.append(p.el)
//   p.rows(html)      bring the rows up to date (row() writes one)
//   p.count('1/3')    the short word in the head: all there is to see while it is folded
//   p.show(on)        there is something in it, or not
//   p.fold(on)        fold or unfold it, and remember
//   p.peek(ms)        open for a moment, whatever is remembered; ms 0 ends it, Infinity holds it
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { $, el, img, markup, press } from './parts.js';
import { patch } from './patch.js';

const all = [];
/** a phone, or a window so low that one side has no room for all lists at once */
const cramped = () => input.touch || innerHeight < 700;
const beside = (p) => all.filter((o) => o !== p && o.el.parentNode === p.el.parentNode);

/** one line of a panel: a picture, words, a number, and a bar under them when bar is given (0 to 1) */
export const row = ({ icon, text, value = '', k = '' }) => markup`
  <div class="pn-r ${k}">${icon ? img(icon) : ''}<span>${text}</span><b>${value}</b></div>
`;

/**
 * small: folded on a phone until it is opened there, where the view is worth more than the list.
 * fixed: it never folds, so its head is no button
 */
export function panel(id, { icon, title, small = false, fixed = false }) {
  const tag = fixed ? 'div' : 'button type="button"';
  const e = el(markup`
    <section class="pn ${id}" hidden>
      <${tag} class="pn-h" aria-label="${title}">${img(icon)}<b>${title}</b><small></small>${fixed ? '' : '<i></i>'}</${tag.split(' ')[0]}>
      <div class="pn-b"></div>
    </section>
  `);
  const head = $('.pn-h', e);
  const body = $('.pn-b', e);
  const word = $('small', head);
  let until = 0;
  let timer = 0;
  let was = null;

  const p = {
    id,
    fixed,
    el: e,
    body,

    get peeking() {
      return !e.hidden && until > performance.now();
    },

    get folded() {
      if (fixed || p.peeking) return false;
      if (cramped() && beside(p).some((o) => o.peeking)) return true;
      return G.settings.folds[id] ?? (small && input.touch);
    },

    rows(html) {
      patch(body, html);
    },

    count(t) {
      if (word.textContent !== String(t)) word.textContent = t;
    },

    show(on) {
      if (e.hidden === !on) return;
      e.hidden = !on;
      moved();
    },

    fold(on) {
      until = 0;
      G.settings.folds[id] = on;
      // a phone has the height for one open list, so the others in the same place give way
      if (!on && input.touch) {
        for (const o of beside(p)) if (!o.fixed && !o.folded) o.fold(true);
      }
      store();
      p.sync();
    },

    peek(ms) {
      clearTimeout(timer);
      until = ms ? performance.now() + ms : 0;
      if (ms && ms !== Infinity) timer = setTimeout(p.sync, ms + 20);
      p.sync();
    },

    sync() {
      const f = p.folded;
      if (f === was) return;
      was = f;
      e.classList.toggle('folded', f);
      if (!fixed) head.setAttribute('aria-expanded', !f);
      moved();
    },
  };

  if (!fixed) {
    press(head, () => {
      p.fold(!p.folded);
      audio.play('ui', { v: 0.4 });
      head.blur(); // the next Space or Enter belongs to the game
    });
  }
  all.push(p);
  p.sync();
  return p;
}

/** fold as the settings say. They may have come from another device, or a finger took over from the mouse */
export const refold = () => all.forEach((p) => p.sync());

let onMove = () => {};
const moved = () => onMove();
/** tell f whenever a panel comes, goes, folds or unfolds */
export const whenMoved = (f) => {
  onMove = f;
};
