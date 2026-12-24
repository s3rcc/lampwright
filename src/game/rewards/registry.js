// Everything a gift can hold. A new reward is one more entry here, its name in src/lang and its picture in the icons.
import { G } from '../../core/state.js';
import { track } from '../quests.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { irand, rgb, chance, shuffle } from '../../core/utils.js';
import { STARS, BOONS, gainBoon, offers } from '../boons.js';
import { C } from '../combat/colors.js';
import { heal } from '../combat/blows.js';
import { addAsh, addGold, addShard } from '../purse.js';
import { tr } from '../../lang/index.js';

/** now and then a star is generous: a card burns up one rarity as it is shown */
const flare = (l) => {
  for (const b of l) {
    if (b.rar < 3 && !BOONS[b.id].duo && !BOONS[b.id].leg && chance(0.09)) {
      b.flare = b.rar;
      b.rar++;
      break;
    }
  }
  return l;
};

/** Kindlings that a gift of Stardust can raise */
const raisable = (p) => p.boons.filter((b) => !BOONS[b.id].leg && !BOONS[b.id].duo);
/** Stardust is only worth offering when there is a Kindling to raise */
export const canRaise = () => raisable(G.player).length > 0;

/**
 * name, icon, c (colour), d (what it says under the name)
 * weight(p, r): how often a door promises it; 0 is never. The order of the entries is part of what a seed means
 * give({ p, r, reward, bonus }, done): hand it over; done() when the player has it
 */
export const REWARDS = {
  boon: {
    name: tr('run.reward.boon.name'),
    icon: 'passive',
    c: 0xffe0a0,
    d: tr('run.reward.boon.d'),
    weight: () => 5,
    give({ p, r, reward, bonus: extra }, done) {
      const s = reward.star;
      track('star', { id: s });
      const bonus = (reward.bonus || 0) + (extra || 0);
      const n = 3 - (G.save.vows.choice ? 1 : 0);
      let l = offers(s, n, bonus);
      if (!l.length) {
        heal(20);
        done();
        return;
      }
      flare(l);
      G.ui.boons(
        s,
        l,
        (b) => {
          gainBoon(b);
          fx.px('spark', p.x, 0.1, p.z, STARS[s].col, 0.05, undefined, p);
          fx.wave(p.x, p.z, 4, STARS[s].col, 0.5);
          fx.boom(p.x, p.z, 1.2, STARS[s].col, 0.3);
          done();
        },
        () => (r.rerolls > 0 ? (r.rerolls--, flare(offers(s, n, bonus))) : null),
      );
    },
  },
  temper: {
    name: tr('run.reward.temper.name'),
    icon: 'temper',
    c: 0xff9a5a,
    d: tr('run.reward.temper.d'),
    weight: (p, r) => (r.tempers < 3 && r.room > 0 ? 1.5 : 0),
    give({ p, r }, done) {
      const l = p.moves.techs.filter((t) => !p.tmp.has(t.id));
      if (!l.length) {
        addGold(100);
        done();
        return;
      }
      G.ui.temper(p.hero, shuffle(l.slice()).slice(0, 3), (t) => {
        p.tmp.add(t.id);
        r.tempers++;
        track('temper');
        p.recalc();
        audio.play('temper', { v: 0.45 });
        done();
      });
    },
  },
  dust: {
    name: tr('run.reward.dust.name'),
    icon: 'dust',
    c: 0xd8b0ff,
    d: tr('run.reward.dust.d'),
    weight: (p) => (p.boons.length > 1 ? 1.5 : 0),
    give({ p }, done) {
      const l = raisable(p);
      if (!l.length) {
        addGold(60);
        done();
        return;
      }
      G.ui.dust(shuffle(l.slice()).slice(0, 3), (b) => {
        b.lvl++;
        p.recalc();
        done();
      });
    },
  },
  heart: {
    name: tr('run.reward.heart.name'),
    icon: 'heart',
    c: 0xff5a6a,
    d: tr('run.reward.heart.d'),
    weight: () => 1.3,
    give({ p }, done) {
      p.bonusHp += 25;
      p.recalc();
      audio.play('heal');
      fx.number(p.x, 2.5, p.z, 0, C.heal, 1.1, '+25');
      G.ui.toast(tr('run.give.heartwick'), tr('run.give.maxLifeRisesBy'));
      done();
    },
  },
  vial: {
    name: tr('run.reward.vial.name'),
    icon: 'vial',
    c: 0x7fd4ff,
    d: tr('run.reward.vial.d'),
    weight: () => 1,
    give({ p }, done) {
      p.bonusLumen += 20;
      p.recalc();
      audio.play('heal', { p: 1.3 });
      G.ui.toast(tr('run.give.lumenVial'), tr('run.give.maxLumenRisesBy'));
      done();
    },
  },
  gold: {
    name: tr('run.reward.gold.name'),
    icon: 'gold',
    c: 0xffd060,
    d: tr('run.reward.gold.d'),
    weight: () => 1.4,
    give({ r, reward }, done) {
      addGold(reward.v || irand(70, 95) + r.realm * 15);
      done();
    },
  },
  ash: {
    name: tr('run.reward.ash.name'),
    icon: 'ash',
    c: 0xc8b8d8,
    d: tr('run.reward.ash.d'),
    weight: () => 0.9,
    give({ r }, done) {
      const v = irand(14, 20) + r.realm * 6;
      addAsh(v);
      audio.play('pickup');
      G.ui.toast(tr('run.give.ash'), tr('run.give.itStaysWithYou', { v }));
      done();
    },
  },
  shard: {
    name: tr('run.reward.shard.name'),
    icon: 'shard',
    c: 0x8affe0,
    d: tr('run.reward.shard.d'),
    weight: () => 0.45,
    give(_, done) {
      addShard(1);
      audio.play('pickup', { p: 1.3 });
      G.ui.toast(tr('run.give.starshard'), tr('run.give.n1ItStaysWith'));
      done();
    },
  },
};

// how a promised reward { kind, star, bonus } looks
export const starOf = (reward) => STARS[reward.star];
const isBoon = (reward) => reward.kind === 'boon';
export const rewardColor = (reward) => rgb(isBoon(reward) ? starOf(reward).hex : REWARDS[reward.kind].c);
export const rewardIcon = (reward) => (isBoon(reward) ? reward.star : REWARDS[reward.kind].icon);
export const rewardName = (reward) =>
  isBoon(reward) ? tr('run.nameOf.kindlingOf', { name: starOf(reward).name }) : REWARDS[reward.kind].name;
export const rewardLine = (reward) => (isBoon(reward) ? starOf(reward).title : REWARDS[reward.kind].d);
