// Morrow's other two crooks. The Kennel Lash shows the hounds whom to bite; the Barrow Knocker wakes one very large
// neighbour, and keeps him fed.
import { G, later } from '../../../core/state.js';
import { audio } from '../../../core/audio.js';
import { TAU } from '../../../core/utils.js';
import { fx } from '../../../render/fx.js';
import { damageEnemy, hitCircle, hitLine } from '../../combat/blows.js';
import { hazard, zone } from '../../combat/hazards.js';
import { alive, eachIn, gap, nearest } from '../../combat/space.js';
import { hurryThralls, raiseThrall, sendThralls, thrallsUp, unearthThrall } from '../../thralls/thralls.js';
import { T, w, col, face, swing, pose, both, draw, stun } from '../../kit.js';
import { DEEP, flash, hands } from './ink.js';

const S = Math.sin;
const K = Math.cos;
const { earth: EARTH } = DEEP;

// ------------------------------------------------------------ hunt
/** the lash runs out over the floor and cracks at its end: only the end is meant */
const lash = (p, o) => {
  const L = o.len * (1 + p.st.reach);
  const a = p.yaw + (o.off || 0);
  const c = col(p, o.src || 'attack');
  const x = p.x + S(a) * L;
  const z = p.z + K(a) * L;
  fx.art('lash', p.x + S(a) * 0.5, 1, p.z + K(a) * 0.5, c, L - 0.3, a, EARTH, o.flip);
  audio.play('swing2', { v: 0.45, p: 1.5 });
  hitLine(p.x, p.z, a, L - 1, 0.55, o.dmg * 0.6, o.src || 'attack', { pc: 0.4, kb: 1, soft: true });
  const n = hitCircle(x, z, 1.35, o.dmg, o.src || 'attack', { pc: 0.7, kb: o.kb ?? 2, heavy: o.heavy, stag: o.stag });
  if (n) audio.play('zap', { x, z, v: 0.3, p: 1.7 });
  flash(x, z, c, 1.4, 0.16);
};

