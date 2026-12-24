// A star speaks and lays out her cards. What else a hero gains in a run is in growth.js.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { audio } from '../../core/audio.js';
import { RARITY_CSS } from '../../constants/rarity.js';
import { STARS, RAR, BOONS, SLOTS, boonText } from '../../game/boons.js';
import { img, key, warmStar, hand, markup } from '../parts.js';
import { css, pick } from '../../core/utils.js';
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
export const boonCard = (b, o = {}) => {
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
};
