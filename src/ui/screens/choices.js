// Choosing one of several cards: gifts of the stars, techniques, stardust, Sparks, Callings and Steps.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { audio } from '../../core/audio.js';
import { RARITY_CSS, SPARK_CSS } from '../../constants/rarity.js';
import { STARS, RAR, BOONS, SLOTS, boonText, boonValue } from '../../game/boons.js';
import { img, key, warmStar, bold, hand, markup } from '../parts.js';
import { css, pick } from '../../core/utils.js';
import { CALLINGS, STEP, inWords } from '../../game/heroes.js';
import { suits, SPARK, sparkText } from '../../game/growth.js';
import { tr } from '../../lang/index.js';

/** one line for each star's trick, shown with its gifts */
const WORD = {
  ember: [tr('ui.word.ember.0'), tr('ui.word.ember.1')],
  tide: [tr('ui.word.tide.0'), tr('ui.word.tide.1')],
  storm: [tr('ui.word.storm.0'), tr('ui.word.storm.1')],
  frost: [tr('ui.word.frost.0'), tr('ui.word.frost.1')],
  moth: [tr('ui.word.moth.0'), tr('ui.word.moth.1')],
  thorn: [tr('ui.word.thorn.0'), tr('ui.word.thorn.1')],
  dawn: [tr('ui.word.dawn.0'), tr('ui.word.dawn.1')],
};

/** each Kindling keeps its own number in its star's suit */
const NUM = {};

const CNT = {};

for (const k in BOONS) {
  const s = BOONS[k].star;
  NUM[k] = CNT[s] = (CNT[s] ?? -1) + 1;
}

/** one Kindling as a card */
const boonCard = (b, o = {}) => {
  const d = BOONS[b.id];
  const pose = d.slot || (d.leg ? 'leg' : NUM[b.id] % 2 ? 'boon' : 'omen');
  return {
    art: d.duo ? [`${d.star}-boon`, `${d.star2}-boon`] : [`${d.star}-${pose}`],
    badge: d.slot || (d.leg ? 'crown' : d.duo ? 'twins' : 'passive'),
    no: NUM[b.id],
    name: d.name,
    c: RARITY_CSS[b.rar],
    r: b.rar,
    rank: `${RAR[b.rar]}${b.lvl > 1 ? ` ${tr('ui.boonCard.level', { lvl: b.lvl })}` : ''}`,
    d: boonText(b),
    seal: 1,
    ...o,
  };
};

const SRAR = [tr('ui.srar.0'), tr('ui.srar.1'), tr('ui.srar.2'), tr('ui.srar.3')];

