// What is written over a scene (src/game/scenes): a name in the corner, a line somebody says, a verse in the middle, a
// headline, the dark or the light the picture goes into, and how to skip.
import { input } from '../../core/input.js';
import { $, el, markup } from '../parts.js';
import { page } from '../page.js';
import { tr } from '../../lang/index.js';

const EVERY = ['who', 'line', 'verse', 'head'];

export function buildCaptions() {
  page.root.append(
    el(markup`
      <div id="film">
        <div class="f-veil"></div>
        <div class="f-who"><b></b><span></span><i></i></div>
        <div class="f-line"><b></b><span></span></div>
        <div class="f-verse"></div>
        <div class="f-head"><b></b><span></span></div>
        <div class="f-skip"></div>
      </div>
    `),
  );
}

/** writes into the parts of one caption and lets it come in anew */
function write(what, texts) {
  const e = $(`#film .f-${what}`);
  if (e.children.length) [...e.children].forEach((c, i) => (c.textContent = texts[i] || ''));
  else e.textContent = texts[0];
  e.classList.remove('on');
  void e.offsetWidth;
  e.classList.add('on');
}

export const CAPTIONS = {
  /** a name, what they are, and what they are praised for */
  caption(name, sub, praise) {
    write('who', [name, sub, praise]);
  },

  /** who may be empty: then nobody in the picture says it */
  subtitle(who, text) {
    write('line', [who, text]);
  },

  verse(text) {
    write('verse', [text]);
  },

  headline(text, sub) {
    write('head', [text, sub]);
  },

  /** k: 0 is the picture, 1 is only the colour. t: seconds on the way there. c: dark or light */
  veil(k, t, c) {
    const e = $('#film .f-veil');
    e.dataset.c = c;
    e.style.transitionDuration = `${t}s`;
    e.style.opacity = k;
  },

  /** a scene begins or is over. Whatever banner was about to be shown waits until then */
  film(v) {
    const e = $('#film .f-skip');
    if (v) e.textContent = input.touch ? tr('scenes.tapToSkip') : tr('scenes.pressToSkip');
    e.classList.toggle('on', v);
    document.body.classList.toggle('filming', v);
    this.holdBanners(v);
  },

  hideCaption(what) {
    $(`#film .f-${what}`).classList.remove('on');
  },

  clearCaptions() {
    for (const s of EVERY) $(`#film .f-${s}`).classList.remove('on');
    this.veil(0, 0.5, $('#film .f-veil').dataset.c || 'dark');
  },
};
