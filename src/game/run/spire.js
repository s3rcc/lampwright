// The Climb: the Ninefold Spire, a boss on every floor in a random order, and a landing to breathe on between them.
// gatehall (three gifts) -> floor 1 -> landing (one gift of three, a well, somebody to talk to) -> floor 2 ->
// ... -> the top
// A climb is a run with r.rush set, so weapons, gifts, Paths, Vows and difficulty all work exactly as they do
// on the Descent.
import { G, later } from '../../core/state.js';
import { emit } from '../../core/events.js';
import { store } from '../../core/save.js';
import { audio, music } from '../../core/audio.js';
import { rgb, irand, pick, chance, shuffle, rand } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { R } from '../../render/renderer.js';
import { GAME_MODE } from '../../constants/modes.js';
import { ROOM_STATE, ROOM_TYPE } from '../../constants/rooms.js';
import { ROOMS } from '../../world/spire.js';
import { THEMES } from '../../world/themes.js';
import { cure } from '../afflict.js';
import { STARS } from '../boons.js';
import { BOSSES, bossInfo } from '../bosses.js';
import { ENTER, checkpoint, forget } from '../checkpoint.js';
import { loseChest } from '../chests.js';
import { C } from '../combat/colors.js';
import { heal } from '../combat/blows.js';
import { addFolk, meet, react } from '../folk.js';
import { check } from '../growth.js';
import { enterHub } from '../hub.js';
import { addInteractable, removeInteractable } from '../interactables.js';
import { registerMode } from '../modes.js';
import { party } from '../party.js';
import { addAsh, addShard } from '../purse.js';
import { track } from '../quests.js';
import { placeGift } from '../rewards/gifts.js';
import { canRaise } from '../rewards/registry.js';
import { rollBoonStar } from '../rewards/roll.js';
import { diff } from '../rules.js';
import { addSaint } from '../saint/saint.js';
import { placeHero, setArena, transition, warmFoes } from '../scene.js';
import { playScene } from '../scenes/play.js';
import { MOMENT } from '../scenes/registry.js';
import { buildStall } from '../shop.js';
import { addWell } from '../well.js';
import { openDoors } from './doors.js';
import { newRun } from './new-run.js';
import { spendOwed } from './owed.js';
import { bossDoor } from './restless.js';
import { ROOM_TYPES } from './room-types.js';
import { tr } from '../../lang/index.js';

/** how far up. Endless opens once somebody has stood on the roof */
export const LENGTH = {
  short: { name: tr('rush.length.short.name'), n: 3, d: tr('rush.length.short.d'), icon: 'gate' },
  full: { name: tr('rush.length.full.name'), n: 9, d: tr('rush.length.full.d'), icon: 'spire' },
  endless: { name: tr('rush.length.endless.name'), n: Infinity, d: tr('rush.length.endless.d'), icon: 'crowns' },
};

export const openLength = (k) => k !== 'endless' || (G.save.rush?.clears?.full || 0) > 0;
const HALLS = ['gallery', 'furnace', 'crown'];
const act = (r) => (r.rush.n === 3 ? r.floor - 1 : Math.floor(((r.floor - 1) % 9) / 3));
export const ALL = Object.values(BOSSES).flat();
const HEAT = rgb(0xff6a24);
const seed = () => irand(1, 1e9);

/** which boss waits on each floor. Never the same one twice until everybody has been met */
const deal = (r) => {
  if (r.order.length <= r.floor) {
    const l = shuffle(ALL.slice());
    if (l[0] === r.order[r.order.length - 1]) l.push(l.shift());
    r.order.push(...l);
  }
  return r.order[r.floor];
};

/** what a climb is made of, for the one who starts it and for a friend who joins */
function setUp(r, { len }) {
  const id = Object.hasOwn(LENGTH, len ?? '') ? len : 'short';
  Object.assign(r, { rush: { id, n: LENGTH[id].n }, floor: 0, order: [], kinds: [], bossId: null });
  r.themes = [HALLS, HALLS, HALLS];
  (G.save.rush ||= { runs: 0, best: {}, clears: {}, times: {} }).runs++;
  store();
}

