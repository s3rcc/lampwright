// The second three of the Tidal Abyss: Ysmere (Coral Court), Captain Holm (Wreck of the Mercy), Vael (Crystal Trench).
import { go } from '../foes/poses.js';
import { afflict } from '../afflict.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { C } from '../combat/colors.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero, inLine } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { rgb, rand, chance, hypot, angDiff, angOf, TAU } from '../../core/utils.js';
import { RED, dmgOf, snd, strike, shot, shockring, blink } from '../foes/attacks.js';
import { dist, aimAt, turn, wait, approach } from '../foes/steering.js';
import {
  GO,
  AQ,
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
  spray,
  mid,
  add,
} from './kit.js';
import { FLOW, deep, burst, fall, ground, plunge, vanish } from './ink.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;

const SIDES = [
  ['L', 1],
  ['R', -1],
];

// ================================================================ YSMERE: in threes, and every hit gives her breath back
const ROSE = rgb(0xff8ae0);

const ysmPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    r.pos('hips', S(t * 1.1) * 0.05, S(t * 2.2) * 0.025 - 0.05, 0);
    r.set('hips', 0.02 + m * 0.12, S(t * 1.1) * 0.1, S(t * 1.1) * 0.05);
    r.set('torso', 0.02 + m * 0.05, 0, -S(t * 1.1) * 0.05);
    r.set('chest', -0.02 + S(t * 2.2) * 0.02, -0.15 - S(t * 1.1) * 0.08);
    r.set('head', 0.02, 0.18 + S(t * 0.7) * 0.1, S(t * 1.1) * 0.08);
    r.set('armL', -0.5, 0, 0.75 + S(t * 1.1) * 0.08);
    r.set('foreL', -0.95);
    r.set('fan', -0.4 + S(t * 2.2) * 0.12);
    r.set('armR', -0.1, 0, -0.35);
    r.set('foreR', -0.3);
    r.set('wpn', 0.62);
    // the four fins: folded away at first, half open once the reef has woken
    const w = e.phase > 1 ? 0.72 + S(t * 2) * 0.05 : 0.01;
    for (const [q, s] of SIDES) {
      r.sc('wg' + q, w);
      r.sc('wl' + q, w);
      r.set('wg' + q, 0, s * (0.45 + S(t * 2) * 0.08));
      r.set('wl' + q, 0, s * (0.55 + S(t * 2 - 0.6) * 0.08));
    }
  },
  {
    wind: {
      hips: [0, -0.35, 0],
      torso: [0, -0.35, 0],
      chest: [-0.05, -0.45, 0],
      head: [0, 0.95, 0],
      armR: [-1.5, 0, -1.3],
      foreR: [-0.7],
      wpn: [-0.4],
      armL: [-1.1, 0, 0.3],
      foreL: [-0.6],
    },
    hit: {
      $hips: [0, -0.15, 0.1],
      hips: [0.12, 0.35, 0],
      torso: [0.12, 0.45, 0],
      chest: [0.1, 0.45, 0],
      head: [0, -0.9, 0],
      armR: [-1.4, 0.85, 0.35],
      foreR: [-0.05],
      wpn: [0.05],
      armL: [0.6, 0, 1.1],
      foreL: [-0.2],
    },
    wind2: {
      hips: [0, 0.35, 0],
      torso: [0, 0.4, 0],
      chest: [0, 0.35, 0],
      head: [0, -0.8, 0],
      armR: [-1.4, 1.0, 0.7],
      foreR: [-1.0],
      wpn: [0.1],
      armL: [0.2, 0, 1.1],
    },
    hit2: {
      $hips: [0, -0.1, 0.05],
      hips: [0.05, -0.4, 0],
      torso: [0.05, -0.4, 0],
      chest: [0, -0.4, 0],
      head: [0, 0.9, 0],
      armR: [-1.45, -0.8, -1.2],
      foreR: [0],
      wpn: [0],
      armL: [-1.2, 0, 0.5],
    },
    up: {
      $hips: [0, 0.03, 0],
      torso: [-0.12],
      chest: [-0.2],
      head: [-0.25],
      armR: [-3.0, 0, 0.05],
      foreR: [-0.05],
      wpn: [-1.35],
      armL: [-2.2, 0, 0.9],
      foreL: [-0.4],
    },
    slam: {
      $hips: [0, -0.45, 0],
      hips: [0.35],
      torso: [0.35],
      chest: [0.2],
      head: [-0.55],
      armR: [-1.1, 0.1, 0.1],
      foreR: [0],
      wpn: [0.6],
      armL: [0.5, 0, 1.3],
    },
    spin: {
      torso: [-0.05],
      head: [-0.15],
      armR: [-1.45, 0, -1.35],
      foreR: [0],
      wpn: [0],
      armL: [-0.4, 0, 1.45],
      foreL: [-0.1],
    },
    aim: {
      $hips: [0, -0.2, -0.1],
      hips: [0.12, -0.6, 0],
      torso: [0.1, -0.35, 0],
      chest: [0, -0.2, 0],
      head: [0, 1.0, 0],
      armR: [-0.95, -0.3, -0.8],
      foreR: [-1.7],
      wpn: [1.1],
      armL: [-1.5, 0.6, 0],
      foreL: [0],
    },
    stab: {
      $hips: [0, -0.25, 0.25],
      hips: [0.3, 0.35, 0],
      torso: [0.2, 0.35, 0],
      chest: [0.05, 0.3, 0],
      head: [-0.35, -0.8, 0],
      armR: [-1.6, 0.1, 0.1],
      foreR: [0],
      wpn: [0.05],
      armL: [0.7, 0, 0.9],
    },
    crouch: {
      $hips: [0, -0.55, 0],
      hips: [0.35],
      torso: [0.25],
      head: [-0.3],
      armR: [0.5, 0, -0.8],
      armL: [0.5, 0, 0.9],
    },
    // a flower, hanging, about to come down
    bloom: (r, e) => {
      r.set('hips', 0.3);
      r.set('torso', -0.2);
      r.set('chest', -0.3);
      r.set('head', 0.4);
      r.set('armR', -0.6, 0, -1.7);
      r.set('foreR', -0.4);
      r.set('armL', -0.6, 0, 1.7);
      r.set('foreL', -0.4);
      for (const [q, s] of SIDES) {
        r.sc('wg' + q, 1.15);
        r.sc('wl' + q, 1.15);
        r.set('wg' + q, 0, s * (0.05 + S(e.t * 11) * 0.12));
        r.set('wl' + q, 0, s * (0.1 + S(e.t * 11 - 0.6) * 0.12));
      }
    },
    curtsy: {
      $hips: [0, -0.5, 0],
      hips: [0.15],
      torso: [0.3],
      chest: [0.2],
      head: [0.35],
      armR: [-0.3, 0, -1.0],
      foreR: [-0.4],
      armL: [-0.3, 0, 1.0],
      foreL: [-0.4],
    },
    kneel: {
      $hips: [0, -0.75, 0],
      torso: [0.4],
      chest: [0.25],
      head: [0.5],
      armR: [-0.8],
      wpn: [1.0],
      armL: [-0.5, 0, 0.3],
    },
    roar: (r, e) => {
      r.set('torso', -0.2);
      r.set('chest', -0.4);
      r.set('head', -0.45, S(e.t * 30) * 0.05);
      r.set('armR', -1.0, 0, -1.4);
      r.set('foreR', -0.2);
      r.set('armL', -1.0, 0, 1.4);
      r.set('foreL', -0.2);
      for (const [q, s] of SIDES) {
        r.sc('wg' + q, 1.1);
        r.sc('wl' + q, 1.1);
        r.set('wg' + q, 0, s * S(e.t * 21) * 0.1);
        r.set('wl' + q, 0, s * S(e.t * 21 + 1) * 0.1);
      }
    },
    hurt: { torso: [-0.2], chest: [-0.3], head: [-0.4, 0.3, 0], armR: [0.3, 0, -0.9], armL: [0.3, 0, 0.9] },
  },
);

