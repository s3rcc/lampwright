// How long what is out of the second hand still lasts, as a small ring round its picture: seconds for an engine that
// burns, one piece for each blow of an arm. What is worn has a second ring inside, its hull. It stands near the hero
// while the thing is out; the button beside the others only has the number.
import { fighting } from '../../game/spare/hand.js';
import { countOf, isWorn, shareOf } from '../../game/spare/spares.js';
import { $, img, markup } from '../parts.js';
import { H, page, pop, set } from '../page.js';

const LOW = 0.25; // from this share on it is a warning
const LAST = 5; // the last seconds or blows are counted out loud
const GAP = 1.1; // between two blows, in hundredths of the ring

const ring = (name, r) => `<circle class="${name}" cx="32" cy="32" r="${r}" pathLength="100"/>`;

export const gaugeHtml = () => markup`
  <div class="gauge" hidden>
    <div>
      <svg viewBox="0 0 64 64">
        ${ring('bed', 28)}${ring('lasts', 28)}${ring('notch', 28)}
        <g>${ring('inner', 21.5)}${ring('hulls', 21.5)}</g>
      </svg>
      <i></i>
    </div>
    <strong></strong>
  </div>
`;

/** remembers its parts */
export function findGauge(hud) {
  H.gauge = $('.gauge', hud);
  for (const [k, s] of Object.entries({
    gaI: 'i',
    gaN: 'strong',
    gaLasts: '.lasts',
    gaNotch: '.notch',
    gaHull: '.hulls',
  })) {
    H[k] = $(s, H.gauge);
  }
}

/** share: how much of a ring is full, 0 to 1 */
const fill = (circle, share) => {
  circle.style.strokeDasharray = `${share * 100} 200`;
};

export function gauge(p) {
  const s = p.spare?.out ? p.spare : null;
  set('gauge', s?.id || '', (v) => {
    H.gauge.hidden = !v;
    page.hud.classList.toggle('gauged', !!v);
    if (!v) return;
    H.gaI.innerHTML = img(s.def.icon);
    H.gauge.classList.toggle('worn', isWorn(s.def));
    // a gap after each blow; seconds run without any
    H.gaNotch.style.strokeDasharray = s.def.burns ? '0 200' : `${GAP} ${100 / s.def.most - GAP}`;
  });
  if (!s) return;
  set('gaugerest', !fighting(), (v) => H.gauge.classList.toggle('rests', v));
  set('gaugeleft', s.id + Math.ceil(s.left), () => {
    H.gaN.textContent = countOf(s);
    H.gauge.classList.toggle('low', shareOf(s) < LOW);
    if (s.left <= LAST) pop(H.gaN);
  });
  set('gaugering', Math.round(shareOf(s) * 400), (v) => fill(H.gaLasts, v / 400));
  if (!isWorn(s.def)) return;
  set('gaugehull', s.id + Math.ceil(s.hull), () => {
    const k = Math.max(0, s.hull / s.def.hull);
    fill(H.gaHull, k);
    H.gauge.classList.toggle('frail', k < LOW);
  });
}
