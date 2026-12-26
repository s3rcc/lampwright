// The Last Ferry in the display: its three parts, how far it has come, and what it needs now. It stands under the name
// of the place and is gone wherever there is no ferry.
import { G } from '../../core/state.js';
import { AT, GOING, berth } from '../../game/run/ferry.js';
import { LEGS, PARTS, SPEED, TURNS, WITH, partAt } from '../../game/run/ferry-sums.js';
import { hypot } from '../../core/utils.js';
import { tr } from '../../lang/index.js';
import { $, img, markup } from '../parts.js';
import { H, set } from '../page.js';

const STEPS = 60; // the bars move in so many steps, so that not every frame writes

export const voyageHtml = () => markup`
  <div class="voyage" role="img" aria-label="${tr('voyage.hud.name')}" hidden>
    <div class="planks">
      ${PARTS.map((k) => markup`<span title="${tr(`voyage.hud.${k}`)}"><i></i></span>`).join('')}
    </div>
    <div class="way"><i></i><b></b></div>
    <small></small>
  </div>
`;

/** remembers its parts */
export function findVoyage(hud) {
  H.voyage = $('.voyage', hud);
  H.planks = [...H.voyage.querySelectorAll('.planks span')];
  H.way = $('.way', H.voyage);
  H.wayF = $('.way i', H.voyage);
  H.wayB = $('.way b', H.voyage);
  H.voyageT = $('small', H.voyage);
}

const isAlone = () =>
  !(G.net.heroes || [G.player]).some((h) => !h.dead && hypot(h.x - berth().x, h.z - berth().z) < WITH);

/** what it does or needs, in a few words */
function now(r, F) {
  if (r.star && F.going === GOING.THERE) {
    return r.star.turn >= TURNS.length
      ? tr('voyage.hud.free')
      : tr('voyage.hud.ram', { n: r.star.turn + 1, of: TURNS.length });
  }
  if (F.going === GOING.DRY) {
    return tr('voyage.hud.dry', { n: F.casks.filter((c) => c.at === AT.IN).length, of: F.casks.length });
  }
  if (F.going !== GOING.SAIL) return tr(`voyage.hud.${F.going}`);
  if (isAlone()) return tr('voyage.hud.alone');
  return F.foes ? tr('voyage.hud.slow', { n: F.foes }) : tr('voyage.hud.sail');
}

/** how far, from 0 to 1: the road, and at the star the work on its shell */
function far(r, F) {
  if (r.star && F.going === GOING.THERE) return Math.min(1, (r.star.turn + r.star.done) / TURNS.length);
  const { from, to } = G.arena.river;
  return Math.min(1, Math.max(0, (F.s - from) / (to - from)));
}

/** the landings on the way as little marks */
function marks() {
  const { from, to, stops } = G.arena.river;
  return stops.map((q) => `<u style="left:${(((q.s - from) / (to - from)) * 100).toFixed(1)}%"></u>`).join('');
}

export function voyage(r) {
  const F = r?.ferry;
  set('voyage', !!F, (v) => {
    H.voyage.hidden = !v;
  });
  if (!F) return;
  const part = partAt(r.hull);
  r.hull.forEach((v, i) => {
    set(`plank${i}`, Math.ceil(v * STEPS), (n) => {
      $('i', H.planks[i]).style.transform = `scaleX(${n / STEPS})`;
      H.planks[i].classList.toggle('gone', !n);
      H.planks[i].classList.toggle('low', n > 0 && n < STEPS * 0.35);
    });
    set(`plankon${i}`, i === part, (on) => H.planks[i].classList.toggle('on', on));
  });
  set('waymarks', `${r.leg}|${r.star && F.going === GOING.THERE}`, () => {
    H.wayB.innerHTML = r.star ? '' : marks();
  });
  set('way', Math.round(far(r, F) * STEPS), (n) => {
    H.way.style.setProperty('--k', n / STEPS);
  });
  set('wayslow', F.going === GOING.SAIL && F.pace < SPEED * 0.65, (v) => H.way.classList.toggle('slow', v));
  set('voyagenow', now(r, F), (v) => {
    H.voyageT.textContent = v;
  });
}

/** the stretches behind the ferry, the one it is on, and the star */
export const stages = (r) =>
  Array.from({ length: LEGS + 1 }, (_, i) => {
    const n = i + 1;
    const here = n === r.leg && r.ferry;
    return `<i class="w ${here ? 'n' : n <= r.leg ? 'd' : ''}">${img(i < LEGS ? 'anchor' : 'star')}</i>`;
  }).join('');
