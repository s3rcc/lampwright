// Odo's other two pairs. Sweet Smoke hangs in the air after every swing; the Drowned Bells only know how to toll.
import { G } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { rand, TAU } from '../../../core/utils.js';
import { C, hitArc, hitCircle, hazard, zone, eachIn, alive, gap, status, shoot } from '../../combat.js';
import { T, w, col, face, swing, pose, duo, draw, stun } from '../../kit.js';

const S = Math.sin;
const K = Math.cos;

/** a cloud that lies where it was left. o: r, dur, dmg, src, om, move, every, dense, seen(z) */
const cloud = (p, x, z, o) => {
  const c = o.c;
  return zone({
    x,
    z,
    r: o.r,
    own: 0,
    dur: o.dur,
    every: o.every || 0.4,
    move: o.move,

    draw: (q, k, a) => {
      fx.pool(q.x, q.z, q.r * 1.3, c, 0.5 * a);
      fx.ring(q.x, q.z, q.r, c, 0.3 * a, 0.08);
      if (rand() > (o.dense || 0.35)) return;
      const t = rand(TAU);
      const d = Math.sqrt(rand()) * q.r * 0.75;
      const x = q.x + S(t) * d;
      const z = q.z + K(t) * d;
      // slow round puffs, and now and then one that keeps its shape
      fx.burst({
        n: 2,
        x,
        z,
        y: rand(0.3, 1),
        c: [c[0] * 0.8 + 0.1, c[1] * 0.7 + 0.1, c[2] * 0.75 + 0.1],
        kind: 2,
        size: 1.5,
        sp: 0.5,
        up: 0.9,
        grav: -0.4,
        life: 1,
        a: 0.7 * a,
      });
      if (rand() < 0.16) fx.px('poof', x, 0.05, z, c, 0.03);
    },

    tick: (q) => {
      o.seen?.(q);
      hitCircle(q.x, q.z, q.r, o.dmg, o.src || 'zone', {
        c,
        om: o.om,
        soft: true,
        kb: 0,
        pc: 0.25,
        noProc: !o.src,
        stag: 0.05,
      });
    },
  });
};

const trail = (p) => {
  if (!T(p).has('trail')) return;
  for (let i = -1; i < 2; i++) {
    const a = p.yaw + i * 0.7;
    zone({
      x: p.x + S(a) * 2.8,
      z: p.z + K(a) * 2.8,
      r: 0.9,
      dur: 1.8,
      every: 0.4,
      own: 0,
      dmg: 5,
      c: col(p, 'attack'),
    });
  }
};

