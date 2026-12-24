// The errands that were taken on, at the side of the screen.
import { G } from '../../core/state.js';
import { castName } from '../../game/folk.js';
import { panel, row, refold } from '../panel.js';
import { active, have, QUESTS } from '../../game/quests.js';
import { tr } from '../../lang/index.js';
import { H, last } from '../page.js';

export const ERRANDS = {
  /** the errands you have taken on. At home they stay on screen; below they open for a moment when one of them moves */
  promises() {
    refold();
    const l = active().slice(0, 4);
    const v = l.map((k) => k + have(k)).join();
    const run = G.mode === 'run';
    if (v === last.qv && run === last.qr) return;
    const moved = last.qv !== undefined && v !== last.qv;
    const old = this.qn || {};
    last.qv = v;
    last.qr = run;
    this.qn = Object.fromEntries(l.map((k) => [k, have(k)]));
    if (!this.promised) {
      this.promised = panel('track', { icon: 'quest', title: tr('ui.promises.title'), small: true });
      H.dock.append(this.promised.el);
    }
    const p = this.promised;
    const ready = l.filter((k) => have(k) >= QUESTS[k].n);
    p.count(l.length ? `${ready.length}/${l.length}` : '');
    // below only the ones that moved: a fight is no time to read a list
    const told = run ? l.filter((k) => old[k] !== undefined && old[k] !== have(k)) : l;
    if (!run || told.length)
      p.rows(
        told
          .map((k) => {
            const n = have(k);
            const q = QUESTS[k];
            const ok = n >= q.n;
            return row({
              icon: ok ? 'ready' : 'quest',
              text: ok ? tr('ui.promises.tell', { castName: castName(q.who) }) : q.goal,
              value: ok ? '' : `${n}/${q.n}`,
              k: `${ok ? 'ready' : ''} ${old[k] !== undefined && old[k] !== n ? 'tick' : ''}`,
            });
          })
          .join(''),
      );
    clearTimeout(this.qt);
    if (!run) {
      p.show(l.length > 0);
      return;
    }
    p.show(l.length > 0 && moved);
    if (!moved) return;
    p.peek(2600);
    this.qt = setTimeout(() => p.show(G.mode !== 'run' && active().length > 0), 2600);
  },
};
