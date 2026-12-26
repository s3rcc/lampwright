// The Vigil: one lamp, three watches, and then it is morning. Each watch is fought on the same ground (watch.js) with
// the foes of a realm further down; between two of them there is a door to the ferry stall and one to the One-Armed
// Saint. ground (watch 1) -> stall or Saint -> ground (watch 2) -> stall or Saint -> ground (watch 3) -> dawn
import { G, later } from '../../core/state.js';
import { emit } from '../../core/events.js';
import { store } from '../../core/save.js';
import { audio, music } from '../../core/audio.js';
import { irand } from '../../core/utils.js';
import { GAME_MODE } from '../../constants/modes.js';
import { REALM_ORDER, ROOM_STATE, ROOM_TYPE } from '../../constants/rooms.js';
import { R } from '../../render/renderer.js';
import { REALMS } from '../../world/realms.js';
import { cure } from '../afflict.js';
import { MINIS } from '../bosses.js';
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
import { newRun } from './new-run.js';
import { ROOM_TYPES } from './room-types.js';
import { showFlare } from './watch-light.js';
import { tr } from '../../lang/index.js';

/**
 * Three watches. life and harm: times as much as at the top of the Wood. A hero has fewer gifts here than in the same
 * realm of a descent, so both grow more slowly. ash and shards: for the guardian
 */
export const WATCHES = [
  { life: 1.05, harm: 1, ash: 20, shards: 1 },
  { life: 1.45, harm: 1.2, ash: 30, shards: 1 },
  { life: 2, harm: 1.4, ash: 40, shards: 2 },
];
const DAWN = { ash: 40, shards: 1 };
const DOORS = 2; // always, or the same seed would not give the same ground
const LEVEL = 6; // how thorny the ground is

const isLast = (r) => r.watch >= WATCHES.length;

function setUp(r) {
  r.mode = GAME_MODE.VIGIL;
  r.watch = 0;
  r.soil = irand(0, REALM_ORDER.length - 1);
  r.ground = irand(1, 1e9);
  G.save.vigil.runs++;
  store();
}

function start({ level } = {}) {
  if (!G.net.start(GAME_MODE.VIGIL, level)) return;
  setUp(newRun(level));
  transition(() => enter({ type: ROOM_TYPE.VIGIL }));
}

// ------------------------------------------------------------ places
const STOPS = [ROOM_TYPE.SHOP, ROOM_TYPE.FORTUNE];

/** @param {{ type: string }} d a watch, or a stop between two */
function enter(d) {
  checkpoint('vigil', d);
  const r = G.run;
  const v = G.save.vows;
  const p = G.player;
  r.type = STOPS.includes(d.type) ? d.type : ROOM_TYPE.VIGIL;
  const fight = r.type === ROOM_TYPE.VIGIL;
  const seed = fight ? r.ground : irand(1, 1e9); // before anything that depends on the hero: friends build it too
  if (fight) r.watch++;
  const W = WATCHES[r.watch - 1];
  const D = diff();
  const kind = ROOM_TYPES[r.type];
  Object.assign(r, {
    realm: r.watch - 1,
    room: r.watch,
    depth: r.watch * 2 - (fight ? 1 : 0),
    roomHurt: false,
    fightT: 0,
    wm: 0,
    t: 0,
    pend: 0,
    wave: 0,
    waves: 0,
    omen: null,
    omenD: null,
    cleared: false,
    next: null,
    lamp: null,
    haste: (v.haste || 0) * 0.12 + D.haste,
    hpScale: W.life * (1 + (v.life || 0) * 0.15) * D.hp,
    foeDmg: W.harm * (1 + (v.pain || 0) * 0.2) * D.dmg,
    state: ROOM_STATE.ENTER,
  });
  r.reward = fight && !isLast(r) ? { kind: 'boon', star: rollBoonStar([]), bonus: 0.5 } : null;
  const a = setArena({
    realm: REALM_ORDER[r.soil],
    theme: r.themes[r.soil][0],
    kind: kind.arena,
    seed,
    doors: fight ? DOORS : 1,
    level: LEVEL,
  });
  placeHero(p, a.entry.x, a.entry.z);
  cure();
  p.arrive();
  music.set(REALMS[REALM_ORDER[r.realm]].song);
  music.target = fight ? 0.3 : 0.15;
  audio.duckTo(1);
  G.maxAtk = Math.max(2, 3 + r.realm + D.atk) + party().atk;
  r.doors = a.doors.map((q, i) => ({ d: q, t: fight ? stopDoor(i) : watchDoor(r.watch + 1), open: false }));
  if (fight) G.ui.realmCard(tr(`vigil.watch.${r.watch}.name`), tr(`vigil.watch.${r.watch}.d`));
  else G.ui.roomTag(kind.tag?.(r) || '');
  store();
  kind.build?.(r);
  if (kind.foes) warmFoes(kind.foes(r));
}

