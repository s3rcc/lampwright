// The Last Ferry: three stretches of black water through the Undercroft, and a star at the end of it. The chart is drawn anew for every
// voyage (drawChart in ferry-sums.js): two courses for a stretch, each with its own place, seed and sign.
// stretch 1 -> stretch 2 (a or b) -> stall or Saint -> stretch 3 (a or b) -> the star -> home
// A stretch is fought in crossing.js, the star in laststand.js; the ferry is in ferry.js.
import { G, later } from '../../core/state.js';
import { emit } from '../../core/events.js';
import { store } from '../../core/save.js';
import { audio, music } from '../../core/audio.js';
import { irand, shuffle } from '../../core/utils.js';
import { GAME_MODE } from '../../constants/modes.js';
import { REALM_ORDER, ROOM_STATE, ROOM_TYPE } from '../../constants/rooms.js';
import { R } from '../../render/renderer.js';
import { REALMS } from '../../world/realms.js';
import { THEMES } from '../../world/themes.js';
import { cure } from '../afflict.js';
import { ENTER, checkpoint, forget } from '../checkpoint.js';
import { check } from '../growth.js';
import { enterHub } from '../hub.js';
import { registerMode } from '../modes.js';
import { party } from '../party.js';
import { addAsh, addShard } from '../purse.js';
import { rollBoonStar } from '../rewards/roll.js';
import { diff } from '../rules.js';
import { placeHero, setArena, transition, warmFoes } from '../scene.js';
import { playScene } from '../scenes/play.js';
import { MOMENT } from '../scenes/registry.js';
import { LEGS, SOUND, choices, drawChart, refitted, signOf, sizeOf } from './ferry-sums.js';
import { newRun } from './new-run.js';
import { ROOM_TYPES } from './room-types.js';
import { showFlare } from './watch-light.js';
import { noteNight } from './vigil.js';
import { tr } from '../../lang/index.js';

/** stretch by stretch, and then the star. life and harm: times as much as at the top of the Wood */
export const STAGES = [
  { life: 1, harm: 1, ash: 15, shards: 1 },
  { life: 1.3, harm: 1.15, ash: 20, shards: 1 },
  { life: 1.65, harm: 1.3, ash: 25, shards: 1 },
  { life: 1.95, harm: 1.4, ash: 50, shards: 2 },
];
const STAR = STAGES.length; // the stage that is the star
const WIDE = 1.12; // the camera stands back a little, for the ferry is large
const LEVEL = 6; // how thorny the ground is
const STOPS = [ROOM_TYPE.SHOP, ROOM_TYPE.FORTUNE];

const UNDER = 'under'; // the realm all of it lies in
const PIT = 'pit'; // where the star is
const DARK = 0.82; // how dark it is down there before the ferry sets out; crossing.js goes on from there

const places = () => ({
  kinds: Object.keys(THEMES[UNDER]).filter((k) => k !== PIT),
  pit: PIT,
  haunts: Object.fromEntries(Object.entries(THEMES[UNDER]).map(([k, t]) => [k, t.haunts])),
});

function setUp(r) {
  r.mode = GAME_MODE.VOYAGE;
  r.leg = 0;
  r.hull = [...SOUND];
  r.chart = drawChart(places(), shuffle, () => irand(1, 1e9));
  G.save.voyage.runs++;
  store();
}

function start({ level } = {}) {
  if (!G.net.start(GAME_MODE.VOYAGE, level)) return;
  setUp(newRun(level));
  transition(() => enter({ type: ROOM_TYPE.VOYAGE, pick: 0 }));
}

// ------------------------------------------------------------ places
/** @param {{ type: string, pick?: number }} d a stretch and which of its courses, the star, or a stop between two */
function enter(d) {
  checkpoint('voyage', d);
  const r = G.run;
  const v = G.save.vows;
  const p = G.player;
  r.type = STOPS.includes(d.type) || d.type === ROOM_TYPE.STAR ? d.type : ROOM_TYPE.VOYAGE;
  const fight = !STOPS.includes(r.type);
  if (fight) {
    r.leg++;
    r.course = r.type === ROOM_TYPE.STAR ? r.chart.star : r.chart.legs[r.leg - 1][d.pick] || r.chart.legs[r.leg - 1][0];
  }
  const W = STAGES[r.leg - 1];
  const D = diff();
  const kind = ROOM_TYPES[r.type];
  const sign = signOf(r.course);
  Object.assign(r, {
    realm: Math.min(r.leg, REALM_ORDER.length) - 1,
    room: r.leg,
    depth: r.leg * 2 - (fight ? 1 : 0),
    roomHurt: false,
    fightT: 0,
    wm: 0,
    t: 0,
    pend: 0,
    wave: 0,
    waves: 0,
    lastWave: undefined,
    omen: null,
    omenD: null,
    cleared: false,
    next: null,
    ferry: null,
    star: null,
    sunk: false,
    haste: (v.haste || 0) * 0.12 + D.haste,
    hpScale: W.life * (1 + (v.life || 0) * 0.15) * D.hp,
    foeDmg: W.harm * (1 + (v.pain || 0) * 0.2) * D.dmg,
    state: ROOM_STATE.ENTER,
  });
  r.reward = r.type === ROOM_TYPE.VOYAGE ? { kind: 'boon', star: rollBoonStar([]), bonus: 0.4 } : null;
  const ways = waysFrom(r);
  const a = setArena({
    realm: UNDER,
    theme: r.course.theme,
    kind: kind.arena,
    seed: r.course.seed + (fight ? 0 : 1),
    doors: ways.length,
    level: LEVEL,
    size: sizeOf(r.leg, G.net.heads, sign),
  });
  const at = a.entry;
  placeHero(p, at.x, at.z);
  cure();
  p.arrive();
  R.zoomT = R.zoom = fight ? WIDE : 1;
  G.dark = G.darkT = DARK;
  music.set(THEMES[UNDER][r.course.theme].song || REALMS[UNDER].song);
  music.target = fight ? 0.3 : 0.15;
  audio.duckTo(1);
  G.maxAtk = Math.max(2, 3 + r.realm + D.atk) + party().atk;
  r.doors = a.doors.map((q, i) => ({ d: q, t: ways[i], open: false }));
  if (fight) G.ui.realmCard(tr(`voyage.stage.${r.leg}.name`), placeName(r));
  else G.ui.roomTag(kind.tag?.(r) || '');
  store();
  kind.build?.(r);
  if (kind.foes) warmFoes(kind.foes(r));
}

