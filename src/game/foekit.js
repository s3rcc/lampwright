import * as THREE from 'three';
import { G } from '../core/state.js';
import { fx, warnWith } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { audio } from '../core/audio.js';
import { Rig } from '../render/rig.js';
import { FOES } from '../models/foes.js';
import {
  C,
  damageEnemy,
  drawShape,
  eachHero,
  hurtPlayer,
  playerInside,
  shoot,
  tickStatus,
  zone,
  nextId,
} from './combat.js';
import { party } from './party.js';
import { rgb, rand, chance, clamp, damp, hypot, angOf, angTo, angDiff, pick, TAU } from '../core/utils.js';
import { RARITY, RARITY_COLORS } from '../constants/rarity.js';
import { tr } from '../lang/index.js';
import { stuff, soul, flying, gash, smash, vanish, level } from './bosses/ink.js';

/** Enemy registry, filled by foes.js and bosses.js. */
export const DEF = {};
export const v3 = new THREE.Vector3();
export const RED = C.enemy;
warnWith(RED);
export const P = () => G.player;
export const dist = (e) => hypot(G.player.x - e.x, G.player.z - e.z);

export const aimAt = (e, lead = 0) =>
  angOf(G.player.x + G.player.vx * lead - e.x, G.player.z + G.player.vz * lead - e.z);

export const turn = (e, k = 6, lead = 0) => {
  e.yaw = angTo(e.yaw, aimAt(e, lead), k * e.dt);
};

export const dmgOf = (e, m = 1) => e.def.dmg * m * e.dm;

export const go = (e, pn, rate = 14) => {
  e.pn = pn;
  e.rig.rate = rate;
};

export const fwd = (e, d, side = 0) => ({
  x: e.x + Math.sin(e.yaw) * d + Math.cos(e.yaw) * side,
  z: e.z + Math.cos(e.yaw) * d - Math.sin(e.yaw) * side,
});

export const snd = (e, n, v = 0.6, p = 1) => audio.play(n, { x: e.x, z: e.z, v, p });

// ------------------------------------------------------------ steering
export function move(e, ang, sp) {
  e.mvx = Math.sin(ang) * sp;
  e.mvz = Math.cos(ang) * sp;
}

/** heading that slides around pillars instead of pushing into them */
export function steer(e, ang) {
  const A = G.arena;
  const q = e.r + 1.1;
  const gy = e.fly ? 9 : e.gy;
  if (!e.fly && !e.boss && Math.abs(angDiff(ang, aimAt(e))) < 0.9) {
    if (!(e.pathT > G.time)) {
      e.pathT = G.time + 0.22 + (e.uid % 5) * 0.02;
      e.pathed = !A.walkable(e.x, e.z, P().x, P().z, e.gy ?? 0, e.r * 0.7);
    }
    if (e.pathed) {
      A.flow(P().x, P().z);
      const h = A.heading(e.x, e.z);
      if (h !== null) return h;
    }
  }
  for (const o of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
    if (!A.blocked(e.x + Math.sin(ang + o) * q, e.z + Math.cos(ang + o) * q, e.r * 0.6, gy)) return ang + o;
  }
  return ang;
}

export function* wait(e, t, f) {
  let k = 0;
  while (k < t) {
    k += e.dt;
    f?.(Math.min(1, k / t));
    yield;
  }
}

export function* approach(e, r, max = 3, sp = 1) {
  let k = 0;
  go(e, null);
  while (dist(e) > r && k < max) {
    k += e.dt;
    turn(e, 7);
    move(e, steer(e, aimAt(e)), e.def.sp * sp);
    yield;
  }
}

export function* strafe(e, t, near = 4, far = 7) {
  let k = 0;
  const s = chance(0.5) ? 1 : -1;
  go(e, null);
  while (k < t) {
    k += e.dt;
    const d = dist(e);
    const a = aimAt(e);
    turn(e, 7);
    move(
      e,
      steer(e, d < near ? a + Math.PI - s * 0.5 : d > far ? a + s * 0.3 : a + s * 1.45),
      e.def.sp * (d < near ? 0.9 : 0.6),
    );
    yield;
  }
}

