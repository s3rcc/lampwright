// The thralls at this screen: getting up, a frame of their lives, and going out. They belong to the hero of this
// player, so in co-op everybody works out their own, and friends are shown them (net/coop/thralls.js).
// What they decide is in rules.js, what makes one kind different in registry.js, how they look in models/thralls.js.
import { G } from '../../core/state.js';
import { angOf, damp, hypot } from '../../core/utils.js';
import { THRALLS, poseThrall } from '../../models/thralls.js';
import { Rig } from '../../render/rig.js';
import { damageEnemy, hitCircle, nextId } from '../combat/blows.js';
import { stun } from '../combat/poise.js';
import { closestPart, gap } from '../combat/space.js';
import {
  showBite,
  showCandle,
  showKindled,
  showLanding,
  showRise,
  showSnuffed,
  showWild,
} from '../combat/feedback.js';
import { THRALL } from './registry.js';
import {
  CROWD,
  LOST,
  capOf,
  counted,
  fedOnce,
  leapAt,
  lowest,
  paceOfThrall,
  placeOf,
  quarryOf,
  rankOf,
  strengthOfThrall,
  turned,
  waxOf,
} from './rules.js';

/** @typedef {import('../types.js').Thrall} Thrall */
/** @typedef {import('../types.js').Hero} Hero */

/** @type {Thrall[]} */
G.thralls = [];

const RISE = 0.6; // seconds it takes to climb out
const FALL = 0.45;
const LEAP = 0.34;
const TIRED = 2.2; // seconds before the same thrall can be sent again
const STUCK = 1.1; // seconds without getting anywhere before it is fetched

const standing = () => G.thralls.filter((t) => t.phase !== 'fall');

function enter(t, phase) {
  t.phase = phase;
  t.phaseAge = 0;
}

/** a body of this kind, with a rim of its own light: never taken for a foe */
export function thrallRig(kind) {
  const rig = Rig.get('thrall_' + kind, THRALLS[kind]);
  const { c, size } = THRALL[kind];
  rig.u.uOutCol.value.setRGB(c[0] * 0.42, c[1] * 0.42, c[2] * 0.42);
  rig.u.uDiss.value = 1;
  rig.scale = size;
  return rig;
}

// ------------------------------------------------------------ getting up
/**
 * Calls one of the dead. If all of its kind are up, the one with the shortest candle gets a new one instead.
 * @param {Hero} p
 * @param {string} kind in THRALL
 * @param {{x?: number, z?: number, extra?: boolean, guest?: boolean, wax?: number}} [o] extra: on top of the usual number;
 *   guest: the same, and called by a death; wax: share of a whole candle
 * @returns {Thrall|null}
 */
export function raiseThrall(p, kind, o = {}) {
  const def = THRALL[kind];
  const wax = waxOf(def, p.st) * (o.wax ?? 1);
  const same = counted(G.thralls).filter((t) => t.kind === kind);
  const extra = !!(o.extra || o.guest);
  if (!extra && same.length >= capOf(def, p.st)) return kindle(lowest(same), wax);
  if (standing().length >= CROWD) return null;
  const spot = { x: o.x ?? p.x, z: o.z ?? p.z, gy: undefined };
  G.arena.collide(spot, def.r);
  const t = {
    uid: nextId(),
    kind,
    def,
    owner: p,
    moves: p.moves,
    x: spot.x,
    z: spot.z,
    yaw: p.yaw,
    r: def.r,
    phase: 'rise',
    phaseAge: 0,
    wax,
    fullWax: wax,
    restTime: 0,
    swiftTime: 0,
    wildTime: 0,
    risen: false,
    tiredTime: 0,
    strikeTime: 0,
    fed: def.grows ? p.st.f_more || 0 : 0,
    lost: 0,
    walk: 0,
    moveAmt: 0,
    lift: 0,
    extra,
    guest: !!o.guest,
    quarry: null,
    leap: null,
    rig: thrallRig(kind),
  };
  G.arena.settle(t, 0);
  G.thralls.push(t);
  showRise(t);
  return t;
}

