// The Brass Necropolis when it gets up again. Halvard: the stone has broken, and his name was on the inside all along.
// He is polite to the end: he answers, he signs, he bows. Vharok: the wings are gone and the scales have run off him. He
// drips. What he loses burns while it is hot and carries you once it is cold. Quillon: a great bird of wet ink, and the
// ink runs after you along the way you have walked. Brannock: the boiler has burst, he was in it, and nothing cools him any
// more but whoever strikes his valves. Ossuar: he has climbed out of his grave, and there is nothing below his ribs. He puts up
// gravestones, and they stop his blows as well as yours. Noon: Cinder and Rime have taken each other by the hand, and there is
// one dancer with four arms. The floor is the face of a clock, half hot and half cold, and at every stroke it goes on.
import { go } from '../foes/poses.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero, inLine } from '../combat/space.js';
import { hurtHero, killEnemy } from '../combat/blows.js';
import { afflict } from '../afflict.js';
import { PROC } from '../combat/damage.js';
import { angDiff, angOf, angTo, clamp, damp, hypot, rand, rgb, TAU } from '../../core/utils.js';
import { RED, dmgOf, done, snd, strike, rush, shockring, shot, blink } from '../foes/attacks.js';
import { approach, aimAt, dist, move, turn, wait } from '../foes/steering.js';
import { DEF } from '../foes/registry.js';
import { spawnFoe } from '../foes/spawn.js';
import { FI, GO, IC, VI, again, at, boss, breath, crash, fight, lane, local, mid, poser, spot } from './kit.js';
import { burst, deep, fall, FLOW, DUST } from './ink.js';
import { CINDER, OSSUAR, RIME, VHAROK } from './brass.js';
import { BRANNOCK, GREY, HALVARD, INK, PALE, QUILLON, STEAM, WET } from './brass2.js';
import { PALMS, PETALS, TAIL } from '../../models/bosses/relit-brass.js';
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

// ================================================================ QUILLON, the Last Page
const LATE = 2.6; // seconds between you and the ink that follows you
const STAYS = 2.1; // seconds until it has dried
const LOST = 3.4; // seconds he needs to find his face again

const BOTH = [
  ['L', 1],
  ['R', -1],
];
/** f(side) says how the upper arm, the forearm and the hand of a wing lie, and how far its pages are spread */
const wing = (r, f) => {
  for (const [q, s] of BOTH) {
    const [a, b, c, fan = 0] = f(s);
    r.set('wa' + q, ...a);
    r.set('wb' + q, ...b);
    r.set('wc' + q, ...c);
    r.set('pa' + q, 0, s * fan * 0.2);
    r.set('pb' + q, 0, 0);
    r.set('pc' + q, 0, -s * fan * 0.15);
    r.set('pd' + q, 0, -s * fan * 0.3);
  }
};
const folded = (t) => (s) => [
  [0.15, s * 0.75, s * (0.35 + S(t * 1.5) * 0.04)],
  [0, -s * 1.75, s * 0.1],
  [0, s * 1.45, 0],
  -1,
];
/** spread: how far forward (-1 to 1), how high */
const spread =
  (fwd, up, fan = 1) =>
  (s) => [
    [0, -s * fwd * 0.6, s * up * 0.7],
    [0, -s * fwd * 0.5, s * up * 0.25],
    [0, -s * fwd * 0.4, -s * up * 0.15],
    fan,
  ];

/** the neck: how far it stoops, and how far it is turned */
const nape = (r, stoop, turned = 0, look = 0) => {
  r.set('n1', stoop * 0.6, turned * 0.4);
  r.set('n2', stoop * 0.5 - 0.15, turned * 0.35);
  r.set('n3', stoop * 0.2 + 0.1, turned * 0.25);
  r.set('head', look - stoop * 0.7);
};

const beat = (r, e, fast, high, fwd = 0) => {
  const a = S(e.t * fast);
  wing(r, (s) => [
    [0, -s * fwd * 0.6, s * (0.25 + a * high)],
    [0, -s * fwd * 0.3, s * (0.1 + S(e.t * fast - 0.7) * high * 0.6)],
    [0, 0, s * S(e.t * fast - 1.3) * high * 0.7],
    0.6,
  ]);
};

const quiPose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.sc('lost', 0.01);
    r.pos('hips', 0, S(t * 1.6) * 0.06 - Math.abs(K(w)) * 0.1 * m, 0);
    r.set('hips', 0.12 + m * 0.12, S(w) * 0.06 * m, S(t * 0.9) * 0.02);
    r.set('chest', -0.12 + S(t * 1.6 - 0.4) * 0.04, S(t * 0.7) * 0.06);
    nape(r, 0.15 + S(t * 1.1) * 0.08 + S(w * 2) * 0.12 * m, S(t * 0.6) * 0.5, 0.1);
    r.set('head', 0.1, S(t * 0.8) * 0.3, S(t * 0.5) * 0.3);
    r.set('t1', 0.1 + S(t * 1.3) * 0.06);
    wing(r, folded(t));
  },
  {
    // one wing is drawn back over the shoulder, and then it cuts
    wind: (r) => {
      r.set('chest', -0.1, -0.5);
      nape(r, 0.2, 0.7);
      wing(r, (s) => (s < 0 ? spread(-1.1, 1.3)(s) : folded(0)(s)));
    },
    hit: (r) => {
      r.set('hips', 0.3);
      r.set('chest', 0.3, 0.7);
      nape(r, 0.5, -0.6);
      wing(r, (s) => (s < 0 ? spread(1.5, -0.45)(s) : spread(-0.8, 0.5)(s)));
    },
    wind2: (r) => {
      r.set('chest', -0.1, 0.5);
      nape(r, 0.2, -0.7);
      wing(r, (s) => (s > 0 ? spread(-1.1, 1.3)(s) : folded(0)(s)));
    },
    hit2: (r) => {
      r.set('hips', 0.3);
      r.set('chest', 0.3, -0.7);
      nape(r, 0.5, 0.6);
      wing(r, (s) => (s > 0 ? spread(1.5, -0.45)(s) : spread(-0.8, 0.5)(s)));
    },
    // the neck is a pen
    aim: (r) => {
      r.set('hips', -0.1);
      r.set('chest', -0.45);
      r.set('n1', -0.9);
      r.set('n2', 0.5);
      r.set('n3', 1.2);
      r.set('head', 0.35);
      wing(r, spread(-0.6, 0.9, 0.4));
    },
    stab: (r) => {
      r.pos('hips', 0, -0.35, 0.4);
      r.set('hips', 0.45);
      r.set('chest', 0.35);
      r.set('n1', 0.75);
      r.set('n2', 0.35);
      r.set('n3', 0.15);
      r.set('head', -0.35);
      wing(r, spread(-1, 0.4, 0.2));
    },
    up: (r, e) => {
      r.pos('hips', 0, 0.3, 0);
      r.set('chest', -0.5);
      nape(r, -0.35, 0, -0.2);
      wing(r, spread(-0.1, 1.5 + S(e.t * 7) * 0.06));
    },
    // he writes with the whole head
    write: (r, e) => {
      r.set('hips', 0.25);
      r.set('chest', 0.15, S(e.t * 6) * 0.12);
      r.set('n1', 0.7, S(e.t * 6) * 0.45);
      r.set('n2', 0.5, S(e.t * 6 - 0.4) * 0.35);
      r.set('n3', 0.2 + S(e.t * 12) * 0.1);
      r.set('head', -0.3);
      wing(r, spread(0.1, 0.55 + S(e.t * 3) * 0.05));
    },
    // both wings over the whole of the page
    lift: (r) => {
      r.pos('hips', 0, 0.2, 0);
      r.set('chest', -0.35, 0.25);
      nape(r, 0, -0.4);
      wing(r, spread(-0.7, 1.25));
    },
    turned: (r) => {
      r.pos('hips', 0, -0.3, 0);
      r.set('chest', 0.35, -0.3);
      nape(r, 0.4, 0.3);
      wing(r, spread(1.1, -0.35));
    },
    air: (r, e) => {
      r.set('hips', 0.15);
      r.set('chest', -0.1);
      nape(r, 0.5);
      beat(r, e, 17, 0.75);
    },
    // he lets go of his shape: a drop, a pool, or no more than a mask on the floor
    drop: (r) => {
      r.sc('hips', 0.01);
    },
    lost: (r, e) => {
      r.sc('hips', 0.01);
      r.sc('lost', 1);
      r.set('lost', 0, S(e.t * 2.4) * 0.5, S(e.t * 17) * 0.05);
    },
    kneel: (r) => {
      r.pos('hips', 0, -1.2, 0);
      r.set('chest', 0.5);
      nape(r, 0.9);
      wing(r, spread(0.2, -0.5));
    },
    // the book has closed on him. Then it opens
    rise: (r, e) => {
      r.pos('hips', 0, -1.35, 0);
      r.set('hips', 0.35);
      r.set('chest', 0.45);
      r.set('n1', 1.1);
      r.set('n2', 0.9);
      r.set('n3', 0.7);
      wing(r, (s) => [[0, -s * 0.9, -s * 0.35], [0, -s * 1.5, 0], [0, -s * 0.6, S(e.t * 11) * 0.05], -0.6]);
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.25, 0);
      r.set('chest', -0.5);
      nape(r, -0.3, 0, -0.1);
      r.add('head', 0, 0, S(e.t * 38) * 0.08);
      beat(r, e, 24, 0.16);
      for (const [q, s] of BOTH) r.add('wa' + q, 0, 0, s * 0.45);
    },
    hurt: (r) => {
      r.pos('hips', 0, -0.4, 0);
      r.set('chest', -0.4);
      nape(r, -0.5, 0.5, -0.4);
      wing(r, spread(-0.8, -0.1));
    },
  },
);

/** ink runs where you have walked, a little later. Whoever crosses his own path steps into it */
function runInk(e, dt) {
  e.paths ||= new Map();
  eachHero((p) => {
    let l = e.paths.get(p);
    if (!l) e.paths.set(p, (l = []));
    const last = l[l.length - 1];
    if (!last || e.t - last.t > 0.42 || hypot(p.x - last.x, p.z - last.z) > 0.7) {
      l.push({ x: p.x, z: p.z, t: e.t, a: Math.random() * TAU });
    }
    while (l.length && e.t - l[0].t > LATE + STAYS) l.shift();
  });
  e.burnt = Math.max(0, (e.burnt || 0) - dt);
  for (const l of e.paths.values()) {
    for (const o of l) {
      const age = e.t - o.t;
      if (age < LATE - 0.8) continue;
      if (age < LATE) {
        fx.circ(o.x, o.z, 0.75, RED, 0.5, 1 - (LATE - age) / 0.8);
        continue;
      }
      const a = Math.min(1, (age - LATE) * 6, (LATE + STAYS - age) * 2);
      fx.show('ink', o.x, 0, o.z, INK, 1.15 * (0.5 + a * 0.5), o.a, e.t % 1, a, WET);
      fx.circ(o.x, o.z, 0.75, RED, 0.55 * a, 1);
      if (a < 0.6 || e.burnt) continue;
      eachHero((p) => {
        if (hypot(p.x - o.x, p.z - o.z) > 0.95 || !hurtHero(p, dmgOf(e, 0.5), e)) return;
        e.burnt = 0.7;
        fx.art('splat', p.x, 0, p.z, INK, 1.6, o.a, WET);
      });
    }
  }
}

const PAGE = [0.8, 0.72, 0.55];
const pagesFly = (e, x, z, from, to, r, t = 0.7) =>
  zone({
    x,
    z,
    r,
    dur: t,
    every: 99,
    own: 1,
    draw: (o) => {
      const k = o.t / t;
      const lead = from + (to - from) * (1 - (1 - k) ** 2);
      for (let i = 0; i < 16; i++) {
        const u = (i * 0.618) % 1;
        const a = lead - (to - from) * u * 0.32 * (1 - k * 0.5);
        const d = r * (0.2 + ((i * 0.37) % 1) * 0.8);
        fx.show('page', x + S(a) * d, 0.5 + ((i * 0.71) % 1) * 1.9 + k * 0.6, z + K(a) * d, PAGE, 0.75, 0, (o.t + u) % 0.9, 1 - k ** 4, WET); // prettier-ignore
      }
    },
  });

/** a hop to another place, nobody underneath is harmed */
function* flyTo(e, x, z, t = 0.7) {
  const [x0, z0] = [e.x, e.z];
  if (hypot(x - x0, z - z0) < 1) return;
  go(e, 'air', 12);
  snd(e, 'dash', 0.7, 0.8);
  e.free = true;
  yield* wait(e, t, (k) => {
    e.x = x0 + (x - x0) * k;
    e.z = z0 + (z - z0) * k;
    e.hop = S(k * Math.PI) * 2.6;
    turn(e, 6);
  });
  e.hop = 0;
  e.free = false;
}

