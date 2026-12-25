// The descent: three realms of eight places each, and a boss at the end of every one.
import { G, later } from '../../core/state.js';
import { emit } from '../../core/events.js';
import { store } from '../../core/save.js';
import { fx } from '../../render/fx.js';
import { R } from '../../render/renderer.js';
import { audio, music } from '../../core/audio.js';
import { rand, irand, pick, chance } from '../../core/utils.js';
import { GAME_MODE } from '../../constants/modes.js';
import { REALM_ORDER, ROOMS_PER_REALM, ROOM_STATE, ROOM_TYPE } from '../../constants/rooms.js';
import { REALMS } from '../../world/realms.js';
import { THEMES } from '../../world/themes.js';
import { cure } from '../afflict.js';
import { STARS } from '../boons.js';
import { bossInfo } from '../bosses.js';
import { ENTER, checkpoint, forget } from '../checkpoint.js';
import { C } from '../combat/colors.js';
import { heal } from '../combat/blows.js';
import { check } from '../growth.js';
import { mine } from '../heroes.js';
import { enterHub } from '../hub.js';
import { bossOf, registerMode } from '../modes.js';
import { party } from '../party.js';
import { addAsh, addShard } from '../purse.js';
import { track } from '../quests.js';
import { placeGift } from '../rewards/gifts.js';
import { rollBoonStar, rollReward } from '../rewards/roll.js';
import { OMEN, diff } from '../rules.js';
import { placeHero, setArena, transition, warmFoes } from '../scene.js';
import { playScene } from '../scenes/play.js';
import { MOMENT } from '../scenes/registry.js';
import { openDoors } from './doors.js';
import { lairOf, noteLair } from './lairs.js';
import { newRun } from './new-run.js';
import { spendOwed } from './owed.js';
import { bossDoor } from './restless.js';
import { ROOM_TYPES } from './room-types.js';
import { tr } from '../../lang/index.js';

const LAST_REALM = REALM_ORDER.length - 1;
const MIDWAY = 3; // the chamber before the middle of a realm: its doors lead to a guardian, a wanderer and the Saint
const ROADS_ROOM = 5; // where several heroes find two roads instead of an ordinary chamber, once in every realm

function start({ level } = {}) {
  if (!G.net.start(GAME_MODE.DESCENT, level)) return;
  newRun(level);
  transition(() =>
    enterRoom({
      type: ROOM_TYPE.COMBAT,
      reward: { kind: 'boon', star: G.run.first || pick(Object.keys(STARS)) },
    }),
  );
}

