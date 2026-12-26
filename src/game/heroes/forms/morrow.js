// Morrow's other two weapons. The Kennel Chain bites at its end and brings back what it has caught; the Barrow Maul is
// somebody's headstone, and wakes whoever lies under it. The dead are called with both as with the scythe (summon in
// heroes/morrow.js); only who gets up is another.
import { G, later } from '../../../core/state.js';
import { audio } from '../../../core/audio.js';
import { TAU } from '../../../core/utils.js';
import { fx } from '../../../render/fx.js';
import { damageEnemy, hitCircle, hitLine } from '../../combat/blows.js';
import { hazard, zone } from '../../combat/hazards.js';
import { alive, eachIn, gap, inLine, nearest } from '../../combat/space.js';
import { hurryThralls, sendThralls, unearthThrall } from '../../thralls/thralls.js';
import { T, w, col, face, swing, pose, both, stun } from '../../kit.js';
import { order } from '../morrow.js';
import { DEEP, cord, flash, hands } from './ink.js';

const S = Math.sin;
const K = Math.cos;
const { earth: EARTH } = DEEP;
const STONE = [0.3, 0.28, 0.34];

// ------------------------------------------------------------ hunt
/** the chain runs out over the floor and bites at its end: the end is meant more than the rest */
const lash = (p, o) => {
  const L = o.len * (1 + p.st.reach);
  const a = p.yaw + (o.off || 0);
  const c = col(p, o.src || 'attack');
  const x = p.x + S(a) * L;
  const z = p.z + K(a) * L;
  fx.art('lash', p.x + S(a) * 0.5, 1, p.z + K(a) * 0.5, c, L - 0.3, a, EARTH, o.flip);
  audio.play('swing2', { v: 0.45, p: 1.5 });
  const seen = new Set();
  eachIn(x, z, 1.5, (e) => seen.add(e));
  hitCircle(x, z, 1.5, o.dmg, o.src || 'attack', {
    pc: 0.8,
    kb: o.kb ?? 2,
    heavy: o.heavy,
    stag: o.stag,
    om: o.om,
  });
  for (const e of [...G.enemies]) {
    if (!alive(e) || e.ghost || seen.has(e) || !inLine(e, p.x, p.z, a, L - 1, 0.75)) continue;
    damageEnemy(e, o.dmg * 0.85, o.src || 'attack', { pc: 0.6, kb: 1, om: o.om, ox: p.x, oz: p.z });
  }
  if (seen.size) audio.play('zap', { x, z, v: 0.25, p: 1.7 });
  flash(x, z, c, 1.4, 0.16);
};