/** a drop on its way down, its tail above it */
const inkDrop = (x, y, z, s) => fx.show('drop', x, y, z, INK, s * 0.3, 0, G.time % 0.3, 1, WET, 0, -Math.PI / 2);

const inkFalls = (e, x, z, r, delay, m = 0.8) =>
  hazard({
    x,
    z,
    r,
    delay,
    dmg: dmgOf(e, m),
    from: e,
    draw: (h, k) => inkDrop(h.x, 0.4 + 11 * (1 - k ** 2), h.z, 0.5 + r * 0.5),
    fn: (h) => {
      fx.art('splat', h.x, 0, h.z, INK, r * 1.1, Math.random() * TAU, WET);
      snd(h, 'water', 0.35, 0.8);
    },
  });

/** a line of his, already written: it stays wet until the page is full */
function wetLine(e, x, z, a, len, w, dur) {
  for (let d = 0, i = 0; d < len; d += 1.7, i++) {
    const o = w * 0.45 * S(i * 2.4);
    const [X, Z] = [x + S(a) * d + K(a) * o, z + K(a) * d - S(a) * o];
    const s = 0.75 + ((i * 0.618) % 1) * 0.45;
    if (G.arena.sdf(X, Z) < -0.4) fx.art('ink', X, 0, Z, INK, s, i * 1.9, WET, i % 2, dur, null, 0, d * 0.006);
  }
  return zone({
    x,
    z,
    r: w,
    dur,
    every: 0.3,
    own: 1,
    tick: () => eachHero((p) => inLine({ x: p.x, z: p.z, r: 0.1 }, x, z, a, len, w) && hurtHero(p, dmgOf(e, 0.55), e)),
    draw: (o, k, q) => {
      fx.line(x, z, a, len, w, RED, 0.4 * q, 1);
    },
  });
}

const LAST = [
  {
    // a wing goes over one half of the page. Then over the other
    n: 'turnThePage',
    w: 2,

    *f(e) {
      const q = mid();
      yield* flyTo(e, q[0], q[1]);
      const far = 34; // the hall from one side to the other
      let a = aimAt(e) + (Math.random() < 0.5 ? 1 : -1) * 0.9;
      for (let i = 0; i < 3; i++) {
        go(e, 'lift', 12);
        snd(e, 'charge', 0.7, 1 + i * 0.1);
        yield* wait(e, i ? 1.12 : 1.35, (k) => {
          e.yaw = angTo(e.yaw, a, 8 * e.dt);
          fx.cone(q[0], q[1], far, a, Math.PI / 2, RED, 0.8, k);
        });
        go(e, 'turned', 40);
        snd(e, 'heavy', 1, 0.8);
        snd(e, 'arrow', 0.7, 0.6);
        fx.shake(0.45);
        const dir = i % 2 ? -1 : 1;
        fx.art('swell', q[0], 1, q[1], INK, 13, a, WET, dir > 0);
        pagesFly(e, q[0], q[1], a - dir * 1.7, a + dir * 1.7, 13);
        eachHero((p) => {
          if (S(a) * (p.x - q[0]) + K(a) * (p.z - q[1]) > -0.15) hurtHero(p, dmgOf(e, 1.2), e);
        });
        yield* wait(e, 0.3);
        // over the other half, and the last time over the side you are on
        a = i ? angOf(e.target.x - q[0], e.target.z - q[1]) + rand(-0.4, 0.4) : a + Math.PI;
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // he goes up, comes down as a drop, and is somewhere else. The third time his face stays behind
    n: 'blot',
    w: 2,

    *f(e) {
      G.ui?.bark(e.def.name, tr('bosses.quillonRelit.bark.blot'));
      for (let i = 0; i < 3; i++) {
        const p = e.target;
        go(e, 'air', 14);
        snd(e, 'dash', 0.7, 0.7);
        e.free = true;
        yield* wait(e, 0.35, (k) => {
          e.hop = k * 5;
        });
        e.ghost = true;
        go(e, 'drop', 60);
        fx.art('splat', e.x, 0, e.z, INK, 1.5, 0, WET);
        let [x, z] = [e.x, e.z];
        yield* wait(e, i ? 0.95 : 1.2, (k) => {
          if (k < 0.68) {
            const f = Math.min(1, e.dt * 7);
            x += (p.x + p.vx * 0.2 - x) * f;
            z += (p.z + p.vz * 0.2 - z) * f;
          }
          [e.x, e.z] = [x, z];
          fx.circ(x, z, 3.9, RED, 0.95, k);
          const y = 12 * (1 - Math.max(0, k - 0.45) / 0.55) ** 0.7;
          inkDrop(x, y + 0.8, z, 2.2 + k * 1.6);
          fx.lamp(x, y, z, VI, 7, 0.6);
        });
        e.hop = 0;
        crash(e, x, z, 3.1, { c: INK, p: 1.1 });
        fx.art('splat', x, 0, z, INK, 4.4, Math.random() * TAU, WET);
        eachHero((h) => dist(e, h) < 4.1 && hurtHero(h, dmgOf(e, 1.3), e));
        for (let j = 0; j < 6; j++) {
          const a = (j / 6) * TAU + i * 0.5;
          inkFalls(e, x + S(a) * 7, z + K(a) * 7, 1.7, 0.7);
        }
        G.arena.collide(e, 1.2);
        if (i < 2) {
          // the pool runs to another place and stands up there
          const a = aimAt(e) + Math.PI + rand(-1, 1);
          yield* wait(e, 0.55, () => {
            e.x += S(a) * 8 * e.dt;
            e.z += K(a) * 8 * e.dt;
            fx.show('ink', e.x, 0, e.z, INK, 2, 0, e.t % 1, 1, WET);
          });
          G.arena.collide(e, 1.4);
        }
        e.gy = e.vy = fx.H(e.x, e.z);
        e.free = e.ghost = false;
      }
      // hit it while he looks for it
      go(e, 'lost', 40);
      snd(e, 'blip', 0.8, 0.5);
      e.vuln = LOST;
      e.dry = true;
      let next = 0.5;
      yield* wait(e, LOST, (k) => {
        const near = Math.max(0, k - 0.7) / 0.3;
        fx.show('ink', e.x, 0, e.z, INK, 1.4 + near * 1.6, 0, e.t % 1, 1, WET);
        fx.lamp(e.x, 0.8, e.z, VI, 6, 1.6);
        if ((next -= e.dt) > 0) return;
        next = 0.62;
        const a = Math.random() * TAU;
        inkFalls(e, e.target.x + S(a) * 2.4, e.target.z + K(a) * 2.4, 1.3, 0.8, 0.6);
      });
      e.dry = false;
      fx.art('splat', e.x, 0, e.z, INK, 3, 0, WET);
      snd(e, 'water', 0.9, 0.7);
      go(e, 'up', 16);
      yield* wait(e, 0.55);
    },
  },
  {
    // everything you did in the last few seconds, done again by somebody who means it
    n: 'quote',
    w: 1.9,

    *f(e) {
      G.ui?.bark(e.def.name, tr('bosses.quillonRelit.bark.quote'));
      const STEP = 0.36;
      for (let v = 0; v < 2; v++) {
        go(e, 'write', 12);
        snd(e, 'arrow', 0.5, 1.4);
        const p = e.target;
        const way = (e.paths?.get(p) || []).filter((o) => e.t - o.t < 3.2);
        // places on his way, at least a stride apart
        const l = [];
        for (const o of way) {
          const b = l[l.length - 1];
          if (!b || hypot(o.x - b.x, o.z - b.z) > 2.1) l.push({ x: o.x, z: o.z });
        }
        while (l.length > 7) l.shift();
        if (!l.length || hypot(p.x - l[l.length - 1].x, p.z - l[l.length - 1].z) > 1) l.push({ x: p.x, z: p.z });
        const wait0 = 0.95;
        l.forEach((o, i) =>
          hazard({
            x: o.x,
            z: o.z,
            r: 2.1,
            delay: wait0 + i * STEP,
            dmg: dmgOf(e, 1),
            from: e,
            fn: (h) => {
              const to = l[i + 1] || p;
              fx.art('cut', h.x, 0.9, h.z, VI, 2.3, angOf(to.x - h.x, to.z - h.z), WET, i % 2);
              snd(h, 'swing2', 0.6, 0.9 + i * 0.05);
            },
          }),
        );
        const T = wait0 + (l.length - 1) * STEP;
        yield* wait(e, T, (k) => {
          turn(e, 3);
          const u = clamp((k * T - wait0) / STEP + 1, 0, l.length - 1);
          const i = Math.min(l.length - 2, Math.floor(u));
          const [a, b] = i < 0 ? [l[0], l[0]] : [l[i], l[i + 1]];
          const [x, z] = [a.x + (b.x - a.x) * (u - i), a.z + (b.z - a.z) * (u - i)];
          const come = Math.min(1, (k * T) / 0.5);
          fx.show('ink', x, 0, z, INK, 0.8 * come, 0, e.t % 1, 1, WET);
          if (come === 1) fx.show('shade', x, 0, z, VI, 1.9, 0, e.t % 0.48, 1, WET, b.x - b.z < a.x - a.z);
        });
        go(e, 'aim', 14);
        yield* wait(e, 0.2, () => turn(e, 6));
      }
      yield* strike(e, {
        shape: 'line',
        len: 9,
        w: 1,
        t: 0.55,
        wind: 'aim',
        hit: 'stab',
        lunge: 11,
        rec: 0.8,
        hue: VI,
      });
    },
  },
  {
    // he fills the page from the top. The last line has a gap in it, for you
    n: 'theEnd',
    w: 1.7,

    *f(e) {
      const q = mid();
      const inside = (a, d, g = 0) => G.arena.sdf(q[0] + S(a) * d + K(a) * g, q[1] + K(a) * d - S(a) * g) < -1.2;
      const N = 7;
      const HALF = 2.1; // of the gap
      // down the page is the way with the most room, of a few
      const reach = (a) => {
        let d = 6;
        while (d < 16 && inside(a, d + 0.5)) d += 0.5;
        return d;
      };
      const a = [0, 1, 2, 3, 4].map(() => rand(TAU)).sort((x, y) => reach(y) - reach(x))[0];
      const D = reach(a);
      const W = (D * 2 - 3) / N / 2; // half of what a line and the space after it take up
      let g = rand(-5, 5);
      for (let i = 0; i < 9 && !inside(a, D - 1.5, g); i++) g *= 0.75;
      const side = a + Math.PI / 2;
      const L = 40;
      const line = (d, from, len, w, delay, fn) =>
        hazard({
          shape: 'line',
          x: q[0] + S(a) * d + S(side) * from,
          z: q[1] + K(a) * d + K(side) * from,
          ang: side,
          len,
          w,
          delay,
          dmg: dmgOf(e, 1.1),
          from: e,
          fn: (h) => {
            snd({ x: h.x + S(side) * len * 0.5, z: h.z + K(side) * len * 0.5 }, 'swing2', 0.6, 0.7);
            fn?.(h);
          },
        });
      yield* flyTo(e, q[0] - S(a) * (D - 1.5), q[1] - K(a) * (D - 1.5), 0.8);
      G.ui?.bark(e.def.name, tr('bosses.quillonRelit.bark.end'));
      go(e, 'write', 14);
      e.yaw = a;
      const T0 = 1.25;
      const STEP = 0.46;
      const last = T0 + N * STEP + 0.35;
      for (let i = 0; i < N; i++) {
        const t = T0 + i * STEP;
        line(-D + W + i * 2 * W, -L / 2, L, W * 0.94, t, (h) => wetLine(e, h.x, h.z, side, L, W * 0.9, last - t));
      }
      line(D + 1.5, -L / 2, L / 2 + g - HALF, 3.1, last);
      line(D + 1.5, g + HALF, L / 2 - g - HALF, 3.1, last);
      yield* wait(e, last, (k) => {
        e.yaw = a + S(k * 40) * 0.12;
        const [x, z] = [q[0] + S(a) * (D - 1.5) + S(side) * g, q[1] + K(a) * (D - 1.5) + K(side) * g];
        fx.lamp(x, 1.4, z, GO, 5, 1.2 + S(e.t * 6) * 0.4);
      });
      go(e, 'turned', 30);
      snd(e, 'slam', 1, 0.9);
      fx.shake(0.6);
      yield* wait(e, 1.2);
    },
  },
  again(QUILLON, 'strokes', { w: 1.6 }),
  again(QUILLON, 'footnote', { w: 1.1 }),
];

boss('quillonRelit', {
  name: tr('bosses.quillonRelit.name'),
  title: tr('bosses.quillonRelit.title'),
  line: tr('bosses.quillonRelit.line'),
  place: 'archive',
  hall: 'paper',
  hp: 2000,
  dmg: 19,
  sp: 4.4,
  r: 1.25,
  h: 6,
  scale: 1.25,
  soul: 0xb070ff,
  swing: 'cut',
  view: { zoom: 1.24, pitch: 0.82 },
  thud: 0.35,
  stride: 0.9,
  stepT: 0.24,
  lift: 0.5,
  pose: quiPose,
  ai: (e) => fight(e, LAST),
  moves: LAST,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
  },

  wake: (e, k) => {
    // the pages of the book fly up, and what is under them is wet
    fx.show('ink', e.x, 0, e.z, INK, 1.5 + k * 2.5, 0, k % 1, 1, WET);
    if (Math.random() < 0.3) fx.art('page', e.x + rand(-3, 3), 0.5 + rand(3), e.z + rand(-3, 3), PAGE, 0.8, 0, WET);
  },

  tick: (e, dt) => {
    if (e.dry || e.inv > 1) e.paths?.clear();
    else runInk(e, dt);
    if (e.ghost || e.pn === 'lost' || e.pn === 'drop') return;
    const p = at(e, 'mask', 0, 0.1, 0.3);
    fx.lamp(p[0], p[1], p[2], VI, 6, 0.55);
    if (Math.random() < 0.14) {
      const d = at(e, Math.random() < 0.5 ? 'd1' : 'd2', 0, -0.8, 0);
      fx.art('drop', d[0], 0.1, d[2], INK, 0.35, 0, WET);
    }
  },
});

// ================================================================ BRANNOCK, Off the Clock
const HANDS = [
  ['L', 1],
  ['R', -1],
];
const FILL = 19; // seconds until the gauge is full
const LET_OFF = 0.34; // how much one valve lets off
const KNEEL = 3; // seconds on his knees when both are open
const HOTTER = [1, 0.42, 0.1];
/** the two valves on his back, and where he has to be struck to reach them: an angle from the way he looks */
const VALVES = [
  ['vL', 2.25],
  ['vR', -2.25],
];
/** his four legs, in the order of the model */
const FEET = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
];

