// Ilse's other two bows. Hart Hunter is patient: heavy arrows, snares and thorns. Hailstring never stops talking.
import { G } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { rand, TAU, hypot, angOf } from '../../../core/utils.js';
import { C, hitCircle, hazard, zone, nearest, alive, gap, status, shoot } from '../../combat.js';
import { T, w, col, face, bolt, pose, stun } from '../../kit.js';

const S = Math.sin;
const K = Math.cos;
const TWIG = [0.2, 0.3, 0.12];

const hunter = {
  rate: [5, 2, 5, 2],
  combo: 2,
  range: 7,

  /** one breath, one arrow. The second one marks what it hits */
  *attack(p, n) {
    face(p);
    pose(p, this.draw, 26);
    let k = 0;
    const hold = n ? 0.22 : 0.16;
    while (k < hold) {
      k += G.dt * p.aspd;
      p.yaw = p.aim;
      fx.line(p.x, p.z, p.yaw, 9, 0.05 + 0.1 * (1 - k / hold), col(p, 'attack'), 0.35, 1);
      yield;
    }
    pose(p, this.loose, 46);
    audio.play('arrow', { v: 0.75, p: n ? 0.72 : 0.82 });
    p.lunge(-3);
    const two = T(p).has('double');
    for (const off of two ? [-0.06, 0.06] : [0]) {
      bolt(p, {
        off,
        sp: 42,
        dmg: (n ? 44 : 31) * (two ? 0.75 : 1),
        r: 0.36,
        size: n ? 0.85 : 0.7,
        style: 'streak',
        life: 0.62,
        pierce: 1 + (T(p).has('pierceA') ? 2 : 0),
        home: p.critB ? 5 : 0,
        boom: n && T(p).has('blastA') ? 1.9 : 0,
        kb: n ? 11 : 7,
        pc: 1.3,
        soft: false,
        snd: 'hitH',
        onHit: n ? (e) => status.mark(e, 2.5) : null,
      });
    }
    yield* w(p, n ? 0.3 : 0.2);
  },

  /** something under the leaves */
  *special(p) {
    face(p);
    pose(
      p,
      (r) => {
        this.loose(r);
        r.set('torso', 0.7, -0.4, 0);
        r.set('legL', -1.1, 0.2);
        r.set('shinL', 1.2);
      },
      40,
    );
    yield* w(p, 0.12);
    const t = p.aimPoint(5.5);
    const c = col(p, 'special');
    const R = 1.9;
    const n = 6 + (p.st.f_more || 0);
    audio.play('throw', { v: 0.6, p: 0.9 });
    p.snares = (p.snares || []).filter((z) => !z.gone);
    if (p.snares.length >= 3) p.snares.shift().kill = true;
    const go = (z) => {
      z.kill = z.gone = true;
      fx.shards(z.x, z.z, 10, { r: R * 0.7, h: 1.3, w: 0.16, c: TWIG, d: 1.1, lean: -0.5 });
      fx.wave(z.x, z.z, R, c, 0.25);
      audio.play('block', { x: z.x, z: z.z, v: 0.6, p: 1.3 });
      for (const e of G.enemies) {
        if (alive(e) && !e.ghost && gap(e, z.x, z.z) < R) {
          stun(e, 0.9);
          e.snare = Math.max(e.snare || 0, 1.4);
        }
      }
      hitCircle(z.x, z.z, R, 38, 'special', { heavy: true, kb: 0, pc: 1 });
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        shoot({
          x: z.x + S(a) * 0.5,
          z: z.z + K(a) * 0.5,
          ang: a,
          src: 'special',
          sp: 22,
          dmg: 7,
          r: 0.25,
          size: 0.34,
          style: 'streak',
          life: 0.28,
          pc: 0.2,
          c,
        });
      }
    };
    p.snares.push(
      zone({
        x: t.x,
        z: t.z,
        r: R,
        own: 0,
        dur: 9,
        every: 0.05,

        draw: (z, k, a) => {
          fx.ring(z.x, z.z, 0.75, c, 0.9 * a, 0.16);
          fx.ring(z.x, z.z, R, c, 0.28 * a, 0.04);
          for (let i = 0; i < 6; i++) {
            const q = (i / 6) * TAU;
            fx.streak(
              z.x + S(q) * 0.75,
              0.2,
              z.z + K(q) * 0.75,
              -S(q) * 0.2,
              0.35,
              -K(q) * 0.2,
              0.12,
              C.white,
              0.8 * a,
            );
          }
        },

        tick: (z) => {
          if (z.t > 0.25 && nearest(z.x, z.z, 1)) go(z);
        },

        end: (z) => {
          z.gone = true;
        },
      }),
    );
    yield* w(p, 0.2);
  },

  /** it does not miss, and it is not finished after the first */
  *omAttack(p) {
    face(p);
    pose(p, this.loose, 50);
    audio.play('arrow', { v: 1, p: 0.6 });
    audio.play('beam', { v: 0.35, p: 1.2 });
    p.lunge(-9);
    fx.shake(0.35);
    const c = col(p, 'attack');
    fx.wave(p.x + S(p.yaw), p.z + K(p.yaw), 2, c, 0.25);
    let back = false;
    bolt(p, {
      sp: 34,
      dmg: 62,
      r: 0.65,
      size: 1.05,
      style: 'streak',
      life: 1.3,
      pierce: 99,
      home: 9,
      kb: 5,
      om: 1,
      pc: 1.4,
      crit: 1,
      soft: false,
      lit: 1,
      wall: false,
      snd: 'hitH',

      // when nobody new is near it turns round for those it has already met, once
      draw: (q) => {
        fx.burst({ n: 1, x: q.x, z: q.z, y: 1, c, sp: 0.4, up: 0.6, grav: 0, life: 0.35, size: 0.14, kind: 0 });
        if (!back && q.seen.size && q.t > 0.3 && !nearest(q.x, q.z, 9, q.seen)) {
          back = true;
          q.seen.clear();
        }
      },
    });
    yield* w(p, 0.3);
  },

  /** the wood remembers who it belongs to */
  *omSpecial(p) {
    const t = p.aimPoint(9);
    pose(p, this.loose, 40);
    const c = col(p, 'special');
    const D = T(p).has('storm') ? 5 : 2.5;
    const R = 3.7;
    audio.play('arrow', { v: 0.9, p: 0.7 });
    audio.play('slam', { x: t.x, z: t.z, v: 0.5, p: 1.3 });
    fx.shards(t.x, t.z, 16, { r: R * 0.9, h: 1.7, w: 0.2, c: TWIG, d: D, lean: -0.6, fill: 1 });
    fx.wave(t.x, t.z, R, c, 0.35);
    zone({
      x: t.x,
      z: t.z,
      r: R,
      own: 0,
      dur: D,
      every: 0.25,

      draw: (z, k, a) => {
        fx.rune(z.x, z.z, R, c, 0.75 * a, 1, -0.4);
        fx.ring(z.x, z.z, R, c, 0.7 * a, 0.07);
        for (const e of G.enemies) if (alive(e) && gap(e, z.x, z.z) < R) e.snare = 0.2;
      },

      tick: (z) => {
        fx.shards(z.x + rand(-2, 2), z.z + rand(-2, 2), 1, { r: 0.1, h: 1.4, w: 0.2, c: TWIG, d: 0.6, lean: 0.4 });
        hitCircle(z.x, z.z, R, 19, 'special', { om: 1, pc: 0.4, soft: true, kb: 0, stag: 0.1 });
      },
    });
    yield* w(p, 0.3);
  },

  /** from the air, point-blank */
  *dashAttack(p) {
    p.hop = Math.max(p.hop, 0.2);
    pose(p, this.loose, 60);
    yield* w(p, 0.04);
    face(p);
    audio.play('arrow', { v: 1, p: 0.8 });
    p.lunge(-6);
    const two = T(p).has('spring');
    for (const off of two ? [-0.16, 0, 0.16] : [0]) {
      bolt(p, {
        off,
        y: 1.3,
        sp: 40,
        dmg: two ? 30 : 48,
        r: 0.5,
        size: 0.95,
        style: 'streak',
        life: 0.4,
        pierce: 2,
        kb: 16,
        pc: 1.1,
        soft: false,
        snd: 'hitH',
      });
    }
    yield* w(p, 0.22);
  },
};

