// Windows over the game: opening, closing, drawing them again, and moving between their buttons.
import { G } from '../core/state.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { $, el } from './parts.js';
import { patch } from './patch.js';
import { stack, topWindow } from './page.js';

export const WINDOWS = {
  open(html, on = {}, o = {}) {
    const e = el(`<section class="modal ${o.cls || ''}" role="dialog" aria-modal="true">${html}</section>`);
    const m = { e, on, close: o.close !== false, at: performance.now(), onClose: o.onClose };
    if (m.close) on.close ||= () => this.close();
    stack.push(m);
    $('#modals').append(e);
    G.paused = true;
    input.clear();
    if (G.run) audio.duckTo(0.75, 1400, 0.12);
    document.body.classList.add('menu');
    if ($('.hand > .tarot', e)) {
      audio.settle();
      audio.play('deal');
    }
    const f = $('[autofocus]', e) || $('button:not([disabled])', e);
    if (input.pad && !input.touch) {
      f?.focus({ preventScroll: true });
    } else {
      e.tabIndex = -1;
    }
    return m;
  },

  close(all) {
    do {
      const m = stack.pop();
      if (!m) break;
      m.e.classList.add('out');
      setTimeout(() => m.e.remove(), 160);
      m.onClose?.();
    } while (all && stack.length);
    if (!stack.length) {
      G.paused = false;
      input.clear();
      audio.duckTo(1, 18000, 0.15);
      document.body.classList.remove('menu');
      document.activeElement?.blur?.();
    }
  },

  get busy() {
    return stack.length > 0;
  },

  /**
   * only what is different changes on the page (patch.js). fresh: a selector for what should come in anew, such as
   * cards dealt again. on: the window, if it may not be the topmost
   */
  redraw(html, { fresh, on } = {}) {
    const m = on || topWindow();
    const sc = [...m.e.querySelectorAll('.scroll,.pg')].map((q) => q.scrollTop);
    const a = document.activeElement?.dataset;
    const key = a && a.a ? `[data-a="${a.a}"]${a.v ? `[data-v="${a.v}"]` : ''}` : null;
    if (fresh) m.e.querySelectorAll(fresh).forEach((q) => q.remove());
    patch(m.e, html);
    m.told = null;
    m.e.querySelectorAll('.scroll,.pg').forEach((q, i) => {
      if (sc[i]) q.scrollTop = sc[i];
    });
    if (key && !m.e.contains(document.activeElement)) $(key, m.e)?.focus({ preventScroll: true });
  },

  nav(d) {
    const m = topWindow();
    if (!m) return;
    const l = [...m.e.querySelectorAll('button:not([disabled]),input')];
    const c = document.activeElement;
    if (!l.includes(c)) {
      l[0]?.focus();
      return;
    }
    const a = c.getBoundingClientRect();
    const x = a.x + a.width / 2;
    const y = a.y + a.height / 2;
    let b = null;
    let bs = 1e9;
    for (const q of l) {
      if (q === c) continue;
      const r = q.getBoundingClientRect();
      const dx = r.x + r.width / 2 - x;
      const dy = r.y + r.height / 2 - y;
      const f = [-dy, dy, -dx, dx][d];
      const s = Math.abs(d < 2 ? dx : dy);
      if (f < 6) continue;
      const v = f + s * 2.2;
      if (v < bs) {
        bs = v;
        b = q;
      }
    }
    b?.focus();
    b?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  },
};