/** boiler plates: how far they have fallen open, and how they shake */
const plates = (r, e, open) => {
  const p = e.press || 0;
  PETALS.forEach((a, i) => {
    const k = open + S(e.t * (3 + p * 22) + i * 2) * (0.02 + p * 0.05);
    r.set('pl' + i, k * K(a), 0, -k * S(a));
  });
};

const braPose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    const p = e.press || 0;
    const f = 2.4 + p * 6;
    r.pos('hips', S(w) * 0.05 * m, S(t * f) * 0.035 - 0.05 - Math.abs(K(w * 2)) * 0.05 * m, 0);
    r.set('hips', m * 0.06, 0, S(w) * 0.05 * m);
    r.set('torso', 0.06 + m * 0.06, S(t * 0.7) * 0.08);
    r.set('chest', 0.08 + S(t * f - 0.5) * 0.02);
    r.set('head', -0.1, S(t * 0.8) * 0.3, 0.08 + S(t * 1.3) * 0.06);
    r.set('jaw', 0.12 + S(t * f) * 0.08);
    r.sc('core', 0.9 + p * 0.35 + S(t * f * 2) * 0.05);
    r.set('dial', 0, 0, 1.9 - Math.min(1, p) * 3.8 + S(t * 31) * 0.1 * p);
    plates(r, e, 0.62);
    for (const [i, [v]] of VALVES.entries()) {
      r.set(v, 0, 0, e.open?.[i] ? t * 5 : 0);
      if (e.open?.[i]) r.pos(v, 0, 0.1, -0.12);
    }
    r.set('armL', -0.3 + S(w) * 0.15 * m, 0, 0.35);
    r.set('foreL', -0.75);
    r.set('armR', -0.2 - S(w) * 0.15 * m, 0, -0.3);
    r.set('foreR', -0.55);
  },
  {
    wind: {
      torso: [0, -0.4, 0],
      chest: [-0.1, -0.4, 0],
      head: [0, 0.7, 0],
      armR: [-1.0, -0.2, -1.1],
      foreR: [-1.4],
      $fist: [0, 0.2, 0],
      armL: [-0.8, 0, 0.5],
    },
    hit: {
      $hips: [0, -0.15, 0.2],
      torso: [0.2, 0.4, 0],
      chest: [0.15, 0.4, 0],
      head: [-0.1, -0.6, 0],
      armR: [-1.45, 0.4, 0.2],
      foreR: [-0.05],
      $fist: [0, -0.35, 0],
      armL: [0.5, 0, 0.7],
    },
    wind2: {
      torso: [0, 0.45, 0],
      chest: [-0.1, 0.45, 0],
      head: [0, -0.6, 0],
      armL: [-1.4, 0, 1.4],
      foreL: [-1.0],
      armR: [-0.5, 0, -0.5],
    },
    hit2: {
      torso: [0.15, -0.4, 0],
      chest: [0.15, -0.5, 0],
      head: [0, 0.6, 0],
      armL: [-1.5, -0.6, -0.2],
      foreL: [-0.05],
      armR: [0.3, 0, -0.6],
    },
    up: {
      $hips: [0, 0.15, -0.1],
      torso: [-0.2, 0.1, 0],
      chest: [-0.25],
      head: [0.2],
      armR: [-2.8, 0, -0.2],
      foreR: [-0.5],
      $fist: [0, 0.2, 0],
      armL: [-0.7, 0, 0.7],
    },
    slam: {
      $hips: [0, -0.4, 0.1],
      torso: [0.35, 0.1, 0],
      chest: [0.35],
      head: [-0.6],
      armR: [-1.05, 0.1, 0.1],
      foreR: [-0.05],
      $fist: [0, -0.35, 0],
      armL: [0.3, 0, 0.8],
    },
    open: (r, e) => {
      r.pos('hips', 0, -0.15, 0);
      r.set('torso', -0.12);
      r.set('chest', -0.2, 0, S(e.t * 27) * 0.02);
      r.set('head', -0.25);
      r.set('jaw', 0.5);
      r.sc('core', 1.4 + S(e.t * 30) * 0.08);
      plates(r, e, 1.05);
      for (const [q, s] of HANDS) {
        r.set('arm' + q, -0.4, 0, s * 1.1);
        r.set('fore' + q, -0.9);
      }
    },
    // the weight on three legs, and then on four
    stamp: (r, e) => {
      r.pos('hips', 0, -0.1 + S(e.t * 11) * 0.04, 0);
      r.set('torso', 0.12, 0, S(e.t * 5.5) * 0.06);
      r.set('chest', 0.15);
      r.set('head', -0.3, S(e.t * 5.5) * 0.15);
      r.set('armL', -0.7, 0, 0.9);
      r.set('foreL', -1.2);
      r.set('armR', -0.7, 0, -0.9);
      r.set('foreR', -1.2);
    },
    whistle: (r, e) => {
      r.pos('hips', 0, 0.12, 0);
      r.set('torso', -0.15);
      r.set('chest', -0.25, 0, S(e.t * 43) * 0.02);
      r.set('head', -0.8, 0, S(e.t * 41) * 0.05);
      r.set('jaw', 0.75);
      plates(r, e, 0.85);
      r.set('armL', 0.4, 0, 0.8);
      r.set('foreL', -0.4);
      r.set('armR', -2.6, 0, -0.2); // his hand is on the cord
      r.set('foreR', -0.9 + S(e.t * 9) * 0.1);
    },
    // full: nothing on him is still
    burst: (r, e) => {
      const j = () => (Math.random() - 0.5) * 0.09;
      r.pos('hips', j(), -0.25 + j(), j());
      r.set('torso', 0.25 + j(), j());
      r.set('chest', 0.3 + j(), 0, j());
      r.set('head', 0.35 + j(), j(), j());
      r.set('jaw', 0.6);
      r.sc('core', 1.75 + j());
      plates(r, e, 0.25);
      r.set('armL', -1.5, 0.6, 0.15);
      r.set('foreL', -1.6);
      r.set('armR', -1.5, -0.6, -0.15);
      r.set('foreR', -1.6);
    },
    // both valves are open, and there is nothing left to stand up with
    stall: (r, e) => {
      r.pos('hips', 0, -1.05 + S(e.t * 2) * 0.03, 0);
      r.set('hips', 0.15);
      r.set('torso', 0.4, 0, 0.08);
      r.set('chest', 0.45);
      r.set('head', 0.4, 0, 0.3);
      r.set('jaw', 0.45);
      r.sc('core', 0.55);
      plates(r, e, 1.3);
      r.set('armL', -0.9, 0, 0.2);
      r.set('foreL', -0.05);
      r.set('armR', -1.0, 0, -0.15);
      r.set('foreR', 0);
      r.pos('fist', 0, -0.2, 0);
    },
    kneel: { $hips: [0, -0.9, 0], torso: [0.4], chest: [0.3], head: [0.4], armR: [-0.9], foreR: [-0.1], armL: [-0.7] },
    // folded into the boiler, and the boiler opens
    rise: (r, e) => {
      r.pos('hips', 0, -1.1, 0);
      r.set('torso', 0.55);
      r.set('chest', 0.6, 0, S(e.t * 29) * 0.03);
      r.set('head', 0.7);
      plates(r, e, -0.3);
      r.set('armL', -1.3, 0.8, 0.1);
      r.set('foreL', -2);
      r.set('armR', -1.3, -0.8, -0.1);
      r.set('foreR', -2);
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.15, 0);
      r.set('torso', -0.2);
      r.set('chest', -0.3, 0, S(e.t * 44) * 0.03);
      r.set('head', -0.5, 0, S(e.t * 40) * 0.08);
      r.set('jaw', 0.8);
      r.sc('core', 1.35);
      plates(r, e, 1.1);
      r.set('armL', -1.0, 0, 1.3);
      r.set('foreL', -1.0);
      r.set('armR', -1.0, 0, -1.3);
      r.set('foreR', -1.0);
    },
    hurt: {
      torso: [-0.15],
      chest: [-0.25, 0.1, 0],
      head: [-0.4, 0, 0.3],
      jaw: [0.6],
      armL: [0.3, 0, 0.8],
      armR: [0.3, 0, -0.8],
    },
  },
);

// ------------------------------------------------------------ what is too much for him
const steamAt = (x, z, r, n = 5) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.random();
    fx.art('puff', x + S(a) * r * 0.6, 0.3, z + K(a) * r * 0.6, STEAM, r * 0.6, 0, GREY, i % 2, 1);
  }
};

/** the place on the floor from which a valve can be reached */
const valveSpot = (e, i) => {
  const a = e.yaw + VALVES[i][1];
  return [e.x + S(a) * 2.5, e.z + K(a) * 2.5];
};

/** struck: was anybody standing where one of the valves is? */
function strikeValve(e) {
  if (e.inv > 1 || e.down) return;
  VALVES.forEach(([bone, side], i) => {
    if (e.open[i]) return;
    const there = eachHero((p) => {
      const a = angDiff(e.yaw, aimAt(e, 0, p));
      return Math.abs(a) > 1.15 && a * side > 0 && dist(e, p) < 12;
    });
    if (!there) return;
    e.open[i] = true;
    e.press = Math.max(0, e.press - LET_OFF);
    const v = at(e, bone, 0, 0, -0.2);
    const out = e.yaw + side;
    snd(e, 'water', 1, 1.8);
    snd(e, 'gear', 0.9, 1.5);
    fx.shake(0.3);
    fx.gout(FLOW.cloud, v[0], v[1], v[2], 4.5, out, 0.4, STEAM, GREY, 0.9);
    steamAt(e.x + S(out) * 3.2, e.z + K(out) * 3.2, 1.8);
    fx.climax(v[0], v[2], 0.35);
    if (e.open[0] && e.open[1]) e.cut = onHisKnees;
  });
}

