// How a run ended.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { img, time, markup } from '../parts.js';
import { css, pick } from '../../core/utils.js';
import { DIFF } from '../../game/rules.js';
import { tr, num, someone } from '../../lang/index.js';

/** what became of the fallen, by the scene that shows it (game/scenes/defeats.js) */
const FATE = {
  relit: tr('ui.summary.someoneRelightsTheLamp'),
  undertow: tr('ui.summary.theTideCarriesYou'),
  starfall: tr('ui.summary.theStarsSawThey'),
};

export const SUMMARY = {
  summary(st, then) {
    const s = G.save;
    const rows = [
      ['clock', st.best ? tr('ui.summary.newBestTime') : tr('ui.summary.time'), time(st.time)],
      ['chamber', tr('ui.summary.chambers'), st.rooms],
      ['skull', tr('ui.summary.foesFelled'), st.kills],
      ['might', tr('ui.summary.damageDealt'), num(Math.round(st.dmg))],
      ['claw', tr('ui.summary.damageTaken'), Math.round(st.taken)],
      ['wick', tr('ui.summary.wicksGained'), st.lvl || 1],
      ['ember', tr('ui.summary.longestBlaze'), st.streak || 0],
      ['shield', tr('ui.summary.chambersUnhurt'), st.flawless || 0],
      ['gold', tr('ui.summary.glintsFound'), st.gold],
    ];
    this.open(
      markup`
        <div class="panel end ${st.won ? 'won' : ''}">
          <header>
            <h1>${st.won ? tr('ui.summary.dawn') : tr('ui.summary.theLanternGoesOut')}</h1>
            <p>
              ${
                st.won
                  ? tr('ui.summary.youCarryTheSun')
                  : `${st.by ? tr('ui.summary.youFellTo', { realm: st.realm, room: st.room, by: someone(st.by) }) : tr('ui.summary.youFellInChamber', { realm: st.realm, room: st.room })} ${FATE[G.cine?.id] || pick(Object.values(FATE))}`
              }
            </p>
            <p class="night" style="color:${css(DIFF[st.diff || 'med'].c)}">${DIFF[st.diff || 'med'].name}</p>
          </header>
          <div class="tiles">
            ${rows.map((r) => `<div>${img(r[0])}<b>${r[2]}</b><span>${r[1]}</span></div>`).join('')}
          </div>
          <div class="gain">
            <span>${img('ash', '#cbbbe0')}${tr('ui.summary.ash', { ash: st.ash })}</span>
            <span>${img('shard', '#8affe0')}${tr('ui.summary.starshard', { n: st.shards })}</span>
          </div>
          <footer>
            <button class="btn big" data-a="ok" autofocus>${st.won ? tr('ui.summary.goHome') : tr('ui.summary.wakeInTheLamphouse')}</button>
          </footer>
        </div>
      `,
      {
        ok: () => {
          this.close(true);
          then();
        },
      },
      { close: false, cls: 'endm' },
    );
    store();
    return s;
  },
};
