// The Brass Necropolis when it gets up again. Halvard: the stone has broken, and his name was on the inside all along.
// He is polite to the end: he answers, he signs, he bows. Vharok: the wings are gone and the scales have run off him. He
// drips. What he loses burns while it is hot and carries you once it is cold.
import { go } from '../foes/poses.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero, inLine } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { angOf, angTo, clamp, hypot, rand, TAU } from '../../core/utils.js';
import { RED, dmgOf, snd, strike, rush, shockring, shot } from '../foes/attacks.js';
import { approach, aimAt, dist, turn, wait } from '../foes/steering.js';
import { FI, again, at, boss, breath, crash, fight, lane, mid, poser } from './kit.js';
import { burst, deep, fall, FLOW, DUST } from './ink.js';
import { VHAROK } from './brass.js';
import { HALVARD, PALE } from './brass2.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;

// ================================================================ HALVARD, by Name
const pose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.pos('hips', 0, S(t * 1.6) * 0.03 - 0.05 - Math.abs(K(w)) * 0.05 * m, 0);
    r.set('hips', 0.05 + m * 0.1, S(w) * 0.08 * m - 0.15, 0);
    r.set('torso', 0.08 + m * 0.06, -0.1);
    r.set('chest', 0.06 + S(t * 1.6 - 0.4) * 0.03, -0.1);
    r.set('head', -0.08, 0.32 + S(t * 0.5) * 0.06);
    r.set('halo', 0, 0, S(t * 0.7) * 0.07);
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? -1 : 1;
      r.pos('f' + i, S(t * 0.9 + i) * 0.06 * s, S(t * 1.3 + i * 1.7) * 0.12, S(t * 0.7 + i * 2) * 0.08);
      r.set('f' + i, S(t * 0.6 + i) * 0.25, s * (0.3 + S(t * 0.5 + i) * 0.3), 0);
    }
    // low guard: the point trails behind him on the right, both hands at the hip
    r.set('armR', 0.1, 0.2, -0.3);
    r.set('foreR', -0.75);
    r.set('wpn', 0.85, -0.5);
    r.set('armL', -0.55, -0.75, 0.05);
    r.set('foreL', -0.95);
  },
  {
    wind: {
      hips: [0.05, -0.35, 0],
      torso: [0, -0.5, 0],
      chest: [0, -0.4, 0],
      head: [0, 1, 0],
      armR: [-1.2, -0.3, -0.9],
      foreR: [-1.2],
      wpn: [-0.5, -0.4],
      armL: [-1.35, -0.8, 0],
      foreL: [-1.1],
    },
    hit: {
      hips: [0.2, 0.25, 0],
      torso: [0.25, 0.5, 0],
      chest: [0.2, 0.45, 0],
      head: [-0.15, -0.85, 0],
      armR: [-1.4, 0.55, 0.3],
      foreR: [-0.1],
      wpn: [0.05],
      armL: [-1.4, -0.1, 0.1],
      foreL: [-0.25],
    },
    wind2: {
      hips: [0.05, 0.3, 0],
      torso: [0, 0.5, 0],
      chest: [0, 0.4, 0],
      head: [0, -0.85, 0],
      armR: [-1.35, 0.9, 0.7],
      foreR: [-0.95],
      wpn: [0.1, 0.5],
      armL: [-1.1, 0.3, 0.5],
      foreL: [-1.1],
    },
    hit2: {
      hips: [0.15, -0.25, 0],
      torso: [0.2, -0.5, 0],
      chest: [0.15, -0.45, 0],
      head: [-0.1, 0.9, 0],
      armR: [-1.4, -0.7, -0.6],
      foreR: [-0.05],
      wpn: [0.05],
      armL: [-1.4, -1.0, 0],
      foreL: [-0.4],
    },
    up: {
      $hips: [0, 0.06, -0.1],
      hips: [-0.08],
      torso: [-0.2],
      chest: [-0.25],
      head: [0.25],
      armR: [-2.85, 0.15, 0.1],
      foreR: [-0.5],
      wpn: [-0.9],
      armL: [-2.75, -0.2, -0.1],
      foreL: [-0.6],
    },
    slam: {
      $hips: [0, -0.4, 0.15],
      hips: [0.35],
      torso: [0.45],
      chest: [0.25],
      head: [-0.6],
      armR: [-1.15, 0.2, 0.1],
      foreR: [-0.05],
      wpn: [0.55],
      armL: [-1.15, -0.25, 0],
      foreL: [-0.2],
    },
    aim: {
      hips: [0.1, -0.45, 0],
      torso: [0.05, -0.5, 0],
      chest: [0, -0.2, 0],
      head: [0, 1.05, 0],
      armR: [-0.9, -0.2, -0.6],
      foreR: [-1.6],
      wpn: [0.95],
      armL: [-1.3, -0.4, 0],
      foreL: [-0.7],
    },
    stab: {
      $hips: [0, -0.22, 0.25],
      hips: [0.3, 0.2, 0],
      torso: [0.25, 0.4, 0],
      chest: [0.1, 0.3, 0],
      head: [-0.4, -0.7, 0],
      armR: [-1.5, 0.15, 0.1],
      foreR: [0],
      wpn: [0.05],
      armL: [-1.45, -0.3, 0.05],
      foreL: [-0.15],
    },
    // blade upright before the face, and not a word
    guard: (r, e) => {
      r.set('hips', 0, -0.05);
      r.set('torso', 0.02);
      r.set('chest', -0.05);
      r.set('head', 0.06, 0.05);
      r.set('armR', -0.95, 0.55, 0.25);
      r.set('foreR', -1.35);
      r.set('wpn', 0.72 + S(e.t * 3) * 0.02);
      r.set('armL', -0.95, -0.55, -0.25);
      r.set('foreL', -1.35);
    },
    // one hand on the heart, the blade held away: it is always exactly as long
    bow: {
      $hips: [0, -0.12, -0.1],
      hips: [0.25],
      torso: [0.45],
      chest: [0.35],
      head: [0.4],
      armR: [0.2, 0, -0.9],
      foreR: [-0.15],
      wpn: [1.2],
      armL: [-0.7, -0.9, 0],
      foreL: [-1.9],
    },
    // nobody was rude, and he has gone too far
    stumble: (r, e) => {
      r.pos('hips', 0, -0.5, 0.25);
      r.set('hips', 0.55, S(e.t * 2.4) * 0.06);
      r.set('torso', 0.5);
      r.set('chest', 0.3 + S(e.t * 3) * 0.04);
      r.set('head', 0.35);
      r.set('armR', -1.0, 0.2, 0);
      r.set('foreR', -0.1);
      r.set('wpn', 0.75);
      r.set('armL', -0.3, 0, 0.7);
      r.set('foreL', -0.4);
    },
    kneel: {
      $hips: [0, -0.7, 0],
      torso: [0.4],
      chest: [0.25],
      head: [0.4],
      armR: [-1.15, 0.45, 0.15],
      foreR: [-0.5],
      wpn: [3.1],
      armL: [-1.15, -0.45, -0.15],
      foreL: [-0.5],
    },
    rise: {
      $hips: [0, -0.95, 0],
      hips: [0.3],
      torso: [0.6],
      chest: [0.5],
      head: [0.6],
      armR: [-1.2, 0.45, 0.15],
      foreR: [-0.6],
      wpn: [3.1],
      armL: [-1.2, -0.45, -0.15],
      foreL: [-0.6],
    },
    roar: (r, e) => {
      r.set('torso', -0.15);
      r.set('chest', -0.3);
      r.set('head', -0.3, 0, S(e.t * 38) * 0.04);
      r.set('armR', -2.6, 0, -0.35);
      r.set('foreR', -0.1);
      r.set('wpn', -1.2);
      r.set('armL', -0.5, 0, 1.1);
      r.set('foreL', -0.4);
      for (let i = 0; i < 4; i++) r.pos('f' + i, (i % 2 ? -1 : 1) * 0.35, 0.2, -0.1);
    },
    hurt: { torso: [-0.25], chest: [-0.3], head: [-0.4], armR: [0.4, 0, -0.8], armL: [0.2, 0, 0.8], wpn: [0.7] },
  },
);

