// The run itself: the host starts it, builds each place from a seed and says when a fight begins and ends. Friends
// build the same place from the same seed. Gifts, levels and purses are everybody's own.
import { G } from '../../core/state.js';
import { audio, music } from '../../core/audio.js';
import { R } from '../../render/renderer.js';
import { bossInfo } from '../../game/bosses.js';
import { DIFF } from '../../game/rules.js';
import { smash } from '../../game/setpieces.js';
import { ENTER, seedFrom, record, restore, waiting } from '../../game/checkpoint.js';
import { MILE } from '../../game/growth.js';
import { bossOf, modeNamed } from '../../game/modes.js';
import { keepGifts } from '../../game/rewards/gifts.js';
import { rollBoonStar } from '../../game/rewards/roll.js';
import { bossDown, bossMusic } from '../../game/run/bossfight.js';
import { endRun } from '../../game/run/leaving.js';
import { newRun } from '../../game/run/new-run.js';
import { clearRoom } from '../../game/run/room-states.js';
import { transition } from '../../game/scene.js';
import { hypot } from '../../core/utils.js';
import { link } from '../link.js';
import { session, hosting, on, emit } from './session.js';
import { hear, tell, tellAll, catchUp, num, own, list } from './messages.js';
import { foeBy } from './foes.js';
import { raise, rested, LIFE } from './rescue.js';
import { canAll } from './knows.js';
import { tr } from '../../lang/index.js';
import { ROOM_STATE, ROOM_TYPE } from '../../constants/rooms.js';

/** what a place is built from, besides its seed */
const SHARED = [
  'realm',
  'room',
  'floor',
  'order',
  'kinds',
  'themes',
  'lastOmen',
  'pat',
  'used',
  'depth',
  'bossId',
  'lairs',
  'restless',
  'watch',
  'soil',
  'ground',
  'leg',
  'chart',
  'course',
  'hull',
];
const GRACE = 0.9; // seconds everybody has to be down before the run is lost
const SLOW = 6; // seconds a fight waits for somebody whose computer is still building the place
const KEPT = 'lampwright.together'; // this tab's own hero at the last gate, to come back with; the host's run too

let state = ''; // the last one told
let doorsAt = -1;
let lost = 0;
let arrived = new Set(); // friends who have stood in this run at least once
let home = new Set(); // friends who left it by their own choice
let run = null; // { id, kind, level, len }: what a friend has to know to begin it
let cut = 0; // friends who have lost the line since the last gate

on('run', () => {
  Object.assign(session, { live: true, serial: 0, waiting: false });
  arrived = new Set();
  home = new Set();
  doorsAt = -1;
  lost = 0;
  cut = 0;
});
on('place', () => {
  state = '';
  cut = 0;
});
on('gone', (f) => {
  if (session.party.delete(f.id) && !f.bye) cut++;
});

/** nothing that is still open or lying about is lost when the place goes */
export function packUp() {
  keepGifts();
  G.ui.close(true);
}

// ------------------------------------------------------------ host
/** false when this player is not the one who starts runs */
export function start(kind, level, len) {
  if (!link.on) return true;
  if (!link.isHost) {
    G.ui.toast(tr('coop.start.theHostLeadsThe'), tr('coop.start.whoeverOpenedTheRoom'));
    return false;
  }
  if (!canAll(session.friends.values(), kind)) return false;
  session.party = new Set([...session.friends.keys()]);
  emit('run');
  run = {
    id: Math.random().toString(36).slice(2),
    kind,
    level: DIFF[level] ? level : DIFF[G.save.difficulty] ? G.save.difficulty : 'med',
    len,
  };
  tellAll('start', run);
  return true;
}

export function room(place, d, seed) {
  if (!hosting()) return;
  packUp();
  emit('place');
  // whoever has come since the last place joins here, with the levels and some of the gifts they missed
  for (const f of session.friends.values()) {
    if (session.party.has(f.id) || home.has(f.id) || !canAll([f], run.kind)) continue;
    session.party.add(f.id);
    tell(f, 'start', { ...run, lvl: G.run.lvl, gifts: Math.min(4, Math.ceil(G.runStats.rooms / 3)) });
  }
  session.serial++;
  // the party may have shrunk since the last place
  session.heads = 1 + session.party.size;
  G.runStats.coop = true;
  const r = Object.fromEntries(SHARED.map((k) => [k, G.run[k]]));
  tellAll('room', { place, d, seed, r, heads: session.heads });
  raise(LIFE.door);
  keep({ id: run.id, run, n: session.party.size, at: record(place, d, seed) });
}

