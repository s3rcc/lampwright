import { go } from './foes/poses.js';
import { G } from '../core/state.js';
import { fx } from '../render/fx.js';
import { C } from './combat/colors.js';
import { eachHero } from './combat/space.js';
import { hurtHero } from './combat/blows.js';
import { rgb, rand, chance, TAU } from '../core/utils.js';
import { DEF } from './foes/registry.js';
import { RED, dmgOf, snd, done, strike, rush, shot, shockring, blink } from './foes/attacks.js';
import { dist, aimAt, turn, fwd, move, wait, approach, strafe } from './foes/steering.js';
import { spawnFoe } from './foes/spawn.js';
import { lob } from './foes/ordinary.js';
import { spinBeams } from './bosses/kit.js';
import '../models/bosses/wood.js';
import '../models/bosses/brass.js';
import '../models/bosses/abyss.js';
import '../models/bosses/wood2.js';
import '../models/bosses/brass2.js';
import '../models/bosses/abyss2.js';
import '../models/bosses/relit-wood.js';
import '../models/bosses/relit-brass.js';
import '../models/bosses/relit-abyss.js';
import './bosses/wood.js';
import './bosses/brass.js';
import './bosses/abyss.js';
import './bosses/wood2.js';
import './bosses/brass2.js';
import './bosses/abyss2.js';
import './bosses/relit-wood.js';
import './bosses/relit-brass.js';
import './bosses/relit-abyss.js';
import { smash } from './bosses/ink.js';
import { tr } from '../lang/index.js';

// ================================================================ MINIBOSSES
const mini = (id, o) => {
  DEF[id] = Object.assign({ mini: true, mass: 6, cost: 9 }, o);
};

