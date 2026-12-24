// Old Wherry and what is for sale: the ferry stall of a descent, and the smaller one on a landing of the Spire.
import { G } from '../core/state.js';
import { track } from './quests.js';
import { fx } from '../render/fx.js';
import { audio } from '../core/audio.js';
import { pick } from '../core/utils.js';
import { STARS } from './boons.js';
import { heal } from './combat/blows.js';
import { addFolk, lineOf, react } from './folk.js';
import { PER_WICK, gainText, gainWick } from './growth.js';
import { addInteractable, removeInteractable } from './interactables.js';
import { giveReward } from './rewards/gifts.js';
import { canRaise, rewardColor, rewardIcon, rewardLine, rewardName } from './rewards/registry.js';
import { rollBoonStar } from './rewards/roll.js';
import { spendOwed } from './run/owed.js';
import { addWell } from './well.js';
import { emblem } from '../ui/icons.js';
import { tr } from '../lang/index.js';

/** in Glints, before the markup of the realm */
export const PRICES = {
  markup: 1.35,
  perRealm: 0.25, // dearer with every realm further down
  broth: 45,
  sparkGrowth: 1.4, // each one bought makes the next this much dearer
  restock: 45,
  restockGrowth: 1.6,
  shelf: { kindling: 130, bright: 190, temper: 170, heart: 105, vial: 70, dust: 90, spark: 95 },
  stall: { kindling: 120, heart: 100, spark: 80 },
};

export const priced = (n) => Math.round(n * PRICES.markup * (1 + G.run.realm * PRICES.perRealm));

/** pay(cost) takes the Glints, or says no; the trader has a word for either */
const till = (trader) => (cost) => {
  const r = G.run;
  if (r.gold < cost) {
    audio.play('uiNo');
    react(trader, 'poor');
    return false;
  }
  r.gold -= cost;
  track('spend', { v: cost });
  audio.play('coin');
  react(trader, 'buy');
  return true;
};

// ------------------------------------------------------------ what every trader does
const warmBroth = () => ({
  ic: 'spring',
  name: tr('run.buildShop.warmBroth'),
  d: tr('run.buildShop.restore35Life'),
  cost: priced(PRICES.broth),
  off: G.player.hp >= G.player.maxHp,
  act: () => heal(G.player.maxHp * 0.35),
});

const bottledSpark = (first) => {
  let price = first;
  return () => ({
    ic: 'cinder',
    name: tr('run.buildShop.bottledSpark'),
    d: tr('run.buildShop.oneWickMore', { gain: gainText(PER_WICK) }),
    cost: priced(price),
    shut: 1,

    act: () => {
      price = Math.round(price * PRICES.sparkGrowth);
      gainWick();
      spendOwed(() => {});
    },
  });
};

