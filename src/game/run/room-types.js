// What each kind of place does. A new kind is one more entry here, its name in constants/rooms.js, and a door that
// leads to it.
import { G } from '../../core/state.js';
import { audio, music } from '../../core/audio.js';
import { REALM_ORDER, ROOM_STATE, ROOM_TYPE } from '../../constants/rooms.js';
import { CALLS, MINIS, RELIT, parts } from '../bosses.js';
import { buildEncounter } from '../encounters.js';
import { spawnFoe } from '../foes/spawn.js';
import { bossOf, modeOf } from '../modes.js';
import { addAsh, addShard } from '../purse.js';
import { buildSaint } from '../saint/saint.js';
import { buildShop } from '../shop.js';
import { bossDown, bossIntro } from './bossfight.js';
import { openDoors } from './doors.js';
import { buildRoads, fightRoads } from './two-roads.js';
import { buildCrossing, fightCrossing, tickCrossing } from './crossing.js';
import { castOff } from './ferry.js';
import { buildStand, endStand, fightStand, tickStand } from './laststand.js';
import { buildWatch, endWatch, fightWatch, kindle, tickWatch } from './watch.js';
import { planWaves, spawnWave } from './waves.js';
import { tr } from '../../lang/index.js';

/** a boss, whoever it calls, and who gets up in its place */
const bossCast = (id, restless) => [...parts(id), ...(CALLS[id] || []), ...(restless ? [RELIT[id]] : [])];

/** nobody to fight: the doors stand open as soon as the hero has arrived */
const quiet = {
  arena: 'quiet',
  quiet: true,
  begin(r) {
    r.state = ROOM_STATE.QUIET;
    openDoors();
  },
};

/** waves of foes. How well the hero knows what is coming decides how loud the music starts */
const waves = {
  arena: 'combat',
  build: planWaves,
  foes: (r) => r.plan.flat().map((q) => q.id),

  begin(r) {
    r.state = ROOM_STATE.FIGHT;
    music.target = r.type === ROOM_TYPE.ELITE || r.waves < 2 ? 1 : 0.8;
    audio.play('battle', { v: 0.8 });
    spawnWave();
    if (G.save.runs === 1 && r.depth === 1) G.ui.hint('intro');
  },

  fight(r, live) {
    if (r.wave < r.waves && !r.pend && live <= (r.wave ? 1 : 0)) {
      spawnWave();
      audio.play('wave', { v: 0.75 });
      if (r.wave >= r.waves) music.target = 1;
      return false;
    }
    return !live && !r.pend && r.wave >= r.waves;
  },
};

/** a ferry lies there until somebody rings its bell */
const sailing = {
  quiet: true,
  foes: (r) => [...r.plan.flat().map((q) => q.id), ...(r.star ? ['starstone', 'starspire'] : [])],

  begin(r) {
    r.state = ROOM_STATE.QUIET;
  },

  start: {
    go: castOff,
    vote: () => tr('voyage.vote'),
    ready: (o) => tr('voyage.ready', o),
    soon: (o) => tr('voyage.leaving', o),
  },
};

/**
 * arena: which plan the map generator draws     quiet: nobody fights here
 * tag(): the words shown on entering            build(r): what is set up while the screen is dark
 * foes(r): whose models are made ready          begin(r): the hero has arrived
 * fight(r, live): every frame of the fight, with the number of living foes; true when it is won
 * won(r): then happens this, in place of clearRoom()      pay(r): what it is worth on top
 * tick(r, dt): every frame, whatever the state and on every machine
 * start: a place that begins when its hero is ready, or all of them: go(), and the words for the vote on it
 */
export const ROOM_TYPES = {
  [ROOM_TYPE.COMBAT]: waves,

  [ROOM_TYPE.ELITE]: { ...waves, tag: () => tr('run.enterRoom.crownedFoes') },

  [ROOM_TYPE.ROADS]: {
    ...waves,
    arena: 'roads',
    build: buildRoads,

    begin(r) {
      if (!r.roads) {
        waves.begin(r);
        return;
      }
      r.state = ROOM_STATE.FIGHT;
      music.target = 0.7;
      audio.play('battle', { v: 0.8 });
    },

    fight: (r, live) => (r.roads ? fightRoads(r, live) : waves.fight(r, live)),
  },

  [ROOM_TYPE.GUARDIAN]: {
    arena: 'mini',
    tag: () => tr('run.enterRoom.somethingLargeIsBreathing'),
    foes: (r) => [MINIS[REALM_ORDER[r.realm]]],

    begin(r) {
      r.state = ROOM_STATE.FIGHT;
      music.target = 1;
      const f = spawnFoe(MINIS[REALM_ORDER[r.realm]], 0, -2);
      G.bosses = [f];
      G.ui.bossCard(f.def.name, tr('run.updateRun.guardianOfTheWay'));
      audio.play('roar', { v: 0.7 });
    },

    fight(r, live) {
      if (live && G.bosses[0].dead) {
        for (const e of G.enemies) {
          if (!e.dead && e.minion) {
            e.hp = 0;
            e.dead = true;
            e.deadT = 0;
          }
        }
      }
      return !live && !r.pend;
    },

    pay(r) {
      addShard(1);
      addAsh(8 + r.realm * 4);
    },
  },

  [ROOM_TYPE.BOSS]: {
    arena: 'boss',
    tag: (r) => (r.restless ? tr('run.restless.tag') : ''),
    foes: (r) => bossCast(bossOf(r), r.restless),
    begin: bossIntro,
    fight: () => G.bosses.every((b) => b.dead),
    won: bossDown,
  },

  // quiet until somebody lights the lamp
  [ROOM_TYPE.VIGIL]: {
    arena: 'vigil',
    quiet: true,
    build: buildWatch,
    foes: (r) => [...r.plan.flat().map((q) => q.id), MINIS[REALM_ORDER[r.realm]]],
    tick: tickWatch,
    fight: fightWatch,

    begin(r) {
      r.state = ROOM_STATE.QUIET;
    },

    start: {
      go: kindle,
      vote: () => tr('vigil.vote'),
      ready: (o) => tr('vigil.ready', o),
      soon: (o) => tr('vigil.lighting', o),
    },

    pay(r) {
      endWatch(r);
      modeOf(r).payForBoss(r);
      modeOf(r).afterBoss(r);
    },
  },

  [ROOM_TYPE.VOYAGE]: {
    ...sailing,
    arena: 'river',
    build: buildCrossing,
    tick: tickCrossing,
    fight: fightCrossing,
    pay: (r) => modeOf(r).payForBoss(r),
  },

  [ROOM_TYPE.STAR]: {
    ...sailing,
    arena: 'star',
    build: buildStand,
    tick: tickStand,
    fight: fightStand,

    pay(r) {
      endStand(r);
      modeOf(r).payForBoss(r);
      modeOf(r).afterBoss(r);
    },
  },

  [ROOM_TYPE.SHOP]: { ...quiet, build: buildShop },
  [ROOM_TYPE.EVENT]: { ...quiet, build: buildEncounter },
  [ROOM_TYPE.REST]: quiet,
  [ROOM_TYPE.FORTUNE]: { ...quiet, tag: () => tr('saint.tag'), build: buildSaint },
};