const hunt = {
  thrall: 'hound',
  rate: [3, 5, 3, 3],
  combo: 4,
  range: 4.8,

  /** crack, crack, once around, and one that is heard in the next room */
  *attack(p, n) {
    face(p);
    const s = n % 2 ? -1 : 1;
    if (n === 2) {
      yield* around(p, 3.5, 26);
      return;
    }
    const last = n === 3;
    pose(p, both(s * 0.9, -2.1, 0.6, -0.05, 0.5, s * 0.6), 34);
    yield* w(p, last ? 0.13 : 0.08);
    pose(p, both(-s * 0.7, -1.4, 1.7, 0.25, 0.1, -s * 0.5), 46);
    if (!last) {
      lash(p, { len: 4.8, dmg: 18, flip: n });
      yield* w(p, 0.13);
      return;
    }
    for (const q of [0, 1]) {
      lash(p, { len: 5.6, dmg: 20, heavy: true, kb: 5, stag: 0.35, flip: q, off: q ? 0.12 : -0.12 });
      yield* w(p, 0.07);
    }
    hurryThralls(1.6);
    yield* w(p, 0.16);
  },

  /** the hook goes out, and what it catches comes back with it: to the hero, and to the hounds */
  *special(p) {
    face(p);
    pose(p, both(0.6, -2.4, 0.5, -0.1), 36);
    yield* w(p, 0.08);
    pose(p, both(-0.4, -1.4, 1.7, 0.3), 46);
    const c = col(p, 'special');
    const a = p.yaw;
    const L = 8.5 * (1 + p.st.reach);
    const x = p.x;
    const z = p.z;
    audio.play('throw', { v: 0.55, p: 1.2 });
    fx.art('lash', x + S(a) * 0.5, 1, z + K(a) * 0.5, c, L, a, EARTH);
    hitLine(x, z, a, L, 0.95, 56, 'special', { kb: 0, pc: 1, heavy: true, stag: 0.5 });
    const caught = G.enemies.filter((e) => alive(e) && !e.ghost && inLine(e, x, z, a, L, 0.95));
    for (const e of caught) {
      if (e.boss || e.def?.fixed) continue;
      const far = Math.max(0, Math.hypot(e.x - x, e.z - z) - 1.9);
      const k = (far * 8.5) / Math.sqrt(e.def?.mass || 1);
      e.kx -= S(a) * k;
      e.kz -= K(a) * k;
    }
    const prey = caught[0];
    if (prey) p.marked = prey;
    const t = prey ? { x: x + S(a) * 2.2, z: z + K(a) * 2.2 } : p.aimPoint(8);
    order(p, t, { dmg: 20, r: 1.7 });
    hurryThralls(2);
    let k = 0;
    while (k < 0.2) {
      k += G.dt * p.aspd;
      if (prey && alive(prey)) cord('lash', p, prey, c, EARTH);
      yield;
    }
  },

  /** all the dogs there ever were, for one moment, and your own at the same throat */
  *omSpecial(p) {
    face(p);
    pose(p, both(0, -2.8, 0.2, -0.25), 32);
    audio.play('ready', { v: 0.5, p: 1.5 });
    yield* w(p, 0.12);
    pose(p, both(-0.3, -1.4, 1.7, 0.35), 46);
    const c = col(p, 'special');
    const n = T(p).has('scythe') ? 11 : 7;
    const a = p.yaw;
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 0.8;
      const x = p.x + K(a) * o;
      const z = p.z - S(a) * o;
      // they run the whole room, side by side, and are gone
      later(Math.abs(o) * 0.05, () => pack(x, z, a, c));
    }
    const t = p.aimPoint(10);
    const foe = nearest(t.x, t.z, 5);
    const at = foe || t;
    sendThralls(at.x, at.z, { dmg: 46, r: 2, src: 'special', om: 1, pc: 0.6, stag: 0.5, all: true, foe });
    if (foe) foe.vuln = Math.max(foe.vuln || 0, 1.5);
    hurryThralls(3);
    yield* w(p, 0.3);
  },

  /** the chain goes round once, close to the floor */
  *dashAttack(p) {
    yield* around(p, 4, 46, 5);
  },
};

/** once around the hero */
function* around(p, r, dmg, kb = 3) {
  pose(p, both(0.9, -1.3, 1.6, 0.3, 0.3, 0.8), 44);
  const c = col(p, 'attack');
  const R = r * (1 + p.st.reach);
  fx.art('spin', p.x, 0.5, p.z, c, R, p.yaw, EARTH, 0, 0, p);
  audio.play('swing2', { v: 0.6, p: 1.2 });
  hitCircle(p.x, p.z, R, dmg, 'attack', { kb, heavy: true, pc: 1 });
  let k = 0;
  while (k < 0.24) {
    k += G.dt * p.aspd;
    p.spin = Math.min(1, k / 0.24) * TAU;
    yield;
  }
  p.spin = 0;
}

