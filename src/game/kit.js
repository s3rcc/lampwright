// The words every hero's moves are written in. Moves are coroutines on the player: strike a pose, wait, hit
// something, wait.
import { G, later } from '../core/state.js';
import { fx } from '../render/fx.js';
import { audio } from '../core/audio.js';
import { angOf, clamp, hypot } from '../core/utils.js';
import { C } from './combat/colors.js';
import { hitArc, hitCircle, hitLine, damageEnemy } from './combat/blows.js';
import { shoot } from './combat/projectiles.js';
import { zone } from './combat/hazards.js';
import { nearest, alive, gap } from './combat/space.js';

/** techniques learned in this run */
export const T = (p) => p.tmp;

export function* w(p, t) {
  let k = 0;
  while (k < t) {
    k += G.dt * p.aspd;
    yield;
  }
  yield* ready(p);
}

/** Before an Attack or a Special does anything: is the button tapped or held? (tapOrHold in player.js). The first w() of
 *  a move ends with it, so only a move that strikes without one has to ask by itself */
export function* ready(p) {
  while (p.undecided) yield;
}

export const col = (p, s) => p.slotCol[s] || p.col;

export const face = (p) => {
  p.yaw = p.aim;
};

/** swing visuals + hit. o.art: draw it with this pixel art instead (its shadows in o.deep) */
export function swing(p, o) {
  const a = p.yaw + (o.off || 0);
  const c = o.c || col(p, o.src || 'attack');
  const f = o.fwd ?? 0.3;
  const x = p.x + Math.sin(a) * f;
  const z = p.z + Math.cos(a) * f;
  const sz = 1 + p.st.reach;
  if (o.art) fx.art(o.art, x, o.y ?? 1, z, c, o.r * sz, a, o.deep, (o.dir || 1) > 0, 0, p);
  else
    fx.slash({
      x,
      z,
      y: o.y ?? 1.05,
      ang: a,
      arc: o.arc * 1.12,
      r0: (o.r0 ?? 0.5) * sz,
      r1: o.r * sz,
      c,
      dir: o.dir || 1,
      d: o.d ?? 0.24,
      tilt: o.tilt || 0,
      roll: o.roll || 0,
      follow: p,
      a: o.a ?? 1.1,
    });
  fx.light(x + Math.sin(a), 1.2, z + Math.cos(a), c, 4.5, 0.16, 1.6);
  audio.play(o.snd || 'swing1', { v: o.v ?? 0.5, p: o.p || 1 });
  return hitArc(x, z, a, o.arc, o.r * sz, o.dmg, o.src || 'attack', {
    pc: o.pc ?? 1,
    kb: o.kb,
    heavy: o.heavy,
    om: o.om,
    crit: o.crit,
    snd: o.hs,
    stag: o.stag,
  });
}

export const bolt = (p, o) =>
  shoot({
    x: p.x + Math.sin(p.yaw + (o.off || 0)) * 0.9,
    z: p.z + Math.cos(p.yaw + (o.off || 0)) * 0.9,
    ang: p.yaw + (o.off || 0),
    c: col(p, o.src || 'attack'),
    ...o,
  });

/** one straight stab. o: len, wide, dmg, off, src, back (how far behind it starts), w (thickness on screen) */
export function stab(p, o) {
  const a = p.yaw + (o.off || 0);
  const s = Math.sin(a);
  const k = Math.cos(a);
  const c = o.c || col(p, o.src || 'attack');
  const b = o.back || 0;
  const L = o.len * (1 + p.st.reach);
  const x = p.x - s * b;
  const z = p.z - k * b;
  const X = p.x + s * L;
  const Z = p.z + k * L;
  audio.play(o.snd || 'swing2', { v: o.v ?? 0.5, p: o.p || 1.2 });
  if (o.art) {
    fx.art(o.art, x + s * 0.5, 1.1, z + k * 0.5, c, L + b - 0.4, a, o.deep);
  } else {
    fx.bolt(x + s * 0.6, 1.1, z + k * 0.6, X, 1.05, Z, c, 0.18, o.w || 0.5, 3);
    fx.bolt(p.x + s * L * 0.5, 1.1, p.z + k * L * 0.5, X, 1.05, Z, C.white, 0.12, (o.w || 0.5) * 0.45, 3);
    fx.wave(X, Z, 0.8, c, 0.18, 0.3);
  }
  return hitLine(x, z, a, L + b, o.wide || 0.6, o.dmg, o.src || 'attack', {
    pc: o.pc ?? 0.8,
    kb: o.kb ?? 4,
    heavy: o.heavy,
    om: o.om,
    crit: o.crit,
    stag: o.stag,
  });
}

