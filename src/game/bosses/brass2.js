// The second three of the Brass Necropolis: Halvard (Tomb Row), Brannock (Gear Foundry), Quillon (Hall of Hours).
import { go } from '../foes/poses.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero, alive } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { rgb, rand, chance, TAU } from '../../core/utils.js';
import { RED, dmgOf, snd, strike, rush, shot, shockring, blink } from '../foes/attacks.js';
import { dist, aimAt, turn, wait, approach, strafe } from '../foes/steering.js';
import { lob } from '../foes/ordinary.js';
import {
  GO,
  FI,
  VI,
  at,
  boss,
  poser,
  combo,
  fight,
  roar,
  phases,
  leap,
  spinBeams,
  lane,
  spot,
  quake,
  crash,
  rock,
  mid,
  add,
} from './kit.js';
import { FLOW, deep, burst, ground, needle } from './ink.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;

const SIDES = [
  ['L', 1],
  ['R', -1],
];

// ================================================================ HALVARD: fast, fair, and never quite when you expect it
const STEEL = rgb(0x9aa0b0);
export const PALE = rgb(0x86e6ff);

const halPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    const w = e.walk;
    r.pos('hips', 0, S(t * 1.7) * 0.025 - 0.06 - Math.abs(K(w)) * 0.05 * m, 0);
    r.set('hips', 0.04 + m * 0.1, S(w) * 0.08 * m, 0);
    r.set('torso', 0.1 + m * 0.08, -0.12);
    r.set('chest', 0.08 + S(t * 1.7 - 0.4) * 0.025, S(t * 0.6) * 0.04);
    r.set('head', -0.08, 0.14 + S(t * 0.5) * 0.08);
    // the stone goes first, the sword is dragged behind it
    r.set('armL', -0.75 + S(t * 1.7) * 0.03, 0, 0.12);
    r.set('foreL', -0.85);
    r.set('slab', 0.9);
    r.set('armR', 0.35, 0, -0.35);
    r.set('foreR', -0.35);
    r.set('wpn', 0.62);
  },
  {
    wind: {
      hips: [0.05, -0.25, 0],
      torso: [-0.05, -0.45, 0],
      chest: [0, -0.4, 0],
      head: [0, 0.9, 0],
      armR: [-1.7, 0, -1.25],
      foreR: [-0.9],
      wpn: [-0.6],
      armL: [-1.0, 0, 0.1],
      foreL: [-1.1],
    },
    hit: {
      hips: [0.18, 0.2, 0],
      torso: [0.25, 0.5, 0],
      chest: [0.2, 0.4, 0],
      head: [-0.1, -0.8, 0],
      armR: [-1.35, 0.75, 0.4],
      foreR: [-0.05],
      wpn: [0.1],
      armL: [0.35, 0, 0.6],
      foreL: [-0.5],
    },
    wind2: {
      hips: [0.05, 0.25, 0],
      torso: [0, 0.5, 0],
      chest: [0, 0.35, 0],
      head: [0, -0.8, 0],
      armR: [-1.4, 0.9, 0.9],
      foreR: [-0.9],
      wpn: [0.2],
      armL: [-0.4, 0, 0.5],
    },
    hit2: {
      hips: [0.15, -0.2, 0],
      torso: [0.2, -0.5, 0],
      chest: [0.15, -0.4, 0],
      head: [-0.1, 0.8, 0],
      armR: [-1.35, -0.9, -1.0],
      foreR: [-0.05],
      wpn: [0.05],
      armL: [-0.6, 0, 0.3],
    },
    // held a heartbeat longer than anybody likes
    up: {
      $hips: [0, 0.05, -0.1],
      hips: [-0.08],
      torso: [-0.2],
      chest: [-0.25],
      head: [0.2],
      armR: [-2.9, 0, -0.15],
      foreR: [-0.35],
      wpn: [-1.0],
      armL: [-1.4, 0, 0.35],
      foreL: [-0.9],
    },
    slam: {
      $hips: [0, -0.35, 0.15],
      hips: [0.35],
      torso: [0.45],
      chest: [0.25],
      head: [-0.6],
      armR: [-1.15, 0, 0.1],
      foreR: [-0.05],
      wpn: [0.62],
      armL: [0.3, 0, 0.7],
    },
    crouch: {
      $hips: [0, -0.45, -0.05],
      hips: [0.3],
      torso: [0.3],
      head: [-0.4],
      armR: [0.8, 0, -0.6],
      foreR: [-0.1],
      wpn: [0.9],
      armL: [-0.9, 0, 0.2],
      foreL: [-1.0],
    },
    flip: (r, e) => {
      const a = (e.t * 13) % TAU;
      r.set('hips', a);
      r.snap('hips');
      r.set('torso', 0.5);
      r.set('chest', 0.3);
      r.set('armR', -2.5, 0, -0.2);
      r.set('foreR', -0.1);
      r.set('wpn', -0.6);
      r.set('armL', -1.2, 0, 0.3);
      r.set('foreL', -1.2);
    },
    aim: {
      hips: [0.1, -0.4, 0],
      torso: [0.1, -0.5, 0],
      head: [0, 0.9, 0],
      armR: [-0.7, -0.3, -0.9],
      foreR: [-1.75],
      wpn: [0.95],
      armL: [-1.45, 0.4, 0],
      foreL: [-0.1],
    },
    stab: {
      $hips: [0, -0.2, 0.2],
      hips: [0.3, 0.2, 0],
      torso: [0.25, 0.4, 0],
      chest: [0.1, 0.3, 0],
      head: [-0.4, -0.7, 0],
      armR: [-1.5, 0.15, 0.1],
      foreR: [0],
      wpn: [0.05],
      armL: [0.6, 0, 0.5],
    },
    bash: {
      $hips: [0, -0.25, 0.1],
      hips: [0.35, -0.35, 0],
      torso: [0.3, -0.35, 0],
      head: [-0.4, 0.5, 0],
      armL: [-1.35, -0.3, -0.1],
      foreL: [-0.55],
      slab: [0.3, 0.9, 0],
      armR: [0.7, 0, -0.4],
      foreR: [-0.3],
      wpn: [0.9],
    },
    // blade upright before the face: he is waiting for you to be rude
    guard: (r, e) => {
      r.set('torso', 0.02, -0.15);
      r.set('head', 0.05, 0.1);
      r.set('armR', -1.0, 0.65, 0.2);
      r.set('foreR', -1.35);
      r.set('wpn', 0.8 + S(e.t * 3) * 0.02);
      r.set('armL', -0.9, -0.3, 0);
      r.set('foreL', -1.2);
    },
    plant: {
      $hips: [0, -0.3, 0],
      torso: [0.35],
      chest: [0.2],
      head: [0.15],
      armR: [-1.1, 0.45, 0.15],
      foreR: [-0.4],
      wpn: [3.05],
      armL: [-1.0, -0.5, 0],
      foreL: [-0.6],
    },
    kneel: {
      $hips: [0, -0.62, 0],
      torso: [0.4],
      chest: [0.25],
      head: [0.4],
      armR: [-1.15, 0.45, 0.15],
      foreR: [-0.5],
      wpn: [3.1],
      armL: [-0.7],
      foreL: [-0.7],
    },
    roar: (r, e) => {
      r.set('torso', -0.2);
      r.set('chest', -0.35);
      r.set('head', -0.4, 0, S(e.t * 38) * 0.05);
      r.set('armR', -2.2, 0, -0.9);
      r.set('foreR', -0.2);
      r.set('wpn', -0.9);
      r.set('armL', -0.7, 0, 1.0);
      r.set('foreL', -0.5);
    },
    hurt: { torso: [-0.25], chest: [-0.25], head: [-0.4], armR: [0.4, 0, -0.8], armL: [0.2, 0, 0.8], wpn: [0.6] },
  },
);