/** a stroke of light as long as it is dangerous */
const written = (w) => (x, z, _, ang, len) => {
  fx.art('lance', x, 0.8, z, PALE, len, ang, deep(PALE));
  fx.shake(0.15);
  if (w) fx.row('spike', x, z, ang, len, Math.round(len / 2.4), DUST, w, [0.1, 0.08, 0.08], 0.01, 0.4);
};

/** a line that has been struck and stays legible: pale, and as long as it is pale nobody comes to harm */
const legible = (e, x, z, ang, len, w, dur) =>
  zone({
    x,
    z,
    r: 0,
    dur,
    every: 99,
    own: 1,
    from: e,
    draw: (q, _, a) => fx.line(x, z, ang, len, w * 0.55, PALE, 0.75 * a, 1),
  });

const NAMED = [
  {
    // strike him now and he answers. Wait, and he has to begin, and nobody taught him how
    n: 'answer',
    w: 1.9,
    near: 9,

    *f(e) {
      go(e, 'guard', 13);
      snd(e, 'bell', 0.7, 1.5);
      const { hp } = e;
      let k = 0;
      let rude = false;
      while (k < 2 && !rude) {
        k += e.dt;
        turn(e, 10);
        fx.rune(e.x, e.z, 3, PALE, Math.min(1, k * 3), 1, 3);
        rude = k > 0.35 && e.hp < hp;
        yield;
      }
      if (rude) {
        snd(e, 'blip', 0.9, 0.7);
        fx.glow(e.x, 2.8, e.z, 3, PALE, 2, 8);
        yield* strike(e, { shape: 'circle', r: 5.6, t: 0.36, wind: 'wind', hit: 'hit', rec: 0.05, hue: PALE });
        yield* rush(e, { t: 0.32, len: 14, v: 38, w: 1.1, stop: 3, wind: 'aim', run: 'stab', rec: 0.1, m: 1.2 });
        yield* strike(e, { r: 7, half: 1.3, t: 0.42, wind: 'wind2', hit: 'hit2', dir: -1, rec: 0.6, hue: PALE });
        return;
      }
      yield* strike(e, {
        shape: 'line',
        len: 10,
        w: 1.2,
        t: 0.55,
        wind: 'up',
        hit: 'slam',
        lunge: 17,
        m: 1.4,
        rec: 0.15,
        snd: 'slam',
        hue: PALE,
        fn: (s) => crash(e, s.x + S(s.ang) * 6, s.z + K(s.ang) * 6, 2.8, { c: PALE }),
      });
      go(e, 'stumble', 8);
      e.vuln = 2.6;
      yield* wait(e, 2.6);
    },
  },
  {
    // everybody who took his name to the grave, one after the other from left to right, and back through the gaps
    n: 'tenThousand',
    w: 1.8,

    *f(e) {
      G.ui?.bark(e.def.name, tr('bosses.halvardRelit.bark.andSoSay'));
      const N = 9;
      const STEP = 0.3;
      for (let pass = 0; pass < 2; pass++) {
        const way = pass ? -1 : 1;
        go(e, 'aim', 12);
        const a = aimAt(e);
        const n = N - pass;
        for (let i = 0; i < n; i++) {
          lane(e, e.x, e.z, a + way * (i - (n - 1) / 2) * STEP, 18, 0.62, {
            wait: 0.1 + i * 0.075,
            delay: 0.72,
            f: written(0),
            quiet: i % 2,
            snd: 'swing2',
          });
        }
        yield* wait(e, 0.82, () => turn(e, 4));
        for (let i = 0; i < n; i++) {
          go(e, i % 2 ? 'aim' : 'stab', 46);
          e.yaw = a + way * (i - (n - 1) / 2) * STEP;
          yield* wait(e, 0.075);
        }
        yield* wait(e, 0.25);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    // three strokes, and they stay where they were written. Then he underlines them
    n: 'signature',
    w: 1.8,

    *f(e) {
      const LEN = 19;
      const W = 1.15;
      const l = [];
      const o = rand(TAU);
      for (let i = 0; i < 3; i++) {
        const p = e.target;
        const a = o + i * 1.05;
        const x = p.x - S(a) * LEN * 0.5;
        const z = p.z - K(a) * LEN * 0.5;
        l.push([x, z, a]);
        const last = 3 - i;
        lane(e, x, z, a, LEN, W, {
          delay: 0.85,
          f: written(0.8),
          m: 1.1,
          fn: () => legible(e, x, z, a, LEN, W, last * 0.62 + 0.3),
        });
        go(e, i % 2 ? 'wind2' : 'wind', 13);
        yield* wait(e, 0.5, () => turn(e, 8));
        go(e, i % 2 ? 'hit2' : 'hit', 42);
        yield* wait(e, 0.12);
      }
      go(e, 'up', 12);
      yield* wait(e, 0.75);
      for (const [x, z, a] of l) lane(e, x, z, a, LEN, W * 1.35, { delay: 0.8, f: written(1.1), m: 1.3, snd: 'slam' });
      yield* wait(e, 0.8);
      go(e, 'slam', 42);
      yield* wait(e, 1);
    },
  },
  {
    // he bows for exactly as long as he always bows
    n: 'salute',
    w: 1.7,
    far: 5,

    *f(e) {
      const n = e.hp < e.maxHp * 0.5 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        go(e, 'bow', 11);
        snd(e, 'bell', 0.6, 1.1);
        yield* wait(e, 0.95, (k) => {
          turn(e, 11);
          fx.line(e.x, e.z, e.yaw, 17, 1.25, RED, 0.6 + k * 0.4, k);
        });
        yield* rush(e, {
          t: 0.12,
          track: 0,
          len: 17,
          v: 75,
          w: 1.25,
          wind: 'aim',
          run: 'stab',
          m: 1.4,
          rec: 0.15,
          end: (o) => fx.art('lance', o.x - S(o.yaw) * 15, 1, o.z - K(o.yaw) * 15, PALE, 16, o.yaw, deep(PALE)),
        });
      }
      yield* wait(e, 0.9);
    },
  },
  {
    // the lesson he gave you before, with a blade twice as long, and the names go on without it
    n: 'lessonAgain',
    w: 2,
    near: 8,

    *f(e) {
      yield* approach(e, 5.5, 1.6, 1.8);
      const o = { r: 7.2, half: 1.05, lunge: 7, rec: 0.05, snd: 'heavy', hue: PALE };
      yield* strike(e, { ...o, t: 0.48 });
      yield* strike(e, { ...o, t: 0.32, wind: 'wind2', hit: 'hit2', dir: -1 });
      yield* strike(e, {
        ...o,
        shape: 'line',
        len: 11,
        w: 1.2,
        t: 1.05,
        track: 0.85,
        wind: 'up',
        hit: 'slam',
        m: 1.4,
        rec: 0.8,
        snd: 'slam',
        fn: (s) => {
          crash(e, s.x + S(s.ang) * 6, s.z + K(s.ang) * 6, 3, { c: PALE });
          for (const a of [-0.7, -0.35, 0, 0.35, 0.7]) {
            shot(e, {
              ang: s.ang + a,
              sp: 12,
              life: 1.8,
              r: 0.75,
              size: 1.15,
              c: PALE,
              art: 'crest',
              wall: false,
              off: 2,
            });
          }
        },
      });
    },
  },
  again(HALVARD, 'roll', { w: 1.4 }),
];

boss('halvardRelit', {
  name: tr('bosses.halvardRelit.name'),
  title: tr('bosses.halvardRelit.title'),
  line: tr('bosses.halvardRelit.line'),
  place: 'tombs',
  hall: 'names',
  hp: 2100,
  dmg: 17.2,
  sp: 5,
  r: 0.95,
  h: 5.4,
  scale: 1.62,
  soul: 0xbfe0ff,
  hue: 0x86e6ff,
  swing: 'reap',
  view: { zoom: 1.14, pitch: 0.82 },
  thud: 0.35,
  stride: 0.75,
  stepT: 0.22,
  lift: 0.25,
  pose,
  ai: (e) => fight(e, NAMED),
  moves: NAMED,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
  },

  wake: (e, k) => {
    // the stone flies off him in pieces
    if (Math.random() > 0.5 || k > 0.6) return;
    const a = Math.random() * TAU;
    fx.art('rubble', e.x + S(a) * (1 + k * 5), 0.2, e.z + K(a) * (1 + k * 5), DUST, 0.9, 0, [0.1, 0.08, 0.08], a > 3);
  },

  tick: (e) => {
    fx.lamp(e.x, 3.6, e.z, PALE, 9, 1.1);
  },
});

