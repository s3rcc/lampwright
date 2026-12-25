// Bram's other two blades. The Bulwark Edge is a door he carries with him; the Red Harvest brings them close.
import { G } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { TAU } from '../../../core/utils.js';
import { hitArc, hitCircle, heal } from '../../combat/blows.js';
import { CHARGES } from '../../combat/charges.js';
import { eachIn } from '../../combat/space.js';
import { zone } from '../../combat/hazards.js';
import { T, w, ready, col, face, swing, bolt, pose, both, gain, draw, stun, front } from '../../kit.js';
import { settle, SLAB } from '../bram.js';
import { DEEP, cord, flash, shot } from './ink.js';

const S = Math.sin;
const K = Math.cos;
const { gate: GATE, blood: BLOOD } = DEEP;
const EARTH = [0.4, 0.34, 0.32];
const UNDER = [0.09, 0.06, 0.06];
/** the flat of the blade, held up in front of him */
const WALL = both(0.1, -1.15, 0.2, 0.08, 0.35, -1.57);

/** where the shields of light stand: round him at distance d, or in one straight line when there is nobody behind */
const posts = (p, d, half, f) => {
  const n = Math.max(3, Math.round(half * 2.3));
  for (let i = 0; i < n; i++) {
    const q = ((i / (n - 1)) * 2 - 1) * (half - 0.35);
    const a = d > 0.5 ? p.yaw + q / (d + 0.5) : p.yaw;
    if (d > 0.5) f(p.x + S(a) * d, p.z + K(a) * d, a);
    else f(p.x + K(a) * q, p.z - S(a) * q, a);
  }
};
/** a row of shields as wide as it protects: a gate, seen from inside */
const pane = (p, c, d = 1.3, half = 1.3, a = 1) =>
  posts(p, d, half, (x, z, y) => fx.show('gate', x, 0.05, z, c, 0.47, y, G.time, a, GATE));
/** and the same row, going to pieces */
const shatter = (p, c, d, half) => posts(p, d, half, (x, z, y) => fx.art('gatebreak', x, 0.05, z, c, 0.52, y, GATE));

const quake = (p, dmg = 26) => {
  if (!T(p).has('quake')) return;
  for (const off of [-0.5, 0, 0.5]) {
    bolt(p, {
      off,
      sp: 15,
      dmg,
      r: 0.8,
      size: 0.8,
      style: 'none',
      pierce: 9,
      life: 0.55,
      pc: 0.7,
      wall: false,
      draw: shot('crest', 0.95, { deep: UNDER }),
    });
  }
};