/** one of the hounds of the Wild Hunt: not a thrall, only the run of one. Bites everybody on its way once */
const pack = (x, z, a, c) => {
  const seen = new Set();
  const floor = G.arena.hAt(x, z);
  const LONG = 0.75;
  zone({
    x,
    z,
    r: 0.1,
    own: 0,
    dur: LONG,
    every: 99,
    tick: () => {},

    move: (h, dt) => {
      if (h.stopped) return;
      const X = h.x + S(a) * 17 * dt;
      const Z = h.z + K(a) * 17 * dt;
      h.stopped = !G.arena.walkable(x, z, X, Z, floor, 0.3);
      if (h.stopped) return;
      h.x = X;
      h.z = Z;
      for (const e of G.enemies) {
        if (!alive(e) || e.ghost || seen.has(e) || gap(e, X, Z) > 1) continue;
        seen.add(e);
        damageEnemy(e, 44, 'special', { om: 1, pc: 0.5, kb: 5, ox: X - S(a), oz: Z - K(a), stag: 0.3 });
      }
    },

    draw: (h) => {
      if (h.stopped) return;
      const bound = 0.5 + Math.abs(S(h.t * 16)) * 0.4;
      fx.show('wisp', h.x, bound, h.z, c, 1.35, a, h.t, Math.min(1, (LONG - h.t) * 6), EARTH);
      fx.pool(h.x, h.z, 1.3, c, 0.35);
    },
  });
};

// ------------------------------------------------------------ barrow
/** the foot of the staff on the ground, and what is under it answers. o: src, om, stag */
const knock = (p, ahead, r, dmg, o = {}) => {
  const x = p.x + S(p.yaw) * ahead;
  const z = p.z + K(p.yaw) * ahead;
  const R = r * (1 + p.st.reach);
  const c = col(p, o.src || 'attack');
  audio.play('slam', { x, z, v: 0.5, p: 1.5 - r * 0.2 });
  fx.art('grave', x, 0, z, c, R, p.yaw, EARTH);
  flash(x, z, c, R, 0.25);
  fx.shake(0.08 * r);
  return hitCircle(x, z, R, dmg, o.src || 'attack', {
    heavy: true,
    kb: o.kb ?? 7,
    pc: o.pc ?? 1.2,
    om: o.om,
    stag: o.stag,
  });
};