// ------------------------------------------------------------ places
export function enterRoom(d) {
  checkpoint('room', d);
  const r = G.run;
  const s = G.save;
  const v = s.vows;
  const p = G.player;
  if (d.type === ROOM_TYPE.REALM) {
    r.realm++;
    r.room = 1;
    track('realm', { id: REALM_ORDER[r.realm] });
  } else {
    r.room++;
  }
  const realm = REALM_ORDER[r.realm];
  const L = REALMS[realm];
  const n = r.room;
  const next = n === ROOMS_PER_REALM ? 1 : n === MIDWAY ? 3 : n === 6 || n === 7 ? 1 : 2 + (chance(0.55) ? 1 : 0);
  r.type = n === ROOMS_PER_REALM ? ROOM_TYPE.BOSS : d.type === ROOM_TYPE.REALM ? ROOM_TYPE.COMBAT : d.type;
  if (!Object.hasOwn(ROOM_TYPES, r.type)) r.type = ROOM_TYPE.COMBAT; // a door from a friend's newer or older game
  if (r.type === ROOM_TYPE.ROADS && G.net.heads < 2) r.type = ROOM_TYPE.COMBAT; // the friends have left at the door
  r.reward = d.reward;
  r.depth = r.realm * ROOMS_PER_REALM + n;
  r.roomHurt = false;
  r.wm = 0;
  r.fightT = 0;
  r.omen = d.omen || null;
  r.omenD = OMEN[d.omen] || null;
  const D = diff();
  const om = r.omenD;
  r.haste = (v.haste || 0) * 0.12 + D.haste + (om?.haste || 0);
  if (om?.bonus && d.reward) d.reward.bonus = (d.reward.bonus || 0) + om.bonus;
  r.cleared = false;
  r.hpScale = [1, 1.75, 2.75][r.realm] * (1 + n * 0.055) * (1 + (v.life || 0) * 0.15) * D.hp;
  r.foeDmg = [1, 1.35, 1.7][r.realm] * (1 + (v.pain || 0) * 0.2) * D.dmg * (om?.dmg || 1);
  s.bestDepth = Math.max(s.bestDepth, r.depth);
  const kind = ROOM_TYPES[r.type];
  const boss = r.type === ROOM_TYPE.BOSS;
  const theme = r.themes[r.realm][n > 4 ? 1 : 0];
  const a = setArena({
    realm,
    theme,
    kind: kind.arena,
    seed: irand(1, 1e9),
    doors: next,
    level: r.depth,
    not: r.pat,
    pattern: d.pattern,
  });
  r.pat = a.pattern;
  placeHero(p, a.entry.x, a.entry.z);
  cure();
  p.arrive();
  mine(p.hid).best = Math.max(mine(p.hid).best, r.depth);
  music.set(L.song);
  music.target = kind.quiet ? 0.15 : 0.35;
  audio.duckTo(1);
  G.maxAtk = Math.max(2, 3 + r.realm + D.atk) + party().atk;
  r.wave = 0;
  r.waves = kind.quiet ? 0 : 1;
  r.t = 0;
  r.pend = 0;
  r.state = ROOM_STATE.ENTER;
  r.next = null;
  G.runStats.rooms++;
  const T = THEMES[realm][theme];
  if (n === 1) {
    G.ui.realmCard(L.name, `${T.name}: ${T.sub || L.sub}`);
  } else if (n === 5) {
    G.ui.realmCard(T.name, T.sub);
  } else {
    G.ui.roomTag(om && !boss ? tr('run.enterRoom.omen', { name: om.name }) : kind.tag?.(r) || '');
  }
  buildDoors();
  if (boss) a.doorsVisible(false);
  store();
  kind.build?.(r);
  if (kind.foes) warmFoes(kind.foes(r));
  if (r.depth === 1) playScene(MOMENT.START);
  else if (d.type === ROOM_TYPE.REALM) playScene(MOMENT.REALM);
}

/** a fight, a word or a wager */
function midwayDoor(i) {
  if (i === 1) {
    return { type: ROOM_TYPE.EVENT, reward: null, icon: 'event', c: 0xc8b0ff, label: tr('run.buildDoors.aWanderer') };
  }
  if (i === 2) {
    return {
      type: ROOM_TYPE.FORTUNE,
      reward: null,
      icon: 'saint',
      c: 0xffb84a,
      label: tr('saint.door'),
      sub: tr('saint.doorSub'),
    };
  }
  return {
    type: ROOM_TYPE.GUARDIAN,
    reward: { ...rollReward([{ kind: 'gold' }, { kind: 'ash' }, { kind: 'vial' }]), bonus: 0.3 },
    label: tr('run.buildDoors.guardian'),
  };
}

function buildDoors() {
  const r = G.run;
  const D = G.arena.doors;
  const n = r.room;
  r.doors = [];
  const taken = [];
  D.forEach((d, i) => {
    let t;
    if (n === ROOMS_PER_REALM) {
      t =
        r.realm < 2
          ? {
              type: ROOM_TYPE.REALM,
              reward: { kind: 'boon', star: pick(Object.keys(STARS)) },
              icon: 'gate',
              c: 0xffd060,
              label: REALMS[REALM_ORDER[r.realm + 1]].name,
            }
          : null;
    } else if (n === ROOMS_PER_REALM - 1) {
      const id = bossOf(r);
      const door = {
        type: ROOM_TYPE.BOSS,
        reward: { kind: 'boon' },
        icon: 'skull',
        c: 0xff3a50,
        label: G.save.met[id] ? bossInfo(id).name : tr('run.buildDoors.aGreatShapeWaiting'),
      };
      t = bossDoor(door, id);
    } else if (n === ROOMS_PER_REALM - 2) {
      t = { type: ROOM_TYPE.SHOP, reward: null, icon: 'shop', c: 0x8affc0, label: tr('run.buildDoors.theFerryStall') };
    } else if (n === MIDWAY) {
      t = midwayDoor(i);
    } else {
      const rw = i === 0 && n % 2 ? { kind: 'boon', star: null } : rollReward(taken);
      if (rw.kind === 'boon' && !rw.star) Object.assign(rw, { star: rollBoonStar(taken) });
      taken.push(rw);
      const el = n >= 4 && chance(0.4 * (1 + (G.save.vows.elite || 0) * 0.3));
      if (el) rw.bonus = 0.25;
      t = { type: el ? 'elite' : 'combat', reward: rw };
      if (r.depth > 1 && !taken.om && chance(0.5)) {
        taken.om = 1;
        t.omen = pick(
          Object.keys(OMEN).filter(
            (k) => k !== r.lastOmen && !(el && k === 'hunt') && !(OMEN[k].bonus && rw.kind !== 'boon'),
          ),
        );
        r.lastOmen = t.omen;
      }
      if (n + 1 === ROADS_ROOM && G.net.heads > 1) {
        rw.bonus = 0.25; // a longer way pays like Crowned foes
        Object.assign(t, { type: ROOM_TYPE.ROADS, sub: tr('run.openDoors.twoRoads') });
      }
    }
    if (!t) return;
    r.doors.push({ d, t, open: false });
  });
}

