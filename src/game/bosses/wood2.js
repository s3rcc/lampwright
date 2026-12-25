// The second three of the Sunken Wood: Ewald (Drowned Chapel), Morchel (Mushroom Hollow), Harrow (Briar Garden).
import { go } from '../foes/poses.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { rgb, rand, chance, hypot, angTo, TAU } from '../../core/utils.js';
import { RED, dmgOf, snd, strike, rush, shot, shockring, blink } from '../foes/attacks.js';
import { dist, aimAt, turn, wait, approach } from '../foes/steering.js';
import { lob } from '../foes/ordinary.js';
import {
  GO,
  FI,
  at,
  boss,
  poser,
  combo,
  fight,
  roar,
  phases,
  leap,
  breath,
  lane,
  spot,
  quake,
  crash,
  spray,
  pyre,
  root,
  rock,
  mid,
  add,
} from './kit.js';
import { deep, burst, fall, ground, plunge, WOOD } from './ink.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;

const SIDES = [
  ['L', 1],
  ['R', -1],
];

// ================================================================ EWALD: every stroke is beaten twice
const COLD = rgb(0x5fc8ff);

export const ewaPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    r.pos('hips', 0, S(t * 1.3) * 0.07, 0);
    r.set('hips', 0.04 + m * 0.16, S(e.walk * 0.5) * 0.05 * m, 0);
    r.set('spine', 0.08 + S(t * 1.3) * 0.02);
    r.set('chest', 0.12 + S(t * 1.3 - 0.4) * 0.02, S(t * 0.6) * 0.05);
    r.set('head', -0.08, S(t * 0.5) * 0.12, S(t * 0.7) * 0.04);
    // one hand keeps the time, even now
    r.set('armL', -0.35 + S(t * 2.1) * 0.1, 0, 0.32);
    r.set('foreL', -0.75 + S(t * 2.1 - 0.5) * 0.12);
    r.set('wL', 0.5);
    r.set('armR', 0.05, 0, -0.28);
    r.set('foreR', -0.35);
    r.set('wR', 0.75);
  },
  {
    wind: {
      hips: [0, -0.15, 0],
      chest: [-0.1, -0.7, 0],
      head: [0.05, 0.7, 0],
      armR: [-1.9, 0, -1.1],
      foreR: [-0.9],
      wR: [-0.5],
      armL: [-0.6, 0, 0.4],
      foreL: [-1.0],
    },
    hit: {
      hips: [0.22],
      chest: [0.35, 0.75, 0],
      head: [0, -0.6, 0],
      armR: [-1.4, 0.7, 0.4],
      foreR: [-0.05],
      armL: [0.5, 0, 0.7],
      foreL: [-0.4],
    },
    wind2: {
      chest: [-0.1, 0.7, 0],
      head: [0.05, -0.7, 0],
      armL: [-1.9, 0, 1.1],
      foreL: [-0.9],
      wL: [-0.5],
      armR: [-0.6, 0, -0.4],
      foreR: [-1.0],
    },
    hit2: {
      hips: [0.22],
      chest: [0.35, -0.75, 0],
      head: [0, 0.6, 0],
      armL: [-1.4, -0.7, -0.4],
      foreL: [-0.05],
      armR: [0.5, 0, -0.7],
      foreR: [-0.4],
    },
    up: {
      $hips: [0, 0.35, 0],
      chest: [-0.35],
      head: [-0.2],
      armL: [-2.75, 0, 0.35],
      foreL: [-0.3],
      wL: [-0.5],
      armR: [-2.75, 0, -0.35],
      foreR: [-0.3],
      wR: [-0.5],
    },
    slam: {
      $hips: [0, -0.75, 0],
      hips: [0.45],
      chest: [0.55],
      head: [-0.45],
      armL: [-1.15, 0, -0.1],
      foreL: [-0.05],
      wL: [0.45],
      armR: [-1.15, 0, 0.1],
      foreR: [-0.05],
      wR: [0.45],
    },
    windX: {
      chest: [-0.15],
      head: [0.15],
      armL: [-1.6, -0.9, -0.3],
      foreL: [-1.1],
      wL: [-0.8],
      armR: [-1.6, 0.9, 0.3],
      foreR: [-1.1],
      wR: [-0.8],
    },
    cross: {
      hips: [0.3],
      chest: [0.25],
      armL: [-1.2, 0.4, 1.2],
      foreL: [-0.05],
      armR: [-1.2, -0.4, -1.2],
      foreR: [-0.05],
    },
    aim: {
      hips: [0.2],
      chest: [0.1, -0.6, 0],
      head: [0, 0.6, 0],
      armR: [-0.9, -0.3, -0.5],
      foreR: [-1.6],
      wR: [0.9],
      armL: [-1.5, 0.35, 0],
      foreL: [-0.05],
    },
    stab: {
      hips: [0.45],
      chest: [0.2, 0.55, 0],
      head: [-0.3, -0.5, 0],
      armR: [-1.55, 0.15, 0.1],
      foreR: [0],
      wR: [0],
      armL: [0.6, 0, 0.6],
    },
    conduct: (r, e) => {
      const b = S(e.t * 7);
      r.pos('hips', 0, 0.25, 0);
      r.set('chest', -0.15, b * 0.15);
      r.set('head', -0.2);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -2.0 + b * s * 0.5, 0, s * 0.8);
        r.set('fore' + q, -0.5 - b * s * 0.4);
        r.set('w' + q, -0.3);
      }
    },
    kneel: {
      $hips: [0, -1.2, 0],
      chest: [0.5],
      head: [0.5],
      armL: [-0.9, 0, 0.2],
      foreL: [-0.4],
      wL: [1.2],
      armR: [-0.9, 0, -0.2],
      foreR: [-0.4],
      wR: [1.2],
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.45, 0);
      r.set('chest', -0.45);
      r.set('head', -0.45, 0, S(e.t * 38) * 0.05);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -1.1, 0, s * 1.35);
        r.set('fore' + q, -0.3, 0, S(e.t * 33) * 0.05);
        r.set('w' + q, -0.6);
      }
    },
    hurt: { chest: [-0.4], head: [-0.5], armL: [0.3, 0, 0.8], armR: [0.3, 0, -0.8], foreL: [-0.5], foreR: [-0.5] },
  },
);