/** wait for an attack slot, so a crowd takes turns instead of piling on */
export function* token(e, near = 3.5, far = 6.5) {
  while (G.atk >= (G.maxAtk || 4)) yield* strafe(e, rand(0.35, 0.7), near, far);
  e.tok = true;
  G.atk++;
}

export function done(e) {
  if (e.tok) {
    e.tok = false;
    G.atk--;
  }
  go(e, null);
}

// ------------------------------------------------------------ attack building blocks
export const glint = (e, h) => {
  const y = h ?? e.h * 0.8;
  fx.glow(e.x + Math.sin(e.yaw) * e.r, y, e.z + Math.cos(e.yaw) * e.r, 1.5, C.white, 1.5, 9);
};

function place(s, e, o) {
  s.ang = e.yaw + (o.da || 0);
  s.x = e.x + Math.sin(e.yaw) * (o.off || 0);
  s.z = e.z + Math.cos(e.yaw) * (o.off || 0);
}

/** telegraphed melee: o{shape,r,half,len,w,off,t,m,wind,hit,rec,lunge,track,tr,fn,snd,keep} */
export function* strike(e, o) {
  const s = {
    own: 1,
    shape: o.shape || 'cone',
    c: o.c || RED,
    r: o.r,
    half: o.half ?? 0.9,
    len: o.len,
    w: o.w,
    th: o.th,
  };
  const T = o.t;
  const great = e.boss || e.mini;
  let k = 0;
  let g = false;
  go(e, o.wind || 'wind', 11);
  while (k < T) {
    k += e.dt;
    if (k < T * (o.track ?? 0.65)) turn(e, o.tr ?? 6);
    place(s, e, o);
    drawShape(s, Math.min(1, k / T));
    if (o.back) move(e, e.yaw + Math.PI, o.back);
    if (!g && k > T - 0.13) {
      g = true;
      glint(e);
      snd(e, 'blip', 0.35, 1.3);
    }
    yield;
  }
  go(e, o.hit || 'hit', 42);
  if (o.lunge) {
    e.kx += Math.sin(e.yaw) * o.lunge;
    e.kz += Math.cos(e.yaw) * o.lunge;
  }
  place(s, e, o);
  eachHero(() => playerInside(s) && hurtPlayer(dmgOf(e, o.m), e));
  snd(e, o.snd || 'swing2', 0.6);
  if (great && o.noSlash) {
    // it draws its own
  } else if (great && s.shape === 'cone') {
    gash(e, s.x, s.z, s.ang, s.r, o.dir || 1, o.hue, o.art);
  } else if (great && s.shape === 'circle') {
    smash(s.x, s.z, s.r, o.hue || soul(e));
  } else if (great && s.shape === 'line') {
    const c = o.hue || soul(e);
    fx.art(o.art || 'lance', s.x, 1, s.z, c, s.len, s.ang, stuff(c).deep);
  } else if (s.shape === 'cone' && !o.noSlash) {
    fx.slash({
      x: s.x,
      z: s.z,
      y: Math.min(1.4, e.h * 0.55),
      ang: s.ang,
      arc: s.half * 2,
      r0: s.r * 0.25,
      r1: s.r,
      c: s.c,
      d: 0.24,
      dir: o.dir || 1,
      follow: e,
    });
  } else if (s.shape === 'circle') {
    fx.boom(s.x, s.z, s.r, s.c, 0.5);
    fx.shards(s.x, s.z, 6, { r: s.r * 0.6, h: 0.7, w: 0.2, c: [0.25, 0.2, 0.22], d: 0.55, lean: 0.8 });
  }
  o.fn?.(s);
  yield* wait(e, o.rec ?? 0.35);
}

