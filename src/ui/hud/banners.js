// What comes and goes by itself: banners, toasts, barks and hints.
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { $, el, markup } from '../parts.js';
import { panel } from '../panel.js';
import { PER_WICK, gainText } from '../../game/growth.js';
import { tr } from '../../lang/index.js';
import { page } from '../page.js';

/** where all of it appears */
export function buildBanners() {
  page.root.append(
    el(
      markup`
          <div id="fx">
            <div class="bar t"></div>
            <div class="bar b"></div>
            <div class="tag"></div>
            <div class="card"><b></b><small></small></div>
            <div class="bark"><b></b><span></span></div>
            <div class="toasts"></div>
            <div class="flash"></div>
            <div class="call"></div>
            <div class="lvl"></div>
            <div class="hints"></div>
            <div class="saved"><i></i>${tr('ui.init.saved')}</div>
          </div>
        `,
    ),
  );
}

/** what waits while a scene is shown */
const HELD = ['#fx .card', '#fx .tag', '#fx .saved'];

export const BANNERS = {
  show(sel, ms, f) {
    const e = $(sel);
    if (/tag|card|lvl/.test(sel)) this.quiet = performance.now() + ms;
    f?.(e);
    e.classList.remove('on');
    e._ms = ms;
    if (this.held && HELD.includes(sel)) {
      this.held.add(sel);
      return;
    }
    void e.offsetWidth;
    e.classList.add('on');
    clearTimeout(e._t);
    e._t = setTimeout(() => e.classList.remove('on'), ms);
  },

  /** v: from now on banners wait, also the one that has just come up. Then they are let go */
  holdBanners(v) {
    const held = this.held;
    this.held = v ? new Set(HELD.filter((sel) => $(sel).classList.contains('on'))) : null;
    for (const sel of this.held || []) $(sel).classList.remove('on');
    if (!v) for (const sel of held || []) this.show(sel, $(sel)._ms);
  },

  realmCard(a, b) {
    $('#fx .tag').classList.remove('on');
    this.show('#fx .card', 3000, (e) => {
      e.className = 'card';
      e.children[0].textContent = a;
      e.children[1].textContent = b || '';
    });
  },

  bossCard(a, b) {
    this.show('#fx .card', 2500, (e) => {
      e.className = 'card foe';
      e.children[0].textContent = a;
      e.children[1].textContent = b || '';
    });
  },

  roomTag(t) {
    if (t) this.tag(t);
  },

  tag(t) {
    $('#fx .card').classList.remove('on');
    this.show('#fx .tag', 1900, (e) => {
      e.textContent = t;
    });
  },

  bark(n, t) {
    if (this.held) return; // in a scene others speak
    this.show('#fx .bark', 1500 + t.length * 38, (e) => {
      e.children[0].textContent = n;
      e.children[1].textContent = t;
    });
  },

  novaFlash(n) {
    this.show('#fx .flash', 900, (e) => {
      e.textContent = n;
    });
    audio.dip();
  },

  bars(v) {
    $('#fx').classList.toggle('cine', v);
    page.hud.classList.toggle('cine', v);
  },

  /** toasts wait their turn: never two at once, never on top of a banner */
  toast(t, d) {
    (this.tq ||= []).push([t, d]);
    if (this.tq.length > 4) this.tq.shift();
    this.pump();
  },

  pump() {
    if (this.tb) return;
    const w = (this.quiet || 0) - performance.now();
    const next = (ms, f) => {
      this.tb = setTimeout(() => {
        this.tb = 0;
        f?.();
        this.pump();
      }, ms);
    };
    if (!this.tq.length) return;
    if (w > 0) {
      next(w);
      return;
    }
    const q = this.tq.shift();
    const e = el(`<div class="toast"><b>${q[0]}</b><span>${q[1] || ''}</span></div>`);
    $('#fx .toasts').append(e);
    next(3600, () => e.remove());
  },

  callout(t) {
    this.show('#fx .call', 1100, (e) => {
      e.textContent = t;
      e.className = 'call';
    });
  },

  blaze(t) {
    this.show('#fx .call', 1500, (e) => {
      e.textContent = t;
      e.className = 'call hot';
    });
  },

  /** mile: what this Wick lets the hero choose, if anything (MILE in growth.js) */
  levelUp(l, mile) {
    const line = !mile ? gainText(PER_WICK) : tr(`ui.levelUp.${mile === 'path' ? 'callingWaits' : 'lessonWaits'}`);
    this.show('#fx .lvl', 1700, (e) => {
      e.innerHTML = `<b>${tr('ui.levelUp.wick', { l })}</b><small>${line}</small>`;
    });
  },

  grade(g) {
    this.show('#fx .tag', 2300, (e) => {
      e.innerHTML = g.length
        ? `${tr('ui.grade.chamberQuiet')}<span class="gr">${g.map((q) => `<i>${q}</i>`).join('')}</span>`
        : tr('ui.grade.chamberQuiet');
    });
  },

  hint(k) {
    if (input.touch) return;
    const l =
      k === 'hub'
        ? [
            ['W A S D', tr('ui.hint.move')],
            ['E', tr('ui.hint.useWhatYouStand')],
            [tr('ui.hint.click'), tr('ui.hint.swingAtTheStraw')],
          ]
        : [
            [tr('ui.hint.leftClick'), tr('ui.hint.attack')],
            [tr('ui.hint.rightClick'), tr('ui.hint.special')],
            [tr('ui.hint.space'), tr('ui.hint.dashThroughDanger')],
            ['Q', tr('ui.hint.castYourLantern')],
            [tr('ui.hint.hold'), tr('ui.hint.anyOfThemFor')],
          ];
    this.keyPanel ||= panel('keys', { icon: 'controls', title: tr('ui.hint.title') });
    if (!this.keyPanel.el.isConnected) $('#fx .hints').append(this.keyPanel.el);
    this.keyPanel.rows(l.map((q) => `<div class="pn-r"><kbd>${q[0]}</kbd><span>${q[1]}</span></div>`).join(''));
    this.keyPanel.show(true);
    this.show('#fx .hints', 13000);
  },

  saved() {
    this.show('#fx .saved', 1600);
  },
};