const incense = {
  rate: [2, 3, 4, 5],
  combo: 3,
  range: 3.6,

  /** left, right, and both down together. The smoke stays */
  *attack(p, n) {
    face(p);
    const c = col(p, 'attack');
    if (n < 2) {
      const s = n ? 1 : -1;
      p.lunge(4);
      pose(p, s > 0 ? duo([-1.2, 0.9], [-0.4, -0.5], 0.9) : duo([-0.4, 0.5], [-1.2, -0.9], -0.9), 26);
      yield* w(p, 0.08);
      pose(p, s > 0 ? duo([-1.5, -0.8], [-0.4, -0.5], -0.9) : duo([-0.4, 0.5], [-1.5, 0.8], 0.9), 32);
      swing(p, { dmg: 17, arc: 2.6, r: 3.6, r0: 1.4, dir: -s, kb: 3, pc: 0.8, d: 0.3, p: 0.95, tilt: 0.12 * s });
      cloud(p, p.x + S(p.yaw - s * 0.4) * 2.5, p.z + K(p.yaw - s * 0.4) * 2.5, { r: 1.5, dur: 1.7, dmg: 3, c });
      trail(p);
      yield* w(p, 0.18);
      return;
    }
    pose(p, duo([-2.8, 0.3], [-2.8, -0.3], 0, -0.2), 28);
    yield* w(p, 0.15);
    p.lunge(5);
    pose(p, duo([-0.9, 0.1], [-0.9, -0.1], 0, 0.6), 46);
    yield* w(p, 0.03);
    const x = p.x + S(p.yaw) * 2.2;
    const z = p.z + K(p.yaw) * 2.2;
    audio.play('fire', { v: 0.5, p: 0.8 });
    fx.boom(x, z, 2.2, c, 0.5);
    hitCircle(x, z, 2.2, 29, 'attack', { heavy: true, kb: 6, pc: 1.2 });
    cloud(p, x, z, { r: 2.2, dur: 2.4, dmg: 5, c });
    trail(p);
    yield* w(p, 0.29);
  },

  /** a slow thought that gets bigger the longer it goes on */
  *special(p) {
    face(p);
    pose(p, duo([-0.4, 0.5], [0.8, -0.6], -0.8), 34);
    yield* w(p, 0.1);
    pose(p, duo([-0.4, 0.5], [-1.6, 0], 0.6), 40);
    audio.play('fire', { v: 0.5, p: 1.2 });
    const c = col(p, 'special');
    for (const off of T(p).has('twinb') ? [-0.35, 0.35] : [0]) {
      const a = p.yaw + off;
      cloud(p, p.x + S(a) * 1.3, p.z + K(a) * 1.3, {
        r: 0.9,
        dur: 1.7,
        every: 0.24,
        dmg: 11,
        src: 'special',
        dense: 0.9,
        c,

        move: (z, dt) => {
          const v = 5.6 * (1 - (z.t / z.dur) * 0.75);
          z.x += S(a) * v * dt;
          z.z += K(a) * v * dt;
          z.r = 0.9 + z.t * 1.05;
          G.arena.collide(z, 0.4);
          fx.ring(z.x, z.z, z.r, c, 0.7, 0.08);
          fx.orb(z.x, 1, z.z, 0.5, c, 1);
        },
      });
    }
    yield* w(p, 0.24);
  },

  /** he breathes out, and they go to find somebody to sit beside */
  *omAttack(p) {
    const n = T(p).has('orbit') ? 11 : 7;
    const c = col(p, 'attack');
    pose(p, duo([-1.4, 1.2], [-1.4, -1.2], 0, -0.1), 30);
    audio.play('bell', { v: 0.4, p: 1.5 });
    p.free = 0.4;
    for (let i = 0; i < n; i++) {
      const a = p.aim + (i % 2 ? 1 : -1) * (0.5 + (i / n) * 1.6);
      shoot({
        x: p.x + S(a) * 0.8,
        z: p.z + K(a) * 0.8,
        y: 1.2,
        ang: a,
        sp: 9,
        acc: 9,
        home: 5.5,
        dmg: 34,
        r: 0.5,
        size: 0.5,
        life: 2.1,
        pierce: 1,
        kb: 2,
        om: 1,
        pc: 0.6,
        c,
        lit: i % 2 === 0,
        onHit: () => p.gainLumen(2),

        draw: (q, dt) => {
          q.ang += S(q.t * 9 + i) * 2.4 * dt;
        },
      });
      audio.play('fire', { v: 0.2, p: 1.6 });
      yield* w(p, 0.055);
    }
    p.free = 0;
    yield* w(p, 0.12);
  },

  /** for a while there is no room, no floor, and nobody to hit */
  *omSpecial(p) {
    pose(p, duo([-2.6, 0.9], [-2.6, -0.9], 0, -0.2), 30);
    const c = col(p, 'special');
    const R = T(p).has('pillar') ? 5.9 : 4.2;
    audio.play('bell', { v: 0.6, p: 0.9 });
    audio.play('fire', { v: 0.7, p: 0.7 });
    fx.wave(p.x, p.z, R, c, 0.6);
    const x = p.x;
    const z = p.z;
    cloud(p, x, z, {
      r: R,
      dur: 3.4,
      every: 0.25,
      dmg: 10,
      src: 'special',
      om: 1,
      dense: 1,
      c,

      seen: (q) => {
        for (const e of G.enemies) if (alive(e) && gap(e, q.x, q.z) < R) status.dazzle(e, 1);
        if (Math.hypot(p.x - q.x, p.z - q.z) < R) p.ward = Math.max(p.ward, 0.35);
      },
    });
    yield* w(p, 0.32);
  },

  *dashAttack(p) {
    p.lunge(-3);
    pose(p, duo([-1.5, 0.3], [-1.5, -0.3], 0, 0.5), 50);
    yield* w(p, 0.03);
    const c = col(p, 'attack');
    const a = p.yaw;
    fx.cone(p.x, p.z, 4.6, a, 0.8, c, 0.9, 1);
    for (let i = 0; i < 12; i++) {
      fx.burst({
        n: 1,
        x: p.x,
        z: p.z,
        y: 1,
        ang: a,
        spread: 0.7,
        c: [c[0] * 0.6, c[1] * 0.5, c[2] * 0.6],
        kind: 2,
        size: 0.8,
        sp: rand(4, 13),
        up: 0.8,
        grav: -0.3,
        life: 0.7,
        a: 0.5,
      });
    }
    audio.play('fire', { v: 0.5, p: 1.3 });
    for (const e of G.enemies) if (alive(e) && gap(e, p.x + S(a) * 2.4, p.z + K(a) * 2.4) < 2.2) status.dazzle(e, 2);
    hitArc(p.x, p.z, a, 1.6, 4.6, 32, 'attack', { kb: 5, pc: 1 });
    yield* w(p, 0.24);
  },
};