/** lightning that hops from foe to foe, each of them once. o: src, om, pc, range, c. Returns how many it found */
export function chain(p, x, z, n, dmg, o = {}) {
  const seen = new Set();
  const c = o.c || col(p, o.src || 'attack');
  while (seen.size < n) {
    const e = nearest(x, z, o.range || 5.5, seen);
    if (!e) break;
    seen.add(e);
    if (o.deep) fx.art('arc', x, 1.2, z, c, Math.max(0.8, hypot(e.x - x, e.z - z)), angOf(e.x - x, e.z - z), o.deep);
    else fx.bolt(x, 1.2, z, e.x, 1.1, e.z, c, 0.2, 0.5);
    fx.px('zap', e.x, 1.1, e.z, c, 0.03);
    fx.light(e.x, 1.5, e.z, c, 4, 0.15, 2);
    x = e.x;
    z = e.z;
    damageEnemy(e, dmg, o.src || 'attack', { om: o.om, pc: o.pc ?? 0.35, kb: o.kb ?? 2, soft: true, stag: 0.12 });
  }
  if (seen.size) audio.play('zap', { x, z, v: 0.35, gap: 0.05 });
  return seen.size;
}

/** a wound that goes on hurting. A second one starts it again, they do not add up */
export function wound(e, dmg, n, c) {
  const k = (e.wound = (e.wound || 0) + 1);
  for (let i = 1; i <= n; i++) {
    later(i * 0.4, () => {
      if (!alive(e) || e.wound !== k) return;
      fx.burst({ n: 3, x: e.x, z: e.z, y: 1, c, sp: 1.5, up: 2.5, grav: 6, life: 0.4 });
      damageEnemy(e, dmg, 'dot', { c });
    });
  }
}

/** a line that walks away from (x, z) and hits everything it crosses once.
 *  o: a, half (width), L (length), v (speed), dmg, src, kb, om, seen(e), draw(z, k), end(z) */
export function front(x, z, o) {
  const s = Math.sin(o.a);
  const k = Math.cos(o.a);
  const done = new Set();
  return zone({
    x,
    z,
    r: 0.1,
    own: 0,
    dur: o.L / o.v,
    every: 99,
    tick: () => {},
    end: o.end,
    draw: o.draw,

    move: (q, dt) => {
      o.half += (o.spread || 0) * dt;
      q.x += s * o.v * dt;
      q.z += k * o.v * dt;
      for (const e of G.enemies) {
        if (!alive(e) || e.ghost || done.has(e)) continue;
        const l = clamp((e.x - q.x) * k - (e.z - q.z) * s, -o.half, o.half);
        if (gap(e, q.x + k * l, q.z - s * l) >= 0.9) continue;
        done.add(e);
        damageEnemy(e, o.dmg, o.src || 'special', {
          heavy: true,
          kb: o.kb ?? 13,
          pc: o.pc ?? 1,
          stag: o.stag,
          ox: e.x - s,
          oz: e.z - k,
          om: o.om,
          snd: 'hitH',
        });
        o.seen?.(e);
      }
    },
  });
}

export const pose = (p, f, rate = 26) => {
  p.pose = f;
  p.poseRate = rate;
};

// ------------------------------------------------------------ fighting stances
/** two hands on one long weapon */
export const both =
  (tw, ax, wx, lean = 0.12, z = 0.3, roll = 0) =>
  (r) => {
    r.set('torso', lean, tw, 0);
    r.set('head', -lean * 0.5, -tw * 0.7, 0);
    r.set('armR', ax, 0, z);
    r.set('foreR', -0.35);
    r.set('armL', ax + 0.1, 0, -z);
    r.set('foreL', -0.4);
    r.set('wR', wx, 0, roll);
    r.set('legL', -0.5);
    r.set('legR', 0.55);
    r.set('shinR', 0.4);
  };