const hunt = {
  thrall: 'hound',
  rate: [2, 5, 2, 3],
  combo: 3,
  range: 4.6,

  /** crack, crack, and a whistle */
  *attack(p, n) {
    face(p);
    const s = n % 2 ? -1 : 1;
    pose(p, both(s * 0.9, -2.1, 0.6, -0.05, 0.5, s * 0.6), 34);
    yield* w(p, n === 2 ? 0.11 : 0.07);
    pose(p, both(-s * 0.7, -1.4, 1.7, 0.25, 0.1, -s * 0.5), 46);
    if (n < 2) {
      lash(p, { len: 4.6, dmg: 14, flip: n });
      yield* w(p, 0.13);
      return;
    }
    lash(p, { len: 5.4, dmg: 24, heavy: true, kb: 5, stag: 0.35 });
    audio.play('ready', { v: 0.25, p: 1.9 });
    hurryThralls(1.6);
    yield* w(p, 0.24);
  },

  /** whatever they get their teeth into comes back with them */
  *special(p) {
    face(p);
    pose(p, both(0.6, -2.4, 0.5, -0.1), 36);
    yield* w(p, 0.08);
    pose(p, both(-0.4, -1.4, 1.7, 0.3), 46);
    const t = p.aimPoint(10);
    const stern = T(p).has('stern');
    const c = col(p, 'special');
    lash(p, { len: 4.6, dmg: 24, src: 'special' });
    const x = p.x;
    const z = p.z;
    const sent = sendThralls(t.x, t.z, {
      dmg: 17,
      r: 1.6,
      src: 'special',
      pc: 0.3,
      stag: stern ? 0.9 : 0.3,
      stun: stern ? 0.8 : 0,
      land: (X, Z) => draw(x, z, Math.hypot(X - x, Z - z) + 2, 7),
    });
    if (sent) fx.wave(t.x, t.z, 1.6, c, 0.34, 0.1);
    yield* w(p, 0.2);
  },

  /** all the dogs there ever were, for one moment */
  *omAttack(p) {
    face(p);
    pose(p, both(0, -2.8, 0.2, -0.25), 32);
    audio.play('ready', { v: 0.6, p: 1.5 });
    yield* w(p, 0.12);
    pose(p, both(-0.3, -1.4, 1.7, 0.35), 46);
    const c = col(p, 'attack');
    const n = T(p).has('scythe') ? 7 : 5;
    const a = p.yaw;
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 1.05;
      const x = p.x + K(a) * o;
      const z = p.z - S(a) * o;
      // they run the whole room, side by side, and are gone
      later(Math.abs(o) * 0.05, () => pack(x, z, a, c));
    }
    hurryThralls(3);
    yield* w(p, 0.3);
  },

  /** every one of them at the same throat */
  *omSpecial(p) {
    face(p);
    pose(p, both(0.4, -2.7, 0.3, -0.2), 32);
    yield* w(p, 0.08);
    pose(p, both(-0.2, -1.3, 1.7, 0.35), 48);
    const t = p.aimPoint(10);
    const foe = nearest(t.x, t.z, 5);
    const [x, z] = foe ? [foe.x, foe.z] : [t.x, t.z];
    const again = T(p).has('again');
    if (thrallsUp() < 3)
      for (const o of [-0.8, 0.8]) raiseThrall(p, 'hound', { x: p.x + K(p.yaw) * o, z: p.z - S(p.yaw) * o });
    audio.play('ready', { v: 0.5, p: 1.7 });
    fx.wave(x, z, 2.2, col(p, 'special'), 0.34, 0.2);
    sendThralls(x, z, { dmg: 52, r: 2, src: 'special', om: 1, pc: 0.6, stag: 0.5, all: true, foe });
    if (again) hurryThralls(4);
    if (foe) foe.vuln = Math.max(foe.vuln || 0, 0.8);
    yield* w(p, 0.3);
  },

  /** the lash goes round once, close to the floor */
  *dashAttack(p) {
    pose(p, both(0.9, -1.3, 1.6, 0.3, 0.3, 0.8), 44);
    const c = col(p, 'attack');
    const R = 3.7 * (1 + p.st.reach);
    fx.art('spin', p.x, 0.5, p.z, c, R, p.yaw, EARTH, 0, 0, p);
    audio.play('swing2', { v: 0.6, p: 1.2 });
    hitCircle(p.x, p.z, R, 27, 'attack', { kb: 5, heavy: true, pc: 1 });
    let k = 0;
    while (k < 0.26) {
      k += G.dt * p.aspd;
      p.spin = (k / 0.26) * TAU;
      yield;
    }
    p.spin = 0;
  },
};