/** telegraphed charge along a line: o{t,len,v,w,m,wall(stun s),wind,run,draw} */
export function* rush(e, o) {
  const T = o.t;
  let k = 0;
  go(e, o.wind || 'wind', 11);
  while (k < T) {
    k += e.dt;
    if (k < T * (o.track ?? 0.75)) turn(e, o.tr ?? 7, o.lead || 0);
    fx.line(e.x, e.z, e.yaw, o.len, o.w || e.r + 0.3, RED, 0.95, Math.min(1, k / T));
    yield;
  }
  glint(e);
  snd(e, o.snd || 'dash', 0.7, 0.8);
  go(e, o.run || 'hit', 30);
  let d = 0;
  let hit = false;
  const s = Math.sin(e.yaw);
  const c = Math.cos(e.yaw);
  const stop = o.stop ? Math.min(o.len, dist(e) + o.stop) : o.len;
  while (d < stop) {
    const q = o.v * e.dt;
    d += q;
    e.x += s * q;
    e.z += c * q;
    if (!hit) hit = eachHero(() => dist(e) < e.r + 0.75 && hurtPlayer(dmgOf(e, o.m), e));
    fx.burst({
      n: 1,
      x: e.x,
      z: e.z,
      y: 0.2,
      sp: 2,
      up: 1,
      c: [0.2, 0.17, 0.2],
      kind: 2,
      size: 0.4,
      life: 0.4,
      a: 0.4,
    });
    o.draw?.(e);
    if (G.arena.collide(e, e.r) && !G.crush?.(e)) {
      if (o.wall) {
        snd(e, 'slam', 0.7);
        fx.shake(0.3);
        fx.wave(e.x, e.z, 2, C.armor, 0.3);
        e.stun = o.wall;
      }
      break;
    }
    yield;
  }
  o.end?.(e);
  yield* wait(e, o.rec ?? 0.35);
}

export function shot(e, o) {
  const h = o.off ?? e.r + 0.3;
  snd(e, o.snd || 'fire', 0.45, o.p || 1);
  if (e.boss || e.mini) {
    o = {
      style: 'art',
      draw: flying(o.c || soul(e), o.size || 0.4, o.art),
      ...o,
      ...(o.style === 'blade' && { style: 'art' }),
    };
  }
  return shoot({
    own: 1,
    from: e,
    gy: e.gy,
    x: e.x + Math.sin(o.ang) * h,
    z: e.z + Math.cos(o.ang) * h,
    r: 0.28,
    life: 3,
    c: RED,
    dmg: dmgOf(e, o.m),
    sp: 9,
    size: 0.4,
    ...o,
  });
}

/** expanding ring on the floor; dash through it. gap = {ang, half} leaves a safe door */
export function shockring(x, z, o) {
  const c = o.c || RED;
  const th = o.th || 0.45;
  const pix = (o.from?.boss || o.from?.mini) && level() ? stuff(c) : null;
  return zone({
    x,
    z,
    r: o.r0 || 0.5,
    dur: 9,
    every: 99,
    own: 1,

    move: (q, d) => {
      q.r += (o.v || 8) * d;
      if (q.r > (o.r1 || 9)) q.kill = true;
      eachHero(() => {
        const p = G.player;
        const dd = hypot(p.x - x, p.z - z);
        if (
          !q.hit?.has(p) &&
          Math.abs(dd - q.r) < th + 0.2 &&
          !(o.gap && Math.abs(angDiff(o.gap.ang, angOf(p.x - x, p.z - z))) < o.gap.half) &&
          hurtPlayer(o.dmg, o.from)
        ) {
          (q.hit ||= new Set()).add(p);
        }
      });
    },

    draw: (q) => {
      const a = Math.min(1, ((o.r1 || 9) - q.r) / 1.5 + 0.2);
      const t = Math.min(0.5, (th * 2) / q.r);
      if (pix) {
        fx.band(o.flow ?? pix.flow, x, z, q.r, th, c, pix.deep, a * 2, o.gap?.half, o.gap?.ang);
        if (o.gap || !chance(0.3)) return;
        const w = rand(TAU);
        return void fx.art('puff', x + Math.sin(w) * q.r, 0, z + Math.cos(w) * q.r, c, 0.4, 0, pix.deep, false, 0.5);
      }
      if (o.gap) {
        fx.gapRing(x, z, q.r + th, c, 1.5 * a, t, o.gap.half, o.gap.ang);
      } else {
        fx.ring(x, z, q.r + th, c, 1.5 * a, t);
      }
      if (chance(0.5)) {
        const w = rand(TAU);
        fx.burst({
          n: 1,
          x: x + Math.sin(w) * q.r,
          z: z + Math.cos(w) * q.r,
          y: 0.1,
          c,
          sp: 0.6,
          up: 4,
          life: 0.35,
          size: 0.08,
        });
      }
    },
  });
}

