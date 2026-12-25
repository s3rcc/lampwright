// Foes. The host's machine plays them and sends how they stand; a guest's machine shows puppets of them and tells
// the host what its hero did to them. No foe, boss or blessing needs code of its own here.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { hurtHero, killEnemy } from '../../game/combat/blows.js';
import { stands } from '../../game/combat/poise.js';
import { tickStatus } from '../../game/combat/status.js';
import { fallDown, takeOver } from '../../game/run/relight.js';
import { DEF } from '../../game/foes/registry.js';
import { spawnFoe } from '../../game/foes/spawn.js';
import { plate, seeThrough } from '../../game/foes/looks.js';
import { afflict, AFF } from '../../game/afflict.js';
import { clamp, damp, hypot, angDiff, rgb, pick } from '../../core/utils.js';
import { link } from '../link.js';
import { tape, posed, pose, glide } from '../stage.js';
import { hosting, guesting, here, on } from './session.js';
import { hear, tell, tellAll, tellHost, num, own, list } from './messages.js';
import { newer } from './friend.js';
import { ROOM_STATE } from '../../constants/rooms.js';

/** what a guest's blow may leave on a foe, and the longest it may last */
const MARKS = { stun: 4, freeze: 3, snare: 6, stagger: 1.5, dazzle: 8, vuln: 8, chill: 14 };
const MARK = Object.keys(MARKS);
/** and what it may not leave on a boss or a guardian (combat/poise.js) */
const HOLDS = new Set(['stun', 'freeze', 'stagger']);
const PART = 5; // foes in one message
const LOST = 1.5; // seconds without word of a foe, while others are heard of, after which it is gone

let known = new Map(); // uid -> foe, on either side
let hits = new Map(); // uid -> what this guest did to it since the last message
let killer = null; // the guest whose blow is being dealt with
let last = -1;
let heardAt = 0;

on('run', () => {
  known = new Map();
  hits = new Map();
});
on('place', () => {
  known = new Map();
  hits = new Map();
  last = -1;
});

export const foeBy = (uid) => known.get(uid);

// ------------------------------------------------------------ host: whom they go for
const closest = (x, z, keep, l = G.net.heroes || []) => {
  let b = null;
  let bd = 1e9;
  for (const h of l) {
    const d = hypot(h.x - x, h.z - z) * (h === keep ? 0.8 : 1);
    if (!h.dead && d < bd) {
      bd = d;
      b = h;
    }
  }
  return b;
};

export const near = (x, z) => closest(x, z);

/**
 * ordinary foes keep to whoever is near and think again between moves; a boss picks anew for every move. Somebody in
 * another foe's grip can do nothing, so the rest go for those who still can
 */
export function target(e) {
  const l = G.net.heroes;
  if (!l) return null;
  if (e.captive) return e.captive;
  const t = e.tgt;
  const ok = t && !t.dead && !t.captor && l.includes(t);
  if (e.boss || e.mini) {
    if (ok && e.tgtFor === e.last) return t;
    const up = l.filter((h) => !h.dead);
    const other = up.filter((h) => h !== t);
    e.tgtFor = e.last;
    e.tgt = other.length && Math.random() < 0.75 ? pick(other) : ok ? t : up[0] || null;
    return e.tgt;
  }
  if (ok && (e.gen ? G.time < e.tgtT + 5 : G.time < e.tgtT)) return t;
  const loose = l.filter((h) => !h.captor);
  e.tgt = closest(e.x, e.z, t, loose);
  e.tgtT = G.time + 3;
  return e.tgt;
}

// ------------------------------------------------------------ host: what happens to them and what they do
export function spawned(e) {
  if (!hosting() || !own(DEF, e.id)) return;
  known.set(e.uid, e);
  tellAll('foe', {
    u: e.uid,
    id: e.id,
    x: +e.x.toFixed(2),
    z: +e.z.toFixed(2),
    hp: Math.round(e.maxHp),
    ar: Math.round(e.maxArmor),
    el: e.elite ? e.affix : undefined,
    sc: e.scale,
    r: e.r,
    h: e.h,
    mi: e.minion ? 1 : 0,
  });
}

export function fell(e, src) {
  if (!hosting()) return;
  known.delete(e.uid);
  tellAll('fell', { u: e.uid, by: src === 'net' ? killer : null });
}

/** a Restless boss is down, and later somebody else stands in its place */
export const falls = (e) => hosting() && tellAll('falls', { u: e.uid });

