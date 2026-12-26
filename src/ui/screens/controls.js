// What the keys do, and where the touch buttons stand.
import { store } from '../../core/save.js';
import { input } from '../../core/input.js';
import { img, markup } from '../parts.js';
import { folio, part } from '../frame.js';
import { touchRows, slides } from '../rows.js';
import { tr } from '../../lang/index.js';

const CTRL = [
  ['speed', tr('ui.ctrl.0.1'), 'W A S D', tr('ui.ctrl.0.3')],
  ['mark', tr('ui.ctrl.1.1'), tr('ui.ctrl.1.2'), tr('ui.ctrl.1.3')],
  ['attack', tr('ui.ctrl.2.1'), tr('ui.ctrl.2.2'), 'X'],
  ['special', tr('ui.ctrl.3.1'), tr('ui.ctrl.3.2'), 'Y'],
  ['cast', tr('ui.ctrl.4.1'), 'Q', 'B'],
  ['dash', tr('ui.ctrl.5.1'), tr('ui.ctrl.5.2'), 'A'],
  ['nova', tr('ui.ctrl.6.1'), 'F', 'RT'],
  ['gate', tr('ui.ctrl.7.1'), 'E', 'RB'],
  ['armoury', tr('ui.ctrl.11.1'), 'R', 'LB'],
  ['emo-grin', tr('ui.ctrl.10.1'), 'B', tr('ui.ctrl.10.3')],
  ['dust', tr('ui.ctrl.8.1'), tr('ui.ctrl.8.2'), tr('ui.ctrl.8.3')],
  ['settings', tr('ui.ctrl.9.1'), tr('ui.ctrl.9.2'), tr('ui.ctrl.9.3')],
];
const TIPS = [
  ['omega', tr('ui.controls.holdAttackSpecialOr')],
  ['special', tr('ui.controls.specialsComeBack')],
  ['shield', tr('ui.controls.glowsStands')],
  ['thief', tr('ui.controls.strikingFromBehindDeals')],
  ['dash', tr('ui.controls.youCanDashThrough')],
];

const view = () =>
  folio({
    cls: 'ctrlf',
    title: tr('ui.title.controls'),
    body: markup`
      <div class="pg ctrlp scroll">
        ${
          input.touch
            ? `<section class="well setg">${part('', tr('ui.controls.touch'))}<div class="sets">${touchRows()}</div></section>`
            : ''
        }
        <section class="well tips">
          ${part('', tr('ui.controls.inAFight'))}
          ${TIPS.map(([i, t]) => `<p>${img(i)}<span>${t}</span></p>`).join('')}
        </section>
        <section class="well">
          <table class="ctl keys">
            <thead><tr><th></th><th>${tr('ui.controls.keyboard')}</th><th>${tr('ui.controls.gamepad')}</th></tr></thead>
            <tbody>
              ${CTRL.map(
                (c) => `<tr><td>${img(c[0])}${c[1]}</td><td><kbd>${c[2]}</kbd></td><td><kbd>${c[3]}</kbd></td></tr>`,
              ).join('')}
            </tbody>
          </table>
        </section>
      </div>
    `,
    foot: `<button class="btn sm" data-a="close">${tr('ui.controls.close')}</button>`,
  });

export const CONTROLS_SCREEN = {
  controls() {
    const m = this.open(view(), { arrange: () => this.arrange() }, { cls: 'ctrlm', onClose: store });
    slides(m.e, () => this.layOut());
  },
};
