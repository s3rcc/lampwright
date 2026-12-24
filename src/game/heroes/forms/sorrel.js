// Sorrel's other two pairs. The Viper Pair strikes long and leaves something behind in the wound; the Mist Cutters
// never stand where they were.
import { G } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { rand, TAU, angOf } from '../../../core/utils.js';
import { C } from '../../combat/colors.js';
import { hitCircle } from '../../combat/blows.js';
import { eachIn, nearest, alive, inLine } from '../../combat/space.js';
import { shoot } from '../../combat/projectiles.js';
import { zone } from '../../combat/hazards.js';
import { T, w, col, face, swing, pose, duo, low, stab, wound } from '../../kit.js';
import { DEEP, fling, puffs, shot } from './ink.js';

const S = Math.sin;
const K = Math.cos;
const VENOM = [0.4, 0.9, 0.12];
const { venom: BILE, mist: FOG } = DEEP;
const GREY = [0.3, 0.32, 0.42];
const venom = (e) => wound(e, 4, 5, VENOM);
const smoke = (p, n = 8) =>
  n > 4
    ? puffs(p.x, p.z, 0.9, Math.round(n / 2.5), GREY, FOG, 0.95)
    : fx.burst({ n, x: p.x, z: p.z, y: 0.9, c: C.dark, kind: 2, size: 0.55, sp: 2.4, up: 1, life: 0.6, a: 0.5 });

/** everything a long stab would touch */
const eachInLine = (p, L, f) => {
  for (const e of G.enemies) {
    if (alive(e) && !e.ghost && inLine(e, p.x, p.z, p.yaw, L * (1 + p.st.reach), 0.7)) f(e);
  }
};

