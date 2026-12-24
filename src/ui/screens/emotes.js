// What lies on the emote wheel: pick a place on it, then what goes there.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { EMOJI, EMOTES, placed, signOf, wheelOf } from '../../game/emotes.js';
import { img, markup } from '../parts.js';
import { dial } from '../wheel.js';
import { tr } from '../../lang/index.js';

export const EMOTE_SCREEN = {
  emotes() {
    let place = 0;
    const now = () => wheelOf(G.settings.wheel);
    const nameOf = (id) => (id ? signOf(id).name : tr('ui.emotes.nothing'));

    const all = (title, signs, wheel) => markup`
      <h3>${title}</h3>
      <div class="signs">
        ${Object.entries(signs)
          .map(
            ([id, s]) =>
              `<button class="emt ${wheel.includes(id) ? 'on' : ''}" data-a="put" data-v="${id}" aria-pressed="${wheel.includes(id)}">${img(s.icon)}<b>${s.name}</b></button>`,
          )
          .join('')}
      </div>
    `;
    const view = () => {
      const wheel = now();
      return markup`
        <div class="panel wide wheeling">
          <header><h2>${tr('ui.emotes.title')}</h2></header>
          <div class="cols emotes">
            <div class="turn">
              ${dial(
                wheel,
                (id, i, at) =>
                  `<button class="sign ${i === place ? 'on' : ''} ${id ? '' : 'none'}" style="${at}" data-a="place" data-v="${i}" aria-label="${tr('ui.emotes.place', { n: i + 1, name: nameOf(id) })}" aria-pressed="${i === place}">${id ? img(signOf(id).icon) : ''}</button>`,
                `<span class="hub named"><b>${nameOf(wheel[place])}</b></span>`,
              )}
              <p>${tr('ui.emotes.how')}</p>
            </div>
            <div class="body scroll">
              ${all(tr('ui.emotes.emotes'), EMOTES, wheel)}${all(tr('ui.emotes.emoji'), EMOJI, wheel)}
            </div>
          </div>
          <footer>
            <button class="btn sm warn" data-a="reset">${tr('ui.emotes.reset')}</button>
            <button class="btn sm" data-a="clear">${tr('ui.emotes.clear')}</button>
            <button class="btn sm" data-a="close">${tr('ui.settings.done')}</button>
          </footer>
        </div>
      `;
    };
    const again = () => this.redraw(view());
    const put = (id) => {
      G.settings.wheel = placed(now(), place, id);
      again();
    };
    this.open(
      view(),
      {
        place: (v) => {
          place = +v;
          again();
        },
        put,
        clear: () => put(null),
        reset: () => {
          G.settings.wheel = [];
          again();
        },
      },
      { onClose: store },
    );
  },
};