/** in the second half the water repeats a stroke, where and as it was made */
const echo = (e, s, delay = 0.62) => {
  if (e.phase < 2) return;
  const r = s.r || s.len;
  hazard({
    ...s,
    t: 0,
    wait: 0,
    delay,
    dmg: dmgOf(e, 0.8),
    from: e,
    draw: (h, k) => {
      const x = h.x + S(h.ang) * r * 0.5;
      const z = h.z + K(h.ang) * r * 0.5;
      fx.show('orb', h.x, 1.6, h.z, COLD, 0.4 + k * 0.5, 0, h.t, 0.5 + k * 0.5, deep(COLD));
      fx.lamp(x, 1, z, COLD, 5, k);
    },
    fn: (h) => {
      const art = h.shape === 'line' ? 'lance' : h.shape === 'circle' ? 'quake' : 'tide';
      fx.art(art, h.x, h.shape === 'circle' ? 0 : 1.1, h.z, COLD, r, h.ang, deep(COLD));
      fx.light(h.x + S(h.ang) * r * 0.5, 1.3, h.z + K(h.ang) * r * 0.5, COLD, r, 0.2, 2);
      audio.play('water', { x: h.x, z: h.z, v: 0.5, p: 1.3 });
    },
  });
};

export const EWALD = [
  {
    n: 'canon',
    w: 2.2,
    near: 7,

    *f(e) {
      yield* approach(e, 4.8, 2, 1.4);
      const fn = (s) => echo(e, s);
      yield* combo(e, { r: 6, half: 1.1, lunge: 8, rec: 0.12, snd: 'heavy', fn }, [
        { t: 0.6 },
        { t: 0.42, wind: 'wind2', hit: 'hit2', dir: -1 },
        { t: 0.7, wind: 'windX', hit: 'cross', half: 1.35, r: 6.6, m: 1.2, rec: 0.7 },
      ]);
    },
  },
  {
    // left, right, left: half the hall at a time, and each bar is shorter
    n: 'measure',
    w: 1.6,

    *f(e) {
      const side = chance(0.5) ? 1 : -1;
      const n = 4 + e.phase;
      for (let i = 0; i < n; i++) {
        const s = i % 2 ? -side : side;
        const T = Math.max(0.46, 0.85 - i * 0.1);
        yield* strike(e, {
          r: 9.5,
          half: 1.5,
          da: s * 1.57,
          t: T,
          track: 0.35,
          tr: 4,
          wind: s > 0 ? 'wind2' : 'wind',
          hit: s > 0 ? 'hit2' : 'hit',
          dir: -s,
          rec: 0.1,
          snd: i % 2 ? 'heavy' : 'bell',
          fn: (q) => i === n - 1 && echo(e, q),
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'tapers',
    w: 1.5,

    *f(e) {
      go(e, 'conduct', 10);
      snd(e, 'charge', 0.5, 1.2);
      yield* wait(e, 0.55, () => turn(e));
      const n = 5 + e.phase;
      for (let i = 0; i < n; i++) {
        const L = i % 2;
        const h = at(e, L ? 'wL' : 'wR', 0, 0, 3);
        const a = aimAt(e);
        for (const o of L ? [-0.5, 0, 0.5] : [-0.25, 0.25]) {
          shot(e, {
            x: h[0],
            z: h[2],
            off: 0,
            ang: a + o,
            sp: L ? 8.5 : 6.5,
            home: L ? 0 : 0.8,
            life: 3,
            c: L ? GO : COLD,
            size: 0.46,
            snd: L ? 'fire' : 'water',
          });
        }
        yield* wait(e, 0.3, () => turn(e, 5));
      }
      yield* wait(e, 0.6);
    },
  },
  {
    // gone into the floor, and up again behind the reader
    n: 'undertow',
    w: 1.7,

    *f(e) {
      for (let i = 0; i < 1 + e.phase; i++) {
        plunge(e.x, e.z, 1.6, COLD);
        const p = e.target;
        const a = rand(TAU);
        yield* blink(e, p.x + S(a) * 6.5, p.z + K(a) * 6.5, 0.28);
        plunge(e.x, e.z, 1.6, COLD);
        e.yaw = aimAt(e);
        yield* rush(e, {
          t: i ? 0.45 : 0.6,
          len: 11,
          v: 27,
          w: 0.9,
          stop: 3,
          wind: 'aim',
          run: 'stab',
          rec: 0.18,
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    // two rows of candles cross where you stand
    n: 'crossing',
    w: 1.4,

    *f(e) {
      go(e, 'windX', 9);
      G.ui?.bark(e.def.name, tr('bosses.ewald.bark.asWritten'));
      yield* wait(e, 0.45, () => turn(e));
      const n = 2 + e.phase;
      const a0 = rand(TAU);
      for (let i = 0; i < n; i++) {
        const p = e.target;
        go(e, i % 2 ? 'windX' : 'cross', 14);
        for (const s of [1, -1]) {
          const a = a0 + i * 0.4 + s * 0.785;
          lane(e, p.x - S(a) * 14, p.z - K(a) * 14, a, 28, 0.95, {
            delay: 0.95,
            f: s > 0 ? pyre : spray,
            step: 2.6,
            snd: s > 0 ? 'fire' : 'water',
          });
        }
        yield* wait(e, 0.62);
      }
      yield* wait(e, 0.9);
    },
  },
  {
    n: 'amen',
    w: 1.4,

    *f(e) {
      yield* leap(e, {
        r: 4.2,
        h: 5,
        t: 0.9,
        up: 'up',
        air: 'up',
        land: 'slam',
        c: GO,
        rec: 0.35,
        fn: (e) => {
          shockring(e.x, e.z, { r0: 3.5, r1: 14, v: 9, dmg: dmgOf(e, 0.8), from: e, c: GO });
          echo(e, { shape: 'circle', x: e.x, z: e.z, r: 5.5, ang: 0 }, 0.9);
        },
      });
      yield* wait(e, 0.7);
    },
  },
  {
    // the candles go out, and only his two are left
    n: 'tenebrae',
    p: 2,
    w: 1.5,

    *f(e) {
      G.darkT = 0.8;
      go(e, 'kneel', 8);
      snd(e, 'bell', 1, 0.5);
      G.ui?.bark(e.def.name, tr('bosses.ewald.bark.putOutTheLights'));
      yield* wait(e, 0.9);
      const q = mid();
      const o = rand(TAU);
      for (let i = 0; i < 4; i++) {
        const a = o + i * 2.4;
        yield* blink(e, q[0] + S(a) * 10, q[1] + K(a) * 10, 0.2);
        e.yaw = aimAt(e);
        yield* rush(e, { t: 0.62, len: 21, v: 34, w: 1.1, wind: 'aim', run: 'stab', rec: 0.12, m: 1.1 });
      }
      G.darkT = 0;
      go(e, 'kneel', 8);
      yield* wait(e, 1.4);
    },
  },
];

boss('ewald', {
  name: tr('bosses.ewald.name'),
  title: tr('bosses.ewald.title'),
  place: 'chapel',
  hp: 3200,
  dmg: 15,
  sp: 3.6,
  r: 1.15,
  h: 6.9,
  scale: 1.2,
  soul: 0xffc850,
  swing: 'cut',
  view: { zoom: 1.18, pitch: 0.8 },
  pose: ewaPose,
  ai: (e) => fight(e, EWALD),
  moves: EWALD,

  init: (e) =>
    phases(
      e,
      [0.55],
      [
        function* (e) {
          G.darkT = 0;
          yield* roar(e, COLD, tr('bosses.ewald.init.fromTheTop'));
          add('husk', 2, e);
        },
      ],
    ),

  tick: (e) => {
    for (const [n, c] of [
      ['wL', GO],
      ['wR', COLD],
    ]) {
      const p = at(e, n, 0, 0, 2.4);
      fx.lamp(p[0], p[1], p[2], c, 6, 1);
    }
  },
});

// ================================================================ MORCHEL: whatever stops moving is his to bury
export const LIME = rgb(0x9ae04a);
const SOIL = [0.34, 0.25, 0.17];
const SHADE = [0.08, 0.05, 0.03];

const morPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    r.pos('body', 0, S(t * 2) * 0.05, 0);
    r.set('body', S(e.walk * 2) * 0.03 * m, 0, S(e.walk) * 0.03 * m);
    r.set('pro', 0.04 + S(t * 2 - 0.6) * 0.02);
    r.set('head', 0.06 + S(t * 1.1) * 0.05, S(t * 0.7) * 0.18);
    r.set('jawL', 0, S(t * 3) * 0.1 + 0.05);
    r.set('jawR', 0, -S(t * 3) * 0.1 - 0.05);
    r.set('a1L', S(t * 2.3) * 0.15, 0.2);
    r.set('a1R', S(t * 2.3 + 1) * 0.15, -0.2);
    r.set('abd', S(t * 2) * 0.03);
    // the wings stay folded away under their cases
    r.sc('wgL', 0.01);
    r.sc('wgR', 0.01);
  },
  {
    wind: { $body: [0, -0.2, -0.5], body: [0.12, -0.25, 0], head: [0.35, -0.3, 0], jawL: [0, 0.6], jawR: [0, -0.6] },
    hit: { $body: [0, 0.1, 0.8], body: [-0.1, 0.25, 0], head: [-0.1, 0.35, 0], jawL: [0, -0.3], jawR: [0, 0.3] },
    wind2: { $body: [0, -0.2, -0.5], body: [0.12, 0.25, 0], head: [0.35, 0.3, 0], jawL: [0, 0.6], jawR: [0, -0.6] },
    hit2: { $body: [0, 0.1, 0.8], body: [-0.1, -0.25, 0], head: [-0.1, -0.35, 0], jawL: [0, -0.3], jawR: [0, 0.3] },
    crouch: { $body: [0, -0.65, -0.3], body: [0.14], head: [0.4] },
    toss: { $body: [0, 0.55, 0.3], body: [-0.55], pro: [-0.25], head: [-0.8] },
    up: { $body: [0, 0.5, -0.4], body: [-0.5], pro: [-0.2], head: [-0.2] },
    slam: { $body: [0, -0.7, 0.2], body: [0.08], pro: [0.12], head: [0.3] },
    shake: (r, e) => {
      r.pos('body', 0, 0.25, 0);
      r.set('body', -0.2);
      r.set('pro', -0.15);
      r.set('head', -0.35 + S(e.t * 22) * 0.12, S(e.t * 15) * 0.4);
    },
    fly: (r, e) => {
      r.set('body', -0.15, 0, S(e.t * 9) * 0.05);
      r.set('head', 0.2);
      for (const [q, s] of SIDES) {
        r.set('el' + q, 0.7, -s * 0.75, s * 0.35);
        r.sc('wg' + q, 1);
        r.set('wg' + q, 0.15, s * 0.2, s * (0.25 + S(e.t * 46) * 0.4));
      }
    },
    kneel: { $body: [0, -0.95, 0], head: [0.5], abd: [0.15] },
    roar: (r, e) => {
      r.pos('body', 0, 0.5, 0);
      r.set('body', -0.45);
      r.set('pro', -0.25);
      r.set('head', -0.45, 0, S(e.t * 40) * 0.06);
      for (const [q, s] of SIDES) {
        r.set('jaw' + q, 0, s * 0.7);
        r.set('el' + q, 0.6, -s * 0.6, s * 0.3);
        r.sc('wg' + q, 1);
        r.set('wg' + q, 0.1, 0, s * (0.3 + S(e.t * 46) * 0.35));
      }
    },
    // on its back leg, dazed: soft side out
    hurt: (r, e) => {
      r.pos('body', 0, -0.7, 0);
      r.set('body', 0.1, 0, S(e.t * 5) * 0.12);
      r.set('head', 0.4, S(e.t * 4) * 0.4);
      for (const [q, s] of SIDES) {
        r.set('el' + q, 0.45, -s * 0.5, s * 0.3);
      }
    },
  },
);

const soilUp = (x, z, w = 1) => rock(x, z, w);

/** a ball of grave-earth that rolls after somebody and comes off the walls until it falls apart */
const graveBall = (e, x, z, ang, life) => {
  const b = { a: ang, sp: 6.5, roll: 0, next: 0 };
  audio.play('slam', { x, z, v: 0.6, p: 0.6 });
  zone({
    x,
    z,
    r: 1.7,
    dur: life,
    every: 99,
    own: 1,

    move: (q, d) => {
      const h = e.target;
      b.a = angTo(b.a, Math.atan2(h.x - q.x, h.z - q.z), 0.75 * d);
      b.sp = Math.min(10.5, b.sp + 1.6 * d);
      b.roll += b.sp * d;
      const nx = q.x + S(b.a) * b.sp * d;
      const nz = q.z + K(b.a) * b.sp * d;
      if (G.arena.sdf(nx, nz) > -1.6) {
        const c = mid();
        b.a = Math.atan2(c[0] - q.x, c[1] - q.z) + S(b.roll) * 0.7;
        audio.play('slam', { x: q.x, z: q.z, v: 0.5, p: 0.9 });
        fx.shake(0.2);
      } else {
        q.x = nx;
        q.z = nz;
      }
      eachHero((p) => hypot(p.x - q.x, p.z - q.z) < q.r + 0.25 && hurtHero(p, dmgOf(e, 1.1), e));
    },

    draw: (q, k, a) => {
      fx.circ(q.x, q.z, q.r, RED, 0.7 * a, 1);
      fx.line(q.x, q.z, b.a, 4.5, 0.7, RED, 0.35 * a, 1);
      fx.show(
        'boulder',
        q.x,
        1.5 + Math.abs(S(b.roll * 0.6)) * 0.2,
        q.z,
        SOIL,
        1.9 * Math.min(1, a + 0.2),
        0,
        b.roll * 0.06,
        1,
        SHADE,
      );
      if (q.t < b.next) return;
      b.next = q.t + 0.16;
      fx.art('rubble', q.x - S(b.a) * 1.4, 0, q.z - K(b.a) * 1.4, SOIL, 0.8, 0, SHADE, Math.random() < 0.5);
      if (life - q.t < 0.18) burst(q.x, q.z, 2.4, LIME);
    },
  });
};

/** under the floor: a furrow runs after the hero, then stops, then opens */
function* burrow(e, t) {
  go(e, 'crouch', 9);
  snd(e, 'charge', 0.5, 0.5);
  yield* wait(e, 0.45, () => fx.shake(0.12));
  crash(e, e.x, e.z, 3, { c: SOIL });
  e.ghost = true;
  e.free = true;
  yield* wait(e, 0.35, (k) => {
    e.hop = -3.5 * k;
    e.fadeV = k;
  });
  let next = 0;
  let k = 0;
  while (k < t) {
    k += e.dt;
    const p = e.target;
    const d = Math.min(dist(e), (k < t * 0.8 ? 11 : 4) * e.dt);
    const a = aimAt(e);
    e.x += S(a) * d;
    e.z += K(a) * d;
    fx.circ(e.x, e.z, 1.6, RED, 0.5, 0.4);
    if (k > next) {
      next = k + 0.11;
      fx.art('rubble', e.x, 0, e.z, SOIL, 1.1, 0, SHADE, Math.random() < 0.5);
      snd(e, 'step', 0.35, 0.7);
    }
    e.yaw = Math.atan2(p.x - e.x, p.z - e.z) || e.yaw;
    yield;
  }
  yield* wait(e, 0.7, (q) => {
    fx.circ(e.x, e.z, 4.2, RED, 0.95, q);
    fx.shake(0.1 + q * 0.15);
  });
  e.free = false;
  e.hop = 0;
  e.fadeV = 0;
  e.ghost = false;
  go(e, 'toss', 40);
  crash(e, e.x, e.z, 4.2, { c: LIME });
  for (let i = 0; i < 7; i++) soilUp(e.x + S(i * 0.9) * 2.6, e.z + K(i * 0.9) * 2.6, 1.2);
  G.crush?.(e);
  eachHero((p) => dist(e, p) < 4.5 && hurtHero(p, dmgOf(e, 1.3), e));
  yield* wait(e, 0.45);
}

export const MORCHEL = [
  {
    // straight, fast, and a wall ends it badly for him
    n: 'plough',
    w: 2,

    *f(e) {
      const n = e.phase;
      for (let i = 0; i < n; i++) {
        yield* rush(e, {
          t: i ? 0.55 : 0.8,
          len: 21,
          v: 23,
          w: 1.7,
          m: 1.25,
          lead: 0.12,
          wind: 'crouch',
          run: 'wind',
          wall: i === n - 1 ? 2.4 : 0,
          rec: 0.2,
          draw: (e) => {
            e.furrow = (e.furrow || 0) + e.dt;
            if (e.furrow < 0.08) return;
            e.furrow = 0;
            fx.art('rubble', e.x, 0, e.z, SOIL, 1.3, 0, SHADE, Math.random() < 0.5);
          },
        });
        if (e.stun > 0) break;
        if (dist(e) < 6) {
          yield* strike(e, { r: 5.4, half: 1.2, t: 0.45, wind: 'wind', hit: 'toss', rec: 0.2, snd: 'heavy' });
        }
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'shears',
    w: 1.8,
    near: 6.5,

    *f(e) {
      yield* approach(e, 5, 2, 1.5);
      yield* combo(e, { r: 5.6, half: 1.05, lunge: 7, rec: 0.1, snd: 'heavy' }, [
        { t: 0.58 },
        { t: 0.42, wind: 'wind2', hit: 'hit2', dir: -1 },
        {
          shape: 'line',
          len: 9,
          w: 1.5,
          t: 0.72,
          wind: 'crouch',
          hit: 'toss',
          m: 1.3,
          rec: 0.75,
          snd: 'slam',
          noSlash: 1,
          fn: (s) => {
            for (let i = 1; i < 6; i++) soilUp(s.x + S(s.ang) * i * 1.7, s.z + K(s.ang) * i * 1.7, 1 + i * 0.1);
            fx.shake(0.4);
          },
        },
      ]);
    },
  },
  {
    n: 'burial',
    w: 1.9,

    *f(e) {
      for (let i = 0; i < e.phase; i++) yield* burrow(e, i ? 1.3 : 1.9);
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'ball',
    w: 1.5,

    *f(e) {
      go(e, 'crouch', 8);
      snd(e, 'charge', 0.6, 0.6);
      yield* wait(e, 0.8, (k) => {
        turn(e, 5);
        const x = e.x + S(e.yaw) * 3.4;
        const z = e.z + K(e.yaw) * 3.4;
        fx.circ(x, z, 1.8, RED, 0.9, k);
        fx.show('boulder', x, 1.5 * k, z, SOIL, 0.6 + 1.3 * k, 0, k, 1, SHADE);
      });
      for (let i = 0; i < e.phase; i++) {
        go(e, 'hit', 30);
        const a = e.yaw + (i ? 0.6 : 0);
        graveBall(e, e.x + S(a) * 3.4, e.z + K(a) * 3.4, a, 6 + e.phase);
        yield* wait(e, 0.45);
      }
      yield* wait(e, 0.35);
    },
  },
  {
    // the lantern is shaken out over the graves
    n: 'spores',
    w: 1.4,

    *f(e) {
      go(e, 'shake', 10);
      snd(e, 'charge', 0.5, 1.1);
      yield* wait(e, 0.5);
      const n = 7 + e.phase * 3;
      for (let i = 0; i < n; i++) {
        const p = e.target;
        const a = rand(TAU);
        const q = i % 3 ? rand(2, 7) : 0;
        lob(e, p.x + p.vx * 0.3 + S(a) * q, p.z + p.vz * 0.3 + K(a) * q, {
          t: 1.05,
          r: 1.9,
          y: 5,
          arc: 4,
          c: LIME,
          art: 'pod',
          size: 0.7,
          fn: (h) => {
            if (i % 3) return;
            zone({
              x: h.x,
              z: h.z,
              r: 1.7,
              dur: 3.5,
              every: 0.4,
              own: 1,
              dmg: dmgOf(e, 0.45),
              from: e,
              c: LIME,
              draw: ground(LIME, 1.7),
            });
          },
        });
        yield* wait(e, 0.12);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    // the cases open: three drops, and the floor breaks in rings under the last
    n: 'swoop',
    p: 2,
    w: 1.8,

    *f(e) {
      for (let i = 0; i < 3; i++) {
        yield* leap(e, {
          r: 4,
          h: 9,
          t: i ? 0.85 : 1.2,
          t0: i ? 0.2 : 0.5,
          up: 'crouch',
          air: 'fly',
          land: 'slam',
          c: LIME,
          stone: SOIL,
          rec: 0.15,
        });
      }
      yield* quake(e, { n: 4, r0: 4, step: 3, t: 0.55, gap: 0.3, c: LIME });
    },
  },
];

boss('morchel', {
  name: tr('bosses.morchel.name'),
  title: tr('bosses.morchel.title'),
  place: 'hollow',
  hp: 3900,
  dmg: 16,
  sp: 3.4,
  r: 1.9,
  h: 4.4,
  scale: 1.2,
  soul: 0x9ae04a,
  view: { zoom: 1.18, pitch: 0.82 },
  thud: 0.5,
  stride: 1.0,
  stepT: 0.2,
  lift: 0.45,
  pose: morPose,
  ai: (e) => fight(e, MORCHEL),
  moves: MORCHEL,

  init: (e) =>
    phases(
      e,
      [0.5],
      [
        function* (e) {
          yield* roar(e, LIME, tr('bosses.morchel.init.roomForOneMore'));
          add('sporecap', 2, e);
        },
      ],
    ),

  tick: (e) => {
    if (e.ghost) return;
    const p = at(e, 'lamp', 0, -0.46, 0);
    fx.lamp(p[0], p[1], p[2], LIME, 7, 1.3);
    if (Math.random() < 0.08) fx.mote(p[0], p[1] - 0.3, p[2], LIME, 0.08, 1.6, -0.4);
  },
});

// ================================================================ HARROW: slow, enormous, and dry as a bone
const SAP = rgb(0x4dffcf);
const FLAME = FI;

const harPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    const w = e.walk;
    r.pos('hips', S(w) * 0.12 * m, S(t * 1.2) * 0.05 - 0.05 - Math.abs(K(w)) * 0.1 * m, 0);
    r.set('hips', 0.03, S(w) * 0.1 * m, -S(w) * 0.05 * m);
    r.set('torso', 0.08 + m * 0.06, -S(w) * 0.08 * m, S(t * 0.8) * 0.02);
    r.set('chest', 0.06 + S(t * 1.2 - 0.5) * 0.03, S(t * 0.5) * 0.06);
    r.set('head', 0.12, S(t * 0.45) * 0.2, S(t * 0.8) * 0.06);
    r.set('jaw', 0.05);
    r.set('armL', S(w) * 0.25 * m - 0.12, 0, 0.2);
    r.set('foreL', -0.35);
    r.set('armR', -S(w) * 0.25 * m - 0.12, 0, -0.2);
    r.set('foreR', -0.35);
  },
  {
    wind: {
      hips: [0, -0.25, 0],
      torso: [-0.05, -0.45, 0],
      chest: [-0.05, -0.4, 0],
      head: [0.1, 0.7, 0],
      armR: [-1.3, 0, -1.3],
      foreR: [-0.7],
      haR: [-0.5],
      armL: [-0.5, 0, 0.4],
      foreL: [-0.9],
    },
    hit: {
      hips: [0.1, 0.25, 0],
      torso: [0.35, 0.45, 0],
      chest: [0.15, 0.4, 0],
      head: [-0.2, -0.5, 0],
      armR: [-1.25, 0.8, 0.3],
      foreR: [-0.1],
      armL: [0.4, 0, 0.7],
    },
    wind2: {
      hips: [0, 0.25, 0],
      torso: [-0.05, 0.45, 0],
      chest: [-0.05, 0.4, 0],
      head: [0.1, -0.7, 0],
      armL: [-1.3, 0, 1.3],
      foreL: [-0.7],
      haL: [-0.5],
      armR: [-0.5, 0, -0.4],
      foreR: [-0.9],
    },
    hit2: {
      hips: [0.1, -0.25, 0],
      torso: [0.35, -0.45, 0],
      chest: [0.15, -0.4, 0],
      head: [-0.2, 0.5, 0],
      armL: [-1.25, -0.8, -0.3],
      foreL: [-0.1],
      armR: [0.4, 0, -0.7],
    },
    up: {
      torso: [-0.25],
      chest: [-0.25],
      head: [-0.15],
      armL: [-2.7, 0, 0.35],
      foreL: [-0.4],
      armR: [-2.7, 0, -0.35],
      foreR: [-0.4],
    },
    slam: {
      $hips: [0, -0.6, 0.1],
      hips: [0.25],
      torso: [0.55],
      chest: [0.35],
      head: [-0.7],
      armL: [-1.35, 0, 0.05],
      foreL: [-0.05],
      armR: [-1.35, 0, -0.05],
      foreR: [-0.05],
    },
    wide: {
      torso: [0.15],
      chest: [0.1],
      armL: [-1.2, 0, 1.1],
      foreL: [-0.4],
      armR: [-1.2, 0, -1.1],
      foreR: [-0.4],
    },
    hug: {
      torso: [0.4],
      chest: [0.25],
      head: [0.1],
      armL: [-1.5, -0.6, -0.1],
      foreL: [-0.9],
      armR: [-1.5, 0.6, 0.1],
      foreR: [-0.9],
    },
    inhale: {
      torso: [-0.2],
      chest: [-0.4],
      head: [-0.35],
      jaw: [0.5],
      armL: [0.3, 0, 0.6],
      foreL: [-0.8],
      armR: [0.3, 0, -0.6],
      foreR: [-0.8],
    },
    breath: (r, e) => {
      r.set('torso', 0.35);
      r.set('chest', 0.3, S(e.t * 25) * 0.02);
      r.set('head', 0.05);
      r.set('jaw', 0.75);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -0.6, 0, s * 0.8);
        r.set('fore' + q, -0.7);
      }
    },
    // bent double, burnt low: the one time his head comes down
    embers: (r, e) => {
      r.pos('hips', 0, -0.8, 0);
      r.set('torso', 0.7);
      r.set('chest', 0.5 + S(e.t * 3) * 0.03);
      r.set('head', 0.3);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -1.5, 0, s * 0.2);
        r.set('fore' + q, -0.2);
      }
    },
    kneel: {
      $hips: [0, -0.95, 0],
      torso: [0.45],
      chest: [0.35],
      head: [0.45],
      armL: [-0.9, 0, 0.3],
      foreL: [-0.5],
      armR: [-0.9, 0, -0.3],
      foreR: [-0.5],
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.12, 0);
      r.set('torso', -0.2);
      r.set('chest', -0.4);
      r.set('head', -0.5, 0, S(e.t * 36) * 0.06);
      r.set('jaw', 0.8);
      for (const [q, s] of SIDES) {
        r.set('arm' + q, -1.3, 0, s * 1.25);
        r.set('fore' + q, -0.8);
      }
    },
    hurt: { torso: [-0.2], chest: [-0.3], head: [-0.4], armL: [0.2, 0, 0.7], armR: [0.2, 0, -0.7] },
  },
);

const alight = (e) => (e.phase > 1 ? FLAME : SAP);
const row = (e) => (e.phase > 1 ? pyre : root);

/** fire that stays on the floor for a while */
const coals = (e, x, z, r = 1.6, dur = 3) =>
  zone({ x, z, r, dur, every: 0.4, own: 1, dmg: dmgOf(e, 0.5), from: e, c: FLAME, draw: ground(FLAME, r) });

export const HARROW = [
  {
    n: 'reap',
    w: 2.2,
    near: 7.5,

    *f(e) {
      yield* approach(e, 5.6, 2.2, 1.2);
      const fn = (s) => {
        if (e.phase < 2) return;
        for (let i = -1; i < 2; i++) coals(e, s.x + S(s.ang + i * 0.6) * 5.5, s.z + K(s.ang + i * 0.6) * 5.5, 1.3, 2.4);
      };
      yield* combo(e, { r: 7.8, half: 1.2, lunge: 5, snd: 'heavy', hue: WOOD, fn }, [
        { t: 0.85, rec: 0.2 },
        { t: 0.6, wind: 'wind2', hit: 'hit2', dir: -1, rec: 0.25 },
        { t: 0.95, half: 1.7, r: 8.2, m: 1.2, rec: 0.8 },
      ]);
    },
  },
  {
    // both arms come down, and the briar runs on from where they land
    n: 'thresh',
    w: 1.8,

    *f(e) {
      const n = e.phase;
      for (let i = 0; i < n; i++) {
        yield* strike(e, {
          shape: 'line',
          len: 9,
          w: 1.9,
          t: i ? 0.75 : 1,
          wind: 'up',
          hit: 'slam',
          m: 1.3,
          rec: 0.2,
          snd: 'slam',
          noSlash: 1,
          fn: (s) => {
            crash(e, s.x + S(s.ang) * 6, s.z + K(s.ang) * 6, 3.4, { c: alight(e), stone: WOOD });
            for (const o of [-0.7, -0.35, 0, 0.35, 0.7]) {
              lane(e, e.x, e.z, s.ang + o, 19, 0.75, {
                delay: 0.7,
                f: row(e),
                step: e.phase > 1 ? 3.4 : 1.8,
                quiet: o,
                snd: e.phase > 1 ? 'fire' : 'slam',
              });
            }
          },
        });
      }
      yield* wait(e, 1);
    },
  },
  {
    n: 'stamp',
    w: 1.5,
    near: 6,

    *f(e) {
      for (let i = 0; i < 1 + e.phase; i++) {
        yield* strike(e, {
          shape: 'circle',
          r: 4.6,
          t: i ? 0.5 : 0.75,
          wind: 'wide',
          hit: 'slam',
          rec: 0.1,
          m: 1.1,
          snd: 'slam',
          fn: () => shockring(e.x, e.z, { r0: 4, r1: 15, v: 8.5, dmg: dmgOf(e, 0.8), from: e, c: alight(e) }),
        });
      }
      yield* wait(e, 0.9);
    },
  },
  {
    // a cage is woven round you with one side still open
    n: 'weave',
    w: 1.6,

    *f(e) {
      go(e, 'wide', 8);
      G.ui?.bark(e.def.name, tr('bosses.harrow.bark.inYouGo'));
      snd(e, 'charge', 0.6, 0.6);
      yield* wait(e, 0.5, () => turn(e));
      for (let i = 0; i < 1 + e.phase; i++) {
        const { x, z } = e.target;
        const door = rand(TAU);
        const n = 11;
        for (let j = 1; j < n; j++) {
          const a = door + (j / n) * TAU;
          spot(e, x + S(a) * 3.6, z + K(a) * 3.6, 1.05, { delay: 0.55 + j * 0.02, f: row(e), m: 0.7 });
        }
        spot(e, x, z, 3.3, {
          delay: 1.45,
          m: 1.3,
          fn: (h) => e.phase > 1 && coals(e, h.x, h.z, 2.4, 2.5),
          c: alight(e),
        });
        go(e, 'wide', 10);
        yield* wait(e, 1.05);
        go(e, 'hug', 18);
        yield* wait(e, 0.5);
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'sheaves',
    w: 1.4,
    far: 7,

    *f(e) {
      const n = 3 + e.phase * 2;
      for (let i = 0; i < n; i++) {
        const L = i % 2;
        go(e, L ? 'wind2' : 'wind', 12);
        yield* wait(e, i ? 0.26 : 0.55, () => turn(e));
        go(e, L ? 'hit2' : 'hit', 36);
        const p = e.target;
        lob(e, p.x + p.vx * 0.55, p.z + p.vz * 0.55, {
          t: 0.95,
          r: 2.4,
          y: 6,
          arc: 3,
          m: 1.1,
          c: alight(e),
          art: e.phase > 1 ? 'meteor' : 'cask',
          size: 1,
          tint: e.phase > 1 ? FLAME : WOOD,
          fn: (h) => {
            if (e.phase > 1) coals(e, h.x, h.z, 1.8, 3);
            else for (let j = 0; j < 4; j++) root(h.x + S(j * 1.57) * 1.4, h.z + K(j * 1.57) * 1.4, 1);
          },
        });
        yield* wait(e, 0.16);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'bellows',
    p: 2,
    w: 1.6,

    *f(e) {
      yield* breath(e, {
        len: 14,
        half: 0.5,
        sweep: 1.7,
        t: 1,
        d: 2.2,
        c: FLAME,
        from: ['jaw', 0, -0.1, 0.6],
        zone: 3,
        zr: 1.5,
        m: 0.9,
      });
    },
  },
  {
    // he burns himself to get at you, and has nothing left for a while afterwards
    n: 'bonfire',
    p: 2,
    w: 1.3,

    *f(e) {
      go(e, 'hug', 6);
      snd(e, 'charge', 1, 0.5);
      G.ui?.bark(e.def.name, tr('bosses.harrow.bark.warmYourself'));
      yield* wait(e, 1.5, (k) => {
        fx.circ(e.x, e.z, 8, RED, 0.95, k);
        fx.lamp(e.x, 4, e.z, FLAME, 14, 1 + k * 3);
        fx.show('closing', e.x, 0.6, e.z, FLAME, 9 - k * 3, 0, (k * 4 * 0.34) % 0.34, 1, deep(FLAME));
      });
      go(e, 'roar', 34);
      crash(e, e.x, e.z, 7.5, { c: FLAME, p: 0.6 });
      fx.climax(e.x, e.z, 0.8);
      eachHero((p) => dist(e, p) < 8.3 && hurtHero(p, dmgOf(e, 1.5), e));
      for (let i = 0; i < 12; i++) {
        const a = rand(TAU);
        const d = rand(9, 15);
        const q = mid();
        spot(e, q[0] + S(a) * d * 0.9, q[1] + K(a) * d * 0.9, 1.7, {
          wait: 0.25 + i * 0.09,
          delay: 0.9,
          draw: fall('meteor', FLAME, 1.2),
          f: (x, z, r) => burst(x, z, r, FLAME),
        });
      }
      yield* wait(e, 0.6);
      go(e, 'embers', 6);
      yield* wait(e, 2.6);
    },
  },
];

boss('harrow', {
  name: tr('bosses.harrow.name'),
  title: tr('bosses.harrow.title'),
  place: 'briar',
  hp: 4400,
  dmg: 16,
  sp: 2.7,
  r: 1.6,
  h: 7.6,
  scale: 1.05,
  soul: 0xff8a30,
  view: { zoom: 1.24, pitch: 0.8 },
  thud: 1.5,
  stride: 1.3,
  stepT: 0.46,
  lift: 0.6,
  pose: harPose,
  ai: (e) => fight(e, HARROW),
  moves: HARROW,

  init: (e) =>
    phases(
      e,
      [0.55],
      [
        function* (e) {
          e.veinC = FLAME;
          yield* roar(e, FLAME, tr('bosses.harrow.init.atLast'));
          for (let i = 0; i < 8; i++) coals(e, e.x + S(i * 0.785) * 5, e.z + K(i * 0.785) * 5, 1.5, 4);
        },
      ],
    ),

  tick: (e) => {
    const p = at(e, 'chest', 0, 0.1, 0);
    const on = e.phase > 1;
    fx.lamp(p[0], p[1], p[2], FLAME, on ? 13 : 7, on ? 2.4 : 1);
    if (!on) return;
    const h = at(e, 'head', 0, 0.9, 0);
    fx.show('blaze', h[0], h[1], h[2], FLAME, 0.62, 0, (e.t * 0.8) % 0.5, 1, deep(FLAME));
    for (const [n, k] of [
      ['armL', 0],
      ['armR', 0.23],
    ]) {
      const a = at(e, n, 0, 0.2, 0);
      fx.show('blaze', a[0], a[1], a[2], FLAME, 0.34, 0, (e.t * 0.9 + k) % 0.5, 1, deep(FLAME), k > 0);
    }
  },
});
