// The places where a hero grows during a run. What is offered is always dealt as tarot cards; the place says what kind of gift it
// is: a smithy for a Technique, a chart of the sky for Stardust, a chapel for a Calling, and the Calling's own book for its lessons.
// Everything about the places is in growth.css; the grounds come from tools/smithy.js and tools/print/windows.py.
import { G } from '../../core/state.js';
import { css } from '../../core/utils.js';
import { BOONS, boonText, boonValue } from '../../game/boons.js';
import { MILE } from '../../game/growth.js';
import { CALLINGS, STEP, inWords } from '../../game/heroes.js';
import { tr } from '../../lang/index.js';
import { topWindow } from '../page.js';
import { bold, hand, img, markup, pic, scene } from '../parts.js';
import { boonCard } from './choices.js';

/** how long the chosen card is struck before the window goes. ms */
const STRIKE = 340;
/** more levels than this are told by the number alone */
const STARS_SHOWN = 6;

const ground = (id) => scene(id, 'ground');

/** a star for each level a Kindling has, and one for the level it would gain */
const levels = (n) =>
  n < STARS_SHOWN
    ? `<i class="lv">${Array.from({ length: n + 1 }, (_, i) => `<i class="${i < n ? 'y' : 'new'}"></i>`).join('')}</i>`
    : '';

/** the Wicks of a Calling as candles: those behind you burn */
const candles = (lvl) =>
  `<ol class="mile">${Object.keys(MILE)
    .map((at) => `<li class="${at <= lvl ? 'lit' : ''} ${at == lvl ? 'now' : ''}">${img('wick')}<b>${at}</b></li>`)
    .join('')}</ol>`;

export const GROWTH = {
  /** a window of this kind: the card that is chosen is struck first, then the window goes and the hero has it */
  grow(html, cb) {
    this.open(
      html,
      {
        t: (v, b) => {
          const m = topWindow();
          m.on = {};
          b.classList.add('struck');
          m.e.classList.add('chosen');
          const done = () => {
            if (topWindow() !== m) return; // something else has closed it meanwhile
            this.close();
            cb(v);
          };
          if (G.settings.reduced) done();
          else setTimeout(done, STRIKE);
        },
      },
      { close: false, cls: 'growm' },
    );
  },

  temper(h, l, cb) {
    this.grow(
      markup`
        <div class="stage smithy">
          ${ground('smithy')}
          <header>
            <h2>${tr('ui.temper.aNewTechnique')}</h2>
            <p>${tr('ui.temper.stillHotWhatDoes', { weapon: h.weapon, name: h.name })}</p>
          </header>
          ${hand(
            l.map((t) => ({
              snd: 'ui',
              scene: 'forge',
              icon: t.icon,
              no: h.techs.findIndex((q) => q.id === t.id),
              name: t.name,
              c: '#ff9a5a',
              rank: h.weapon,
              d: bold(inWords(G.player.moves, t.d)),
            })),
          )}
          <div class="anvil a-${h.arm}">
            ${pic(`${h.arm}_${G.player.aspect.id}`)}${img('temper', '', 'hammer')}
            ${Array.from({ length: 9 }, (_, i) => `<i class="spk" style="--k:${i}"></i>`).join('')}
          </div>
        </div>
      `,
      (i) => cb(l[+i]),
    );
  },

  dust(l, cb) {
    const next = (b) => BOONS[b.id].d(boonValue({ ...b, lvl: b.lvl + 1 }));
    this.grow(
      markup`
        <div class="stage heaven">
          ${ground('chart')}
          <header>
            <h2>${tr('ui.dust.stardust')}</h2>
            <p>${tr('ui.dust.chooseAKindlingTo')}</p>
          </header>
          ${hand(
            l.map((b) =>
              boonCard(b, {
                snd: 'rare',
                rank: tr('ui.dust.level', { lvl: b.lvl, lvl2: b.lvl + 1 }),
                d: `<s>${boonText(b)}</s>${next(b)}`,
                foot: levels(b.lvl),
                seal: 0,
              }),
            ),
          )}
        </div>
      `,
      (i) => cb(l[+i]),
    );
  },

  paths(lvl, h, cb) {
    this.grow(
      markup`
        <div class="stage chapel">
          ${ground('chapel')}
          <header>
            <h2>${tr('ui.paths.whatDoesBecome', { name: h.name })}</h2>
            <p>${tr('ui.paths.wickChooseACalling', { lvl })}</p>
          </header>
          ${pic(`f_${h.id}_${G.player.aspect.id}`, 'who-am-i')}
          ${hand(
            Object.entries(h.callings).map(([k, q], i) => {
              const s = Object.values(q.steps);
              const cap = s.find((o) => o.cap);
              return {
                v: k,
                snd: 'oath',
                scene: q.scene,
                icon: q.icon,
                no: i,
                name: q.name,
                c: css(q.c),
                r: 4,
                rank: `“${q.line}”`,
                d: `<b>${s[0].name}</b><br>${s[0].d}<span class="capd">${tr('ui.paths.atWick12', { name: cap.name, d: cap.d })}</span>`,
              };
            }),
          )}
        </div>
      `,
      cb,
    );
  },

  steps(lvl, path, list, cb) {
    const P = CALLINGS[path];
    const S = Object.keys(P.steps);
    const capstone = list.some((k) => STEP[k].cap);
    this.grow(
      markup`
        <div class="stage tome ${capstone ? 'capstone' : ''}" style="--c:${css(P.c)}">
          ${ground('book')}
          <header>
            <span class="plate1">${scene(P.scene)}${img(P.icon, '', 'em')}</span>
            <h2>${P.name}</h2>
            <em class="vow1">“${P.line}”</em>
            <p>${capstone ? tr('ui.steps.wickTheCallingEnds', { lvl }) : tr('ui.steps.wickLearnOne', { lvl })}</p>
            ${candles(lvl)}
          </header>
          ${hand(
            list.map((k) => {
              const from = CALLINGS[STEP[k].path];
              return {
                v: k,
                snd: 'oath',
                scene: from.scene,
                icon: STEP[k].icon,
                no: S.includes(k) ? S.indexOf(k) : 9,
                name: STEP[k].name,
                c: css(from.c),
                rank: S.includes(k) ? '' : tr('ui.steps.aLessonFrom', { name: from.name }),
                r: STEP[k].cap ? 4 : 2,
                d: inWords(G.player.moves, STEP[k].d),
              };
            }),
          )}
        </div>
      `,
      cb,
    );
  },
};
