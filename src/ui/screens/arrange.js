// Where the touch buttons stand: drag one on the game itself, and set its size and how solid it is.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { clamp } from '../../core/utils.js';
import { audio } from '../../core/audio.js';
import { $, img, markup } from '../parts.js';
import { CONTROLS, SIZE, SOLID, anchored, changed, chosen, way } from '../controls.js';
import { H } from '../page.js';
import { tr } from '../../lang/index.js';

const NEAR = 12; // px beside a button that still count as on it
const STILL = 5; // px a finger may slip before it drags

const ICON = { stick: 'speed', interact: 'event', swap: 'armoury' };
const percent = (v) => `${Math.round(v * 100)}%`;

export const ARRANGE = {
  arrange() {
    const S = G.settings;
    let picked = null; // nothing picked: the sliders are for all of them
    let drag = null;

    const now = (id) => chosen(S.layout, way(), id);
    const alter = (ids, more) => {
      for (const id of ids) S.layout = changed(S.layout, way(), id, more);
      this.layOut();
    };
    const size = () => {
      const l = (picked ? [picked] : CONTROLS).map((id) => now(id).size ?? 1);
      return l.reduce((a, b) => a + b) / l.length;
    };
    const show = () => (picked && now(picked).show) ?? S.pads;

    const slider = (k, name, v, least, most) =>
      markup`
        <label class="set">
          <span>${name}</span>
          <input type="range" min="${least}" max="${most}" step="0.05" value="${v}" data-k="${k}">
          <output>${percent(v)}</output>
        </label>
      `;
    const view = () =>
      markup`
        <div class="panel">
          <div class="body sets">
            <p>
              ${picked ? img(ICON[picked] || picked) : ''}
              <b>${picked ? tr(`ui.arrange.names.${picked}`) : tr('ui.arrange.all')}</b>
              <small>${tr('ui.arrange.how')}</small>
            </p>
            ${slider('size', tr('ui.arrange.size'), size(), SIZE.least, SIZE.most)}
            ${slider('show', tr('ui.arrange.opacity'), show(), 0, 1)}
          </div>
          <footer>
            <button class="btn sm warn" data-a="reset" data-v="${picked || 'all'}">
              ${picked ? tr('ui.arrange.resetOne') : tr('ui.arrange.resetAll')}
            </button>
            <button class="btn sm" data-a="close">${tr('ui.settings.done')}</button>
          </footer>
        </div>
      `;

    const m = this.open(
      view(),
      {
        reset: (v, b) => {
          if (!picked && !b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = tr('ui.arrange.resetSure');
            return;
          }
          if (picked) {
            alter([picked], { x: null, y: null, size: null, show: null });
          } else {
            S.layout = { ...S.layout, [way()]: {} };
            S.pads = SOLID;
            this.layOut();
          }
          again();
        },
      },
      {
        cls: 'arrange',
        onClose: () => {
          document.body.classList.remove('arranging');
          pick(null);
          store();
          this.sets?.();
        },
      },
    );
    document.body.classList.add('arranging');
    this.layOut();

    /** the board keeps to the half of the screen the picked button is not in */
    const again = () => {
      const r = picked && H.tb[picked].getBoundingClientRect();
      m.e.classList.toggle('low', !!r && r.y + r.height / 2 < innerHeight / 2);
      this.redraw(view(), { on: m });
    };
    const pick = (id) => {
      picked = id;
      for (const k of CONTROLS) H.tb[k].classList.toggle('picked', k === id);
    };

    /** the control under a finger, and how far from its middle the finger is */
    const under = (e) => {
      let best = null;
      for (const id of CONTROLS) {
        const r = H.tb[id].getBoundingClientRect();
        const dx = e.clientX - r.x - r.width / 2;
        const dy = e.clientY - r.y - r.height / 2;
        const past = Math.hypot(dx, dy) - r.width / 2;
        if (past < (best?.past ?? NEAR)) best = { id, dx, dy, past };
      }
      return best;
    };

    const move = (e) => {
      if (e.pointerId !== drag?.finger) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < STILL) return;
      drag.moved = true;
      m.e.classList.add('moving');
      const field = $('.acts');
      const r = field.getBoundingClientRect();
      const zoom = r.width / field.offsetWidth;
      const half = H.tb[drag.id].offsetWidth / 2;
      // the stick is born under the thumb: it can only rest where a thumb may call it
      const top = drag.id === 'stick' ? ($('.pad').getBoundingClientRect().y - r.y) / zoom : 0;
      const x = clamp((e.clientX - drag.dx - r.x) / zoom, half, field.offsetWidth - half);
      const y = clamp((e.clientY - drag.dy - r.y) / zoom, top + half, field.offsetHeight - half);
      alter([drag.id], { x: anchored(x, field.offsetWidth), y: anchored(y, field.offsetHeight) });
    };
    const drop = (e) => {
      if (e.pointerId !== drag?.finger) return;
      drag = null;
      m.e.classList.remove('moving');
      again();
    };
    m.e.addEventListener('pointerdown', (e) => {
      if (drag || e.target !== m.e) return; // the board has its own buttons
      const hit = under(e);
      if (hit?.id !== picked) audio.play('ui', { v: 0.4 });
      pick(hit ? hit.id : null);
      again();
      if (!hit) return;
      drag = { ...hit, finger: e.pointerId, x: e.clientX, y: e.clientY };
      m.e.setPointerCapture(e.pointerId);
    });
    m.e.addEventListener('pointermove', move);
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) m.e.addEventListener(k, drop);

    m.e.addEventListener('input', (e) => {
      const { k } = e.target.dataset;
      const v = +e.target.value;
      if (k === 'show' && !picked) {
        S.pads = v;
        alter(CONTROLS, { show: null });
      } else {
        alter(picked ? [picked] : CONTROLS, { [k]: v });
      }
      e.target.setAttribute('value', v); // so that drawing the board again knows what it shows
      e.target.nextElementSibling.textContent = percent(v);
    });
  },
};