const barrow = {
  thrall: 'warden',
  rate: [5, 2, 3, 4],
  combo: 2,
  range: 3.2,

  /** knock. Then knock as if you meant it: the crack runs on to the next door */
  *attack(p, n) {
    face(p);
    pose(p, both(0.2, -2.6, 0.2, -0.18), 24);
    yield* w(p, n ? 0.2 : 0.15);
    p.lunge(n ? 7 : 5);
    pose(p, both(-0.1, -1, 0.6, 0.48), 50);
    yield* w(p, 0.03);
    if (n) {
      knock(p, 2, 2.6, 58, { stag: 0.45, kb: 11, pc: 1.6 });
      const a = p.yaw;
      const c = col(p, 'attack');
      for (let i = 0; i < 3; i++)
        opened(p, p.x + S(a) * (4.4 + i * 1.7), p.z + K(a) * (4.4 + i * 1.7), {
          r: 1.3,
          dmg: 20,
          c,
          a,
          delay: 0.05 + i * 0.07,
          src: 'attack',
          pc: 0.6,
        });
    } else {
      knock(p, 1.8, 2.1, 36);
    }
    yield* w(p, n ? 0.29 : 0.2);
  },

  /** a stone gets up out of the floor under them, and the big one runs to see whose it is */
  *special(p) {
    face(p);
    pose(p, both(0.5, -2.5, 0.4, -0.1), 30);
    yield* w(p, 0.12);
    pose(p, both(-0.3, -1.2, 1.4, 0.35), 44);
    const t = p.aimPoint(8);
    const c = col(p, 'special');
    const R = 2.4;
    hazard({
      own: 0,
      hide: true,
      x: t.x,
      z: t.z,
      r: R,
      delay: 0.26,
      dmg: 66,
      src: 'special',
      c,
      o: { kb: 4, pc: 1.2, heavy: true, stag: 0.5 },
      draw: (h, k) => fx.circ(h.x, h.z, R, c, 0.45, k),

      fn: (h) => {
        fx.art('grave', h.x, 0, h.z, c, R, 0, EARTH);
        fx.art('tomb', h.x, 0, h.z, STONE, 1.5, 0, EARTH);
        hands(h.x, h.z, R, c, EARTH);
        flash(h.x, h.z, c, R);
        audio.play('slam', { x: h.x, z: h.z, v: 0.55, p: 0.9 });
        fx.shake(0.3);
        eachIn(h.x, h.z, R, (e) => {
          e.snare = Math.max(e.snare || 0, 1.2);
          stun(e, 0.5);
        });
      },
    });
    order(p, t, { dmg: 48, r: 2.7, stun: 0.4 });
    yield* w(p, 0.27);
  },

  /** a row of graves opens, one behind the other, and he comes up at the end of it */
  *omSpecial(p) {
    face(p);
    pose(p, both(0, -2.9, 0.1, -0.2), 30);
    yield* w(p, 0.1);
    pose(p, both(0, -0.9, 0.5, 0.55), 48);
    fx.shake(0.35);
    const c = col(p, 'special');
    const a = p.yaw;
    const rows = T(p).has('scythe') ? 2 : 1;
    const far = 5;
    for (let q = 0; q < rows; q++) {
      const b = a + (rows > 1 ? (q - 0.5) * 0.5 : 0);
      for (let i = 0; i < far; i++) {
        const last = i === far - 1;
        opened(p, p.x + S(b) * (2 + i * 1.9), p.z + K(b) * (2 + i * 1.9), {
          r: last ? 3 : 2,
          dmg: last ? 120 : 84,
          c,
          a: b,
          delay: 0.04 + i * 0.09 + (last ? 0.1 : 0),
          src: 'special',
          om: 1,
          pc: 1.2,
          pitch: 1.3 - i * 0.06,

          then: (h) => {
            hands(h.x, h.z, h.r, c, EARTH);
            if (!last) return;
            fx.art('gush', h.x, 0, h.z, c, 1.2, 0, EARTH);
            eachIn(h.x, h.z, h.r, (e) => stun(e, 0.8));
            if (!q) unearthThrall(p, 'warden', h.x, h.z);
          },
        });
      }
    }
    yield* w(p, 0.32);
  },

  /** the whole stone, low, with everything behind it */
  *dashAttack(p) {
    p.lunge(8);
    pose(p, both(0.8, -1.1, 1.3, 0.3, 0.4, 0.8), 44);
    yield* w(p, 0.06);
    pose(p, both(-0.9, -1.2, 1.6, 0.35, 0.2, -0.8), 44);
    swing(p, {
      dmg: 54,
      arc: 2.4,
      r: 3.7,
      kb: 17,
      heavy: true,
      pc: 1.4,
      p: 0.7,
      art: 'chop',
      deep: EARTH,
      snd: 'swing2',
    });
    yield* w(p, 0.24);
  },
};

/** one grave bursts open. o: r, dmg, c, a, delay, src, om, pc, pitch, then(h) */
const opened = (p, x, z, o) =>
  hazard({
    own: 0,
    hide: true,
    x,
    z,
    r: o.r,
    delay: o.delay,
    dmg: o.dmg,
    src: o.src,
    c: o.c,
    o: { om: o.om, heavy: true, kb: 3, pc: o.pc, stag: 0.4 },

    fn: (h) => {
      fx.art('grave', h.x, 0, h.z, o.c, o.r * 1.05, o.a, EARTH);
      flash(h.x, h.z, o.c, o.r, 0.25);
      audio.play('slam', { x: h.x, z: h.z, v: 0.3, p: o.pitch || 1.4 });
      o.then?.(h);
    },
  });

export default { hunt, barrow };