export const CHOICES = {
  boons(star, list, cb, reroll) {
    const S = STARS[star];
    const met = G.save.met[star];
    const line = met ? pick(S.lines) : S.first;
    G.save.met[star] = (met || 0) + 1;
    const own = G.player.boons;
    const cards = (l) =>
      hand(
        l.map((b) => {
          const d = BOONS[b.id];
          const sw = b.swap && own.find((q) => q.id === b.swap);
          const up = b.flare !== undefined;
          return boonCard(b, {
            cls: up ? 'flare' : '',
            ...(up ? { rank: `<s>${RAR[b.flare]}</s> ${RAR[b.rar]}` } : {}),
            foot: sw
              ? `<span class="swap">${tr('ui.boons.replaces', { name: BOONS[sw.id].name })}</span>`
              : d.slot
                ? `${key.has(d.slot) ? key(d.slot) : ''}${tr('ui.boons.changesYour', { SLOTS: SLOTS[d.slot] })}`
                : tr('ui.boons.alwaysOn'),
          });
        }),
      );
    const view = (l) =>
      markup`
        <div class="star" style="--s:${css(S.hex)}">
          <header><h2>${img(star)}${S.name}<small>${S.title}</small></h2><p class="line">${line}</p></header>
          ${cards(l)}
          <footer>
            <p class="word">${img(star)}<span><b>${WORD[star][0]}</b>: ${WORD[star][1]}.</span></p>
            ${
              reroll && G.run?.rerolls > 0
                ? `<button class="btn sm" data-a="re">${img('dice')}${tr('ui.boons.rerollLeft', { rerolls: G.run.rerolls })}</button>`
                : ''
            }
          </footer>
        </div>
      `;
    this.open(
      view(list),
      {
        t: (i) => {
          this.close();
          cb(list[+i]);
          store();
        },

        re: () => {
          const n = reroll();
          if (n) {
            list = n;
            audio.play('deal');
            this.redraw(view(list), { fresh: '.hand' });
          }
        },
      },
      { close: false, cls: 'boonm' },
    );
  },

  /** her gift lies on the floor: fetch her cards */
  near: warmStar,

  choose({ title, sub, icon: ic, items }) {
    this.open(
      markup`
        <div class="panel pick">
          <header>${img(ic, '#ffc65a', 'big')}<h2>${title}</h2><p>${sub}</p></header>
          ${hand(items)}
        </div>
      `,
      {
        t: (i) => {
          this.close();
          items[+i].act();
        },
      },
      { close: false },
    );
  },

  temper(h, l, cb) {
    this.choose({
      title: tr('ui.temper.aNewTechnique'),
      sub: tr('ui.temper.stillHotWhatDoes', { weapon: h.weapon, name: h.name }),
      icon: 'temper',
      items: l.map((t) => ({
        scene: 'forge',
        icon: t.icon,
        no: h.techs.findIndex((q) => q.id === t.id),
        name: t.name,
        d: bold(inWords(G.player.moves, t.d)),
        c: '#ff9a5a',
        rank: h.weapon,
        act: () => cb(t),
      })),
    });
  },

  dust(l, cb) {
    const next = (b) => BOONS[b.id].d(boonValue({ ...b, lvl: b.lvl + 1 }));
    this.choose({
      title: tr('ui.dust.stardust'),
      sub: tr('ui.dust.chooseAKindlingTo'),
      icon: 'dust',
      items: l.map((b) =>
        boonCard(b, {
          rank: tr('ui.dust.level', { lvl: b.lvl, lvl2: b.lvl + 1 }),
          d: `<s>${boonText(b)}</s>${next(b)}`,
          seal: 0,
          act: () => cb(b),
        }),
      ),
    });
  },

  /** a Wick gained: three Sparks, one choice */
  sparks(lvl, roll, cb) {
    let l = roll();
    const r = G.run;
    const p = G.player;
    const view = () =>
      markup`
        <div class="panel pick grow">
          <header>
            <div class="wick">${lvl || img('ember', '#5a2a10')}</div>
            <h2>${lvl ? tr('ui.sparks.yourWickBurnsLonger') : tr('ui.sparks.somebodyBottledThis')}</h2>
            <p>${tr('ui.sparks.chooseASparkIt')}</p>
          </header>
          ${hand(
            l.map((k) => {
              const S = SPARK[k.id];
              const n = p.sparks.filter((q) => q.id === k.id).length;
              return {
                scene: 'wick',
                icon: S.icon,
                no: Object.keys(SPARK).indexOf(k.id),
                name: S.name,
                c: SPARK_CSS[k.rar],
                r: k.rar,
                rank: SRAR[k.rar],
                d: sparkText(k),
                foot: suits(k.id, p.path) ? CALLINGS[p.path].name : n ? tr('ui.sparks.youHave', { n }) : '',
                seal: 1,
              };
            }),
          )}
          ${
            r.rerolls > 0
              ? `<footer><button class="btn sm" data-a="re">${img('dice')}${tr('ui.boons.rerollLeft', { rerolls: r.rerolls })}</button></footer>`
              : ''
          }
        </div>
      `;
    this.open(
      view(),
      {
        t: (i) => {
          this.close();
          cb(l[+i]);
        },

        re: () => {
          if (r.rerolls < 1) return;
          r.rerolls--;
          l = roll();
          audio.play('deal');
          this.redraw(view(), { fresh: '.hand' });
        },
      },
      { close: false, cls: 'growm' },
    );
  },

  paths(lvl, h, cb) {
    this.open(
      markup`
        <div class="panel wide path">
          <header>
            <h2>${tr('ui.paths.whatDoesBecome', { name: h.name })}</h2>
            <p>${tr('ui.paths.wickChooseACalling', { lvl })}</p>
          </header>
          ${hand(
            Object.entries(h.callings).map(([k, q], i) => {
              const s = Object.values(q.steps);
              const f = s[0];
              const c = s.find((o) => o.cap);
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
                d: `<b>${f.name}</b><br>${f.d}<span class="capd">${tr('ui.paths.atWick12', { name: c.name, d: c.d })}</span>`,
              };
            }),
          )}
        </div>
      `,
      {
        t: (k) => {
          this.close();
          cb(k);
        },
      },
      { close: false, cls: 'growm' },
    );
  },

  steps(lvl, path, list, cb) {
    const P = CALLINGS[path];
    const S = Object.keys(P.steps);
    this.open(
      markup`
        <div class="panel pick">
          <header>
            ${img(P.icon, css(P.c), 'big')}
            <h2>${P.name}</h2>
            <p>
              ${
                list.some((k) => STEP[k].cap)
                  ? tr('ui.steps.wickTheCallingEnds', { lvl })
                  : tr('ui.steps.wickLearnOne', { lvl })
              }
            </p>
          </header>
          ${hand(
            list.map((k) => ({
              v: k,
              snd: 'oath',
              scene: CALLINGS[STEP[k].path].scene,
              icon: STEP[k].icon,
              no: S.includes(k) ? S.indexOf(k) : 9,
              name: STEP[k].name,
              c: css(CALLINGS[STEP[k].path].c),
              rank: S.includes(k) ? '' : tr('ui.steps.aLessonFrom', { name: CALLINGS[STEP[k].path].name }),
              r: STEP[k].cap ? 4 : 2,
              d: inWords(G.player.moves, STEP[k].d),
            })),
          )}
        </div>
      `,
      {
        t: (k) => {
          this.close();
          cb(k);
        },
      },
      { close: false, cls: 'growm' },
    );
  },
};
