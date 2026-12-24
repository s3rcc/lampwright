// What a crown gives the foe that wears it. A new one is one more entry here and its words in src/lang.
//   c, d             colour and what it says about itself
//   onSpawn(e)       it has just been made
//   onHitPlayer(e, hero)   its blow has landed    afterHitPlayer(e)   and the hero's own answers to it are done
//   onDeath(e)       it has fallen. Not called for a friend's foe: only their own game decides what comes of it
import { rand } from '../../core/utils.js';
import { afflict } from '../afflict.js';
import { C } from '../combat/colors.js';
import { hazard } from '../combat/hazards.js';
import { AFFIX } from './registry.js';
import { spawnFoe } from './spawn.js';
import { tr } from '../../lang/index.js';

const leaves = (affliction) => (e, hero) => afflict(hero, affliction, 3, e);

Object.assign(AFFIX, {
  Volatile: {
    c: 0xff6a20,
    d: tr('foes.affix.Volatile.d'),
    onDeath: (e) => hazard({ x: e.x, z: e.z, r: 2.6, delay: 0.9, dmg: 14, c: C.enemy }),
  },
  Swift: {
    c: 0xffe14a,
    d: tr('foes.affix.Swift.d'),
    onSpawn(e) {
      e.haste *= 1.35;
    },
  },
  Vampiric: {
    c: 0xff3a6a,
    d: tr('foes.affix.Vampiric.d'),
    afterHitPlayer(e) {
      e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.04);
    },
  },
  Warded: {
    c: 0xb060ff,
    d: tr('foes.affix.Warded.d'),
    onSpawn(e) {
      e.warded = true;
    },
  },
  Splitting: {
    c: 0x7ce04a,
    d: tr('foes.affix.Splitting.d'),
    onDeath(e) {
      for (let i = 0; i < 2; i++) {
        spawnFoe('thornling', e.x + rand(-1, 1), e.z + rand(-1, 1), { quick: true });
      }
    },
  },
  Dimming: { c: 0x9a7ad8, d: tr('foes.affix.Dimming.d'), onHitPlayer: leaves('gloom') },
  Biting: { c: 0x7fe8ff, d: tr('foes.affix.Biting.d'), onHitPlayer: leaves('chill') },
  Hushing: { c: 0xffd060, d: tr('foes.affix.Hushing.d'), onHitPlayer: leaves('hush') },
});
