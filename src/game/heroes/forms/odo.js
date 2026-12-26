// Odo's other two pairs. Sweet Smoke hangs in the air after every swing; the Drowned Bells bring the sea with them.
import { G } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { rand, TAU } from '../../../core/utils.js';
import { hitArc, hitCircle } from '../../combat/blows.js';
import { hazard, zone } from '../../combat/hazards.js';
import { eachIn, alive, gap } from '../../combat/space.js';
import { status } from '../../combat/status.js';
import { shoot } from '../../combat/projectiles.js';
import { T, w, col, face, front, swing, pose, duo, draw, stun } from '../../kit.js';
import { spill } from '../odo.js';
import { DEEP, flash, shot } from './ink.js';

const S = Math.sin;
const K = Math.cos;
const { plum: PLUM, sea: SEA } = DEEP;
const BRONZE = [0.62, 0.38, 0.12];
const DUSK = [0.14, 0.05, 0.02];
const STONE = [0.26, 0.36, 0.48];
const VERDIGRIS = [0.16, 0.72, 0.36];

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
      fx.pool(q.x, q.z, q.r * 1.3, c, 0.4 * a);
      fx.ring(q.x, q.z, q.r, c, 0.35 * a, 0.06);
      // breaths of smoke: each swells, drifts up and comes apart, and the next is already there
      q.puffs ||= [];
      q.owe = (q.owe ?? 2) + G.dt * Math.min(8, 2 + q.r * 2) * (o.dense ? 1.3 : 1);
      while (q.owe > 1) {
        q.owe--;
        const t = (q.puffs.n = (q.puffs.n || 0) + 2.4);
        const d = Math.sqrt(rand()) * q.r * 0.72;
        q.puffs.push({
          x: S(t) * d,
          z: K(t) * d,
          t: 0,
          s: Math.min(1.5, 0.55 + q.r * 0.28) * rand(0.8, 1.15),
          m: rand() < 0.5,
        });
      }
      const pale = [c[0] * 0.62 + 0.07, c[1] * 0.55 + 0.05, c[2] * 0.6 + 0.08];
      for (let i = q.puffs.length - 1; i >= 0; i--) {
        const u = q.puffs[i];
        u.t += G.dt * 0.85;
        if (u.t > 0.94) q.puffs.splice(i, 1);
        else
          fx.show('puff', q.x + u.x, 0.1 + u.t * 0.7, q.z + u.z, pale, u.s, 0, u.t, q.r > 3 ? 0.42 : 0.72, PLUM, u.m);
      }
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