/** both are open. All of it goes, and he goes down */
function* onHisKnees(e) {
  e.down = true;
  e.rig.legs.forEach((l) => (l.free = null));
  go(e, 'stall', 9);
  G.ui?.bark(e.def.name, tr('bosses.brannockRelit.bark.down'));
  snd(e, 'water', 1, 1.2);
  snd(e, 'slam', 0.8, 0.6);
  fx.ripple(FLOW.cloud, e.x, e.z, 1, 8, 0.9, STEAM, GREY, 0.8);
  steamAt(e.x, e.z, 3, 8);
  fx.climax(e.x, e.z, 0.7);
  e.vuln = KNEEL;
  yield* wait(e, KNEEL, (k) => {
    e.press = Math.max(0, e.press - e.dt * 0.6);
    if (Math.random() < 0.25)
      fx.art('puff', e.x + rand(-2, 2), 0.3, e.z + rand(-2, 2), STEAM, 1.2 * (1.2 - k), 0, GREY, false, 0.9);
  });
  cool(e);
  yield* wait(e, 0.35);
}

const cool = (e) => {
  e.press = 0;
  e.open = [false, false];
  e.down = false;
};

/** steam from the walls to the middle, with one door in it */
function* fromOutside(e, x, z, gap) {
  const HALF = 0.42;
  const FROM = 17;
  const V = 8.2;
  const T = 0.85;
  const hit = new Set();
  let R = FROM;
  zone({
    x,
    z,
    r: 1,
    dur: T + FROM / V,
    every: 99,
    own: 1,
    from: e,
    move: (o, dt) => {
      if (o.t < T) return;
      R -= V * dt;
      if (R < 1) o.kill = true;
      eachHero((p) => {
        const d = hypot(p.x - x, p.z - z);
        if (hit.has(p) || Math.abs(d - R) > 0.6) return;
        if (d > 1.4 && Math.abs(angDiff(gap, angOf(p.x - x, p.z - z))) < HALF) return;
        if (hurtHero(p, dmgOf(e, 0.95), e)) hit.add(p);
      });
    },
    draw: (o) => {
      const k = Math.min(1, o.t / T);
      if (R > 1.5) fx.gapRing(x, z, R + 0.45, RED, 0.5 + k * 0.4, 0.9 / (R + 0.45), HALF, gap);
      fx.line(x, z, gap, 16, 1.1, GO, 0.16 * k, 1); // the way in
      if (o.t > T) fx.band(FLOW.cloud, x, z, R, 0.75, STEAM, GREY, 1.6, HALF, gap);
    },
  });
  yield* wait(e, T + (FROM - 2) / V);
}

/** a gear out of his own chest. It rolls until it has met three walls, and shows where to before it does */
function gear(e, x, z, a, late) {
  const V = 11;
  const W = 1.1;
  const T = 0.75 + late;
  const way = [[x, z]];
  let [X, Z, A] = [x, z, a];
  let long = 0;
  while (way.length < 5 && long < 46) {
    let d = 0;
    while (d < 40 && G.arena.sdf(X + S(A) * (d + 0.4), Z + K(A) * (d + 0.4)) < -1.2) d += 0.4;
    X += S(A) * d;
    Z += K(A) * d;
    long += d;
    way.push([X, Z]);
    // away from the wall as it came
    const g = 0.5;
    const n = angOf(G.arena.sdf(X + g, Z) - G.arena.sdf(X - g, Z), G.arena.sdf(X, Z + g) - G.arena.sdf(X, Z - g));
    A = 2 * n - A + Math.PI;
    if (Math.abs(angDiff(A, n)) < 1.75) A = n + Math.PI + rand(-0.7, 0.7); // never along it
  }
  let i = 0;
  let d = 0;
  const leg = () => {
    const [p, q] = [way[i], way[i + 1]];
    return { p, a: angOf(q[0] - p[0], q[1] - p[1]), l: hypot(q[0] - p[0], q[1] - p[1]) };
  };
  let now = leg();
  zone({
    x,
    z,
    r: W,
    dur: 20,
    every: 99,
    own: 1,
    from: e,
    move: (o, dt) => {
      if (o.t < T) return;
      d += V * dt;
      if (d >= now.l) {
        d -= now.l;
        i++;
        snd(o, 'gear', 0.6, 1.2);
        fx.art('gush', way[i][0], 0.4, way[i][1], FI, 0.8, 0, deep(FI));
        if (i >= way.length - 1) return void (o.kill = true);
        now = leg();
      }
      o.x = now.p[0] + S(now.a) * d;
      o.z = now.p[1] + K(now.a) * d;
      eachHero((p) => {
        if ((o.hit?.get(p) || 0) > o.t || hypot(p.x - o.x, p.z - o.z) > W + 0.25) return;
        if (hurtHero(p, dmgOf(e, 0.9), e)) (o.hit ||= new Map()).set(p, o.t + 0.8);
      });
    },
    draw: (o) => {
      const k = Math.min(1, o.t / T);
      if (o.t < late) return;
      fx.line(o.x, o.z, now.a, Math.max(0.1, now.l - d), W, RED, 0.9, k);
      // and where it will go from there
      if (o.t > T && way[i + 2]) {
        const [p, q] = [way[i + 1], way[i + 2]];
        fx.line(p[0], p[1], angOf(q[0] - p[0], q[1] - p[1]), hypot(q[0] - p[0], q[1] - p[1]), W, RED, 0.45, d / now.l);
      }
      fx.show(
        'cog',
        o.x,
        1.15 + (1 - k) * 1.6,
        o.z,
        GO,
        1.25,
        0,
        o.t * (o.t < T ? 0.4 : 1),
        1,
        deep(GO),
        S(now.a) < K(now.a),
      );
    },
    end: (o) => {
      fx.art('rubble', o.x, 0, o.z, DUST, 1.1, 0, GREY);
      snd(o, 'shatter', 0.4, 0.8);
    },
  });
}