export function rises(old, risen) {
  if (!hosting()) return;
  known.delete(old.uid);
  tellAll('rises', { u: old.uid, n: risen.uid });
}

export function hurt(p, dmg, from, o = {}) {
  if (p.dead || p.inv > 0) return false;
  p.inv = o.dot ? 0.35 : 0.6;
  tell(p, 'hurt', { d: Math.round(dmg * 10) / 10, f: from?.uid, dot: o.dot ? 1 : 0 });
  return true;
}

export function afflictFriend(p, id, dur) {
  p.affT ||= {};
  if (p.dead || G.time < (p.affT[id] || 0)) return false;
  p.affT[id] = G.time + 0.4;
  tell(p, 'aff', { id, d: dur });
  return true;
}

/** before the foes move: remember where friends stood, to know what pushed them */
export function mark() {
  for (const f of G.net.heroes || []) {
    if (!f.remote) continue;
    f.was = [f.x, f.z];
    f.kx = f.kz = 0;
  }
}

export function measure() {
  for (const f of G.net.heroes || []) {
    if (!f.remote) continue;
    const p = (f.push ||= [0, 0, 0, 0]);
    p[0] += f.x - f.was[0];
    p[1] += f.z - f.was[1];
    p[2] += f.kx;
    p[3] += f.kz;
  }
}

/** every foe as it stands, in a few small messages */
export function packFoes(n) {
  const l = [];
  for (const e of G.enemies) {
    if (e.dead || !known.has(e.uid)) continue;
    const g = e.rig;
    l.push([
      e.uid,
      e.x,
      e.z,
      g.yaw % (Math.PI * 2),
      e.hp < 1 ? e.hp : Math.round(e.hp),
      Math.round(e.armor),
      e.shield,
      e.vy || 0,
      g.y,
      (e.ghost ? 1 : 0) | (e.inv > 0 ? 2 : 0) | (e.guard ? 4 : 0) | (stands(e) ? 8 : 0),
      g.u.uDiss.value,
      Math.max(0, e.stun),
      Math.max(0, e.freeze),
      g.pitch,
      g.roll,
      e.vein || 0,
      posed(g),
      e.limbs?.map((q) => [q.x, q.z, q.r]),
    ]);
  }
  const out = [];
  do out.push([n, here(), G.darkT || 0, l.splice(0, PART)]);
  while (l.length);
  return out;
}

export function sendPushes() {
  for (const f of G.net.heroes || []) {
    if (!f.remote || !f.push || (!f.pull && !f.push.some((v) => Math.abs(v) > 0.003))) continue;
    tell(f, 'push', { v: f.push.map((v) => +v.toFixed(3)), e: f.pull?.e?.uid });
    f.push.fill(0);
    f.pull = null;
  }
}

/** a guest's blows. Foes have the last word: one that cannot be hurt right now is not */
hear('hit', { from: 'guest' }, (m, f) => {
  for (const h of list(m.l, 80)) {
    if (!Array.isArray(h) || h.length !== 6 + MARK.length || !h.every(Number.isFinite)) continue;
    const e = known.get(h[0]);
    if (!e || e.dead || e.inv > 0 || e.ghost) continue;
    e.armor = Math.max(0, e.armor - num(h[2], 0, 1e5));
    e.shield = Math.max(0, e.shield - num(h[3], 0, 9));
    MARK.forEach((k, i) => {
      if (e.unbowed && HOLDS.has(k)) return;
      e[k] = Math.max(e[k] || 0, num(h[6 + i], 0, MARKS[k]));
    });
    if (h[6 + MARK.indexOf('chill')] > 0) e.chillT = 4;
    if (!e.boss) {
      e.kx += num(h[4], -40, 40);
      e.kz += num(h[5], -40, 40);
    }
    const d = num(h[1], 0, 1e5);
    if (!d) continue;
    e.hp -= d;
    e.lastHit = G.time;
    e.aggro = true;
    e.flash = Math.max(e.flash, 0.3);
    if (e.hp > 0) {
      e.onDamage?.(e);
      continue;
    }
    killer = f.id;
    killEnemy(e, 'net');
    killer = null;
  }
});

// ------------------------------------------------------------ guest: puppets
const LIFELESS = { ai: null, tick: null, init: null, pose: null, solve: null };

