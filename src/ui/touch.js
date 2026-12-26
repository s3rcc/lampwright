// Touch controls: a stick and buttons with the same intents as the keys.
import { G } from '../core/state.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { $, el, img, markup } from './parts.js';
import { icon } from './icons.js';
import { ROOM_STATE } from '../constants/rooms.js';
import { tr } from '../lang/index.js';
import { page, H, set } from './page.js';
import { chosen, dressControls, onTurn, way } from './controls.js';

export const TOUCH = {
  touch() {
    const flat = (n) => `<img class="ic" alt="" draggable="false" src="${icon(n, '#ffeccb')}">`;
    const T = el(
      markup`
        <div id="touch">
          <div class="pad"></div>
          <div class="acts">
            <div class="stick"><i></i></div>
            ${['attack', 'special', 'cast', 'dash', 'nova', 'interact']
              .map(
                (k) =>
                  `<button data-t="${k}" aria-label="${k}">${flat(k === 'interact' ? 'event' : k)}${k === 'special' || k === 'attack' ? '<i class="uses"></i>' : ''}</button>`,
              )
              .join('')}
            <button data-t="swap" aria-label="${tr('spare.hand')}" hidden><i class="ic0">${img('armoury')}</i><b class="left"></b></button>
          </div>
        </div>
      `,
    );
    // under the interface: a button of the chat or the head of a list comes before the stick
    page.root.insertBefore(T, $('#hud'));
    H.tb = { stick: $('.stick', T) };
    for (const b of T.querySelectorAll('[data-t]')) H.tb[b.dataset.t] = b;
    addEventListener(
      'touchstart',
      () => {
        if (!input.touch) {
          input.touch = true;
          document.body.classList.add('touch');
        }
      },
      { passive: true, capture: true },
    );
    // the stick is born under the thumb and follows it if it wanders off
    const pad = $('.pad', T);
    const { stick: st } = H.tb;
    const nub = $('i', st);
    let rad = 44; // how far it leans, by its size
    let id = null;
    let ox = 0;
    let oy = 0;
    const seat = () => {
      const r = st.parentElement.getBoundingClientRect();
      st.style.left = `${ox - r.x}px`;
      st.style.top = `${oy - r.y}px`;
    };
    const mv = (e) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - ox;
      let dy = e.clientY - oy;
      const l = Math.hypot(dx, dy) || 1;
      if (l > rad) {
        ox += dx * (1 - rad / l);
        oy += dy * (1 - rad / l);
        dx *= rad / l;
        dy *= rad / l;
        seat();
      }
      input.tx = dx / rad;
      input.ty = -dy / rad;
      nub.style.transform = `translate(${dx}px,${dy}px)`;
    };
    const off = (e) => {
      if (e?.pointerId !== undefined && e.pointerId !== id) return;
      id = null;
      input.tx = input.ty = 0;
      nub.style.transform = st.style.left = st.style.top = '';
      st.classList.remove('on');
    };
    pad.addEventListener('pointerdown', (e) => {
      if (G.cine) {
        input.pressed.interact = 0.16;
        return;
      }
      if (id !== null) return;
      id = e.pointerId;
      pad.setPointerCapture(id);
      ox = e.clientX;
      oy = e.clientY;
      rad = st.offsetWidth * 0.46;
      seat();
      st.classList.add('on');
      mv(e);
      audio.start();
    });
    pad.addEventListener('pointermove', mv);
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(k, off);
    addEventListener('blur', off);
    document.addEventListener('visibilitychange', off);
    for (const b of T.querySelectorAll('[data-t]')) {
      let a = null;
      const up = () => {
        if (a) input.up(a);
        a = null;
        b.classList.remove('dn');
      };
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        up();
        a = b.dataset.t;
        if (a === 'attack') {
          if (this.usenow) {
            a = 'interact';
          } else {
            this.hitAt = performance.now();
          }
        }
        b.setPointerCapture(e.pointerId);
        input.down(a);
        b.classList.add('dn');
        audio.start();
      });
      for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, up);
      addEventListener('blur', up);
    }
    onTurn(() => this.layOut());
  },

  /** puts every control where the player wants it. The stick is called from the side it rests on */
  layOut() {
    dressControls(H.tb, page.root);
    $('.pad').classList.toggle('right', chosen(G.settings.layout, way(), 'stick').x < 0);
  },

  /**
   * touch buttons show what can be done now: attack turns into "use" beside a thing, and the rest leaves
   * between fights
   */
  thumbs(p, r) {
    if (!input.touch) return;
    set('t-cine', !!G.cine, (v) => document.body.classList.toggle('cine', v));
    const it = G.interact;
    const now = performance.now();
    const fight =
      G.mode === 'run' && (r?.state === ROOM_STATE.FIGHT || G.enemies.some((e) => !e.dead && !e.fixed && e.def?.dmg));
    if (it !== this.useIt) {
      this.useIt = it;
      this.useAt = now;
    }
    // never mid-swing: someone still hammering attack must not pick a door by accident
    this.usenow = !!it && !fight && now - this.useAt > 250 && now - (this.hitAt || 0) > 500 && !input.held.attack;
    set('t-use', this.usenow ? it.mark || 'event' : '', (v) => {
      document.body.classList.toggle('usenow', !!v);
      H.tb.attack.firstElementChild.outerHTML = v
        ? img(v)
        : `<img class="ic" alt="" draggable="false" src="${icon('attack', '#ffffff')}">`;
    });
    const near = G.mode === 'hub' && G.enemies.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 6);
    set('t-rest', !fight && !near, (v) => document.body.classList.toggle('rest', v));
    set('t-cast', p.castCd > 0, (v) => H.tb.cast.classList.toggle('wait', v));
    set('t-pads', G.settings.pads, () => this.layOut());
    set('t-layout', G.settings.layout, () => this.layOut()); // also when another save is loaded
  },
};
