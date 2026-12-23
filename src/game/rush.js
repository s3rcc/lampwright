// The Climb: the Ninefold Spire, a boss on every floor in a random order, and a landing to breathe on between them.
// gatehall (three gifts) -> floor 1 -> landing (one gift of three, a well, somebody to talk to) -> floor 2 ->
// ... -> the top
// A climb is a run with r.rush set, so weapons, gifts, Paths, Vows and difficulty all work exactly as they do
// on the Descent.
import { G, later } from '../core/state.js';
import { store } from '../core/save.js';
import { audio, music } from '../core/audio.js';
import { fx } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { THEMES } from '../world/themes.js';
import { ROOMS } from '../world/spire.js';
import { STARS } from './boons.js';

import { C, heal } from './combat.js';
import { diff } from './rules.js';
import { party } from './party.js';
import { BOSSES, CALLS, bossInfo, parts } from './bosses.js';
import { spend, grade, check, buySpark } from './growth.js';
import { cure } from './afflict.js';
import { addFolk, react, lineOf, meet } from './folk.js';
import { track } from './quests.js';
import {
  newRun,
  setArena,
  place,
  transition,
  warmFoes,
  pedestal,
  drop,
  spring,
  give,
  rollBoonStar,
  canRaise,
  addAsh,
  addShard,
  openDoors,
} from './run.js';
import { enterHub } from './hub.js';
import { ENTER, checkpoint, forget } from './checkpoint.js';
import { rgb, irand, pick, chance, shuffle, rand } from '../core/utils.js';

/** how far up. Endless opens once somebody has stood on the roof */
export const LENGTH = {
  short: { name: 'Three Floors', n: 3, d: 'Three bosses. About ten minutes.', icon: 'gate' },
  full: { name: 'All Nine', n: 9, d: 'Every boss there is, once each.', icon: 'spire' },
  endless: { name: 'No Roof', n: Infinity, d: 'It keeps going. So do you.', icon: 'crowns' },
};

export const openLength = (k) => k !== 'endless' || (G.save.rush?.clears?.full || 0) > 0;
export const HALLS = ['gallery', 'furnace', 'crown'];
export const act = (r) => (r.rush.n === 3 ? r.floor - 1 : Math.floor(((r.floor - 1) % 9) / 3));
export const ALL = Object.values(BOSSES);
export const HEAT = rgb(0xff6a24);
const seed = () => irand(1, 1e9);

/** which boss waits on each floor. Never the same one twice until all nine have been met */
const deal = (r) => {
  if (r.order.length <= r.floor) {
    const l = shuffle(ALL.slice());
    if (l[0] === r.order[r.order.length - 1]) l.push(l.shift());
    r.order.push(...l);
  }
  return r.order[r.floor];
};

export function startClimb({ len = 'short', level } = {}) {
  if (!openLength(len) && !G.net.guest) len = 'full';
  if (!G.net.start('climb', level, len)) return;
  const r = newRun(level);
  const s = G.save;
  Object.assign(r, { rush: { id: len, n: LENGTH[len].n }, floor: 0, order: [], kinds: [], bossId: null });
  (s.rush ||= { runs: 0, best: {}, clears: {}, times: {} }).runs++;
  store();
  r.themes = [HALLS, HALLS, HALLS];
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
  r.depth = r.floor * 2 + (type === 'boss' ? 0 : 1);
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
  place(p, a.entry.x, a.entry.z);
  cure();
  p.arrive();
  G.maxAtk = Math.max(2, 3 + r.realm + D.atk) + party().atk;
  r.state = 'enter';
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
  const a = base('rest', 'gallery', 'gatehall');
  music.set('brass');
  music.target = 0.3;
  G.ui.realmCard(
    'The Ninefold Spire',
    LENGTH[r.rush.id].name +
      '. ' +
      pick(['The door shuts by itself', 'Warm stone. Something breathing', 'Take what the last one dropped']),
  );
  const S = a.spots;
  const own = G.player.boons.length;
  const l = [
    { kind: 'boon', star: r.first || rollBoonStar([]) },
    { kind: 'temper' },
    { kind: 'boon', star: rollBoonStar([]) },
  ];
  void own;
  S.gifts.forEach(([x, z], i) => pedestal(x, z, l[i]));
  cresset(S.who, 'Take all three. You will want them. The first floor is awake.');
  toFloor(a);
}

/** the way up is barred by nothing but the smell */
function toFloor(a) {
  const r = G.run;
  const id = deal(r);
  const known = G.save.met[id];
  way(a, {
    icon: 'skull',
    c: 0xff3a50,
    type: 'boss',
    reward: null,
    label: `Floor ${r.floor + 1}: ${known ? bossInfo(id).name : 'something large'}`,
    sub: known ? bossInfo(id).title || 'It is waiting' : 'You have not met this one',
    go: enterFloor,
  });
}

function cresset([x, z, yaw], hail) {
  const n = addFolk('cresset', x, z, yaw, { see: 7, hail });
  G.interactables.push({
    x: x + Math.sin(yaw),
    z: z + Math.cos(yaw),
    r: 2.2,
    label: n.c.name,
    sub: 'Talk',
    own: 1,
    n,

    act: () => {
      meet('cresset');
      react(n, 'bye');
    },
  });
}