// ------------------------------------------------------------ the two stalls
export function buildShop() {
  const r = G.run;
  const a = G.arena;
  const across = (u, v) => ({ x: v + u * 0.707, z: v - u * 0.707 }); // u runs along the screen, v towards the player
  // the ferryman and his boat at the back, three things for sale in front, everything else is a word with him
  const at = across(0, -2.2);
  const W = addFolk('wherry', at.x, at.z, Math.PI / 4, { lift: 0.3, see: 8 });
  a.prop('punt', at.x, at.z, Math.PI / 4);
  for (const u of [-1.6, 1.6]) {
    const q = across(u, -2.2);
    a.obs.push({ x: q.x, z: q.z, r: 0.9, y: a.hAt(q.x, q.z), h: 2 });
  }
  const well = across(7.2, 0.6);
  a.prop('spring', well.x, well.z, 0, 1, 1.6);
  const pay = till(W);
  let shelf = [];
  let restock = PRICES.restock;
  const sell = (g, i) => {
    const { x, z } = across((i - 1) * 2.9, 2.6);
    const c = rewardColor(g);
    const ic = rewardIcon(g);
    const name = `${g.bonus ? `${tr('run.buildShop.bright')} ` : ''}${rewardName(g)}`;
    const it = {
      x,
      z,
      r: 1.6,
      label: name,
      sub: g.bonus ? tr('run.buildShop.muchBetterOddsOf') : rewardLine(g),
      own: 1,
      mark: ic,
      top: 0,
      ware: 1,
      cost: priced(g.cost),

      draw() {
        const near = G.interact === it;
        const y = 1.62 + Math.sin(G.time * 2 + i) * 0.05;
        const ok = r.gold >= it.cost;
        it.poor = !ok;
        if (near) fx.rune(x, z, 1.05, c, 0.9, 1, 0.5);
        fx.glow(x, y, z, near ? 1.3 : 0.95, c, ok ? 0.35 : 0.15);
        emblem(x, y, z, near ? 0.84 : 0.72, ic, c, ok ? 1 : 0.55);
      },

      act() {
        if (!pay(it.cost)) return;
        removeInteractable(it);
        shelf = shelf.filter((q) => q !== it);
        giveReward(g, () => G.player.recalc());
      },
    };
    return addInteractable(it);
  };
  // always a gift, a way to grow the build, and something plain
  const stock = () => {
    for (const it of shelf) removeInteractable(it);
    const star = () => ({ kind: 'boon', star: rollBoonStar([]), cost: PRICES.shelf.kindling });
    shelf = [
      star(),
      pick([
        { ...star(), cost: PRICES.shelf.bright, bonus: 0.4 },
        { kind: 'temper', cost: PRICES.shelf.temper },
      ]),
      pick([
        { kind: 'heart', cost: PRICES.shelf.heart },
        { kind: 'vial', cost: PRICES.shelf.vial },
        ...(canRaise() ? [{ kind: 'dust', cost: PRICES.shelf.dust }] : []),
      ]),
    ].map(sell);
  };
  stock();
  for (let i = 0; i < 3; i++) {
    const q = across((i - 1) * 2.9, 2.6);
    a.prop('plinth', q.x, q.z, Math.PI / 4, 1, 0.55);
  }
  const spark = bottledSpark(PRICES.shelf.spark);
  const trade = () => [
    warmBroth(),
    spark(),
    {
      ic: 'dice',
      name: tr('run.buildShop.newStock'),
      d: tr('run.buildShop.changeWhatStandsOn'),
      cost: priced(restock),

      act: () => {
        restock = Math.round(restock * PRICES.restockGrowth);
        audio.play('bell', { v: 0.5, p: 1.6 });
        stock();
      },
    },
  ];
  const by = across(0, -0.2);
  addInteractable({
    x: by.x,
    z: by.z,
    r: 2.1,
    label: W.c.name,
    sub: tr('run.buildShop.talkAndTrade'),
    mark: 'shop',
    own: 1,
    act: () => G.ui.trade(W, lineOf('wherry'), trade, pay),
  });
  addWell(well.x, well.z);
}

/** Old Wherry gets everywhere there is a purse */
export function buildStall([x, z, yaw]) {
  const W = addFolk('wherry', x, z, yaw, { lift: 0, see: 8 });
  const pay = till(W);
  const spark = bottledSpark(PRICES.stall.spark);
  const star = rollBoonStar([]);
  const sold = {};
  const list = () => [
    warmBroth(),
    {
      ic: star,
      name: tr('rush.stall.kindlingOf', { name: STARS[star].name }),
      d: STARS[star].title,
      cost: priced(PRICES.stall.kindling),
      off: sold.star,
      shut: 1,

      act: () => {
        sold.star = 1;
        giveReward({ kind: 'boon', star }, () => G.player.recalc());
      },
    },
    spark(),
    {
      ic: 'heart',
      name: tr('rush.stall.heartwick'),
      d: tr('rush.stall.n25MaxLife'),
      cost: priced(PRICES.stall.heart),
      off: sold.heart,

      act: () => {
        sold.heart = 1;
        giveReward({ kind: 'heart' }, () => G.player.recalc());
      },
    },
  ];
  addInteractable({
    x: x + Math.sin(yaw) * 1.2,
    z: z + Math.cos(yaw) * 1.2,
    r: 2.4,
    label: W.c.name,
    sub: tr('run.buildShop.talkAndTrade'),
    mark: 'shop',
    own: 1,
    n: W,
    act: () => G.ui.trade(W, lineOf('wherry'), list, pay),
  });
}