/** a cut that leaves the sword and goes on without it */
const crest = (e, a, sp = 13) =>
  shot(e, { ang: a, sp, life: 1.7, r: 0.75, size: 1.15, c: PALE, art: 'crest', wall: false, snd: 'swing1', off: 2 });

export const HALVARD = [
  {
    // three quick, then one he keeps you waiting for
    n: 'lesson',
    w: 2.4,
    near: 6,

    *f(e) {
      yield* approach(e, 4, 2, 1.6);
      yield* combo(e, { r: 5, half: 1.1, lunge: 8, rec: 0.06, snd: 'heavy', hue: STEEL }, [
        { t: 0.5 },
        { t: 0.34, wind: 'wind2', hit: 'hit2', dir: -1 },
        { t: 0.34 },
        {
          shape: 'line',
          len: 7,
          w: 1.1,
          t: e.phase > 1 ? 1.15 : 0.95,
          track: 0.85,
          wind: 'up',
          hit: 'slam',
          lunge: 11,
          m: 1.4,
          rec: 0.6,
          snd: 'slam',
          fn: (s) => {
            crash(e, s.x + S(s.ang) * 4, s.z + K(s.ang) * 4, 2.6, { c: STEEL });
            if (e.phase > 1) for (const o of [-0.35, 0, 0.35]) crest(e, s.ang + o);
          },
        },
      ]);
    },
  },
  {
    n: 'tumble',
    w: 1.9,

    *f(e) {
      const n = 2 + e.phase;
      for (let i = 0; i < n; i++) {
        yield* leap(e, {
          r: 3.5,
          h: 4.5,
          t: 0.6,
          t0: i ? 0.12 : 0.4,
          f: 12,
          air: 'flip',
          land: 'slam',
          c: STEEL,
          m: 1.2,
          rec: i === n - 1 ? 0.8 : 0.1,
        });
      }
    },
  },
  {
    // the stone first; if it finds a wall instead of you, he has to get his arm back
    n: 'slab',
    w: 1.6,

    *f(e) {
      yield* rush(e, {
        t: 0.65,
        len: 15,
        v: 22,
        w: 1.3,
        stop: 2.5,
        wind: 'crouch',
        run: 'bash',
        wall: 2,
        rec: 0.05,
        lead: 0.1,
      });
      if (e.stun > 0) return;
      yield* strike(e, {
        r: 5.4,
        half: 1.6,
        t: 0.5,
        wind: 'wind',
        hit: 'hit',
        m: 1.2,
        rec: 0.7,
        lunge: 6,
        snd: 'heavy',
        hue: STEEL,
      });
    },
  },
  {
    // strike him while he stands like this and he answers at once
    n: 'courtesy',
    w: 1.3,
    near: 8,

    *f(e) {
      go(e, 'guard', 12);
      snd(e, 'bell', 0.7, 1.5);
      const hp = e.hp;
      let k = 0;
      let rude = false;
      while (k < 1.9 && !rude) {
        k += e.dt;
        turn(e, 9);
        fx.rune(e.x, e.z, 2.6, PALE, Math.min(1, k * 3), 1, 3);
        rude = k > 0.35 && e.hp < hp;
        yield;
      }
      if (!rude) return yield* wait(e, 0.35);
      snd(e, 'blip', 0.9, 0.7);
      fx.glow(e.x, 2.6, e.z, 3, PALE, 2, 8);
      yield* rush(e, { t: 0.34, len: 13, v: 34, w: 1.1, stop: 3, wind: 'aim', run: 'stab', rec: 0.05, m: 1.2 });
      yield* strike(e, {
        shape: 'circle',
        r: 5,
        t: 0.42,
        wind: 'wind',
        hit: 'hit',
        rec: 0.6,
        snd: 'heavy',
        hue: STEEL,
      });
    },
  },
  {
    // the sword goes into the floor, and the row answers it
    n: 'neighbours',
    w: 1.4,

    *f(e) {
      go(e, 'plant', 12);
      snd(e, 'charge', 0.7, 0.6);
      yield* wait(e, 0.55);
      snd(e, 'slam', 0.9, 0.7);
      fx.shake(0.4);
      const R = e.phase > 1 ? 5 : 4;
      const o = rand(TAU);
      for (let i = 0; i < R; i++) {
        const n = 5 + i * 3;
        const d = 2.6 + i * 3;
        for (let j = 0; j < n; j++) {
          const a = o + i * 0.5 + (j / n) * TAU;
          const x = e.x + S(a) * d;
          const z = e.z + K(a) * d;
          if (G.arena.sdf(x, z) > -0.5) continue;
          spot(e, x, z, 1.25, {
            wait: i * 0.3,
            delay: 0.85,
            f: (X, Z) => {
              fx.art('hand', X, 0, Z, STEEL, 1.7, 0, deep(STEEL), j % 2);
              rock(X, Z, 0.8);
              if (!(j % 4)) audio.play('slam', { x: X, z: Z, v: 0.4, p: 1.2 });
            },
          });
        }
      }
      yield* wait(e, 1.1 + R * 0.3);
    },
  },
  {
    n: 'waves',
    w: 1.4,
    far: 7,

    *f(e) {
      const n = 3 + e.phase;
      for (let i = 0; i < n; i++) {
        const b = i % 2;
        go(e, b ? 'wind2' : 'wind', 14);
        yield* wait(e, i ? 0.3 : 0.55, (k) => {
          turn(e, 7);
          fx.line(e.x, e.z, e.yaw, 14, 0.8, RED, 0.8, k);
        });
        go(e, b ? 'hit2' : 'hit', 42);
        crest(e, e.yaw, 15);
        if (i === n - 1) for (const o of [-0.4, 0.4]) crest(e, e.yaw + o, 13);
        yield* wait(e, 0.08);
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // six lines are shown at once, and then he walks them
    n: 'roll',
    p: 2,
    w: 1.7,

    *f(e) {
      go(e, 'guard', 10);
      G.ui?.bark(e.def.name, tr('bosses.halvard.bark.onYourFeet'));
      snd(e, 'charge', 0.8, 0.9);
      const q = mid();
      const L = [];
      const o = rand(TAU);
      for (let i = 0; i < 6; i++) {
        const a = o + i * 2.2;
        const off = rand(-4, 4);
        const x = q[0] + K(a) * off - S(a) * 14;
        const z = q[1] - S(a) * off - K(a) * 14;
        L.push([x, z, a]);
        lane(e, x, z, a, 28, 1.1, {
          wait: i * 0.13,
          delay: 1.35 + i * 0.17,
          m: 1.2,
          quiet: true,
          f: (X, Z) => {
            fx.art('lance', X, 1, Z, PALE, 28, a, deep(PALE));
            fx.shake(0.2);
            audio.play('swing2', { x: X, z: Z, v: 0.8, p: 1.1 });
          },
        });
      }
      yield* wait(e, 1.2);
      e.free = true;
      e.ghost = true;
      for (const [x, z, a] of L) {
        go(e, 'stab', 40);
        e.yaw = a;
        yield* wait(e, 0.27, (k) => {
          e.x = x + S(a) * 28 * k;
          e.z = z + K(a) * 28 * k;
          e.fadeV = 1 - S(k * 3.14) * 0.9;
        });
      }
      e.free = false;
      e.ghost = false;
      e.fadeV = 0;
      yield* blink(e, q[0], q[1], 0.15);
      go(e, 'kneel', 9);
      yield* wait(e, 1.5);
    },
  },
];

boss('halvard', {
  name: tr('bosses.halvard.name'),
  title: tr('bosses.halvard.title'),
  place: 'tombs',
  hp: 3500,
  dmg: 15,
  sp: 4.4,
  r: 1.05,
  h: 5,
  scale: 1.45,
  soul: 0xc2ccea,
  swing: 'reap',
  view: { zoom: 1.12, pitch: 0.82 },
  thud: 0.6,
  stride: 0.75,
  stepT: 0.24,
  lift: 0.3,
  pose: halPose,
  ai: (e) => fight(e, HALVARD),
  moves: HALVARD,

  init: (e) =>
    phases(
      e,
      [0.55],
      [
        function* (e) {
          e.ghost = false;
          yield* roar(e, PALE, tr('bosses.halvard.init.youHitProperly'));
        },
      ],
    ),
});

// ================================================================ BRANNOCK: every move is heat, and heat has to go somewhere
export const STEAM = [0.72, 0.74, 0.8];
export const GREY = [0.16, 0.16, 0.22];
const COAL = [0.16, 0.12, 0.12];

const braPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    const w = e.walk;
    const hot = (e.heat || 0) / 4;
    const f = 2 + hot * 5;
    r.pos('hips', S(w) * 0.1 * m, S(t * f) * 0.03 - 0.04 - Math.abs(K(w)) * 0.08 * m, 0);
    r.set('hips', 0, S(w) * 0.12 * m, S(w) * 0.07 * m);
    r.set('torso', 0.08 + S(t * f) * 0.015, -S(w) * 0.1 * m, -0.04);
    r.set('head', -0.05, S(t * 0.7) * 0.25, 0.06 + S(t * 1.1) * 0.05);
    r.set('dial', 0, 0, 1.3 - hot * 2.6 + S(t * 23) * 0.06 * (0.4 + hot));
    r.set('door', 0, S(t * f) * 0.05 - hot * 0.25);
    r.set('st1', 0, 0, S(t * f * 2) * 0.03 * (1 + hot));
    r.set('st2', 0, 0, S(t * f * 2 + 1) * 0.03 * (1 + hot));
    r.set('armL', -0.25 - S(w) * 0.25 * m, 0, 0.18);
    r.set('foreL', -0.55);
    r.set('armR', -0.15 + S(w) * 0.2 * m, 0, -0.12);
    r.set('foreR', -0.3);
  },
  {
    wind: {
      hips: [0, -0.35, 0],
      torso: [-0.08, -0.5, 0],
      head: [0, 0.75, 0],
      armR: [-0.9, -0.2, -0.95],
      foreR: [-1.5],
      $ram: [0, 0.25, 0],
      armL: [-0.9, 0, 0.3],
    },
    hit: {
      $hips: [0, -0.1, 0.25],
      hips: [0.15, 0.4, 0],
      torso: [0.25, 0.5, 0],
      head: [-0.1, -0.7, 0],
      armR: [-1.45, 0.35, 0.2],
      foreR: [-0.05],
      $ram: [0, -0.6, 0],
      armL: [0.5, 0, 0.6],
    },
    wind2: {
      hips: [0, 0.35, 0],
      torso: [-0.05, 0.5, 0],
      head: [0, -0.6, 0],
      armL: [-1.5, 0, 1.0],
      foreL: [-0.9],
      armR: [-0.4, 0, -0.3],
    },
    hit2: {
      hips: [0.1, -0.35, 0],
      torso: [0.2, -0.55, 0],
      head: [0, 0.6, 0],
      armL: [-1.4, -0.7, -0.3],
      foreL: [-0.05],
      armR: [0.3, 0, -0.5],
    },
    up: {
      $hips: [0, 0.08, -0.15],
      torso: [-0.4, 0.15, 0],
      head: [0.25],
      armR: [-2.8, 0, -0.25],
      foreR: [-0.5],
      $ram: [0, 0.25, 0],
      armL: [-0.6, 0, 0.5],
    },
    slam: {
      $hips: [0, -0.35, 0.15],
      hips: [0.25],
      torso: [0.55, 0.1, 0],
      head: [-0.6],
      armR: [-1.0, 0.1, 0.15],
      foreR: [-0.05],
      $ram: [0, -0.55, 0],
      armL: [0.4, 0, 0.7],
    },
    open: (r, e) => {
      r.set('torso', -0.2);
      r.set('head', -0.2);
      r.set('door', 0, 2.1 + S(e.t * 24) * 0.05);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -0.4, 0, s * 0.9);
        r.set('fore' + q, -0.9);
      }
    },
    spin: {
      torso: [0.05],
      armL: [-0.2, 0, 1.45],
      foreL: [0],
      armR: [-0.2, 0, -1.4],
      foreR: [0],
      $ram: [0, -0.4, 0],
    },
    // out of steam: everything hangs, the furnace door too
    stall: (r, e) => {
      r.pos('hips', 0, -0.42, 0);
      r.set('torso', 0.55, 0, 0.06);
      r.set('head', 0.55, 0, 0.25);
      r.set('door', 0, 2.3);
      r.set('dial', 0, 0, 1.6);
      r.set('armL', -0.5, 0, 0.1);
      r.set('foreL', -0.1);
      r.set('armR', -0.6, 0, -0.05);
      r.set('foreR', 0);
      r.pos('ram', 0, -0.45, 0);
    },
    kneel: { $hips: [0, -0.45, 0], torso: [0.4], head: [0.4], armR: [-0.9], foreR: [-0.1], armL: [-0.6] },
    roar: (r, e) => {
      r.pos('hips', 0, 0.05, 0);
      r.set('torso', -0.35, 0, S(e.t * 44) * 0.03);
      r.set('head', -0.4, 0, S(e.t * 40) * 0.08);
      r.set('door', 0, 1.8 + S(e.t * 30) * 0.2);
      r.set('dial', 0, 0, -1.5 + S(e.t * 50) * 0.2);
      r.set('armL', -1.0, 0, 1.2);
      r.set('foreL', -1.0);
      r.set('armR', -1.0, 0, -1.2);
      r.set('foreR', -1.0);
    },
  },
);
// a stunned boiler and one that has run dry look the same
const braPosed = (r, e, dt) => {
  if (e.stun <= 0) return braPose(r, e, dt);
  const held = e.stun;
  e.stun = 0;
  e.pn = 'stall';
  braPose(r, e, dt);
  e.stun = held;
};