/** she keeps something of everyone she touches. A share of her whole life, and never above what she began with */
const drink = (e, share = 0.005) => {
  if (e.hp >= e.maxHp) return;
  e.hp = Math.min(e.maxHp, e.hp + e.maxHp * share);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    fx.mote(e.x + S(a), 1 + i * 0.5, e.z + K(a), C.enemy, 0.14, 0.9, 1.6);
  }
  fx.light(e.x, 2.4, e.z, ROSE, 5, 0.4, 2);
};
const sip = (s, hit, e) => hit && drink(e);

const reef = (e, x, z, r = 1.6, dur = 4) =>
  zone({ x, z, r, dur, every: 0.4, own: 1, dmg: dmgOf(e, 0.45), from: e, c: ROSE, draw: ground(ROSE, r) });

/** one pass of the flurry: along a shown line, cutting everything on both sides */
function* pass(e, t, len) {
  yield* wait(e, t, (k) => {
    if (k < 0.7) turn(e, 10);
    fx.line(e.x, e.z, e.yaw, len, 2.3, RED, 0.95, k);
  });
  snd(e, 'dash', 0.9, 1.2);
  const x0 = e.x;
  const z0 = e.z;
  const a = e.yaw;
  const seen = new Set();
  let next = 0;
  let k = 0;
  while (k < len) {
    k += 34 * e.dt;
    e.x = x0 + S(a) * k;
    e.z = z0 + K(a) * k;
    e.spinA = (e.spinA || 0) + 26 * e.dt;
    eachHero((p) => {
      if (seen.has(p) || dist(e, p) > 2.9) return;
      if (hurtHero(p, dmgOf(e, 0.95), e)) {
        seen.add(p);
        drink(e, 0.007);
      }
    });
    if (k > next) {
      next = k + 1.6;
      fx.art('whirl', e.x, 0.8, e.z, ROSE, 2.7, Math.random() * TAU, deep(ROSE), Math.random() < 0.5);
      snd(e, 'swing1', 0.5, 1.4);
    }
    if (G.arena.collide(e, e.r)) break;
    yield;
  }
  e.spinA = 0;
}