const OVERTIME = [
  {
    // one foot after another, each with a road in front of it, and then all of them
    n: 'fourPistons',
    w: 2.3,

    *f(e) {
      yield* approach(e, 7, 1.2, 1.5);
      const LEN = 17;
      const W = 1.3;
      const dir = rand() < 0.5 ? 1 : -1;
      go(e, 'stamp', 9);
      for (let round = 0; round < 2; round++) {
        const a0 = e.yaw;
        const first = Math.floor(rand(4));
        for (let i = 0; i < 4; i++) {
          const n = (first + i * dir + 8) % 4;
          const [x, z] = FEET[n];
          const a = a0 + angOf(x, z);
          const l = e.rig.legs[n];
          l.free = [x * 1.9, 1.5, z * 1.7];
          snd(e, 'gear', 0.4, 1.4 + i * 0.1);
          yield* wait(e, i ? 0.44 : 0.7, (k) => fx.line(e.x, e.z, a, LEN, W, RED, 0.95, k));
          l.free = null;
          tread(e, a, LEN, W, 0.95);
        }
        // and all four, on the roads between
        e.rig.legs.forEach((l, i) => (l.free = [FEET[i][0] * 1.7, 0.9, FEET[i][1] * 1.5]));
        go(e, 'up', 11);
        snd(e, 'charge', 0.7, 1.1);
        yield* wait(e, 0.85, (k) => {
          for (let i = 0; i < 4; i++) fx.line(e.x, e.z, a0 + i * (TAU / 4), LEN, W, RED, 0.95, k);
          fx.circ(e.x, e.z, 3.2, RED, 0.8, k);
        });
        e.rig.legs.forEach((l) => (l.free = null));
        go(e, 'slam', 34);
        for (let i = 0; i < 4; i++) tread(e, a0 + i * (TAU / 4), LEN, W, 1.2, i);
        crash(e, e.x, e.z, 3.2, { c: GO });
        eachHero((p) => dist(e, p) < 3.4 && hurtHero(p, dmgOf(e, 1.2), e));
        yield* wait(e, 0.4);
        if (round) break;
        go(e, 'stamp', 9);
        yield* wait(e, 0.35, () => turn(e, 7));
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // out, and in again. The second one has a door
    n: 'whistle',
    w: 1.3,

    *f(e) {
      go(e, 'whistle', 9);
      G.ui?.bark(e.def.name, tr('bosses.brannockRelit.bark.whistle'));
      snd(e, 'charge', 0.9, 1.7);
      yield* wait(e, 0.9, (k) => {
        turn(e, 3);
        fx.circ(e.x, e.z, 3, RED, 0.95, k);
        fx.shake(k * 0.12);
      });
      for (let i = 0; i < 2; i++) {
        snd(e, 'boon', 1, 1.9);
        snd(e, 'water', 0.9, 2);
        steamAt(e.x, e.z, 2.4, 6);
        if (!i) eachHero((p) => dist(e, p) < 3.2 && hurtHero(p, dmgOf(e, 1), e));
        shockring(e.x, e.z, {
          r0: 2.4,
          r1: 17,
          v: 10,
          dmg: dmgOf(e, 0.95),
          from: e,
          c: STEAM,
          flow: FLOW.cloud,
          th: 0.6,
        });
        yield* wait(e, 0.75);
        yield* fromOutside(e, e.x, e.z, aimAt(e) + rand(-0.9, 0.9));
        yield* wait(e, 0.2);
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // they were in him all these years, and now they are on their way
    n: 'looseParts',
    w: 2,

    *f(e) {
      for (let i = 0; i < 3; i++) {
        go(e, 'wind2', 11);
        const h = at(e, 'core');
        fx.art('gush', h[0], h[1], h[2], FI, 0.9, 0, deep(FI));
        snd(e, 'gear', 0.7, 0.8);
        yield* wait(e, i ? 0.4 : 0.6, () => turn(e, 8));
        go(e, 'hit2', 32);
        snd(e, 'throw', 0.9, 0.7);
        const a = aimAt(e, 0.35) + (i - 1) * 0.35;
        gear(e, e.x + S(a) * 1.8, e.z + K(a) * 1.8, a, 0);
        yield* wait(e, 0.35);
      }
      yield* wait(e, 0.9);
    },
  },
  {
    // the needle is at the end of the dial. Nobody has struck his valves
    n: 'bursting',
    w: 1000,
    if: (e) => e.press >= 1,

    *f(e) {
      const R = 10.5;
      go(e, 'burst', 12);
      G.ui?.bark(e.def.name, tr('bosses.brannockRelit.bark.full'));
      snd(e, 'charge', 1, 1.6);
      let tick = 0;
      yield* wait(e, 2.3, (k) => {
        fx.circ(e.x, e.z, R, RED, 0.95, k);
        fx.shake(0.08 + k * 0.35);
        fx.show('closing', e.x, 1, e.z, FI, 8 - k * 3, 0, (k * 7 * 0.34) % 0.34, 1, deep(FI));
        if (k > tick) {
          tick += 0.11 * (1.15 - k);
          snd(e, 'gear', 0.7, 1 + k);
        }
      });
      go(e, 'roar', 40);
      snd(e, 'nova', 1, 0.6);
      snd(e, 'boom', 1, 0.5);
      crash(e, e.x, e.z, 5, { c: FI });
      fx.climax(e.x, e.z, 1.4);
      fx.punch(2.4);
      fx.ripple(FLOW.fire, e.x, e.z, 1, R + 1, 0.7, FI, deep(FI), 1);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        const d = i % 2 ? R * 0.85 : R * 0.5;
        fx.art('blaze', e.x + S(a) * d, 0, e.z + K(a) * d, FI, 1.7, 0, deep(FI), i % 2, 0.8);
      }
      eachHero((p) => dist(e, p) < R + 0.2 && hurtHero(p, dmgOf(e, 2), e));
      cool(e);
      yield* wait(e, 0.5);
      steamAt(e.x, e.z, 3, 7);
      yield* wait(e, 1);
    },
  },
  again(BRANNOCK, 'press', { w: 1.6 }),
  again(BRANNOCK, 'stoke', { w: 1.2 }),
  again(BRANNOCK, 'jets', { w: 1 }),
];

/** a foot comes down, and the floor in front of it opens as far as the road goes */
function tread(e, a, len, w, m, quiet = 0) {
  const n = angOf(S(a), K(a));
  fx.row('blaze', e.x + S(a) * 2, e.z + K(a) * 2, n, len - 3, 7, FI, 1.1, deep(FI), 0.014, w * 0.4);
  fx.art('quake', e.x + S(a) * 2.6, 0, e.z + K(a) * 2.6, FI, 1.7, 0, deep(FI));
  if (!quiet) snd(e, 'slam', 0.8, 1.1);
  fx.shake(0.3);
  eachHero((p) => inLine({ x: p.x, z: p.z, r: 0.25 }, e.x, e.z, a, len, w) && hurtHero(p, dmgOf(e, m), e));
}

/** what he is doing can be broken off in the middle: whoever strikes his second valve does that */
function* work(e) {
  for (;;) {
    const shift = fight(e, OVERTIME);
    while (!e.cut) {
      if (shift.next().done) break;
      yield;
    }
    const stop = e.cut;
    e.cut = null;
    e.spinA = 0;
    done(e);
    if (stop) yield* stop(e);
  }
}

/** the gauge goes up by itself. Two rings on the floor show where he can be helped */
function boil(e, dt) {
  if (!e.down && e.pn !== 'burst') e.press = Math.min(1, e.press + dt / FILL);
  const p = e.press;
  if (p > 0.72 && !e.warned) {
    e.warned = true;
    G.ui?.bark(e.def.name, tr('bosses.brannockRelit.bark.hot'));
  }
  if (p < 0.4) e.warned = false;
  const c = p > 0.72 ? HOTTER : GO;
  if (!e.down && p > 0.12) {
    VALVES.forEach(([bone], i) => {
      if (e.open[i]) return;
      const [x, z] = valveSpot(e, i);
      const beat = 0.5 + 0.5 * S(e.t * (3 + p * 11));
      fx.ring(x, z, 0.95 + beat * 0.12, c, 0.55 + beat * 0.4, 0.16);
      fx.pool(x, z, 1.3, c, 0.16 + p * 0.2);
      const v = at(e, bone, 0, 0, -0.25);
      fx.glow(v[0], v[1], v[2], 0.5 + beat * 0.5, c, 0.7);
    });
  }
  // how full it is: a ring round his feet that closes
  if (p > 0.02 && p < 1) fx.gapRing(e.x, e.z, 2.1, c, 0.75, 0.1, Math.PI * (1 - p), e.yaw);
}

boss('brannockRelit', {
  name: tr('bosses.brannockRelit.name'),
  title: tr('bosses.brannockRelit.title'),
  line: tr('bosses.brannockRelit.line'),
  place: 'foundry',
  hall: 'steam',
  hp: 2480,
  dmg: 20,
  sp: 3.7,
  r: 1.6,
  h: 6,
  scale: 1.4,
  soul: 0xffa030,
  view: { zoom: 1.24, pitch: 0.82 },
  thud: 1.1,
  stride: 0.75,
  stepT: 0.22,
  lift: 0.5,
  pose: braPose,
  ai: work,
  moves: OVERTIME,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
    cool(e);
    e.onDamage = strikeValve;
  },

  wake: (e, k) => {
    if (Math.random() < 0.5) {
      const a = Math.random() * TAU;
      const d = 1 + k * 3;
      fx.art('puff', e.x + S(a) * d, 0.3 + Math.random() * 2, e.z + K(a) * d, STEAM, 1.4, 0, GREY, a > 3, 0.9);
      if (Math.random() < 0.4) fx.art('blaze', e.x + S(a) * d, 0, e.z + K(a) * d, FI, 1, 0, deep(FI), a > 3, 0.7);
    }
  },

  tick: (e, dt) => {
    if (e.inv <= 1) boil(e, dt);
    const c = at(e, 'core');
    fx.lamp(c[0], c[1], c[2], FI, 7 + e.press * 6, 1.2 + e.press * 2);
    if (Math.random() < 0.06 + e.press * 0.25) {
      const s = at(e, 'chest', Math.random() < 0.5 ? 0.4 : -0.38, 1.4, -0.5);
      fx.art('puff', s[0], s[1], s[2], STEAM, 0.7 + e.press * 0.7, 0, GREY, Math.random() < 0.5, 0.8);
    }
  },
});

// ================================================================ OSSUAR, Out of His Grave
const GLOW = rgb(0xff8a2a);
const BONE = [0.62, 0.54, 0.42];
const EARTH = [0.1, 0.06, 0.05];
const STONE = [0.46, 0.4, 0.38];
const WEDGED = 3.2; // seconds his chisel sticks in a stone
const FEWEST = 3; // stones he likes to have standing
const CROWDED = 9;
const SPAN = 9.6; // how far the tail reaches

const stones = (e) => G.enemies.filter((o) => o.id === 'headstone' && o.minion === e.uid && !o.dead && !o.tip);

function crumble(o) {
  if (o.dead) return;
  o.broken = true;
  fx.art('rubble', o.x, 0, o.z, STONE, 1.5, 0, EARTH, Math.random() < 0.5);
  snd(o, 'shatter', 0.5, 0.6);
  killEnemy(o, 'net');
}

function plantStone(e, x, z) {
  if (stones(e).length >= CROWDED || G.arena.sdf(x, z) > -0.9) return null;
  const o = spawnFoe('headstone', x, z, { minion: e.uid, quick: true });
  o.yaw = angOf(e.x - x, e.z - z);
  o.spawnT = 0;
  o.ghost = false;
  o.rig.u.uDiss.value = 0;
  fx.art('rubble', x, 0, z, BONE, 1, 0, EARTH, Math.random() < 0.5);
  return o;
}

/** a stone counts blows, not damage. What burns on it does not count */
const chipped = (o, src) => {
  if (o.sealed || PROC.has(src) || G.time < (o.nextChip || 0)) {
    o.hp = o.maxHp * (1 - (o.blows || 0) / 3);
    return;
  }
  o.nextChip = G.time + 0.12;
  o.blows = (o.blows || 0) + 1;
  o.hp = o.maxHp * Math.max(0.01, 1 - o.blows / 3);
  fx.art('rubble', o.x, 0.6, o.z, STONE, 0.6, 0, EARTH, Math.random() < 0.5);
  if (o.blows >= 3) crumble(o);
};

DEF.headstone = {
  name: tr('bosses.headstone.name'),
  hp: 900,
  dmg: 0,
  sp: 0,
  fixed: true,
  cover: true,
  mass: 99,
  r: 0.62,
  h: 2.2,
  cost: 0,
  soul: 0xff8a2a,

  pose: (r, o, dt) => {
    o.up = Math.min(1, (o.up || 0) + (dt || 0) * 4);
    if (o.tip) o.tip = Math.min(1.5, o.tip + (dt || 0) * (3 + o.tip * 14));
    r.zero();
    r.pos('slab', 0, (o.up - 1) * 2.3, 0);
    r.set('slab', o.tip || 0, 0, (o.blows || 0) * 0.07);
    for (const n of ['base', 'slab']) r.snap(n);
  },

  init: (o) => {
    o.onDamage = chipped;
    o.onLethal = () => {
      if (o.broken) return false;
      chipped(o, 'attack');
      return !o.dead;
    };
  },
};

/** where the point of the tail wants to be, and how fast it gets there */
const sting = (e, x, y, z, k = 9) => {
  e.point = [x, y, z];
  e.pointK = k;
};

/** a sting with somebody under it: the shoulders of the curve over his back, the end pointing down */
function curl(r, e, dt) {
  const [f, g] = [S(e.yaw), K(e.yaw)];
  const Z = e.scale;
  const base = at(e, 'chest', 0, 0.55, -1.45);
  const low = Math.min(1, base[1] / 3.2);
  const aim = e.point || [
    e.x + f * (1.7 + S(e.t * 0.7) * 0.4) + g * S(e.t * 0.9) * 0.9,
    base[1] + 3.1 * low + S(e.t * 1.3) * 0.25,
    e.z + g * (1.7 + S(e.t * 0.7) * 0.4) - f * S(e.t * 0.9) * 0.9,
  ];
  e.tip ||= [...aim];
  for (let i = 0; i < 3; i++) e.tip[i] = damp(e.tip[i], aim[i], e.point ? e.pointK : 5, dt);
  // the chisel itself goes on for a man's length past the last joint
  const down = e.point ? 1 : 0.55;
  const w = [f * (1.05 - down * 0.7), -down, g * (1.05 - down * 0.7)];
  const l = Math.hypot(...w);
  const iron = 1.55 * Z;
  const end = e.tip.map((q, i) => q - (w[i] / l) * iron);
  const c = end.map((q, i) => q - (w[i] / l) * 3.1 * Z);
  const b = [base[0] - f * 3.3 * Z, base[1] + 3.6 * Z * low, base[2] - g * 3.3 * Z];
  r.curve(TAIL, base, b, c, end, [-f, -0.4, -g]);
}

const crawl = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.pos('base', 0, S(t * 1.1) * 0.08 - 0.15 + Math.abs(S(w)) * 0.12 * m, 0);
    r.set('base', 0.04 + m * 0.05, S(w) * 0.05 * m, S(w) * 0.05 * m);
    r.set('chest', S(t * 1.1 - 0.4) * 0.025);
    r.set('neck', -0.12);
    r.set('head', 0.2, S(t * 0.6) * 0.16, S(t * 0.8) * 0.06);
    r.set('jaw', 0.1 + Math.max(0, S(t * 0.9)) * 0.08);
    r.set('l1', 0, 0, S(t * 1.7) * 0.12);
    for (const [n] of PALMS) r.set('fg' + n, S(t * 1.1 + Number(n)) * 0.05);
  },
  {
    aim: { $base: [0, -0.35, -0.3], base: [0.1], head: [0.05], jaw: [0.35] },
    stab: { $base: [0, -0.5, 0.35], base: [0.22], head: [-0.1], jaw: [0.6] },
    wedged: (r, e) => {
      r.pos('base', S(e.t * 23) * 0.09, -0.55, S(e.t * 17) * 0.1);
      r.set('base', 0.2, S(e.t * 11) * 0.1, S(e.t * 9) * 0.07);
      r.set('head', 0.35, S(e.t * 13) * 0.3);
      r.set('jaw', 0.5 + S(e.t * 15) * 0.2);
    },
    stalk: { $base: [0, 0.45, 0], base: [0.1], neck: [0.25], head: [0.55], jaw: [0.45] },
    write: { $base: [0, -0.7, 0], base: [0.16], neck: [0.1], head: [0.25], jaw: [0.1] },
    up: { $base: [0, 0.55, -0.2], base: [-0.25], neck: [-0.2], head: [-0.1], jaw: [0.5] },
    slam: { $base: [0, -0.9, 0.25], base: [0.25], head: [-0.1], jaw: [0.35] },
    wind: { base: [-0.05, -0.3, 0.08], head: [0, 0.3, 0] },
    wind2: { base: [-0.05, 0.3, -0.08], head: [0, -0.3, 0] },
    hit: { $base: [0, -0.3, 0.3], base: [0.15, 0.3, 0] },
    hit2: { $base: [0, -0.3, 0.3], base: [0.15, -0.3, 0] },
    kneel: { $base: [0, -1.85, 0], base: [0.12], neck: [0.3], head: [0.5] },
    rise: { $base: [0, -0.9, 0], base: [0.1], neck: [0.2], head: [0.4], jaw: [0.2] },
    roar: (r, e) => {
      r.pos('base', 0, 0.45, 0);
      r.set('base', -0.32);
      r.set('neck', -0.3);
      r.set('head', -0.25, 0, S(e.t * 38) * 0.05);
      r.set('jaw', 0.95);
    },
    hurt: { $base: [0, -0.8, 0], base: [0.1, 0.1, 0.12], head: [0.4], jaw: [0.6] },
  },
);

/** between two attacks he walks up, and sees to it that there are stones */
function* loiter(e, t) {
  e.point = null;
  yield* approach(e, 7, t + 0.35);
  if (stones(e).length >= FEWEST) return;
  go(e, 'slam', 16);
  snd(e, 'slam', 0.6, 1.1);
  yield* wait(e, 0.16);
  const a0 = rand(TAU);
  for (let i = 0; i < 3; i++) {
    const a = a0 + (i / 3) * TAU + rand(-0.4, 0.4);
    const d = rand(4, 5.5);
    plantStone(e, e.target.x + S(a) * d, e.target.z + K(a) * d);
  }
  yield* wait(e, 0.35);
}

