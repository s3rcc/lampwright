// The Last Ferry on its road: where it is, who rides on its deck, and what can be done on board: ring the bell, mend the
// hull, carry oil. It sails by the same sums on every machine (tickFerry) and takes its own hero along; what has
// happened to it is up to the host, who decides (obey, leadFerry) and tells the others (packFerry, hearFerry).
// The sums are in ferry-sums.js, what is seen and heard in ferry-light.js, the fights in crossing.js and laststand.js.
import { G } from '../../core/state.js';
import { audio, music } from '../../core/audio.js';
import { emit } from '../../core/events.js';
import { input } from '../../core/input.js';
import { angDiff, clamp, hypot } from '../../core/utils.js';
import { READY, ROOM_STATE } from '../../constants/rooms.js';
import { fx } from '../../render/fx.js';
import { onDeck } from '../../world/field.js';
import { FERRY, along } from '../../world/river.js';
import { setWard } from '../combat/ward.js';
import { addInteractable } from '../interactables.js';
import { packGifts } from '../rewards/gifts.js';
import {
  HOLD,
  NEAR,
  SOUND,
  WITH,
  crewFor,
  isLost,
  mended,
  paceOf,
  partAt,
  poured,
  signOf,
  struck,
} from './ferry-sums.js';
import {
  drawBell,
  drawFerry,
  drawSeep,
  drawSluice,
  showAground,
  showBell,
  showBlow,
  showBroken,
  showDry,
  showMending,
  showPoured,
  showSluice,
} from './ferry-light.js';
import { tr } from '../../lang/index.js';

/** what the ferry is doing. Sent to friends, so the values stay */
export const GOING = Object.freeze({
  MOORED: 'moored', // until somebody rings the bell
  SAIL: 'sail',
  DRY: 'dry', // at a landing, without oil
  THERE: 'there', // as far as it goes on this map
});
/** where a cask is */
export const AT = Object.freeze({ RACK: 'rack', HAND: 'hand', SEEP: 'seep', IN: 'in' });
/** what somebody can do on board or beside it: the words obey() understands */
export const TASK = Object.freeze({ BELL: 'bell', TAKE: 'take', FILL: 'fill', LIFT: 'lift', POUR: 'pour' });

const GAP = 3; // metres before a sluice at which it opens for the bow
const SPARED = 0.22; // seconds in which the hull is not hurt a second time
const REACH = 1.7;
/** places on board: [to port, ahead] */
const ON = { bell: [0, -2.7], casks: [0, -1.1], mast: [0, 0.9], mend: [[1.9, 0.4], [-1.9, 0.4], [0, 2.4]] }; // prettier-ignore

let kit = null; // everything of this map that is drawn or used; made again with every map

export const ferry = () => G.run?.ferry || null;
/** where it is and which way it points */
export const berth = () => kit.deck;
export const fighting = () => G.run?.state === ROOM_STATE.FIGHT;

/** a point on board, in the world */
export const aboard = ([side, ahead], d = kit.deck) => ({
  x: d.x + side * Math.cos(d.a) + ahead * Math.sin(d.a),
  z: d.z - side * Math.sin(d.a) + ahead * Math.cos(d.a),
});

export const awayFromFerry = (e) => hypot(e.x - kit.deck.x, e.z - kit.deck.z);
const everyone = () => G.net.heroes || [G.player];

// ------------------------------------------------------------ while the screen is dark
export function buildFerry(r) {
  const A = G.arena;
  const { path, stops, sluices, from } = A.river;
  r.hull ||= [...SOUND];
  const casks = crewFor(G.net.heads).casks;
  const F = (r.ferry = {
    s: from,
    lag: 0, // how far the host's is ahead of this one
    going: GOING.MOORED,
    pace: 0,
    stop: 0, // which landing comes next
    casks: Array.from({ length: casks }, () => ({ at: AT.RACK, by: null, seep: -1, full: 0 })),
    spent: [], // seeps that have given their oil
    foes: 0, // close by
    hands: 0, // heroes mending
    mending: false, // the hero of this screen does
    hurtT: 0,
    dryT: 0, // seconds without oil
    begun: false,
  });
  const seeps = stops.flatMap((q, stop) => q.seeps.map((s) => ({ ...s, stop })));
  kit = {
    path,
    deck: { x: 0, z: 0, a: 0, hx: FERRY.hx, hz: FERRY.hz, y: FERRY.deck },
    seen: null, // how it was a frame ago, to notice what has changed
    boat: A.herd('lastferry', 1),
    casks: A.herd('oilcask', casks),
    points: setWard(3, (damage, foe) => blow(damage, foe)),
    mast: { x: 0, z: 0, r: 0.2, y: FERRY.deck, h: 4 },
    seeps,
    gates: sluices.map((q) => buildSluice(A, q)),
    use: {},
  };
  if (seeps.length) {
    const pools = A.herd('seep', seeps.length);
    seeps.forEach((q, i) => A.moveProp(pools, q.x, 0, q.z, i * 1.7, 1, i));
  }
  A.obs.push(kit.mast);
  A.nav();
  settle(F);
  A.deck = kit.deck;
  addUses(F);
}

