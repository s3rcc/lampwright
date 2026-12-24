// Things in the room that are not foes: coins, breakables, volatile casks, vents, patches, whirlpools and the
// sweeping hand.
import { G, later } from '../core/state.js';
import { track } from './quests.js';
import { fx } from '../render/fx.js';
import { FLOW } from '../render/flow.js';
import { audio } from '../core/audio.js';
import { C } from './combat/colors.js';
import { damageEnemy, hitCircle, hurtHero, heal } from './combat/blows.js';
import { hazard } from './combat/hazards.js';
import { inLine } from './combat/space.js';
import { afflict } from './afflict.js';
import { rgb, rand, chance, hypot, angOf, irand, TAU } from '../core/utils.js';
import { ROOM_STATE } from '../constants/rooms.js';

const RED = C.enemy;
const TONE = { wood: C.thorn, brass: C.ember, abyss: C.tide };
const tone = () => TONE[G.arena.opt.realm] || C.ember;
const fight = () => G.run?.state === ROOM_STATE.FIGHT;
// ------------------------------------------------------------ coins and embers
const drops = (G.drops = []);
let chain = 0;
let chainT = 0;
let acc = 0;
let accT = 0;

const toss = (kind, x, z, v) => {
  if (drops.length > 70) {
    const q = drops.find((d) => d.kind === kind);
    if (q) {
      q.v += v;
      return;
    }
  }
  const a = rand(TAU);
  const s = rand(1.6, 4.4);
  drops.push({
    kind,
    x,
    z,
    y: 0.7,
    gy: fx.H(x, z),
    vx: Math.sin(a) * s,
    vz: Math.cos(a) * s,
    vy: rand(4.5, 7.5),
    v,
    t: 0,
    ph: rand(TAU),
    pull: 0,
  });
};

/** Glints fall as a handful of coins, never more than nine at once */
export function dropGold(x, z, v) {
  v = Math.round(v);
  if (v < 1 || !G.run) return;
  const n = Math.min(9, Math.ceil(v / 2.2));
  let l = v;
  for (let i = 0; i < n; i++) {
    const q = i === n - 1 ? l : Math.max(1, Math.round(v / n));
    l -= q;
    if (q > 0) toss('gold', x, z, q);
  }
}

export const dropEmber = (x, z, v = 5) => toss('ember', x, z, v);

function tickDrops(dt) {
  const p = G.player;
  const r = G.run;
  const A = G.arena;
  const all = r && [ROOM_STATE.CLEAR, ROOM_STATE.QUIET, ROOM_STATE.DOWN, ROOM_STATE.WON].includes(r.state);
  const reach = 3 + (p.st.magnet || 0);
  chainT -= dt;
  if (chainT <= 0) chain = 0;
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.t += dt;
    const dx = p.x - d.x;
    const dz = p.z - d.z;
    const l = hypot(dx, dz) || 1;
    if (!p.dead && d.t > 0.45 && (all || l < reach || d.pull)) {
      d.pull += dt;
      const s = 6 + d.pull * 34;
      d.x += (dx / l) * Math.min(l, s * dt);
      d.z += (dz / l) * Math.min(l, s * dt);
      d.y += (0.9 - d.y) * Math.min(1, dt * 10);
      d.gy += ((p.vy || 0) - d.gy) * Math.min(1, dt * 12);
    } else {
      d.vy -= 24 * dt;
      d.x += d.vx * dt;
      d.z += d.vz * dt;
      if (A.sdf(d.x, d.z) > -0.35) {
        d.x -= d.vx * dt * 2;
        d.z -= d.vz * dt * 2;
        d.vx *= -0.5;
        d.vz *= -0.5;
      }
      const h = fx.H(d.x, d.z);
      d.y += d.vy * dt + (d.gy - h);
      d.gy = h;
      if (d.y < 0.18) {
        d.y = 0.18;
        if (d.vy < -3) {
          d.vy *= -0.42;
          d.vx *= 0.6;
          d.vz *= 0.6;
          if (chance(0.3)) audio.play('coin', { x: d.x, z: d.z, v: 0.12, p: 1.8 });
        } else {
          d.vy = 0;
          d.vx *= 0.85;
          d.vz *= 0.85;
        }
      }
    }
    const g = d.kind === 'gold';
    const c = g ? C.gold : C.heal;
    const y = d.y + d.gy - fx.H(d.x, d.z);
    if (g) {
      const s = d.v > 4 ? 0.26 : 0.2;
      fx.icon(d.x, y + 0.08, d.z, s, fx.sign('gold'), c, 1, s * (0.25 + 0.75 * Math.abs(Math.cos(d.t * 6 + d.ph))));
    } else {
      fx.icon(d.x, y + 0.1, d.z, 0.24, fx.sign('heart'), c);
    }
    fx.glow(d.x, y + 0.08, d.z, 0.42, c, 0.35 + 0.15 * Math.sin(d.t * 5 + d.ph));
    if (l < 0.75 && d.t > 0.4 && !p.dead) {
      drops.splice(i, 1);
      if (g) {
        chain = Math.min(14, chain + 1);
        chainT = 0.7;
        const v = Math.max(1, Math.round(d.v * (1 + p.st.gold)));
        r.gold += v;
        G.runStats.gold += v;
        acc += v;
        accT = 0.28;
        audio.play('coin', { v: 0.42, p: 0.95 + chain * 0.055 });
        fx.burst({ n: 2, x: p.x, z: p.z, y: 1, c, sp: 3, up: 3, life: 0.3 });
      } else {
        heal(d.v);
      }
    }
  }
  if (acc && (accT -= dt) <= 0) {
    fx.number(p.x, 2.5, p.z, 0, C.gold, 0.85, '+' + acc);
    acc = 0;
  }
}