export function* blink(e, x, z, t = 0.22) {
  snd(e, 'dash', 0.5, 1.4);
  const great = e.boss || e.mini;
  if (great) vanish(e);
  else fx.burst({ n: 14, x: e.x, z: e.z, y: 1, c: rgb(e.def.soul), sp: 4, kind: 0, size: 0.16 });
  e.ghost = true;
  let k = 0;
  while (k < t) {
    k += e.dt;
    e.fadeV = k / t;
    yield;
  }
  e.x = x;
  e.z = z;
  e.gy = e.vy = fx.H(x, z);
  if (!e.free) G.arena.collide(e, Math.min(e.r, 1.4));
  if (great) vanish(e);
  else fx.wave(e.x, e.z, 1.8, rgb(e.def.soul), 0.25);
  k = 0;
  while (k < t) {
    k += e.dt;
    e.fadeV = 1 - k / t;
    yield;
  }
  e.fadeV = 0;
  e.ghost = false;
}

// ------------------------------------------------------------ shared poses
const POSE = {
  wind: (r) => {
    r.set('torso', -0.12, -0.75, 0);
    r.set('head', 0, 0.6, 0);
    r.set('armR', -1.7, 0, -0.75);
    r.set('foreR', -1.1);
    r.set('armL', -0.7, 0, 0.3);
    r.set('foreL', -0.8);
    r.set('legL', -0.35);
    r.set('legR', 0.3);
  },

  hit: (r) => {
    r.set('torso', 0.4, 0.75, 0);
    r.set('head', 0, -0.6, 0);
    r.set('armR', -1.45, 0.5, 0.3);
    r.set('foreR', -0.12);
    r.set('armL', 0.5, 0, 0.5);
    r.set('legL', 0.35);
    r.set('legR', -0.75);
    r.set('shinR', 0.5);
  },

  wind2: (r) => {
    r.set('torso', -0.05, 0.85, 0);
    r.set('head', 0, -0.6, 0);
    r.set('armL', -1.6, 0, 0.8);
    r.set('foreL', -1.1);
    r.set('armR', -0.6, 0, -0.3);
    r.set('foreR', -0.9);
    r.set('legR', -0.35);
    r.set('legL', 0.3);
  },

  hit2: (r) => {
    r.set('torso', 0.4, -0.85, 0);
    r.set('head', 0, 0.6, 0);
    r.set('armL', -1.45, -0.5, -0.3);
    r.set('foreL', -0.12);
    r.set('armR', 0.5, 0, -0.5);
    r.set('legR', 0.35);
    r.set('legL', -0.75);
    r.set('shinL', 0.5);
  },

  up: (r) => {
    r.set('torso', -0.4);
    r.set('head', -0.15);
    r.set('armL', -2.9, 0, 0.2);
    r.set('armR', -2.9, 0, -0.2);
    r.set('foreL', -0.5);
    r.set('foreR', -0.5);
    r.set('legL', -0.2);
    r.set('legR', 0.25);
  },

  slam: (r) => {
    r.set('hips', 0.3);
    r.pos('hips', 0, -0.18, 0);
    r.set('torso', 0.75);
    r.set('head', -0.5);
    r.set('armL', -1.15);
    r.set('armR', -1.15);
    r.set('foreL', -0.05);
    r.set('foreR', -0.05);
    r.set('legL', -0.9);
    r.set('shinL', 0.8);
    r.set('legR', 0.3);
  },

  point: (r) => {
    r.set('torso', 0.05, 0.35, 0);
    r.set('armR', -1.55, 0, 0.1);
    r.set('foreR', -0.05);
    r.set('armL', 0.3, 0, 0.35);
  },

  aimback: (r) => {
    r.set('torso', -0.1, -0.95, 0);
    r.set('head', 0, 0.85, 0);
    r.set('armR', -1.35, -0.4, -0.5);
    r.set('foreR', -1.35);
    r.set('armL', -1.5, 0.4, 0);
    r.set('foreL', -0.1);
    r.set('legL', -0.4);
    r.set('legR', 0.35);
  },

  roar: (r) => {
    r.set('torso', -0.45);
    r.set('head', -0.45);
    r.set('armL', -0.5, 0, 1.3);
    r.set('armR', -0.5, 0, -1.3);
    r.set('foreL', -0.7);
    r.set('foreR', -0.7);
    r.set('legL', -0.25, 0, 0.15);
    r.set('legR', -0.25, 0, -0.15);
  },

  spin: (r) => {
    r.set('torso', 0.15);
    r.set('armL', -0.3, 0, 1.45);
    r.set('armR', -1.4, 0, -0.5);
    r.set('foreR', 0);
    r.set('legL', -0.25, 0, 0.2);
    r.set('legR', 0.25, 0, -0.2);
  },

  kneel: (r) => {
    r.pos('hips', 0, -0.32, 0);
    r.set('torso', 0.5);
    r.set('head', 0.4);
    r.set('legL', -1.3);
    r.set('shinL', 1.5);
    r.set('legR', 0.5);
    r.set('shinR', 1.1);
    r.set('armL', -0.3, 0, 0.1);
    r.set('armR', -0.4);
  },

  hurt: (r) => {
    r.set('torso', -0.45, 0.2, 0);
    r.set('head', -0.35);
    r.set('armL', 0.3, 0, 0.7);
    r.set('armR', 0.3, 0, -0.7);
    r.set('foreL', -0.5);
    r.set('foreR', -0.5);
    r.set('legL', -0.3);
    r.set('legR', 0.2);
  },
};