mini('rootmother', {
  name: tr('bosses.rootmother.name'),
  model: 'sporecap',
  scale: 2.5,
  hp: 1050,
  armor: 130,
  dmg: 14,
  sp: 1.9,
  r: 0.42,
  h: 1.35,
  soul: 0xb8f060,
  tint: 0x9ad070,
  pose: (r, e, d) => DEF.sporecap.pose(r, e, d),

  *ai(e) {
    let i = 0;
    for (;;) {
      const k = i++ % 4;
      e.tok = true;
      if (k === 0) {
        for (let j = 0; j < 2; j++) {
          go(e, 'wind', 8);
          yield* wait(e, 0.65, (q) => {
            e.hop = Math.sin(q * 3.14) * 1.2;
            fx.circ(e.x, e.z, 3, RED, 0.95, q);
            move(e, aimAt(e), 2.5);
          });
          e.hop = 0;
          go(e, 'hit', 40);
          e.rig.squash(0.72, 0.3);
          snd(e, 'slam', 0.9);
          fx.shake(0.6);
          smash(e.x, e.z, 3, C.thorn);
          eachHero((hero) => dist(e, hero) < 3.3 && hurtHero(hero, dmgOf(e, 1.2), e));
          shockring(e.x, e.z, { r0: 2, r1: 11, v: 8.5, dmg: dmgOf(e), from: e });
          yield* wait(e, 0.5);
        }
      } else if (k === 1) {
        go(e, 'wind', 8);
        yield* wait(e, 0.5);
        go(e, 'hit', 30);
        for (let j = 0; j < 9; j++) {
          const p = e.target;
          const a = rand(TAU);
          const q = j % 3 ? rand(1, 5) : 0;
          lob(e, p.x + Math.sin(a) * q, p.z + Math.cos(a) * q, { t: 1, r: 1.7, y: 3, c: rgb(0xb8f060) });
          yield* wait(e, 0.13);
        }
      } else if (k === 2) {
        let a = aimAt(e);
        go(e, 'wind');
        yield* wait(e, 0.5, (q) => fx.rune(e.x, e.z, 3, RED, q));
        for (let j = 0; j < 26; j++) {
          a += 0.41;
          for (const o of [0, Math.PI]) {
            shot(e, { ang: a + o, sp: 6, c: C.thorn, size: 0.36, life: 2.4, snd: 'arrow' });
          }
          yield* wait(e, 0.075);
        }
      } else {
        snd(e, 'roar', 0.6, 1.3);
        go(e, 'wind');
        yield* wait(e, 0.6);
        for (let j = 0; j < 4; j++) {
          const q = G.arena.randomPoint(1, e.target, 3);
          spawnFoe('thornling', q.x, q.z, { minion: e.uid });
        }
      }
      done(e);
      yield* approach(e, 5, 1.6);
      yield* wait(e, 0.5);
    }
  },
});
mini('colossus', {
  name: tr('bosses.colossus.name'),
  model: 'sentinel',
  scale: 1.85,
  hp: 1250,
  armor: 200,
  dmg: 16,
  sp: 2.5,
  r: 0.6,
  h: 2.0,
  soul: 0xffa040,
  tint: 0xffc890,
  pose: (r, e, d) => DEF.sentinel.pose(r, e, d),

  *ai(e) {
    let i = 0;
    for (;;) {
      const k = i++ % 4;
      e.tok = true;
      if (k === 0) {
        for (let j = 0; j < 3; j++) {
          go(e, 'up', 10);
          yield* wait(e, j ? 0.42 : 0.7, (q) => {
            turn(e);
            fx.circ(e.x, e.z, 2.2, RED, 0.9, q);
          });
          go(e, 'slam', 40);
          snd(e, 'bell', 0.9, 0.8 + j * 0.12);
          fx.shake(0.45);
          fx.climax(e.x, e.z, 0.3);
          shockring(e.x, e.z, {
            r1: 13,
            v: 8,
            dmg: dmgOf(e),
            from: e,
            c: C.ember,
            th: 0.5,
            gap: { ang: aimAt(e) + rand(-1.2, 1.2), half: 0.45 },
          });
        }
        yield* wait(e, 0.7);
      } else if (k === 1) {
        yield* rush(e, { t: 0.7, len: 14, v: 20, w: 1.2, wall: 2.2, rec: 0.4, lead: 0.2 });
      } else if (k === 2) {
        yield* approach(e, 4.5, 2);
        yield* strike(e, { r: 5, half: 1.2, t: 0.62, lunge: 7, rec: 0.1, snd: 'heavy' });
        yield* strike(e, {
          wind: 'wind2',
          hit: 'hit2',
          dir: -1,
          r: 5,
          half: 1.2,
          t: 0.45,
          lunge: 8,
          rec: 0.1,
          snd: 'heavy',
        });
        yield* strike(e, {
          shape: 'line',
          wind: 'up',
          hit: 'slam',
          len: 10,
          w: 1.1,
          t: 0.6,
          rec: 0.9,
          snd: 'slam',
        });
      } else {
        go(e, 'roar');
        snd(e, 'gear', 0.8);
        yield* wait(e, 0.5);
        for (let j = 0; j < 2; j++) {
          const q = fwd(e, 1, j ? 2.4 : -2.4);
          spawnFoe('cogwheel', q.x, q.z, { quick: true, minion: e.uid });
        }
      }
      done(e);
      yield* strafe(e, 0.9, 4, 7);
    }
  },
});
mini('maw', {
  name: tr('bosses.maw.name'),
  model: 'watcher',
  scale: 2.1,
  hp: 1450,
  armor: 160,
  dmg: 17,
  sp: 2.4,
  r: 0.55,
  h: 2.1,
  soul: 0xff5a90,
  tint: 0xd8a0ff,
  pose: (r, e, d) => DEF.watcher.pose(r, e, d),

  *ai(e) {
    let i = 0;
    for (;;) {
      const k = i++ % 4;
      e.tok = true;
      if (k === 0) {
        yield* spinBeams(e, {
          n: 4,
          L: 15,
          w: 0.55,
          t: 1,
          d: 3.4,
          sp: 0.75 * (chance(0.5) ? 1 : -1),
          c: rgb(0xff4a80),
        });
      } else if (k === 1) {
        for (let j = 0; j < 4; j++) {
          go(e, 'wind');
          yield* wait(e, 0.4, (q) => {
            turn(e, 8);
            fx.cone(e.x, e.z, 9, e.yaw, 0.6, RED, 0.5, q);
          });
          go(e, 'hit', 40);
          for (const o of [-0.5, -0.25, 0, 0.25, 0.5]) {
            shot(e, { ang: e.yaw + o + (j % 2) * 0.125, sp: 9, c: rgb(0xff70c0), size: 0.42 });
          }
        }
      } else if (k === 2) {
        for (let j = 0; j < 3; j++) {
          const p = e.target;
          const a = rand(TAU);
          yield* blink(e, p.x + Math.sin(a) * 4, p.z + Math.cos(a) * 4, 0.2);
          e.yaw = aimAt(e);
          yield* strike(e, { shape: 'circle', r: 3.4, t: 0.6, wind: 'wind', rec: 0.15, snd: 'slam' });
        }
        yield* wait(e, 0.8);
      } else {
        go(e, 'wind');
        yield* wait(e, 0.5);
        for (let j = 0; j < 2; j++) {
          const q = G.arena.randomPoint(1, e.target, 4);
          spawnFoe('jelly', q.x, q.z, { minion: e.uid });
        }
      }
      done(e);
      yield* strafe(e, 1, 5, 8);
    }
  },
});