// ================================================================ VHAROK, the Open Furnace
const SIDES = [
  ['L', 1],
  ['R', -1],
];

const neck = (r, x, y = 0, h = 0) => {
  r.set('n1', x * 0.4, y * 0.33);
  r.set('n2', x * 0.35, y * 0.33);
  r.set('n3', x * 0.25, y * 0.33);
  r.set('head', h);
};

/** the hammer hangs over his back: up is how far every link bends, side how far it swings */
const tail = (r, e, up, side = 0, wag = 0.1) => {
  for (let i = 1; i < 6; i++) r.set('t' + i, up, side + S(e.t * 1.2 - i * 0.6) * wag);
};

const doors = (r, k) => SIDES.forEach(([q, s]) => r.set('door' + q, 0, s * k));

const stumps = (r, a) => SIDES.forEach(([q, s]) => r.set('wa' + q, 0, 0, s * a));

const vhaPose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.pos('body', 0, -0.45 + S(t * 1.5) * 0.05, 0);
    r.set('body', S(t * 1.5) * 0.015, S(w) * 0.09 * m, S(w) * 0.05 * m);
    r.set('chest', S(t * 1.5 - 0.4) * 0.03, -S(w) * 0.12 * m);
    r.set('rear', 0, S(w) * 0.1 * m);
    neck(r, 0.15 + m * 0.2 + S(t * 1.2) * 0.05, S(t * 0.7) * 0.35 - S(w) * 0.1 * m, -0.05);
    r.set('jaw', 0.14 + Math.max(0, S(t * 1.5)) * 0.1);
    tail(r, e, 0.17, 0, 0.12);
    doors(r, 0.12 + Math.max(0, S(t * 3)) * 0.06);
    stumps(r, S(t * 2.1) * 0.12);
    r.sc('core', 1 + S(t * 5) * 0.04);
  },
  {
    wind: (r) => {
      r.set('body', -0.1, -0.22);
      r.set('chest', -0.12, -0.35);
      neck(r, -0.6, 0.5, 0.4);
      r.set('jaw', 0.35);
    },
    hit: (r) => {
      r.pos('body', 0, -0.4, 0.5);
      r.set('body', 0.08, 0.22);
      r.set('chest', 0.12, 0.3);
      neck(r, 0.85, -0.4, -0.45);
      r.set('jaw', 0.6);
    },
    wind2: (r) => {
      r.set('body', -0.1, 0.22);
      r.set('chest', -0.12, 0.35);
      neck(r, -0.6, -0.5, 0.4);
      r.set('jaw', 0.35);
    },
    hit2: (r) => {
      r.pos('body', 0, -0.4, 0.5);
      r.set('body', 0.08, -0.22);
      r.set('chest', 0.12, -0.3);
      neck(r, 0.85, 0.4, -0.45);
      r.set('jaw', 0.6);
    },
    bitew: (r) => {
      r.pos('body', 0, -0.4, -0.5);
      neck(r, -1.0, 0, 0.7);
      r.set('jaw', 0.8);
    },
    bite: (r) => {
      r.pos('body', 0, -0.5, 0.8);
      r.set('body', 0.1);
      neck(r, 1.2, 0, -0.75);
      r.set('jaw', 0.05);
    },
    tailw: (r, e) => {
      r.pos('body', 0, -0.6, 0);
      r.set('body', 0, -0.25);
      neck(r, 0.1, -0.8);
      tail(r, e, 0.02, 0.3, 0);
    },
    tail: (r, e) => {
      r.pos('body', 0, -0.55, 0);
      tail(r, e, 0, -0.22, 0);
      neck(r, 0.2, 0.5);
    },
    // he looks over his shoulder, and the hammer goes up
    hammerw: (r, e) => {
      r.pos('body', 0, -0.65, 0.2);
      r.set('body', 0.12);
      r.set('rear', 0.15);
      neck(r, 0.1, 1.5, 0.1);
      r.set('jaw', 0.3);
      tail(r, e, 0.46 + S(e.t * 30) * 0.006, 0, 0.02);
    },
    hammer: (r, e) => {
      r.pos('body', 0, -0.35, -0.3);
      r.set('body', -0.1);
      r.set('rear', -0.12);
      neck(r, -0.2, 1.3, 0.1);
      r.set('jaw', 0.6);
      tail(r, e, -0.03, 0, 0);
    },
    pourw: (r, e) => {
      r.pos('body', 0, -0.1, -0.45);
      r.set('body', -0.25);
      r.set('chest', -0.1);
      neck(r, -0.85, 0, 0.75 + S(e.t * 32) * 0.03);
      r.set('jaw', 0.3);
      r.sc('core', 1.2);
    },
    pour: (r, e) => {
      r.pos('body', 0, -0.5, 0.3);
      r.set('body', 0.06);
      neck(r, 0.95, 0, -0.1 + S(e.t * 28) * 0.03);
      r.set('jaw', 0.95);
      doors(r, 0.5);
    },
    // both doors open, and everything goes in
    inhale: (r, e) => {
      r.pos('body', 0, 0.15, -0.4);
      r.set('body', -0.38);
      r.set('chest', -0.2);
      neck(r, -0.3, 0, 0.5 + S(e.t * 34) * 0.03);
      r.set('jaw', 0.7);
      doors(r, 2.1);
      stumps(r, 0.5 + S(e.t * 26) * 0.05);
      r.sc('core', 1.15 + S(e.t * 20) * 0.08);
    },
    breath: (r, e) => {
      r.pos('body', 0, -0.05, 0.1);
      r.set('body', -0.32);
      r.set('chest', -0.1);
      neck(r, -0.75, S(e.t * 3) * 0.2, 0.5);
      r.set('jaw', 0.9);
      doors(r, 2.5);
      r.sc('core', 1.35 + S(e.t * 30) * 0.08);
    },
    // burnt out for the moment, and the door will not shut
    agape: (r, e) => {
      r.pos('body', 0, -0.75, 0);
      r.set('body', -0.2, 0, S(e.t * 2.2) * 0.04);
      r.set('chest', -0.12);
      neck(r, 0.5, S(e.t * 1.6) * 0.3, -0.2);
      r.set('jaw', 0.6);
      doors(r, 2.3);
      tail(r, e, -0.04, 0, 0.04);
      r.sc('core', 1.05 + S(e.t * 4) * 0.12);
    },
    up: (r, e) => {
      r.pos('body', 0, 0.5, -0.5);
      r.set('body', -0.6);
      neck(r, 0.1, 0, 0.5);
      r.set('jaw', 0.5);
      tail(r, e, 0.05);
      stumps(r, 0.6);
    },
    slam: (r) => {
      r.pos('body', 0, -0.95, 0);
      r.set('body', 0.1);
      neck(r, 0.6, 0, -0.4);
      r.set('jaw', 0.6);
      doors(r, 0.9);
    },
    rise: (r, e) => {
      r.pos('body', 0, -1.45, 0);
      neck(r, 1.4, 0.7, -0.8);
      tail(r, e, -0.05, -0.35, 0);
      stumps(r, -0.7);
      r.sc('core', 0.6);
    },
    roar: (r, e) => {
      r.pos('body', 0, 0.35, -0.4);
      r.set('body', -0.45);
      r.set('chest', -0.15);
      neck(r, -0.35, S(e.t * 3) * 0.2, 0.05 + S(e.t * 40) * 0.05);
      r.set('jaw', 1.05);
      tail(r, e, 0.3, 0, 0.2);
      doors(r, 2);
      stumps(r, 0.7);
      r.sc('core', 1.3);
    },
    hurt: (r) => {
      neck(r, -0.6, 0.5, -0.3);
      r.set('jaw', 0.7);
      doors(r, 1);
    },
  },
);