/** piles across the road. They sink when the ferry is close */
function buildSluice(A, q) {
  const n = Math.ceil((q.half * 2 + 3) / 1.3);
  const piles = Array.from({ length: n }, (_, i) => {
    const d = (i - (n - 1) / 2) * 1.3;
    return { x: q.x - Math.cos(q.a) * d, z: q.z + Math.sin(q.a) * d, r: 0.75, y: 0, h: 3 };
  }).filter((o) => A.sdf(o.x, o.z) < 0.9);
  A.obs.push(...piles);
  const gate = { s: q.s, a: q.a, piles, parts: A.herd('sluice', piles.length), sunk: 0, open: false, x: q.x, z: q.z };
  piles.forEach((o, i) => A.moveProp(gate.parts, o.x, 0, o.z, q.a, 1, i));
  return gate;
}

// ------------------------------------------------------------ what can be used
const hands = (hero) => ferry().casks.find((c) => c.at === AT.HAND && c.by === hero);
const lying = (F) => F.casks.filter((c) => c.at !== AT.IN);

function addUses(F) {
  const use = kit.use;
  const a = (o) => addInteractable({ x: 0, z: 0, r: 0, own: 1, mark: '', label: '', sub: '', ...o });
  use.bell = a({ draw: () => drawBell(aboard([0, -3.5]), F), act: () => ring() });
  use.casks = a({ act: () => ask(hands(G.player)?.full >= 1 ? TASK.POUR : TASK.TAKE) });
  use.mend = a({ label: tr('voyage.mend.name'), sub: tr('voyage.mend.d'), act() {} });
  use.seeps = kit.seeps.map((q, i) =>
    a({
      x: q.x,
      z: q.z,
      draw: () => drawSeep(q, F, i),
      act: () => ask(caskOn(F, i) ? TASK.LIFT : TASK.FILL, i),
    }),
  );
}

const caskOn = (F, i) => F.casks.find((c) => c.at === AT.SEEP && c.seep === i);

/** the first ringing is a vote like the one for a door; later anybody may stop it and let it go on */
function ring() {
  if (!fighting()) G.net.vote(READY) || castOff();
  else ask(TASK.BELL);
}

const ask = (task, i = 0) => G.net.deck(task, i) || obey(G.player, task, i);

/** r: from how far it can be used now, 0 if not at all. Only what can be used is pointed at from the edge of the screen */
const allow = (it, r, mark) => {
  it.r = r;
  it.mark = r ? mark : '';
};

/** which of them can be used now, by the hero of this screen, and what they say */
function offer(F) {
  const { bell, casks, mend, seeps } = kit.use;
  const quiet = G.run.state === ROOM_STATE.QUIET;
  const live = fighting();
  const word = quiet ? 'ready' : F.going === GOING.SAIL ? 'stop' : 'go';
  allow(bell, quiet || (live && (F.going === GOING.SAIL || F.going === GOING.MOORED)) ? REACH : 0, 'anchor');
  bell.label = tr(`voyage.bell.${word}`);
  bell.sub = tr(`voyage.bell.${word}Sub`);
  const dry = live && F.going === GOING.DRY;
  const mine = hands(G.player);
  const rack = F.casks.some((c) => c.at === AT.RACK);
  allow(casks, dry && (mine ? mine.full >= 1 : rack) ? REACH + 0.4 : 0, 'anchor');
  casks.label = mine ? tr('voyage.oil.pour') : tr('voyage.oil.take');
  casks.sub = tr('voyage.oil.left', { n: lying(F).length });
  const part = partAt(G.run.hull);
  allow(mend, live && part >= 0 && G.run.hull[part] < 1 ? REACH : 0, G.run.hull[part] < 0.5 ? 'temper' : '');
  Object.assign(mend, aboard(ON.mend[Math.max(0, part)]));
  seeps.forEach((it, i) => {
    const c = caskOn(F, i);
    const near = dry && kit.seeps[i].stop === F.stop;
    const lift = near && !mine && c?.full >= 1;
    const fill = near && !c && !F.spent[i] && mine && mine.full < 1;
    allow(it, lift || fill ? 2 : 0, 'tide');
    it.label = lift ? tr('voyage.oil.lift') : tr('voyage.oil.fill');
    it.sub = lift ? tr('voyage.oil.liftSub') : tr('voyage.oil.fillSub');
  });
}

