// Is there a newer game on the server? A phone does not load an app on the home screen again when it is opened: it wakes
// the page it kept, for days. So the page asks when it opens and when it wakes, and loads again by itself where nobody
// loses anything by it.
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { tr } from '../lang/index.js';
import { stack } from './page.js';

/** no more than one question in this time, and one now and then while the game stays open. ms */
const REST = 20e3;
const NOW_AND_THEN = 15 * 60e3;
const PATIENCE = 8e3;
/** by itself it loads again once in this time: while a new version spreads, one server may still hand out the old page */
const ONCE = 10 * 60e3;
const RENEWED = 'lampwright.renewed';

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

/** may the page load again by itself? While the game starts and on the bare title at once. On the isle only when the
 *  player has just come back to it (`woken`), and in a run not at all: the chamber would start again */
export function mayRenew({ mode, windows, together, scene, moving, signingIn, woken }) {
  if (together || scene || signingIn) return false;
  if (mode === 'boot') return true;
  if (mode === 'title') return windows === 1;
  return mode === 'hub' && woken && !windows && !moving;
}

const now = (woken) => ({
  mode: G.mode,
  windows: stack.length,
  together: G.net.on,
  scene: !!G.cine,
  moving: !!G.swap,
  signingIn: /[?&](code|error_description)=/.test(location.search), // back from Google, say: the code works only once
  woken,
});

/** true once in a while. Where nothing can be remembered never, or the page might load for ever */
function myTurn() {
  try {
    if (Date.now() - (+sessionStorage.getItem(RENEWED) || 0) < ONCE) return false;
    sessionStorage.setItem(RENEWED, Date.now());
    return true;
  } catch {
    return false;
  }
}

let newer = false;
let asked = 0;

async function look(woken) {
  if (document.hidden) return;
  if (!newer) {
    if (Date.now() - asked < REST) return;
    asked = Date.now();
    const html = await ask();
    // just awake, a phone often has no line yet
    if (!html) asked = 0;
    newer ||= isNewer(MINE, html);
  }
  if (newer && mayRenew(now(woken)) && myTurn()) location.reload();
}

/** loading again costs nothing: at home, or in a run that is kept at its last door. A night with friends is not kept */
const free = () => !G.net.on && (!G.run || !!G.save.run);

export const VERSION = {
  watchVersion() {
    look();
    setInterval(look, NOW_AND_THEN);
    for (const k of ['pageshow', 'online', 'focus']) addEventListener(k, () => look(true));
    document.addEventListener('visibilitychange', () => look(true));
  },

  /** the title has come up: a good moment. A step later, when whoever opened it is done */
  atTitle: () => setTimeout(look),

  /** for the settings: by hand, for somebody who does not want to wait for a good moment */
  renewRow: () =>
    free()
      ? `<div class="set">
          <span>${tr('ui.version.reload')}<small>${tr('ui.version.getsTheNewest')}</small></span>
          <span class="seg"><button data-a="renew">${tr('ui.version.reloadNow')}</button></span>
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
