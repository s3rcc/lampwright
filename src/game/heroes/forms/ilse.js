// Ilse's other two bows. Hart Hunter is patient: heavy arrows, snares and thorns. Hailstring never stops talking.
import { G } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { rand, TAU, hypot, angOf } from '../../../core/utils.js';
import { C } from '../../combat/colors.js';
import { hitCircle } from '../../combat/blows.js';
import { CHARGES } from '../../combat/charges.js';
import { hazard, zone } from '../../combat/hazards.js';
import { nearest, alive, gap } from '../../combat/space.js';
import { status } from '../../combat/status.js';
import { shoot } from '../../combat/projectiles.js';
import { T, w, ready, col, face, bolt, pose, stun } from '../../kit.js';
import { DEEP, flash, shot } from './ink.js';

const S = Math.sin;
const K = Math.cos;
const { wood: WOOD, ice: ICE } = DEEP;
const BRIER = [0.3, 0.36, 0.13];
const EARTH = [0.36, 0.3, 0.2];
const CLOUD = [0.32, 0.42, 0.58];

/** thorns out of the ground */
const bramble = (x, z, size) => fx.art('thorns', x, 0, z, BRIER, size, 0, WOOD, rand() < 0.5, rand(0.8, 1.1));

const hunter = {
  rate: [5, 2, 5, 2],
  combo: 2,
  charges: CHARGES,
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
    yield* ready(p);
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
        style: 'none',
        draw: shot('arrow', n ? 1.35 : 1.1, { deep: WOOD }),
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
      fx.art('quake', z.x, 0, z.z, EARTH, R, z.x, WOOD);
      bramble(z.x, z.z, R * 0.85);
      flash(z.x, z.z, c, R);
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
          style: 'none',
          draw: shot('arrow', 0.6, { deep: WOOD }),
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
          fx.ring(z.x, z.z, R, c, 0.3 * a, 0.04);
          fx.ring(z.x, z.z, 0.35, c, 0.9 * a, 0.12);
          fx.show('brier', z.x, 0.05, z.z, BRIER, 0.95, 0, z.t, a, WOOD);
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
    fx.art('shove', p.x, 1, p.z, c, 3.2, p.yaw, WOOD);
    flash(p.x + S(p.yaw), p.z + K(p.yaw), c, 2);
    let back = false;
    bolt(p, {
      sp: 34,
      dmg: 62,
      r: 0.65,
      size: 1.05,
      style: 'none',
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
        fx.show('arrow', q.x, q.y, q.z, c, 2, q.ang, q.t, 1, WOOD);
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
    fx.art('quake', t.x, 0, t.z, EARTH, R, 0, WOOD);
    for (let i = 0; i < 6; i++) bramble(t.x + S(i * 1.05) * R * 0.6, t.z + K(i * 1.05) * R * 0.6, 1.2);
    zone({
      x: t.x,
      z: t.z,
      r: R,
      own: 0,
      dur: D,
      every: 0.25,

      draw: (z, k, a) => {
        fx.show('brier', z.x, 0.05, z.z, BRIER, R, 0, z.t, a, WOOD);
        fx.show('brier', z.x, 0.05, z.z, BRIER, R * 0.52, 1, z.t, a, WOOD, 1);
        fx.ring(z.x, z.z, R * 1.04, c, 0.45 * a, 0.05);
        for (const e of G.enemies) if (alive(e) && gap(e, z.x, z.z) < R) e.snare = 0.2;
      },

      tick: (z) => {
        bramble(z.x + rand(-2.4, 2.4), z.z + rand(-2.4, 2.4), rand(0.9, 1.3));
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
        style: 'none',
        draw: shot('arrow', 1.6, { deep: WOOD }),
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
  charges: CHARGES,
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
        style: 'none',
        draw: shot('shard', last ? 0.95 : 0.75, { deep: ICE }),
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
            fx.art('frost', h.x, 0, h.z, c, 1.05, i + j * 2, ICE, 0, 0.6);
            fx.shards(h.x, h.z, 3, { r: 0.3, h: 1.2 + i * 0.2, w: 0.22, c, d: 0.55, lean: 0.3 });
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
      fx.art('frost', q.x, 0, q.z, C.frost, 2.8, q.ang, ICE);
      fx.shards(q.x, q.z, 6, { r: 0.7, h: 1.6, w: 0.26, c: C.frost, d: 0.7, lean: 0.6 });
      flash(q.x, q.z, C.frost, 2.6);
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
          style: 'none',
          draw: shot('shard', 0.7, { deep: ICE }),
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
      style: 'none',
      draw: shot('shard', 1.7, { deep: ICE }),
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
    const fall = []; // [x, z, how far down]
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
        fx.pool(z.x, z.z, R * 1.3, c, 0.35 * a);
        fx.show('gale', z.x, 0, z.z, c, R * 1.04, 0, z.t, a, ICE);
        fx.show('gale', z.x, 1.6, z.z, c, R * 0.7, 2, z.t * 1.3, a * 0.9, ICE);
        for (let i = 0; i < 3; i++) {
          const q = z.t * 0.8 + (i / 3) * TAU;
          fx.show('puff', z.x + S(q) * 1.1, 4.1, z.z + K(q) * 1.1, CLOUD, 1.7, 0, 0.3 + (i & 1) * 0.08, a, ICE, i & 1);
        }
        for (let i = fall.length - 1; i >= 0; i--) {
          const f = fall[i];
          f[2] += G.dt / 0.17;
          if (f[2] < 1) {
            fx.show('icicle', f[0], 4.4 * (1 - f[2]) + 0.1, f[1], c, 0.24, 0, z.t, 1, ICE);
          } else {
            fx.art('frost', f[0], 0, f[1], c, 0.95, f[0], ICE, 0, 0.5);
            fall.splice(i, 1);
          }
        }
      },

      tick: (z) => {
        const q = rand(TAU);
        const d = Math.sqrt(rand()) * R * 0.8;
        const x = z.x + S(q) * d;
        const y = z.z + K(q) * d;
        fall.push([x, y, 0]);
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
    fx.art('frost', x, 0, z, C.frost, 2.6, p.yaw, ICE);
    fx.shards(x, z, 5, { r: 0.9, h: 1, w: 0.22, c: C.frost, d: 0.6, lean: 0.5 });
    flash(x, z, C.frost, 2.5);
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
        style: 'none',
        draw: shot('shard', 0.85, { deep: ICE }),
        life: 0.45,
        kb: 3,
        pc: 0.4,
      });
    }
    yield* w(p, 0.19);
  },
};

export default { hunter, hail };