/** humanoid pose. o{lean, arms(r) idle arm pose, stride} */
export function hum(e, r, o = {}) {
  const t = e.t;
  const m = e.moveAmt;
  const w = e.walk;
  const s = Math.sin(w) * m * (o.stride || 0.75);
  const c = Math.cos(w) * m;
  r.zero();
  r.set('torso', (o.lean || 0.08) + m * 0.14 + Math.sin(t * 2.1) * 0.025, s * 0.18, 0);
  r.set('head', -m * 0.1, -s * 0.15 + Math.sin(t * 0.9) * 0.07, 0);
  r.pos('hips', 0, Math.abs(Math.sin(w)) * 0.06 * m, 0);
  r.set('legL', s);
  r.set('legR', -s);
  r.set('shinL', Math.max(0, -c) * 0.9 + 0.08);
  r.set('shinR', Math.max(0, c) * 0.9 + 0.08);
  r.set('armL', -s * 0.7 - 0.15, 0, 0.16);
  r.set('armR', s * 0.7 - 0.15, 0, -0.16);
  r.set('foreL', -0.4);
  r.set('foreR', -0.4);
  o.arms?.(r, e);
  if (e.stagger > 0 || e.stun > 0) {
    POSE.hurt(r);
    r.rate = 24;
  } else if (e.pn) {
    (typeof e.pn === 'function' ? e.pn : POSE[e.pn])?.(r, e);
  }
  if (o.cape) {
    r.set('cape', 0.25 + m * 0.7 + Math.sin(t * 5) * 0.06);
  }
}

export const wob = (r, names, t, amp = 0.35, f = 3) => {
  names.forEach((n, i) => r.set(n, Math.sin(t * f + i * 1.3) * amp, 0, Math.cos(t * f * 0.8 + i) * amp));
};

// ------------------------------------------------------------ spawning
export const AFFIX = {
  Volatile: { c: 0xff6a20, d: tr('foes.affix.Volatile.d') },
  Swift: { c: 0xffe14a, d: tr('foes.affix.Swift.d') },
  Vampiric: { c: 0xff3a6a, d: tr('foes.affix.Vampiric.d') },
  Warded: { c: 0xb060ff, d: tr('foes.affix.Warded.d') },
  Splitting: { c: 0x7ce04a, d: tr('foes.affix.Splitting.d') },
  Dimming: { c: 0x9a7ad8, d: tr('foes.affix.Dimming.d'), aff: 'gloom' },
  Biting: { c: 0x7fe8ff, d: tr('foes.affix.Biting.d'), aff: 'chill' },
  Hushing: { c: 0xffd060, d: tr('foes.affix.Hushing.d'), aff: 'hush' },
};