const stopDoor = (i) =>
  i
    ? {
        type: ROOM_TYPE.FORTUNE,
        reward: null,
        icon: 'saint',
        c: 0xffb84a,
        label: tr('saint.door'),
        sub: tr('saint.doorSub'),
      }
    : { type: ROOM_TYPE.SHOP, reward: null, icon: 'shop', c: 0x8affc0, label: tr('run.buildDoors.theFerryStall') };

const watchDoor = (n) => ({
  type: ROOM_TYPE.VIGIL,
  reward: null,
  icon: 'cast',
  c: 0xffd060,
  label: tr(`vigil.watch.${n}.name`),
  sub: tr('vigil.back'),
});

// ------------------------------------------------------------ after a watch, and the end
function payForBoss(r) {
  const W = WATCHES[r.watch - 1];
  addShard(W.shards);
  addAsh(W.ash);
}

function afterBoss(r) {
  G.runStats.rooms = r.watch;
  if (!isLast(r)) return;
  r.done = true;
  G.runStats.end = G.runStats.time;
  addAsh(DAWN.ash);
  addShard(DAWN.shards);
  later(2.4, dawn);
}

function dawn() {
  G.run.state = ROOM_STATE.WON;
  G.player.inv = 99;
  G.darkT = 0;
  music.set('dawn');
  music.target = 0.8;
  R.satT = 1.15;
  const [x, z] = G.arena.spots.lamp;
  for (let i = 0; i < 3; i++) later(i * 0.7, () => showFlare(x, z));
  later(2.6, () => over(true));
}

/** what is written down about a night: watches kept, nights seen to their end, and the shortest of those */
export function noteNight(book, { night, kept, won, time }) {
  book.best[night] = Math.max(book.best[night] || 0, kept);
  if (!won) return false;
  book.clears[night] = (book.clears[night] || 0) + 1;
  if (book.times[night] && time >= book.times[night]) return false;
  book.times[night] = time;
  return true;
}

function over(won) {
  forget();
  const r = G.run;
  const st = G.runStats;
  const kept = won ? r.watch : G.runStats.rooms;
  const time = won ? st.end : st.time;
  Object.assign(st, { won, time, vigil: true, diff: r.diff, watch: r.watch, kept });
  st.best = noteNight(G.save.vigil, { night: r.diff, kept, won, time });
  check();
  store();
  emit('runEnded', st);
  const home = () => {
    R.satT = 1;
    transition(() => enterHub('vigil'));
  };
  if (won) {
    G.ui.vigilEnd(st, home);
    return;
  }
  const id = playScene(MOMENT.LOST, () => G.ui.vigilEnd(st, home), { stay: true });
  if (id) R.satT = 0.45; // a scene is dark enough by itself
}

ENTER.vigil = enter;

registerMode(GAME_MODE.VIGIL, {
  home: 'vigil',
  start,
  setUp,
  enter,
  bossOf: (r) => MINIS[REALM_ORDER[r.realm]],
  realmOf: () => null,
  onBossMet() {},
  payForBoss,
  afterBoss,

  lose() {
    R.satT = 0.15;
    later(0.7, () => over(false));
  },
});