// ------------------------------------------------------------ host
/** the bell is rung for the first time, by the hero alone or when everybody is ready */
export function castOff() {
  const r = G.run;
  if (!ferry() || r.state !== ROOM_STATE.QUIET) return;
  r.state = ROOM_STATE.FIGHT;
  r.t = 0;
  r.ferry.going = GOING.SAIL;
  audio.play('battle', { v: 0.8 });
  tellFerry();
}

/** somebody does something. What is no longer possible is passed over in silence */
export function obey(hero, task, i = 0) {
  const F = ferry();
  if (!F || !fighting() || hero.dead || !DOES[task]) return;
  DOES[task](F, hero, i);
  tellFerry();
}

const DOES = {
  [TASK.BELL](F) {
    if (F.going === GOING.SAIL) F.going = GOING.MOORED;
    else if (F.going === GOING.MOORED) F.going = GOING.SAIL;
  },
  [TASK.TAKE](F, hero) {
    const c = F.casks.find((q) => q.at === AT.RACK);
    if (F.going !== GOING.DRY || !c || hands(hero)) return;
    Object.assign(c, { at: AT.HAND, by: hero });
  },
  [TASK.FILL](F, hero, i) {
    const c = hands(hero);
    if (F.going !== GOING.DRY || !c || c.full >= 1 || F.spent[i] || caskOn(F, i) || kit.seeps[i]?.stop !== F.stop)
      return;
    Object.assign(c, { at: AT.SEEP, by: null, seep: i });
  },
  [TASK.LIFT](F, hero, i) {
    const c = caskOn(F, i);
    if (!c || c.full < 1 || hands(hero)) return;
    F.spent[i] = true;
    Object.assign(c, { at: AT.HAND, by: hero });
  },
  [TASK.POUR](F, hero) {
    const c = hands(hero);
    if (F.going !== GOING.DRY || !c || c.full < 1) return;
    Object.assign(c, { at: AT.IN, by: null, seep: -1 });
    if (F.casks.some((q) => q.at !== AT.IN)) return;
    F.going = GOING.MOORED;
    F.stop++;
  },
};

/** a foe strikes the hull */
function blow(damage) {
  const F = ferry();
  if (!F || !fighting() || F.hurtT > 0) return false;
  F.hurtT = SPARED;
  hurtHull(damage);
  return true;
}

/** damage from anywhere */
export function hurtHull(damage) {
  const r = G.run;
  if (!ferry() || !fighting()) return;
  r.hull = struck(r.hull, damage, G.net.heads);
  tellFerry();
}

const nextStop = (F) => G.arena.river.stops[F.stop]?.s ?? G.arena.river.to;

/** the host's part of a frame: how fast it goes, where it has to stop, and casks nobody holds any more. True if lost */
export function leadFerry(r, dt) {
  const F = r.ferry;
  F.foes = G.enemies.filter((e) => !e.dead && !e.ghost && awayFromFerry(e) < NEAR).length;
  const up = everyone().filter((h) => !h.dead);
  F.pace = F.going === GOING.SAIL ? paceOf({ foes: F.foes, company: up.some((h) => awayFromFerry(h) < WITH), sign: signOf(r.course) }) : 0; // prettier-ignore
  if (F.going === GOING.SAIL && F.s >= nextStop(F)) {
    const more = F.stop < G.arena.river.stops.length;
    F.going = more ? GOING.DRY : GOING.THERE;
    if (more) for (const c of F.casks) Object.assign(c, { at: AT.RACK, by: null, seep: -1, full: 0 });
    tellFerry();
  }
  for (const c of F.casks) {
    if (c.at !== AT.HAND || up.includes(c.by)) continue;
    // it falls where it came from
    Object.assign(c, { at: c.full >= 1 ? AT.SEEP : AT.RACK, by: null });
    tellFerry();
  }
  F.hands = menders(up);
  if (F.hands) r.hull = mended(r.hull, F.hands, dt);
  F.toldT = (F.toldT || 0) - dt;
  if (F.toldT <= 0) tellFerry();
  return isLost(r.hull);
}