export function spawnFoe(id, x, z, o = {}) {
  const d = o.def || DEF[id];
  const RN = G.run;
  const elite = !!o.elite;
  const sc = (d.scale || 1) * (o.scale || 1) * (elite ? 1.22 : 1);
  const P = party();
  const life = (RN?.hpScale || 1) * (d.boss || d.mini ? P.boss : P.hp);
  const hp = d.hp * life * (elite ? 1.8 : 1) * (o.hpm || 1);
  const e = {
    uid: nextId(),
    id,
    def: d,
    x,
    z,
    yaw: rand(TAU),
    r: d.r * sc,
    scale: sc,
    h: d.h * sc,
    hp,
    maxHp: hp,
    hpG: hp,
    armor: ((d.armor || 0) + (elite ? 45 : 0)) * life,
    shield: 0,
    guard: !!d.guard,
    ghost: true,
    t: rand(9),
    walk: rand(TAU),
    moveAmt: 0,
    stagger: 0,
    stun: 0,
    freeze: 0,
    chill: 0,
    burn: 0,
    hexT: 0,
    mark: 0,
    dazzle: 0,
    vuln: 0,
    snare: 0,
    kx: 0,
    kz: 0,
    kbHit: 0,
    mvx: 0,
    mvz: 0,
    flash: 0,
    inv: 0,
    dm: (RN?.foeDmg || 1) * P.dmg * (elite ? 1.2 : 1),
    haste: 1 + (RN?.haste || 0) + P.haste,
    boss: !!d.boss,
    mini: !!d.mini,
    minion: o.minion,
    dt: 0,
    spawnT: d.boss ? 0 : o.quick ? 0.45 : 0.85,
    spawnD: 1,
    pn: null,
    gen: null,
    fadeV: 0,
    elite,
  };
  e.maxArmor = e.armor;
  e.spawnD = e.spawnT || 1;
  if (elite) {
    e.affix = o.affix || pick(Object.keys(AFFIX));
    if (e.affix === 'Swift') e.haste *= 1.35;
    if (e.affix === 'Warded') e.warded = true;
  }
  e.rig = Rig.get(d.model || id, FOES[d.model || id]);
  const u = e.rig.u;
  if (d.tint) u.uTint.value.setRGB(...rgb(d.tint).map((q) => q * 1.4));
  if (elite) {
    const c = rgb(AFFIX[e.affix].c);
    u.uOutCol.value.setRGB(c[0] * 0.8, c[1] * 0.8, c[2] * 0.8);
    u.uOut.value = (e.rig.def.outline || 0.035) * 1.5;
  }
  e.rig.scale = sc;
  e.tint0 = [u.uTint.value.r, u.uTint.value.g, u.uTint.value.b];
  if (!d.boss) {
    u.uDiss.value = 1;
  } else {
    e.ghost = false;
  }
  e.x0 = x;
  e.z0 = z;
  e.fly = !!d.fly;
  e.gy = e.vy = fx.H(x, z);
  e.fv = 0;
  if (d.free) {
    e.free = true;
    e.gy = e.vy = 0;
  }
  d.init?.(e);
  G.enemies.push(e);
  sync(e, 0.001);
  G.net.spawned(e);
  return e;
}

G.affixAff = (n) => AFFIX[n]?.aff;
G.spawnFoe = spawnFoe;
G.atk = 0;
const TELE = rgb(0xff4060);
/** the mark on a foe's plate, by rank; the lowest has none */
const PIP = [null, null, ...[RARITY.RARE, RARITY.EPIC, RARITY.LEGENDARY].map((r) => rgb(RARITY_COLORS[r]))];

// ------------------------------------------------------------ per-frame
function sync(e, dt) {
  // rig follows entity
  const r = e.rig;
  const u = r.u;
  const h = e.hop || 0;
  e.def.pose?.(r, e, dt);
  r.x = e.x;
  r.y = h;
  r.base = e.vy || 0;
  r.z = e.z;
  r.yaw = e.yaw + (e.spinA || 0);
  if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 11);
  u.uFlash.value = Math.min(0.85, e.flash);
  u.uFlashCol.value.setRGB(1, 1, 1);
  const f = e.freeze > 0;
  const c = e.chill > 0;
  u.uTint.value.setRGB(
    e.tint0[0] * (f ? 0.5 : c ? 0.75 : 1),
    e.tint0[1] * (f ? 0.95 : c ? 0.95 : 1),
    e.tint0[2] * (f ? 1.7 : c ? 1.25 : 1),
  );
  if (!e.dead && e.spawnT <= 0) u.uDiss.value = e.fadeV;
  if (r.smooth) bossRig(e, r, dt);
  r.update(e.freeze > 0 ? 0 : dt);
}