// ------------------------------------------------------------ the iron he loses
const MELT = [1.1, 0.33, 0.05]; // darker than FI: a whole river of that would be white
const COLD = [0.5, 0.56, 0.66];
const COLD2 = [0.05, 0.05, 0.08];
const PLATE = 2.15; // how far one spreads
const HOT = 2.4; // seconds until it carries somebody
const MOST = 6;

const isCold = (q) => q.t > q.hot;

/** iron on the floor. It burns, and then it is a place to stand on */
function drip(e, x, z, hot = HOT) {
  if (G.arena.sdf(x, z) > -1.2 || e.plates.some((q) => hypot(q.x - x, q.z - z) < PLATE * 1.3)) return;
  e.plates.push({ x, z, t: 0, hot, turn: Math.random() * TAU, bite: 0 });
  if (e.plates.length > MOST) shatter(e, e.plates[0], 0);
}

/** a blow like that and it is scrap */
function shatter(e, q, n = 7) {
  e.plates.splice(e.plates.indexOf(q), 1);
  fx.art('rubble', q.x, 0, q.z, COLD, PLATE * 0.8, 0, COLD2);
  if (!n) return;
  snd(q, 'slam', 0.8, 1.5);
  const a = rand(TAU);
  for (let i = 0; i < n; i++) {
    shot(e, {
      x: q.x,
      z: q.z,
      off: 0.8,
      ang: a + (i / n) * TAU,
      sp: 8.5,
      life: 1.5,
      c: FI,
      size: 0.5,
      snd: i ? 'blip' : 'fire',
    });
  }
}