const menders = (up) =>
  up.filter((h) => (h.remote ? h.mends && awayFromFerry(h) < FERRY.hz + 2 : ferry().mending)).length;

function tellFerry() {
  ferry().toldT = 0.5;
  G.net.ferry(packFerry());
}

// ------------------------------------------------------------ told and heard
/** everything a friend needs to know, in plain numbers; who carries a cask is still the hero itself */
export function packFerry() {
  const r = G.run;
  const F = r.ferry;
  return {
    s: F.s,
    go: F.going,
    pace: F.pace,
    stop: F.stop,
    hull: r.hull,
    foes: F.foes,
    casks: F.casks.map((c) => ({ ...c })),
    spent: kit.seeps.map((_, i) => !!F.spent[i]),
    wave: r.wave,
    star: r.star ? { turn: r.star.turn, done: r.star.done } : null,
  };
}

export function hearFerry(q) {
  const r = G.run;
  const F = r?.ferry;
  if (!F) return;
  F.lag = q.s - F.s;
  Object.assign(F, { going: q.go, pace: q.pace, stop: q.stop, foes: q.foes, spent: q.spent });
  q.casks.forEach((c, i) => F.casks[i] && Object.assign(F.casks[i], c));
  r.hull = q.hull;
  r.wave = q.wave;
  if (r.star && q.star) Object.assign(r.star, q.star);
}

// ------------------------------------------------------------ everybody, every frame
export function tickFerry(r, dt) {
  const F = r.ferry;
  if (!F || !kit) return;
  if (fighting() && !F.begun) begin(F);
  if (F.hurtT > 0) F.hurtT -= dt;
  const was = { ...kit.deck };
  if (fighting() && F.going === GOING.SAIL) F.s = Math.min(F.s + F.pace * dt, nextStop(F));
  if (Math.abs(F.lag) > 0.01) {
    const step = Math.abs(F.lag) > 6 ? F.lag : F.lag * Math.min(1, dt * 2);
    F.s += step;
    F.lag -= step;
  }
  settle(F);
  if (F.s > 0) ride(was, kit.deck);
  if (F.going === GOING.DRY) {
    F.dryT += dt;
    fill(F, dt);
  } else {
    F.dryT = 0;
  }
  for (const gate of kit.gates) tickSluice(gate, F, dt);
  mend(F, dt);
  notice(F, r);
  offer(F);
  placeCasks(F);
  drawFerry(kit.deck, F, r);
}

function begin(F) {
  F.begun = true;
  packGifts();
  music.target = 0.8;
}

/** puts the ferry and all that is on it where it belongs */
function settle(F) {
  const A = G.arena;
  const d = kit.deck;
  const q = along(kit.path, F.s);
  const heel = clamp(angDiff(d.a, q.a) * 6, -0.05, 0.05);
  Object.assign(d, { x: q.x, z: q.z, a: q.a });
  fx.deck(d);
  A.moveProp(kit.boat, d.x, 0, d.z, d.a, 1, 0, 0, heel);
  Object.assign(kit.mast, aboard(ON.mast));
  kit.points.forEach((p, i) => Object.assign(p, aboard([0, (i - 1) * 2.5]), { gy: FERRY.deck, yaw: d.a, aim: d.a }));
  if (kit.use.bell) {
    Object.assign(kit.use.bell, aboard(ON.bell));
    Object.assign(kit.use.casks, aboard(ON.casks));
  }
  // a vote for the bell is shown over it, as over a door (net/coop/gates.js)
  const bell = aboard(ON.bell);
  A.spots.lamp = [bell.x, bell.z];
}