/** feet, see-through window over the hero, glowing cracks */
function bossRig(e, r, dt) {
  const d = e.def;
  const u = r.u;
  if (dt > 0) {
    const vx = (e.x - (e.lx ?? e.x)) / dt;
    const vz = (e.z - (e.lz ?? e.z)) / dt;
    e.lx = e.x;
    e.lz = e.z;
    r.air = r.y > 0.2 ? 1 : 0;
    if (r.legs.length && !e.noWalk) {
      r.walk(dt, clamp(vx, -14, 14), clamp(vz, -14, 14), fx.H, {
        stride: d.stride,
        dur: d.stepT,
        lift: d.lift,

        land: (l) => {
          if (d.thud) {
            snd(e, 'step', 0.35 * d.thud, 0.6);
            fx.shake(0.05 * d.thud);
            fx.burst({
              n: 3,
              x: l.f.x,
              z: l.f.z,
              y: 0.1,
              sp: 2.4,
              up: 1,
              c: [0.22, 0.2, 0.22],
              kind: 2,
              size: 0.5,
              life: 0.5,
              a: 0.4,
            });
          }
        },
      });
    }
    d.solve?.(r, e, dt);
  }
  u.uVein.value.w = damp(u.uVein.value.w, e.vein || 0, 3, dt);
  if (e.vein) u.uVein.value.set(...(e.veinC || rgb(d.soul)), u.uVein.value.w);
  seeThrough(u);
}

/** a window in the giant's body wherever it covers the hero */
export function seeThrough(u) {
  const p = G.player;
  const S = u.uSee.value;
  if (p && !p.dead && !G.shot && R.main) {
    const q = R.toScreen(p.x, (p.gy || 0) + 1, p.z);
    S.set(
      (q.x / R.w) * R.main.width,
      (1 - q.y / R.h) * R.main.height,
      (R.main.height / R.h) * R.h * 0.13,
      Math.hypot(R.cam.position.x - p.x, R.cam.position.y - 1, R.cam.position.z - p.z) - 0.9,
    );
  } else {
    S.w = 0;
  }
}