// ------------------------------------------------------------ breakables
/** far: a friend broke it, and has told us */
export function smash(b, ang, far) {
  if (b.gone) return;
  if (!far) G.net.smashed(b, ang);
  if (far) b.far = 1;
  if (b.bomb) {
    if (!b.fuse) light(b, 0.75);
    return;
  }
  b.gone = true;
  G.arena.remove(b);
  const c = b.jar ? C.gold : C.grey;
  audio.play('shatter', { x: b.x, z: b.z, v: b.jar ? 0.5 : 0.9, p: b.jar ? rand(1.1, 1.4) : 0.6 });
  fx.burst({
    n: b.jar ? 10 : 24,
    x: b.x,
    z: b.z,
    y: b.jar ? 0.5 : 1.3,
    ang,
    spread: ang === undefined ? undefined : 1.2,
    c,
    sp: b.jar ? 6 : 9,
    up: 5,
    grav: 14,
  });
  fx.shards(b.x, b.z, b.jar ? 5 : 10, {
    r: b.r,
    h: b.jar ? 0.4 : 1.1,
    w: b.jar ? 0.13 : 0.3,
    c: [0.28, 0.26, 0.24],
    d: 0.6,
    lean: 0.9,
  });
  fx.shake(b.jar ? 0.08 : 0.35);
  if (b.jar && G.run) {
    G.run.jars = (G.run.jars || 0) + 1;
    track('jar');
    if (chance(0.62)) dropGold(b.x, b.z, chance(0.1) ? irand(6, 10) : irand(1, 3));
    if (chance(0.05)) dropEmber(b.x, b.z, 5);
  }
}

function light(b, t) {
  b.fuse = 1;
  const r = G.run;
  const s = r?.hpScale || 1;
  audio.play('charge', { x: b.x, z: b.z, v: 0.4, p: 1.6 });
  hazard({
    x: b.x,
    z: b.z,
    r: 3,
    delay: t,
    dmg: 11 * (r?.foeDmg || 1),
    c: C.ember,
    local: true,
    draw: (o, k) => fx.glow(b.x, 0.7, b.z, 0.9 + Math.sin(k * k * 60) * 0.35, C.ember, 1),

    fn: () => {
      if (b.gone) return;
      b.gone = true;
      G.arena.remove(b);
      fx.boom(b.x, b.z, 3.1, C.ember, 0.9);
      audio.play('boom', { x: b.x, z: b.z, v: 0.7 });
      if (!b.far) hitCircle(b.x, b.z, 3.1, 62 * s, 'burst', { c: C.ember, kb: 14, heavy: true });
      if (G.run) G.run.booms = (G.run.booms || 0) + 1;
    },
  });
}

/** called by every player hit shape; test(b) says whether the object is inside */
G.hitSet = (test, dmg) => {
  const L = G.arena.obs;
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i];
    if (!b?.brk || b.gone || !test(b)) continue;
    if (b.brk === 2) {
      b.hits = (b.hits || 0) + (dmg > 40 ? 2 : 1);
      fx.burst({ n: 4, x: b.x, z: b.z, y: 1.2, c: C.grey, sp: 5 });
      if (b.hits < 14) continue;
    }
    if (b.bomb && b.fuse) continue;
    if (b.bomb && dmg === undefined) continue;
    smash(b, angOf(b.x - G.player.x, b.z - G.player.z));
  }
};
/** a charging body breaks what it runs into; true if something gave way */
G.crush = (e) => {
  let hit = false;
  const L = G.arena.obs;
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i];
    if (!b?.brk || b.gone || Math.abs(b.y - (e.gy || 0)) > 1 || G.arena.obD(b, e.x, e.z) > e.r + 0.35) {
      continue;
    }
    if (b.brk === 2 && !e.boss) continue;
    if (b.bomb) {
      if (!b.fuse) light(b, 0.4);
      continue;
    }
    smash(b, e.yaw);
    hit = b.brk === 1;
  }
  return hit;
};