hear('foe', { from: 'host' }, (m) => {
  if (!own(DEF, m.id) || G.enemies.length > 60 || known.has(m.u)) return;
  const e = spawnFoe(m.id, num(m.x, -99, 99), num(m.z, -99, 99), {
    def: Object.assign(Object.create(DEF[m.id]), LIFELESS),
    elite: !!m.el,
    affix: typeof m.el === 'string' ? m.el : undefined,
  });
  Object.assign(e, {
    net: 1,
    uid: m.u,
    maxHp: num(m.hp, 1, 1e7, 1),
    maxArmor: num(m.ar, 0, 1e7),
    armor: num(m.ar, 0, 1e7),
    scale: num(m.sc, 0.1, 9, 1),
    r: num(m.r, 0.1, 12, 0.5),
    h: num(m.h, 0.1, 30, 1.7),
    minion: m.mi ? 1 : undefined,
    tx: e.x,
    tz: e.z,
    tyaw: e.yaw,
    ty: 0,
    tvy: e.vy || 0,
    diss: 1,
    ghost: true,
    heard: G.real,
    onLethal: () => {
      e.hp = 0;
      return true; // the host has the last word
    },
  });
  e.hp = e.hpG = e.maxHp;
  e.rig.scale = e.scale;
  e.rig.to = null;
  e.rig.set1 = false;
  known.set(m.u, e);
});

hear('fell', { from: 'host' }, (m) => {
  const e = known.get(m.u);
  if (!e || e.dead) return;
  known.delete(m.u);
  e.onLethal = null;
  killEnemy(e, m.by === link.me ? 'attack' : 'net');
});

hear('falls', { from: 'host' }, (m) => {
  const e = known.get(m.u);
  if (e && !e.dead) fallDown(e);
});

hear('rises', { from: 'host' }, (m) => {
  const old = known.get(m.u);
  const risen = known.get(m.n);
  if (!old || !risen) return;
  known.delete(m.u);
  takeOver(old, risen);
});

hear('hurt', { from: 'host' }, (m) => {
  hurtHero(G.player, num(m.d, 0, 5000), known.get(m.f) || null, { dot: !!m.dot });
});

hear('aff', { from: 'host' }, (m) => {
  if (own(AFF, m.id)) afflict(G.player, m.id, num(m.d, 0, 10));
});

hear('push', { from: 'host' }, (m) => {
  const p = G.player;
  const v = list(m.v, 4);
  if (p.dead) return;
  p.x += num(v[0], -2, 2);
  p.z += num(v[1], -2, 2);
  p.kx += num(v[2], -40, 40);
  p.kz += num(v[3], -40, 40);
  const e = known.get(m.e);
  if (e) p.pull = { e, t: 0.45, v: 17 };
});

export function readFoes(m) {
  const [n, place, dark, l] = m;
  if (!guesting() || place !== here() || !Array.isArray(l) || (n !== last && !newer(n, last))) return;
  last = n;
  heardAt = G.real;
  if (G.run?.state === ROOM_STATE.FIGHT) G.darkT = num(dark, 0, 1);
  for (const a of l) {
    const e = known.get(a[0]);
    if (!e || e.dead) continue;
    const h = hits.get(e.uid)?.v || [0, 0, 0]; // struck here, not known there yet
    e.heard = G.real;
    [, e.tx, e.tz, e.tyaw] = a;
    e.hp = Math.max(0, a[4] - h[0]);
    e.armor = Math.max(0, a[5] - h[1]);
    e.shield = Math.max(0, a[6] - h[2]);
    e.tvy = e.gy = a[7];
    e.ty = a[8];
    e.ghost = !!(a[9] & 1);
    e.inv = a[9] & 2 ? 0.2 : 0;
    e.guard = !!(a[9] & 4);
    e.firm = !!(a[9] & 8);
    e.diss = a[10];
    e.stun = Math.max(a[11], hits.get(e.uid)?.m.stun || 0);
    e.freeze = Math.max(a[12], hits.get(e.uid)?.m.freeze || 0);
    e.rig.pitch = a[13];
    e.rig.roll = a[14];
    e.vein = a[15];
    pose(e.rig, a[16]);
    e.limbs = Array.isArray(a[17]) ? a[17].map(([x, z, r]) => ({ x, z, r })) : undefined;
  }
}

