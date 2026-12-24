// Is there a newer game on the server? A phone does not load an app on the home screen again when it is opened: it wakes
// the page it kept, for days. So the page asks when it wakes, and offers a button. It never loads again by itself.
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { tr } from '../lang/index.js';

/** no more than one question in this time, and one now and then while the game stays open. ms */
const REST = 20e3;
const NOW_AND_THEN = 15 * 60e3;
const PATIENCE = 8e3;

/** names of the scripts and style sheets a page asks for. The build puts a mark of the content into every name */
export const filesOf = (html) =>
  [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+\.(?:js|css))(?:\?[^"]*)?"/g)].map((m) =>
    m[1].split('/').pop(),
  );

/** `mine`: files this page runs on, `html`: the page as the server has it now. A page without any script is not the game:
 *  a hotel's sign-in page, say */
export function isNewer(mine, html) {
  const there = filesOf(html);
  return there.some((f) => f.endsWith('.js')) && mine.some((f) => !there.includes(f));
}

/** read before anything is loaded later on, which adds links of its own */
const MINE =
  typeof document === 'undefined'
    ? []
    : filesOf([...document.querySelectorAll('script[src], link[rel=stylesheet]')].map((e) => e.outerHTML).join(''));

/** the page on the server, past every cache, and into the browser's own, so that loading again finds it. '' without a line */
async function ask() {
  try {
    const r = await fetch(location.href.split('#')[0], { cache: 'reload', signal: AbortSignal.timeout(PATIENCE) });
    return r.ok ? await r.text() : '';
  } catch {
    return '';
  }
}

let newer = false;
let asked = 0;

async function look(tell) {
  if (newer || document.hidden || Date.now() - asked < REST) return;
  asked = Date.now();
  const html = await ask();
  // just awake, a phone often has no line yet
  if (!html) asked = 0;
  if (newer || !isNewer(MINE, html)) return;
  newer = true;
  tell();
}

/** loading again costs nothing: at home, or in a run that is kept at its last door. A night with friends is not kept */
const free = () => !G.net.on && (!G.run || !!G.save.run);

export const VERSION = {
  watchVersion() {
    const go = () => look(() => this.newVersion());
    go();
    setInterval(go, NOW_AND_THEN);
    for (const k of ['pageshow', 'online', 'focus']) addEventListener(k, go);
    document.addEventListener('visibilitychange', go);
  },

  /** a window that is open shows its button at once. A fight is not disturbed */
  newVersion() {
    for (const b of document.querySelectorAll('#modals [data-a=renew]')) b.hidden = !free();
    if (G.mode === 'hub' && !G.net.on) this.toast(tr('ui.version.ready'), tr('ui.version.openTheMenu'));
  },

  /** for the title and the pause: there from the start, seen once there is something to load */
  renewButton: () =>
    `<button class="btn new" data-a="renew" ${newer && free() ? '' : 'hidden'}>${tr('ui.version.update')}</button>`,

  /** for the settings: always there, because an app on the home screen has no other way to load again */
  renewRow: () =>
    free()
      ? `<div class="set">
          <span>${tr('ui.version.reload')}<small>${newer ? tr('ui.version.ready') : tr('ui.version.getsTheNewest')}</small></span>
          <span class="seg"><button data-a="renew" class="${newer ? 'on' : ''}">${newer ? tr('ui.version.update') : tr('ui.version.reloadNow')}</button></span>
        </div>`
      : '',

  /** the button's action. In a run it asks first, because the chamber starts again */
  async renew(v, b) {
    if (G.run && !b.dataset.sure) {
      b.dataset.sure = 1;
      b.textContent = tr('ui.version.chamberStartsAgain');
      return;
    }
    if (b.disabled) return;
    b.disabled = true;
    b.textContent = tr('ui.version.loading');
    // without a line the page would come back empty
    if (await ask()) {
      store();
      location.reload();
      return;
    }
    b.disabled = false;
    b.textContent = tr('ui.version.noLine');
  },
};