const incense = {
  rate: [3, 3, 4, 5],
  combo: 3,
  range: 3.6,

  /** left, right, and a long breath out. The smoke stays */
  *attack(p, n) {
    face(p);
    const c = col(p, 'attack');
    if (n < 2) {
      const s = n ? 1 : -1;
      p.lunge(4.5);
      pose(p, s > 0 ? duo([-1.2, 0.9], [-0.4, -0.5], 0.9) : duo([-0.4, 0.5], [-1.2, -0.9], -0.9), 26);
      yield* w(p, 0.08);
      pose(p, s > 0 ? duo([-1.5, -0.8], [-0.4, -0.5], -0.9) : duo([-0.4, 0.5], [-1.5, 0.8], 0.9), 34);
      swing(p, { dmg: 17, arc: 2.9, r: 3.7, r0: 1.4, dir: -s, kb: 3, pc: 0.8, p: 0.95, art: 'reap', deep: PLUM });
      cloud(p, p.x + S(p.yaw - s * 0.4) * 2.5, p.z + K(p.yaw - s * 0.4) * 2.5, { r: 1.6, dur: 1.8, dmg: 3, c });
      spill(p, c);
      yield* w(p, 0.16);
      return;
    }
    pose(p, duo([0.5, 0.9], [0.5, -0.9], 0, -0.25), 28);
    yield* w(p, 0.13);
    pose(p, duo([-1.5, 0.35, 0], [-1.5, -0.35, 0], 0, 0.45), 44);
    yield* w(p, 0.03);
    exhale(p, 5, 34, c, 'attack');
    cloud(p, p.x + S(p.yaw) * 2.7, p.z + K(p.yaw) * 2.7, { r: 2.2, dur: 2.4, dmg: 3, c });
    spill(p, c);
    yield* w(p, 0.24);
  },

  /** he lobs one of them, and it goes off softly, over the whole room if it is let */
  *special(p) {
    face(p);
    pose(p, duo([-0.4, 0.5], [0.8, -0.6], -0.8), 34);
    yield* w(p, 0.1);
    pose(p, duo([-0.4, 0.5], [-1.9, 0], 0.6), 40);
    audio.play('throw', { v: 0.55, p: 1 });
    const c = col(p, 'special');
    const t = p.aimPoint(8);
    const x0 = p.x;
    const z0 = p.z;
    const two = T(p).has('twinb');
    for (const q of two ? [-1, 1] : [0]) {
      hazard({
        own: 0,
        hide: true,
        x: t.x + K(p.yaw) * 1.8 * q,
        z: t.z - S(p.yaw) * 1.8 * q,
        r: 2.4,
        delay: 0.28 + (q > 0 ? 0.1 : 0),
        dmg: two ? 28 : 40,
        src: 'special',
        c,
        o: { heavy: true, kb: 3, pc: 0.9, stag: 0.4 },

        draw: (h, k) => {
          fx.circ(h.x, h.z, 2.4, c, 0.3, k);
          fx.orb(x0 + (h.x - x0) * k, 1.2 + S(k * Math.PI) * 2.4, z0 + (h.z - z0) * k, 0.6, c, 1.2);
        },

        fn: (h) => {
          fx.art('moonburst', h.x, 0, h.z, c, 2.5, 0, PLUM);
          flash(h.x, h.z, c, 2.4);
          audio.play('fire', { x: h.x, z: h.z, v: 0.5, p: 0.8 });
          for (const e of G.enemies) if (alive(e) && gap(e, h.x, h.z) < 2.4) status.dazzle(e, 1.6);
          cloud(p, h.x, h.z, { r: 2.4, dur: 2.2, every: 0.25, dmg: 6, src: 'special', dense: 1, c });
        },
      });
    }
    yield* w(p, 0.22);
  },

  /** he breathes out, and they go to find somebody to sit beside. Each of them gets up again once */
  *omAttack(p) {
    const n = T(p).has('orbit') ? 14 : 9;
    const c = col(p, 'attack');
    pose(p, duo([-1.4, 1.2], [-1.4, -1.2], 0, -0.1), 30);
    audio.play('bell', { v: 0.35, p: 1.5 });
    p.free = 0.55;
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1;
      const a = p.aim + side * (0.5 + (i / n) * 1.6);
      wisp(p, p.x + S(a) * 0.8, p.z + K(a) * 0.8, a, i, c, true);
      if (i % 2 === 0) audio.play('fire', { v: 0.2, p: 1.6 });
      yield* w(p, 0.045);
    }
    p.free = 0;
    yield* w(p, 0.1);
  },

  /** for a while there is no room, no floor, and nobody to hit. It walks with him */
  *omSpecial(p) {
    pose(p, duo([-2.6, 0.9], [-2.6, -0.9], 0, -0.2), 30);
    const c = col(p, 'special');
    const R = T(p).has('pillar') ? 5.9 : 4.4;
    audio.play('bell', { v: 0.5, p: 0.9 });
    audio.play('fire', { v: 0.6, p: 0.7 });
    fx.art('toll', p.x, 0, p.z, c, R, 0, PLUM);
    hitCircle(p.x, p.z, R, 46, 'special', { om: 1, heavy: true, kb: 5, pc: 0.8 });
    cloud(p, p.x, p.z, {
      r: R,
      dur: 4.5,
      every: 0.25,
      dmg: 6,
      src: 'special',
      om: 1,
      dense: 1,
      c,

      move: (z) => {
        z.x = p.x;
        z.z = p.z;
      },

      seen: (q) => {
        for (const e of G.enemies) if (alive(e) && gap(e, q.x, q.z) < R) status.dazzle(e, 1);
        p.ward = Math.max(p.ward, 0.35);
      },
    });
    yield* w(p, 0.3);
  },

  *dashAttack(p) {
    p.lunge(-3);
    pose(p, duo([-1.5, 0.3], [-1.5, -0.3], 0, 0.5), 50);
    yield* w(p, 0.03);
    exhale(p, 5.2, 48, col(p, 'attack'), 'attack');
    yield* w(p, 0.22);
  },
};

/** a cone of smoke. Nobody in it sees straight */
const exhale = (p, L, dmg, c, src) => {
  const a = p.yaw;
  fx.art('breath', p.x, 0.5, p.z, c, L, a, PLUM);
  fx.art('shove', p.x, 0.9, p.z, c, L * 0.9, a, PLUM);
  audio.play('fire', { v: 0.45, p: 1.3 });
  for (const e of G.enemies) if (alive(e) && gap(e, p.x + S(a) * 2.4, p.z + K(a) * 2.4) < 2.3) status.dazzle(e, 2);
  hitArc(p.x, p.z, a, 1.7, L, dmg, src, { kb: 5, pc: 1.1, heavy: true });
};