const cinders = (e, x, z, r = 1.5, dur = 3) =>
  zone({ x, z, r, dur, every: 0.4, own: 1, dmg: dmgOf(e, 0.5), from: e, c: FI, draw: ground(FI, r) });

const vent = (e, r) => {
  audio.play('water', { x: e.x, z: e.z, v: 0.8, p: 1.7 });
  fx.ripple(FLOW.cloud, e.x, e.z, 1, r + 2, 0.8, STEAM, GREY, 0.8);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    fx.art('puff', e.x + S(a) * r * 0.6, 0.3, e.z + K(a) * r * 0.6, STEAM, 1.8, 0, GREY, i % 2, 1);
  }
};

/** what he does between two moves: gets hotter, and in the end has to stop */
function* breather(e, t) {
  e.heat = (e.heat || 0) + 1;
  if (e.heat < 4) {
    if (Math.random() < 0.8) fx.art('puff', e.x, 5, e.z, STEAM, 0.9, 0, GREY);
    return yield* strafe(e, t, 4, 8);
  }
  e.heat = 4;
  go(e, 'roar', 12);
  snd(e, 'charge', 1, 1.4);
  yield* wait(e, 1, (k) => {
    fx.circ(e.x, e.z, 5.5, RED, 0.95, k);
    fx.shake(0.1 + k * 0.2);
  });
  vent(e, 5.5);
  eachHero((p) => dist(e, p) < 5.8 && hurtHero(p, dmgOf(e, 1.1), e));
  G.ui?.bark(e.def.name, tr('bosses.brannock.bark.cooling'));
  e.heat = 0;
  go(e, 'stall', 7);
  snd(e, 'gear', 0.8, 0.5);
  e.stun = 3.2;
  yield;
}