/** before the hero acts: how every puppet stands. The difference afterwards is what the hero did */
export function weigh() {
  for (const e of G.enemies) {
    if (!e.net) continue;
    e.before = { v: [e.hp, e.armor, e.shield], m: Object.fromEntries(MARK.map((k) => [k, e[k] || 0])) };
    e.kx = e.kz = 0;
  }
}

export function reckon() {
  for (const e of G.enemies) {
    const b = e.before;
    e.before = null;
    if (!e.net || !b || e.dead) continue;
    const v = [b.v[0] - e.hp, b.v[1] - e.armor, b.v[2] - e.shield].map((q) => Math.max(0, q));
    // a killing blow is rounded up, or a sliver of life would be left on the other side
    if (e.hp <= 0) v[0] += 1;
    const m = MARK.filter((k) => (e[k] || 0) > b.m[k] + 0.02);
    if (!m.length && !e.kx && !e.kz && !v.some((q) => q > 0.001)) continue;
    const h = hits.get(e.uid) || { v: [0, 0, 0], k: [0, 0], m: {} };
    v.forEach((q, i) => {
      h.v[i] += q;
    });
    h.k[0] += e.kx;
    h.k[1] += e.kz;
    for (const k of m) h.m[k] = Math.max(h.m[k] || 0, e[k]);
    hits.set(e.uid, h);
  }
}

export function sendHits() {
  if (!hits.size) return;
  const row = ([u, h]) => [u, ...h.v, ...h.k, ...MARK.map((k) => h.m[k] || 0)].map((v) => +v.toFixed(2));
  tellHost('hit', { l: [...hits].map(row) });
  hits = new Map();
}

/** once a frame, in place of the foes' own thinking */
export function puppets(dt) {
  const taping = tape.on;
  tape.on = false;
  const E = G.enemies;
  const fresh = G.real - heardAt < 0.5;
  for (let i = E.length - 1; i >= 0; i--) {
    const e = E[i];
    const g = e.rig;
    e.t += dt;
    if (!e.dead && e.net && fresh && G.real - e.heard > LOST) {
      e.dead = true;
      e.deadT = 0;
      known.delete(e.uid);
    }
    if (!e.dead) {
      follow(e, g, dt);
      continue;
    }
    e.deadT += dt;
    const T = e.boss ? 2.6 : 0.6;
    g.u.uDiss.value = clamp(e.deadT / T, 0, 1);
    if (g.smooth) glide(g, dt);
    else g.update(dt);
    if (e.deadT < T) continue;
    e.gone = true;
    g.free();
    E[i] = E[E.length - 1];
    E.pop();
  }
  tape.on = taping;
}

function follow(e, g, dt) {
  if (!e.ghost) tickStatus(e, dt);
  for (const k of ['stun', 'freeze', 'snare', 'stagger']) if (e[k] > 0) e[k] -= dt;
  if (hypot(e.tx - e.x, e.tz - e.z) > 5) {
    e.x = e.tx;
    e.z = e.tz;
  }
  e.x = damp(e.x, e.tx, 16, dt);
  e.z = damp(e.z, e.tz, 16, dt);
  e.yaw += angDiff(e.yaw, e.tyaw) * (1 - Math.exp(-16 * dt));
  g.x = e.x;
  g.z = e.z;
  g.yaw = e.yaw;
  g.y = damp(g.y, e.ty, 18, dt);
  g.base = e.vy = damp(e.vy || 0, e.tvy, 18, dt);
  g.rate = 22;
  const u = g.u;
  e.flash = Math.max(0, e.flash - dt * 11);
  u.uFlash.value = Math.min(0.85, e.flash);
  u.uFlashCol.value.setRGB(1, 1, 1);
  const cold = e.freeze > 0 ? 1.7 : e.chill > 0 ? 1.25 : 1;
  u.uTint.value.setRGB(e.tint0[0] / cold, e.tint0[1], e.tint0[2] * cold);
  u.uDiss.value = damp(u.uDiss.value, e.diss, 20, dt);
  if (g.smooth) {
    u.uBase.value = g.base;
    glide(g, dt);
    u.uVein.value.set(...rgb(e.def.soul), damp(u.uVein.value.w, e.vein || 0, 3, dt));
    seeThrough(u);
  } else {
    g.update(dt);
  }
  e.hpG = damp(e.hpG, e.hp, 7, dt);
  fx.ambient(e.x, e.z, e.r * 1.6, rgb(e.def.soul), 0.12);
  plate(e, dt);
}