const placeName = (r) => {
  const place = THEMES[UNDER][r.course.theme].name;
  return r.type === ROOM_TYPE.STAR || r.course.sign === 'still' ? place : tr('voyage.under', { place, sign: tr(`voyage.sign.${r.course.sign}.name`) }); // prettier-ignore
};

/** the doors of a place */
function waysFrom(r) {
  if (r.type === ROOM_TYPE.STAR) return [];
  if (r.type === ROOM_TYPE.VOYAGE && r.leg === LEGS - 1) return [stall(), saint()];
  if (r.leg >= LEGS) return [starDoor()];
  return choices(r.chart.legs[r.leg], r.course.theme).map(courseDoor);
}

const stall = () => ({ type: ROOM_TYPE.SHOP, reward: null, icon: 'shop', c: 0x8affc0, label: tr('run.buildDoors.theFerryStall') }); // prettier-ignore
const saint = () => ({ type: ROOM_TYPE.FORTUNE, reward: null, icon: 'saint', c: 0xffb84a, label: tr('saint.door'), sub: tr('saint.doorSub') }); // prettier-ignore

const courseDoor = ([course, i]) => ({
  type: ROOM_TYPE.VOYAGE,
  pick: i,
  reward: null,
  icon: signOf(course).icon,
  c: signOf(course).c,
  label: tr('voyage.under', {
    place: THEMES[UNDER][course.theme].name,
    sign: tr(`voyage.sign.${course.sign}.name`),
  }),
  sub: tr(`voyage.sign.${course.sign}.d`),
});

const starDoor = () => ({
  type: ROOM_TYPE.STAR,
  reward: null,
  icon: 'star',
  c: 0xffd060,
  label: tr('voyage.stage.4.name'),
  sub: tr('voyage.stage.4.d'),
});

// ------------------------------------------------------------ after a stretch, and the end
/** what a stage is worth, and what its sign adds. Everybody gets it */
function payForStage(r) {
  const W = STAGES[r.leg - 1];
  const sign = signOf(r.course);
  addShard(W.shards + (sign.shards || 0));
  addAsh(W.ash + (sign.ash || 0));
  if (sign.heart) r.carry.push({ kind: 'heart' });
  G.runStats.rooms = r.leg;
  G.runStats.whole = !r.broken; // no part of the hull has been lost
  r.hull = refitted(r.hull);
}

function afterStar(r) {
  r.done = true;
  G.runStats.end = G.runStats.time;
  later(2.4, dawn);
}

function dawn() {
  G.run.state = ROOM_STATE.WON;
  G.player.inv = 99;
  G.darkT = 0;
  music.set('dawn');
  music.target = 0.8;
  R.satT = 1.15;
  const { x, z } = G.arena.river.star;
  for (let i = 0; i < 3; i++) later(i * 0.7, () => showFlare(x, z));
  later(2.6, () => over(true));
}

function over(won) {
  forget();
  const r = G.run;
  const st = G.runStats;
  const kept = won ? STAR : st.rooms;
  const time = won ? st.end : st.time;
  Object.assign(st, { won, time, voyage: true, diff: r.diff, leg: r.leg, kept, sunk: !!r.sunk });
  st.best = noteNight(G.save.voyage, { night: r.diff, kept, won, time });
  if (won && st.whole) G.save.voyage.whole = (G.save.voyage.whole || 0) + 1;
  check();
  store();
  emit('runEnded', st);
  const home = () => {
    R.satT = 1;
    transition(() => enterHub('voyage'));
  };
  if (won || st.sunk) {
    G.ui.voyageEnd(st, home);
    return;
  }
  const id = playScene(MOMENT.LOST, () => G.ui.voyageEnd(st, home), { stay: true });
  if (id) R.satT = 0.45; // a scene is dark enough by itself
}

ENTER.voyage = enter;

registerMode(GAME_MODE.VOYAGE, {
  home: 'voyage',
  start,
  setUp,
  enter,
  bossOf: () => null,
  realmOf: () => null,
  onBossMet() {},
  payForBoss: payForStage,
  afterBoss: afterStar,

  lose() {
    R.satT = 0.15;
    later(0.7, () => over(false));
  },
});