/** a small light with smoke round it, looking for somebody. again: it goes for one more */
const wisp = (p, x, z, a, i, c, again) =>
  shoot({
    x,
    z,
    y: 1.2,
    ang: a,
    sp: 9,
    acc: 9,
    home: 6.5,
    dmg: again ? 20 : 15,
    r: 0.5,
    size: 0.5,
    style: 'none',
    life: 2.1,
    kb: 2,
    om: 1,
    pc: 0.5,
    c,
    lit: i % 2 === 0,

    onHit: (e, q) => {
      p.gainLumen(1.5);
      if (again) wisp(p, q.x, q.z, q.ang + (i % 2 ? 1 : -1) * 2.2, i, c, false);
    },

    draw: shot('puff', 0.62, {
      deep: PLUM,
      at: 0.3,

      also: (q, dt) => {
        q.ang += S(q.t * 9 + i) * 2.4 * dt;
        q.owe = (q.owe || 0) + dt;
        if (q.owe < 0.12) return;
        q.owe = 0;
        fx.art('puff', q.x, q.y - 0.2, q.z, c, 0.4, 0, PLUM, i & 1, 0.5);
      },
    }),
  });

/** one stroke of a very large bell */
const toll = (x, z, R, c, pitch = 1, v = 0.6) => {
  audio.play('bell', { x, z, v, p: pitch });
  fx.art('toll', x, 0, z, c, R * 1.05, 0, SEA);
  if (v > 0.4) fx.art('gush', x, 0, z, c, 0.45 + R * 0.22, 0, SEA);
  flash(x, z, c, R * 0.8, 0.25);
};

