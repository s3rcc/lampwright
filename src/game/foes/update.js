// What every foe does every frame, one step after another. What makes them different is in their definition.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { C } from '../combat/colors.js';
import { damageEnemy } from '../combat/blows.js';
import { wardFor } from '../combat/ward.js';
import { shake, stun } from '../combat/poise.js';
import { tickStatus } from '../combat/status.js';
import { rgb, rand, chance, clamp, damp, hypot } from '../../core/utils.js';
import { sync, shine, plate } from './looks.js';
import { aimAt } from './steering.js';
import { snd, done } from './attacks.js';

G.atk = 0;

const TELE = rgb(0xff4060);

// ------------------------------------------------------------ a foe's frame, step by step
/** falls over and fades. Returns true once nothing is left */
function fade(e, dt) {
  const d = e.def;
  e.deadT += dt;
  const T = e.boss ? 2.6 : 0.6;
  e.x += e.kx * dt;
  e.z += e.kz * dt;
  const k = Math.exp(-6 * dt);
  e.kx *= k;
  e.kz *= k;
  if (!e.boss) G.arena.collide(e, e.r * 0.5);
  if (!e.free) G.arena.settle(e, dt);
  e.rig.u.uDiss.value = clamp((e.deadT - (e.boss ? 0.9 : 0.06)) / (T - (e.boss ? 0.9 : 0.06)), 0, 1);
  e.stagger = 1;
  e.flash = Math.max(e.flash, 0.4 - e.deadT * 2);
  sync(e, dt);
  if (e.boss && chance(dt * 30)) {
    fx.burst({
      n: 2,
      x: e.x + rand(-1, 1),
      z: e.z + rand(-1, 1),
      y: rand(0.5, e.h),
      c: rgb(d.soul),
      sp: 2,
      up: 5,
      grav: -2,
      life: 1.2,
      kind: 0,
      size: 0.14,
    });
  }
  return e.deadT >= T;
}

/** a sign on the floor, then it is there */
function appear(e, dt) {
  e.spawnT -= dt;
  const k = clamp(1 - e.spawnT / e.spawnD, 0, 1);
  fx.rune(e.x, e.z, e.r + 0.55, TELE, 0.9 * Math.min(1, k * 3), 1, 3);
  fx.circ(e.x, e.z, e.r + 0.4, TELE, 0.4, k);
  e.yaw = aimAt(e);
  e.rig.u.uDiss.value = clamp(1.25 - k * 1.3, 0, 1);
  if (e.spawnT <= 0) {
    e.ghost = false;
    e.rig.u.uDiss.value = 0;
    e.rig.squash(1.2, 0.25);
    snd(e, 'spawn', 0.4, rand(0.9, 1.1));
    fx.burst({ n: 10, x: e.x, z: e.z, y: 0.3, c: TELE, sp: 5, up: 5 });
    fx.wave(e.x, e.z, e.r + 1.3, TELE, 0.3);
  }
  sync(e, dt);
}

/** how fast time runs for it: cold, thorns and its own haste */
function paceOf(e, dt) {
  let pace = dt * e.haste;
  if (e.snare > 0) {
    e.snare -= dt;
    if (!e.boss) pace *= 0.55;
  }
  if (e.chill > 0) pace *= 1 - Math.min(0.4, e.chill * 0.05) * (e.boss ? 0.4 : 1);
  return pace;
}

/** frozen, stunned or staggered: it can do nothing, and ordinary foes forget what they were about to do */
function isHeld(e, dt) {
  const held = e.freeze > 0 || e.stun > 0 || (e.stagger > 0 && !e.boss && e.armor <= 0);
  if (e.stun > 0) {
    e.stun -= dt;
    if (e.stun > 0 && chance(dt * 9)) {
      fx.glow(e.x + rand(-0.4, 0.4), e.h + 0.3, e.z + rand(-0.4, 0.4), 0.4, C.gold, 1, 9);
    }
  }
  if (e.stagger > 0) e.stagger -= dt;
  // afterwards it keeps its feet for a while, so nobody can hit it for ever
  if (held) e.steady = e.poise;
  else if (e.steady > 0) e.steady -= dt;
  if (held && !e.boss && e.gen && !e.unstop) {
    e.gen = null;
    done(e);
    e.fadeV = 0;
    e.spinA = 0;
    e.hop = 0;
    e.guard = !!e.def.guard;
  }
  return held;
}

/** picks whom to go for. Only a boss goes on when that one has fallen */
function worthIt(e) {
  e.target = wardFor(e) || G.net.target(e) || G.player;
  return e.boss || !e.target.dead;
}

/** one step of its plan (def.ai); a new one when that is finished */
function think(e) {
  if (G.cutscene || !e.def.ai || !worthIt(e)) return;
  if (!e.gen) {
    e.gen = e.def.ai(e);
    e.pn = null;
  }
  if (e.gen.next().done) e.gen = null;
}