export const BRANNOCK = [
  {
    n: 'press',
    w: 2.2,
    near: 6.5,

    *f(e) {
      yield* approach(e, 4.2, 2.2, 1.4);
      const n = 2 + e.phase;
      for (let i = 0; i < n; i++) {
        const last = i === n - 1;
        yield* strike(e, {
          shape: 'circle',
          off: 3,
          r: last ? 4.4 : 3.2,
          t: last ? 0.85 : i ? 0.46 : 0.66,
          wind: 'up',
          hit: 'slam',
          lunge: 6,
          m: last ? 1.4 : 1.1,
          rec: last ? 0.7 : 0.08,
          snd: 'slam',
          noSlash: 1,
          fn: (s) => {
            crash(e, s.x, s.z, s.r, { c: GO, p: last ? 0.6 : 0.9 });
            if (last) shockring(s.x, s.z, { r0: 4, r1: 13, v: 9, dmg: dmgOf(e, 0.8), from: e, c: GO });
          },
        });
      }
    },
  },
  {
    n: 'piston',
    w: 1.8,

    *f(e) {
      for (let i = 0; i < e.phase; i++) {
        yield* rush(e, {
          t: i ? 0.5 : 0.75,
          len: 17,
          v: 26,
          w: 1.4,
          m: 1.3,
          stop: 4,
          wall: 1.6,
          wind: 'wind',
          run: 'hit',
          rec: 0.1,
          lead: 0.12,
          draw: (e) => {
            const p = at(e, 'fist');
            fx.lamp(p[0], p[1], p[2], FI, 8, 2);
          },
        });
        if (e.stun > 0) return;
        yield* strike(e, {
          r: 6.2,
          half: 1.5,
          t: 0.5,
          wind: 'wind2',
          hit: 'hit2',
          dir: -1,
          rec: 0.25,
          snd: 'gear',
          hue: GO,
          art: 'chain',
          noSlash: 1,
          fn: (s) => fx.art('spin', s.x, 1.1, s.z, GO, 6.2, s.ang, deep(GO)),
        });
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // the stamping line runs across the hall, one row after another
    n: 'shift',
    w: 1.5,

    *f(e) {
      go(e, 'up', 8);
      G.ui?.bark(e.def.name, tr('bosses.brannock.bark.clockIn'));
      snd(e, 'gear', 1, 0.7);
      yield* wait(e, 0.55, () => turn(e));
      go(e, 'slam', 34);
      const q = mid();
      const a = Math.round(e.yaw / (TAU / 8)) * (TAU / 8);
      const s = a + Math.PI / 2;
      for (let v = 0; v < e.phase; v++) {
        const d = v ? -1 : 1;
        for (let i = -7; i <= 7; i++) {
          lane(e, q[0] + S(s) * i * 2.2 * d - S(a) * 15, q[1] + K(s) * i * 2.2 * d - K(a) * 15, a, 30, 1.05, {
            wait: v * 2.2 + (i + 7) * 0.17,
            delay: 0.75,
            quiet: i % 3,
            snd: 'gear',
            step: 3.2,
          });
        }
      }
      yield* wait(e, 1.4);
      go(e, null);
      yield* strafe(e, 1.6 + (e.phase - 1) * 1.6, 5, 9);
    },
  },
  {
    n: 'stoke',
    w: 1.5,
    far: 6,

    *f(e) {
      go(e, 'open', 9);
      snd(e, 'charge', 0.8, 0.8);
      yield* wait(e, 0.7, () => turn(e));
      const n = 7 + e.phase * 3;
      for (let i = 0; i < n; i++) {
        const p = e.target;
        const a = rand(TAU);
        const d = i % 3 ? rand(2, 7) : 0;
        lob(e, p.x + p.vx * 0.4 + S(a) * d, p.z + p.vz * 0.4 + K(a) * d, {
          t: 0.95,
          r: 1.8,
          y: 3,
          arc: 4,
          c: FI,
          art: 'meteor',
          size: 0.75,
          fn: (h) => i % 2 || cinders(e, h.x, h.z, 1.5, 3.2),
        });
        fx.shake(0.08);
        yield* wait(e, 0.13, () => turn(e, 3));
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'flywheel',
    w: 1.4,

    *f(e) {
      go(e, 'spin', 9);
      snd(e, 'gear', 1, 1.1);
      yield* wait(e, 0.85, (k) => {
        e.spinA = k * k * 9;
        fx.circ(e.x, e.z, 4.3, RED, 0.95, k);
      });
      let k = 0;
      let next = 0;
      const T = 2 + e.phase * 0.7;
      while (k < T) {
        k += e.dt;
        e.spinA += 17 * e.dt;
        const a = aimAt(e);
        e.mvx = S(a) * 6;
        e.mvz = K(a) * 6;
        fx.circ(e.x, e.z, 4.1, RED, 0.6, 1);
        fx.show('spin', e.x, 1.2, e.z, GO, 4.3, e.spinA, 0.16 + ((k * 0.7) % 0.12), 1, deep(GO));
        eachHero((p) => dist(e, p) < 4.3 && hurtHero(p, dmgOf(e), e));
        if (k > next) {
          next = k + 0.42;
          snd(e, 'swing1', 0.5, 0.8);
          if (e.phase > 1)
            for (let i = 0; i < 4; i++) shot(e, { ang: e.spinA + i * 1.57, sp: 8, c: FI, size: 0.5, off: 3.5 });
        }
        yield;
      }
      e.spinA = 0;
      go(e, 'kneel', 8);
      yield* wait(e, 1);
    },
  },
  {
    // both boiler plates off: jets that turn with him
    n: 'jets',
    w: 1.2,

    *f(e) {
      yield* spinBeams(e, {
        n: 2 + e.phase,
        L: 13,
        w: 0.7,
        t: 1,
        d: 3,
        sp: (chance(0.5) ? 1 : -1) * 0.62,
        c: e.phase > 1 ? FI : STEAM,
        flow: e.phase > 1 ? FLOW.fire : FLOW.cloud,
        from: ['torso', 0, 0.4, 0],
        wind: 'open',
        hit: 'open',
      });
    },
  },
  {
    n: 'overtime',
    p: 2,
    w: 1.7,

    *f(e) {
      for (let i = 0; i < 7; i++) {
        const b = i % 2;
        yield* strike(e, {
          shape: b ? 'cone' : 'line',
          len: 7.5,
          w: 1.4,
          r: 5.6,
          half: 1.1,
          t: i ? 0.36 : 0.75,
          track: 0.5,
          tr: 9,
          wind: b ? 'wind2' : 'wind',
          hit: b ? 'hit2' : 'hit',
          dir: b ? -1 : 1,
          lunge: 11,
          rec: 0.05,
          snd: b ? 'gear' : 'slam',
          hue: b ? GO : FI,
          fn: (s) => !b && i > 3 && cinders(e, s.x + S(s.ang) * 5, s.z + K(s.ang) * 5, 1.4, 2.6),
        });
      }
      e.heat = 9;
      yield* wait(e, 0.2);
    },
  },
];

boss('brannock', {
  name: tr('bosses.brannock.name'),
  title: tr('bosses.brannock.title'),
  place: 'foundry',
  hp: 4100,
  dmg: 16,
  sp: 3.1,
  r: 1.55,
  h: 5.4,
  scale: 1.55,
  soul: 0xffa030,
  view: { zoom: 1.15, pitch: 0.82 },
  thud: 1.4,
  stride: 0.8,
  stepT: 0.32,
  lift: 0.32,
  pose: braPosed,
  ai: (e) => fight(e, BRANNOCK, breather),
  moves: BRANNOCK,

  init: (e) =>
    phases(
      e,
      [0.52],
      [
        function* (e) {
          e.heat = 0;
          yield* roar(e, FI, tr('bosses.brannock.init.pressureIsFine'));
          add('cogwheel', 2, e);
        },
      ],
    ),

  tick: (e) => {
    const p = at(e, 'torso', 0, 0.2, 0.9);
    const hot = (e.heat || 0) / 4;
    fx.lamp(p[0], p[1], p[2], FI, 7 + hot * 5, 1 + hot * 1.5);
    if (Math.random() < 0.05 + hot * 0.12) {
      const s = at(e, Math.random() < 0.5 ? 'st1' : 'st2', 0, 1, -0.1);
      fx.art('puff', s[0], s[1], s[2], hot > 0.6 ? COAL : STEAM, 0.7 + hot * 0.5, 0, GREY, Math.random() < 0.5, 0.8);
    }
  },
});

// ================================================================ QUILLON: he writes first and closes the book afterwards
export const INK = [0.34, 0.17, 0.6];
export const WET = [0.05, 0.02, 0.12];

const quiPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    r.pos('hips', 0, S(t * 1.4) * 0.18 + 0.1, 0);
    r.set('hips', 0.1 + m * 0.25, 0, S(t * 0.9) * 0.03);
    r.set('spine', 0.14 + S(t * 1.4) * 0.02);
    r.set('chest', 0.2 + S(t * 1.4 - 0.4) * 0.02, S(t * 0.6) * 0.05);
    r.set('head', 0.0, S(t * 0.8) * 0.18, S(t * 0.5) * 0.12);
    r.set('bkL', 0, 0.35 + S(t * 1.1) * 0.08);
    r.set('bkR', 0, -0.35 - S(t * 1.1) * 0.08);
    r.set('pgL', 0, 0.12 + S(t * 1.1 - 0.5) * 0.12);
    r.set('pgR', 0, -0.12 - S(t * 1.1 - 0.5) * 0.12);
    r.set('armL', -0.45 + S(t * 1.2) * 0.06, 0, 0.5);
    r.set('foreL', -0.9);
    r.set('wL', 0.7);
    r.set('armR', -0.45 + S(t * 1.2 + 1) * 0.06, 0, -0.5);
    r.set('foreR', -0.9);
    r.set('wR', 0.7);
    // the small pair goes on reading whatever happens
    r.set('lbL', -0.9, 0, 0.15);
    r.set('lfL', -1.0, -0.5, 0);
    r.set('lbR', -0.9, 0, -0.1);
    r.set('lfR', -1.1 + S(t * 4) * 0.12, 0.6, 0);
  },
  {
    wind: {
      chest: [0, -0.7, 0],
      head: [0, 0.7, 0],
      armR: [-1.8, 0, -1.2],
      foreR: [-0.8],
      wR: [-0.4],
      armL: [-0.7, 0, 0.5],
      foreL: [-1.1],
    },
    hit: {
      hips: [0.25],
      chest: [0.35, 0.75, 0],
      head: [-0.1, -0.6, 0],
      armR: [-1.35, 0.7, 0.4],
      foreR: [-0.05],
      wR: [0],
      armL: [0.4, 0, 0.8],
    },
    wind2: {
      chest: [0, 0.7, 0],
      head: [0, -0.7, 0],
      armL: [-1.8, 0, 1.2],
      foreL: [-0.8],
      wL: [-0.4],
      armR: [-0.7, 0, -0.5],
      foreR: [-1.1],
    },
    hit2: {
      hips: [0.25],
      chest: [0.35, -0.75, 0],
      head: [-0.1, 0.6, 0],
      armL: [-1.35, -0.7, -0.4],
      foreL: [-0.05],
      wL: [0],
      armR: [0.4, 0, -0.8],
    },
    up: {
      $hips: [0, 0.4, 0],
      chest: [-0.25],
      head: [-0.1],
      armL: [-2.7, 0, 0.5],
      foreL: [-0.4],
      armR: [-2.7, 0, -0.5],
      foreR: [-0.4],
      bkL: [0, 0.05, 0],
      bkR: [0, -0.05, 0],
    },
    slam: {
      $hips: [0, -0.6, 0],
      hips: [0.35],
      chest: [0.5],
      head: [-0.5],
      armL: [-1.1, 0, 0.05],
      foreL: [-0.05],
      wL: [0.5],
      armR: [-1.1, 0, -0.05],
      foreR: [-0.05],
      wR: [0.5],
    },
    write: (r, e) => {
      const a = S(e.t * 13);
      const b = K(e.t * 9);
      r.set('chest', 0.35, a * 0.08);
      r.set('head', 0.2, a * 0.1);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -1.2 + b * 0.2 * s, s * a * 0.35, s * 0.35);
        r.set('fore' + q, -0.4 - b * 0.25);
        r.set('w' + q, 0.75 + a * 0.2);
      }
    },
    aim: {
      hips: [0.15],
      chest: [0.1, -0.6, 0],
      head: [0, 0.6, 0],
      armR: [-0.9, -0.3, -0.6],
      foreR: [-1.6],
      wR: [0.9],
      armL: [-1.4, 0.4, 0],
      foreL: [-0.1],
    },
    stab: {
      hips: [0.45],
      chest: [0.25, 0.5, 0],
      head: [-0.4, -0.5, 0],
      armR: [-1.5, 0.15, 0.1],
      foreR: [0],
      wR: [0],
      armL: [0.6, 0, 0.7],
    },
    // the covers come together
    shut: {
      $hips: [0, 0.15, 0],
      chest: [0.45],
      head: [0.35],
      bkL: [0, -1.25, 0],
      bkR: [0, 1.25, 0],
      pgL: [0, -0.95, 0],
      pgR: [0, 0.95, 0],
      armL: [-1.3, -0.7, -0.2],
      foreL: [-0.8],
      armR: [-1.3, 0.7, 0.2],
      foreR: [-0.8],
    },
    inhale: (r, e) => {
      r.pos('hips', 0, 0.45, 0);
      r.set('chest', -0.3);
      r.set('head', -0.2);
      r.set('bkL', 0, -0.2 + S(e.t * 31) * 0.03);
      r.set('bkR', 0, 0.2 - S(e.t * 31) * 0.03);
      r.set('pgL', 0, 0.5 + S(e.t * 17) * 0.25);
      r.set('pgR', 0, -0.5 - S(e.t * 19) * 0.25);
      r.set('armL', -1.0, 0, 1.35);
      r.set('foreL', -0.3);
      r.set('armR', -1.0, 0, -1.35);
      r.set('foreR', -0.3);
    },
    kneel: {
      $hips: [0, -0.8, 0],
      chest: [0.5],
      head: [0.5],
      bkL: [0, -0.9, 0],
      bkR: [0, 0.9, 0],
      armL: [-0.8, 0, 0.2],
      armR: [-0.8, 0, -0.2],
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.5, 0);
      r.set('chest', -0.4);
      r.set('head', -0.4, 0, S(e.t * 36) * 0.07);
      r.set('bkL', 0, 0.1 + S(e.t * 28) * 0.08);
      r.set('bkR', 0, -0.1 - S(e.t * 28) * 0.08);
      r.set('pgL', 0, 0.5 + S(e.t * 20) * 0.3);
      r.set('pgR', 0, -0.5 - S(e.t * 22) * 0.3);
      r.set('armL', -1.3, 0, 1.2);
      r.set('foreL', -0.4);
      r.set('armR', -1.3, 0, -1.2);
      r.set('foreR', -0.4);
    },
    hurt: {
      chest: [-0.35],
      head: [-0.5],
      armL: [0.2, 0, 0.9],
      armR: [0.2, 0, -0.9],
      bkL: [0, 0.7, 0],
      bkR: [0, -0.7, 0],
    },
  },
);