function start({ len = 'short', level } = {}) {
  if (!openLength(len) && !G.net.guest) len = 'full';
  if (!G.net.start(GAME_MODE.SPIRE, level, len)) return;
  setUp(newRun(level), { len });
  transition(gatehall);
}

const base = (type, theme, kind, n) => {
  const r = G.run;
  const p = G.player;
  const D = diff();
  const v = G.save.vows;
  r.type = type;
  r.realm = Math.min(2, act(r) || 0);
  r.room = r.floor;
  r.depth = r.floor * 2 + (type === ROOM_TYPE.BOSS ? 0 : 1);
  r.roomHurt = false;
  r.fightT = 0;
  r.wm = 0;
  r.omen = r.omenD = null;
  r.cleared = false;
  r.reward = { kind: 'boon' };
  r.next = null;
  r.waves = r.wave = r.pend = r.t = 0;
  r.haste = (v.haste || 0) * 0.12 + D.haste;
  const f = Math.max(1, r.floor);
  r.hpScale = (0.7 + f * 0.2) * (1 + (v.life || 0) * 0.15) * D.hp;
  r.foeDmg = (0.85 + f * 0.09) * (1 + (v.pain || 0) * 0.2) * D.dmg;
  const a = setArena({ realm: 'spire', theme, kind, seed: seed(), doors: 1, level: f });
  placeHero(p, a.entry.x, a.entry.z);
  cure();
  p.arrive();
  G.maxAtk = Math.max(2, 3 + r.realm + D.atk) + party().atk;
  r.state = ROOM_STATE.ENTER;
  audio.duckTo(1);
  store();
  return a;
};

const way = (a, t) => {
  G.run.doors = a.doors.map((d) => ({ d, t, open: false }));
};

// ------------------------------------------------------------ landings
function gatehall() {
  checkpoint('gatehall');
  const r = G.run;
  const a = base(ROOM_TYPE.REST, 'gallery', 'gatehall');
  music.set('brass');
  music.target = 0.3;
  G.ui.realmCard(
    tr('rush.gatehall.theNinefoldSpire'),
    LENGTH[r.rush.id].name +
      '. ' +
      pick([
        tr('rush.gatehall.theDoorShutsBy'),
        tr('rush.gatehall.warmStoneSomethingBreathing'),
        tr('rush.gatehall.takeWhatTheLast'),
      ]),
  );
  const S = a.spots;
  const l = [
    { kind: 'boon', star: r.first || rollBoonStar([]) },
    { kind: 'temper' },
    { kind: 'boon', star: rollBoonStar([]) },
  ];
  S.gifts.forEach(([x, z], i) => placeGift(x, z, l[i]));
  cresset(S.who, tr('rush.gatehall.takeAllThreeYou'));
  toFloor(a);
  playScene(MOMENT.START);
}

/** the way up is barred by nothing but the smell */
function toFloor(a) {
  const r = G.run;
  const id = deal(r);
  const known = G.save.met[id];
  const door = {
    icon: 'skull',
    c: 0xff3a50,
    type: ROOM_TYPE.BOSS,
    reward: null,
    label: tr('rush.toFloor.floor', {
      floor: r.floor + 1,
      name: known ? bossInfo(id).name : tr('rush.toFloor.somethingLarge'),
    }),
    sub: known ? bossInfo(id).title || tr('rush.toFloor.itIsWaiting') : tr('rush.toFloor.youHaveNotMet'),
    go: enterFloor,
  };
  way(a, bossDoor(door, id));
}