const onPlate = (e, p, pad = 0.15) => e.plates.some((q) => isCold(q) && hypot(p.x - q.x, p.z - q.z) < PLATE + pad);

function tickPlates(e, dt) {
  for (const q of e.plates) {
    q.t += dt;
    q.bite -= dt;
    const k = clamp(q.t / q.hot, 0, 1);
    const spread = PLATE * Math.min(1, q.t * 3 + 0.3);
    fx.show('plate', q.x, 0, q.z, FI, spread, q.turn, k * 0.99, 1, deep(FI));
    if (k === 1) continue;
    fx.lamp(q.x, 0.6, q.z, FI, 5, (1 - k) * 1.6);
    fx.ring(q.x, q.z, PLATE, RED, 0.9, 0.12);
    if (q.t < 0.35 || q.bite > 0) continue;
    q.bite = 0.4;
    eachHero((p) => hypot(p.x - q.x, p.z - q.z) < PLATE + 0.1 && hurtHero(p, dmgOf(e, 0.4), e, { dot: true }));
  }
}

/** iron runs over the floor in a line, stays, and leaves plates where it was deepest */
function river(e, x, z, ang, len, w, delay) {
  const T = 2.6;
  const V = 26;
  let bite = 0;
  return zone({
    x,
    z,
    r: 1,
    dur: delay + T,
    every: 99,
    own: 1,
    from: e,
    move: (o, dt) => {
      if (o.t < delay) return;
      if (!o.flows) {
        o.flows = true;
        snd(e, 'beam', 1, 0.5);
        fx.shake(0.4);
      }
      o.far = Math.min(len, (o.t - delay) * V);
      bite -= dt;
      if (bite > 0) return;
      bite = 0.3;
      eachHero((p) => inLine({ x: p.x, z: p.z, r: 0.2 }, x, z, ang, o.far, w) && hurtHero(p, dmgOf(e, 0.75), e));
    },
    draw: (o) => {
      if (!o.flows) return fx.line(x, z, ang, len, w, RED, 0.95, o.t / delay);
      const thin = clamp((o.dur - o.t) * 2.5, 0, 1);
      fx.line(x, z, ang, o.far, w, RED, 0.6 * thin, 1);
      fx.ray(FLOW.fire, x, 0.25, z, x + S(ang) * o.far, 0.25, z + K(ang) * o.far, w * 0.62, MELT, deep(FI), thin);
      for (let d = 2; d < o.far; d += 4.5) fx.lamp(x + S(ang) * d, 0.8, z + K(ang) * d, FI, 6, 1.4 * thin);
      if (Math.random() < 0.6) {
        const d = Math.random() * o.far;
        fx.art('blaze', x + S(ang) * d, 0, z + K(ang) * d, FI, 0.5, 0, deep(FI), Math.random() < 0.5, 0.5);
      }
    },
    end: () => {
      for (let d = 5; d < len; d += 6.5) drip(e, x + S(ang) * d, z + K(ang) * d, 0.9);
    },
  });
}