/** one stroke of a very large bell */
const toll = (x, z, R, c, pitch = 1, v = 0.6) => {
  audio.play('bell', { x, z, v, p: pitch });
  fx.wave(x, z, R, c, 0.4, 0.2, 1.4);
  fx.wave(x, z, R * 0.6, c, 0.3, 0.12);
  fx.px('splash', x, 0.05, z, c, fx.fit('splash', R * 0.7));
};

const drown = {
  rate: [5, 1, 3, 4],
  combo: 2,
  range: 3.4,

  /** ding, dong. Neither of them is quick, and the floor hears both */
  *attack(p, n) {
    face(p);
    const c = col(p, 'attack');
    if (!n) {
      pose(p, duo([0.9, 0.5], [0.9, -0.5], 0, -0.1), 22);
      yield* w(p, 0.17);
      p.lunge(8);
      pose(p, duo([-2, 0.1], [-2, -0.1], 0, 0.15), 38);
      swing(p, { dmg: 28, arc: 2, r: 3.5, r0: 0.8, dir: 1, roll: 1.2, kb: 9, heavy: true, pc: 1.1, d: 0.3, p: 0.75 });
      toll(p.x + S(p.yaw) * 2.4, p.z + K(p.yaw) * 2.4, 1.8, c, 1.35, 0.35);
      yield* w(p, 0.24);
    } else {
      pose(p, duo([-3, 0.3], [-3, -0.3], 0, -0.25), 22);
      yield* w(p, 0.2);
      p.lunge(7);
      pose(p, duo([-0.9, 0.1], [-0.9, -0.1], 0, 0.65), 48);
      yield* w(p, 0.04);
      const x = p.x + S(p.yaw) * 2;
      const z = p.z + K(p.yaw) * 2;
      const R = 2.6 * (1 + p.st.reach);
      toll(x, z, R + 0.8, c, 0.9);
      fx.shake(0.4);
      hitCircle(x, z, R, 48, 'attack', { heavy: true, kb: 13, pc: 1.6, stag: 0.4 });
      yield* w(p, 0.33);
    }
    trail(p);
  },

  /** it sinks where he drops it, and takes the water with it */
  *special(p) {
    face(p);
    pose(p, duo([-0.4, 0.5], [0.8, -0.6], -0.8), 30);
    yield* w(p, 0.12);
    pose(p, duo([-0.4, 0.5], [-1.6, 0], 0.6), 40);
    audio.play('throw', { v: 0.8, p: 0.6 });
    const t = p.aimPoint(6.5);
    const c = col(p, 'special');
    const two = T(p).has('twinb');
    for (const q of two ? [-1, 1] : [0]) {
      const x = t.x + K(p.yaw) * 1.7 * q;
      const z = t.z - S(p.yaw) * 1.7 * q;
      fx.bolt(p.x, 1.4, p.z, x, 1.2, z, C.gold, 0.2, 0.3, 3);
      hazard({
        own: 0,
        hide: true,
        x,
        z,
        r: 2.6,
        delay: 0.42 + (q > 0 ? 0.16 : 0),
        dmg: two ? 38 : 52,
        src: 'special',
        c,
        o: { heavy: true, kb: 9, pc: 1.2 },

        draw: (h, k) => {
          draw(h.x, h.z, 4.4, 42 * G.dt);
          fx.rune(h.x, h.z, 4.2 * (1 - k * 0.5), c, 0.8, 1, -5);
          fx.orb(h.x, 0.9, h.z, 0.9, c, 1.4);
          fx.circ(h.x, h.z, 2.6, c, 0.6, k);
        },

        fn: (h) => {
          toll(h.x, h.z, 3, c, 1.05);
          fx.boom(h.x, h.z, 2.4, c, 0.5);
        },
      });
    }
    yield* w(p, 0.24);
  },

  /** the hour, struck on everybody nearby */
  *omAttack(p) {
    const n = T(p).has('orbit') ? 8 : 5;
    const c = col(p, 'attack');
    p.free = 0.5;
    for (let i = 0; i < n; i++) {
      const R = 2.6 + Math.min(i, 5) * 0.55;
      const last = i === n - 1;
      pose(p, i % 2 ? duo([-1.4, 1.2], [-0.5, -0.4], 0.8) : duo([-0.5, 0.4], [-1.4, -1.2], -0.8), 34);
      toll(p.x, p.z, R + 0.4, c, last ? 0.7 : 1.2 - (i % 2) * 0.15);
      fx.shake(last ? 0.5 : 0.2);
      hitCircle(p.x, p.z, R, last ? 58 : 38, 'attack', { om: 1, heavy: last, kb: last ? 15 : 5, pc: 1, stag: 0.35 });
      yield* w(p, last ? 0.24 : 0.23);
    }
    p.free = 0;
  },

  /** the big one, from the tower that is not there any more */
  *omSpecial(p) {
    face(p);
    pose(p, duo([-2.8, 0.2], [-2.8, -0.2], 0, -0.2), 32);
    const t = p.aimPoint(9);
    const c = col(p, 'special');
    const R = T(p).has('pillar') ? 4.8 : 3.4;
    const BRONZE = [0.5, 0.36, 0.16];
    audio.play('charge', { x: t.x, z: t.z, v: 0.4, p: 0.6 });
    hazard({
      own: 0,
      hide: true,
      x: t.x,
      z: t.z,
      r: R,
      delay: 0.55,
      dmg: 138,
      src: 'special',
      c,
      o: { om: 1, heavy: true, kb: 14, pc: 2.2, stag: 0.6 },

      draw: (h, k) => {
        const y = 9 * (1 - k * k * k) + 0.2;
        fx.circ(h.x, h.z, R, c, 0.85, k);
        // the bell: a crown, a waist, a lip
        fx.beam(h.x, y + 1.9, h.z, h.x, y + 1.1, h.z, 1, BRONZE, 1);
        fx.beam(h.x, y + 1.2, h.z, h.x, y + 0.35, h.z, 1.7, BRONZE, 1);
        fx.beam(h.x, y + 0.4, h.z, h.x, y, h.z, 2.5, C.gold, 0.9);
        fx.glow(h.x, y + 1, h.z, 2.4, c, 0.5);
      },

      fn: (h) => {
        toll(h.x, h.z, R + 1, c, 0.55, 1);
        fx.boom(h.x, h.z, R, c, 1.1);
        fx.shards(h.x, h.z, 12, { r: R * 0.8, h: 1.7, w: 0.35, c, d: 0.6, lean: 0.8 });
        fx.shake(0.75);
        eachIn(h.x, h.z, R, (e) => stun(e, 1));
        zone({
          x: h.x,
          z: h.z,
          r: R,
          own: 0,
          dur: 2.4,
          every: 0.4,
          dmg: 7,
          c,

          draw: (z, k, a) => {
            fx.pool(z.x, z.z, R * 1.3, c, 0.6 * a);
            fx.rune(z.x, z.z, R, c, 0.5 * a, 1, -1);
            for (const e of G.enemies) if (alive(e) && gap(e, z.x, z.z) < R) e.snare = 0.15;
          },
        });
      },
    });
    yield* w(p, 0.36);
  },

  *dashAttack(p) {
    p.lunge(8);
    pose(p, duo([0.9, 0.3], [0.9, -0.3], 0, 0), 50);
    yield* w(p, 0.06);
    pose(p, duo([-2.2, 0.2], [-2.2, -0.2], 0, 0.1), 44);
    const c = col(p, 'attack');
    swing(p, { dmg: 40, arc: 2.6, r: 3.7, r0: 0.9, roll: 1.2, kb: 19, heavy: true, pc: 1.2, d: 0.3, p: 0.7 });
    toll(p.x + S(p.yaw) * 2, p.z + K(p.yaw) * 2, 2.4, c, 1.2, 0.4);
    yield* w(p, 0.25);
  },
};

export default { incense, drown };