/** a weapon in each hand: [arm, spread, forearm, wrist] */
export const duo =
  (l, rr, tw = 0, lean = 0.2) =>
  (r) => {
    r.set('torso', lean, tw, 0);
    r.set('armR', rr[0], 0, rr[1] || 0);
    r.set('foreR', rr[2] ?? -0.1);
    r.set('wR', rr[3] ?? 1.5);
    r.set('armL', l[0], 0, l[1] || 0);
    r.set('foreL', l[2] ?? -0.1);
    r.set('wL', l[3] ?? 1.5);
    r.set('legL', -0.45);
    r.set('legR', 0.5);
    r.set('shinR', 0.4);
  };

/** on top of another stance: knees bent, weight low */
export const low =
  (f, k = 0.18) =>
  (r, p) => {
    f(r, p);
    r.pos('hips', 0, -k, 0);
    r.set('legL', -0.95, 0, 0.12);
    r.set('shinL', 1.15);
    r.set('legR', 0.35, 0, -0.12);
    r.set('shinR', 1.05);
  };

// -------------------------------------------- the Cast: whatever a hero sets down, the stars treat it as their lantern
/** o: x, z, r, dmg, every, dur, kb, c, hold (snares), draw(z, k, a, c, R), tick(z), end(z), move(z, dt) */
export function lamp(p, o) {
  const S = p.st;
  const R = o.r * (1 + S.castR);
  const c = p.slotCol.cast || o.c || p.col;
  if (p.lantern) p.lantern.kill = true;
  const me = zone({
    x: o.x,
    z: o.z,
    r: R,
    own: 0,
    dur: (o.dur ?? 4.2) + S.castDur,
    every: (o.every ?? 0.5) / (1 + S.castRate),
    move: o.move,

    draw: (z, k, a) => {
      o.draw?.(z, k, a, c, R);
      for (const e of G.enemies) {
        if (alive(e) && hypot(e.x - z.x, e.z - z.z) < R + e.r) {
          if (o.hold !== false) e.snare = 0.15;
          if (S.castVuln) e.vuln = Math.max(e.vuln || 0, 0.2);
        }
      }
      if (S.castFollow && !o.move) {
        const n = nearest(z.x, z.z, 8);
        if (n) {
          const an = angOf(n.x - z.x, n.z - z.z);
          const d = Math.min(3 * G.dt, hypot(n.x - z.x, n.z - z.z));
          z.x += Math.sin(an) * d;
          z.z += Math.cos(an) * d;
        }
      }
    },

    tick: (z) => {
      fx.wave(z.x, z.z, R, c, 0.4, 0.1, 0.6);
      if (hitCircle(z.x, z.z, R, o.dmg ?? 9, 'cast', { kb: o.kb || 0, soft: true, pc: 0.5, stag: 0.05 })) {
        audio.play('hit2', { x: z.x, z: z.z, v: 0.2 });
      }
      o.tick?.(z);
    },

    end: (z) => {
      if (p.lantern === z) p.lantern = null;
      o.end?.(z);
    },
  });
  return (p.lantern = me);
}

export const inLamp = (p, z = p.lantern) => !!z && hypot(p.x - z.x, p.z - z.z) < z.r;

// ------------------------------------------------------------ the trait gauge
/** fill the hero's own gauge; true when this filled it to the top */
export function gain(p, n) {
  const b = p.tr;
  const m = p.trMax;
  p.tr = Math.min(m, Math.max(0, b + n));
  if (n > 0) p.trT = 0;
  return b < m && p.tr >= m;
}

/** empty it and say how much there was */
export function spend(p) {
  const n = Math.floor(p.tr);
  p.tr = 0;
  return n;
}

export const say = (p, t, c) => fx.number(p.x, 2.5, p.z, 0, c || C.gold, 0.95, t);

/** drag foes toward a point */
export function draw(x, z, r, k, f) {
  for (const e of G.enemies) {
    if (alive(e) && !e.ghost && !e.boss && !e.def?.fixed) {
      const d = hypot(e.x - x, e.z - z);
      if (d < r && d > 0.5) {
        const a = angOf(x - e.x, z - e.z);
        const q = k / (e.def?.mass || 1);
        e.kx += Math.sin(a) * q;
        e.kz += Math.cos(a) * q;
        f?.(e);
      }
    }
  }
}

export { stun } from './combat/poise.js';

// ------------------------------------------------------------ shorthand for the data
export const tm = (id, icon, name, d) => ({ id, icon, name, d });
export const aspect = (id, name, d, st, c, cost = 3) => ({ id, name, d, st, c, cost });
/** one step of a Mastery branch */
export const node = (id, name, d, st, ash) => ({ id, name, d, st, ash });