/** the floor of the whole hall, except where the iron has gone cold */
function flood(e, delay, stays) {
  const q = mid();
  const R = 17;
  let bite = 0;
  const spots = [];
  for (let x = -14; x <= 14; x += 4) {
    for (let z = -14; z <= 14; z += 4) {
      const X = q[0] + x + (((z + 14) / 4) % 2) * 2;
      const Z = q[1] + z;
      if (G.arena.sdf(X, Z) < -0.6 && !e.plates.some((o) => hypot(o.x - X, o.z - Z) < PLATE + 1.4)) spots.push([X, Z]);
    }
  }
  return zone({
    x: q[0],
    z: q[1],
    r: 1,
    dur: delay + stays,
    every: 99,
    own: 1,
    from: e,
    move: (o, dt) => {
      if (o.t < delay) return;
      bite -= dt;
      if (bite > 0) return;
      const first = !o.up;
      o.up = true;
      bite = 0.35;
      eachHero(
        (p) => !onPlate(e, p) && hurtHero(p, dmgOf(e, first ? 1.3 : 0.45), e, first ? undefined : { dot: true }),
      );
      if (!first) return;
      snd(o, 'boom', 1, 0.5);
      fx.shake(0.8);
      fx.ripple(FLOW.fire, o.x, o.z, 1, R, 0.55, FI, deep(FI), 1);
    },
    draw: (o) => {
      const k = Math.min(1, o.t / delay);
      const heat = o.up ? clamp((o.dur - o.t) * 3, 0, 1) : 0;
      fx.circ(o.x, o.z, R, RED, o.up ? 0.5 * heat : 0.35 + k * 0.4, k);
      for (const p of e.plates) {
        if (!isCold(p)) continue;
        fx.ring(p.x, p.z, PLATE + 0.25, PALE, 1, 0.16);
        fx.lamp(p.x, 1.2, p.z, PALE, 5, 1.2);
      }
      if (!heat) return;
      spots.forEach(([x, z], i) => {
        fx.show('burn', x, 0, z, MELT, 2.5, i * 1.7, o.t + i * 0.21, heat, deep(FI));
        if (i % 3 === 0) fx.show('blaze', x, 0, z, MELT, 0.75, 0, (o.t * 0.9 + i * 0.17) % 0.6, heat, deep(FI), i % 2);
        if (i % 6 === 0) fx.lamp(x, 1, z, FI, 8, 1.8 * heat);
      });
    },
  });
}

