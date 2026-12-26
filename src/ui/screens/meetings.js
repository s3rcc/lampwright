// Meeting somebody on the way: a story with a choice, and a trader.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { $, img, pic, bold, hand, price, markup } from '../parts.js';
import { tr } from '../../lang/index.js';
import { stack, topWindow } from '../page.js';

export const MEETINGS = {
  event(ev, n, items, then) {
    this.hush();
    this.open(
      markup`
        <div class="panel pick event">
          <header class="who">
            ${pic(n.id)}
            <div><h2>${n.c.name}</h2><small>${n.c.title}</small><p class="story runy">${ev.d}</p></div>
          </header>
          ${hand(
            items.map((t, i) => ({ scene: 'night', icon: t.icon, no: i, name: t.name, d: bold(t.d), c: '#b088ff' })),
          )}
        </div>
      `,
      {
        t: (i) => {
          this.close();
          if (!items[+i].act(then)) {
            then();
          } else if (!stack.length) {
            then();
          }
          store();
        },
      },
      { close: false },
    );
  },

  /** a word with a trader: their face, what they say, and a short list of what else they do */
  trade(n, line, list, pay) {
    this.hush();
    let said = line;
    const view = () =>
      markup`
        <div class="panel trade">
          <header class="who">
            ${pic(n.id)}
            <div><h2>${n.c.name}</h2><small>${n.c.title}</small><p class="story runy">${said}</p></div>
          </header>
          <div class="svc">
            ${list()
              .map(
                (r, i) =>
                  markup`
                    <button data-a="b" data-v="${i}" data-key="${i + 1}" ${r.off ? 'disabled' : ''} data-snd="ui">
                      ${img(r.ic)}
                      <span><b>${r.name}</b><small>${bold(r.d)}</small></span>
                      ${price('gold', r.cost, G.run.gold)}
                    </button>
                  `,
              )
              .join('')}
          </div>
          <footer>
            <span class="have">${img('gold')}<b>${G.run.gold}</b></span>
            <button class="btn sm" data-a="close">${tr('ui.trade.leave')}</button>
          </footer>
        </div>
      `;
    this.open(view(), {
      b: (i) => {
        const r = list()[+i];
        const ok = pay(r.cost);
        said = this.sp?.t || said;
        if (ok && r.shut) {
          this.close();
          r.act();
          return;
        }
        if (ok) r.act();
        this.redraw(view());
        if (!ok) $('.trade', topWindow().e).classList.add('no');
      },
    });
  },
};