const MASON = [
  {
    // the tail comes down three times. A stone in the way holds the chisel fast
    n: 'chisel',
    w: 2.4,

    *f(e) {
      yield* approach(e, 7, 2, 1.3);
      for (let i = 0; i < 3; i++) {
        let [x, z] = [e.target.x, e.target.z];
        go(e, 'aim', 9);
        yield* wait(e, i ? 0.78 : 0.95, (k) => {
          turn(e, 3);
          if (k < 0.4) {
            const a = aimAt(e);
            const d = clamp(dist(e), 2.6, SPAN);
            [x, z] = [e.x + S(a) * d, e.z + K(a) * d];
          }
          sting(e, x, 5.4 + k * 1.2, z, 9);
          fx.circ(x, z, 1.9, RED, 0.95, k);
        });
        const o = stones(e).find((q) => hypot(q.x - x, q.z - z) < 1.9 + q.r * 0.6);
        go(e, 'stab', 40);
        snd(e, 'dash', 0.7, 0.6);
        if (o) {
          yield* stick(e, o);
          return;
        }
        sting(e, x, 0.1, z, 38);
        yield* wait(e, 0.09);
        fx.art('quake', x, 0, z, GLOW, 1.9, rand(TAU), deep(GLOW));
        fx.art('rubble', x, 0, z, DUST, 1.2, 0, EARTH, i % 2);
        snd(e, 'slam', 0.8, 1.3);
        fx.shake(0.35);
        eachHero((p) => hypot(p.x - x, p.z - z) < 2.1 && hurtHero(p, dmgOf(e, 1.2), e));
        yield* wait(e, 0.24);
      }
      e.point = null;
      yield* wait(e, 0.8);
    },
  },
  {
    // over you and away, one hand after another
    n: 'fourHands',
    w: 1.4,

    *f(e) {
      const L = e.rig.legs;
      const palm = PALMS.map(([n]) => at(e, 'hand' + n));
      const put = () => palm.forEach((p, i) => (L[i].free = local(e, p[0], p[1], p[2])));
      const STEP = 3.1;
      go(e, 'stalk', 8);
      e.point = null;
      yield* wait(e, 0.45, () => turn(e, 5));
      for (let s = 0; s < 8; s++) {
        const pair = s % 2 ? [1, 3] : [0, 2];
        const T = s ? 0.62 : 0.85;
        const want = angDiff(e.yaw, aimAt(e));
        const a = e.yaw + (dist(e) > 3 ? clamp(want, -0.5, 0.5) : 0);
        const [X, Z] = [e.x + S(a) * STEP, e.z + K(a) * STEP];
        const to = pair.map((i) => {
          const [, px, pz] = PALMS[i];
          const [hx, hz] = [px * (pz > 0 ? 3.2 : 2.9) * e.scale, pz * 2.9 * e.scale];
          const [x, z] = [X + hx * K(a) + hz * S(a), Z - hx * S(a) + hz * K(a)];
          // the hand would rather come down on somebody
          return [x + clamp(e.target.x - x, -1.4, 1.4), z + clamp(e.target.z - z, -1.4, 1.4)];
        });
        const from = pair.map((i) => [...palm[i]]);
        yield* wait(e, T, (k) => {
          e.yaw = angTo(e.yaw, a, 3 * e.dt);
          move(e, a, STEP / T);
          pair.forEach((i, j) => {
            const u = k * k * (3 - 2 * k);
            palm[i][0] = from[j][0] + (to[j][0] - from[j][0]) * u;
            palm[i][2] = from[j][2] + (to[j][1] - from[j][2]) * u;
            palm[i][1] = 0.3 + S(k * Math.PI) * 2.7;
            fx.circ(to[j][0], to[j][1], 1.7, RED, 0.95, k);
          });
          put();
        });
        snd(e, 'slam', 0.7, 0.9 + (s % 2) * 0.15);
        fx.shake(0.3);
        for (const [x, z] of to) {
          fx.art('quake', x, 0, z, GLOW, 1.7, rand(TAU), deep(GLOW));
          fx.art('rubble', x, 0, z, DUST, 1, 0, EARTH, s % 2);
          for (const o of stones(e)) if (hypot(o.x - x, o.z - z) < 1.9) crumble(o);
        }
        eachHero((p) => to.some(([x, z]) => hypot(p.x - x, p.z - z) < 1.9) && hurtHero(p, dmgOf(e, 1), e));
      }
      L.forEach((l, i) => {
        l.f.set(palm[i][0], 0, palm[i][2]);
        l.free = null;
      });
      go(e, null);
      yield* wait(e, 0.8);
    },
  },
  {
    // he puts them up in a row, and gives the first one a push. A gap in the row ends it
    n: 'row',
    w: 1.7,

    *f(e) {
      go(e, 'up', 8);
      snd(e, 'charge', 0.7, 0.6);
      G.ui?.bark(e.def.name, tr('bosses.ossuarRelit.bark.row'));
      yield* wait(e, 0.5, () => turn(e, 5));
      const a = aimAt(e);
      const N = 6;
      const LEN = 3;
      const spots = [...Array(N)].map((_, i) => [e.x + S(a) * (3.6 + i * 2.1), e.z + K(a) * (3.6 + i * 2.1)]);
      go(e, 'slam', 30);
      for (const [i, [x, z]] of spots.entries()) {
        spot(e, x, z, 0.95, { wait: i * 0.07, delay: 0.55, m: 0.6, f: () => {} });
      }
      yield* wait(e, 0.55);
      const row = [];
      for (const [x, z] of spots) {
        const o = plantStone(e, x, z);
        if (o) o.yaw = a;
        row.push(o);
        yield* wait(e, 0.07);
      }
      go(e, 'wind2', 10);
      const up = (o) => o && !o.dead && !o.tip;
      const T = 0.85;
      let t = 0;
      let next = 0;
      yield* wait(e, T + N * 0.19 + 0.05, () => {
        t += e.dt;
        for (let i = next; i < N && up(row[i]); i++) {
          fx.line(row[i].x, row[i].z, a, LEN, 0.85, RED, 0.95, clamp(t / (T + i * 0.19), 0, 1));
        }
        if (next >= N || t < T + next * 0.19) return;
        if (!up(row[next])) return void (next = N);
        if (!next) {
          go(e, 'hit2', 30);
          snd(e, 'heavy', 0.7, 0.8);
        }
        topple(e, row[next], a, LEN);
        next++;
      });
      yield* wait(e, 0.8);
    },
  },
  {
    // he cuts a name. Only behind that stone does it not reach you
    n: 'epitaph',
    w: 1.5,
    if: (e) => stones(e).some((o) => dist(e, o) > 4.5),

    *f(e) {
      const l = stones(e).filter((o) => dist(e, o) > 4.5);
      const o = l.sort((p, q) => dist(p, e.target) - dist(q, e.target))[0];
      const T = 2.5;
      o.sealed = true;
      go(e, 'write', 7);
      G.ui?.bark(e.def.name, tr('bosses.ossuarRelit.bark.name'));
      const g = angOf(o.x - e.x, o.z - e.z);
      const d = dist(e, o);
      const h = Math.max(0.2, Math.asin(Math.min(0.9, 1.5 / d)));
      const FAR = 24;
      let tap = 0;
      yield* wait(e, T, (k) => {
        e.yaw = angTo(e.yaw, g, 4 * e.dt);
        const w = 1.5 - Math.floor(k * 4) * 0.22;
        const u = ((k * 8) % 2) - 1;
        const [x, z] = [o.x - S(g) * 0.25 + K(g) * u * 0.3, o.z - K(g) * 0.25 - S(g) * u * 0.3];
        if (d < SPAN + 2) sting(e, x, w, z, 14);
        fx.cone(e.x, e.z, FAR, g + Math.PI, Math.PI - h, RED, 0.8, k);
        fx.cone(e.x, e.z, d - 0.5, g, h, RED, 0.8, k);
        fx.ring(o.x + S(g) * 1.8, o.z + K(g) * 1.8, 1.2, GO, 0.8 + S(e.t * 9) * 0.2, 0.12);
        fx.lamp(o.x, 1.4, o.z, GO, 6, 0.6 + k * 2);
        if ((tap += e.dt) < 0.2) return;
        tap = 0;
        snd(o, 'hit1', 0.4, 1.6);
        fx.show('star', x, w + 0.1, z, GO, 0.5, e.t, 0.05, 1, deep(GO));
        fx.burst({ n: 3, x, z, y: w, c: GO, sp: 3, up: 2, size: 0.1, life: 0.3 });
      });
      go(e, 'roar', 24);
      e.point = null;
      snd(e, 'nova', 0.9, 0.6);
      fx.climax(e.x, e.z, 0.7);
      fx.shake(0.8);
      fx.ripple(FLOW.light, e.x, e.z, 1.5, 16, 0.55, GLOW, deep(GLOW), 0.9);
      eachHero((p) => {
        const safe = dist(e, p) > d - 0.4 && Math.abs(angDiff(g, angOf(p.x - e.x, p.z - e.z))) < h + 0.04 && !o.dead;
        if (!safe) hurtHero(p, dmgOf(e, 1.6), e);
      });
      crumble(o);
      yield* wait(e, 1.3);
    },
  },
  again(OSSUAR, 'boulders', { w: 1.1 }),
  again(OSSUAR, 'graves', { w: 1 }),
];

/** his opening: the chisel is in the stone, and he cannot get it out */
function* stick(e, o) {
  o.sealed = true;
  sting(e, o.x, 1.5, o.z, 34);
  yield* wait(e, 0.1);
  snd(e, 'block', 1, 0.6);
  snd(e, 'hitH', 0.8, 0.7);
  fx.shake(0.4);
  fx.show('star', o.x, 2, o.z, GO, 1.2, 0, 0.05, 1, deep(GO));
  fx.burst({ n: 14, x: o.x, z: o.z, y: 2, c: GO, sp: 6, up: 5, size: 0.12, life: 0.5 });
  G.ui?.bark(e.def.name, tr('bosses.ossuarRelit.bark.stuck'));
  go(e, 'wedged', 12);
  e.stuckIn = o;
  e.vuln = WEDGED;
  yield* wait(e, WEDGED);
  e.stuckIn = null;
  crumble(o);
  e.point = null;
  go(e, 'up', 18);
  yield* wait(e, 0.5);
}

/** it falls the way it faces, and breaks */
function topple(e, o, a, len) {
  o.tip = 0.01;
  o.sealed = true;
  hazard({
    shape: 'line',
    x: o.x,
    z: o.z,
    ang: a,
    len,
    w: 0.85,
    delay: 0.17,
    dmg: dmgOf(e, 1.1),
    from: e,
    fn: (h) => {
      const [x, z] = [h.x + S(a) * 1.6, h.z + K(a) * 1.6];
      fx.art('rubble', x, 0, z, STONE, 1.3, 0, EARTH, Math.random() < 0.5);
      fx.scorch(x, z, 1.2);
      fx.shake(0.2);
      snd(o, 'slam', 0.6, 1.2);
      crumble(o);
    },
  });
}

boss('ossuarRelit', {
  name: tr('bosses.ossuarRelit.name'),
  title: tr('bosses.ossuarRelit.title'),
  line: tr('bosses.ossuarRelit.line'),
  place: 'tombs',
  hall: 'uprooted',
  hp: 2640,
  dmg: 20,
  sp: 3.6,
  r: 1.8,
  h: 6,
  top: 8.6,
  scale: 1.15,
  soul: 0xff8a2a,
  view: { zoom: 1.32, pitch: 0.78 },
  thud: 1.3,
  stride: 1.15,
  stepT: 0.34,
  lift: 0.6,
  pose: crawl,
  solve: curl,
  ai: (e) => fight(e, MASON, loiter),
  moves: MASON,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
    // he was stuck at the rim. Now he is in the hall with you
    const [x, z] = mid();
    const d = hypot(e.x - x, e.z - z);
    if (d < 9) return;
    e.x = x + ((e.x - x) / d) * 8.5;
    e.z = z + ((e.z - z) / d) * 8.5;
  },

  wake: (e, k) => {
    // earth runs off him, and stones come up behind
    if (Math.random() > 0.5) return;
    const a = Math.random() * TAU;
    const d = 1 + k * 3.5;
    fx.art('rubble', e.x + S(a) * d, 0, e.z + K(a) * d, Math.random() < 0.5 ? BONE : STONE, 1.5, 0, EARTH, a > 3);
    if (Math.random() < 0.3) fx.art('tomb', e.x + S(a) * (d + 1.5), 0, e.z + K(a) * (d + 1.5), GLOW, 1.8, 0, EARTH);
  },

  tick: (e) => {
    const L = (e.limbs ||= []);
    L.length = 0;
    for (const [n] of PALMS) {
      const p = at(e, 'hand' + n);
      if (p[1] < 1.1) L.push({ x: p[0], z: p[2], r: 0.75 });
    }
    if (e.stuckIn) L.push({ x: e.stuckIn.x, z: e.stuckIn.z, r: 1 });
    const c = at(e, 'l1');
    fx.lamp(c[0], c[1], c[2], GLOW, 8, 1.4);
    if (Math.random() < 0.08) fx.mote(e.x + rand(-1.6, 1.6), 3.4, e.z + rand(-1.6, 1.6), BONE, 0.09, 1, -2.8);
  },
});

// ================================================================ NOON: Cinder and Rime, who have become one
const RIM = 14.5; // how far the face of the clock reaches on the floor
const STROKE = 5.4; // seconds from stroke to stroke
const QUARTER = TAU / 4;
const TURNING = 0.8; // seconds the halves take for a quarter
const TOO_LONG = 3.4; // seconds on one half until it does something to you
const RUN_DOWN = 4; // seconds nothing in her moves after twelve
const AMBER = [0.62, 0.2, 0.05];
const AZURE = [0.06, 0.26, 0.6];
const WHITE = rgb(0xfff0c8);
const BLADES = [FI, IC];