/** whoever stands on the deck goes where it goes */
function ride(was, now) {
  if (was.x === now.x && was.z === now.z && was.a === now.a) return;
  const turn = angDiff(was.a, now.a);
  const take = (e) => {
    if (!onDeck(was, e.x, e.z)) return;
    const dx = e.x - was.x;
    const dz = e.z - was.z;
    const ahead = dx * Math.sin(was.a) + dz * Math.cos(was.a);
    const side = dx * Math.cos(was.a) - dz * Math.sin(was.a);
    Object.assign(e, aboard([side, ahead], now));
    e.yaw += turn;
  };
  if (!G.player.captor) take(G.player);
  if (G.net.guest) return; // their foes come from the host
  for (const e of G.enemies) if (!e.dead && !e.free) take(e);
}

function fill(F, dt) {
  for (const c of F.casks) {
    if (c.at !== AT.SEEP || c.full >= 1) continue;
    const q = kit.seeps[c.seep];
    const near = everyone().filter((h) => !h.dead && hypot(h.x - q.x, h.z - q.z) < HOLD).length;
    // the last drop is the host's
    c.full = Math.min(G.net.guest ? 0.99 : 1, c.full + poured(near, dt));
  }
}

function tickSluice(gate, F, dt) {
  if (!gate.open && F.s > gate.s - FERRY.hz - GAP) {
    gate.open = true;
    const A = G.arena;
    A.obs = A.obs.filter((o) => !gate.piles.includes(o));
    A.nav();
    showSluice(gate);
  }
  if (!gate.open) {
    drawSluice(gate);
  } else if (gate.sunk < 1) {
    gate.sunk = Math.min(1, gate.sunk + dt / 1.1);
    gate.piles.forEach((o, i) => G.arena.moveProp(gate.parts, o.x, -3 * gate.sunk ** 2, o.z, gate.a, gate.sunk < 1 ? 1 : 0, i)); // prettier-ignore
  }
}

/** the hero of this screen is at work on the hull for as long as the button is held and they stand still beside it */
function mend(F, dt) {
  const p = G.player;
  const it = kit.use.mend;
  const now = G.interact === it && it.r > 0 && !!input.held.interact && !p.dead && !p.act && p.dashT <= 0 && !p.captor;
  if (now !== F.mending) G.net.mends(now);
  F.mending = now;
  if (now) showMending(it, dt);
}

/** something is different from a frame ago: everybody sees and hears it, whoever decided it */
function notice(F, r) {
  const now = {
    going: F.going,
    part: partAt(r.hull),
    hull: r.hull.reduce((a, b) => a + b, 0),
    in: F.casks.filter((c) => c.at === AT.IN).length,
  };
  const was = kit.seen || now;
  kit.seen = now;
  if (now.hull < was.hull - 0.004) showBlow(kit.deck, now.part);
  if (now.part !== was.part && now.part !== 0) {
    showBroken(kit.deck, was.part);
    emit('hullBroken', was.part);
    r.broken = (r.broken || 0) + 1;
  }
  if (now.in > was.in) showPoured(aboard(ON.casks), now.in === F.casks.length);
  if (now.going === was.going) return;
  if (now.going === GOING.DRY) showDry(F.casks.length);
  else if (now.going === GOING.THERE) showAground(kit.deck);
  else if (fighting() && !(was.going === GOING.DRY)) showBell(aboard([0, -3.5]), now.going === GOING.SAIL);
}

function placeCasks(F) {
  const A = G.arena;
  F.casks.forEach((c, i) => {
    if (c.at === AT.RACK || c.at === AT.IN) {
      const q = aboard([i % 2 ? -1.18 : 1.18, -1.55 - (i >> 1) * 0.72]);
      A.moveProp(kit.casks, q.x, FERRY.deck, q.z, kit.deck.a, 0.86, i);
    } else if (c.at === AT.HAND && c.by) {
      const { x, z, yaw = 0 } = c.by;
      const back = 0.55;
      A.moveProp(kit.casks, x - Math.sin(yaw) * back, fx.H(x, z) + 0.7, z - Math.cos(yaw) * back, yaw, 0.72, i, 0.18);
    } else if (c.at === AT.SEEP && kit.seeps[c.seep]) {
      const q = kit.seeps[c.seep];
      A.moveProp(kit.casks, q.x, 0.06, q.z, i, 0.95, i, c.full < 1 ? Math.sin(G.time * 9) * 0.02 : 0);
    }
  });
}