/** a new candle, and a second wind */
function kindle(t, wax) {
  t.wax = t.fullWax = Math.max(t.wax, wax);
  t.swiftTime = Math.max(t.swiftTime, 3);
  t.fed = Math.max(t.fed, fedOnce(t));
  showKindled(t);
  return t;
}

/**
 * One call: as many of a kind as come together, side by side at one place.
 * @param {Hero} p
 * @param {string} kind in THRALL
 * @param {{x: number, z: number}} at
 * @param {{extra?: boolean, wax?: number}} [o] as in raiseThrall
 */
export function callThralls(p, kind, at, o = {}) {
  const n = THRALL[kind].litter || 1;
  for (let i = 0; i < n; i++) raiseThrall(p, kind, { ...rankOf(i, n, at, p.yaw), ...o });
}

// ------------------------------------------------------------ what their hero can ask of them
/** everybody hurries for a while */
export function hurryThralls(seconds) {
  for (const t of standing()) t.swiftTime = Math.max(t.swiftTime, seconds);
}

/** everybody hurries for a while, and strikes harder */
export function maddenThralls(seconds) {
  for (const t of standing()) {
    t.wildTime = Math.max(t.wildTime, seconds);
    showWild(t);
  }
}

/**
 * Whoever is not out of breath jumps to one place and comes down on whoever is there.
 * o: dmg, r, src, om, pc, stag, stun, foe (whom they go on with), all (even the tired ones), land(x, z)
 */
export function sendThralls(x, z, o) {
  const l = standing().filter((t) => t.phase !== 'leap' && (o.all || t.tiredTime <= 0));
  l.forEach((t, i) => {
    const a = (i / l.length) * Math.PI * 2;
    const far = l.length > 1 ? 0.8 : 0;
    const to = { x: x + Math.sin(a) * far, z: z + Math.cos(a) * far, gy: undefined };
    G.arena.collide(to, t.r);
    t.leap = { ...o, x0: t.x, z0: t.z, x: to.x, z: to.z, high: 1.6 + hypot(to.x - t.x, to.z - t.z) * 0.12 };
    t.tiredTime = TIRED;
    if (o.foe) t.quarry = o.foe;
    enter(t, 'leap');
  });
  return l.length;
}

/** goes under here and comes up there, with a new candle. Returns null if nobody of this kind is up */
export function unearthThrall(p, kind, x, z) {
  const t = lowest(standing().filter((q) => q.kind === kind));
  if (!t) return null;
  kindle(t, waxOf(t.def, p.st));
  comeUp(t, x, z);
  return t;
}

/** one of them goes out. Returns false if nobody is there */
export function snuffThrall() {
  const t = lowest(standing());
  if (!t) return false;
  goOut(t);
  return true;
}

function goOut(t) {
  if (t.owner.st.f_twice && !t.risen && !t.extra) {
    t.risen = true;
    t.wax = t.fullWax / 2;
    showKindled(t);
    return;
  }
  enter(t, 'fall');
  showSnuffed(t);
  t.owner.hero.trait.out?.(t.owner, t);
}

/** a new place: nobody comes along */
export function clearThralls() {
  for (const t of G.thralls) t.rig.free();
  G.thralls.length = 0;
}

// ------------------------------------------------------------ a frame of one of them
/** a heading that slides around what stands in the way */
function heading(t, x, z) {
  const A = G.arena;
  const to = angOf(x - t.x, z - t.z);
  const ahead = t.r + 0.9;
  for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
    const a = to + o * (t.uid % 2 ? 1 : -1);
    if (!A.blocked(t.x + Math.sin(a) * ahead, t.z + Math.cos(a) * ahead, t.r * 0.6, t.gy)) return a;
  }
  return to;
}