const viper = {
  rate: [3, 4, 2, 2],
  combo: 3,
  range: 3,

  /** strike, strike, bite: long and thin, then both fangs at once */
  *attack(p, n) {
    face(p);
    if (n < 2) {
      pose(p, low(n ? duo([-0.2, 0.5, -1.6], [0.7, -0.3], -0.6) : duo([0.7, 0.3], [-0.2, -0.5, -1.6], 0.6), 0.1), 48);
      yield* w(p, 0.05);
      p.lunge(9);
      pose(p, low(n ? duo([-1.6, -0.1], [0.5, -0.4], -0.8, 0.45) : duo([0.5, 0.4], [-1.6, 0.1], 0.8, 0.45), 0.1), 62);
      stab(p, {
        len: 2.9,
        wide: 0.5,
        dmg: 17,
        pc: 0.7,
        kb: 1,
        crit: 0.05,
        p: 1.45 + n * 0.1,
        stag: 0.14,
        art: 'fang',
        deep: BILE,
      });
      yield* w(p, 0.125);
      return;
    }
    pose(p, duo([-2.3, 0.9], [-2.3, -0.9], 0, -0.25), 40);
    yield* w(p, 0.09);
    p.lunge(8);
    pose(p, duo([-1.2, -0.5], [-1.2, 0.5], 0, 0.55), 56);
    const F = T(p).has('finisher');
    const x = p.x + S(p.yaw) * 1.5;
    const z = p.z + K(p.yaw) * 1.5;
    const R = F ? 2.8 : 1.7;
    for (const s of [-1, 1]) {
      fx.art('claw', p.x, 1 + s * 0.12, p.z, col(p, 'attack'), R + 1.4, p.yaw + s * 0.42, BILE, s > 0, 0, p);
    }
    fx.art('splat', x, 0, z, VENOM, R * 0.95, p.yaw, BILE);
    audio.play('swing2', { v: 0.6, p: 1.2 });
    eachIn(x, z, R, venom);
    hitCircle(x, z, R, F ? 60 : 32, 'attack', { heavy: true, kb: 5, pc: 1.2 });
    yield* w(p, 0.25);
  },

  /** a knife that swims */
  fang(p, off, dmg, o = {}) {
    const s = off < 0 ? -1 : 1;
    this.knife(p, off, dmg, {
      sp: 19,
      size: 0.6,
      r: 0.4,
      life: 0.85,
      c: VENOM,
      kb: 3,
      pc: 0.8,
      onHit: venom,

      style: 'none',

      draw: shot('serpent', 0.95, {
        deep: BILE,

        also: (q, dt) => {
          q.ang += K(q.t * 13) * 5.5 * s * dt;
        },
      }),
      ...o,
    });
  },

  *special(p) {
    face(p);
    pose(p, duo([-0.6, -0.9], [-0.6, 0.9], 0, 0), 40);
    yield* w(p, 0.07);
    pose(p, duo([-1.5, 0.5], [-1.5, -0.5], 0, 0.3), 46);
    audio.play('throw', { v: 0.6, p: 0.95 });
    for (const s of [-1, 1]) this.fang(p, s * 0.15, 27);
    const n = p.st.f_knives || 0;
    for (let i = 0; i < n; i++)
      this.knife(p, (i - (n - 1) / 2) * 0.24, 13, { style: 'none', draw: shot('serpent', 0.6, { deep: BILE }) });
    yield* w(p, 0.23);
  },

  /** gone from here, biting there, and on to the next */
  *omAttack(p) {
    const n = T(p).has('blinkx') ? 8 : 4;
    const c = col(p, 'attack');
    let seen = new Set();
    face(p);
    for (let i = 0; i < n; i++) {
      let e = nearest(p.x, p.z, 8, seen);
      if (!e && seen.size) {
        seen = new Set();
        e = nearest(p.x, p.z, 8);
      }
      const x0 = p.x;
      const z0 = p.z;
      p.inv = Math.max(p.inv, 0.25);
      if (e) {
        seen.add(e);
        // each bite from another side
        const a = angOf(p.x - e.x, p.z - e.z) + 2.4;
        const d = e.r + 0.9;
        p.x = e.x + S(a) * d;
        p.z = e.z + K(a) * d;
        p.yaw = a + Math.PI;
      } else {
        p.x += S(p.yaw) * 2;
        p.z += K(p.yaw) * 2;
      }
      G.arena.collide(p, p.r);
      p.kx = p.kz = 0;
      smoke(p, 4);
      p.ghost(x0, z0);
      fling('fang', x0, 1, z0, p.x, 1, p.z, c, BILE);
      pose(
        p,
        low(i % 2 ? duo([-1.6, -0.1], [0.5, -0.4], -0.8, 0.5) : duo([0.5, 0.4], [-1.6, 0.1], 0.8, 0.5), 0.14),
        80,
      );
      yield* w(p, 0.035);
      stab(p, {
        len: 2.4,
        wide: 0.9,
        dmg: 27,
        om: 1,
        heavy: i === n - 1,
        kb: 2,
        crit: 0.15,
        p: 1.4,
        art: 'fang',
        deep: BILE,
      });
      fx.art('claw', p.x, 1, p.z, c, 2.3, p.yaw, BILE, i % 2, 0, p);
      if (e && alive(e)) venom(e);
      yield* w(p, 0.075);
    }
    yield* w(p, 0.1);
  },

  /** a broken jar, and everything that lived in it */
  *omSpecial(p) {
    face(p);
    pose(p, duo([-2.6, 0.3], [-0.4, -0.5], 0.4, -0.1), 34);
    yield* w(p, 0.08);
    pose(p, duo([-0.9, 0], [-0.4, -0.5], -0.4, 0.5), 44);
    const t = p.aimPoint(7);
    const c = col(p, 'special');
    const R = 3;
    audio.play('shatter', { x: t.x, z: t.z, v: 0.6, p: 1.2 });
    fling('fang', p.x, 1.4, p.z, t.x, 0.3, t.z, VENOM, BILE);
    fx.art('splat', t.x, 0.02, t.z, VENOM, R * 1.15, p.yaw, BILE);
    zone({
      x: t.x,
      z: t.z,
      r: R,
      own: 0,
      dur: 3.2,
      every: 0.35,

      draw: (z, k, a) => {
        fx.show('pool', z.x, 0, z.z, VENOM, R * Math.min(1.05, 0.4 + z.t * 5), 0, z.t, a, BILE);
        fx.burst({
          n: 1,
          x: z.x,
          z: z.z,
          y: 0.1,
          rad: R * 0.8,
          c: VENOM,
          sp: 0.2,
          up: 2.2,
          grav: 2,
          size: 0.16,
          life: 0.6,
          kind: 0,
        });
      },

      tick: (z) => {
        hitCircle(z.x, z.z, R, 8, 'special', { om: 1, soft: true, pc: 0.3, kb: 0, stag: 0.05 });
      },
    });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      shoot({
        x: t.x + S(a) * 0.5,
        z: t.z + K(a) * 0.5,
        y: 0.3,
        ang: a,
        src: 'special',
        sp: 9,
        acc: 5,
        home: 5,
        dmg: 15,
        r: 0.45,
        size: 0.55,
        style: 'none',
        life: 1.7,
        kb: 2,
        om: 1,
        pc: 0.4,
        c,
        onHit: venom,
        pierce: T(p).has('pierce') ? 2 : 0,

        draw: shot('serpent', 0.85, {
          deep: BILE,

          also: (q, dt) => {
            q.ang += K(q.t * 16 + i) * 7 * dt;
          },
        }),
      });
    }
    yield* w(p, 0.24);
  },

  *dashAttack(p) {
    this.slipped(p);
    p.lunge(13);
    pose(p, low(duo([-1.6, 0], [-1.6, 0], 0, 0.7), 0.2), 60);
    yield* w(p, 0.03);
    eachInLine(p, 3.8, venom);
    stab(p, { len: 3.8, wide: 0.7, dmg: 38, heavy: true, kb: 3, pc: 1.1, crit: 0.3, p: 1.1, art: 'fang', deep: BILE });
    yield* w(p, 0.17);
  },
};