const bulwark = {
  rate: [4, 2, 3, 3],
  combo: 4,
  charges: CHARGES,
  range: 2.9,

  /** bash, chop, bash, gate. While he draws back for a bash the blade is a shield */
  *attack(p, n) {
    face(p);
    const c = col(p, 'attack');
    if (n % 2 === 0) {
      pose(p, WALL, 30);
      p.guard = true;
      p.guardHits = 0;
      yield* w(p, 0.13);
      p.guard = false;
      if (p.guardHits) gain(p, 2);
      p.lunge(11);
      pose(p, both(0.35, -1.5, 0.3, 0.4, 0.3, -1.57), 48);
      const x = p.x + S(p.yaw) * 1.5;
      const z = p.z + K(p.yaw) * 1.5;
      shatter(p, c, 1.6, 1.2);
      fx.art('shove', p.x, 0.5, p.z, c, 3.4, p.yaw, GATE);
      flash(x, z, c, 2);
      audio.play('block', { v: 0.5, p: 0.8 });
      hitCircle(x, z, 1.6 * (1 + p.st.reach), 32 + (p.guardHits ? 30 : 0), 'attack', {
        heavy: true,
        kb: 9,
        pc: 1,
        stag: 0.5,
      });
      p.guardHits = 0;
      yield* w(p, 0.2);
      return;
    }
    if (n === 1) {
      pose(p, both(-1.2, -1.2, 1.0, 0.05), 20);
      yield* w(p, 0.14);
      p.lunge(6);
      pose(p, both(1.4, -1.4, 1.45, 0.25), 32);
      swing(p, {
        dmg: 46,
        arc: 2.6,
        r: 3.3,
        r0: 0.7,
        dir: 1,
        kb: 8,
        heavy: true,
        pc: 1.4,
        snd: 'heavy',
        art: 'chop',
        deep: GATE,
        v: 0.7,
      });
      yield* w(p, 0.28);
      return;
    }
    // the gate: a wall that leaves without him
    pose(p, both(0, -2.4, 0.3, -0.3, 0.35, -1.57), 20);
    yield* w(p, 0.22);
    p.lunge(6);
    pose(p, both(0, -1.0, 0.4, 0.5, 0.35, -1.57), 46);
    yield* w(p, 0.04);
    const a = p.yaw;
    audio.play('slam', { v: 0.9, p: 0.9 });
    fx.shake(0.45);
    fx.art('quake', p.x + S(a) * 1.4, 0, p.z + K(a) * 1.4, EARTH, 1.9, a, UNDER);
    front(p.x + S(a), p.z + K(a), {
      a,
      half: 1.9,
      L: 4.6 * (1 + p.st.reach),
      v: 17,
      dmg: 74 * settle(p),
      src: 'attack',
      kb: 19,
      draw: (z, k) => {
        const f = Math.min(1, (1 - k) * 4);
        pane({ x: z.x, z: z.z, yaw: a }, c, 0, 1.9, f);
        fx.lamp(z.x, 1.3, z.z, c, 5, 1.2 * f);
      },
    });
    quake(p);
    yield* w(p, 0.36);
  },

  /** let them come. Then give it all back at once */
  *special(p) {
    face(p);
    p.guard = true;
    p.guardHits = 0;
    const c = col(p, 'special');
    pose(p, WALL, 40);
    yield* ready(p);
    audio.play('block', { v: 0.6, p: 0.7 });
    let k = 0;
    while (k < 0.42) {
      k += G.dt * p.aspd;
      p.yaw = p.aim;
      pane(p, c, 1.2, 1.5, 0.5 + k);
      yield;
    }
    p.guard = false;
    const n = Math.min(3, p.guardHits);
    if (n) gain(p, n * 2);
    pose(p, both(0.3, -1.5, 0.3, 0.45, 0.3, -1.57), 50);
    p.lunge(8);
    const a = p.yaw;
    const L = 4.4 + n * 0.7;
    audio.play('heavy', { v: 0.9, p: 0.8 });
    fx.shake(0.3 + n * 0.1);
    shatter(p, c, 1.4, 1.5);
    fx.art('shove', p.x, 0.6, p.z, c, L, a, GATE);
    if (n) {
      fx.art('shove', p.x, 0.2, p.z, c, L * 0.7, a, GATE, 0, 0.5);
      fx.art('star', p.x + S(a) * 2.4, 1.1, p.z + K(a) * 2.4, c, 1 + n * 0.3, 0, GATE);
    }
    flash(p.x + S(a) * 2, p.z + K(a) * 2, c, 3);
    hitArc(p.x, p.z, a, 1.5, L, 62 + n * 34, 'special', { heavy: true, kb: 15, pc: 1.4, stag: 0.4 });
    yield* w(p, 0.22);
  },

  /** he walks, and so does everything in front of him */
  *omAttack(p) {
    const m = settle(p);
    const more = T(p).has('spin');
    const D = more ? 1.9 : 1.2;
    const c = col(p, 'attack');
    let k = 0;
    let h = 0;
    p.guard = true;
    pose(p, WALL, 40);
    while (k < D) {
      const dt = G.dt;
      k += dt;
      h -= dt * p.aspd;
      p.yaw = p.aim;
      p.kx = S(p.yaw) * 6.4;
      p.kz = K(p.yaw) * 6.4;
      pane(p, c, 1.5, 1.8);
      if (more) draw(p.x + S(p.yaw) * 2, p.z + K(p.yaw) * 2, 6, 22 * dt);
      if (h <= 0) {
        h = 0.16;
        audio.play('heavy', { v: 0.35, p: 1.2 });
        fx.art('shove', p.x, 0.3, p.z, c, 3.3, p.yaw, GATE, 0, 0.26, p);
        hitArc(p.x, p.z, p.yaw, 2.2, 3.1, 23 * m, 'attack', { om: 1, kb: 8, pc: 0.6, soft: true, stag: 0.3 });
      }
      yield;
    }
    p.guard = false;
    p.guardHits = 0;
    pose(p, both(0, -0.9, 1.3, 0.75, 0.3, -1.57), 50);
    const x = p.x + S(p.yaw) * 2;
    const z = p.z + K(p.yaw) * 2;
    shatter(p, c, 1.5, 1.8);
    fx.art('quake', x, 0, z, EARTH, 2.9, p.yaw, UNDER);
    fx.art('rubble', x, 0, z, EARTH, 1.7, 0, UNDER);
    fx.art('star', x, 0.9, z, c, 1.5, 0, GATE);
    flash(x, z, c, 3);
    audio.play('slam', { v: 0.9 });
    fx.shake(0.5);
    hitCircle(x, z, 2.8, 62 * m, 'attack', { om: 1, heavy: true, kb: 18, pc: 1.6 });
    yield* w(p, 0.26);
  },

  /** four walls, all of them his */
  *omSpecial(p) {
    const m = settle(p);
    const c = col(p, 'special');
    pose(p, both(0, -0.8, 0.9, 0.8, 0.3, -1.57), 44);
    yield* w(p, 0.06);
    audio.play('slam', { v: 1, p: 0.8 });
    fx.shake(0.65);
    const x = p.x;
    const z = p.z;
    for (const [r, n, d] of T(p).has('cross')
      ? [
          [2.7, 12, 98],
          [4.8, 18, 60],
        ]
      : [[2.7, 12, 98]]) {
      fx.shards(x, z, n, { r: r + 0.35, h: 1.7, w: 0.5, c: SLAB, d: 1.1, lean: 0.25 });
      fx.art('quake', x, 0, z, EARTH, r + 1, r, UNDER);
      hitCircle(x, z, r + 1, d * m, 'special', { om: 1, heavy: true, kb: 17, pc: 1.8, stag: 0.5 });
    }
    zone({
      x,
      z,
      r: 3,
      own: 0,
      dur: 4,
      every: 0.5,

      draw: (q, k, a) => {
        fx.pool(q.x, q.z, 4, c, 0.3 * a);
        // twelve shields, shoulder to shoulder, walking slowly round
        for (let i = 0; i < 12; i++) {
          const y = (i / 12) * TAU + q.t * 0.25;
          fx.show('gate', q.x + S(y) * 2.75, 0.05, q.z + K(y) * 2.75, c, 0.62, y, q.t + i * 0.05, a, GATE);
        }
        if (Math.hypot(p.x - q.x, p.z - q.z) < 3) p.ward = 0.15;
      },

      tick: (q) => hitCircle(q.x, q.z, 3, 9 * m, 'special', { om: 1, soft: true, kb: 4, pc: 0.2 }),
    });
    yield* w(p, 0.4);
  },

  *dashAttack(p) {
    pose(p, both(0.35, -1.5, 0.3, 0.45, 0.3, -1.57), 60);
    p.lunge(14);
    yield* w(p, 0.05);
    const c = col(p, 'attack');
    const x = p.x + S(p.yaw) * 1.6;
    const z = p.z + K(p.yaw) * 1.6;
    shatter(p, c, 1.6, 1.5);
    fx.art('shove', p.x, 0.5, p.z, c, 4, p.yaw, GATE);
    fx.art('star', x, 1, z, c, 1.2, 0, GATE);
    flash(x, z, c, 2.5);
    audio.play('block', { v: 0.7, p: 0.6 });
    fx.shake(0.3);
    eachIn(x, z, 1.9, (e) => stun(e, 0.8));
    hitCircle(x, z, 1.9, 46, 'attack', { heavy: true, kb: 20, pc: 1.2 });
    yield* w(p, 0.27);
  },
};