const drown = {
  rate: [5, 2, 3, 4],
  combo: 2,
  range: 3.4,

  /** ding, dong. Neither of them is quick, and the floor hears both */
  *attack(p, n) {
    face(p);
    const c = col(p, 'attack');
    if (!n) {
      pose(p, duo([0.9, 0.5], [0.9, -0.5], 0, -0.1), 22);
      yield* w(p, 0.15);
      p.lunge(8);
      pose(p, duo([-2, 0.1], [-2, -0.1], 0, 0.15), 38);
      swing(p, {
        dmg: 44,
        arc: 2.3,
        r: 3.6,
        r0: 0.8,
        dir: 1,
        roll: 1.2,
        kb: 9,
        heavy: true,
        pc: 1.1,
        p: 0.75,
        art: 'tide',
        deep: SEA,
      });
      toll(p.x + S(p.yaw) * 2.4, p.z + K(p.yaw) * 2.4, 1.8, c, 1.35, 0.35);
      yield* w(p, 0.21);
    } else {
      pose(p, duo([-3, 0.3], [-3, -0.3], 0, -0.25), 22);
      yield* w(p, 0.18);
      p.lunge(7);
      pose(p, duo([-0.9, 0.1], [-0.9, -0.1], 0, 0.65), 48);
      yield* w(p, 0.04);
      const x = p.x + S(p.yaw) * 2;
      const z = p.z + K(p.yaw) * 2;
      const R = 2.6 * (1 + p.st.reach);
      toll(x, z, R + 0.8, c, 0.9);
      fx.shake(0.4);
      hitCircle(x, z, R, 74, 'attack', { heavy: true, kb: 13, pc: 1.7, stag: 0.4 });
      yield* w(p, 0.29);
    }
    spill(p, c);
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
      const x0 = p.x;
      const z0 = p.z;
      hazard({
        own: 0,
        hide: true,
        x,
        z,
        r: 2.6,
        delay: 0.38 + (q > 0 ? 0.16 : 0),
        dmg: two ? 56 : 78,
        src: 'special',
        c,
        o: { heavy: true, kb: 9, pc: 1.2 },

        draw: (h, k) => {
          draw(h.x, h.z, 4.4, 42 * G.dt);
          fx.circ(h.x, h.z, 2.6, c, 0.4, k);
          fx.show('whirl', h.x, 0, h.z, c, 2.7 * Math.min(1, 0.3 + k * 2), 0, h.t, 1, SEA);
          // the bell flies there, and goes under
          const f = Math.min(1, k * 2.4);
          const y = f < 1 ? 1.3 + S(f * Math.PI) * 1.3 : 1.3 - (k - 0.42) * 2;
          fx.show(
            'bell',
            x0 + (h.x - x0) * f,
            Math.max(0.05, y - 0.9),
            z0 + (h.z - z0) * f,
            BRONZE,
            0.6,
            0,
            0,
            1,
            DUSK,
          );
        },

        fn: (h) => {
          toll(h.x, h.z, 3, c, 1.05);
          eachIn(h.x, h.z, 2.6, (e) => stun(e, 0.5));
        },
      });
    }
    yield* w(p, 0.24);
  },

  /** three waves, each as high as the one that took the choir. He conducts */
  *omAttack(p) {
    const n = T(p).has('orbit') ? 5 : 3;
    const c = p.slotCol.attack || VERDIGRIS;
    for (let i = 0; i < n; i++) {
      face(p);
      const s = i % 2 ? 1 : -1;
      pose(p, duo([-2.7, s * 0.5], [-2.7, s * 0.5], s * 0.4, -0.2), 28);
      yield* w(p, 0.13);
      pose(p, duo([-1.2, 0.2], [-1.2, -0.2], -s * 0.3, 0.5), 46);
      const a = p.yaw;
      audio.play('water', { v: 0.7, p: 0.8 + i * 0.05 });
      audio.play('bell', { v: 0.3, p: 0.9 });
      fx.shake(0.3);
      front(p.x + S(a) * 0.4, p.z + K(a) * 0.4, {
        a,
        half: 2.6,
        L: 9,
        v: 17,
        dmg: 88,
        om: 1,
        src: 'attack',
        kb: 10,

        draw(q) {
          const up = Math.min(1, 0.3 + q.t * 7) * Math.min(1, (q.dur - q.t) * 6 + 0.1);
          fx.choir(q.x, q.z, a, 2.8, 2.1 * up, c, DEEP.crypt, 0, 1, q.t);
          fx.lamp(q.x, 1.8, q.z, c, 6, 0.9 * up);
        },
      });
      yield* w(p, 0.15);
    }
    yield* w(p, 0.1);
  },

  /** the water comes in from every side, and then what hung over it comes down */
  *omSpecial(p) {
    face(p);
    pose(p, duo([-2.8, 0.2], [-2.8, -0.2], 0, -0.2), 32);
    const t = p.aimPoint(9);
    const c = col(p, 'special');
    const R = T(p).has('pillar') ? 5 : 3.6;
    const DROP = 0.75;
    audio.play('water', { x: t.x, z: t.z, v: 0.7, p: 0.6 });
    hazard({
      own: 0,
      hide: true,
      x: t.x,
      z: t.z,
      r: R,
      delay: DROP,
      dmg: 165,
      src: 'special',
      c,
      o: { om: 1, heavy: true, kb: 12, pc: 2.2, stag: 0.6 },

      draw: (h, k) => {
        const y = 9 * (1 - k * k * k) + 0.2;
        draw(h.x, h.z, R + 3, 40 * G.dt);
        fx.circ(h.x, h.z, R, c, 0.85, k);
        fx.show('whirl', h.x, 0, h.z, c, R * (0.4 + 0.6 * k), 0, h.t, Math.min(1, k * 3), SEA);
        fx.show('bell', h.x, y, h.z, BRONZE, 1.75, 0, 0, 1, DUSK);
        for (const q of [-1.2, 0, 1.2]) {
          if (k < 0.96) fx.streak(h.x + q, y + 4.6, h.z, 0, 1.1, 0, 0.12, c, 0.7);
        }
      },

      fn: (h) => {
        toll(h.x, h.z, R + 1, c, 0.55, 0.9);
        fx.art('quake', h.x, 0, h.z, STONE, R * 1.05, 0, SEA);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + 0.5;
          fx.art('gush', h.x + S(a) * R * 0.75, 0, h.z + K(a) * R * 0.75, c, 0.85, 0, SEA, i & 1, 0.6);
        }
        fx.shake(0.75);
        eachIn(h.x, h.z, R, (e) => stun(e, 1.2));
        zone({
          x: h.x,
          z: h.z,
          r: R,
          own: 0,
          dur: 2.4,
          every: 0.4,
          dmg: 9,
          c,

          draw: (z, k, a) => {
            fx.show('whirl', z.x, 0, z.z, c, R, 0, z.t * 0.6, a, SEA);
            if (z.t < 0.5) fx.show('bell', z.x, 0.05 - z.t * 3, z.z, BRONZE, 1.75, 0, 0, 1 - z.t * 2, DUSK);
            for (const e of G.enemies) if (alive(e) && gap(e, z.x, z.z) < R) e.snare = 0.15;
          },
        });
      },
    });
    yield* w(p, 0.34);
  },

  *dashAttack(p) {
    p.lunge(8);
    pose(p, duo([0.9, 0.3], [0.9, -0.3], 0, 0), 50);
    yield* w(p, 0.06);
    pose(p, duo([-2.2, 0.2], [-2.2, -0.2], 0, 0.1), 44);
    const c = col(p, 'attack');
    swing(p, {
      dmg: 56,
      arc: 2.8,
      r: 3.8,
      r0: 0.9,
      roll: 1.2,
      kb: 19,
      heavy: true,
      pc: 1.2,
      p: 0.7,
      art: 'tide',
      deep: SEA,
    });
    toll(p.x + S(p.yaw) * 2, p.z + K(p.yaw) * 2, 2.4, c, 1.2, 0.4);
    yield* w(p, 0.25);
  },
};

export default { incense, drown };