const mist = {
  rate: [2, 5, 2, 3],
  combo: 4,
  range: 2.5,

  /** cut, cut, a full turn, and then both blades leave without them. They can walk through all of it */
  *attack(p, n) {
    face(p);
    p.free = 0.6;
    const c = col(p, 'attack');
    if (n < 2) {
      const s = n ? 1 : -1;
      p.lunge(3);
      pose(p, s > 0 ? duo([-1.6, 0.8], [0.2, -0.4], -0.6) : duo([0.2, 0.4], [-1.6, -0.8], 0.6), 44);
      yield* w(p, 0.04);
      pose(p, s > 0 ? duo([-1.5, -0.8], [0.2, -0.4], -0.9) : duo([0.2, 0.4], [-1.5, 0.8], 0.9), 44);
      swing(p, {
        dmg: 13,
        arc: 2.3,
        r: 2.5,
        dir: s,
        kb: 2,
        pc: 0.6,
        snd: 'swing2',
        p: 1.15,
        stag: 0.14,
        art: 'cut',
        deep: FOG,
      });
      yield* w(p, 0.12);
      return;
    }
    if (n === 2) {
      pose(p, duo([-1.5, 1.3], [-1.5, -1.3], 0, 0.1), 44);
      swing(p, { dmg: 18, arc: TAU, r: 2.8, r0: 0.8, kb: 3, pc: 0.8, snd: 'swing2', p: 0.95, art: 'spin', deep: FOG });
      let k = 0;
      while (k < 0.2) {
        k += G.dt * p.aspd;
        p.spin = Math.min(1, k / 0.2) * TAU;
        yield;
      }
      p.spin = 0;
      return;
    }
    pose(p, duo([-0.6, -0.9], [-0.6, 0.9], 0, 0), 40);
    yield* w(p, 0.06);
    pose(p, duo([-1.5, 0.6], [-1.5, -0.6], 0, 0.3), 50);
    audio.play('throw', { v: 0.6, p: 1.1 });
    if (T(p).has('finisher')) {
      fx.art('spin', p.x, 0.6, p.z, c, 3, p.yaw, FOG, 1);
      hitCircle(p.x, p.z, 3, 28, 'attack', { kb: 7, pc: 0.8 });
    }
    for (const s of [-1, 1])
      this.cutter(p, 0.3 * s, T(p).has('finisher') ? 17 : 8.5, { src: 'attack', turn: -2.6 * s });
    yield* w(p, 0.2);
  },

  /** a blade that knows the way home */
  cutter(p, off, dmg, o = {}) {
    this.knife(p, off, dmg, {
      sp: 22,
      acc: -52,
      minSp: -99,
      ret: 0.44,
      back: 120,
      life: 1.4,
      r: 0.55,
      pierce: 99,
      wall: false,
      home: 0,
      style: 'none',
      kb: 1,

      draw: shot('disc', 0.72, { spin: -26, deep: FOG }),
      ...o,
    });
  },

  *special(p) {
    face(p);
    pose(p, duo([-0.6, -0.9], [-0.6, 0.9], 0, 0), 40);
    yield* w(p, 0.06);
    pose(p, duo([-1.4, 0.8], [-1.4, -0.8], 0, 0.2), 44);
    audio.play('throw', { v: 0.6, p: 1.25 });
    const n = 3 + (p.st.f_knives || 0);
    for (let i = 0; i < n; i++) this.cutter(p, (i - (n - 1) / 2) * 0.36, 13);
    // and they are already somewhere else
    p.lunge(-9);
    smoke(p, 5);
    yield* w(p, 0.2);
  },

  /** nobody is there. Whatever they walk past is cut */
  *omAttack(p) {
    const D = T(p).has('blinkx') ? 1.9 : 1;
    const c = col(p, 'attack');
    let t = 0;
    let h = 0;
    p.free = 1.7;
    p.veil = 0.6;
    audio.play('dash', { v: 0.7, p: 0.8 });
    smoke(p, 14);
    pose(p, low(duo([1, 0.7], [1, -0.7], 0, 0.5)), 40);
    while (t < D) {
      t += G.dt;
      h -= G.dt * p.aspd;
      p.inv = Math.max(p.inv, 0.12);
      p.shroud = Math.max(p.shroud, 0.1);
      p.yaw = p.moveAmt > 0.2 ? angOf(p.vx, p.vz) : p.aim;
      fx.show('gale', p.x, 0.1, p.z, c, 2.7, 0, t, 0.9, FOG);
      if (rand() < 8 * G.dt) puffs(p.x, p.z, 0, 1, GREY, FOG, 0.8);
      if (h <= 0) {
        h = 0.115;
        for (let i = 0; i < 2; i++) {
          fx.art('cut', p.x, rand(0.5, 1.5), p.z, c, rand(1.9, 2.6), rand(TAU), FOG, i);
        }
        audio.play('swing2', { v: 0.35, p: rand(1.1, 1.5) });
        hitCircle(p.x, p.z, 2.4, 13, 'attack', { om: 1, soft: true, kb: 1, pc: 0.35 });
      }
      yield;
    }
    p.free = p.veil = 0;
    fx.art('spin', p.x, 0.9, p.z, c, 2.8, p.yaw, FOG, 1);
    hitCircle(p.x, p.z, 2.6, 26, 'attack', { om: 1, heavy: true, kb: 6, pc: 1 });
    yield* w(p, 0.14);
  },

  /** the ring closes, instead of opening */
  *omSpecial(p) {
    face(p);
    pose(p, duo([-2.6, 0.9], [-2.6, -0.9], 0, -0.1), 36);
    const t = p.aimPoint(8);
    const c = col(p, 'special');
    const R = 5;
    const n = 12;
    audio.play('ready', { x: t.x, z: t.z, v: 0.4, p: 1.4 });
    for (let r = 0; r < 2; r++) {
      const h0 = r * 0.22;
      zone({
        x: t.x,
        z: t.z,
        r: R,
        own: 0,
        dur: 0.24 + h0,
        every: 99,
        tick: () => {},

        draw: (z, k) => {
          fx.show('closing', z.x, 0.7, z.z, c, R, r * 0.2, 0, Math.min(1, k * 2), FOG);
          fx.show('gale', z.x, 0, z.z, c, R, 0, z.t, k * 0.8, FOG);
        },

        end: () => {
          audio.play('throw', { x: t.x, z: t.z, v: 0.7, p: 1.1 + r * 0.15 });
          fx.art('closing', t.x, 0.7, t.z, c, R, r * 0.2, FOG, 0, 0.42);
          for (let i = 0; i < n; i++) {
            const a = ((i + r * 0.5) / n) * TAU;
            shoot({
              x: t.x + S(a) * R,
              z: t.z + K(a) * R,
              ang: a + Math.PI,
              src: 'special',
              sp: 21,
              dmg: 7.5 * (T(p).has('pierce') ? 1.25 : 1),
              r: 0.4,
              size: 0.45,
              style: 'none',
              draw: shot('disc', 0.5, { spin: -26, deep: FOG }),
              life: 0.42,
              pierce: 1,
              home: T(p).has('homing') ? 7 : 1.5,
              kb: 1,
              pc: 0.4,
              om: 1,
              wall: false,
              c,
            });
          }
        },
      });
    }
    yield* w(p, 0.3);
  },

  *dashAttack(p) {
    this.slipped(p);
    pose(p, duo([-1.5, 1.2], [-1.5, -1.2], 0, 0.1), 60);
    p.lunge(6);
    yield* w(p, 0.03);
    swing(p, {
      dmg: 34,
      arc: TAU,
      r: 2.8,
      kb: 5,
      heavy: true,
      pc: 1.1,
      crit: 0.2,
      snd: 'swing2',
      p: 1.2,
      art: 'spin',
      deep: FOG,
    });
    p.twirl = 0.26;
    yield* w(p, 0.08);
    const x = p.x;
    const z = p.z;
    p.inv = Math.max(p.inv, 0.2);
    p.lunge(-24);
    smoke(p, 8);
    yield* w(p, 0.1);
    p.ghost(x, z);
  },
};

export default { viper, mist };