// ------------------------------------------------------------ hazards that belong to the theme
let on = 0;

export function tickSet(dt) {
  const a = G.arena;
  const p = G.player;
  const r = G.run;
  tickDrops(dt);
  on += ((fight() ? 1 : 0) - on) * Math.min(1, dt * 2);
  const dm = r?.foeDmg || 1;
  const c = tone();
  const live = on > 0.6 && dt > 0;
  if (p.dashT > 0) {
    for (let i = a.obs.length - 1; i >= 0; i--) {
      const b = a.obs[i];
      if (b?.jar && a.obD(b, p.x, p.z) < p.r + 0.15) smash(b, p.dashA);
    }
  }
  for (const v of a.vents) {
    // steam or a geyser on a visible clock
    v.t = ((v.t ?? v.ph) + dt * on) % 5.4;
    const t = v.t;
    const st = a.opt.realm === 'brass';
    if (t < 3.4) {
      if (chance(dt * 4)) {
        fx.burst({
          n: 1,
          x: v.x,
          z: v.z,
          y: 0.1,
          rad: 0.7,
          c: [0.3, 0.32, 0.36],
          kind: 2,
          size: 0.35,
          sp: 0.2,
          up: 1.5,
          grav: -1,
          life: 0.8,
          a: 0.3,
        });
      }
    } else if (t < 4.5) {
      v.hit = 0;
      fx.circ(v.x, v.z, v.r, RED, 0.9, (t - 3.4) / 1.1);
      if (chance(dt * 22)) {
        fx.burst({ n: 1, x: v.x, z: v.z, y: 0.1, rad: 0.9, c, sp: 0.4, up: 3, grav: -1, life: 0.4 });
      }
    } else {
      if (!v.hit) {
        v.hit = 1;
        audio.play(st ? 'dash' : 'water', { x: v.x, z: v.z, v: 0.7, p: 0.6 });
        fx.wave(v.x, v.z, v.r * 1.4, c, 0.35);
        const k = st ? 'poof' : 'splash';
        fx.px(k, v.x, 0.1, v.z, c, fx.fit(k, v.r));
        if (live) {
          if (hypot(p.x - v.x, p.z - v.z) < v.r + 0.2 && hurtHero(G.player, 9 * dm, null) && st) {
            afflict(G.player, 'scald', 2.5);
          }
          hitCircle(v.x, v.z, v.r, 26 * (r?.hpScale || 1), 'burst', { c, kb: 6 });
        }
      }
      fx.burst({
        n: 2,
        x: v.x,
        z: v.z,
        y: 0.2,
        rad: 0.8,
        c: st ? [0.7, 0.6, 0.55] : c,
        kind: st ? 2 : 0,
        size: st ? 0.8 : 0.3,
        sp: 1,
        up: 11,
        grav: 6,
        life: 0.55,
        a: 0.6,
      });
    }
  }
  for (const q of a.patches) {
    // ground you would rather not stand on
    const sp = q.kind === 'spores';
    const k = sp ? rgb(0xff8ad8) : C.thorn;
    const d = hypot(p.x - q.x, p.z - q.z);
    fx.pool(q.x, q.z, q.r * 1.25, k, sp ? 0.5 : 0.3);
    fx.rune(q.x, q.z, q.r, k, 0.22, 1, 0.12);
    if (sp && chance(dt * 5)) {
      fx.burst({
        n: 1,
        x: q.x,
        z: q.z,
        y: 0.4,
        rad: q.r * 0.9,
        c: k,
        kind: 0,
        sp: 0.4,
        up: 1,
        grav: -0.5,
        size: 0.16,
        life: 1.4,
        a: 0.7,
      });
    }
    if (d < q.r && live && p.dashT <= 0 && Math.abs((p.gy || 0) - fx.H(q.x, q.z)) < 0.5) {
      if (sp) {
        q.in = (q.in || 0) + dt;
        if (q.in > 0.35) {
          q.in = 0;
          afflict(G.player, 'blur', 2.6);
        }
      } else {
        p.slowT = Math.max(p.slowT, 0.12);
        q.in = (q.in || 0) + dt;
        if (q.in > 0.75) {
          q.in = 0;
          hurtHero(G.player, 5 * dm, null, { dot: true });
          fx.burst({ n: 5, x: p.x, z: p.z, y: 0.4, c: k, sp: 4 });
        }
      }
    } else {
      q.in = Math.min(q.in || 0, sp ? 0 : 0.5);
    }
  }
  for (const w of a.whirls) {
    // pulls everyone; use it on them
    const k = 0.4 + on * 0.6;
    fx.rune(w.x, w.z, w.r, C.tide, 0.8 * k, 1, -2.6);
    fx.rune(w.x, w.z, w.r * 0.6, C.frost, 0.7 * k, 1, -4);
    fx.pool(w.x, w.z, w.r * 1.2, C.tide, 0.5 * k);
    if (chance(dt * 12)) {
      const q = rand(TAU);
      fx.burst({
        n: 1,
        x: w.x + Math.sin(q) * w.r,
        z: w.z + Math.cos(q) * w.r,
        y: 0.15,
        ang: q + 2.2,
        spread: 0.1,
        sp: 5,
        up: 0.6,
        c: C.frost,
        life: 0.45,
        drag: 0.5,
        grav: 0,
      });
    }
    if (!live) continue;
    const drag = (e, f) => {
      const dx = w.x - e.x;
      const dz = w.z - e.z;
      const l = hypot(dx, dz) || 1;
      if (l > w.r + 0.4) return 9;
      const s = (1.6 + 3.2 * (1 - l / (w.r + 0.4))) * f * dt;
      e.x += (dx / l) * s + (dz / l) * s * 0.7;
      e.z += (dz / l) * s - (dx / l) * s * 0.7;
      return l;
    };
    if (p.dashT <= 0) {
      const l = drag(p, 1);
      if (l < 0.75 && hurtHero(G.player, 7 * dm, null)) {
        const q = rand(TAU);
        p.kx += Math.sin(q) * 13;
        p.kz += Math.cos(q) * 13;
      }
    }
    for (const e of G.enemies) {
      if (!e.dead && !e.ghost && !e.boss && !e.def.fixed && drag(e, 0.9) < 0.7 && !(e.whT > G.time)) {
        e.whT = G.time + 0.8;
        damageEnemy(e, 14 * (r?.hpScale || 1), 'burst', { c: C.tide });
      }
    }
  }
  for (const s of a.sweeps) {
    // the hand of the clock: jump it, dash it, or let it hit them
    s.ph += s.dir * 0.72 * dt * on;
    const x = s.x + Math.sin(s.ph) * 1.1;
    const z = s.z + Math.cos(s.ph) * 1.1;
    const L = s.len - 1.1;
    const k = 0.35 + on * 0.65;
    const X = x + Math.sin(s.ph) * L;
    const Z = z + Math.cos(s.ph) * L;
    fx.line(x, z, s.ph, L, 0.42, RED, 0.75 * k, 1);
    fx.cone(s.x, s.z, s.len, s.ph + s.dir * 0.2, 0.2, RED, 0.35 * k, 0);
    fx.ray(FLOW.light, x, 0.55 + fx.H(x, z), z, X, 0.55 + s.y, Z, 0.32, c, null, k);
    fx.glow(X, 0.55 + s.y - fx.H(X, Z), Z, 0.7, c, k, 9);
    if (!live) continue;
    if (
      p.dashT <= 0 &&
      Math.abs((p.gy || 0) - s.y) < 0.8 &&
      inLine({ x: p.x, z: p.z, r: 0.25 }, x, z, s.ph, L, 0.3) &&
      hurtHero(G.player, 10 * dm, null)
    ) {
      p.kx += Math.cos(s.ph) * s.dir * 11;
      p.kz -= Math.sin(s.ph) * s.dir * 11;
    }
    for (const e of G.enemies) {
      if (
        !e.dead &&
        !e.ghost &&
        !e.def.fixed &&
        !(e.swT > G.time) &&
        Math.abs((e.gy || 0) - s.y) < 0.8 &&
        inLine({ x: e.x, z: e.z, r: 0.25 }, x, z, s.ph, L, 0.3)
      ) {
        e.swT = G.time + 1.6;
        damageEnemy(e, 24 * (r?.hpScale || 1), 'burst', { c });
        if (!e.boss) {
          e.kx += (Math.cos(s.ph) * s.dir * 9) / (e.def.mass || 1);
          e.kz -= (Math.sin(s.ph) * s.dir * 9) / (e.def.mass || 1);
        }
      }
    }
  }
}

export function clearSet() {
  drops.length = 0;
  acc = 0;
  chain = 0;
  on = 0;
}

export { later };
