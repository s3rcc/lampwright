// The Brass Necropolis when it gets up again. Halvard: the stone has broken, and his name was on the inside all along.
// He is polite to the end: he answers, he signs, he bows.
import { go } from '../foes/poses.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { zone } from '../combat/hazards.js';
import { rand, TAU } from '../../core/utils.js';
import { RED, snd, strike, rush, shot } from '../foes/attacks.js';
import { approach, aimAt, turn, wait } from '../foes/steering.js';
import { again, boss, crash, fight, lane, poser } from './kit.js';
import { deep, DUST } from './ink.js';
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