/** has everybody arrived? */
export const ready = () =>
  !hosting() || G.run.t > SLOW || [...session.party].every((id) => session.friends.get(id)?.place === session.serial);

/** tell what has changed, and notice when nobody is left standing */
export function lead(dt) {
  const r = G.run;
  if (!r || G.swap?.f) return;
  const friends = [...session.friends.values()].filter((f) => session.party.has(f.id));
  for (const f of friends) {
    if (f.place === session.serial) arrived.add(f.id);
    if (f.place !== 0 || !arrived.has(f.id)) continue;
    session.party.delete(f.id);
    home.add(f.id);
  }
  if (r.doors && doorsAt !== session.serial) {
    doorsAt = session.serial;
    const D = G.arena.doors;
    tellAll('doors', { l: r.doors.map((q) => ({ i: D.indexOf(q.d), t: { ...q.t, go: undefined } })) });
  }
  if (r.done) drop();
  if (r.state !== state) {
    state = r.state;
    if (state === ROOM_STATE.CLEAR || state === ROOM_STATE.DOWN) raise(LIFE.won);
    if (state === ROOM_STATE.DOWN) rested();
    if ([ROOM_STATE.FIGHT, ROOM_STATE.CLEAR, ROOM_STATE.DOWN].includes(state)) {
      tellAll('state', { v: state, w: r.waves, b: G.bosses?.map((e) => e.uid) });
    }
  }
  const up = !G.player.dead || friends.some((f) => session.party.has(f.id) && !f.dead);
  lost = up ? 0 : lost + dt;
  if (lost > GRACE && !r.done) {
    if (cut && !session.party.size) {
      emit('lone');
      return;
    }
    tellAll('over');
    finish();
  }
}

// ------------------------------------------------------------ either side
/** this player leaves the shared run by their own choice */
export function quit() {
  if (!session.live) return;
  if (link.isHost) tellAll('end');
  stop();
}

/** the run this host has kept, if a gate of it can still be walked through again */
export const led = () => {
  const q = kept();
  return q?.run && waiting(q.at) ? q : null;
};

export const drop = () => {
  if (kept()?.run) keep(null);
};

/** host: everybody back to the last gate, each with the hero they had there */
export function again() {
  const q = led();
  if (!q) return;
  if (!canAll(session.friends.values(), q.run.kind)) return;
  session.party = new Set(session.friends.keys());
  emit('run');
  run = q.run;
  tellAll('start', run);
  G.ui.close(true);
  G.swap = null;
  const { place, d, seed } = restore(q.at);
  session.waiting = true;
  R.satT = 1;
  transition(() => {
    if (!session.live) return;
    session.waiting = false;
    seedFrom(seed);
    ENTER[place](d);
  });
}

const stop = () => {
  drop();
  halt();
};

const halt = () => {
  session.live = false;
  session.heads = 1;
  G.net.heroes = null;
};

/** the shared run is over for this player: count it as lost, unless the last boss is already down */
export function finish() {
  if (!session.live) return;
  stop();
  conclude();
}

export function conclude() {
  if (G.mode !== 'run' || !G.run || G.run.done) return;
  G.ui.close(true);
  endRun();
}

/** the line is gone, the run need not be: it stands still where it is. true if there is one to go back to */
export function hold() {
  if (!session.live) return false;
  halt();
  if (G.mode !== 'run' || !G.run || G.run.done) return false;
  G.ui.close(true);
  if (G.swap) {
    G.swap = null; // the way to the next place is cut off, and the screen must not stay dark
    R.fadeT = 0;
  }
  return true;
}

export const smashed = (b, ang) => session.live && tellAll('smash', { x: b.x, z: b.z, a: ang });

