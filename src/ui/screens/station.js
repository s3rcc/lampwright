// The stations of the Lamphouse: one frame, five pages (menus.js), and the door down.
import { G } from '../../core/state.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { R } from '../../render/renderer.js';
import { $ } from '../parts.js';
import { HUB, PAGES, frame, nightView } from '../menus.js';
import { pick } from '../../core/utils.js';
import { tr } from '../../lang/index.js';

export const STATION = {
  station(id) {
    const ids = Object.keys(HUB);
    let m;
    const draw = (top) => {
      this.redraw(frame(id, m.page));
      if (top) for (const q of m.e.querySelectorAll('.scroll,.pg')) q.scrollTop = 0;
    };
    const go = (k) => {
      id = k;
      m.told = null;
      m.page = PAGES[k](draw, this);
      m.on = { ...m.page.on, go: swap, close: () => this.close() };
    };
    const swap = (k) => {
      if (k === id) return;
      go(k);
      draw(true);
      audio.play('door', { v: 0.25, p: 1.6 });
    };
    m = this.open('', {}, { cls: 'hubm' });
    go(id);
    m.turn = (d) => swap(ids[(ids.indexOf(id) + d + ids.length) % ids.length]);
    draw();
    if (input.pad && !input.touch) $('.ribbon .on', m.e)?.focus({ preventScroll: true });
  },

  armoury() {
    this.station('armoury');
  },

  cards() {
    this.station('cards');
  },

  vows() {
    this.station('vows');
  },

  novas() {
    this.station('novas');
  },

  ledger() {
    this.station('ledger');
  },

  descend(go, sure) {
    if (!sure && this.still(() => this.descend(go, 1))) return;
    this.open(
      nightView(),
      {
        t: (k) => {
          this.close();
          audio.play('door');
          go(k);
        },
      },
      { cls: 'descm' },
    );
  },

  hubEnter() {
    R.zoomT = 1.1;
    this.realmCard(
      tr('ui.hubEnter.theLamphouse'),
      G.save.runs
        ? pick([
            tr('ui.hubEnter.theLampIsStill'),
            tr('ui.hubEnter.theKettleRemembersYou'),
            tr('ui.hubEnter.somewhereBelowABell'),
          ])
        : tr('ui.hubEnter.theDescentIsIn'),
    );
    if (!G.save.runs) this.hint('hub');
  },
};