const HANDED = [
  ['L', 1],
  ['R', -1],
];

/** the upper pair to the front, the lower one to the sides: one blade for every quarter */
function crossed(r, up, wide, bent, q) {
  r.set('torso', 0, q);
  r.set('chest', 0.05 + (bent < -1 ? -0.2 : 0.15), q);
  for (const [a, s] of HANDED) {
    r.set('arm' + a, up, s * 0.2, s * 0.35).set('fore' + a, bent);
    r.set('low' + a, -0.25, 0, s * wide).set('elb' + a, bent * 0.8);
    r.set('w' + a, 0.05).set('v' + a, 0.05);
  }
}

/** all the blades to the front, so far from each other */
function together(r, w) {
  r.set('torso', 0.2);
  r.set('chest', 0.2);
  r.set('head', -0.2);
  for (const [a, s] of HANDED) {
    r.set('arm' + a, -1.5, s * w - s * 0.2, 0).set('fore' + a, -0.05);
    r.set('low' + a, -1.35, s * w - s * 0.15, 0).set('elb' + a, -0.05);
    r.set('w' + a, 0.05).set('v' + a, 0.05);
  }
}

/** four arms up, so steep and so wide */
function raised(up, wide) {
  const t = {};
  for (const [a, s] of HANDED) {
    t['arm' + a] = [up, 0, s * wide];
    t['fore' + a] = [0];
    t['low' + a] = [up * 0.9, 0, s * (wide + 0.25)];
    t['elb' + a] = [0];
    t['w' + a] = [1.5];
    t['v' + a] = [1.5];
  }
  return t;
}

const dancePose = poser(
  (r, e) => {
    const { t, moveAmt: m } = e;
    r.pos('hips', 0, S(t * 2.2) * 0.1 + 0.05, 0);
    r.set('hips', m * 0.2, 0, S(t * 1.1) * 0.05);
    r.set('torso', 0.05 + m * 0.08, S(t) * 0.08);
    r.set('chest', -0.04, S(t) * 0.08);
    r.set('head', 0, S(t * 0.8) * 0.12, S(t * 1.1) * 0.05);
    r.set('halo', 0, 0, S(t * 0.4) * 0.12);
    for (const [q, s] of HANDED) {
      r.set('arm' + q, -0.35 + S(t * 1.1 + s) * 0.06, 0, s * 1.15);
      r.set('fore' + q, -0.7, 0, 0);
      r.set('low' + q, -0.55, 0, s * 0.55);
      r.set('elb' + q, -0.85 + S(t * 1.1) * 0.06);
      r.set('w' + q, 0.35);
      r.set('v' + q, 0.6);
      r.set('leg' + q, 0.2 + m * 0.4 + (s > 0 ? 0.12 : 0), 0, -s * 0.03);
      r.set('toe' + q, 0.25);
    }
    // her skirt always shows how the floor stands
    r.set('dial', 0, (e.face ?? 0) - QUARTER - e.yaw);
    r.set('hour', 0, (e.face ?? 0) - QUARTER - e.yaw);
    r.set('minute', 0, (e.face ?? 0) * 4 - e.yaw);
    for (const n of ['dial', 'hour', 'minute']) r.snap(n);
  },
  {
    // four blades to the four quarters
    wind: (r, e) => crossed(r, -2.1, 0.5, -1.4, S(e.t * 40) * 0.02),
    hit: (r) => crossed(r, -1.35, 1.35, -0.1, 0),
    wind2: (r, e) => crossed(r, -2.3, 0.35, -1.5, S(e.t * 40) * 0.02),
    hit2: (r) => crossed(r, -1.35, 1.35, -0.1, 0.35),
    // both sides wide open, then together in front of her
    apart: (r) => {
      r.set('chest', -0.25);
      r.set('head', 0.1);
      for (const [q, s] of HANDED) {
        r.set('arm' + q, -1.45, s * 0.25, s * 1.5).set('fore' + q, -0.1);
        r.set('low' + q, -1.2, s * 0.2, s * 1.35).set('elb' + q, -0.1);
        r.set('w' + q, 0.1).set('v' + q, 0.1);
      }
    },
    nearly: (r) => together(r, 0.24),
    meet: (r) => together(r, 0.02),
    spin: (r) => {
      for (const [q, s] of HANDED) {
        r.set('arm' + q, -0.2, 0, s * 1.55).set('fore' + q, 0);
        r.set('low' + q, -0.2, 0, s * 1.3).set('elb' + q, 0);
        r.set('w' + q, 0.05).set('v' + q, 0.05);
      }
    },
    up: { chest: [-0.25], head: [-0.2], ...raised(-2.75, 0.3) },
    // twelve o'clock: all the hands point one way
    noon: {
      $hips: [0, 0.35, 0],
      chest: [-0.12],
      head: [-0.35],
      ...raised(-3.05, 0.08),
      legL: [0.05],
      legR: [0.05],
      toeL: [0],
      toeR: [0],
    },
    slam: {
      torso: [0.35],
      chest: [0.2],
      head: [-0.25],
      armL: [-1.4, 0, 0.35],
      armR: [-1.4, 0, -0.35],
      foreL: [0],
      foreR: [0],
      lowL: [-1.1, 0, 0.7],
      lowR: [-1.1, 0, -0.7],
      elbL: [0],
      elbR: [0],
    },
    // nobody has wound her up
    rundown: (r, e) => {
      const q = S(e.t * 1.3) * 0.03;
      r.pos('hips', 0, -0.5, 0);
      r.set('hips', 0.15, 0, q);
      r.set('torso', 0.45);
      r.set('chest', 0.35 + q);
      r.set('head', 0.55, 0.25, 0.1);
      for (const [a, s] of HANDED) {
        r.set('arm' + a, 0.15 + q, 0, s * 0.18).set('fore' + a, -0.12);
        r.set('low' + a, -0.35, 0, s * 0.3).set('elb' + a, -0.2);
        r.set('w' + a, 1.3).set('v' + a, 1.3);
        r.set('leg' + a, 0.75).set('toe' + a, -0.9);
      }
    },
    kneel: {
      $hips: [0, -0.6, 0],
      torso: [0.5],
      chest: [0.25],
      head: [0.45],
      legL: [0.8],
      legR: [0.7],
      toeL: [-0.9],
      toeR: [-0.9],
    },
    // hand in hand: the hot side leads the cold one
    rise: {
      $hips: [0, 0.1, 0],
      chest: [-0.1],
      head: [0.15, 0.25, 0.1],
      armL: [-1.5, 0.6, -0.55],
      foreL: [-0.5],
      armR: [-1.5, -0.6, 0.55],
      foreR: [-0.5],
      lowL: [-0.2, 0, 1.2],
      elbL: [-0.2],
      lowR: [-0.2, 0, -1.2],
      elbR: [-0.2],
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.3, 0);
      r.set('chest', -0.4);
      r.set('head', -0.3, 0, S(e.t * 38) * 0.06);
      for (const [q, s] of HANDED) {
        r.set('arm' + q, -0.5, 0, s * 2.3).set('fore' + q, -0.1);
        r.set('low' + q, -0.5, 0, s * 1.25).set('elb' + q, -0.1);
        r.set('w' + q, 0.05).set('v' + q, 0.05);
      }
    },
    hurt: { chest: [-0.35], head: [-0.4, 0.2, 0], armL: [0.3, 0, 1.2], armR: [0.3, 0, -1.2] },
  },
);

/** which side of the hall burns right now, seen from its middle */
const isHot = (e, x, z) => {
  const [X, Z] = mid();
  return Math.abs(angDiff(e.face, angOf(x - X, z - Z))) < QUARTER;
};

/** the face of the clock on the floor. Its line goes round, and what is on one side of it burns */
function drawFace(e, dt) {
  const [x, z] = mid();
  const a = e.held ? 0.45 : 1;
  fx.cone(x, z, RIM, e.face, QUARTER, AMBER, 0.42 * a, 0);
  fx.cone(x, z, RIM, e.face + Math.PI, QUARTER, AZURE, 0.42 * a, 0);
  const soon = e.held ? 0 : clamp(1 - e.toStroke / 1.1, 0, 1);
  for (const s of [-1, 1]) {
    const w = e.face + s * QUARTER;
    fx.ray(
      FLOW.light,
      x,
      0.06,
      z,
      x + S(w) * RIM,
      0.06,
      z + K(w) * RIM,
      0.1 + soon * 0.12,
      WHITE,
      deep(GO),
      0.6 * a + soon,
    );
  }
  for (let i = 0; i < 12; i++) {
    const w = (i / 12) * TAU;
    const [X, Z] = [x + S(w) * (RIM - 0.9), z + K(w) * (RIM - 0.9)];
    if (G.arena.sdf(X, Z) < -0.2)
      fx.line(X, Z, w, i % 3 ? 0.5 : 0.95, i % 3 ? 0.07 : 0.13, isHot(e, X, Z) ? FI : IC, 0.7 * a, 1);
  }
  if (e.held || Math.random() > dt * 16) return;
  const w = Math.random() * TAU;
  const d = 2 + Math.sqrt(Math.random()) * (RIM - 3);
  const [X, Z] = [x + S(w) * d, z + K(w) * d];
  if (G.arena.sdf(X, Z) > -0.6) return;
  const hot = isHot(e, X, Z);
  fx.art(hot ? 'burn' : 'frost', X, 0, Z, hot ? FI : IC, 0.7, w, deep(hot ? FI : IC), w > 3, 0.7);
}

/** whoever stays on one half too long burns, or cannot feel their feet any more. The other half undoes it */
function warmAndCold(e, dt) {
  e.warmth ||= new Map();
  eachHero((p) => {
    let v = e.warmth.get(p) || 0;
    v = clamp(v + ((isHot(e, p.x, p.z) ? 1 : -1) * dt) / TOO_LONG, -1, 1);
    const c = v > 0 ? FI : IC;
    const k = Math.abs(v);
    if (k > 0.3) fx.gapRing(p.x, p.z, 0.95, c, 0.5 + k * 0.9, 0.16, Math.PI * (1 - k), 0);
    if (k >= 1) {
      v *= 0.5;
      hurtHero(p, dmgOf(e, 0.5), e, { dot: true });
      afflict(p, c === FI ? 'scald' : 'chill', 2.4, e);
      fx.art(c === FI ? 'blaze' : 'icespike', p.x, 0, p.z, c, 0.9, 0, deep(c));
      snd(p, c === FI ? 'fire' : 'ice', 0.5);
    }
    e.warmth.set(p, v);
  });
}

/** the clock on the floor: at every stroke it goes on by a quarter */
function runClock(e, dt) {
  if (e.held) return;
  if (e.sweep) {
    e.face += e.sweep * dt;
    return;
  }
  e.toStroke -= dt;
  if (e.toStroke <= 0) {
    e.toStroke = STROKE;
    e.goal = e.face + QUARTER;
    snd(e, 'bell', 0.7, 0.75);
    fx.shake(0.12);
  }
  if (e.goal > e.face) e.face = Math.min(e.goal, e.face + (QUARTER / TURNING) * dt);
}

/** a blade of hers that lies on the floor, fire or ice */
const edge = (e, a, len, i, w = 0.4, k = 1) =>
  fx.ray(
    i ? FLOW.shock : FLOW.fire,
    e.x + S(a) * 1.1,
    0.7,
    e.z + K(a) * 1.1,
    e.x + S(a) * len,
    0.3,
    e.z + K(a) * len,
    w,
    BLADES[i],
    deep(BLADES[i]),
    k,
  );

/** one cut across the floor, over in a moment */
const slice = (e, a, len, c, w) => {
  const from = [e.x + S(a) * 1.4, 0.7, e.z + K(a) * 1.4];
  const to = [e.x + S(a) * len, 0.3, e.z + K(a) * len];
  fx.flare(c === IC ? FLOW.shock : FLOW.fire, ...from, ...to, w, c, deep(c), 0.3);
};

const standsUp = (x, z, c, r) =>
  fx.art(c === FI ? 'blaze' : 'icespike', x, 0, z, c, r, 0, deep(c), Math.random() < 0.5);