function walk(e, dt, time) {
  const speed = hypot(e.mvx, e.mvz);
  e.moveAmt = damp(e.moveAmt, clamp(speed / Math.max(1, e.def.sp), 0, 1.2), 9, dt);
  e.walk += speed * dt * time * (2.6 / (e.scale * (e.def.legs || 1)));
  const share = e.dt / dt || 0;
  e.x += e.mvx * dt * share + e.kx * dt;
  e.z += e.mvz * dt * share + e.kz * dt;
}

/** foes do not stand in each other; the heavier one gives way less. i: its place in G.enemies */
function keepApart(e, i) {
  const E = G.enemies;
  const d = e.def;
  for (let j = i - 1; j >= 0; j--) {
    const o = E[j];
    if (o.dead || o.ghost || o.def.fixed) continue;
    const dx = e.x - o.x;
    const dz = e.z - o.z;
    const m = (e.r + o.r) * 0.95;
    const q = dx * dx + dz * dz;
    if (q < m * m && q > 1e-4) {
      const l = Math.sqrt(q);
      const k = ((m - l) / l) * 0.25;
      const mm = o.def.mass / ((d.mass || 1) + o.def.mass);
      e.x += dx * k * mm * 2;
      e.z += dz * k * mm * 2;
      o.x -= dx * k * (1 - mm) * 2;
      o.z -= dz * k * (1 - mm) * 2;
    }
  }
}

/** thrown against a wall */
function hitWall(e, dt) {
  const thrown = hypot(e.kx, e.kz);
  if (!e.free && G.arena.collide(e, Math.min(e.r, 1.4)) && e.kbHit > 0 && thrown > 6) {
    const { wallSlam } = G.player.st;
    e.kbHit = 0;
    shake(e, 0.45);
    damageEnemy(e, 18 + (wallSlam || 0), 'burst', { c: C.white });
    if (wallSlam) stun(e, 0.6);
    snd(e, 'slam', 0.45, 1.3);
    fx.burst({ n: 8, x: e.x, z: e.z, y: 0.5, c: C.grey, sp: 5 });
    e.rig.squash(0.78);
    if (e.dead) return;
  }
  if (e.kbHit > 0) e.kbHit -= dt;
}

/** up and down steps; a fall hurts whoever has just been struck */
function land(e, dt) {
  if (e.free) {
    e.gy = e.vy = e.fv = 0;
    return;
  }
  if (e.def.fixed && !e.fv) return;
  const fall = G.arena.settle(e, dt);
  if (fall <= 0.9 || e.fly) return;
  e.rig.squash(0.8);
  fx.burst({
    n: 6,
    x: e.x,
    z: e.z,
    y: 0.1,
    sp: 3,
    up: 1,
    c: [0.2, 0.18, 0.2],
    kind: 2,
    size: 0.4,
    life: 0.4,
    a: 0.4,
  });
  if (G.time - (e.lastHit || -9) < 0.8 && !e.boss) {
    shake(e, 0.6);
    damageEnemy(e, 30 * fall, 'burst', { c: C.white });
    snd(e, 'slam', 0.5, 1.1);
  }
}

/** a living foe. Any step may be its last */
function live(e, i, dt, time) {
  if (!e.ghost) tickStatus(e, dt);
  if (e.dead) return;
  if (e.inv > 0) e.inv -= dt;
  e.dt = paceOf(e, dt * time);
  e.mvx = e.mvz = 0;
  if (!isHeld(e, dt)) think(e);
  if (e.dead) return;
  walk(e, dt, time);
  if (!e.def.fixed && !e.ghost) keepApart(e, i);
  hitWall(e, dt);
  if (e.dead) return;
  land(e, dt);
  if (e.dead) return;
  const slowing = Math.exp(-8 * dt);
  e.kx *= slowing;
  e.kz *= slowing;
  e.rig.rate = damp(e.rig.rate, 14, 2, dt);
  sync(e, dt);
  if (e.def.tick) {
    e.target = e.tgt || G.player;
    e.def.tick(e, dt);
  }
  shine(e);
  plate(e, dt);
}

export function updateFoes(dt) {
  if (G.net.guest) {
    G.net.foes(dt);
    return;
  }
  const E = G.enemies;
  const time = G.foeTime ?? 1;
  G.atk = E.reduce((n, e) => n + (e.tok && !e.dead ? 1 : 0), 0);
  // from the end, so that one can be taken out on the way
  for (let i = E.length - 1; i >= 0; i--) {
    const e = E[i];
    e.t += dt * time;
    if (e.dead) {
      if (!fade(e, dt)) continue;
      e.gone = true;
      e.rig.free();
      E[i] = E[E.length - 1];
      E.pop();
    } else if (e.spawnT > 0) {
      appear(e, dt);
    } else {
      live(e, i, dt, time);
    }
  }
}
