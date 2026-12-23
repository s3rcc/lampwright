// Maren's other two staffs. The Moonlit Taper reaps slowly and pulls the dark in; the Storm Coil jabs, and jumps.
import { G } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { TAU } from '../../../core/utils.js';
import { C, hitCircle, hazard, zone } from '../../combat.js';
import { T, w, col, face, swing, bolt, pose, both, stab, chain } from '../../kit.js';

const S = Math.sin;
const K = Math.cos;

/** a moon the size of a cart comes down where it was told to */
const moonfall = (p, x, z, R, dmg, wait) => {
  const c = col(p, 'special');
  hazard({
    own: 0,
    hide: true,
    x,
    z,
    r: R,
    delay: wait,
    dmg,
    src: 'special',
    c,
    o: { heavy: true, kb: 5, pc: 1 },

    draw: (h, k) => {
      const y = 0.6 + 7 * (1 - k * k);
      fx.circ(h.x, h.z, R, c, 0.7, k);
      fx.orb(h.x, y, h.z, R * 0.55, c, 1.4);
      fx.streak(h.x, y + 0.8, h.z, 0, 1.6, 0, R * 0.3, c, 0.8);
    },

    fn: (h) => {
      fx.boom(h.x, h.z, R, c, 0.7);
      audio.play('boom', { x: h.x, z: h.z, v: 0.6, p: 0.85 });
      if (T(p).has('wideorb')) zone({ x: h.x, z: h.z, r: R * 0.8, dur: 2.5, every: 0.4, own: 0, dmg: 7, c });
    },
  });
};

const moon = {
  rate: [4, 2, 4, 4],
  combo: 2,
  range: 3.5,

  /** out, and back again: the second reap drags them in and lets the crescent go */
  *attack(p, n) {
    face(p);
    const s = n ? 1 : -1;
    pose(p, both(-1.45 * s, -1.25, 1.1, 0.02), 17);
    yield* w(p, 0.14);
    p.lunge(n ? 3 : 7);
    pose(p, both(1.45 * s, -1.42, 1.45, 0.24), 30);
    swing(p, {
      dmg: n ? 38 : 34,
      arc: n && p.st.f_ring ? TAU : 3,
      r: 3.5,
      r0: 1,
      dir: s,
      kb: n ? -7 : 5,
      heavy: !!n,
      pc: 1.2,
      d: 0.32,
      p: 0.8,
      snd: n ? 'swing2' : 'swing1',
    });
    if (n) {
      this.sickle(p, 24);
      this.loose(p);
    }
    yield* w(p, n ? 0.3 : 0.2);
  },

  sickle(p, dmg) {
    for (const off of T(p).has('split') ? [-0.35, 0, 0.35] : [0]) {
      bolt(p, { off, sp: 15, dmg, r: 0.9, size: 0.85, style: 'wave', life: 0.5, pierce: 9, pc: 0.5, kb: 3 });
    }
  },

  *special(p) {
    face(p);
    pose(p, both(0, -2.9, 0.4, -0.2), 30);
    const t = p.aimPoint(8);
    yield* w(p, 0.13);
    pose(p, both(0.1, -1.0, 1.3, 0.4), 36);
    audio.play('throw', { v: 0.5, p: 0.7 });
    moonfall(p, t.x, t.z, T(p).has('wideorb') ? 3.3 : 2.3, 54, 0.32);
    if (T(p).has('orbs3')) {
      for (const q of [-1, 1]) {
        moonfall(p, t.x + K(p.yaw) * 2.6 * q, t.z - S(p.yaw) * 2.6 * q, 1.4, 18, 0.46);
      }
    }
    yield* w(p, 0.24);
  },

  /** thrown like a sickle, and it comes home like one */
  *omAttack(p) {
    face(p);
    pose(p, both(1.4, -1.45, 1.5, 0.2), 44);
    const c = col(p, 'attack');
    audio.play('beam', { v: 0.5, p: 0.7 });
    audio.play('heavy', { v: 0.7, p: 0.9 });
    fx.shake(0.35);
    for (const off of T(p).has('twinbeam') ? [-0.4, 0, 0.4] : [0]) {
      const m = off ? 0.55 : 1;
      bolt(p, {
        off,
        sp: 25,
        acc: -50,
        minSp: -99,
        ret: 0.52,
        back: 110,
        life: 1.7,
        dmg: 56 * m,
        r: 1.5,
        size: 1.2 * m,
        style: 'none',
        pierce: 99,
        kb: 6,
        om: 1,
        pc: 1.2,
        soft: false,
        lit: 1,
        wall: false,

        draw: (q) => {
          const a = q.t * 17;
          fx.slash({ x: q.x, z: q.z, ang: a, arc: 3.4, r0: 0.7 * m, r1: 1.9 * m, c, d: 0.09, dir: 1, a: 1.2 });
          fx.ring(q.x, q.z, 1.6 * m, c, 0.5, 0.12);
        },
      });
    }
    yield* w(p, 0.32);
  },

  /** a pillar of moonlight that walks where she looks */
  *omSpecial(p) {
    face(p);
    pose(p, both(0, -2.9, 0.4, -0.25), 32);
    const c = col(p, 'special');
    const R = T(p).has('wideorb') ? 2.9 : 2;
    const t = p.aimPoint(9);
    audio.play('beam', { v: 0.7, p: 0.8 });
    fx.shake(0.3);
    zone({
      x: t.x,
      z: t.z,
      r: R,
      own: 0,
      dur: 1.9,
      every: 0.17,

      move: (z, dt) => {
        const q = p.aimPoint(10);
        const dx = q.x - z.x;
        const dz = q.z - z.z;
        const d = Math.hypot(dx, dz) || 1;
        const v = Math.min(d, 8 * dt);
        z.x += (dx / d) * v;
        z.z += (dz / d) * v;
      },

      draw: (z, k, a) => {
        fx.beam(z.x, 0, z.z, z.x, 9, z.z, R * 1.7, c, 0.5 * a);
        fx.beam(z.x, 0, z.z, z.x, 9, z.z, R * 0.6, C.white, 0.55 * a);
        fx.ring(z.x, z.z, R, c, a, 0.1);
        fx.pool(z.x, z.z, R * 1.5, c, 0.7 * a);
        fx.lamp(z.x, 1.8, z.z, c, R * 3, 2 * a);
        fx.burst({ n: 1, x: z.x, z: z.z, y: 0.1, rad: R * 0.8, c, sp: 0.5, up: 5, grav: -1, life: 0.6, size: 0.1 });
      },

      tick: (z) => {
        hitCircle(z.x, z.z, R, 13, 'special', { om: 1, soft: true, pc: 0.35, kb: 0, stag: 0.12 });
        audio.play('hit2', { x: z.x, z: z.z, v: 0.2, p: 1.4 });
      },
    });
    yield* w(p, 0.34);
  },

  *dashAttack(p) {
    p.lunge(5);
    pose(p, both(-1.2, -1.3, 1.2, 0.1), 50);
    yield* w(p, 0.04);
    pose(p, both(1.3, -1.8, 1.4, 0), 44);
    swing(p, { dmg: 32, arc: TAU, r: 3, r0: 1.1, kb: 6, heavy: true, pc: 1.1, d: 0.3, p: 0.9, snd: 'swing2' });
    fx.wave(p.x, p.z, 3, col(p, 'attack'), 0.3);
    yield* w(p, 0.2);
  },
};