const NOON = [
  {
    // she cuts at the four quarters, and then between them
    n: 'quarterPast',
    w: 2.2,
    near: 8,

    *f(e) {
      const R = 8.6;
      const H = 0.44;
      yield* approach(e, 5, 2, 1.5);
      const a0 = aimAt(e);
      for (let v = 0; v < 4; v++) {
        const a = a0 + (v % 2) * (QUARTER / 2);
        go(e, v % 2 ? 'wind2' : 'wind', 13);
        yield* wait(e, v ? 0.62 : 0.85, (k) => {
          e.yaw = angTo(e.yaw, a, 9 * e.dt);
          for (let i = 0; i < 4; i++) fx.cone(e.x, e.z, R, a + i * QUARTER, H, RED, 0.9, k);
        });
        go(e, v % 2 ? 'hit2' : 'hit', 42);
        snd(e, 'swing2', 0.8, 0.8);
        snd(e, v % 2 ? 'ice' : 'fire', 0.5);
        for (let i = 0; i < 4; i++) {
          const c = BLADES[(i + v) % 2];
          for (const o of [-0.26, 0, 0.26]) slice(e, a + i * QUARTER + o, R, c, o ? 0.45 : 0.75);
        }
        eachHero((p) => {
          if (dist(e, p) > R + 0.2) return false;
          const w = angOf(p.x - e.x, p.z - e.z);
          return [0, 1, 2, 3].some((i) => Math.abs(angDiff(a + i * QUARTER, w)) < H + 0.03) && hurtHero(p, dmgOf(e), e);
        });
        yield* wait(e, 0.16);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    // two blades close like scissors, and wait a moment before they meet. Be between the hours, and then do not
    n: 'handsMeet',
    w: 2,

    *f(e) {
      const R = 12;
      const IN = 0.27;
      const OUT = 1.9;
      yield* approach(e, 7, 1.6, 1.4);
      for (let v = 0; v < 2; v++) {
        let a = aimAt(e);
        go(e, 'apart', 10);
        snd(e, 'charge', 0.5, 1.1);
        yield* wait(e, v ? 0.85 : 1, (k) => {
          if (k < 0.35) a = aimAt(e);
          e.yaw = angTo(e.yaw, a, 12 * e.dt);
          for (const [i, s] of [1, -1].entries()) {
            fx.cone(e.x, e.z, R, a + (s * (IN + OUT)) / 2, (OUT - IN) / 2, RED, 0.85, k);
            edge(e, a + s * OUT, R * 0.7, i, 0.25, k);
          }
        });
        go(e, 'nearly', 26);
        snd(e, 'swing1', 0.9, 0.7);
        const hit = new Set();
        yield* wait(e, 0.24, (k) => {
          const w = OUT + (IN - OUT) * k;
          for (const [i, s] of [1, -1].entries()) edge(e, a + s * w, R, i, 0.5);
          eachHero((p) => {
            const off = Math.abs(angDiff(a, angOf(p.x - e.x, p.z - e.z)));
            if (hit.has(p) || dist(e, p) > R || off < Math.max(IN + 0.02, w - 0.15) || off > OUT + 0.05) return false;
            hit.add(p);
            return hurtHero(p, dmgOf(e, 1.1), e);
          });
        });
        snd(e, 'block', 0.6, 1.3);
        yield* wait(e, 0.68, (k) => {
          for (const [i, s] of [1, -1].entries()) edge(e, a + s * IN, R, i, 0.4);
          fx.cone(e.x, e.z, R, a, IN, RED, 0.95, k);
        });
        go(e, 'meet', 44);
        snd(e, 'shatter', 0.8, 1.1);
        snd(e, 'bell', 0.6, 1.4);
        fx.shake(0.45);
        for (const [i, s] of [1, -1].entries()) edge(e, a + s * 0.04, R, i, 0.7);
        fx.flare(FLOW.light, e.x, 0.6, e.z, e.x + S(a) * R, 0.5, e.z + K(a) * R, 0.7, WHITE, deep(GO), 0.3);
        eachHero(
          (p) =>
            dist(e, p) < R &&
            Math.abs(angDiff(a, angOf(p.x - e.x, p.z - e.z))) < IN + 0.03 &&
            hurtHero(p, dmgOf(e, 1.25), e),
        );
        yield* wait(e, 0.35);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    // ice stands up all over the hall. Then the hot half goes once round, and what it finds bursts into steam
    n: 'thaw',
    w: 1.6,

    *f(e) {
      const [x, z] = mid();
      go(e, 'up', 9);
      snd(e, 'ice', 0.9, 0.7);
      G.ui?.bark(e.def.name, tr('bosses.twinsRelit.bark.thaw'));
      yield* wait(e, 0.35);
      const N = 11;
      const o = rand(TAU);
      const ice = [];
      for (let i = 0; i < N; i++) {
        const a = o + (i / N) * TAU;
        const d = i % 2 ? rand(4, 5.5) : rand(8, 10.5);
        const q = { x: x + S(a) * d, z: z + K(a) * d, gone: false };
        if (G.arena.sdf(q.x, q.z) > -1) continue;
        ice.push(q);
        spot(e, q.x, q.z, 1.25, {
          wait: i * 0.05,
          delay: 0.8,
          m: 0.8,
          f: () => {
            fx.art('icespike', q.x, 0, q.z, IC, 1.9, 0, deep(IC), i % 2);
            snd(q, 'ice', 0.35, 1 + (i % 3) * 0.1);
            q.up = zone({ x: q.x, z: q.z, r: 1, dur: 12, every: 99, draw: () => pillar(q) });
          },
        });
      }
      yield* wait(e, 1.55);
      go(e, 'noon', 10);
      snd(e, 'gear', 0.9, 0.8);
      const T = 4.2;
      e.sweep = TAU / T;
      yield* wait(e, T, () => {
        for (const q of ice) {
          if (q.gone || !q.up || !isHot(e, q.x, q.z)) continue;
          q.gone = true;
          steam(e, q);
        }
      });
      e.sweep = 0;
      e.goal = e.face;
      e.toStroke = STROKE;
      go(e, 'slam', 14);
      yield* wait(e, 0.9);
    },
  },
  {
    // twelve beats, twelve wedges. One of the beats does not come
    n: 'twelve',
    w: 9,
    if: (e) => e.played >= 3,

    *f(e) {
      e.played = 0;
      const [x, z] = mid();
      const N = 12;
      const HALF = TAU / N / 2;
      yield* blink(e, x, z, 0.25);
      e.held = true;
      go(e, 'noon', 9);
      G.ui?.bark(e.def.name, tr('bosses.twinsRelit.bark.twelve'));
      yield* wait(e, 0.7);
      const first = Math.floor(rand(N));
      const left = 1 + Math.floor(rand(N - 1));
      const BEAT = 0.34;
      const FUSE = 1.25;
      const T = N * BEAT + FUSE;
      const at = (i) => ((first + i) / N) * TAU;
      let t = 0;
      let struck = 0;
      yield* wait(e, T, () => {
        t += e.dt;
        for (; struck < N && t >= struck * BEAT; struck++) {
          if (struck === left) continue;
          snd(e, 'bell', 0.75, 0.8 + struck * 0.045);
          const a = at(struck);
          const c = BLADES[struck % 2];
          fx.flare(
            FLOW.light,
            x + S(a) * 2,
            0.4,
            z + K(a) * 2,
            x + S(a) * RIM,
            0.4,
            z + K(a) * RIM,
            0.3,
            c,
            deep(c),
            0.3,
          );
        }
        for (let i = 0; i < struck; i++) {
          if (i !== left)
            fx.cone(x, z, RIM + 2, at(i), HALF - 0.012, RED, 0.8, clamp((t - i * BEAT) / (T - i * BEAT), 0, 1));
        }
      });
      go(e, 'slam', 34);
      snd(e, 'nova', 0.9, 0.7);
      snd(e, 'bell', 1, 0.5);
      fx.climax(x, z, 0.8);
      fx.shake(0.9);
      for (let i = 0; i < N; i++) {
        if (i === left) continue;
        const c = BLADES[i % 2];
        for (let d = 4; d < RIM; d += 4.2) {
          const [X, Z] = [x + S(at(i)) * d, z + K(at(i)) * d];
          if (G.arena.sdf(X, Z) < -0.5) standsUp(X, Z, c, 0.8 + d * 0.03);
        }
      }
      eachHero((p) => {
        const w = angOf(p.x - x, p.z - z);
        if (Math.abs(angDiff(at(left), w)) > HALF + 0.03) hurtHero(p, dmgOf(e, 1.7), e);
      });
      yield* wait(e, 0.3);
      // the clock has run down
      go(e, 'rundown', 4);
      snd(e, 'gear', 0.7, 0.45);
      G.ui?.bark(e.def.name, tr('bosses.twinsRelit.bark.down'));
      e.vuln = RUN_DOWN;
      yield* wait(e, RUN_DOWN);
      e.held = false;
      e.toStroke = STROKE;
      go(e, 'up', 9);
      snd(e, 'gear', 0.8, 1.2);
      yield* wait(e, 0.5);
    },
  },
  again(CINDER, 'clock', { w: 1.1 }),
  again(RIME, 'hourglass', { w: 1 }),
].map((m) => ({
  ...m,
  *f(e) {
    e.played = (e.played || 0) + 1;
    yield* m.f(e);
  },
}));

/** ice that stands and waits for the sun */
const pillar = (q) => {
  if (q.gone) return void (q.up.kill = true);
  fx.show('icespike', q.x, 0, q.z, IC, 1.5, 0, 0.16, 1, deep(IC), q.x > 0);
  fx.ambient(q.x, q.z, 2.4, IC, 0.35);
};

/** and it goes up in steam, all at once */
function steam(e, q) {
  const R = 2.7;
  spot(e, q.x, q.z, R, {
    delay: 0.62,
    m: 1.05,
    f: () => {
      snd(q, 'boom', 0.4, 1.5);
      snd(q, 'water', 0.4, 1.5);
      fx.shake(0.2);
      fx.art('quake', q.x, 0, q.z, FI, R, rand(TAU), deep(FI));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + rand(1);
        fx.art('puff', q.x + S(a) * 1.4, 0.2 + (i % 2) * 0.7, q.z + K(a) * 1.4, STEAM, 1.3, 0, GREY, i % 2, 0.9);
      }
    },
  });
}

boss('twinsRelit', {
  name: tr('bosses.twinsRelit.name'),
  title: tr('bosses.twinsRelit.title'),
  line: tr('bosses.twinsRelit.line'),
  place: 'archive',
  hall: 'noon',
  hp: 3150,
  dmg: 20,
  sp: 4.8,
  r: 1.15,
  h: 5.2,
  scale: 1.78,
  soul: 0xffd27a,
  hue: 0xffc850,
  view: { zoom: 1.22, pitch: 0.86 },
  pose: dancePose,
  ai: (e) => fight(e, NOON),
  moves: NOON,

  init: (e) => {
    e.phase = 2; // the old attacks in the strength they had at the end
    e.face = angOf(e.x, e.z);
    e.goal = e.face;
    e.toStroke = STROKE * 1.4;
  },

  calls: (old, k) => {
    // the one who fell first comes to fetch the other
    const c = old.id === 'cinder' ? IC : FI;
    const a = 2.2 + k * 5;
    const d = 5.5 * (1 - k * k);
    const [x, z] = [old.x + S(a) * d, old.z + K(a) * d];
    fx.show(c === IC ? 'shard' : 'fire', x, 1.3, z, c, 1, a + QUARTER, 0.2, 1, deep(c));
    fx.lamp(x, 1.3, z, c, 6, 1.6);
    if (Math.random() < 0.4) fx.art(c === IC ? 'frost' : 'burn', x, 0, z, c, 1, a, deep(c), false, 0.8);
  },

  wake: (e, k) => {
    // what was two goes round itself until nobody can tell them apart
    for (const [i, c] of BLADES.entries()) {
      const a = k * 14 + i * Math.PI;
      const d = 3.2 * (1 - k);
      fx.show(i ? 'shard' : 'fire', e.x + S(a) * d, 1.2 + k * 2, e.z + K(a) * d, c, 0.9, a, 0.2, 1, deep(c));
      if (Math.random() < 0.3) fx.art(i ? 'frost' : 'burn', e.x + S(a) * d, 0, e.z + K(a) * d, c, 1.3, a, deep(c));
    }
  },

  tick: (e, dt) => {
    for (const [n, c] of [
      ['wL', FI],
      ['wR', IC],
    ]) {
      const q = at(e, n, 0, 0, 1);
      fx.lamp(q[0], q[1], q[2], c, 6, 0.6);
    }
    if (e.inv > 1) return;
    runClock(e, dt);
    drawFace(e, dt);
    if (!e.held) warmAndCold(e, dt);
  },
});