export function updateFoes(dt) {
  if (G.net.guest) {
    G.net.foes(dt);
    return;
  }
  const E = G.enemies;
  const p = G.player;
  const ft = G.foeTime ?? 1;
  let atk = 0;
  for (const e of E) if (e.tok && !e.dead) atk++;
  G.atk = atk;
  for (let i = E.length - 1; i >= 0; i--) {
    const e = E[i];
    const d = e.def;
    e.t += dt * ft;
    if (e.dead) {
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
      if (e.deadT >= T) {
        e.gone = true;
        e.rig.free();
        E[i] = E[E.length - 1];
        E.pop();
      }
      continue;
    }
    if (e.spawnT > 0) {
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
      continue;
    }
    if (!e.ghost) tickStatus(e, dt);
    if (e.dead) continue;
    if (e.inv > 0) e.inv -= dt;
    let ed = dt * ft * e.haste;
    if (e.snare > 0) {
      e.snare -= dt;
      if (!e.boss) ed *= 0.55;
    }
    if (e.chill > 0) ed *= 1 - Math.min(0.4, e.chill * 0.05) * (e.boss ? 0.4 : 1);
    e.dt = ed;
    e.mvx = e.mvz = 0;
    const held = e.freeze > 0 || e.stun > 0 || (e.stagger > 0 && !e.boss && e.armor <= 0);
    if (e.stun > 0) {
      e.stun -= dt;
      if (e.stun > 0 && chance(dt * 9)) {
        fx.glow(e.x + rand(-0.4, 0.4), e.h + 0.3, e.z + rand(-0.4, 0.4), 0.4, C.gold, 1, 9);
      }
    }
    if (e.stagger > 0) e.stagger -= dt;
    if (held) {
      if (!e.boss && e.gen && !e.unstop) {
        e.gen = null;
        done(e);
        e.fadeV = 0;
        e.spinA = 0;
        e.hop = 0;
        e.guard = !!d.guard;
      }
    } else if (!G.cutscene && d.ai && !((G.player = G.net.target(e) || p).dead && !e.boss)) {
      if (!e.gen) {
        e.gen = d.ai(e);
        e.pn = null;
      }
      const r = e.gen.next();
      if (r.done) e.gen = null;
      G.player = p;
      if (e.dead) continue;
    }
    G.player = p;
    // movement
    const sl = hypot(e.mvx, e.mvz);
    e.moveAmt = damp(e.moveAmt, clamp(sl / Math.max(1, d.sp), 0, 1.2), 9, dt);
    e.walk += sl * dt * ft * (2.6 / (e.scale * (d.legs || 1)));
    const mf = ed / dt || 0;
    e.x += e.mvx * dt * mf + e.kx * dt;
    e.z += e.mvz * dt * mf + e.kz * dt;
    if (!d.fixed && !e.ghost) {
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
    const v = hypot(e.kx, e.kz);
    if (!e.free && G.arena.collide(e, Math.min(e.r, 1.4)) && e.kbHit > 0 && v > 6) {
      e.kbHit = 0;
      e.stagger = Math.max(e.stagger, 0.45);
      damageEnemy(e, 18 + (p.st.wallSlam || 0), 'burst', { c: C.white });
      if (p.st.wallSlam && !e.boss) e.stun = Math.max(e.stun, 0.6);
      snd(e, 'slam', 0.45, 1.3);
      fx.burst({ n: 8, x: e.x, z: e.z, y: 0.5, c: C.grey, sp: 5 });
      e.rig.squash(0.78);
      if (e.dead) continue;
    }
    if (e.kbHit > 0) e.kbHit -= dt;
    if (e.free) {
      e.gy = e.vy = e.fv = 0;
    } else if (!d.fixed || e.fv) {
      const f = G.arena.settle(e, dt);
      if (f > 0.9 && !e.fly) {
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
          e.stagger = Math.max(e.stagger, 0.6);
          damageEnemy(e, 30 * f, 'burst', { c: C.white });
          snd(e, 'slam', 0.5, 1.1);
          if (e.dead) continue;
        }
      }
    }
    const kf = Math.exp(-8 * dt);
    e.kx *= kf;
    e.kz *= kf;
    e.rig.rate = damp(e.rig.rate, 14, 2, dt);
    sync(e, dt);
    if (d.tick) {
      G.player = e.tgt || p;
      d.tick(e, dt);
      G.player = p;
    }
    fx.pool(e.x, e.z, e.r * 1.6, rgb(d.soul), 0.1 + (e.elite ? 0.15 : 0));
    if (e.shield > 0) {
      fx.ring(e.x, e.z, e.r + 0.35, C.moth, 0.8, 0.15);
      fx.glow(e.x, e.h * 0.5, e.z, e.h * 0.75, C.moth, 0.35, 6, 0.12);
    }
    plate(e, dt);
  }
}

/** rank, life and armour, over the head */
export function plate(e, dt) {
  const d = e.def;
  {
    const rk = e.elite ? 4 : d.rank || 0;
    if (rk > 1 && !e.boss && !e.ghost) {
      const y = e.h + 0.42;
      if (rk === 4) {
        fx.icon(e.x, y + 0.4, e.z, 0.2, fx.sign('elite'), PIP[4]);
      } else {
        for (let k = 1; k < rk; k++) {
          const o = (k - rk / 2) * 0.26;
          fx.icon(e.x + o * 0.707, y + (e.armor > 0 ? 0.34 : 0.2), e.z - o * 0.707, 0.1, fx.sign('passive'), PIP[rk]);
        }
      }
    }
    // bars
    e.hpG = damp(e.hpG, e.hp, e.lastHit > G.time - 0.35 ? 0 : 7, dt);
    if (!e.boss && !e.ghost && (e.hp < e.maxHp || e.elite || e.armor < e.maxArmor)) {
      const w = 0.45 + Math.min(0.5, e.maxHp / 700);
      const y = e.h + 0.42;
      fx.bar(e.x, y, e.z, w, 0.065, e.elite ? rgb(AFFIX[e.affix].c) : C.enemy, e.hp / e.maxHp, e.hpG / e.maxHp);
      if (e.armor > 0) fx.bar(e.x, y + 0.16, e.z, w, 0.045, C.armor, e.armor / e.maxArmor, 0);
    }
  }
}

export function clearFoes() {
  for (const e of G.enemies) e.rig.free();
  G.enemies.length = 0;
  G.atk = 0;
}
