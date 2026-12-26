// The stations of the Lamphouse: one frame, five pages (menus.js), the Vow Altar, and the door down.
import { G } from '../../core/state.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { R } from '../../render/renderer.js';
import { $ } from '../parts.js';
import { HUB, PAGES, frame } from '../menus.js';
import { altarPage } from '../pages/altar.js';
import { VIGIL, VOYAGE, nightView } from '../pages/night.js';
import { DIFF } from '../../game/rules.js';
import { pick } from '../../core/utils.js';
import { tr } from '../../lang/index.js';

export const STATION = {
  station(id) {
    const ids = Object.keys(HUB);
    let m;
    /** top: true, or the class of the part that starts from its top again */
    const draw = (top) => {
      this.redraw(frame(id, m.page), { on: m });
      const part = top === true ? '' : `.${top}`;
      if (top) for (const q of m.e.querySelectorAll(`${part}.scroll, ${part} .scroll`)) q.scrollTop = 0;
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
    // the one who is chosen may stand at the far end of a list
    $('.scroll .on', m.e)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (input.pad && !input.touch) $('.ribbon .on', m.e)?.focus({ preventScroll: true });
  },

  armoury() {
    this.station('armoury');
  },

  cards() {
    this.station('cards');
  },

  /** embark: { label, go } where a descent or a climb can start from here */
  vows(embark) {
    let m;
    const page = altarPage(() => this.redraw(page.view(), { on: m }), embark?.label);
    const go = () => {
      this.close();
      embark.go();
    };
    m = this.open(page.view(), { ...page.on, embark: go }, { cls: 'altarm', onClose: embark?.back });
  },

  novas() {
    this.station('novas');
  },

  ledger() {
    this.station('ledger');
  },

  descend(go, sure) {
    if (!sure && this.still(() => this.descend(go, 1))) return;
    this.night(go);
  },

  /** the same window for a night at the lamp */
  vigil(go, sure) {
    if (!sure && this.still(() => this.vigil(go, 1))) return;
    this.night(go, VIGIL);
  },

  /** and for a voyage */
  voyage(go, sure) {
    if (!sure && this.still(() => this.voyage(go, 1))) return;
    this.night(go, VOYAGE);
  },

  /** way: the words that go with it (pages/night.js) */
  night(go, way) {
    let level = DIFF[G.save.difficulty] ? G.save.difficulty : 'med';
    let m;
    const draw = () => this.redraw(nightView(level, way), { on: m });
    const leave = () => {
      this.close();
      audio.play('door');
      go(level);
    };
    m = this.open(
      nightView(level, way),
      {
        lvl: (k) => {
          level = k;
          draw();
        },
        vows: () => this.vows({ label: way?.go || tr('menus.nightView.embark'), go: leave, back: draw }),
        go: leave,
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