/** one step towards a place. Returns how far it still is */
function walkTo(t, x, z, near, dt) {
  const d = hypot(x - t.x, z - t.z);
  if (d <= near) return d;
  const a = heading(t, x, z);
  const v = Math.min(t.def.sp * paceOfThrall(t, t.owner.st), (d - near) / Math.max(dt, 1e-3));
  t.x += Math.sin(a) * v * dt;
  t.z += Math.cos(a) * v * dt;
  t.yaw = turned(t.yaw, Math.sin(a), Math.cos(a), 12 * dt);
  return d;
}

/** gone here, there again */
function comeUp(t, x, z) {
  showSnuffed(t);
  Object.assign(t, { x, z, gy: undefined, lift: 0, lost: 0, quarry: null, leap: null });
  G.arena.settle(t, 0);
  enter(t, 'rise');
  showRise(t);
}

function bite(t) {
  const { def, owner, quarry } = t;
  const dmg = strengthOfThrall(t);
  const ahead = (def.reach + t.r) * 0.8;
  const x = t.x + Math.sin(t.yaw) * ahead;
  const z = t.z + Math.cos(t.yaw) * ahead;
  if (def.wide) {
    if (!hitCircle(x, z, def.wide, dmg, 'thrall', { c: def.c, heavy: true })) return;
    if (def.stun) stunIn(x, z, def.wide, def.stun);
  } else {
    if (!quarry || !inBlow(quarry, t.x, t.z, t.r + def.reach + 0.6)) return;
    damageEnemy(quarry, dmg, 'thrall', { ox: t.x, oz: t.z, c: def.c, pt: closestPart(quarry, t.x, t.z) });
  }
  owner.hero.trait.bite?.(owner, x, z);
}

function stunIn(x, z, r, seconds) {
  for (const e of G.enemies) if (inBlow(e, x, z, r)) stun(e, seconds);
}

const inBlow = (e, x, z, r) => !e.dead && !e.ghost && gap(e, x, z) < r;

/** what it does in each phase, with dt already in its own pace */
const PHASE = {
  rise(t) {
    if (t.phaseAge >= RISE) enter(t, 'go');
  },

  go(t, dt) {
    const p = t.owner;
    const e = (t.quarry = quarryOf(t, p, G.enemies, p.marked));
    if (e) {
      const body = closestPart(e, t.x, t.z);
      const near = t.r + body.r + t.def.reach * 0.7;
      const d = walkTo(t, body.x, body.z, near, dt);
      if (d > near + 0.35) return;
      t.yaw = turned(t.yaw, body.x - t.x, body.z - t.z, 14 * dt);
      if (t.restTime <= 0) enter(t, 'wind');
      return;
    }
    const l = standing();
    const q = placeOf(l.indexOf(t), l.length, p);
    if (walkTo(t, q.x, q.z, 0.35, dt) < 0.8) t.yaw = turned(t.yaw, Math.sin(p.yaw), Math.cos(p.yaw), 5 * dt);
  },

  wind(t, dt) {
    const e = t.quarry;
    if (e && !e.dead) t.yaw = turned(t.yaw, e.x - t.x, e.z - t.z, 7 * dt);
    if (t.phaseAge < t.def.wind) return;
    t.restTime = t.def.rest;
    enter(t, 'go');
    t.strikeTime = 0.22;
    showBite(t);
    bite(t);
  },

  leap(t) {
    const { leap } = t;
    const at = leapAt(leap, t.phaseAge / LEAP);
    t.yaw = angOf(leap.x - leap.x0, leap.z - leap.z0);
    t.x = at.x;
    t.z = at.z;
    t.lift = at.y;
    if (t.phaseAge < LEAP) return;
    t.lift = 0;
    t.leap = null;
    t.strikeTime = 0.22;
    enter(t, 'go');
    const share = 1 + 0.25 * t.fed;
    showLanding(t, leap.r);
    const { r, dmg, src, om, pc, stag, stun } = leap;
    hitCircle(t.x, t.z, r, dmg * share, src, { om, pc, stag, kb: 3, soft: true });
    if (stun) stunIn(t.x, t.z, r, stun);
    leap.land?.(t.x, t.z);
  },

  fall() {},
};