const FURNACE = [
  {
    // two rivers, and the second one comes from the side you have just run to
    n: 'pour',
    w: 1.9,

    *f(e) {
      for (let i = 0; i < 2; i++) {
        go(e, 'pourw', 10);
        snd(e, 'charge', 0.8, 0.6);
        yield* wait(e, i ? 0.25 : 0.4, () => turn(e, 6));
        const p = e.target;
        e.yaw = angOf(p.x + p.vx * 0.25 - e.x, p.z + p.vz * 0.25 - e.z);
        river(e, e.x + S(e.yaw) * 3, e.z + K(e.yaw) * 3, e.yaw, 24, 1.7, 0.85);
        yield* wait(e, 0.85, (k) => {
          const m = at(e, 'jaw', 0, 0.15, 0.8);
          fx.show('ball', m[0], m[1], m[2], FI, 0.35 + k * 0.6, 0, k, 1, deep(FI));
        });
        go(e, 'pour', 22);
        yield* wait(e, 0.75, () => {
          const m = at(e, 'jaw', 0, 0, 0.8);
          fx.ray(FLOW.fire, m[0], m[1], m[2], e.x + S(e.yaw) * 4, 0.2, e.z + K(e.yaw) * 4, 0.7, FI, deep(FI));
        });
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // he turns his back on you. That is not a courtesy
    n: 'hammerTail',
    w: 1.8,

    *f(e) {
      const R = 3.9;
      for (let i = 0; i < 3; i++) {
        go(e, 'hammerw', 11);
        snd(e, 'charge', 0.5, 0.7);
        let d = 0;
        let [x, z] = [0, 0];
        yield* wait(e, i ? 0.72 : 1.05, (k) => {
          if (k < 0.68) {
            e.yaw = angTo(e.yaw, aimAt(e) + Math.PI, 7 * e.dt);
            d = clamp(dist(e), 5, 9.2);
          }
          [x, z] = [e.x - S(e.yaw) * d, e.z - K(e.yaw) * d];
          fx.circ(x, z, R, RED, 0.95, k);
        });
        go(e, 'hammer', 40);
        yield* wait(e, 0.07);
        crash(e, x, z, R, { c: COLD, p: 0.7 });
        eachHero((p) => hypot(p.x - x, p.z - z) < R + 0.3 && hurtHero(p, dmgOf(e, 1.25), e));
        for (const q of [...e.plates]) if (hypot(q.x - x, q.z - z) < R + PLATE * 0.6) shatter(e, q);
        if (i === 2) shockring(x, z, { r0: R, r1: 15, v: 9, dmg: dmgOf(e, 0.8), from: e, c: FI });
        yield* wait(e, 0.3);
      }
      yield* wait(e, 0.5);
    },
  },
  {
    // he fills the furnace, he empties it, and then for a while the door will not shut
    n: 'stoke',
    w: 2.1,

    *f(e) {
      const LEN = 14;
      const T = 1.9;
      const OPEN = 3;
      G.ui?.bark(e.def.name, tr('bosses.vharokRelit.bark.moreAir'));
      const fire = breath(e, {
        len: LEN,
        half: 0.62,
        sweep: 0.9,
        t: T,
        d: 1.9,
        c: FI,
        m: 1.05,
        from: ['core', 0, 0, 0.8],
        zone: 2.2,
        zr: 1.3,
        rec: 0.05,
      });
      for (let k = 0; !fire.next().done; k += e.dt) {
        if (k < T - 0.25) {
          eachHero((p) => {
            const a = angOf(e.x - p.x, e.z - p.z);
            if (dist(e, p) < 3.4) return;
            p.kx += S(a) * 25 * e.dt;
            p.kz += K(a) * 25 * e.dt;
          });
          const m = at(e, 'core', 0, 0, 0.8);
          for (let i = 0; i < 2; i++) {
            const a = e.yaw + (Math.random() - 0.5) * 1.6;
            const d = 5 + Math.random() * 9;
            const [x, z] = [e.x + S(a) * d, e.z + K(a) * d];
            fx.streak(x, 0.8, z, (m[0] - x) * 0.2, (m[1] - 0.8) * 0.2, (m[2] - z) * 0.2, 0.07, FI, 0.9);
          }
        }
        yield;
      }
      snd(e, 'boom', 0.6, 0.6);
      go(e, 'agape', 8);
      e.vuln = OPEN;
      yield* wait(e, OPEN);
    },
  },
  {
    // four castings, time to let them cool, and then everything else is under iron
    n: 'floodTheMoulds',
    w: 1.7,

    *f(e) {
      const q = mid();
      G.ui?.bark(e.def.name, tr('bosses.vharokRelit.bark.moulds'));
      go(e, 'up', 9);
      snd(e, 'charge', 1, 0.5);
      for (const o of [...e.plates]) if (hypot(o.x - q[0], o.z - q[1]) > 13) shatter(e, o, 0);
      const a = rand(TAU);
      const p = e.target;
      const near = angOf(q[0] - p.x, q[1] - p.z);
      const casts = [[p.x + S(near) * 3.6, p.z + K(near) * 3.6]];
      for (let i = 0; i < 3; i++) casts.push([q[0] + S(a + i * 2.1) * 8, q[1] + K(a + i * 2.1) * 8]);
      casts.forEach(([x, z], i) =>
        hazard({
          x,
          z,
          r: PLATE,
          wait: i * 0.12,
          delay: 0.95,
          dmg: dmgOf(e, 0.9),
          from: e,
          draw: fall('meteor', FI, 1.3),
          fn: (h) => {
            burst(h.x, h.z, PLATE, FI);
            snd(h, 'boom', 0.5, 0.9);
            e.plates = e.plates.filter((o) => hypot(o.x - h.x, o.z - h.z) > PLATE * 1.3);
            drip(e, h.x, h.z, 1);
          },
        }),
      );
      yield* wait(e, 1.5);
      go(e, 'slam', 32);
      snd(e, 'slam', 1, 0.6);
      fx.shake(0.6);
      yield* wait(e, 0.75);
      go(e, 'up', 8);
      flood(e, 2, 1.5);
      yield* wait(e, 1.95);
      go(e, 'slam', 34);
      yield* wait(e, 1.6);
      for (const o of [...e.plates]) shatter(e, o, 0);
      yield* wait(e, 0.8);
    },
  },
  again(VHAROK, 'claws', { w: 1.8 }),
  again(VHAROK, 'tail', { w: 1.1 }),
];

boss('vharokRelit', {
  name: tr('bosses.vharokRelit.name'),
  title: tr('bosses.vharokRelit.title'),
  line: tr('bosses.vharokRelit.line'),
  place: 'foundry',
  hall: 'molten',
  hp: 2550,
  dmg: 18,
  sp: 3.9,
  r: 1.7,
  h: 4.8,
  scale: 1.25,
  soul: 0xff6a24,
  view: { zoom: 1.3, pitch: 0.82 },
  thud: 1.2,
  stride: 1.05,
  stepT: 0.28,
  lift: 0.5,
  pose: vhaPose,
  ai: (e) => fight(e, FURNACE),
  moves: FURNACE,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
    e.plates = [];
    e.next = 2.5;
  },

  wake: (e) => {
    if (Math.random() > 0.35) return;
    const a = Math.random() * TAU;
    const d = 1.5 + Math.random() * 2.5;
    fx.art('blaze', e.x + S(a) * d, 0, e.z + K(a) * d, FI, 1.1, 0, deep(FI), Math.random() < 0.5);
  },

  tick: (e, dt) => {
    const m = at(e, 'core', 0, 0, 0.9);
    fx.lamp(m[0], m[1], m[2], FI, 10, 1.8 + S(e.t * 11) * 0.2);
    tickPlates(e, dt);
    if (Math.random() < 0.4) {
      const j = at(e, Math.random() < 0.5 ? 'jaw' : 'core', 0, 0, 0.6);
      fx.mote(j[0], j[1], j[2], FI, 0.07, 0.8, -1.6);
    }
    if (e.inv > 1) return; // still getting up
    e.next -= dt;
    if (e.next > 0) return;
    e.next = 2.6;
    const c = at(e, 'chest', 0, 0, 1.6);
    drip(e, c[0], c[2]);
  },
});
