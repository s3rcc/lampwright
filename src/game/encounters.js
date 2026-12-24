// Wanderers: somebody in a quiet room, and one choice of what they offer. A new one is one more entry in ENCOUNTERS.
import { G } from '../core/state.js';
import { audio } from '../core/audio.js';
import { pick } from '../core/utils.js';
import { BOONS } from './boons.js';
import { heal } from './combat/blows.js';
import { addFolk, meet, react } from './folk.js';
import { addInteractable, removeInteractable } from './interactables.js';
import { addAsh, addGold, addShard } from './purse.js';
import { giveReward } from './rewards/gifts.js';
import { canRaise } from './rewards/registry.js';
import { rollBoonStar } from './rewards/roll.js';
import { tr } from '../lang/index.js';

/**
 * who (folk.js), icon, d (what they say), c(): the choices { name, d, icon, act(then) }.
 * act returns true when it opens a gift, and calls then itself once that is taken.
 * Runs remember by number whom they have met: add new ones at the end.
 */
export const ENCOUNTERS = [
  {
    who: 'elder',
    icon: 'cast',
    d: tr('run.events.0.d'),

    c: () => [
      {
        name: tr('run.events.0.c.0.name'),
        d: tr('run.events.0.c.0.d'),
        icon: 'heart',

        act: () => {
          G.player.bonusHp += 20;
          G.player.recalc();
          heal(20);
        },
      },
      { name: tr('run.events.0.c.1.name'), d: tr('run.events.0.c.1.d'), icon: 'gold', act: () => addGold(140) },
      {
        name: tr('run.events.0.c.2.name'),
        d: tr('run.events.0.c.2.d'),
        icon: 'shard',

        act: () => {
          const p = G.player;
          p.hp = Math.max(1, p.hp - 15);
          addShard(1);
          addAsh(20);
        },
      },
    ],
  },
  {
    who: 'pip',
    icon: 'moth',
    d: tr('run.events.1.d'),

    c: () => {
      const p = G.player;
      const l = p.boons.filter((b) => !BOONS[b.id].duo && !BOONS[b.id].leg && b.rar < 3);
      return [
        l.length
          ? {
              name: tr('run.events.1.openTheJar'),
              d: tr('run.events.1.yourRisesOneRarity', { name: BOONS[l[0].id].name }),
              icon: 'moth',

              act: () => {
                l[0].rar++;
                p.bonusHp -= 10;
                p.recalc();
              },
            }
          : {
              name: tr('run.events.1.openTheJar'),
              d: tr('run.events.1.moreLumen'),
              icon: 'vial',

              act: () => {
                p.bonusLumen += 20;
                p.recalc();
              },
            },
        {
          name: tr('run.events.1.shakeTheJar'),
          d: tr('run.events.1.n90GlintsFallOut'),
          icon: 'gold',
          act: () => addGold(90),
        },
        {
          name: tr('run.events.1.leaveItBe'),
          d: tr('run.events.1.heal30Life'),
          icon: 'spring',
          act: () => heal(p.maxHp * 0.3),
        },
      ];
    },
  },
  {
    who: 'selka',
    icon: 'nova',
    d: tr('run.events.2.d'),

    c: () => [
      {
        name: tr('run.events.2.c.0.name'),
        d: tr('run.events.2.c.0.d'),
        icon: 'dawn',

        act: (then) => {
          const p = G.player;
          p.hp = Math.max(1, Math.round(p.hp * 0.75));
          giveReward({ kind: 'boon', star: rollBoonStar([]), bonus: 0.6 }, then);
          return true;
        },
      },
      {
        name: tr('run.events.2.c.1.name'),
        d: tr('run.events.2.c.1.d'),
        icon: 'nova',

        act: () => {
          G.player.nova = 100;
          heal(15);
        },
      },
    ],
  },
  {
    who: 'hobb',
    icon: 'temper',
    d: tr('run.events.3.d'),

    c: () => [
      {
        name: tr('run.events.3.c.0.name'),
        d: tr('run.events.3.c.0.d'),
        icon: 'temper',

        act: (then) => {
          giveReward({ kind: 'temper' }, then);
          return true;
        },
      },
      ...(canRaise()
        ? [
            {
              name: tr('run.events.3.c.1.0.name'),
              d: tr('run.events.3.c.1.0.d'),
              icon: 'dust',

              act: (then) => {
                giveReward({ kind: 'dust' }, then);
                return true;
              },
            },
          ]
        : []),
      {
        name: tr('run.events.3.c.2.name'),
        d: tr('run.events.3.c.2.d'),
        icon: 'spring',
        act: () => heal(G.player.maxHp * 0.4),
      },
    ],
  },
];

export function buildEncounter() {
  const r = G.run;
  const l = ENCOUNTERS.filter((_, i) => !r.used.includes(i));
  const ev = pick(l);
  r.used.push(ENCOUNTERS.indexOf(ev));
  const n = addFolk(ev.who, 0, -2.6, Math.PI / 4, { see: 7 });
  const it = addInteractable({
    x: 1.1,
    z: -1.5,
    r: 2.7,
    label: n.c.name,
    sub: tr('run.buildEvent.talk'),
    mark: 'event',
    own: 1,

    act() {
      meet(ev.who);
      G.ui.event(ev, n, ev.c(), () => {
        removeInteractable(it);
        react(n, 'bye');
        audio.play('pickup');
      });
    },
  });
}