hear('smash', {}, (m) => {
  const b = G.arena.obs.find((q) => q.brk && !q.gone && hypot(q.x - m.x, q.z - m.z) < 0.4);
  if (b) smash(b, Number.isFinite(m.a) ? m.a : undefined, true);
});

// ------------------------------------------------------------ guest
const kept = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEPT));
  } catch {
    return null;
  }
};

const keep = (v) => {
  try {
    sessionStorage.setItem(KEPT, JSON.stringify(v));
  } catch {
    /* no storage: a lost line then means starting afresh */
  }
};

hear('start', { from: 'host', when: 'always' }, (m) => {
  if (session.live && run?.id === m.id) return;
  G.ui.close(true);
  G.swap = null;
  const mine = G.save.difficulty;
  emit('run');
  run = { id: String(m.id) };
  const old = kept();
  if (old?.at && old.id === run.id && waiting(old.at))
    restore(old.at); // back after a lost line, with everything they had
  else begin(m);
  G.save.difficulty = mine;
  session.waiting = true;
});

function begin(m) {
  const r = newRun(own(DIFF, m.level) ? m.level : 'med');
  // a late one is owed what the others have had
  r.lvl = G.runStats.lvl = num(m.lvl, 1, 60, 1);
  for (let l = 2; l <= r.lvl; l++) if (MILE[l]) r.owed.push(l);
  G.player.recalc();
  G.player.hp = G.player.maxHp;
  for (let i = 0; i < num(m.gifts, 0, 4); i++) r.carry.push({ kind: 'boon', star: rollBoonStar([]) });
  modeNamed(m.kind).setUp(r, { len: m.len });
}

hear('room', { from: 'host', when: 'live' }, (m) => {
  if (!own(ENTER, m.place)) return;
  session.waiting = true;
  packUp();
  G.swap = null;
  transition(() => {
    if (!G.run || !session.live) return;
    packUp(); // a gift may have been opened while the screen went dark
    emit('place');
    session.serial = num(m.s, 1, 1e6, 1);
    session.heads = num(m.heads, 1, 4, 1);
    G.run.lairs = null; // an older host does not tell, and has only the first of every hall
    G.run.restless = false; // nor does anybody get up again there
    for (const k of SHARED) if (m.r?.[k] !== undefined) G.run[k] = m.r[k];
    G.runStats.coop = true;
    raise(LIFE.door);
    keep({ id: run.id, at: record(m.place, m.d || null, m.seed >>> 0) });
    seedFrom(m.seed >>> 0);
    ENTER[m.place](m.d || null);
    session.waiting = false;
    catchUp();
  });
});

hear('doors', { from: 'host' }, (m) => {
  const D = G.arena.doors;
  const l = list(m.l, 6).filter((q) => D[q?.i] && q.t);
  if (l.length) G.run.doors = l.map((q) => ({ d: D[q.i], t: q.t, open: false }));
});

hear('state', { from: 'host' }, (m) => {
  const r = G.run;
  if (m.v !== ROOM_STATE.FIGHT) {
    raise(LIFE.won);
    if (m.v === ROOM_STATE.CLEAR) {
      clearRoom();
    } else {
      rested();
      if (G.bosses?.length) bossDown();
    }
    return;
  }
  r.state = ROOM_STATE.FIGHT;
  r.t = 0;
  r.waves = num(m.w, 0, 99, 1);
  const l = list(m.b, 4).map(foeBy).filter(Boolean);
  G.bosses = l.length ? l : null;
  music.target = 1;
  if (r.type === ROOM_TYPE.BOSS) {
    const id = bossOf(r);
    const i = bossInfo(id);
    bossMusic(id);
    G.save.met[id] = 1;
    G.ui.bossCard(i.name, i.title);
    return;
  }
  audio.play('battle', { v: 0.8 });
  if (G.bosses) G.ui.bossCard(G.bosses[0].def.name, tr('coop.state.guardianOfTheWay'));
});

hear('over', { from: 'host', when: 'live' }, () => finish());

hear('end', { from: 'host', when: 'live' }, () => {
  if (!G.run?.done) G.ui.toast(tr('coop.end.theHostHasGone'), tr('coop.end.whatYouFoundIs'));
  finish();
});