/** left behind on the other side of a wall or a pit */
function fallBehind(t, moved, dt) {
  const { x, z } = t.owner;
  const wants = t.phase === 'go' && (t.quarry ? t.restTime <= 0 : hypot(t.x - x, t.z - z) > 3.4);
  t.lost = wants && moved < t.def.sp * dt * 0.25 ? t.lost + dt : 0;
  return t.lost > STUCK || hypot(t.x - x, t.z - z) > LOST;
}

/** thralls do not stand in each other. i: its place in the list */
function keepApart(t, i) {
  for (let j = 0; j < i; j++) {
    const o = G.thralls[j];
    if (o.phase === 'fall' || o.phase === 'leap') continue;
    const dx = t.x - o.x;
    const dz = t.z - o.z;
    const d = hypot(dx, dz);
    const m = t.r + o.r;
    if (d >= m || d < 1e-3) continue;
    const k = ((m - d) / d) * 0.25;
    t.x += dx * k;
    t.z += dz * k;
    o.x -= dx * k;
    o.z -= dz * k;
  }
}

function look(t, dt) {
  const { rig } = t;
  t.moveAmt = damp(t.moveAmt, Math.min(1, t.speed / t.def.sp), 10, dt);
  t.walk += t.speed * dt;
  poseThrall(rig, t);
  rig.x = t.x;
  rig.y = t.lift;
  rig.z = t.z;
  rig.base = t.vy || 0;
  rig.yaw = t.yaw;
  rig.scale = t.def.size * (1 + 0.1 * t.fed);
  const { phase, phaseAge } = t;
  rig.u.uDiss.value =
    phase === 'rise' ? Math.max(0, 1 - phaseAge / (RISE * 0.7)) : phase === 'fall' ? Math.min(1, phaseAge / FALL) : 0;
  rig.update(dt);
  if (phase !== 'fall') showCandle(t, dt);
}

function live(t, i, dt) {
  const own = dt * paceOfThrall(t, t.owner.st);
  t.phaseAge += own;
  if (t.restTime > 0) t.restTime -= own;
  if (t.swiftTime > 0) t.swiftTime -= dt;
  if (t.wildTime > 0) t.wildTime -= dt;
  if (t.tiredTime > 0) t.tiredTime -= dt;
  if (t.strikeTime > 0) t.strikeTime -= dt;
  const { x, z } = t;
  PHASE[t.phase](t, dt);
  if (t.phase !== 'leap' && t.phase !== 'fall') {
    keepApart(t, i);
    G.arena.collide(t, t.r);
    if (t.phase !== 'rise') t.wax -= dt;
  }
  G.arena.settle(t, dt);
  const moved = hypot(t.x - x, t.z - z);
  t.speed = moved / Math.max(dt, 1e-3);
  if (t.phase === 'fall') return;
  if (t.wax <= 0) goOut(t);
  else if (fallBehind(t, moved, dt)) comeUp(t, t.owner.x, t.owner.z);
}

/** once a frame, right after the hero and before the foes */
export function updateThralls(dt) {
  const l = G.thralls;
  for (let i = l.length - 1; i >= 0; i--) {
    const t = l[i];
    // whoever called them has fallen, or is somebody else now
    if (t.phase !== 'fall' && (t.owner.dead || t.owner !== G.player || t.moves !== t.owner.moves)) enter(t, 'fall');
    live(t, i, dt);
    look(t, dt);
    if (t.phase !== 'fall' || t.phaseAge < FALL) continue;
    t.rig.free();
    l.splice(i, 1);
  }
}
