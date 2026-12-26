// The lamp of a Vigil: how much oil it has, which wave is there, and a mark for each of the three watches. It stands
// under the name of the place and is gone wherever there is no lamp.
import { FULL, LOW } from '../../game/run/vigil-light.js';
import { WATCHES } from '../../game/run/vigil.js';
import { tr } from '../../lang/index.js';
import { $, img, markup } from '../parts.js';
import { H, set } from '../page.js';

export const oilHtml = () => markup`
  <div class="oil" role="img" aria-label="${tr('vigil.oil.name')}" hidden>
    ${img('lantern')}
    <span><i></i></span>
    <small></small>
  </div>
`;

/** remembers its parts */
export function findOil(hud) {
  H.oil = $('.oil', hud);
  H.oilF = $('i', H.oil);
  H.oilT = $('small', H.oil);
}

const stage = (r, L) =>
  r.cleared
    ? tr('vigil.oil.kept')
    : !L.lit
      ? tr('vigil.oil.unlit')
      : L.guardian
        ? tr('vigil.oil.guardian')
        : tr('vigil.oil.wave', { n: Math.max(1, r.wave), of: r.waves });

export function oil(r) {
  const L = r?.lamp;
  set('oil', !!L, (v) => {
    H.oil.hidden = !v;
  });
  if (!L) return;
  set('oilleft', Math.round(L.oil * 2), (v) => {
    H.oilF.style.transform = `scaleX(${v / 2 / FULL})`;
  });
  set('oillow', L.lit && L.oil < LOW, (v) => H.oil.classList.toggle('low', v));
  set('oilstage', stage(r, L), (v) => {
    H.oilT.textContent = v;
  });
}

/** the three watches: kept, burning, still to come */
export const watches = (r) =>
  WATCHES.map((_, i) => {
    const n = i + 1;
    const now = n === r.watch && r.lamp;
    return `<i class="w ${now ? 'n' : n <= r.watch ? 'd' : ''}">${img('lantern')}</i>`;
  }).join('');