function cresset([x, z, yaw], hail) {
  const n = addFolk('cresset', x, z, yaw, { see: 7, hail });
  addInteractable({
    x: x + Math.sin(yaw),
    z: z + Math.cos(yaw),
    r: 2.2,
    label: n.c.name,
    sub: tr('rush.cresset.talk'),
    own: 1,
    n,

    act: () => {
      meet('cresset');
      react(n, 'bye');
    },
  });
}

/** the landing halfway up, once in every nine floors */
const isMiddle = (floor, n) => ((floor - 1) % 9) + 1 === Math.floor(Math.min(n, 9) / 2);

/** the landings that are wide enough for the One-Armed Saint and its keeper */
const ROOMY = ['loft', 'stair'];

function landing(want) {
  checkpoint('landing', typeof want === 'string' ? want : null);
  const r = G.run;
  const T = HALLS[r.rush.n === 3 ? Math.min(2, r.floor) : Math.floor((r.floor % 9) / 3)];
  const middle = isMiddle(r.floor, r.rush.n);
  const kinds = middle ? ROOMY : ['loft', 'stair', 'eye'];
  const kind = typeof want === 'string' ? want : pick(kinds.filter((k) => k !== r.kinds[r.kinds.length - 1]));
  r.kinds.push(kind);
  const a = base(ROOM_TYPE.REST, T, kind);
  music.set('brass');
  music.target = 0.25;
  const S = a.spots;
  G.ui.roomTag(ROOMS[kind]);
  // one gift of three: take one and the others go out
  const l = [
    { kind: 'boon', star: rollBoonStar([]), bonus: 0.2 },
    pick([{ kind: 'temper' }, ...(canRaise() ? [{ kind: 'dust' }] : []), { kind: 'heart' }]),
    { kind: 'boon', star: null },
  ];
  if (r.tempers >= 3 && l[1].kind === 'temper') l[1] = { kind: 'heart' };
  do l[2].star = pick(Object.keys(STARS));
  while (l[2].star === l[0].star);
  const its = [];
  S.gifts.forEach(([x, z], i) =>
    its.push(
      placeGift(
        x,
        z,
        l[i],
        () => {
          for (const o of its) {
            if (G.interactables.includes(o)) {
              loseChest(o.box);
              removeInteractable(o);
            }
          }
        },
        { set: 'landing' },
      ),
    ),
  );
  for (const it of its) it.sub = tr('rush.landing.takeOneOfThe', { sub: it.sub });
  a.prop('spring', S.well[0], S.well[1], 0, 1, 1.6);
  addWell(...S.well);
  if (r.floor % 2 || r.gold > 260) {
    buildStall(S.who);
  } else {
    cresset(
      S.who,
      pick([
        tr('rush.landing.twoMoreBreathsThen'),
        tr('rush.landing.youAreBleedingOn'),
        tr('rush.landing.iHaveCarriedThis'),
        tr('rush.landing.theyCanHearYou'),
      ]),
    );
  }
  if (middle && S.saint) addSaint(...S.saint, Math.PI / 4);
  toFloor(a);
}

// ------------------------------------------------------------ floors
function enterFloor() {
  checkpoint('floor');
  const r = G.run;
  r.bossId = deal(r);
  r.floor++;
  const th = HALLS[act(r)];
  const a = base(ROOM_TYPE.BOSS, th, 'boss');
  a.doorsVisible(false);
  r.doors = [];
  r.fightT0 = G.runStats.time;
  music.set('brass');
  music.target = 0.2;
  G.ui.floorTag(r.floor, r.rush.n, THEMES.spire[th].name);
  warmFoes(ROOM_TYPES[ROOM_TYPE.BOSS].foes(r));
}