const hail = {
  rate: [2, 5, 4, 3],
  combo: 5,
  range: 6.5,

  /** four flicks of the wrist while she walks, then a handful of ice */
  *attack(p, n) {
    face(p);
    p.free = 0.55;
    const last = n === 4;
    pose(p, this.draw, 60);
    yield* w(p, last ? 0.12 : 0.045);
    face(p);
    pose(p, this.loose, 64);
    audio.play('arrow', { v: 0.45, p: last ? 1 : 1.25 + n * 0.06 });
    const two = T(p).has('double');
    const l = last ? [-0.17, 0, 0.17] : two ? [-0.05, 0.05] : [(n % 2 ? 1 : -1) * 0.02];
    for (const off of l) {
      bolt(p, {
        off,
        sp: 32,
        dmg: (last ? 13 : 13.5) * (two ? (last ? 1.35 : 0.75) : 1),
        r: 0.28,
        size: last ? 0.5 : 0.38,
        style: last ? 'blade' : 'streak',
        life: 0.55,
        pierce: T(p).has('pierceA') ? 2 : 0,
        home: p.critB ? 5 : 0,
        boom: last && !off && T(p).has('blastA') ? 1.8 : 0,
        kb: 2,
        pc: 0.5,
        soft: !last,
        onHit: last ? (e) => p.chillHit(e, 1) : null,
      });
    }
    yield* w(p, last ? 0.22 : 0.115);
  },

  /** ice comes up out of the floor, each row wider than the last */
  *special(p) {
    face(p);
    pose(p, this.draw, 40);
    yield* w(p, 0.1);
    pose(p, this.loose, 48);
    p.lunge(-6);
    audio.play('ice', { v: 0.6, p: 1.3 });
    const c = col(p, 'special');
    const a = p.yaw;
    const x = p.x;
    const z = p.z;
    const rows = 3 + Math.ceil((p.st.f_more || 0) / 4);
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j <= i; j++) {
        const q = a + (i ? (j / i - 0.5) * 0.8 : 0);
        const d = 1.5 + i * 1.45;
        hazard({
          own: 0,
          hide: true,
          x: x + S(q) * d,
          z: z + K(q) * d,
          r: 0.95,
          delay: 0.03 + i * 0.07,
          dmg: 32,
          src: 'special',
          c,
          o: { kb: 4, pc: 0.6, soft: true, stag: 0.3 },

          fn: (h) => {
            fx.shards(h.x, h.z, 4, { r: 0.4, h: 1.3 + i * 0.2, w: 0.24, c, d: 0.6, lean: 0.3 });
            fx.burst({ n: 4, x: h.x, z: h.z, y: 0.4, c, sp: 4, up: 4, life: 0.35 });
            for (const e of G.enemies) if (alive(e) && gap(e, h.x, h.z) < 0.95) p.chillHit(e, 1);
          },
        });
      }
    }
    yield* w(p, 0.24);
  },

  /** one arrow on the way out, a dozen on arrival */
  *omAttack(p) {
    face(p);
    pose(p, this.loose, 50);
    audio.play('arrow', { v: 1, p: 0.85 });
    p.lunge(-8);
    fx.shake(0.3);
    const c = col(p, 'attack');
    const burst = (q) => {
      audio.play('ice', { x: q.x, z: q.z, v: 0.8 });
      fx.boom(q.x, q.z, 2.6, C.frost, 0.7);
      fx.shards(q.x, q.z, 9, { r: 1, h: 1.6, w: 0.26, c: C.frost, d: 0.7, lean: 0.6 });
      for (const e of G.enemies) if (alive(e) && gap(e, q.x, q.z) < 2.6) p.chillHit(e, 3);
      hitCircle(q.x, q.z, 2.6, 58, 'attack', { om: 1, heavy: true, kb: 5, pc: 1.2 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        shoot({
          x: q.x,
          z: q.z,
          ang: a,
          sp: 24,
          dmg: 15,
          r: 0.3,
          size: 0.46,
          style: 'blade',
          life: 0.36,
          pierce: 1,
          kb: 2,
          om: 1,
          pc: 0.3,
          c,
        });
      }
    };
    bolt(p, {
      sp: 40,
      dmg: 44,
      r: 0.5,
      size: 1,
      style: 'streak',
      life: 0.45,
      kb: 4,
      om: 1,
      pc: 1,
      soft: false,
      lit: 1,
      onEnd: burst,
    });
    yield* w(p, 0.3);
  },

  /** her own bad weather. It goes looking */
  *omSpecial(p) {
    const t = p.aimPoint(9);
    pose(
      p,
      (r) => {
        this.draw(r);
        r.set('torso', -0.5, -1.1, 0);
      },
      40,
    );
    audio.play('arrow', { v: 0.9, p: 0.75 });
    audio.play('ice', { x: t.x, z: t.z, v: 0.5, p: 0.7 });
    const c = col(p, 'special');
    const R = 2.9;
    zone({
      x: t.x,
      z: t.z,
      r: R,
      own: 0,
      dur: T(p).has('storm') ? 5.2 : 2.6,
      every: 0.2,

      move: (z, dt) => {
        const e = nearest(z.x, z.z, 9);
        if (!e) return;
        const a = angOf(e.x - z.x, e.z - z.z);
        const v = Math.min(hypot(e.x - z.x, e.z - z.z), 4.5 * dt);
        z.x += S(a) * v;
        z.z += K(a) * v;
      },

      draw: (z, k, a) => {
        fx.pool(z.x, z.z, R * 1.3, c, 0.45 * a);
        fx.ring(z.x, z.z, R, c, 0.6 * a, 0.05);
        for (let i = 0; i < 4; i++) {
          const q = z.t * 0.8 + (i / 4) * TAU;
          fx.glow(z.x + S(q) * 1.3, 5.4, z.z + K(q) * 1.3, 2.4, [0.3, 0.4, 0.55], 0.5 * a);
        }
      },

      tick: (z) => {
        const q = rand(TAU);
        const d = Math.sqrt(rand()) * R * 0.8;
        const x = z.x + S(q) * d;
        const y = z.z + K(q) * d;
        fx.bolt(x + 0.4, 5.5, y, x, 0.2, y, c, 0.16, 0.5, 3);
        fx.px('snow', x, 0.1, y, C.frost, 0.022);
        audio.play('hit2', { x, z: y, v: 0.25, p: 1.5 });
        hitCircle(z.x, z.z, R, 14, 'special', { om: 1, pc: 0.35, soft: true, kb: 0, stag: 0.1 });
        for (const e of G.enemies) if (alive(e) && rand() < 0.35 && gap(e, z.x, z.z) < R) p.chillHit(e, 1);
      },
    });
    yield* w(p, 0.3);
  },

  /** where she was, there is winter */
  *dashAttack(p) {
    p.hop = Math.max(p.hop, 0.2);
    pose(p, this.loose, 60);
    const x = p.x - S(p.dashA ?? p.yaw) * 2;
    const z = p.z - K(p.dashA ?? p.yaw) * 2;
    fx.boom(x, z, 2.5, C.frost, 0.5);
    fx.shards(x, z, 8, { r: 1.3, h: 1, w: 0.22, c: C.frost, d: 0.7, lean: 0.5 });
    audio.play('ice', { v: 0.6, p: 1.2 });
    for (const e of G.enemies) if (alive(e) && gap(e, x, z) < 2.5) p.chillHit(e, 2);
    hitCircle(x, z, 2.5, 26, 'attack', { kb: 5, pc: 0.8 });
    yield* w(p, 0.03);
    face(p);
    const n = T(p).has('spring') ? 5 : 3;
    for (let i = 0; i < n; i++) {
      bolt(p, {
        off: (i - (n - 1) / 2) * 0.1,
        y: 1.3,
        sp: 34,
        dmg: 12,
        r: 0.3,
        size: 0.45,
        style: 'blade',
        life: 0.45,
        kb: 3,
        pc: 0.4,
      });
    }
    yield* w(p, 0.19);
  },
};

export default { hunter, hail };