const red = {
  rate: [4, 2, 4, 5],
  combo: 3,
  charges: CHARGES,
  range: 3.6,

  /** pull, pull, reap: each one brings them closer to the last */
  *attack(p, n) {
    face(p);
    if (n < 2) {
      const s = n ? 1 : -1;
      pose(p, both(-1.5 * s, -1.3, 1.1, 0.05), 20);
      yield* w(p, 0.13);
      p.lunge(4);
      pose(p, both(1.5 * s, -1.45, 1.5, 0.3), 34);
      swing(p, {
        dmg: n ? 40 : 35,
        arc: 2.7,
        r: 3.9,
        r0: 1.2,
        dir: s,
        kb: -12,
        heavy: true,
        pc: 1.3,
        snd: 'swing1',
        p: 0.75,
        v: 0.7,
        art: 'reap',
        deep: BLOOD,
      });
      yield* w(p, 0.23);
      return;
    }
    pose(p, both(-1.6, -1.2, 1.1, 0), 24);
    yield* w(p, 0.15);
    const m = settle(p);
    pose(p, both(0.3, -1.5, 1.5, 0.12), 44);
    audio.play('heavy', { v: 0.8, p: 1.1 });
    const hit = swing(p, {
      dmg: 64 * m,
      arc: TAU,
      r: 3.7,
      r0: 0.9,
      dir: 1,
      kb: 8,
      heavy: true,
      pc: 1.8,
      art: 'reapround',
      deep: BLOOD,
      v: 0,
    });
    if (hit) heal(Math.min(4, hit), true);
    quake(p, 24);
    let k = 0;
    while (k < 0.24) {
      k += G.dt * p.aspd;
      p.spin = Math.min(1, k / 0.24) * TAU;
      yield;
    }
    p.spin = 0;
    yield* w(p, 0.13);
  },

  /** out on the chain, and nothing it touches stays where it was */
  *special(p) {
    face(p);
    pose(p, both(-1.3, -2.0, 0.8, -0.1), 32);
    yield* w(p, 0.13);
    pose(p, both(0.6, -1.4, 1.4, 0.3), 40);
    audio.play('throw', { v: 0.8, p: 0.7 });
    const c = col(p, 'special');
    bolt(p, {
      src: 'special',
      sp: 27,
      acc: -70,
      minSp: -99,
      ret: 0.4,
      back: 130,
      life: 1.4,
      dmg: 34,
      r: 0.9,
      size: 0.8,
      style: 'none',
      pierce: 99,
      kb: -10,
      pc: 1,
      soft: false,
      wall: false,

      draw: (q) => {
        cord('chain', p, q, [0.5, 0.46, 0.5], [0.08, 0.06, 0.09]);
        fx.show('sickle', q.x, 1, q.z, c, 1.35, q.t * -19, q.t, 1, BLOOD);
        if (q.sp < 0 || q.t > 0.4) draw(q.x, q.z, 1.8, 30 * G.dt);
      },
    });
    yield* w(p, 0.34);
  },

  /** five steps through the field */
  *omAttack(p) {
    const m = settle(p);
    const n = T(p).has('spin') ? 8 : 5;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1;
      const s = i % 2 ? 1 : -1;
      p.yaw = p.aim;
      p.lunge(last ? 14 : 11);
      if (n > 5) draw(p.x + S(p.yaw) * 2, p.z + K(p.yaw) * 2, 6, 6);
      pose(p, both(1.5 * s, -1.4, 1.5, 0.3), 50);
      const hit = swing(p, {
        dmg: (last ? 72 : 39) * m,
        arc: last ? TAU : 2.9,
        r: last ? 4.4 : 3.8,
        r0: 1,
        dir: s,
        kb: last ? 12 : -4,
        om: 1,
        heavy: last,
        pc: last ? 1.8 : 0.9,
        art: last ? 'reapround' : 'reap',
        deep: BLOOD,
        snd: 'heavy',
        p: 1 + i * 0.06,
        v: 0.6,
      });
      if (hit) heal(1, true);
      if (last) {
        fx.shake(0.45);
      }
      yield* w(p, last ? 0.28 : 0.17);
    }
  },

  /** one furrow, ploughed by something that is not there */
  *omSpecial(p) {
    const m = settle(p);
    face(p);
    pose(p, both(-1.5, -1.3, 1.1, 0), 40);
    yield* w(p, 0.07);
    p.lunge(-4);
    pose(p, both(1.5, -1.4, 1.5, 0.3), 46);
    audio.play('heavy', { v: 1, p: 0.7 });
    audio.play('slam', { v: 0.6, p: 1.2 });
    fx.shake(0.5);
    const c = col(p, 'special');
    let fed = 0;
    for (const o of T(p).has('cross') ? [-0.5, 0, 0.5] : [0]) {
      const a = p.yaw + o;
      front(p.x + S(a), p.z + K(a), {
        a,
        half: 1.7,
        L: 12,
        v: 19,
        dmg: (o ? 58 : 98) * m,
        kb: 4,
        om: 1,

        seen: () => {
          if (fed++ < 5) heal(3, true);
        },

        draw: (z, k) => {
          const f = Math.min(1, (1 - k) * 4);
          // something reaps its way down the field, left and right in turn
          const step = Math.floor(z.t / 0.11);
          if (step !== z.step) {
            z.step = step;
            fx.art('reap', z.x - S(a) * 1.2, 0.9, z.z - K(a) * 1.2, c, 2.9, a, BLOOD, step % 2);
          }
          fx.show('sickle', z.x, 1.1, z.z, c, 1.1, z.t * -22, z.t, f, BLOOD);
          fx.lamp(z.x, 1.3, z.z, c, 6, 1.4 * f);
          fx.burst({ n: 1, x: z.x, z: z.z, y: 0.2, rad: 1.2, c, sp: 1.5, up: 4, grav: 12, life: 0.5, size: 0.12 });
        },
      });
    }
    yield* w(p, 0.38);
  },

  *dashAttack(p) {
    pose(p, both(-1.4, -1.3, 1.2, 0.1), 50);
    p.lunge(6);
    yield* w(p, 0.06);
    pose(p, both(1.4, -1.45, 1.5, 0.2), 46);
    swing(p, {
      dmg: 44,
      arc: TAU,
      r: 3.7,
      r0: 1,
      kb: -13,
      heavy: true,
      pc: 1.2,
      snd: 'heavy',
      p: 1.15,
      art: 'reapround',
      deep: BLOOD,
    });
    p.twirl = 0.26;
    yield* w(p, 0.28);
  },
};

export default { bulwark, red };