/** a written line: wet ink first, and the blow when the sentence ends */
const inked = (e, x, z, a, len, w, delay) =>
  lane(e, x, z, a, len, w, {
    delay,
    quiet: true,
    draw: (h, k) => {
      const l = len * Math.min(1, k * delay * 3.2);
      fx.ray(FLOW.shock, x, 0.25, z, x + S(a) * l, 0.25, z + K(a) * l, w * 0.32, INK, WET, 0.75);
    },
    f: () => {
      fx.flare(FLOW.shock, x, 0.7, z, x + S(a) * len, 0.7, z + K(a) * len, w * 1.1, VI, deep(VI), 0.45);
      fx.row('spike', x, z, a, len, Math.round(len / 2.6), INK, w * 1.1, WET, 0.004, w * 0.5);
    },
  });

/** the hand that wrote it shuts the book on it */
function* close(e, t) {
  yield* wait(e, Math.max(0, t - 0.3), () => turn(e, 2));
  go(e, 'shut', 26);
  yield* wait(e, 0.3);
  snd(e, 'slam', 1, 1.2);
  fx.shake(0.5);
}

export const QUILLON = [
  {
    // sentence by sentence, all of them due at the same moment
    n: 'sentence',
    w: 2,

    *f(e) {
      go(e, 'write', 14);
      snd(e, 'arrow', 0.5, 1.4);
      const n = 6 + e.phase * 2;
      const step = 0.24;
      const T = n * step + 0.85;
      for (let i = 0; i < n; i++) {
        const p = e.target;
        const a = rand(TAU);
        const o = i % 2 ? rand(-3, 3) : 0;
        const x = p.x + K(a) * o - S(a) * 12;
        const z = p.z - S(a) * o - K(a) * 12;
        inked(e, x, z, a, 24, 0.85, T - i * step);
        audio.play('blip', { x: p.x, z: p.z, v: 0.4, p: 0.8 + i * 0.06 });
        yield* wait(e, step, () => turn(e, 3));
      }
      yield* close(e, 0.85);
      yield* wait(e, 0.9);
    },
  },
  {
    n: 'strokes',
    w: 2,
    near: 7,

    *f(e) {
      yield* approach(e, 5, 2, 1.5);
      yield* combo(e, { r: 6, half: 1.1, lunge: 8, rec: 0.1, snd: 'swing2', hue: VI }, [
        { t: 0.56 },
        { t: 0.4, wind: 'wind2', hit: 'hit2', dir: -1 },
        {
          shape: 'line',
          len: 10,
          w: 0.95,
          t: 0.6,
          wind: 'aim',
          hit: 'stab',
          lunge: 10,
          m: 1.25,
          rec: 0.6,
          fn: (s) => e.phase > 1 && [-0.5, 0.5].forEach((o) => inked(e, s.x, s.z, s.ang + o, 12, 0.7, 0.8)),
        },
      ]);
    },
  },
  {
    // falling pens, one for every step you take
    n: 'footnote',
    w: 1.6,

    *f(e) {
      go(e, 'up', 9);
      G.ui?.bark(e.def.name, tr('bosses.quillon.bark.seeFootnote'));
      yield* wait(e, 0.5);
      const n = 8 + e.phase * 4;
      for (let i = 0; i < n; i++) {
        const p = e.target;
        const lead = i % 2 ? 0.45 : 0;
        spot(e, p.x + p.vx * lead, p.z + p.vz * lead, 1.7, {
          delay: 0.8,
          draw: needle(VI, 1.5),
          f: (x, z, r) => {
            burst(x, z, r, VI);
            audio.play('arrow', { x, z, v: 0.5, p: 0.8 });
          },
        });
        yield* wait(e, 0.25);
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'leaves',
    w: 1.5,

    *f(e) {
      const q = mid();
      yield* blink(e, q[0], q[1], 0.3);
      go(e, 'inhale', 9);
      snd(e, 'charge', 0.6, 1.2);
      yield* wait(e, 0.7, (k) => fx.rune(e.x, e.z, 3.4, RED, k, 1, 3));
      const arms = 2 + e.phase;
      const n = 22;
      const w = chance(0.5) ? 1 : -1;
      let a = aimAt(e);
      for (let i = 0; i < n; i++) {
        a += 0.26 * w;
        for (let j = 0; j < arms; j++) {
          shot(e, {
            ang: a + (j / arms) * TAU,
            sp: 5.5,
            turn: -0.35 * w,
            life: 3.4,
            c: j % 2 ? VI : GO,
            size: 0.45,
            art: 'shard',
            snd: j ? 'blip' : 'arrow',
          });
        }
        yield* wait(e, 0.12);
      }
      yield* wait(e, 0.6);
    },
  },
  {
    // four of him; three are only drawings, but drawings that throw things
    n: 'margins',
    w: 1.4,

    *f(e) {
      const q = mid();
      const o = rand(TAU);
      const P = [0, 1, 2, 3].map((i) => [q[0] + S(o + i * 1.57) * 9, q[1] + K(o + i * 1.57) * 9]);
      for (const [x, z] of P) {
        fx.art('puff', x, 0.4, z, INK, 1.8, 0, WET);
        fx.art('pool', x, 0, z, INK, 1.6, 0, WET);
      }
      yield* blink(e, ...P[0], 0.26);
      const V = 2 + e.phase;
      for (let v = 0; v < V; v++) {
        for (let i = 0; i < 4; i++) {
          const [x, z] = P[(i + v) % 4];
          if (!i) {
            yield* blink(e, x, z, 0.14);
            go(e, 'wind', 12);
          }
          const p = e.target;
          const a = Math.atan2(p.x - x, p.z - z);
          hazard({
            shape: 'cone',
            x,
            z,
            r: 6,
            half: 0.42,
            ang: a,
            delay: 0.6,
            from: e,
            draw: (h, k) => fx.show('pool', x, 0.02, z, INK, 1.5, 0, h.t, 0.5 + k * 0.5, WET),
            fn: () => {
              if (!alive(e)) return;
              for (const d of [-0.28, 0, 0.28]) {
                shot(e, { x, z, off: 1, ang: a + d, sp: 10, life: 2.4, c: VI, size: 0.45, snd: d ? 'blip' : 'arrow' });
              }
            },
          });
          yield* wait(e, 0.16);
        }
        go(e, 'hit', 36);
        yield* wait(e, 0.5);
      }
      yield* wait(e, 0.6);
    },
  },
  {
    // everything loose is drawn to the page, and then the page is turned
    n: 'gather',
    p: 2,
    w: 1.5,

    *f(e) {
      const q = mid();
      yield* blink(e, q[0], q[1], 0.3);
      go(e, 'inhale', 8);
      snd(e, 'charge', 1, 0.6);
      yield* wait(e, 1.9, (k) => {
        fx.circ(e.x, e.z, 6.2, RED, 0.95, k);
        fx.show('closing', e.x, 0.5, e.z, VI, 9 - k * 3, 0, (k * 5 * 0.34) % 0.34, 1, deep(VI));
        eachHero((p) => {
          const d = dist(e, p);
          if (d < 1.5 || d > 14) return;
          const f = (13 + k * 9) * e.dt;
          p.kx += ((e.x - p.x) / d) * f;
          p.kz += ((e.z - p.z) / d) * f;
        });
      });
      go(e, 'shut', 34);
      crash(e, e.x, e.z, 6, { c: VI, p: 0.7 });
      eachHero((p) => dist(e, p) < 6.4 && hurtHero(p, dmgOf(e, 1.4), e));
      yield* quake(e, { n: 2, r0: 8.5, step: 4, t: 0.45, gap: 0.4, c: VI });
      yield* wait(e, 0.5);
    },
  },
  {
    // first the lines, then everything between the lines
    n: 'errata',
    p: 2,
    w: 1.5,

    *f(e) {
      go(e, 'write', 14);
      G.ui?.bark(e.def.name, tr('bosses.quillon.bark.struckOut'));
      const q = mid();
      const a = rand(TAU);
      const s = a + Math.PI / 2;
      for (let v = 0; v < 3; v++) {
        for (let i = -6; i <= 6; i++) {
          if ((i + v) & 1) continue;
          inked(e, q[0] + S(s) * i * 2.4 - S(a) * 15, q[1] + K(s) * i * 2.4 - K(a) * 15, a, 30, 1.1, 1.15);
        }
        yield* close(e, 1.15);
        go(e, 'write', 14);
      }
      yield* wait(e, 0.8);
    },
  },
];

boss('quillon', {
  name: tr('bosses.quillon.name'),
  title: tr('bosses.quillon.title'),
  place: 'archive',
  hp: 3300,
  dmg: 15,
  sp: 3.6,
  r: 1.15,
  h: 6.2,
  scale: 1.3,
  soul: 0xb070ff,
  swing: 'cut',
  view: { zoom: 1.16, pitch: 0.8 },
  pose: quiPose,
  ai: (e) => fight(e, QUILLON),
  moves: QUILLON,

  init: (e) =>
    phases(
      e,
      [0.54],
      [
        function* (e) {
          yield* roar(e, VI, tr('bosses.quillon.init.writeYouAgain'));
          add('sootpriest', 1, e);
        },
      ],
    ),

  tick: (e) => {
    const p = at(e, 'bk', 0, 0.2, 0.4);
    fx.lamp(p[0], p[1], p[2], VI, 7, 1);
    if (Math.random() < 0.06) fx.art('drop', e.x + S(e.t * 5), 2, e.z + K(e.t * 5), INK, 0.35, 0, WET);
  },
});