// ================================================================ who waits in which theme
/** two for every hall; run/lairs.js says whose turn it is */
export const BOSSES = {
  chapel: ['vesper', 'ewald'],
  hollow: ['groth', 'morchel'],
  briar: ['hesk', 'harrow'],
  tombs: ['ossuar', 'halvard'],
  foundry: ['vharok', 'brannock'],
  archive: ['twins', 'quillon'],
  reef: ['ormgrath', 'ysmere'],
  wreck: ['ygrith', 'holm'],
  trench: ['orrhal', 'vael'],
};

/** who does not stay down when Restless (run/restless.js), and who gets up in their place */
export const RELIT = {
  harrow: 'harrowRelit',
  halvard: 'halvardRelit',
  orrhal: 'orrhalRelit',
  vesper: 'vesperRelit',
  vharok: 'vharokRelit',
  vael: 'vaelRelit',
  morchel: 'morchelRelit',
  quillon: 'quillonRelit',
  holm: 'holmRelit',
  groth: 'grothRelit',
  brannock: 'brannockRelit',
  ormgrath: 'ormgrathRelit',
  ewald: 'ewaldRelit',
  ossuar: 'ossuarRelit',
  ysmere: 'ysmereRelit',
  hesk: 'heskRelit',
  twins: 'twinsRelit',
  ygrith: 'ygrithRelit',
};

export const hallOf = (id) => Object.keys(BOSSES).find((hall) => BOSSES[hall].includes(id));

export const MINIS = { wood: 'rootmother', brass: 'colossus', abyss: 'maw' };

/** what the health bar, the door and the ledger call them */
export const bossInfo = (id) =>
  id === 'twins'
    ? { name: tr('bosses.bossInfo.name'), title: 'the Clockwork Twins', soul: DEF.cinder.soul }
    : { name: DEF[id].name, title: DEF[id].title, soul: DEF[id].soul };

export const parts = (id) => (id === 'twins' ? ['cinder', 'rime'] : [id]);
/** extra foes a boss can call, built ahead so a phase change never hitches */
export const CALLS = {
  vesper: ['husk'],
  groth: ['sporecap'],
  hesk: ['wisp'],
  orrhal: ['tentacle'],
  ewald: ['husk'],
  morchel: ['sporecap'],
  brannock: ['cogwheel'],
  quillon: ['sootpriest'],
  holm: ['knight'],
  ossuarRelit: ['headstone'],
  ysmereRelit: ['partner'],
};

/** spawn the boss (or pair) and hand back the list for the health bar */
export function summonBoss(id) {
  if (id === 'twins') {
    const a = spawnFoe('cinder', -5.2, -2.2);
    const b = spawnFoe('rime', -2.2, -5.2);
    a.twin = b;
    b.twin = a;
    return [a, b];
  }
  const at = DEF[id].at || [-4.6, -4.6];
  return [spawnFoe(id, at[0], at[1])];
}