// ------------------------------------------------------------ after a boss, and the end
function payForBoss(r) {
  addShard(2 + r.realm);
  addAsh(30 + r.realm * 20);
}

function afterBoss(r) {
  if (r.realm === LAST_REALM) {
    r.done = true;
    later(3.4, () => victory());
    return;
  }
  const q = (r.due = { kind: 'boon', star: rollBoonStar([]), bonus: 0.6 });
  later(2.6, () =>
    spendOwed(() => {
      heal(G.player.maxHp * 0.45);
      music.set(REALM_ORDER[r.realm]);
      music.target = 0.2;
      placeGift(0, 0, q, () => openDoors());
    }),
  );
}

function finish(won) {
  forget();
  const s = G.save;
  const st = G.runStats;
  const r = G.run;
  st.won = won;
  st.realm = REALMS[REALM_ORDER[r.realm]].name;
  st.room = r.room;
  st.diff = r.diff;
  s.clears ||= {};
  s.reach ||= {};
  s.reach[r.diff] = Math.max(s.reach[r.diff] || 0, r.depth);
  if (won) {
    mine(G.player.hid).wins++;
    track('win');
    s.wins++;
    s.clears[r.diff] = (s.clears[r.diff] || 0) + 1;
    s.times ||= {};
    if (!s.times[r.diff] || st.time < s.times[r.diff]) s.times[r.diff] = st.time;
    if (!s.bestTime || st.time < s.bestTime) {
      s.bestTime = st.time;
      st.best = true;
    }
  }
  check();
  store();
  emit('runEnded', st);
  return st;
}

function victory() {
  const r = G.run;
  r.state = ROOM_STATE.WON;
  G.cutscene = 0;
  G.player.inv = 99;
  fx.wave(0, 0, 20, C.gold, 1.5, 0.2, 2);
  audio.play('nova');
  music.set('dawn');
  music.target = 0.8;
  R.satT = 1.15;
  for (let i = 0; i < 12; i++) {
    later(i * 0.16, () => {
      fx.light(0, 5, 0, C.gold, 20, 1.2, 5);
      fx.burst({ n: 30, x: rand(-6, 6), z: rand(-6, 6), y: 0.2, c: C.gold, sp: 3, up: 9, grav: -1, life: 2 });
    });
  }
  // a scene is a breath of its own
  later(G.settings.scenes ? 1.1 : 2.2, () => {
    const facts = { first: !G.save.wins };
    const st = finish(true);
    playScene(MOMENT.WON, () => G.ui.summary(st, () => goHome({ from: 'won', ...facts })), { stay: true, facts });
  });
}

/** the window is closed: back to the isle, and what happens there first */
function goHome(facts) {
  R.satT = 1;
  transition(() => {
    enterHub();
    playScene(MOMENT.HOME, null, { alone: true, facts });
  });
}

function lose() {
  const st = finish(false);
  R.satT = 0.15;
  later(0.7, () => {
    const id = playScene(MOMENT.LOST, () => G.ui.summary(st, () => goHome({ from: 'lost' })), {
      stay: true,
    });
    if (id) R.satT = 0.45; // a scene is dark enough by itself
  });
}

ENTER.room = enterRoom;

registerMode(GAME_MODE.DESCENT, {
  home: 0,
  start,
  setUp() {},
  enter: enterRoom,
  bossOf: lairOf,
  realmOf: (r) => REALM_ORDER[r.realm],

  /** next time another hall waits at the end of this realm, and in this hall the other boss */
  onBossMet: (r) => noteLair(r, G.save),
  payForBoss,
  afterBoss,
  lose,
});