const coil = {
  rate: [2, 5, 4, 3],
  combo: 4,
  range: 3.4,

  /** three quick jabs that each let a spark go, then the whole charge into the ground */
  *attack(p, n) {
    face(p);
    if (n < 3) {
      const s = n % 2 ? 1 : -1;
      p.lunge(4);
      pose(p, both(-0.55 * s, -1.0, 0.95, 0), 50);
      yield* w(p, 0.045);
      pose(p, both(0.35 * s, -1.55, 1.55, 0.32), 60);
      stab(p, { len: 3.2, dmg: 16, pc: 0.6, kb: 2, p: 1.25 + n * 0.08, stag: 0.14 });
      this.zap(p, 0.5);
      yield* w(p, 0.125);
      return;
    }
    pose(p, both(0, -2.9, 0.4, -0.25), 32);
    yield* w(p, 0.13);
    pose(p, both(0, -0.9, 1.3, 0.55), 46);
    p.lunge(5);
    yield* w(p, 0.03);
    const c = col(p, 'attack');
    const f = p.st.f_ring ? 0 : 1.7;
    const x = p.x + S(p.yaw) * f;
    const z = p.z + K(p.yaw) * f;
    const R = p.st.f_ring ? 3.3 : 2.2;
    fx.bolt(x, 7, z, x, 0, z, c, 0.2, 0.9);
    fx.px('strike', x, 0.05, z, c, 0.036);
    fx.wave(x, z, R, c, 0.28);
    audio.play('zap', { v: 0.7, p: 0.8 });
    hitCircle(x, z, R, 30, 'attack', { heavy: true, kb: 8, pc: 1.2 });
    chain(p, x, z, T(p).has('split') ? 6 : 3, 18);
    this.loose(p);
    yield* w(p, 0.26);
  },

  /** o: k (size and strength), off */
  ball(p, k, off = 0) {
    const c = col(p, 'special');
    const big = T(p).has('wideorb');
    const a = p.yaw + off;
    zone({
      x: p.x + S(a) * 1.2,
      z: p.z + K(a) * 1.2,
      r: 0.6,
      own: 0,
      dur: 1.5,
      every: 0.28,

      move: (z, dt) => {
        z.x += S(a) * 5 * dt;
        z.z += K(a) * 5 * dt;
        G.arena.collide(z, 0.5);
      },

      draw: (z, q, al) => {
        fx.orb(z.x, 1.1, z.z, (0.85 + S(z.t * 30) * 0.12) * k, c, 1.5 * al);
        fx.pool(z.x, z.z, 2.6 * k, c, 0.5 * al);
        fx.lamp(z.x, 1.3, z.z, c, 5, 1.5 * al);
        const r = z.t * 21;
        fx.streak(z.x, 1.1, z.z, S(r) * 0.7 * k, 0.3, K(r) * 0.7 * k, 0.14, C.white, al, 7);
      },

      tick: (z) => chain(p, z.x, z.z, big ? 3 : 2, 13 * k, { src: 'special', range: 3.4 }),

      end: (z) => {
        const R = (big ? 2.6 : 1.6) * k;
        fx.boom(z.x, z.z, R, c, 0.5);
        hitCircle(z.x, z.z, R, 18 * k, 'special', { kb: 6, pc: 0.5 });
        if (big) zone({ x: z.x, z: z.z, r: R * 0.8, dur: 2.5, every: 0.4, own: 0, dmg: 7, c });
      },
    });
  },

  *special(p) {
    face(p);
    pose(p, both(-0.5, -1.6, 0.8, -0.1), 34);
    yield* w(p, 0.12);
    pose(p, both(0.2, -1.5, 1.5, 0.3), 40);
    audio.play('zap', { v: 0.5, p: 0.7 });
    this.ball(p, 1);
    if (T(p).has('orbs3')) for (const o of [-0.5, 0.5]) this.ball(p, 0.55, o);
    yield* w(p, 0.24);
  },

  /** the same lightning, sent out again before it has gone */
  *omAttack(p) {
    face(p);
    pose(p, both(0.1, -1.55, 1.55, 0.25), 44);
    const c = col(p, 'attack');
    const n = T(p).has('twinbeam') ? 5 : 3;
    fx.shake(0.4);
    p.lunge(-5);
    for (let i = 0; i < n; i++) {
      face(p);
      const x = p.x + S(p.yaw) * 1.5;
      const z = p.z + K(p.yaw) * 1.5;
      audio.play('zap', { v: 0.8, p: 0.75 + i * 0.1 });
      if (!chain(p, x, z, 7, 36, { om: 1, range: i ? 6.5 : 7.5, pc: 0.7 })) {
        for (const o of [-0.25, 0, 0.25]) {
          fx.bolt(x, 1.2, z, x + S(p.yaw + o) * 6, 0.4, z + K(p.yaw + o) * 6, c, 0.2, 0.5);
        }
      }
      yield* w(p, 0.11);
    }
    yield* w(p, 0.14);
  },

  /** a mast in the ground, and weather around it */
  *omSpecial(p) {
    face(p);
    pose(p, both(0, -0.9, 1.3, 0.6), 40);
    const c = col(p, 'special');
    const big = T(p).has('wideorb');
    const R = big ? 6 : 4.4;
    const t = p.aimPoint(5);
    audio.play('slam', { v: 0.6, p: 1.3 });
    fx.px('strike', t.x, 0.05, t.z, c, 0.04);
    fx.shake(0.35);
    zone({
      x: t.x,
      z: t.z,
      r: R,
      own: 0,
      dur: 3.3,
      every: 0.28,

      draw: (z, k, a) => {
        fx.beam(z.x, 0, z.z, z.x, 2.7, z.z, 0.16, [0.7, 0.42, 0.2], a);
        for (const y of [1.1, 1.6, 2.1]) fx.glow(z.x, y, z.z, 0.5, c, 0.8 * a);
        fx.orb(z.x, 2.8, z.z, 0.6, c, 1.5 * a);
        fx.ring(z.x, z.z, R, c, 0.55 * a, 0.05);
        fx.lamp(z.x, 2.6, z.z, c, R * 2, (1.2 + S(z.t * 40) * 0.4) * a);
      },

      tick: (z) => chain(p, z.x, z.z, big ? 4 : 2, 18, { src: 'special', om: 1, range: R, pc: 0.4 }),
      end: (z) => fx.wave(z.x, z.z, R, c, 0.4),
    });
    yield* w(p, 0.3);
  },

  /** everything between where the step began and where it ended is on the wire */
  *dashAttack(p) {
    p.lunge(6);
    pose(p, both(0.15, -1.55, 1.55, 0.5), 54);
    const c = col(p, 'attack');
    const back = 5;
    fx.bolt(p.x - S(p.yaw) * back, 0.4, p.z - K(p.yaw) * back, p.x, 1.2, p.z, c, 0.3, 0.9);
    stab(p, { len: 2.6, back, wide: 1.1, dmg: 32, kb: 5, pc: 1, p: 1.4 });
    audio.play('zap', { v: 0.6 });
    yield* w(p, 0.18);
  },
};

export default { moon, coil };