function landing(want) {
  checkpoint('landing', typeof want === 'string' ? want : null);
  const r = G.run;
  const T = HALLS[r.rush.n === 3 ? Math.min(2, r.floor) : Math.floor((r.floor % 9) / 3)];
  const kind =
    typeof want === 'string' ? want : pick(['loft', 'stair', 'eye'].filter((k) => k !== r.kinds[r.kinds.length - 1]));
  r.kinds.push(kind);
  const a = base('rest', T, kind);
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
      pedestal(
        x,
        z,
        l[i],
        () => {
          for (const o of its) {
            if (G.interactables.includes(o)) {
              fx.burst({ n: 14, x: o.x, z: o.z, y: 1.4, c: o.c, sp: 3, up: 4, life: 0.8 });
              drop(o);
            }
          }
        },
        { set: 'landing' },
      ),
    ),
  );
  for (const it of its) it.sub = `Take one of the three. ${it.sub}`;
  a.prop('spring', S.well[0], S.well[1], 0, 1, 1.6);
  spring(...S.well);
  if (r.floor % 2 || r.gold > 260) {
    stall(S.who);
  } else {
    cresset(
      S.who,
      pick([
        'Two more breaths. Then go.',
        'You are bleeding on my stairs. Good. They were dusty.',
        'I have carried this fire to the fifth floor. My knees would not go further.',
        'They can hear you resting.',
      ]),
    );
  }
  toFloor(a);
}

/** Old Wherry gets everywhere there is a purse */
function stall([x, z, yaw]) {
  const r = G.run;
  const D = 1.35 * (1 + r.realm * 0.25);
  const W = addFolk('wherry', x, z, yaw, { lift: 0, see: 8 });
  const D1 = (n) => Math.round(n * D);
  const pay = (n) => {
    if (r.gold < n) {
      audio.play('uiNo');
      react(W, 'poor');
      return false;
    }
    r.gold -= n;
    track('spend', { v: n });
    audio.play('coin');
    react(W, 'buy');
    return true;
  };
  let spark = 80;
  let star = rollBoonStar([]);
  let sold = {};
  const list = () => [
    {
      ic: 'spring',
      name: 'Warm broth',
      d: 'Restore 35% life',
      cost: D1(45),
      off: G.player.hp >= G.player.maxHp,
      act: () => heal(G.player.maxHp * 0.35),
    },
    {
      ic: star,
      name: `Kindling of ${STARS[star].name}`,
      d: STARS[star].title,
      cost: D1(120),
      off: sold.star,
      shut: 1,

      act: () => {
        sold.star = 1;
        give({ kind: 'boon', star }, () => G.player.recalc());
      },
    },
    {
      ic: 'cinder',
      name: 'Bottled Spark',
      d: 'Choose one of three',
      cost: D1(spark),
      shut: 1,

      act: () => {
        spark = Math.round(spark * 1.4);
        buySpark();
      },
    },
    {
      ic: 'heart',
      name: 'Heartwick',
      d: '+25 max life',
      cost: D1(100),
      off: sold.heart,

      act: () => {
        sold.heart = 1;
        give({ kind: 'heart' }, () => G.player.recalc());
      },
    },
  ];
  G.interactables.push({
    x: x + Math.sin(yaw) * 1.2,
    z: z + Math.cos(yaw) * 1.2,
    r: 2.4,
    label: W.c.name,
    sub: 'Talk and trade',
    mark: 'shop',
    own: 1,
    n: W,
    act: () => G.ui.trade(W, lineOf('wherry'), list, pay),
  });
}

// ------------------------------------------------------------ floors
function enterFloor() {
  checkpoint('floor');
  const r = G.run;
  r.bossId = deal(r);
  r.floor++;
  const th = HALLS[act(r)];
  const a = base('boss', th, 'boss');
  a.doorsVisible(false);
  r.doors = [];
  r.fightT0 = G.runStats.time;
  music.set('brass');
  music.target = 0.2;
  G.ui.floorTag(r.floor, r.rush.n, THEMES.spire[th].name);
  warmFoes([...parts(r.bossId), ...(CALLS[r.bossId] || [])]);
}

/** called by run.js once the death itself has played out */
export function floorDown(b) {
  const r = G.run;
  const s = G.save;
  const top = r.floor >= r.rush.n;
  const k = r.rush.id;
  s.rush.best[k] = Math.max(s.rush.best[k] || 0, r.floor);
  addAsh(8 + r.floor * 6);
  addShard(r.floor % 3 ? 1 : 2);
  G.runStats.rooms = r.floor;
  track('floor', { n: r.floor });
  void b;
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
    type: 'realm',
    reward: null,
    label: 'The landing',
    sub: 'A place to breathe',
    go: landing,
  });
  const q = (r.due = { kind: 'boon', star: rollBoonStar([]), bonus: 0.5 });
  later(2.6, () =>
    spend(() => {
      heal(G.player.maxHp * 0.35);
      music.set('brass');
      music.target = 0.2;
      pedestal(0, 0, q, () => {
        openDoors();
      });
    }),
  );
}

function roof() {
  const r = G.run;
  r.state = 'won';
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
  later(2.2, () => over(true));
}

export function over(won) {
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
  G.onRunEnd?.(st);
  G.ui.climbEnd(st, () => {
    R.satT = 1;
    transition(() => enterHub('spire'));
  });
}

Object.assign(ENTER, { gatehall, landing, floor: enterFloor });
G.climbTest = (k) => transition(() => (ROOMS[k] ? landing(k) : enterFloor()));