/** once the death itself has played out */
function floorDown() {
  const r = G.run;
  const s = G.save;
  const top = r.floor >= r.rush.n;
  const k = r.rush.id;
  s.rush.best[k] = Math.max(s.rush.best[k] || 0, r.floor);
  addAsh(8 + r.floor * 6);
  addShard(r.floor % 3 ? 1 : 2);
  G.runStats.rooms = r.floor;
  track('floor', { n: r.floor });
  if (top) {
    r.done = true;
    s.rush.clears[k] = (s.rush.clears[k] || 0) + 1;
    const t = (G.runStats.end = G.runStats.time);
    const key = `${k}_${r.diff}`;
    if (!s.rush.times[key] || t < s.rush.times[key]) {
      s.rush.times[key] = t;
      G.runStats.best = true;
    }
    addShard(k === 'full' ? 4 : 1);
    addAsh(k === 'full' ? 80 : 20);
    store();
    later(3.2, roof);
    return;
  }
  store();
  way(G.arena, {
    icon: 'gate',
    c: 0xffb050,
    type: ROOM_TYPE.REALM,
    reward: null,
    label: tr('rush.floorDown.theLanding'),
    sub: tr('rush.floorDown.aPlaceToBreathe'),
    go: landing,
  });
  const q = (r.due = { kind: 'boon', star: rollBoonStar([]), bonus: 0.5 });
  later(2.6, () =>
    spendOwed(() => {
      heal(G.player.maxHp * 0.35);
      music.set('brass');
      music.target = 0.2;
      placeGift(0, 0, q, () => {
        openDoors();
      });
    }),
  );
}

function roof() {
  const r = G.run;
  r.state = ROOM_STATE.WON;
  G.cutscene = 0;
  G.player.inv = 99;
  music.set('dawn');
  music.target = 0.8;
  R.satT = 1.12;
  audio.play('nova');
  fx.wave(0, 0, 20, HEAT, 1.5, 0.2, 2);
  for (let i = 0; i < 12; i++) {
    later(i * 0.16, () => {
      fx.light(0, 5, 0, HEAT, 20, 1.2, 5);
      fx.burst({
        n: 30,
        x: rand(-6, 6),
        z: rand(-6, 6),
        y: 0.2,
        c: chance(0.5) ? HEAT : C.gold,
        sp: 3,
        up: 9,
        grav: -1,
        life: 2,
      });
    });
  }
  later(G.settings.scenes ? 1.1 : 2.2, () => over(true)); // a scene is a breath of its own
}

function over(won) {
  forget();
  const r = G.run;
  const s = G.save;
  const st = G.runStats;
  Object.assign(st, {
    won,
    time: won ? st.end : st.time,
    climb: r.rush.id,
    floor: r.floor,
    of: r.rush.n,
    diff: r.diff,
    down: won ? r.floor : Math.max(0, r.floor - 1),
    order: r.order.slice(0, r.floor),
    record: s.rush.best[r.rush.id] || 0,
  });
  check();
  store();
  emit('runEnded', st);
  const home = () => {
    R.satT = 1;
    transition(() => {
      enterHub('spire');
      playScene(MOMENT.HOME, null, { alone: true, facts: { from: won ? 'roof' : 'spill' } });
    });
  };
  const id = playScene(won ? MOMENT.WON : MOMENT.LOST, () => G.ui.climbEnd(st, home), { stay: true });
  if (id && !won) R.satT = 0.45; // a scene is dark enough by itself
}

/** straight to a floor, or to a landing of this kind, without the way there */
export const jumpTo = (k) => transition(() => (ROOMS[k] ? landing(k) : enterFloor()));

Object.assign(ENTER, { gatehall, landing, floor: enterFloor });

registerMode(GAME_MODE.SPIRE, {
  home: 'spire',
  start,
  setUp,
  enter: enterFloor, // every door here says itself where it leads; this is only for one that forgot
  bossOf: (r) => r.bossId,
  realmOf: () => null, // the bosses are the same, the realms are not
  onBossMet() {},
  payForBoss() {}, // paid by the floor, in floorDown()
  afterBoss: floorDown,

  lose() {
    R.satT = 0.15;
    later(0.7, () => over(false));
  },
});