const YSMERE = [
  {
    // one, two, three. The third is the one that travels
    n: 'waltz',
    w: 2.3,
    near: 6,

    *f(e) {
      yield* approach(e, 4, 2, 1.6);
      const fn = (s, hit) => sip(s, hit, e);
      for (let i = 0; i < e.phase; i++) {
        yield* combo(e, { r: 5, half: 1.1, lunge: 9, rec: 0.05, snd: 'swing2', hue: ROSE, fn }, [
          { t: i ? 0.42 : 0.52 },
          { t: 0.34, wind: 'wind2', hit: 'hit2', dir: -1 },
          { t: 0.52, shape: 'line', len: 9, w: 0.95, wind: 'aim', hit: 'stab', lunge: 15, m: 1.2, rec: 0.2 },
        ]);
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'flurry',
    w: 1.7,

    *f(e) {
      go(e, 'crouch', 10);
      snd(e, 'charge', 0.7, 1.5);
      yield* wait(e, 0.4);
      go(e, 'spin', 14);
      yield* wait(e, 0.55, (k) => {
        e.hop = S(k * 1.57) * 2;
        fx.show('closing', e.x, 1.5 + e.hop, e.z, ROSE, 3.5, 0, (k * 2 * 0.34) % 0.34, 1, deep(ROSE));
      });
      for (let i = 0; i < 2 + e.phase; i++) {
        yield* pass(e, i ? 0.42 : 0.6, 11);
        e.hop = 1;
      }
      e.hop = 0;
      go(e, 'curtsy', 9);
      yield* wait(e, 1.3);
    },
  },
  {
    n: 'thrusts',
    w: 1.6,

    *f(e) {
      const n = 3 + e.phase;
      for (let i = 0; i < n; i++) {
        yield* strike(e, {
          shape: 'line',
          len: 11,
          w: 0.8,
          t: i ? 0.38 : 0.6,
          wind: 'aim',
          hit: 'stab',
          lunge: 17,
          tr: 9,
          rec: 0.08,
          snd: 'swing1',
          hue: ROSE,
          fn: (s, hit) => sip(s, hit, e),
        });
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // step through the gap in each ring, and it is a dance
    n: 'turns',
    w: 1.5,

    *f(e) {
      const q = mid();
      yield* blink(e, q[0], q[1], 0.25);
      G.ui?.bark(e.def.name, tr('bosses.ysmere.bark.andTurn'));
      let g = aimAt(e);
      const n = 3 + e.phase;
      for (let i = 0; i < n; i++) {
        go(e, 'wind', 12);
        yield* wait(e, i ? 0.42 : 0.7, (k) => fx.rune(e.x, e.z, 3, RED, k, 1, 3));
        go(e, 'spin', 30);
        e.spinA = 0;
        g += (i % 2 ? -1 : 1) * rand(0.6, 1.1);
        shockring(e.x, e.z, {
          r0: 1,
          r1: 16,
          v: 8,
          dmg: dmgOf(e, 0.9),
          from: e,
          c: ROSE,
          th: 0.5,
          gap: { ang: g, half: 0.45 },
        });
        snd(e, 'bell', 0.6, 1.2 + i * 0.12);
        yield* wait(e, 0.38, (k) => {
          e.spinA = k * TAU;
        });
        e.spinA = 0;
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'fans',
    w: 1.4,

    *f(e) {
      for (let i = 0; i < 2 + e.phase; i++) {
        const w = i % 2 ? -1 : 1;
        go(e, w > 0 ? 'wind' : 'wind2', 12);
        yield* wait(e, i ? 0.36 : 0.6, (k) => {
          turn(e, 7);
          fx.cone(e.x, e.z, 7, e.yaw, 0.9, RED, 0.45, k);
        });
        go(e, w > 0 ? 'hit' : 'hit2', 40);
        for (let j = -3; j <= 3; j++) {
          shot(e, {
            ang: e.yaw + j * 0.27,
            sp: 9.5,
            turn: w * 0.42,
            life: 2.6,
            c: ROSE,
            size: 0.55,
            art: 'crest',
            snd: j ? 'blip' : 'swing1',
          });
        }
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // up, open, and down: the reef grows where she lands
    n: 'bloom',
    p: 2,
    w: 1.8,

    *f(e) {
      const p = e.target;
      go(e, 'crouch', 10);
      yield* wait(e, 0.35);
      go(e, 'bloom', 10);
      snd(e, 'charge', 1, 0.8);
      e.free = true;
      yield* wait(e, 1.5, (k) => {
        const h = Math.min(1, k * 2.2);
        e.hop = S(h * 1.57) * 7;
        const f = Math.min(1, 3.2 * e.dt);
        e.x += (p.x - e.x) * f;
        e.z += (p.z - e.z) * f;
        fx.circ(e.x, e.z, 5.2, RED, 0.95, k);
        fx.lamp(e.x, 5, e.z, ROSE, 12, 1 + k * 2);
      });
      yield* wait(e, 0.4, (k) => {
        fx.circ(e.x, e.z, 5.2, RED, 1.1, 1);
        e.hop = 7 * (1 - k * k * k);
      });
      e.hop = 0;
      e.free = false;
      go(e, 'slam', 44);
      crash(e, e.x, e.z, 5, { c: ROSE });
      eachHero((h) => dist(e, h) < 5.4 && hurtHero(h, dmgOf(e, 1.5), e) && drink(e, 0.012));
      reef(e, e.x, e.z, 3.2, 6);
      const o = rand(TAU);
      for (let i = 0; i < 6; i++) {
        lane(e, e.x, e.z, o + (i / 6) * TAU, 15, 0.8, {
          wait: 0.25,
          delay: 0.75,
          f: spray,
          step: 2.4,
          quiet: i,
          snd: 'water',
        });
      }
      yield* wait(e, 1.6);
    },
  },
  {
    // partners who are not there cut in, one from every side
    n: 'gala',
    p: 2,
    w: 1.5,

    *f(e) {
      go(e, 'curtsy', 9);
      snd(e, 'bell', 0.8, 1.6);
      yield* wait(e, 0.5);
      const o = rand(TAU);
      const n = 9;
      for (let i = 0; i < n; i++) {
        const p = e.target;
        const a = o + i * 2.25;
        const x = p.x + p.vx * 0.25 + S(a) * 6;
        const z = p.z + p.vz * 0.25 + K(a) * 6;
        go(e, i % 2 ? 'wind2' : 'wind', 14);
        hazard({
          shape: 'line',
          x,
          z,
          ang: a + Math.PI,
          len: 11,
          w: 1,
          delay: 0.72,
          dmg: dmgOf(e, 0.9),
          from: e,
          draw: (h, k) => {
            fx.show('puff', x, 0.6, z, ROSE, 1 + k * 0.5, 0, (h.t * 0.6) % 0.4, 0.8, deep(ROSE));
            fx.lamp(x, 1.4, z, ROSE, 4, k * 1.5);
          },
          fn: () => {
            fx.art('lance', x, 1, z, ROSE, 11, a + Math.PI, deep(ROSE));
            audio.play('swing1', { x, z, v: 0.6, p: 1.3 });
          },
        });
        yield* wait(e, 0.28);
      }
      yield* wait(e, 0.5);
      yield* blink(e, e.target.x + S(o) * 4.5, e.target.z + K(o) * 4.5, 0.2);
      e.yaw = aimAt(e);
      yield* strike(e, {
        shape: 'circle',
        r: 5,
        t: 0.6,
        wind: 'wind',
        hit: 'spin',
        m: 1.2,
        rec: 0.9,
        hue: ROSE,
        fn: (s, hit) => sip(s, hit, e),
      });
    },
  },
];

boss('ysmere', {
  name: tr('bosses.ysmere.name'),
  title: tr('bosses.ysmere.title'),
  place: 'reef',
  hp: 3300,
  dmg: 15,
  sp: 4.8,
  r: 0.95,
  h: 5.2,
  scale: 1.5,
  soul: 0xff8ae0,
  swing: 'cut',
  view: { zoom: 1.12, pitch: 0.82 },
  stride: 0.7,
  stepT: 0.2,
  lift: 0.25,
  pose: ysmPose,
  ai: (e) => fight(e, YSMERE),
  moves: YSMERE,

  init: (e) =>
    phases(
      e,
      [0.55],
      [
        function* (e) {
          yield* roar(e, ROSE, tr('bosses.ysmere.init.myWaltz'));
          for (let i = 0; i < 6; i++) reef(e, e.x + S(i * 1.05) * 5, e.z + K(i * 1.05) * 5, 1.6, 4);
        },
      ],
    ),

  tick: (e) => {
    if (e.phase < 2 || Math.random() > 0.25) return;
    fx.mote(e.x + S(e.t * 7) * 1.4, 1 + Math.random() * 3, e.z + K(e.t * 7) * 1.4, ROSE, 0.1, 1.4, 0.5);
  },
});

// ================================================================ HOLM: grief with an anchor on the end of it
export const IRON = rgb(0x9aa0b0);
const BRINE = AQ;

const holPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    const w = e.walk;
    const wild = e.phase > 1 ? 1 : 0;
    r.pos('hips', S(w) * 0.08 * m, S(t * 1.5) * 0.03 - 0.06 - Math.abs(K(w)) * 0.08 * m - wild * 0.12, 0);
    r.set('hips', 0.05, S(w) * 0.1 * m, S(t * 0.9) * 0.04 + S(w) * 0.08 * m);
    r.set('torso', 0.1 + m * 0.08 + wild * 0.18, 0, S(t * 0.9 + 0.6) * 0.03);
    r.set('chest', 0.1 + S(t * 1.5 - 0.4) * 0.03 + wild * 0.12, -0.08);
    r.set('head', -0.05 - wild * 0.25, S(t * 0.6) * 0.2, S(t * 0.9) * 0.08 + wild * S(t * 9) * 0.03);
    r.set('wheel', 0, 0, t * 0.25);
    r.snap('wheel');
    r.set('armL', -1.0 + S(t * 0.9) * 0.05, 0, 0.35);
    r.set('foreL', -0.75);
    r.set('armR', 0.15 - S(w) * 0.15 * m, 0, -0.3);
    r.set('foreR', -0.25);
    r.set('anc', 0.95);
  },
  {
    wind: {
      hips: [0, -0.35, 0],
      torso: [-0.05, -0.5, 0],
      chest: [0, -0.35, 0],
      head: [0, 0.85, 0],
      armR: [-1.4, 0, -1.4],
      foreR: [-0.4],
      anc: [-0.3],
      armL: [-0.5, 0, 0.6],
    },
    hit: {
      $hips: [0, -0.15, 0.1],
      hips: [0.12, 0.35, 0],
      torso: [0.3, 0.5, 0],
      chest: [0.15, 0.4, 0],
      head: [-0.1, -0.8, 0],
      armR: [-1.35, 0.75, 0.35],
      foreR: [-0.05],
      anc: [0.05],
      armL: [0.6, 0, 0.8],
      foreL: [-0.2],
    },
    wind2: {
      hips: [0, 0.35, 0],
      torso: [0, 0.5, 0],
      chest: [0, 0.4, 0],
      head: [0, -0.8, 0],
      armR: [-1.4, 0.95, 0.8],
      foreR: [-0.7],
      anc: [0.1],
      armL: [0.2, 0, 0.8],
    },
    hit2: {
      hips: [0.1, -0.35, 0],
      torso: [0.25, -0.5, 0],
      chest: [0.1, -0.4, 0],
      head: [-0.1, 0.8, 0],
      armR: [-1.4, -0.85, -1.1],
      foreR: [0],
      anc: [0.05],
      armL: [-0.9, 0, 0.4],
    },
    up: {
      $hips: [0, 0.05, -0.1],
      torso: [-0.3],
      chest: [-0.25],
      head: [0.1],
      armR: [-2.9, 0, -0.1],
      foreR: [-0.3],
      anc: [-0.9],
      armL: [-2.5, 0, 0.3],
      foreL: [-0.5],
    },
    slam: {
      $hips: [0, -0.4, 0.1],
      hips: [0.3],
      torso: [0.55],
      chest: [0.25],
      head: [-0.65],
      armR: [-1.1, 0, 0.1],
      foreR: [-0.05],
      anc: [0.55],
      armL: [-0.6, 0, 0.5],
    },
    crouch: {
      $hips: [0, -0.5, 0],
      hips: [0.35],
      torso: [0.35],
      head: [-0.5],
      armR: [0.7, 0, -0.7],
      anc: [0.7],
      armL: [0.4, 0, 0.8],
    },
    air: {
      hips: [-0.15],
      torso: [-0.25],
      chest: [-0.2],
      head: [0.2],
      armR: [-2.7, 0, -0.4],
      foreR: [-0.3],
      anc: [-0.8],
      armL: [-1.5, 0, 1.3],
    },
    // the hand is empty: the anchor is at the other end of the hall
    cast: (r) => {
      r.pos('hips', 0, -0.25, 0.1);
      r.set('hips', 0.2, 0.2);
      r.set('torso', 0.25, 0.35);
      r.set('head', -0.3, -0.5);
      r.set('armR', -1.55, 0.2, 0.1);
      r.set('foreR', 0);
      r.sc('anc', 0.01);
      r.snap('anc');
      r.set('armL', 0.4, 0, 0.7);
    },
    haul: (r, e) => {
      r.pos('hips', 0, -0.3, -0.2);
      r.set('hips', -0.1, -0.2);
      r.set('torso', -0.25, -0.35);
      r.set('head', -0.1, 0.5);
      r.set('armR', -1.0 + S(e.t * 19) * 0.1, -0.2, -0.4);
      r.set('foreR', -1.3);
      r.sc('anc', 0.01);
      r.set('armL', -1.3, -0.4, 0);
      r.set('foreL', -0.7 - S(e.t * 19) * 0.1);
    },
    spin: {
      torso: [0.05],
      head: [-0.2],
      armR: [-1.5, 0, -1.4],
      foreR: [0],
      anc: [0],
      armL: [-0.5, 0, 1.3],
      foreL: [-0.2],
    },
    order: (r, e) => {
      r.set('torso', -0.1, 0.3);
      r.set('chest', -0.1);
      r.set('head', -0.35, -0.2, S(e.t * 34) * 0.05);
      r.set('armL', -2.6, 0, 0.35);
      r.set('foreL', -0.15);
    },
    kneel: { $hips: [0, -0.6, 0], torso: [0.45], chest: [0.3], head: [0.45], armR: [-0.7], anc: [1.0], armL: [-0.9] },
    roar: (r, e) => {
      r.set('torso', -0.3);
      r.set('chest', -0.35);
      r.set('head', -0.5, 0, S(e.t * 37) * 0.09);
      r.set('armR', -1.0, 0, -1.3);
      r.set('foreR', -0.5);
      r.set('anc', -0.3);
      r.set('armL', -1.4, 0, 1.2);
      r.set('foreL', -0.6);
    },
    hurt: { torso: [-0.25], chest: [-0.25], head: [-0.4], armR: [0.3, 0, -0.8], armL: [0.3, 0, 0.8] },
  },
);

const thud = (e, x, z, r = 3) => {
  crash(e, x, z, r, { c: BRINE });
  plunge(x, z, r * 0.45, BRINE);
};

/** a broadside from over the rail: rows of shot walking across the deck */
const broadside = (e, a, wait0 = 0) => {
  const q = mid();
  const s = a + Math.PI / 2;
  const hole = Math.floor(rand(-2, 3));
  for (let i = -3; i <= 3; i++) {
    if (i === hole) continue;
    for (let j = 0; j < 7; j++) {
      const x = q[0] + S(s) * i * 4 + S(a) * (j * 4.2 - 13);
      const z = q[1] + K(s) * i * 4 + K(a) * (j * 4.2 - 13);
      if (G.arena.sdf(x, z) > -0.3) continue;
      spot(e, x, z, 1.75, {
        wait: wait0 + j * 0.2,
        delay: 0.95,
        draw: fall('boulder', IRON, 0.7, 12, 0.5),
        f: (X, Z, r) => {
          burst(X, Z, r, BRINE);
          if (!(i % 2)) audio.play('boom', { x: X, z: Z, v: 0.4, p: 0.8 });
        },
      });
    }
  }
};

export const HOLM = [
  {
    n: 'haul',
    w: 2.1,
    near: 7,

    *f(e) {
      yield* approach(e, 5, 2.2, 1.5);
      yield* combo(e, { r: 6.8, half: 1.25, lunge: 7, rec: 0.12, snd: 'heavy', hue: BRINE }, [
        { t: 0.72 },
        { t: 0.5, wind: 'wind2', hit: 'hit2', dir: -1 },
        {
          shape: 'line',
          len: 9.5,
          w: 1.6,
          t: 0.8,
          wind: 'up',
          hit: 'slam',
          m: 1.35,
          rec: 0.8,
          snd: 'slam',
          noSlash: 1,
          fn: (s) => {
            for (let i = 1; i < 4; i++) thud(e, s.x + S(s.ang) * i * 2.8, s.z + K(s.ang) * i * 2.8, 1.6 + i * 0.5);
          },
        },
      ]);
    },
  },
  {
    // out goes the anchor; the chain brings back whatever it lies beside
    n: 'cast',
    w: 1.8,
    far: 6,

    *f(e) {
      for (let v = 0; v < e.phase; v++) {
        const L = 16;
        yield* strike(e, {
          shape: 'line',
          len: L,
          w: 1.2,
          t: v ? 0.6 : 0.85,
          wind: 'wind',
          hit: 'cast',
          rec: 0,
          m: 1.1,
          snd: 'throw',
          noSlash: 1,
        });
        const a = e.yaw;
        const X = e.x + S(a) * L;
        const Z = e.z + K(a) * L;
        const chain = (k) => {
          const h = at(e, 'foreR', 0, -0.6, 0);
          const d = L * k;
          const x = e.x + S(a) * d;
          const z = e.z + K(a) * d;
          // from his hand to the anchor, wherever the hand is by now
          const long = Math.hypot(x - h[0], z - h[2]);
          const way = Math.atan2(x - h[0], z - h[2]);
          if (long > 0.5) fx.show('chain', h[0], 1.1, h[2], IRON, 3.6, way, 0, 1, deep(IRON), 0, long);
          fx.show('iron', x, 0.8, z, IRON, 2.8, a, e.t % 0.3, 1, deep(IRON));
        };
        yield* wait(e, 0.16, (k) => chain(k));
        thud(e, X, Z, 2.6);
        yield* wait(e, 0.55, (k) => {
          chain(1);
          fx.line(e.x, e.z, a, L, 1.5, RED, 0.95, k);
        });
        go(e, 'haul', 26);
        snd(e, 'gear', 0.8, 1.3);
        eachHero((p) => {
          if (!inLine({ x: p.x, z: p.z, r: 0.3 }, e.x, e.z, a, L, 1.5)) return;
          if (!hurtHero(p, dmgOf(e, 0.7), e)) return;
          const f = Math.min(34, dist(e, p) * 4.2);
          p.kx -= S(a) * f;
          p.kz -= K(a) * f;
        });
        yield* wait(e, 0.38, (k) => chain(1 - k * 0.92));
        yield* strike(e, {
          r: 6.2,
          half: 1.35,
          t: 0.62,
          wind: 'wind',
          hit: 'hit',
          m: 1.25,
          rec: 0.3,
          snd: 'heavy',
          hue: BRINE,
        });
      }
      yield* wait(e, 0.6);
    },
  },
  {
    // no plan in it at all
    n: 'leaps',
    w: 1.9,

    *f(e) {
      const n = 2 + e.phase;
      for (let i = 0; i < n; i++) {
        yield* leap(e, {
          r: 3.9,
          h: 6.5,
          t: e.phase > 1 ? 0.68 : 0.82,
          t0: i ? 0.12 : 0.45,
          f: 11,
          c: BRINE,
          rec: 0.08,
          fn: (e) => {
            plunge(e.x, e.z, 2, BRINE);
            if (i === n - 1) shockring(e.x, e.z, { r0: 3.5, r1: 14, v: 9, dmg: dmgOf(e, 0.8), from: e, c: BRINE });
          },
        });
      }
      yield* wait(e, 1);
    },
  },
  {
    n: 'broadside',
    w: 1.6,

    *f(e) {
      go(e, 'order', 10);
      G.ui?.bark(e.def.name, tr('bosses.holm.bark.runOutTheGuns'));
      snd(e, 'bell', 0.9, 0.7);
      yield* wait(e, 0.5, () => turn(e));
      const a = Math.floor(rand(4)) * (TAU / 4) + Math.PI / 4;
      broadside(e, a);
      if (e.phase > 1) broadside(e, a + Math.PI / 2, 1.5);
      yield* wait(e, 1.5 + e.phase * 0.7);
    },
  },
  {
    // the anchor goes round. Under his arm is the one dry place on deck, until it is not
    n: 'round',
    w: 1.5,

    *f(e) {
      const q = mid();
      yield* leap(e, { x: q[0], z: q[1], r: 3.6, h: 5, t: 0.8, t0: 0.35, c: BRINE, rec: 0.1 });
      go(e, 'spin', 10);
      for (let v = 0; v < 1 + e.phase; v++) {
        snd(e, 'charge', 0.6, 0.9);
        yield* wait(e, v ? 0.75 : 1.05, (k) => {
          e.spinA = k * k * TAU;
          for (const r of [6.3, 8.5, 10.7]) fx.ring(e.x, e.z, r, RED, 0.5 + k * 0.5, 2.2 / r);
        });
        snd(e, 'heavy', 1, 0.7);
        fx.shake(0.4);
        eachHero((p) => {
          const d = dist(e, p);
          if (d > 3.9 && d < 10.7) hurtHero(p, dmgOf(e, 1.2), e);
        });
        yield* wait(e, 0.4, (k) => {
          e.spinA = k * TAU;
          fx.band(FLOW.surf, e.x, e.z, 7.2, 3, BRINE, deep(BRINE), S(k * 3.1) * 1.6);
          fx.show('tideround', e.x, 1.1, e.z, BRINE, 10, e.spinA, 0.1 + k * 0.15, 1, deep(BRINE));
        });
        e.spinA = 0;
        yield* strike(e, {
          shape: 'circle',
          r: 4.4,
          t: 0.62,
          wind: 'up',
          hit: 'slam',
          rec: 0.15,
          snd: 'slam',
          noSlash: 1,
          fn: () => thud(e, e.x, e.z, 4),
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    // everybody he went back for
    n: 'hands',
    p: 2,
    w: 1.6,

    *f(e) {
      go(e, 'order', 9);
      snd(e, 'roar', 0.7, 0.7);
      yield* wait(e, 0.6);
      const n = 11;
      for (let i = 0; i < n; i++) {
        const p = e.target;
        const lead = i % 2 ? 0.5 : 0;
        hazard({
          x: p.x + p.vx * lead,
          z: p.z + p.vz * lead,
          r: 1.6,
          delay: 0.8,
          from: e,
          fn: (h) => {
            for (let j = 0; j < 3; j++) {
              fx.art('hand', h.x + S(j * 2.1) * 0.8, 0, h.z + K(j * 2.1) * 0.8, BRINE, 1.6, 0, deep(BRINE), j % 2);
            }
            audio.play('water', { x: h.x, z: h.z, v: 0.4, p: 0.8 });
            eachHero((hero) => {
              if (hypot(hero.x - h.x, hero.z - h.z) > h.r + 0.3) return;
              if (hurtHero(hero, dmgOf(e, 0.8), e)) afflict(hero, 'slow', 1.6, e);
            });
          },
        });
        yield* wait(e, 0.24, () => turn(e, 3));
      }
      yield* leap(e, { r: 4.4, h: 8, t: 0.95, t0: 0.25, c: BRINE, m: 1.4, rec: 1 });
    },
  },
];

boss('holm', {
  name: tr('bosses.holm.name'),
  title: tr('bosses.holm.title'),
  place: 'wreck',
  hp: 3900,
  dmg: 16,
  sp: 3.9,
  r: 1.25,
  h: 5.4,
  scale: 1.5,
  soul: 0x4ab4ff,
  swing: 'tide',
  view: { zoom: 1.15, pitch: 0.82 },
  thud: 0.9,
  stride: 0.75,
  stepT: 0.27,
  lift: 0.32,
  pose: holPose,
  ai: (e) => fight(e, HOLM),
  moves: HOLM,

  init: (e) =>
    phases(
      e,
      [0.55],
      [
        function* (e) {
          yield* roar(e, BRINE, tr('bosses.holm.init.allHands'));
          add('knight', 1, e);
        },
      ],
    ),

  tick: (e) => {
    const p = at(e, 'lamp', 0, -0.4, 0);
    fx.lamp(p[0], p[1], p[2], GO, 9, 1.5);
  },
});

// ================================================================ VAEL: gravity, with a face
const DARK = [0.2, 0.12, 0.5];
const PIT = [0.02, 0.01, 0.07];

const vaePose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    r.pos('core', 0, S(t * 1.1) * 0.22 + 0.1, 0);
    r.set('core', 0.08 + m * 0.18, S(t * 0.4) * 0.08, S(t * 0.7) * 0.05);
    r.set('chest', 0.12 + S(t * 1.1 - 0.4) * 0.03, S(t * 0.6) * 0.05);
    r.set('head', 0.12, S(t * 0.5) * 0.2, S(t * 0.8) * 0.12);
    r.set('jawL', S(t * 2) * 0.05, 0.08 + S(t * 2) * 0.05);
    r.set('jawR', S(t * 2) * 0.05, -0.08 - S(t * 2) * 0.05);
    r.set('halo', 0, 0, t * 0.22);
    r.snap('halo');
    r.set('ring', 0.25, t * (e.phase > 1 ? 1.5 : 0.6), 0);
    r.snap('ring');
    for (const [q, s] of SIDES) {
      r.set('arm' + q, -0.4 + S(t * 1.1 + s) * 0.06, 0, s * 0.3);
      r.set('fore' + q, -0.75 + S(t * 1.1 + s - 0.5) * 0.08);
      r.set('ha' + q, 0.25);
      r.set('sm' + q, -0.4, 0, s * 0.1);
      r.set('sf' + q, -0.8 + S(t * 1.6 + s) * 0.1, -s * 0.3, 0);
    }
    for (let i = 0; i < 7; i++) r.set('t' + i, S(t * 1.4 - i * 0.6) * 0.06, S(t * 1.1 - i * 0.5) * 0.12, 0);
  },
  {
    wind: {
      core: [0, -0.35, 0],
      chest: [-0.05, -0.55, 0],
      head: [0, 0.75, 0],
      armR: [-1.7, 0, -1.25],
      foreR: [-0.7],
      haR: [-0.4],
      armL: [-0.7, 0, 0.5],
    },
    hit: {
      core: [0.25, 0.35, 0],
      chest: [0.3, 0.6, 0],
      head: [-0.1, -0.7, 0],
      armR: [-1.3, 0.75, 0.3],
      foreR: [-0.1],
      armL: [0.4, 0, 0.8],
    },
    wind2: {
      core: [0, 0.35, 0],
      chest: [-0.05, 0.55, 0],
      head: [0, -0.75, 0],
      armL: [-1.7, 0, 1.25],
      foreL: [-0.7],
      haL: [-0.4],
      armR: [-0.7, 0, -0.5],
    },
    hit2: {
      core: [0.25, -0.35, 0],
      chest: [0.3, -0.6, 0],
      head: [-0.1, 0.7, 0],
      armL: [-1.3, -0.75, -0.3],
      foreL: [-0.1],
      armR: [0.4, 0, -0.8],
    },
    up: {
      $core: [0, 0.5, 0],
      chest: [-0.3],
      head: [-0.25],
      armL: [-2.7, 0, 0.45],
      foreL: [-0.35],
      armR: [-2.7, 0, -0.45],
      foreR: [-0.35],
    },
    slam: {
      $core: [0, -1.0, 0],
      core: [0.4],
      chest: [0.5],
      head: [-0.6],
      armL: [-1.25, 0, 0.05],
      foreL: [-0.05],
      armR: [-1.25, 0, -0.05],
      foreR: [-0.05],
    },
    // both arms wide open: come here
    call: (r, e) => {
      r.pos('core', 0, 0.35, 0);
      r.set('chest', -0.2);
      r.set('head', 0.15, 0, S(e.t * 12) * 0.05);
      r.set('jawL', -0.1, 0.5);
      r.set('jawR', -0.1, -0.5);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -1.1, 0, s * 1.15);
        r.set('fore' + q, -0.6 + S(e.t * 7 + s) * 0.08);
      }
    },
    grasp: {
      $core: [0, -0.7, 0.3],
      core: [0.3],
      chest: [0.35],
      head: [-0.3],
      armL: [-1.5, -0.6, -0.15],
      foreL: [-0.75],
      armR: [-1.5, 0.6, 0.15],
      foreR: [-0.75],
    },
    spin: { core: [0.1], armL: [-0.3, 0, 1.5], foreL: [-0.1], armR: [-0.3, 0, -1.5], foreR: [-0.1] },
    curl: (r) => {
      r.set('core', 0.7);
      r.set('chest', 0.6);
      r.set('head', 0.6);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -1.6, -s * 0.5, 0);
        r.set('fore' + q, -1.9);
      }
      for (let i = 0; i < 7; i++) r.set('t' + i, 0.45);
    },
    kneel: { $core: [0, -1.3, 0], chest: [0.4], head: [0.55], armL: [-0.7, 0, 0.3], armR: [-0.7, 0, -0.3] },
    roar: (r, e) => {
      r.pos('core', 0, 0.5, 0);
      r.set('chest', -0.4);
      r.set('head', -0.45, 0, S(e.t * 35) * 0.07);
      r.set('jawL', -0.3, 0.7);
      r.set('jawR', -0.3, -0.7);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -1.5, 0, s * 1.25);
        r.set('fore' + q, -0.5);
        r.set('sm' + q, -1.4, 0, s * 0.6);
      }
    },
    hurt: { chest: [-0.35], head: [-0.5], armL: [0.2, 0, 0.9], armR: [0.2, 0, -0.9] },
  },
);

/** a hole in the floor of the world: everybody near it leans in */
const well = (e, x, z, o = {}) => {
  const R = o.r || 9;
  return zone({
    x,
    z,
    r: 1.5,
    dur: o.dur || 5,
    every: 0.35,
    own: 1,
    dmg: dmgOf(e, 0.6),
    from: e,

    move: (q, d) =>
      eachHero((p) => {
        const l = hypot(p.x - q.x, p.z - q.z);
        if (l < 0.4 || l > R) return;
        const f = (o.f || 17) * (1 - (l / R) * 0.6) * d;
        p.kx += ((q.x - p.x) / l) * f;
        p.kz += ((q.z - p.z) / l) * f;
      }),

    draw: (q, k, a) => {
      fx.circ(q.x, q.z, 1.6, RED, 0.9 * a, 1);
      fx.show('ball', q.x, 1.2, q.z, DARK, 1.5 * a, 0, q.t, 1, PIT);
      fx.show('closing', q.x, 0.15, q.z, VI, R * 0.62 * a, 0, (q.t * 0.55) % 0.34, 0.8, deep(VI));
      fx.band(FLOW.shock, q.x, q.z, 1.9, 0.22, VI, deep(VI), a);
    },
  });
};

const starfall = (e, x, z, r = 2, o = {}) =>
  spot(e, x, z, r, {
    delay: 1,
    draw: fall('meteor', VI, 1.2, 18, 0.35),
    f: (X, Z, R) => {
      burst(X, Z, R, VI);
      fx.art('star', X, 0.8, Z, VI, R * 0.9, 0, deep(VI));
      audio.play('boom', { x: X, z: Z, v: 0.45, p: 1.1 });
    },
    ...o,
  });

export const VAEL = [
  {
    n: 'claws',
    w: 2.1,
    near: 7,

    *f(e) {
      yield* approach(e, 5.2, 2, 1.5);
      yield* combo(e, { r: 6.6, half: 1.15, lunge: 8, rec: 0.12, snd: 'heavy' }, [
        { t: 0.64 },
        { t: 0.46, wind: 'wind2', hit: 'hit2', dir: -1 },
        {
          shape: 'circle',
          off: 2.2,
          r: 4.6,
          t: 0.8,
          wind: 'up',
          hit: 'slam',
          m: 1.3,
          rec: 0.7,
          snd: 'slam',
          noSlash: 1,
          fn: (s) => {
            crash(e, s.x, s.z, 4.2, { c: VI });
            if (e.phase > 1)
              for (let i = 0; i < 8; i++) shot(e, { ang: s.ang + (i / 8) * TAU, sp: 7, c: VI, size: 0.5 });
          },
        },
      ]);
    },
  },
  {
    n: 'shower',
    w: 1.6,

    *f(e) {
      go(e, 'up', 9);
      snd(e, 'charge', 0.8, 0.9);
      yield* wait(e, 0.55);
      const n = 9 + e.phase * 5;
      for (let i = 0; i < n; i++) {
        const p = e.target;
        const a = rand(TAU);
        const d = i % 3 ? rand(2, 8) : 0;
        starfall(e, p.x + p.vx * 0.4 + S(a) * d, p.z + p.vz * 0.4 + K(a) * d, i % 3 ? 1.8 : 2.4);
        yield* wait(e, 0.17);
      }
      yield* wait(e, 0.9);
    },
  },
  {
    // somewhere to stand is slowly taken away
    n: 'well',
    w: 1.6,

    *f(e) {
      go(e, 'call', 8);
      G.ui?.bark(e.def.name, tr('bosses.vael.bark.fallWithMe'));
      snd(e, 'charge', 1, 0.5);
      const q = mid();
      const o = rand(TAU);
      const n = e.phase;
      const P = Array.from({ length: n }, (_, i) => [
        q[0] + S(o + i * Math.PI) * (n > 1 ? 6 : 0),
        q[1] + K(o + i * Math.PI) * (n > 1 ? 6 : 0),
      ]);
      yield* wait(e, 0.8, (k) => P.forEach(([x, z]) => fx.circ(x, z, 1.7, RED, 0.95, k)));
      for (const [x, z] of P) well(e, x, z, { dur: 5.4, f: n > 1 ? 15 : 19, r: n > 1 ? 8 : 12 });
      for (let i = 0; i < 4; i++) {
        go(e, i % 2 ? 'wind' : 'wind2', 12);
        yield* wait(e, 0.5, () => turn(e, 6));
        go(e, i % 2 ? 'hit' : 'hit2', 36);
        for (let j = -2; j <= 2; j++)
          shot(e, { ang: e.yaw + j * 0.26, sp: 8, life: 3, c: VI, size: 0.5, snd: j ? 'blip' : 'zap' });
        yield* wait(e, 0.55);
      }
      yield* wait(e, 0.4);
    },
  },
  {
    // seven lights go up, and then the lines between them matter
    n: 'figure',
    w: 1.7,

    *f(e) {
      go(e, 'call', 9);
      snd(e, 'bell', 0.7, 1.7);
      const q = mid();
      const o = rand(TAU);
      const n = 5 + e.phase * 2;
      const P = Array.from({ length: n }, (_, i) => {
        const a = o + ((i * 3) % n) * (TAU / n) + rand(-0.2, 0.2);
        const d = i % 2 ? 11.5 : rand(6, 11);
        return [q[0] + S(a) * d, q[1] + K(a) * d];
      });
      const T = 1.5 + n * 0.13;
      P.forEach(([x, z], i) => {
        const [X, Z] = P[(i + 1) % n];
        const len = hypot(X - x, Z - z);
        const a = angOf(X - x, Z - z);
        lane(e, x, z, a, len, 0.75, {
          wait: i * 0.13,
          delay: T - i * 0.13,
          quiet: i > 0,
          snd: 'beam',
          draw: (h) => {
            fx.show('ball', x, 1.6, z, VI, 0.6, 0, h.t, 1, deep(VI));
            fx.lamp(x, 1.6, z, VI, 4, 1);
          },
          f: () => {
            fx.flare(FLOW.light, x, 1.2, z, X, 1.2, Z, 0.9, VI, deep(VI), 0.45);
            fx.art('star', x, 1.4, z, VI, 1.3, 0, deep(VI));
          },
        });
      });
      yield* wait(e, T + 0.7);
    },
  },
  {
    // there, then here, with both hands closing
    n: 'grasp',
    w: 1.6,

    *f(e) {
      for (let i = 0; i < 1 + e.phase; i++) {
        const p = e.target;
        const a = p.yaw + Math.PI + rand(-0.7, 0.7);
        yield* blink(e, p.x + S(a) * 4.4, p.z + K(a) * 4.4, 0.26);
        e.yaw = aimAt(e);
        yield* strike(e, {
          r: 6.4,
          half: 0.8,
          t: 0.66,
          wind: 'call',
          hit: 'grasp',
          lunge: 10,
          m: 1.3,
          rec: 0.25,
          snd: 'slam',
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'points',
    w: 1.4,

    *f(e) {
      const q = mid();
      yield* blink(e, q[0], q[1], 0.35);
      const w = chance(0.5) ? 1 : -1;
      yield* spinBeams(e, {
        n: 7,
        L: 17,
        lens: [1, 0.7, 0.4, 0.95, 0.6, 0.35, 0.8],
        w: 0.55,
        t: 1.15,
        d: e.phase > 1 ? 4.6 : 3.4,
        sp: w * 0.42,
        c: VI,
        from: ['core', 0, 0, 0.2],
        wind: 'up',
        hit: 'spin',
        still: 1,
      });
    },
  },
  {
    // she does it again, exactly as she did it the first time
    n: 'fall',
    p: 2,
    w: 1.9,

    *f(e) {
      go(e, 'curl', 9);
      snd(e, 'charge', 1, 0.7);
      yield* wait(e, 0.6);
      e.ghost = true;
      e.free = true;
      yield* wait(e, 0.5, (k) => {
        e.hop = k * k * 24;
        e.fadeV = k;
      });
      vanish(e);
      const p = e.target;
      let x = p.x;
      let z = p.z;
      G.darkT = 0.6;
      yield* wait(e, 1.9, (k) => {
        if (k < 0.72) {
          const f = Math.min(1, 5 * e.dt);
          x += (p.x - x) * f;
          z += (p.z - z) * f;
        }
        fx.circ(x, z, 6, RED, 0.95, k);
        fx.lamp(x, 3, z, VI, 14, k * 3);
        fx.show('meteor', x + (1 - k) * 16, 1 + (1 - k) * 30, z + (1 - k) * 16, VI, 1 + k * 2.4, 0, k, 1, deep(VI));
      });
      e.x = x;
      e.z = z;
      e.hop = 0;
      e.fadeV = 0;
      e.ghost = false;
      e.free = false;
      G.arena.collide(e, 1.4);
      G.darkT = 0;
      go(e, 'slam', 44);
      e.rig.squash(0.75, 0.35);
      crash(e, x, z, 6, { c: VI, p: 0.5 });
      eachHero((h) => hypot(h.x - x, h.z - z) < 6.3 && hurtHero(h, dmgOf(e, 1.6), e));
      yield* quake(e, { n: 3, r0: 8, step: 3.4, t: 0.4, gap: 0.32, c: VI });
      go(e, 'kneel', 8);
      yield* wait(e, 1.5);
    },
  },
  {
    // the night closes in round one lit slice, and the slice moves
    n: 'dusk',
    p: 2,
    w: 1.4,

    *f(e) {
      const q = mid();
      yield* blink(e, q[0], q[1], 0.35);
      go(e, 'up', 9);
      snd(e, 'charge', 1, 0.5);
      const w = chance(0.5) ? 1 : -1;
      let a = aimAt(e);
      for (let v = 0; v < 4; v++) {
        a += v ? w * 1.15 : 0;
        const A = a;
        yield* wait(e, v ? 0.95 : 1.4, (k) => {
          // everywhere but the slice is marked, in one sweep to each side
          fx.cone(e.x, e.z, 16, A + Math.PI / 2 + 0.27, 1.3, RED, 0.8, k);
          fx.cone(e.x, e.z, 16, A - Math.PI / 2 - 0.27, 1.3, RED, 0.8, k);
          fx.cone(e.x, e.z, 16, A + Math.PI, 0.3, RED, 0.8, k);
          fx.lamp(e.x + S(A) * 7, 2, e.z + K(A) * 7, GO, 9, 1.6);
        });
        fx.shake(0.5);
        snd(e, 'boom', 0.9, 0.6);
        fx.ripple(FLOW.shock, e.x, e.z, 1, 16, 0.55, VI, deep(VI), 0.8);
        eachHero((p) => {
          if (Math.abs(angDiff(A, angOf(p.x - e.x, p.z - e.z))) > 0.52) hurtHero(p, dmgOf(e, 1.2), e);
        });
        yield* wait(e, 0.2);
      }
      yield* wait(e, 1);
    },
  },
];

boss('vael', {
  name: tr('bosses.vael.name'),
  title: tr('bosses.vael.title'),
  place: 'trench',
  hp: 4300,
  dmg: 15,
  sp: 3.7,
  r: 1.5,
  h: 7,
  scale: 1.2,
  soul: 0xb070ff,
  view: { zoom: 1.2, pitch: 0.8 },
  pose: vaePose,
  ai: (e) => fight(e, VAEL),
  moves: VAEL,

  init: (e) =>
    phases(
      e,
      [0.58],
      [
        function* (e) {
          yield* roar(e, VI, tr('bosses.vael.init.iWasLight'));
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * TAU;
            starfall(e, e.x + S(a) * 7, e.z + K(a) * 7, 2, { wait: i * 0.08 });
          }
        },
      ],
    ),

  tick: (e) => {
    const p = at(e, 'core', 0, 0.06, 0.4);
    fx.lamp(p[0], p[1], p[2], VI, 10, 1.5);
    if (Math.random() < 0.18) {
      const a = Math.random() * TAU;
      fx.mote(e.x + S(a) * 1.8, 1 + Math.random() * 5, e.z + K(a) * 1.8, VI, 0.09, 1.6, 0.4);
    }
  },
});