/** one of the hounds of Full Cry: not a thrall, only the run of one. Bites everybody on its way once */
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
        if (!alive(e) || e.ghost || seen.has(e) || gap(e, X, Z) > 0.95) continue;
        seen.add(e);
        damageEnemy(e, 38, 'attack', { om: 1, pc: 0.5, kb: 5, ox: X - S(a), oz: Z - K(a), stag: 0.3 });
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
  range: 3,

  /** knock. Then knock as if you meant it */
  *attack(p, n) {
    face(p);
    pose(p, both(0.2, -2.5, 0.2, -0.15), 24);
    yield* w(p, n ? 0.21 : 0.15);
    p.lunge(n ? 7 : 5);
    pose(p, both(-0.1, -1, 0.6, 0.45), 48);
    yield* w(p, 0.03);
    if (n) knock(p, 2, 2.5, 38, { stag: 0.4, kb: 11, pc: 1.6 });
    else knock(p, 1.8, 1.9, 23);
    yield* w(p, n ? 0.32 : 0.21);
  },

  /** the big one goes first, shoulder down. Something reaches up where he lands */
  *special(p) {
    face(p);
    pose(p, both(0.5, -2.5, 0.4, -0.1), 30);
    yield* w(p, 0.12);
    pose(p, both(-0.3, -1.2, 1.4, 0.35), 44);
    const t = p.aimPoint(8);
    const c = col(p, 'special');
    const stern = T(p).has('stern');
    audio.play('throw', { v: 0.6, p: 0.7 });
    sendThralls(t.x, t.z, { dmg: 58, r: 2.7, src: 'special', pc: 0.8, stag: 0.5, stun: stern ? 1.3 : 0.4 });
    hazard({
      own: 0,
      hide: true,
      x: t.x,
      z: t.z,
      r: 1.7,
      delay: 0.3,
      dmg: 32,
      src: 'special',
      c,
      o: { kb: 0, pc: 0.9 },
      draw: (h, k) => fx.circ(h.x, h.z, 1.7, c, 0.4, k),

      fn: (h) => {
        hands(h.x, h.z, 1.7, c, EARTH);
        audio.play('hit1', { x: h.x, z: h.z, v: 0.4, p: 0.8 });
        eachIn(h.x, h.z, 1.7, (e) => (e.snare = Math.max(e.snare || 0, 0.9)));
      },
    });
    yield* w(p, 0.27);
  },

  /** a row of graves opens, one behind the other */
  *omAttack(p) {
    face(p);
    pose(p, both(0, -2.9, 0.1, -0.2), 30);
    yield* w(p, 0.1);
    pose(p, both(0, -0.9, 0.5, 0.55), 48);
    fx.shake(0.35);
    const c = col(p, 'attack');
    const a = p.yaw;
    const rows = T(p).has('scythe') ? 2 : 1;
    for (let q = 0; q < rows; q++) {
      const b = a + (rows > 1 ? (q - 0.5) * 0.5 : 0);
      for (let i = 0; i < 5; i++) {
        hazard({
          own: 0,
          hide: true,
          x: p.x + S(b) * (2 + i * 2),
          z: p.z + K(b) * (2 + i * 2),
          r: 1.6,
          delay: 0.04 + i * 0.09,
          dmg: rows > 1 ? 48 : 64,
          src: 'attack',
          c,
          o: { om: 1, heavy: true, kb: 3, pc: 1, stag: 0.5 },

          fn: (h) => {
            fx.art('grave', h.x, 0, h.z, c, 1.7, b, EARTH);
            hands(h.x, h.z, 1.5, c, EARTH);
            flash(h.x, h.z, c, 1.6, 0.25);
            audio.play('slam', { x: h.x, z: h.z, v: 0.35, p: 1.3 - i * 0.06 });
          },
        });
      }
    }
    yield* w(p, 0.32);
  },

  /** he goes down here and comes up there, and he has eaten */
  *omSpecial(p) {
    face(p);
    pose(p, both(0, -2.9, 0.1, -0.2), 30);
    yield* w(p, 0.14);
    pose(p, both(0, -0.8, 0.4, 0.6), 48);
    const t = p.aimPoint(9);
    const c = col(p, 'special');
    const R = 3.2;
    audio.play('charge', { x: t.x, z: t.z, v: 0.4, p: 0.7 });
    hazard({
      own: 0,
      hide: true,
      x: t.x,
      z: t.z,
      r: R,
      delay: 0.4,
      dmg: 125,
      src: 'special',
      c,
      o: { om: 1, heavy: true, kb: 12, pc: 2, stag: 0.6 },

      draw: (h, k) => {
        fx.circ(h.x, h.z, R, c, 0.7, k);
        fx.show('pit', h.x, 0, h.z, c, R * k, 0, h.t, k, EARTH);
      },

      fn: (h) => {
        fx.art('grave', h.x, 0, h.z, c, R * 1.05, 0, EARTH);
        fx.art('gush', h.x, 0, h.z, c, 1.3, 0, EARTH);
        flash(h.x, h.z, c, R);
        audio.play('boom', { x: h.x, z: h.z, v: 0.7, p: 0.8 });
        fx.shake(0.6);
        eachIn(h.x, h.z, R, (e) => stun(e, 0.8));
        unearthThrall(p, 'warden', h.x, h.z);
        if (T(p).has('again')) raiseThrall(p, 'walker', { x: h.x, z: h.z, extra: true, wax: 0.6 });
      },
    });
    yield* w(p, 0.32);
  },

  /** the head of the staff, low, with everything behind it */
  *dashAttack(p) {
    p.lunge(8);
    pose(p, both(0.8, -1.1, 1.3, 0.3, 0.4, 0.8), 44);
    yield* w(p, 0.06);
    pose(p, both(-0.9, -1.2, 1.6, 0.35, 0.2, -0.8), 44);
    swing(p, {
      dmg: 38,
      arc: 2.2,
      r: 3.4,
      kb: 17,
      heavy: true,
      pc: 1.2,
      p: 0.7,
      art: 'chop',
      deep: EARTH,
      snd: 'swing2',
    });
    yield* w(p, 0.26);
  },
};

export default { hunt, barrow };
