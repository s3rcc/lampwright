// The Sunken Wood when it gets up again. Harrow: nothing but the ember is left of him, and he is quick now. Wherever he
// has been, his shape stays behind in ash, and bursts. Vesper: under the stone there was somebody. She no longer waits
// to be answered, and the candles that burn are the arms that will strike. Morchel: something pale has climbed out of
// the beetle. The shell still stands there, and its graves stay open. Groth: the hill has got to its feet, and it eats what is
// in the hall. What he has eaten does him good. Ewald: the organ has come out of his back, and he has lost count. A ring on
// the floor beats his time, now slow, now fast, and every blow of his falls on it. Hesk: the horse has fallen, and what ran under
// its skin needs no spear. The mist covers him, and one sees his eyes and the grass he bends.
import { go } from '../foes/poses.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero, inLine } from '../combat/space.js';
import { hurtHero, killEnemy } from '../combat/blows.js';
import { TAU, angDiff, angOf, angTo, clamp, damp, hypot, rand, rgb, shuffle } from '../../core/utils.js';
import { RED, dmgOf, snd, strike, rush, shockring, shot, blink } from '../foes/attacks.js';
import { aimAt, approach, dist, move, strafe, turn, wait } from '../foes/steering.js';
import { lob } from '../foes/ordinary.js';
import { spawnFoe } from '../foes/spawn.js';
import {
  AQ,
  FI,
  GO,
  PK,
  add,
  again,
  at,
  boss,
  count,
  crash,
  fight,
  leap,
  local,
  mid,
  poser,
  rock,
  root,
  spot,
} from './kit.js';
import { FLOW, WOOD, burst, deep, gash, ground, vanish } from './ink.js';
import { GROTH, HESK, VESPER } from './wood.js';
import { EWALD, HARROW, LIME, MORCHEL, ewaPose } from './wood2.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;
const ASH = [0.42, 0.36, 0.35];
const SOOT = [0.07, 0.05, 0.05];
const SIDES = [
  ['L', 1],
  ['R', -1],
];

// ================================================================ HARROW, the King Who Burned
const pose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.pos('hips', 0, S(t * 2.1) * 0.05 - 0.12 - Math.abs(K(w)) * 0.1 * m, 0);
    r.set('hips', 0.1 + m * 0.14, S(w) * 0.12 * m, 0);
    r.set('torso', 0.1 + m * 0.1, -S(w) * 0.1 * m, 0);
    r.set('chest', 0.12 + S(t * 2.1 - 0.4) * 0.04, S(t * 0.7) * 0.08);
    r.set('head', -0.1, S(t * 0.6) * 0.2, S(t * 1.1) * 0.08);
    for (const [q, s] of SIDES) r.set('door' + q, 0, s * (0.1 + S(t * 2.1) * 0.06));
    r.sc('ember', 1 + S(t * 5) * 0.06);
    r.sc('crown', e.bare ? 0.01 : 1);
    r.set('armL', S(w) * 0.4 * m - 0.25, 0, 0.3);
    r.set('foreL', -0.75);
    r.set('armR', -S(w) * 0.3 * m + 0.2, 0, -0.4);
    r.set('foreR', -0.5);
    r.set('scy', 0.15);
  },
  {
    wind: {
      hips: [0, -0.35, 0],
      torso: [-0.05, -0.5, 0],
      chest: [-0.05, -0.5, 0],
      head: [0.05, 0.9, 0],
      armR: [-1.5, 0, -1.4],
      foreR: [-0.7],
      scy: [-0.4],
      armL: [-0.7, 0, 0.4],
      foreL: [-1],
    },
    hit: {
      hips: [0.2, 0.3, 0],
      torso: [0.3, 0.5, 0],
      chest: [0.2, 0.5, 0],
      head: [-0.2, -0.7, 0],
      armR: [-1.35, 0.9, 0.35],
      foreR: [-0.05],
      scy: [0.1],
      armL: [0.6, 0, 0.8],
    },
    wind2: {
      hips: [0, 0.35, 0],
      torso: [0, 0.5, 0],
      chest: [0, 0.45, 0],
      head: [0.05, -0.8, 0],
      armR: [-1.35, 1.0, 0.8],
      foreR: [-0.9],
      armL: [-1.1, 0, 0.9],
      foreL: [-0.8],
    },
    hit2: {
      hips: [0.2, -0.3, 0],
      torso: [0.3, -0.5, 0],
      chest: [0.2, -0.45, 0],
      head: [-0.2, 0.7, 0],
      armR: [-1.35, -0.9, -1.0],
      foreR: [-0.05],
      armL: [0.3, 0, 0.6],
    },
    crouch: {
      $hips: [0, -0.7, 0],
      hips: [0.45],
      torso: [0.35],
      chest: [0.2],
      head: [-0.8],
      armL: [0.7, 0, 0.4],
      foreL: [-0.3],
      armR: [0.9, 0, -0.5],
      foreR: [-0.2],
    },
    dash: {
      $hips: [0, -0.35, 0.2],
      hips: [0.7],
      torso: [0.3],
      chest: [0.1],
      head: [-0.9],
      armL: [1.1, 0, 0.35],
      foreL: [-0.1],
      armR: [1.3, 0, -0.45],
      foreR: [-0.1],
    },
    // the doors stand wide and he leans back from his own heat
    open: (r, e) => {
      r.pos('hips', 0, -0.15, 0);
      r.set('torso', -0.15);
      r.set('chest', -0.4, S(e.t * 30) * 0.02);
      r.set('head', -0.35);
      r.sc('ember', 1.2 + S(e.t * 11) * 0.12);
      for (const [q, s] of SIDES) {
        r.set('door' + q, 0, s * 2);
        r.set('arm' + q, 0.4, 0, s * 1.2);
        r.set('fore' + q, -0.6);
      }
    },
    throw: { torso: [0.3, 0.4, 0], chest: [0.2, 0.4, 0], armL: [-1.5, 0.2, 0], foreL: [0], armR: [0.6, 0, -0.5] },
    up: {
      torso: [-0.25],
      chest: [-0.3],
      head: [-0.2],
      armL: [-2.75, 0, 0.3],
      foreL: [-0.5],
      armR: [0.3, 0, -0.6],
    },
    // burnt low: the doors hang, and nothing is left to hit back with
    embers: (r, e) => {
      r.pos('hips', 0, -0.75, 0);
      r.set('hips', 0.3);
      r.set('torso', 0.45);
      r.set('chest', 0.35 + S(e.t * 3.5) * 0.05);
      r.set('head', 0.4);
      r.sc('ember', 0.75);
      for (const [q, s] of SIDES) {
        r.set('door' + q, 0, s * 1.3);
        r.set('arm' + q, -0.7, 0, s * 0.2);
        r.set('fore' + q, -0.3);
      }
    },
    // folded up in what was his chest a moment ago
    rise: {
      $hips: [0, -1.35, 0],
      hips: [0.5],
      torso: [0.6],
      chest: [0.6],
      head: [0.7],
      armL: [-1.4, -0.4, 0.1],
      foreL: [-1.4],
      armR: [-1.2, 0.4, -0.1],
      foreR: [-1.2],
    },
    roar: (r, e) => {
      r.set('torso', -0.2);
      r.set('chest', -0.45);
      r.set('head', -0.5, 0, S(e.t * 38) * 0.07);
      r.sc('ember', 1.2);
      for (const [q, s] of SIDES) {
        r.set('door' + q, 0, s * 1.8);
        r.set('arm' + q, -0.9, 0, s * 1.4);
        r.set('fore' + q, -0.7);
      }
    },
    hurt: { torso: [-0.2], chest: [-0.35], head: [-0.4], armL: [0.3, 0, 0.8], armR: [0.3, 0, -0.8] },
  },
);

/** he was here: a grey shape of him, that hurts nobody until it is set off */
const leave = (e) => (e.ash ||= []).push({ x: e.x, z: e.z, t: 0 });

const drawAsh = (x, z, t, hot = 0) => {
  const lean = S(t * 2 + x) * 0.12;
  for (const [y, s] of [
    [0.1, 1.15],
    [1.5, 0.95],
    [2.8, 0.7],
  ]) {
    fx.show('puff', x + lean * y, y, z, ASH, s, 0, 0.16 + (S(t * 3 + y) + 1) * 0.03, 1, SOOT, y === 1.5);
  }
  if (hot) fx.show('blaze', x, 0.4, z, FI, 0.5 + hot, 0, (t * 0.9) % 0.5, hot, deep(FI));
};

const coals = (e, x, z, r = 1.5, dur = 2.6) =>
  zone({ x, z, r, dur, every: 0.4, own: 1, dmg: dmgOf(e, 0.4), from: e, c: FI, draw: ground(FI, r) });

/** every shape he has left bursts after so many seconds, one gap after the other */
function setOff(e, delay, gap = 0) {
  (e.ash || []).forEach((q, i) =>
    hazard({
      x: q.x,
      z: q.z,
      r: 2.7,
      delay: delay + i * gap,
      dmg: dmgOf(e, 1.1),
      from: e,
      draw: (h, k) => drawAsh(h.x, h.z, q.t + h.t, k),
      fn: (h) => {
        burst(h.x, h.z, h.r, FI);
        snd({ x: h.x, z: h.z }, 'boom', 0.6, 1.1);
        coals(e, h.x, h.z);
      },
    }),
  );
  e.ash = [];
}

/** heroes are drawn toward him */
const drawIn = (e, v) =>
  eachHero((p) => {
    const a = angOf(e.x - p.x, e.z - p.z);
    if (dist(e, p) < 1.8) return;
    p.kx += S(a) * v * e.dt;
    p.kz += K(a) * v * e.dt;
  });

/** the crown on its way: out along the line, round, and home to his head */
function thrown(e, ang) {
  const [x0, z0] = [e.x, e.z];
  const T = 1.9;
  let next = 0;
  return zone({
    x: x0,
    z: z0,
    r: 1.7,
    dur: T,
    every: 0.1,
    own: 1,
    dmg: dmgOf(e, 1.1),
    from: e,
    move: (q) => {
      const k = Math.min(1, q.t / T);
      const out = S(k * Math.PI) * 15;
      const side = S(k * TAU) * 3.4;
      q.x = x0 + (e.x - x0) * k + S(ang) * out + K(ang) * side;
      q.z = z0 + (e.z - z0) * k + K(ang) * out - S(ang) * side;
      if (q.t < next || k > 0.9) return;
      next = q.t + 0.2;
      coals(e, q.x, q.z, 1.2, 2.4);
    },
    draw: (q) => {
      fx.circ(q.x, q.z, q.r, RED, 0.8, 1);
      fx.show('disc', q.x, 0.9, q.z, FI, 1.7, q.t * 16, q.t % 0.3, 1, deep(FI));
      fx.show('blaze', q.x, 0.9, q.z, FI, 0.9, 0, (q.t * 0.9) % 0.5, 1, deep(FI));
      fx.lamp(q.x, 1.4, q.z, FI, 8, 2);
    },
  });
}

const KING = [
  {
    // through you, three times, and out of three of him that are not there any more
    n: 'cinderStep',
    w: 2.2,

    *f(e) {
      for (let i = 0; i < 3; i++) {
        leave(e);
        setOff(e, 1.25);
        yield* rush(e, {
          t: i ? 0.36 : 0.62,
          len: 14,
          v: 38,
          stop: 3,
          wind: 'crouch',
          run: 'dash',
          rec: 0.08,
          draw: (o) =>
            Math.random() < 0.6 && fx.art('blaze', o.x, 0, o.z, FI, 0.8, 0, deep(FI), Math.random() < 0.5, 0.4),
        });
      }
      yield* strike(e, { r: 6.4, half: 1.4, t: 0.55, lunge: 6, m: 1.1, rec: 0.5, snd: 'heavy', hue: FI });
    },
  },
  {
    // four of him are standing round you. One cut, and every one of them answers it
    n: 'reapTheAsh',
    w: 1.7,

    *f(e) {
      G.ui?.bark(e.def.name, tr('bosses.harrowRelit.bark.whichOfUs'));
      const q = mid();
      const a = rand(TAU);
      for (let i = 0; i < 4; i++) {
        const b = a + i * 1.25;
        yield* blink(e, q[0] + S(b) * 7, q[1] + K(b) * 7, 0.14);
        leave(e);
        yield* wait(e, 0.12, () => turn(e, 12));
      }
      yield* blink(e, q[0], q[1], 0.18);
      setOff(e, 1.05);
      yield* strike(e, {
        shape: 'circle',
        r: 5.4,
        t: 1.05,
        wind: 'wind',
        hit: 'hit',
        m: 1.2,
        rec: 0.2,
        snd: 'heavy',
        hue: FI,
      });
      shockring(e.x, e.z, { r0: 5, r1: 15, v: 9, dmg: dmgOf(e, 0.8), from: e, c: FI });
      yield* wait(e, 0.35);
    },
  },
  {
    // the cage opens and he breathes in. Strike the ember hard enough now, and there is no fire to breathe out
    n: 'lastHeat',
    w: 1.6,

    *f(e) {
      const R = 7;
      const T = 2.5;
      const enough = e.hp - e.maxHp * 0.1;
      G.ui?.bark(e.def.name, tr('bosses.harrowRelit.bark.closer'));
      go(e, 'open', 9);
      snd(e, 'charge', 1, 0.5);
      let k = 0;
      while (k < T && e.hp > enough) {
        k += e.dt;
        e.vuln = 0.2;
        drawIn(e, 34);
        fx.circ(e.x, e.z, R, RED, 0.95, k / T);
        fx.show('closing', e.x, 0.6, e.z, FI, 9 - (k / T) * 3, 0, (k * 1.4) % 0.34, 1, deep(FI));
        const p = at(e, 'ember');
        fx.lamp(p[0], p[1], p[2], FI, 14, 1 + k);
        yield;
      }
      if (k >= T) {
        go(e, 'roar', 34);
        crash(e, e.x, e.z, R, { c: FI, p: 0.6 });
        eachHero((p) => dist(e, p) < R + 0.3 && hurtHero(p, dmgOf(e, 1.6), e));
        for (const r0 of [6, 2.5]) shockring(e.x, e.z, { r0, r1: 17, v: 9, dmg: dmgOf(e, 0.9), from: e, c: FI });
        yield* wait(e, 0.5);
      } else {
        snd(e, 'boom', 0.9, 1.5);
        fx.shake(0.6);
        fx.art('snuff', e.x, 1.6, e.z, ASH, 2.4, 0, SOOT);
      }
      const T2 = k >= T ? 0.9 : 2.5;
      e.vuln = T2;
      go(e, 'embers', 7);
      yield* wait(e, T2);
    },
  },
  {
    // the crown goes round the hall by itself, and he does not wait for it
    n: 'crownDown',
    w: 1.6,
    far: 6,

    *f(e) {
      go(e, 'up', 10);
      yield* wait(e, 0.75, (k) => {
        if (k < 0.7) turn(e, 7, 0.15);
        fx.line(e.x, e.z, e.yaw, 15, 1.7, RED, 0.95, k);
      });
      go(e, 'throw', 40);
      snd(e, 'heavy', 1, 1.2);
      e.bare = true;
      const crown = thrown(e, e.yaw);
      yield* wait(e, 0.3);
      yield* strike(e, { wind: 'wind2', hit: 'hit2', dir: -1, r: 6, half: 1.2, t: 0.5, lunge: 9, rec: 0.1, hue: FI });
      while (G.zones.includes(crown)) yield* wait(e, 0.05, () => turn(e, 4));
      e.bare = false;
      snd(e, 'blip', 0.8, 0.6);
      yield* strike(e, { shape: 'circle', r: 4.6, t: 0.5, wind: 'up', hit: 'roar', m: 1.1, rec: 0.5, hue: FI });
    },
  },
  again(HARROW, 'reap', { w: 1.8 }),
  again(HARROW, 'sheaves', { w: 1.2 }),
];

boss('harrowRelit', {
  name: tr('bosses.harrowRelit.name'),
  title: tr('bosses.harrowRelit.title'),
  line: tr('bosses.harrowRelit.line'),
  place: 'briar',
  hall: 'fire',
  hp: 2640,
  dmg: 20,
  sp: 5,
  r: 1.15,
  h: 6.6,
  scale: 1.12,
  soul: 0xff7a2a,
  swing: 'harvest',
  view: { zoom: 1.2, pitch: 0.8 },
  thud: 0.7,
  stride: 1,
  stepT: 0.26,
  lift: 0.45,
  pose,
  ai: (e) => fight(e, KING),
  moves: KING,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
    e.ash = [];
  },

  wake: (e, k) => {
    drawAsh(e.x + S(k * 9) * 1.5, e.z + K(k * 9) * 1.5, k, 1 - k);
    if (Math.random() < 0.4) {
      const a = Math.random() * TAU;
      fx.art('blaze', e.x + S(a) * 2.4, 0, e.z + K(a) * 2.4, FI, 0.9, 0, deep(FI), Math.random() < 0.5);
    }
  },

  tick: (e, dt) => {
    const p = at(e, 'ember');
    fx.lamp(p[0], p[1], p[2], FI, 11, 2);
    for (const q of e.ash) {
      q.t += dt;
      drawAsh(q.x, q.z, q.t);
    }
    if (!e.bare) {
      const h = at(e, 'crown', 0, 0.3, 0);
      fx.show('blaze', h[0], h[1], h[2], FI, 0.24, 0, (e.t * 0.9) % 0.5, 1, deep(FI));
    }
    if (Math.random() < 0.5) {
      const a = at(e, Math.random() < 0.5 ? 'a3' : 'b3', 0, -0.6, -0.3);
      fx.mote(a[0], a[1], a[2], ASH, 0.1, 1.4, 0.3);
    }
  },
});

// ================================================================ VESPER, the Unanswered
const NIGHT = [0.02, 0.085, 0.115];
const NIGHT2 = [0.002, 0.01, 0.018];
/** her arms, and every arm its candle: which pair, which side, and where round her it cuts */
const CANDLES = ['a', 'b', 'c'].flatMap((n, row) =>
  SIDES.map(([q, s]) => ({ n, q, s, row, ang: s * (0.5236 + row * 1.0472) })),
);
const STUCK = 2.7; // seconds until she has pulled six swords out of the floor

/** f(row, side, which) says how the upper arm, the forearm and the candle of one arm lie */
const arms = (r, f) =>
  CANDLES.forEach(({ n, q, s, row }, i) => {
    const [u, l, c] = f(row, s, i);
    r.set(n + q, ...u);
    r.set(n + 'f' + q, ...l);
    r.set(n + 'c' + q, ...c);
  });

/** raised like a fan, flames up */
const fan =
  (t, k = 0) =>
  (row, s, i) => [
    [-2.5 + row * 0.6 + S(t * 2.2 + i) * 0.03, 0, s * (0.35 + row * 0.5)],
    [-0.35, 0, -s * 0.15],
    [0.35 + k],
  ];

/** one side cuts and the other makes room */
const oneSide = (side, back) => (row, s) => {
  if (s !== side) return [[-0.4 + row * 0.3, 0, s * (0.7 + row * 0.2)], [-1.1], [0.2]];
  return back
    ? [[-2.0 + row * 0.35, 0, s * (0.7 + row * 0.3)], [-0.7], [0.3]]
    : [[-1.5 + row * 0.25, -s * 0.5, -s * (0.25 - row * 0.2)], [-0.1], [1.25]];
};

const vesPose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.pos('hips', 0, S(t * 1.7) * 0.05 - 0.1 - Math.abs(K(w)) * 0.07 * m, 0);
    r.set('hips', 0.12 + m * 0.14, S(w) * 0.1 * m, S(t * 0.9) * 0.03);
    r.set('spine', 0.1 + m * 0.06, S(t * 0.8) * 0.05);
    r.set('chest', 0.12 + S(t * 1.7 - 0.4) * 0.04, S(t * 0.7) * 0.06);
    r.set('head', -0.18, S(t * 0.6) * 0.2, S(t * 1.1) * 0.12);
    arms(r, (row, s, i) => [
      [-0.45 + row * 0.12 + S(t * 1.5 - i) * 0.06, 0, s * (0.35 + row * 0.35)],
      [-1.05 + S(t * 1.9 - row) * 0.08, 0, -s * 0.15],
      [0.55 + S(t * 1.2 + i) * 0.05],
    ]);
    if (e.bare) for (const { n, q } of CANDLES) r.sc(n + 'c' + q, 0.01);
  },
  {
    wind: (r) => {
      r.set('chest', -0.1, -0.55);
      r.set('head', 0, 0.55);
      arms(r, oneSide(-1, true));
    },
    hit: (r) => {
      r.set('hips', 0.3);
      r.set('chest', 0.35, 0.6);
      r.set('head', -0.3, -0.5);
      arms(r, oneSide(-1));
    },
    wind2: (r) => {
      r.set('chest', -0.1, 0.55);
      r.set('head', 0, -0.55);
      arms(r, oneSide(1, true));
    },
    hit2: (r) => {
      r.set('hips', 0.3);
      r.set('chest', 0.35, -0.6);
      r.set('head', -0.3, 0.5);
      arms(r, oneSide(1));
    },
    up: (r, e) => {
      r.pos('hips', 0, 0.15, 0);
      r.set('chest', -0.25);
      r.set('head', -0.3);
      arms(r, fan(e.t));
    },
    // the arms whose candle is out are done, the others wait for their turn
    fan: (r, e) => {
      r.set('spine', 0);
      r.set('chest', -0.12);
      r.set('head', 0.12, S(e.t * 9) * 0.05);
      const up = fan(e.t);
      arms(r, (row, s, i) => (e.lit.has(i) ? up(row, s, i) : [[0.1, 0, s * (0.45 + row * 0.25)], [-0.5], [0.5]]));
    },
    cut: (r, e) => {
      const { row, s } = CANDLES[e.cut];
      r.set('hips', 0.2);
      r.set('chest', [0.35, 0.05, -0.3][row], s * [0.45, 0.8, 1][row]);
      r.set('head', -0.2, -s * 0.3);
      const up = fan(e.t);
      arms(r, (b, z, i) => {
        if (i === e.cut) return [[[-1.35, 0.1, 1.0][row], 0, s * [0.05, 1.45, 0.75][row]], [-0.05], [1.35]];
        return e.lit.has(i) ? up(b, z, i) : [[0.1, 0, z * (0.45 + b * 0.25)], [-0.5], [0.5]];
      });
    },
    // six swords in the floor, and she hangs between them
    stuck: (r, e) => {
      r.pos('hips', 0, -1.05, 0.1);
      r.set('hips', 0.55, 0, S(e.t * 13) * 0.02);
      r.set('spine', 0.35);
      r.set('chest', 0.3 + S(e.t * 6) * 0.04);
      r.set('head', -0.3, S(e.t * 3) * 0.2);
      arms(r, (row, s) => [[-1.55 + row * 0.4, 0, s * (0.4 + row * 0.3)], [-0.15], [2.05 - row * 0.4]]);
    },
    slam: (r) => {
      r.pos('hips', 0, -0.65, 0);
      r.set('hips', 0.4);
      r.set('chest', 0.45);
      r.set('head', -0.5);
      arms(r, (row, s) => [[-1.15 - row * 0.15, 0, s * (0.15 + row * 0.35)], [-0.1], [1.2]]);
    },
    // all six flames to one point
    wheel: (r, e) => {
      r.set('chest', -0.2);
      arms(r, (row, s) => [
        [-1.7 + row * 0.3, -s * 0.35, -s * (0.05 + row * 0.05)],
        [-0.35, 0, S(e.t * 25) * 0.02],
        [1],
      ]);
    },
    reach: (r, e) => {
      r.set('hips', 0.05);
      r.set('chest', -0.25);
      r.set('head', 0.1, 0, S(e.t * 14) * 0.06);
      arms(r, (row, s) => [[-0.6 + row * 0.25, 0, s * (1.35 - row * 0.2)], [-0.25], [0.3]]);
    },
    grab: (r) => {
      r.set('hips', 0.35);
      r.set('chest', 0.35);
      r.set('head', -0.3);
      arms(r, (row, s) => [[-1.5 + row * 0.15, -s * 0.5, -s * (0.1 + row * 0.05)], [-0.5], [0.8]]);
    },
    // one light held up, the other five behind her back
    vigil: (r, e) => {
      r.set('chest', -0.1);
      r.set('head', -0.45);
      arms(r, (row, s, i) =>
        i
          ? [[0.7 - row * 0.1, 0, s * 0.3], [-0.7], [0.4]]
          : [[-2.9, 0, 0.12], [-0.05, 0, 0], [0.1 + S(e.t * 2) * 0.03]],
      );
    },
    kneel: (r) => {
      r.pos('hips', 0, -1.1, 0);
      r.set('chest', 0.5);
      r.set('head', 0.6);
      arms(r, (row, s) => [[-0.4, 0, s * 0.3], [-0.6], [0.5]]);
    },
    // wrapped in her own arms, as she lay under the stone
    rise: (r) => {
      r.pos('hips', 0, -1.45, 0);
      r.set('hips', 0.5);
      r.set('spine', 0.6);
      r.set('chest', 0.5);
      r.set('head', 0.7);
      arms(r, (row, s) => [[-1.1 + row * 0.2, -s * 0.7, -s * 0.2], [-1.7], [0.6]]);
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.2, 0);
      r.set('chest', -0.45);
      r.set('head', -0.5, 0, S(e.t * 38) * 0.07);
      arms(r, (row, s) => [
        [-0.9 + row * 0.55, 0, s * (1.5 - row * 0.12)],
        [-0.35, 0, S(e.t * 33 + row) * 0.05],
        [0.5],
      ]);
    },
    hurt: (r) => {
      r.set('chest', -0.4);
      r.set('head', -0.5);
      arms(r, (row, s) => [[0.3, 0, s * (0.7 + row * 0.2)], [-0.5], [0.5]]);
    },
  },
);

/** which candles burn: those of an attack that has chosen, or else those of the arms that are drawn back */
const BURN = { wind: (o) => o.s < 0, hit: (o) => o.s < 0, wind2: (o) => o.s > 0, hit2: (o) => o.s > 0 };
for (const n of ['up', 'slam', 'wheel', 'roar']) BURN[n] = () => true;
BURN.vigil = (o) => !o.row && o.s > 0;
const burns = (e, i) => e.lit?.has(i) || !!BURN[e.pn]?.(CANDLES[i]);

const candle = (x, y, z, s, t) => {
  fx.show('blaze', x, y, z, GO, s, 0, (t * 0.9) % 0.5, 1, deep(GO));
  fx.lamp(x, y + 0.3, z, GO, 4 + s * 4, s * 1.5);
};

/** the wheel of six candles on its way: out to the rim, round, closer with every turn, and home */
function wheel(e, ang, dir) {
  const q = mid();
  const [x0, z0] = [e.x, e.z];
  const OUT = 0.7;
  const ROUND = 4.3;
  const HOME = 0.8;
  const at = (t) => {
    const k = clamp((t - OUT) / ROUND, 0, 1);
    const a = ang + dir * k * TAU * 1.5;
    const R = 12.6 - k * 7.4;
    const [x, z] = [q[0] + S(a) * R, q[1] + K(a) * R];
    if (t < OUT) return [x0 + (x - x0) * (t / OUT), z0 + (z - z0) * (t / OUT)];
    const h = clamp((t - OUT - ROUND) / HOME, 0, 1);
    return [x + (e.x - x) * h, z + (e.z - z) * h];
  };
  let next = 0.3;
  return zone({
    x: x0,
    z: z0,
    r: 1.7,
    dur: OUT + ROUND + HOME,
    every: 0.1,
    own: 1,
    dmg: dmgOf(e, 1.1),
    from: e,
    move: (o) => {
      [o.x, o.z] = at(o.t);
      if (o.t < next || o.t > OUT + ROUND) return;
      next = o.t + 0.17;
      zone({ x: o.x, z: o.z, r: 1.1, dur: 1.7, every: 0.4, own: 1, dmg: dmgOf(e, 0.4), from: e, c: GO, draw: ground(GO, 1.1) }); // prettier-ignore
    },
    draw: (o) => {
      fx.circ(o.x, o.z, o.r, RED, 0.85, 1);
      for (let i = 1; i < 6; i++) {
        const [x, z] = at(Math.min(o.dur, o.t + i * 0.16)); // where it is going
        fx.circ(x, z, 1.3, RED, 0.5 - i * 0.07, 1);
      }
      fx.show('disc', o.x, 1, o.z, GO, 1.7, o.t * 13 * dir, o.t % 0.3, 1, deep(GO));
      for (let i = 0; i < 6; i++) {
        const a = o.t * 7 * dir + (i / 6) * TAU;
        fx.show('blaze', o.x + S(a) * 1.4, 0.8, o.z + K(a) * 1.4, GO, 0.42, 0, (o.t + i * 0.1) % 0.5, 1, deep(GO));
      }
      fx.lamp(o.x, 1.6, o.z, GO, 10, 2.4);
    },
  });
}

/** a place in the hall about so far from another one */
function placeNear(x, z, d) {
  const a = rand(TAU);
  for (let i = 0; i < 12; i++) {
    const b = a + i * 2.4;
    const [X, Z] = [x + S(b) * d, z + K(b) * d];
    if (G.arena.sdf(X, Z) < -3) return [X, Z];
  }
  const q = mid();
  return [q[0], q[1]];
}

/** everybody who is not in this light */
function darkFalls(e, x, z, r) {
  snd({ x, z }, 'nova', 0.8, 0.6);
  fx.shake(0.45);
  fx.ripple(FLOW.shock, x, z, r, 18, 0.5, NIGHT, NIGHT2, 1.1);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + Math.random() * 0.4;
    const d = r + 1 + Math.random() * 7;
    fx.art('puff', x + S(a) * d, 0.1, z + K(a) * d, NIGHT, 1.7, 0, NIGHT2, i % 2, 0.8);
  }
  eachHero((p) => hypot(p.x - x, p.z - z) > r + 0.2 && hurtHero(p, dmgOf(e, 1.25), e));
}

const UNANSWERED = [
  {
    // she counts them out for you, one light after the other. Then she strikes in the same order
    n: 'sixVespers',
    w: 2.3,

    *f(e) {
      const R = 7.6;
      const LIGHT = 0.26;
      const CUT = 0.36;
      const order = shuffle(CANDLES.map((_, i) => i));
      yield* approach(e, 5, 1.4, 1.5);
      G.ui?.bark(e.def.name, tr('bosses.vesperRelit.bark.count'));
      const first = 6 * LIGHT + 0.5;
      e.lit = new Set();
      go(e, 'fan', 12);
      const near = (t, f) => wait(e, t, (k) => (f?.(k), dist(e) > 3 && move(e, aimAt(e), 3.4))); // no running away
      for (let i = 0; i < 6; i++) {
        const c = CANDLES[order[i]];
        const p = at(e, c.n + 'c' + c.q, 0, 0, 2.6);
        e.lit.add(order[i]);
        snd(e, 'bell', 0.55, 1.1 + i * 0.09);
        fx.art('star', p[0], p[1], p[2], GO, 0.9, 0, deep(GO));
        hazard({
          shape: 'cone',
          x: e.x,
          z: e.z,
          r: R,
          half: 0.5,
          ang: e.yaw + c.ang,
          delay: first - i * LIGHT + i * CUT,
          dmg: dmgOf(e, 0.95),
          from: e,
          follow: (h) => {
            [h.x, h.z] = [e.x, e.z];
          },
          fn: (h) => {
            gash(e, h.x, h.z, h.ang, R, c.s, GO);
            snd(e, 'heavy', 0.7, 1 + i * 0.05);
            fx.shake(0.2);
          },
        });
        yield* near(LIGHT);
      }
      yield* near(0.5);
      for (const i of order) {
        e.cut = i;
        go(e, 'cut', 34);
        yield* near(CUT * 0.55);
        e.lit.delete(i);
        go(e, 'fan', 20);
        yield* near(CUT * 0.45);
      }
      go(e, 'stuck', 26);
      snd(e, 'slam', 0.9, 0.9);
      for (const { n, q } of CANDLES) {
        const p = at(e, n + 'c' + q, 0, 0, 1.6);
        fx.art('rubble', p[0], 0, p[2], [0.5, 0.42, 0.36], 1.1, 0, [0.1, 0.06, 0.06]);
      }
      e.lit = null;
      e.vuln = STUCK;
      yield* wait(e, STUCK);
    },
  },
  {
    // the wheel she carried rolls once and a half round the hall. She has six empty hands to spend the time with
    n: 'wheel',
    w: 1.7,

    *f(e) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      go(e, 'wheel', 10);
      snd(e, 'charge', 0.8, 0.8);
      yield* wait(e, 0.8, (k) => {
        if (k < 0.7) turn(e, 6);
        const p = at(e, 'chest', 0, 0.2, 2.2);
        fx.show('disc', p[0], p[1], p[2], GO, 0.6 + k * 1.1, k * 9 * dir, (k * 0.6) % 0.3, 1, deep(GO));
        fx.line(e.x, e.z, e.yaw, 12, 1.5, RED, 0.9, k);
      });
      const q = mid();
      const o = wheel(e, angOf(e.x + S(e.yaw) * 12 - q[0], e.z + K(e.yaw) * 12 - q[1]), dir);
      snd(e, 'heavy', 1, 0.8);
      e.bare = true;
      go(e, 'grab', 30);
      yield* wait(e, 0.5);
      for (let i = 0; i < 3 && G.zones.includes(o); i++) {
        yield* approach(e, 4, 1.1, 1.8);
        yield* strike(e, {
          r: 5.4,
          half: 0.8,
          t: 0.62,
          wind: 'reach',
          hit: 'grab',
          lunge: 9,
          m: 0.9,
          rec: 0.3,
          snd: 'slam',
        });
      }
      while (G.zones.includes(o)) yield* wait(e, 0.05, () => turn(e, 4));
      e.bare = false;
      snd(e, 'bell', 0.8, 0.7);
      go(e, 'up', 16);
      yield* wait(e, 0.4);
    },
  },
  {
    // the dark comes all the way in, but for one light. Then that light is somewhere else
    n: 'vigil',
    w: 1.6,

    *f(e) {
      const R = 3.1;
      G.ui?.bark(e.def.name, tr('bosses.vesperRelit.bark.stay'));
      go(e, 'vigil', 8);
      snd(e, 'charge', 0.9, 0.4);
      let [x, z] = [e.target.x, e.target.z];
      for (let i = 0; i < 4; i++) {
        [x, z] = placeNear(x, z, i ? 6.4 : 4);
        snd({ x, z }, 'bell', 0.8, 1.2 + i * 0.12);
        fx.art('star', x, 1.2, z, GO, 1.6, 0, deep(GO));
        yield* wait(e, i ? 1.35 : 1.9, (k) => {
          e.night = 0.8;
          const far = 34; // the hall from one side to the other
          fx.ring(x, z, far, RED, 0.6 + k * 0.4, (far - R) / far, 1);
          fx.ring(x, z, R, GO, 1, 0.09);
          fx.band(FLOW.shock, x, z, R + (1 - k) * 9, 0.35, NIGHT, NIGHT2, 1);
          candle(x, 0.9, z, 0.6, k * 1.4);
          fx.pool(x, z, R * 1.3, GO, 0.5);
        });
        darkFalls(e, x, z, R);
        yield* wait(e, 0.12);
      }
      yield* wait(e, 0.6);
    },
  },
  {
    // every light goes out. One is lit again behind you, and she is holding it
    n: 'snuffed',
    w: 1.8,

    *f(e) {
      for (let i = 0; i < 3; i++) {
        const p = e.target;
        snd(e, 'dash', 0.6, 0.6);
        vanish(e);
        fx.art('snuff', e.x, 1.6, e.z, NIGHT, 2.2, 0, NIGHT2);
        e.ghost = true;
        yield* wait(e, 0.3, (k) => {
          e.fadeV = k;
          e.night = 0.75;
        });
        const a = p.yaw + Math.PI + rand(-0.5, 0.5);
        [e.x, e.z] = [p.x + S(a) * 4.3, p.z + K(a) * 4.3];
        G.arena.collide(e, 1.2);
        e.gy = e.vy = fx.H(e.x, e.z);
        e.yaw = aimAt(e);
        e.lit = new Set([i % 2]);
        snd(e, 'bell', 0.7, 1.5);
        const left = i % 2;
        const blow = strike(e, {
          r: 6.4,
          half: 0.85,
          t: 0.86,
          wind: left ? 'wind' : 'wind2',
          hit: left ? 'hit' : 'hit2',
          dir: left ? 1 : -1,
          lunge: 9,
          m: 1.15,
          rec: 0.3,
          snd: 'heavy',
          hue: GO,
        });
        let t = 0;
        while (!blow.next().done) {
          t += e.dt;
          e.night = 0.75;
          if (t < 0.4) candle(e.x, 1.7, e.z, 0.65, t);
          e.fadeV = clamp(1 - (t - 0.32) / 0.3, 0, 1);
          e.ghost = t < 0.4;
          yield;
        }
        e.lit = null;
      }
      yield* wait(e, 0.5);
    },
  },
  again(VESPER, 'censer', { w: 1.6 }),
  again(VESPER, 'toll', { w: 1.2 }),
];

boss('vesperRelit', {
  name: tr('bosses.vesperRelit.name'),
  title: tr('bosses.vesperRelit.title'),
  line: tr('bosses.vesperRelit.line'),
  place: 'chapel',
  hall: 'vigil',
  hp: 1900,
  dmg: 19,
  sp: 4.6,
  r: 1.1,
  h: 6.6,
  scale: 1.22,
  soul: 0xffd27a,
  view: { zoom: 1.2, pitch: 0.8 },
  thud: 0.4,
  stride: 1,
  stepT: 0.26,
  lift: 0.4,
  pose: vesPose,
  ai: (e) => fight(e, UNANSWERED, (o, t) => strafe(o, t, 2.5, 4.5)),
  moves: UNANSWERED,

  init: (e) => {
    e.phase = 2; // her old attacks in the strength they had at the end
    e.lit = null;
  },

  wake: (e, k) => {
    // what was stone falls off her
    if (Math.random() < 0.3) {
      const a = Math.random() * TAU;
      fx.art('rubble', e.x + S(a) * 2, 0, e.z + K(a) * 2, [0.75, 0.8, 0.78], 1.2, 0, [0.12, 0.18, 0.2]);
    }
    e.lit ||= new Set();
    if (k * 6 > e.lit.size) e.lit.add(e.lit.size);
    if (k === 1) e.lit = null;
  },

  tick: (e, dt) => {
    e.night = Math.max(0, (e.night || 0) - dt * 2.5);
    G.darkT = Math.max(0.18, e.night);
    if (!e.bare && !e.ghost) {
      CANDLES.forEach(({ n, q }, i) => {
        if (!burns(e, i)) return;
        const p = at(e, n + 'c' + q, 0, 0, 2.68);
        candle(p[0], p[1] - 0.05, p[2], 0.36, e.t + i * 0.13);
      });
    }
    if (Math.random() < 0.25) {
      const p = at(e, Math.random() < 0.5 ? 'h3' : 'l3', 0, 0.6, -0.3);
      fx.mote(p[0], p[1], p[2], [0.45, 0.85, 0.8], 0.06, 1.6, 0.8);
    }
  },
});

// ================================================================ MORCHEL, the Exhumed
const SOIL = [0.34, 0.25, 0.17];
const SHADE = [0.08, 0.05, 0.03];
const HOLES = 5; // so many graves stand open at a time
const SHELL = 1.38; // how high the empty shell stands, in the world
const CRACK = 0.045; // part of its life you have to take while it is inside, and the shell breaks
const ON_ITS_BACK = 4;

const PAIRS = ['a', 'b'];
/** f(row, side) says how the upper arm, the forearm and the spade of one arm lie */
const spades = (r, f) => {
  PAIRS.forEach((n, row) =>
    SIDES.forEach(([q, s]) => {
      const [u, l, c] = f(row, s);
      r.set(n + q, ...u);
      r.set(n + 'f' + q, ...l);
      r.set(n + 's' + q, ...c);
    }),
  );
};
/** wet wings: k is how far they are open, buzz how fast they beat */
const wings = (r, e, k, buzz = 0) => {
  for (const [q, s] of SIDES) {
    const b = buzz ? S(e.t * 46) * buzz : S(e.t * 1.3) * 0.04;
    r.set('w1' + q, 0.55 - k * 0.45, -s * (0.55 - k * 0.75), s * (0.1 + k * 0.35 + b));
    r.set('w2' + q, 0.85 - k * 0.5, -s * (0.4 - k * 0.5), s * (0.05 + k * 0.2 - b));
  }
};
const crossed = (back) => (row, s) =>
  back
    ? [[-2.3 + row * 0.7, 0, s * (0.9 + row * 0.3)], [-0.8], [0.2]]
    : [[-1.35 + row * 0.35, -s * 0.75, -s * (0.35 - row * 0.1)], [-0.12], [1.3]];

const morPose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.pos('body', 0, S(t * 2) * 0.06, 0);
    r.set('body', 0.05 + S(w * 2) * 0.03 * m, 0, S(w) * 0.04 * m);
    r.set('th', -0.1 + S(t * 2 - 0.5) * 0.04, S(t * 0.8) * 0.08);
    r.set('nk', 0.25 + S(t * 2 - 1) * 0.04);
    r.set('head', 0.1, S(t * 0.9) * 0.35, S(t * 1.3) * 0.18);
    r.set('jawL', 0, S(t * 5) * 0.12);
    r.set('jawR', 0, -S(t * 5) * 0.12);
    r.set('ab1', 0.12 + S(t * 2) * 0.04, S(t * 0.7) * 0.12);
    r.set('ab2', 0.16 + S(t * 2 - 0.7) * 0.05, S(t * 0.7 - 0.6) * 0.16);
    r.set('ab3', 0.2 + S(t * 2 - 1.4) * 0.06, S(t * 0.7 - 1.2) * 0.2);
    wings(r, e, 0);
    spades(r, (row, s) => [
      [-0.55 + row * 0.3 + S(t * 1.7 + row) * 0.06, 0, s * (0.95 + row * 0.1)],
      [-1.5 + row * 0.2, 0, -s * 0.5],
      [2.35 - row * 0.1 + S(t * 1.9 + row * 2) * 0.06],
    ]);
  },
  {
    wind: (r) => {
      r.set('th', -0.3, -0.35);
      r.set('head', 0.2, 0.35);
      spades(r, crossed(true));
    },
    hit: (r) => {
      r.pos('body', 0, -0.2, 0.4);
      r.set('th', 0.45, 0.25);
      r.set('head', -0.25, -0.2);
      spades(r, crossed(false));
    },
    crouch: (r) => {
      r.pos('body', 0, -0.75, -0.2);
      r.set('th', 0.35);
      r.set('head', 0.1);
      r.set('ab1', -0.15);
      spades(r, (row, s) => [[-0.7, 0, s * 0.35], [-1.9], [1.2]]);
    },
    // all four at once, straight down
    up: (r, e) => {
      r.pos('body', 0, 0.35, -0.2);
      r.set('th', -0.5);
      r.set('head', 0.45);
      spades(r, (row, s) => [[-2.85 + row * 0.35, 0, s * (0.25 + row * 0.25)], [-0.35], [0.7 + S(e.t * 30) * 0.03]]);
    },
    slam: (r) => {
      r.pos('body', 0, -0.75, 0.35);
      r.set('body', 0.2);
      r.set('th', 0.75);
      r.set('nk', -0.2);
      r.set('head', -0.5);
      spades(r, (row, s) => [[-1.15 + row * 0.1, 0, s * (0.15 + row * 0.35)], [-0.1], [1.15]]);
    },
    // head first into the ground, spades going like a mill
    dig: (r, e) => {
      r.set('body', 0.7);
      r.set('th', 0.8);
      r.set('nk', 0.3);
      r.set('head', 0.3);
      for (const n of ['ab1', 'ab2', 'ab3']) r.set(n, -0.1);
      spades(r, (row, s) => {
        const a = e.t * 26 + row * 1.6 + (s > 0 ? 0 : 3.1);
        return [[-1.6 + S(a) * 0.7, 0, s * 0.35], [-0.6 + K(a) * 0.4], [0.9]];
      });
    },
    // through the air like a thrown fork
    dart: (r) => {
      r.pos('body', 0, 0.5, 0.3);
      r.set('body', 0.35);
      r.set('th', 0.75);
      r.set('nk', -0.35);
      r.set('head', -0.35);
      r.set('ab1', -0.25);
      r.set('ab2', -0.1);
      spades(r, (row, s) => [[-1.75 + row * 0.15, -s * 0.15, s * (0.12 + row * 0.12)], [-0.05], [1.45]]);
    },
    fly: (r, e) => {
      r.set('body', -0.1);
      r.set('th', -0.1);
      r.set('head', 0.4);
      wings(r, e, 1, 0.5);
      spades(r, (row, s) => [[-0.5 - row * 0.2, 0, s * (0.7 + row * 0.2)], [-1.2], [1.1]]);
    },
    // as before it had a shell to shake: the light in its belly goes over its head
    shake: (r, e) => {
      r.pos('body', 0, -0.2, 0.2);
      r.set('th', 0.3);
      r.set('head', -0.2);
      r.set('ab1', -0.75);
      r.set('ab2', -0.95 + S(e.t * 22) * 0.12);
      r.set('ab3', -0.95 + S(e.t * 19) * 0.15, S(e.t * 15) * 0.4);
      wings(r, e, 0.8, 0.3);
    },
    // the spades go into the graves and turn over what lies there
    till: (r, e) => {
      r.pos('body', 0, -0.35, 0);
      r.set('th', 0.45, S(e.t * 3) * 0.3);
      r.set('head', -0.3, S(e.t * 9) * 0.1);
      wings(r, e, 0.5, 0.25);
      spades(r, (row, s) => [[-1.0 + S(e.t * 11 + row * 2 + s) * 0.35, 0, s * (0.75 + row * 0.35)], [-0.25], [1.5]]);
    },
    // inside: nothing of it is to be seen
    in: (r) => r.sc('body', 0.01),
    // on its back, legs in the air
    hurt: (r, e) => {
      r.pos('body', 0, -0.45, 0);
      r.set('body', 0, 0, Math.PI + S(e.t * 6) * 0.14);
      r.set('th', 0.5 + S(e.t * 9) * 0.06);
      r.set('head', 0.4, S(e.t * 7) * 0.4);
      wings(r, e, 0.9, 0.12);
      spades(r, (row, s) => [[-0.35 - row * 0.4 + S(e.t * 8 + row + s) * 0.3, 0, s * 0.6], [-0.5], [1.3]]);
    },
    kneel: (r) => {
      r.pos('body', 0, -1, 0);
      r.set('th', 0.6);
      r.set('head', 0.5);
    },
    // it comes out of its shell the way it came out of the ground
    rise: (r, e) => {
      r.pos('body', 0, -0.9, -0.3);
      r.set('th', 0.95);
      r.set('nk', 0.5);
      r.set('head', 0.5, 0, S(e.t * 15) * 0.05);
      for (const n of ['ab1', 'ab2', 'ab3']) r.set(n, -0.3);
      spades(r, (row, s) => [[-0.5, 0, s * 0.15], [-2.3], [0.4]]);
    },
    roar: (r, e) => {
      r.pos('body', 0, 0.35, 0);
      r.set('th', -0.55);
      r.set('head', -0.35, 0, S(e.t * 40) * 0.07);
      r.set('jawL', 0, 0.7);
      r.set('jawR', 0, -0.7);
      wings(r, e, 1, 0.4);
      spades(r, (row, s) => [[-1.5 + row * 0.6, 0, s * (1.25 - row * 0.1)], [-0.5, 0, S(e.t * 33) * 0.05], [0.4]]);
    },
  },
);

/** the shell is a thing of its own: it stays where it lies while the rest runs about, and turns only when it rolls */
const placeShell = (r, e) => {
  const o = e.shell;
  if (!o) return;
  const [x, , z] = local(e, o.x, 0, o.z);
  r.pos('sh', x, (SHELL + o.up + (e.sink || 0) - (e.hop || 0)) / e.scale - 1.15, z);
  r.set('sh', o.roll, o.yaw - e.yaw, 0);
  r.sc('sh', o.gone ? 0.01 : 1);
  for (const [q, s] of SIDES) {
    r.set('sh' + q, -o.open * 0.25, s * o.open * 0.35, -s * o.open * 0.95);
    r.pos('sh' + q, s * o.open * 0.3, -o.open * 0.15, 0);
  }
  for (const n of ['sh', 'shL', 'shR']) r.snap(n);
};

const openGrave = (e, x, z) => {
  e.holes.push({ x, z, t: 0, turn: Math.random() * TAU });
  if (e.holes.length > HOLES) e.holes.shift();
};
const digOut = (x, z, r) => {
  for (let i = 0; i < 6; i++) rock(x + S(i * 1.05) * r * 0.6, z + K(i * 1.05) * r * 0.6, 1.1);
};
const crumble = (x, z, s) => fx.art('rubble', x, 0, z, SOIL, s, 0, SHADE, Math.random() < 0.5);

/** down: spades first. It cannot be reached there */
function* goDown(e) {
  go(e, 'dig', 18);
  snd(e, 'charge', 0.5, 0.6);
  yield* wait(e, 0.35, () => fx.shake(0.12));
  crumble(e.x, e.z, 2);
  openGrave(e, e.x, e.z);
  e.ghost = true;
  e.free = true;
  yield* wait(e, 0.3, (k) => {
    e.hop = -5.5 * k;
  });
}

/** which of the open graves it comes out of: not the nearest, not the one it went in by */
const pickHole = (e) => {
  const p = e.target;
  const l = e.holes.slice(0, -1).filter((h) => hypot(h.x - p.x, h.z - p.z) > 4.5);
  return l.length ? l[Math.floor(rand(l.length))] : e.holes[0];
};

/** the empty shell bursts and throws out what was in it */
function* shellBreaks(e) {
  const o = e.shell;
  o.broken = 14;
  o.up = o.roll = 0;
  snd(e, 'slam', 1, 0.7);
  fx.shake(0.8);
  fx.climax(e.x, e.z, 0.8);
  burst(e.x, e.z, 3.4, LIME);
  for (let i = 0; i < 6; i++) crumble(e.x + S(i) * 2, e.z + K(i) * 2, 1.4);
  const q = mid();
  const a = angOf(q[0] - e.x, q[1] - e.z);
  const [x0, z0] = [e.x, e.z];
  e.inside = e.free = false;
  go(e, 'hurt', 26);
  e.vuln = ON_ITS_BACK + 0.35;
  let k = 0;
  while (k < 1) {
    k = Math.min(1, k + e.dt / 0.35);
    e.x = x0 + S(a) * 4.6 * k;
    e.z = z0 + K(a) * 4.6 * k;
    e.hop = S(k * Math.PI) * 1.6;
    yield;
  }
  e.hop = 0;
  snd(e, 'slam', 0.6, 1.2);
  yield* wait(e, ON_ITS_BACK);
}

const EXHUMED = [
  {
    // crosswise with the upper two, crosswise with the lower two, and then all four into the ground
    n: 'fourSpades',
    w: 2.2,
    near: 7,

    *f(e) {
      yield* approach(e, 5, 1.4, 1.9);
      const cross = { r: 5.6, half: 0.95, rec: 0.06, snd: 'heavy', hue: LIME, wind: 'wind', hit: 'hit' };
      yield* strike(e, { ...cross, t: 0.52, lunge: 9 });
      yield* strike(e, { ...cross, t: 0.32, lunge: 9, dir: -1 });
      yield* strike(e, { ...cross, t: 0.5, lunge: 11 });
      yield* strike(e, { ...cross, t: 0.26, lunge: 11, dir: -1, rec: 0.1 });
      yield* strike(e, {
        shape: 'line',
        len: 10,
        w: 1.9,
        t: 0.68,
        wind: 'up',
        hit: 'slam',
        m: 1.3,
        rec: 0.75,
        snd: 'slam',
        noSlash: 1,
        fn: (s) => {
          for (let i = 1; i < 6; i++) rock(s.x + S(s.ang) * i * 1.8, s.z + K(s.ang) * i * 1.8, 1.2);
          fx.shake(0.45);
        },
      });
    },
  },
  {
    // in by one grave and out by another. Only at the right one the soil trembles
    n: 'holeToHole',
    w: 2.1,

    *f(e) {
      const LEN = 17;
      yield* goDown(e);
      for (let i = 0; i < 3; i++) {
        const h = pickHole(e);
        [e.x, e.z] = [h.x, h.z];
        e.gy = e.vy = fx.H(e.x, e.z);
        let a = aimAt(e);
        let next = 0;
        yield* wait(e, i ? 0.8 : 1.15, (k) => {
          if (k < 0.72) a = aimAt(e);
          e.yaw = a;
          fx.circ(h.x, h.z, 2.4, RED, 0.95, k);
          fx.line(h.x, h.z, a, LEN, 1.5, RED, 0.95, k);
          if ((next -= e.dt) > 0) return;
          next = 0.1;
          crumble(h.x + Math.random() - 0.5, h.z + Math.random() - 0.5, 0.9 + k);
          snd(e, 'step', 0.4, 0.7);
        });
        crash(e, h.x, h.z, 2.4, { c: LIME });
        digOut(h.x, h.z, 2.4);
        go(e, 'dart', 50);
        e.ghost = false;
        const hurt = new Set();
        let d = 0;
        while (d < LEN) {
          const v = 27 * e.dt;
          d += v;
          e.hop = S(Math.min(1, d / LEN) * Math.PI) * 1.1;
          const [x, z] = [e.x + S(a) * v, e.z + K(a) * v];
          if (G.arena.sdf(x, z) > -1.6) break;
          [e.x, e.z] = [x, z];
          eachHero((p) => {
            if (!hurt.has(p) && dist(e, p) < 1.9 && hurtHero(p, dmgOf(e, 1.15), e)) hurt.add(p);
          });
          yield;
        }
        if (i < 2) {
          crash(e, e.x, e.z, 2, { c: LIME });
          openGrave(e, e.x, e.z);
          e.ghost = true;
          yield* wait(e, 0.2, (k) => {
            e.hop = -5.5 * k;
          });
        }
      }
      e.hop = 0;
      e.free = false;
      go(e, 'slam', 30);
      crumble(e.x, e.z, 2);
      snd(e, 'slam', 0.8, 0.9);
      yield* wait(e, 1.1);
    },
  },
  {
    // what the sexton buried it can fetch back
    n: 'exhume',
    w: 1.5,
    if: () => count('husk') < 3,

    *f(e) {
      G.ui?.bark(e.def.name, tr('bosses.morchelRelit.bark.up'));
      go(e, 'till', 10);
      snd(e, 'charge', 0.8, 0.6);
      for (const h of e.holes.slice(0, 3)) {
        fx.art('hand', h.x, 0, h.z, LIME, 1.9, 0, deep(LIME));
        crumble(h.x, h.z, 1.6);
      }
      yield* wait(e, 0.6);
      for (const h of e.holes.slice(0, 2 + (count('husk') ? 0 : 1))) spawnFoe('husk', h.x, h.z, { minion: e.uid });
      // hands under your feet, one for every step
      for (let i = 0; i < 9; i++) {
        const p = e.target;
        const lead = i % 2 ? 0.45 : 0;
        spot(e, p.x + p.vx * lead, p.z + p.vz * lead, 1.6, {
          delay: 0.78,
          m: 0.8,
          f: (x, z) => {
            fx.art('hand', x, 0, z, LIME, 1.7, 0, deep(LIME), i % 2);
            crumble(x, z, 1.1);
            snd({ x, z }, 'slam', 0.4, 1.2);
          },
        });
        yield* wait(e, 0.26, () => turn(e, 3));
      }
      yield* wait(e, 0.6);
    },
  },
  {
    // it hides in its old shell and rolls. Hit the shell hard enough and it breaks around it
    n: 'backInside',
    w: 1.9,
    if: (e) => !e.shell.broken,

    *f(e) {
      const o = e.shell;
      const from = [e.x, e.z];
      go(e, 'fly', 12);
      snd(e, 'dash', 0.8, 0.8);
      e.free = true;
      yield* wait(e, 0.75, (k) => {
        e.x = from[0] + (o.x - from[0]) * k;
        e.z = from[1] + (o.z - from[1]) * k;
        e.hop = S(k * Math.PI) * 4;
        fx.circ(o.x, o.z, 2.6, RED, 0.9, k);
      });
      e.hop = 0;
      go(e, 'in', 40);
      e.inside = true;
      snd(e, 'door', 0.9, 1.3);
      crash(e, o.x, o.z, 2.6, { c: LIME });
      eachHero((p) => dist(e, p) < 2.9 && hurtHero(p, dmgOf(e, 1), e));
      const whole = e.hp;
      const need = e.maxHp * CRACK;
      let cracks = 0;
      const cracked = () => {
        const k = (whole - e.hp) / need;
        if (k > (cracks + 1) / 3 && cracks < 2) {
          cracks++;
          snd(e, 'slam', 0.6, 1.4);
          fx.art('rubble', e.x, 0.8, e.z, [0.5, 0.42, 0.5], 1.6, 0, SHADE);
        }
        return k >= 1;
      };
      for (let i = 0; i < 4; i++) {
        // it turns on the spot before it goes. That is when you can hit it
        const T = i ? 1.05 : 1.25;
        let k = 0;
        let a = aimAt(e);
        while (k < T) {
          k += e.dt;
          if (cracked()) return yield* shellBreaks(e);
          if (k < T * 0.72) a = angTo(a, aimAt(e), 5 * e.dt);
          o.yaw = e.yaw = a;
          o.roll += e.dt * (2 + (k / T) * 17);
          o.up = Math.abs(S(o.roll)) * 0.16;
          fx.line(e.x, e.z, a, 20, 1.9, RED, 0.95, Math.min(1, k / T));
          if (Math.random() < 0.3) crumble(e.x - S(a) * 1.4, e.z - K(a) * 1.4, 0.8);
          yield;
        }
        snd(e, 'dash', 0.9, 0.6);
        const hurt = new Set();
        let d = 0;
        while (d < 20) {
          const v = 19 * e.dt;
          d += v;
          const [x, z] = [e.x + S(a) * v, e.z + K(a) * v];
          if (G.arena.sdf(x, z) > -1.9) {
            snd(e, 'slam', 0.8, 0.8);
            fx.shake(0.4);
            break;
          }
          [e.x, e.z] = [o.x, o.z] = [x, z];
          o.roll += v / 1.5;
          o.up = Math.abs(S(o.roll)) * 0.2;
          if (Math.random() < 0.5) crumble(x - S(a) * 1.5, z - K(a) * 1.5, 1);
          eachHero((p) => {
            if (!hurt.has(p) && dist(e, p) < 2.3 && hurtHero(p, dmgOf(e, 1.2), e)) hurt.add(p);
          });
          if (cracked()) return yield* shellBreaks(e);
          yield;
        }
      }
      // out again, and it lands beside it
      o.roll = o.up = 0;
      e.inside = false;
      e.free = false;
      const q = mid();
      const b = angOf(q[0] - e.x, q[1] - e.z);
      go(e, 'fly', 30);
      snd(e, 'door', 0.8, 1.6);
      const at0 = [e.x, e.z];
      yield* wait(e, 0.5, (k) => {
        e.x = at0[0] + S(b) * 3.4 * k;
        e.z = at0[1] + K(b) * 3.4 * k;
        e.hop = S(k * Math.PI) * 2;
      });
      e.hop = 0;
      yield* wait(e, 0.5);
    },
  },
  again(MORCHEL, 'swoop', { w: 1.3 }),
  again(MORCHEL, 'spores', { w: 1.2 }),
];

boss('morchelRelit', {
  name: tr('bosses.morchelRelit.name'),
  title: tr('bosses.morchelRelit.title'),
  line: tr('bosses.morchelRelit.line'),
  place: 'hollow',
  hall: 'opened',
  hp: 2340,
  dmg: 20,
  sp: 5.2,
  r: 1.35,
  h: 5.2,
  scale: 1.2,
  soul: 0x9ae04a,
  view: { zoom: 1.2, pitch: 0.82 },
  thud: 0.35,
  stride: 0.9,
  stepT: 0.16,
  lift: 0.45,
  pose: (r, e, dt) => {
    morPose(r, e, dt);
    if (e.inside) r.sc('body', 0.01);
    placeShell(r, e);
  },
  ai: (e) => fight(e, EXHUMED, (o, t) => strafe(o, t, 3, 6)),
  moves: EXHUMED,

  init: (e) => {
    e.phase = 2; // its old attacks in the strength they had at the end
    e.holes = [];
    e.shell = { x: e.x, z: e.z, yaw: e.yaw, roll: 0, up: 0, open: 1, broken: 0 };
    for (let i = 0; i < 3; i++) {
      const p = G.arena.randomPoint(2.4, e, 6);
      openGrave(e, p.x, p.z);
    }
  },

  wake: (e, k) => {
    if (Math.random() < 0.35) {
      const a = Math.random() * TAU;
      crumble(e.x + S(a) * 2.2, e.z + K(a) * 2.2, 1.3);
    }
    if (!e.shell) return; // a friend's screen gets the shell from the host
    // it stands up in front of what it was
    e.shell.x = e.x - S(e.yaw) * 2.6 * k;
    e.shell.z = e.z - K(e.yaw) * 2.6 * k;
    e.shell.yaw = e.yaw;
  },

  tick: (e, dt) => {
    const o = e.shell;
    if (o.broken > 0 && !e.inside) {
      o.broken = Math.max(0, o.broken - dt);
      if (!o.broken) snd(o, 'door', 0.6, 1.5); // it closes again
    }
    o.open = damp(o.open, e.inside ? 0 : o.broken ? 1.25 : 0.4, 9, dt);
    for (const h of e.holes) {
      h.t += dt;
      const k = Math.min(1, h.t * 3);
      fx.show('hole', h.x, 0, h.z, SOIL, 1.4 * k, h.turn, 0, 0.88, SHADE);
      fx.lamp(h.x, 0.4, h.z, LIME, 3, 0.45);
    }
    if (e.ghost) return;
    if (e.inside) {
      const a = Math.random() * TAU;
      fx.lamp(e.x, 1.2, e.z, LIME, 6, 1.4);
      if (Math.random() < 0.3) fx.mote(e.x + S(a), 1 + Math.random(), e.z + K(a), LIME, 0.08, 0.9, 0.8);
      return;
    }
    const p = at(e, 'ab2', 0, 0, -0.2);
    fx.lamp(p[0], p[1], p[2], LIME, 7, 1.2);
    if (Math.random() < 0.12) fx.mote(p[0], p[1] - 0.4, p[2], LIME, 0.07, 1.4, -0.5);
  },
});

// ================================================================ GROTH, the Hill That Walks
const BILE = rgb(0xc9d44a); // what is inside of him
const MOSS = [0.24, 0.42, 0.16];
const MEAL = 0.035; // how much of his life one sporecap is worth
const TOADS = 4; // no more of them than this at a time
const REACH = 2.7; // how near a sporecap has to come to be eaten
const DOWN = 2.8; // seconds on his belly

/** the mouth across the belly: 0 shut, 1 as wide as it goes */
const maw = (r, k) => r.set('mU', -0.42 * k).set('mL', 0.5 * k);

const groPose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.pos('hips', S(w) * 0.14 * m, S(t * 1.4) * 0.04 - 0.08 - Math.abs(K(w)) * 0.12 * m, 0);
    r.set('hips', 0.06, S(w) * 0.14 * m, S(w) * 0.11 * m);
    r.set('belly', 0.03 + S(t * 1.4) * 0.03, 0, -S(w) * 0.07 * m);
    r.set('chest', 0.14 + S(t * 1.4 - 0.5) * 0.04, -S(w) * 0.12 * m);
    r.set('head', -0.18, S(t * 0.6) * 0.22, S(t * 0.9) * 0.06);
    r.set('jaw', 0.08 + Math.max(0, S(t * 0.8)) * 0.12);
    maw(r, 0.12 + Math.max(0, S(t * 1.4)) * 0.16);
    const bl = t % 4.1 < 0.14 ? 0.35 : 1;
    r.sc('eyL', bl);
    r.sc('eyR', bl);
    r.set('armL', 0.05 + S(w) * 0.45 * m, 0, 0.26 + S(t * 1.4) * 0.03);
    r.set('foreL', -0.35);
    r.set('armR', 0.05 - S(w) * 0.45 * m, 0, -0.26 - S(t * 1.4) * 0.03);
    r.set('foreR', -0.35);
    r.sc('tree', e.armed ? 0.01 : (e.grown ?? 1));
    r.sc('club', e.armed ? 1 : 0.01);
    if (e.armed) r.snap('club');
  },
  {
    wind: {
      hips: [0, -0.35, 0],
      belly: [-0.05, -0.3, 0],
      chest: [-0.05, -0.45, 0],
      head: [0, 0.7, 0],
      armR: [-1.2, 0, -1.35],
      foreR: [-0.5],
      armL: [-0.5, 0, 0.7],
    },
    hit: {
      $hips: [0, -0.2, 0.15],
      hips: [0.12, 0.4, 0],
      belly: [0.12, 0.3, 0],
      chest: [0.25, 0.45, 0],
      head: [-0.25, -0.5, 0],
      jaw: [0.5],
      armR: [-1.35, 0.75, 0.35],
      foreR: [-0.05],
      armL: [0.6, 0, 0.9],
    },
    wind2: {
      hips: [0, 0.35, 0],
      belly: [0, 0.3, 0],
      chest: [0, 0.5, 0],
      head: [0, -0.7, 0],
      armR: [-1.4, 1.0, 0.75],
      foreR: [-0.7],
      armL: [-0.4, 0, 0.5],
    },
    hit2: {
      $hips: [0, -0.2, 0.15],
      hips: [0.12, -0.4, 0],
      belly: [0.1, -0.3, 0],
      chest: [0.2, -0.45, 0],
      head: [-0.2, 0.5, 0],
      jaw: [0.5],
      armR: [-1.35, -0.3, -1.05],
      foreR: [-0.05],
      armL: [0.5, 0, 0.6],
    },
    up: {
      $hips: [0, 0.12, -0.1],
      hips: [-0.1],
      belly: [-0.15],
      chest: [-0.25],
      head: [0.1],
      jaw: [0.4],
      armL: [-2.7, 0, 0.3],
      foreL: [-0.4],
      armR: [-2.7, 0, -0.3],
      foreR: [-0.4],
    },
    slam: {
      $hips: [0, -0.55, 0.1],
      hips: [0.35],
      belly: [0.3],
      chest: [0.35],
      head: [-0.7],
      jaw: [0.5],
      armL: [-1.1, 0, 0.12],
      foreL: [-0.08],
      armR: [-1.1, 0, -0.12],
      foreR: [-0.08],
    },
    crouch: {
      $hips: [0, -0.65, 0],
      hips: [0.3],
      belly: [0.2],
      chest: [0.2],
      head: [-0.5],
      armL: [-0.5, 0, 0.4],
      armR: [-0.5, 0, -0.4],
    },
    // a hand goes over the shoulder
    reach: (r, e) => {
      r.set('belly', 0.1);
      r.set('chest', 0.3, 0.45, S(e.t * 23) * 0.03);
      r.set('head', -0.2, 0.5, 0);
      r.set('armR', -2.75, 0.35, 0.35);
      r.set('foreR', -1.5 + S(e.t * 19) * 0.06);
      r.set('armL', -0.5, 0, 0.5);
    },
    maw: (r, e) => {
      r.pos('hips', 0, -0.35, 0.1);
      r.set('hips', -0.2);
      r.set('belly', -0.18, S(e.t * 27) * 0.02);
      r.set('chest', -0.1);
      r.set('head', 0.3);
      maw(r, 1 + S(e.t * 30) * 0.05);
      r.set('armL', -0.5, 0, 1.15 + S(e.t * 3) * 0.06);
      r.set('foreL', -0.5);
      r.set('armR', -0.5, 0, -1.15 - S(e.t * 3) * 0.06);
      r.set('foreR', -0.5);
    },
    bite: (r) => {
      r.pos('hips', 0, -0.1, 0.5);
      r.set('hips', 0.12);
      r.set('belly', -0.12);
      r.set('chest', 0.3);
      maw(r, -0.1);
      r.set('armL', -1.0, -0.6, 0.3);
      r.set('foreL', -0.8);
      r.set('armR', -1.0, 0.6, -0.3);
      r.set('foreR', -0.8);
    },
    spit: (r, e) => {
      r.pos('hips', 0, 0, -0.1);
      r.set('belly', -0.2);
      r.set('chest', -0.3, 0, S(e.t * 31) * 0.03);
      r.set('head', -0.75);
      r.set('jaw', 0.95);
      maw(r, 0.3 + S(e.t * 24) * 0.3);
      r.set('armL', 0.1, 0, 0.8);
      r.set('armR', 0.1, 0, -0.8);
    },
    // on his toes, arms wide, and then he lets go
    tower: (r, e) => {
      r.pos('hips', 0, 0.3, -0.25);
      r.set('hips', -0.16);
      r.set('belly', -0.14);
      r.set('chest', -0.2, 0, S(e.t * 21) * 0.02);
      r.set('head', 0.35);
      r.set('jaw', 0.6);
      r.set('armL', -1.9, 0, 1.0);
      r.set('foreL', -0.2);
      r.set('armR', -1.9, 0, -1.0);
      r.set('foreR', -0.2);
    },
    flat: (r, e) => {
      r.pos('hips', 0, -0.75, 0.4);
      r.set('hips', 1.38);
      r.set('belly', 0.12 + S(e.t * 5) * 0.02);
      r.set('chest', -0.05);
      r.set('head', -0.9, S(e.t * 7) * 0.12, 0.15);
      r.set('jaw', 0.35);
      r.set('armL', -2.5, 0, 0.75 + S(e.t * 6) * 0.08);
      r.set('foreL', -0.2);
      r.set('armR', -2.5, 0, -0.75 - S(e.t * 6 + 1) * 0.08);
      r.set('foreR', -0.2);
    },
    // and nothing but his arms to get up with
    push: (r, e) => {
      r.pos('hips', 0, -0.6, 0.2);
      r.set('hips', 0.85);
      r.set('belly', 0.05);
      r.set('chest', -0.15, 0, S(e.t * 33) * 0.03);
      r.set('head', -0.8);
      r.set('armL', -0.85, 0, 0.35);
      r.set('foreL', -0.1);
      r.set('armR', -0.85, 0, -0.35);
      r.set('foreR', -0.1);
    },
    kneel: { $hips: [0, -0.7, 0], hips: [0.3], belly: [0.2], chest: [0.35], head: [0.2], jaw: [0] },
    rise: (r, e) => {
      r.pos('hips', 0, -0.7, 0.1);
      r.set('hips', 0.75);
      r.set('belly', 0.25);
      r.set('chest', 0.3, 0, S(e.t * 17) * 0.02);
      r.set('head', 0.1);
      maw(r, 0);
      r.set('armL', -1.0, 0, 0.4);
      r.set('foreL', -0.1);
      r.set('armR', -1.0, 0, -0.4);
      r.set('foreR', -0.1);
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.1, 0);
      r.set('hips', -0.12);
      r.set('belly', -0.15);
      r.set('chest', -0.25);
      r.set('head', -0.4, 0, S(e.t * 38) * 0.06);
      r.set('jaw', 1.0);
      maw(r, 0.9 + S(e.t * 35) * 0.12);
      r.set('armL', -0.7, 0, 1.3);
      r.set('foreL', -0.6);
      r.set('armR', -0.7, 0, -1.3);
      r.set('foreR', -0.6);
    },
    hurt: {
      belly: [-0.15],
      chest: [-0.25, 0.15, 0],
      head: [-0.4],
      jaw: [0.7],
      armL: [0.3, 0, 0.8],
      armR: [0.3, 0, -0.8],
    },
  },
);

/** gone down the second mouth, and it does him good */
function eat(e, o) {
  const gain = Math.min(e.maxHp * MEAL, e.maxHp - e.hp);
  killEnemy(o, 'net'); // nobody's kill
  e.hp += gain;
  if (gain > 1) fx.number(e.x, e.h * 0.8, e.z, Math.round(gain), BILE, 1.1);
  fx.art('splat', o.x, 0, o.z, PK, 1.8, 0, deep(PK));
  fx.show('closing', e.x, 1.6, e.z, BILE, 3, 0, 0.1, 1, MOSS);
  snd(e, 'pickup', 0.9, 0.5);
}

const capsOf = (e) => G.enemies.filter((o) => o.id === 'sporecap' && o.minion === e.uid && !o.dead);

/** the shock when something of his size comes down on x, z */
const thump = (e, x, z, r) => {
  crash(e, x, z, r, { c: BILE, stone: SOIL });
};

const HILL = [
  {
    // the last tree on his back. It is good for three swings, and a fourth
    n: 'uproot',
    w: 2.3,

    *f(e) {
      go(e, 'reach', 9);
      snd(e, 'charge', 0.8, 0.5);
      yield* wait(e, 0.65, () => turn(e));
      e.armed = true;
      snd(e, 'shatter', 1, 0.5);
      fx.art('rubble', e.x, 0, e.z, SOIL, 2.4, 0, SHADE);
      fx.shake(0.35);
      yield* approach(e, 6.5, 1.3, 1.6);
      const swing = { r: 8.4, half: 1.57, lunge: 7, rec: 0.12, snd: 'heavy', hue: WOOD, art: 'reap', tr: 5 };
      yield* strike(e, { ...swing, t: 0.9 });
      yield* strike(e, { ...swing, t: 0.68, wind: 'wind2', hit: 'hit2', dir: -1 });
      yield* strike(e, { ...swing, t: 0.68 });
      yield* strike(e, {
        shape: 'line',
        len: 11.5,
        w: 1.6,
        t: 0.95,
        m: 1.35,
        wind: 'up',
        hit: 'slam',
        rec: 0.1,
        snd: 'slam',
        noSlash: 1,
        fn: (s) => {
          thump(e, e.x + S(s.ang) * 7, e.z + K(s.ang) * 7, 3);
          root(e.x, e.z, 1.5, s.ang, 11.5);
        },
      });
      // it breaks, and another one will take its time to grow
      e.armed = false;
      e.grown = 0.01;
      const tip = at(e, 'club', 0, -0.5, 0);
      for (let i = 0; i < 3; i++) fx.art('rubble', tip[0] + rand(-1, 1), 0, tip[2] + rand(-1, 1), WOOD, 1.5, 0, SHADE);
      yield* wait(e, 0.9);
    },
  },
  {
    // everything in front of him goes in. Behind him there is no wind at all
    n: 'secondMouth',
    w: 2,

    *f(e) {
      const WIDE = 1.35;
      const T = 2.8;
      G.ui?.bark(e.def.name, tr('bosses.grothRelit.bark.mouth'));
      go(e, 'maw', 8);
      snd(e, 'charge', 1, 0.45);
      yield* wait(e, 0.7, (k) => {
        turn(e);
        fx.cone(e.x, e.z, 5.8, e.yaw, 1.1, RED, 0.8, k * 0.3);
      });
      snd(e, 'dash', 1, 0.35);
      yield* wait(e, T, (k) => {
        turn(e, 1);
        eachHero((p) => {
          const d = dist(e, p);
          if (d > 17 || d < 1.6 || Math.abs(angDiff(e.yaw, aimAt(e, 0, p))) > WIDE) return;
          const a = aimAt(e, 0, p) + Math.PI;
          const f = 36 + k * 12;
          p.kx += S(a) * f * e.dt;
          p.kz += K(a) * f * e.dt;
        });
        for (const o of capsOf(e)) {
          const a = angOf(e.x - o.x, e.z - o.z);
          o.x += S(a) * 6 * e.dt;
          o.z += K(a) * 6 * e.dt;
        }
        fx.cone(e.x, e.z, 5.8, e.yaw, 1.1, RED, 0.95, 0.3 + k * 0.7);
        for (let i = 0; i < 3; i++) {
          const f = (k * 3.6 + i / 3) % 1;
          const R = 15 - 12 * f;
          fx.show('shove', e.x + S(e.yaw), 0.4 + f, e.z + K(e.yaw), BILE, R, e.yaw, 0.12 + 0.1 * f, 0.8, MOSS);
        }
        if (Math.random() < 0.4) {
          const w = e.yaw + rand(-1, 1);
          const q = rand(5, 14);
          fx.art('puff', e.x + S(w) * q, 0.3, e.z + K(w) * q, SOIL, 0.6, 0, SHADE, false, 0.5);
        }
      });
      yield* strike(e, {
        r: 5.8,
        half: 1.1,
        t: 0.22,
        track: 0,
        wind: 'maw',
        hit: 'bite',
        lunge: 10,
        m: 1.6,
        rec: 1,
        snd: 'slam',
        hue: BILE,
        art: 'fang',
        fn: () => {
          fx.shake(0.7);
          fx.climax(e.x, e.z, 0.5);
        },
      });
    },
  },
  {
    // what he had in him. Some of it stays, and he wants it back
    n: 'toads',
    w: 1.8,

    *f(e) {
      go(e, 'crouch', 9);
      snd(e, 'charge', 0.8, 0.7);
      yield* wait(e, 0.5, () => turn(e));
      go(e, 'spit', 20);
      G.ui?.bark(e.def.name, tr('bosses.grothRelit.bark.toads'));
      let stay = TOADS - count('sporecap');
      for (let i = 0; i < 15; i++) {
        const p = e.target;
        const a = rand(TAU);
        const d = i % 3 ? rand(2, 8.5) : 0;
        const [x, z] = [p.x + p.vx * 0.3 + S(a) * d, p.z + p.vz * 0.3 + K(a) * d];
        lob(e, x, z, {
          t: 1.05,
          r: 1.75,
          y: e.h * 0.85,
          arc: 6,
          c: BILE,
          art: 'toad',
          size: 0.95,
          soft: true,
          fn: (h) => {
            fx.art('splat', h.x, 0, h.z, BILE, 1.7, 0, MOSS);
            if (i % 4 === 1 && stay-- > 0 && G.arena.sdf(h.x, h.z) < -0.8)
              spawnFoe('sporecap', h.x, h.z, { minion: e.uid });
          },
        });
        if (i % 3 === 0) snd(e, 'throw', 0.7, 0.55);
        yield* wait(e, 0.14, () => turn(e, 3));
      }
      yield* wait(e, 1.1);
    },
  },
  {
    // the shadow comes first, and it is as long as he is
    n: 'bellyDown',
    w: 2.1,

    *f(e) {
      const L = 11;
      const W = 3;
      yield* approach(e, 7.5, 1.4, 1.5);
      go(e, 'tower', 8);
      snd(e, 'roar', 0.8, 0.6);
      yield* wait(e, 1.25, (k) => {
        if (k < 0.48) turn(e, 4);
        fx.line(e.x, e.z, e.yaw, L, W, RED, 0.95, k);
        fx.shake(k * 0.12);
      });
      go(e, 'flat', 17);
      yield* wait(e, 0.17, () => fx.line(e.x, e.z, e.yaw, L, W, RED, 1, 1));
      const [s, c] = [S(e.yaw), K(e.yaw)];
      for (const d of [2.6, 6, 9.2]) thump(e, e.x + s * d, e.z + c * d, d === 6 ? 3.6 : 2.6);
      fx.climax(e.x + s * 6, e.z + c * 6, 1);
      fx.shake(1);
      fx.punch(1.6);
      eachHero((p) => inLine({ x: p.x, z: p.z, r: 0.3 }, e.x, e.z, e.yaw, L, W) && hurtHero(p, dmgOf(e, 1.6), e));
      // there he lies, all of him within reach
      e.limbs = [3, 5.6, 7.8].map((d) => ({ x: e.x + s * d, z: e.z + c * d, r: 1.5 }));
      e.vuln = DOWN;
      snd(e, 'hurt', 0.9, 0.5);
      yield* wait(e, 0.35, (k) => fx.ring(e.x + s * 5, e.z + c * 5, 4.5, RED, 0.4 + k * 0.5, 0.14));
      shockring(e.x + s * 5, e.z + c * 5, { r0: 4.5, r1: 16, v: 9.5, dmg: dmgOf(e, 0.8), from: e, c: BILE });
      yield* wait(e, DOWN - 0.35);
      go(e, 'push', 6);
      yield* wait(e, 0.65);
      e.limbs = null;
      go(e, null);
      yield* wait(e, 0.35);
    },
  },
  {
    // four steps, and where a foot will come down can be seen
    n: 'strides',
    w: 1.7,

    *f(e) {
      for (let i = 0; i < 4; i++) {
        const side = i % 2 ? -1 : 1;
        const last = i === 3;
        const R = last ? 3.9 : 2.9;
        const long = last ? 0.95 : i ? 0.62 : 0.75;
        const [x0, z0] = [e.x, e.z];
        let [x, z] = [x0, z0];
        go(e, last ? 'up' : 'crouch', 9);
        yield* wait(e, long, (k) => {
          // it stays where it is early enough to walk out of
          if (k < 0.28) {
            turn(e, 7);
            const d = clamp(dist(e), 2.2, 4.6);
            x = x0 + S(e.yaw) * d + K(e.yaw) * side * (last ? 0 : 0.9);
            z = z0 + K(e.yaw) * d - S(e.yaw) * side * (last ? 0 : 0.9);
            if (G.arena.sdf(x, z) > -1) [x, z] = [x0, z0];
          }
          fx.circ(x, z, R, RED, 0.95, k);
        });
        go(e, last ? 'slam' : null, 26);
        e.x += (x - e.x) * 0.55;
        e.z += (z - e.z) * 0.55;
        thump(e, x, z, R);
        eachHero((p) => hypot(p.x - x, p.z - z) < R + 0.25 && hurtHero(p, dmgOf(e, last ? 1.2 : 0.95), e));
        if (last) shockring(x, z, { r0: R, r1: 13, v: 9, dmg: dmgOf(e, 0.75), from: e, c: BILE });
        yield* wait(e, 0.12);
      }
      yield* wait(e, 0.8);
    },
  },
  again(GROTH, 'quake', { w: 1.1 }),
  again(GROTH, 'pods', { w: 1 }),
];

boss('grothRelit', {
  name: tr('bosses.grothRelit.name'),
  title: tr('bosses.grothRelit.title'),
  line: tr('bosses.grothRelit.line'),
  place: 'hollow',
  hall: 'eaten',
  hp: 2500,
  dmg: 21,
  sp: 3.4,
  r: 1.9,
  h: 7.2,
  scale: 1.5,
  soul: 0xd8e060,
  hue: 0x9ae04a,
  view: { zoom: 1.28, pitch: 0.8 },
  thud: 1.5,
  stride: 1.0,
  stepT: 0.36,
  lift: 0.45,
  pose: groPose,
  ai: (e) => fight(e, HILL),
  moves: HILL,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
    e.armed = false;
    e.grown = 1;
    add('sporecap', 2, e, 5);
  },

  wake: (e, k) => {
    // the forest comes off him in pieces
    if (Math.random() < 0.5) {
      const a = e.yaw + Math.PI + rand(-1.3, 1.3);
      const d = 1.5 + k * 3.5;
      fx.art(Math.random() < 0.4 ? 'thorns' : 'rubble', e.x + S(a) * d, 0, e.z + K(a) * d, Math.random() < 0.5 ? MOSS : SOIL, 1.6, 0, SHADE); // prettier-ignore
    }
  },

  tick: (e, dt) => {
    if (e.grown < 1) e.grown = Math.min(1, e.grown + dt / 7);
    if (e.inv > 1) return;
    for (const o of capsOf(e)) {
      o.age = (o.age || 0) + dt;
      if (o.age > 1.6 && hypot(o.x - e.x, o.z - e.z) < REACH) eat(e, o);
      else if (Math.random() < 0.08) fx.art('snuff', o.x, 1.7, o.z, BILE, 0.4, 0, MOSS);
    }
    const p = at(e, 'belly', 0, 0.05, 0.9);
    fx.lamp(p[0], p[1], p[2], PK, 6, 0.9);
    if (Math.random() < 0.1) fx.mote(e.x + rand(-1.5, 1.5), 4 + rand(2), e.z + rand(-1.5, 1.5), SOIL, 0.1, 1.2, -2.6);
  },
});

// ================================================================ EWALD, Who Lost Count
const SLOWEST = 0.92; // seconds from beat to beat
const QUICKEST = 0.44;
const RALLY = [0.92, 0.76, 0.6, 0.48, 0.42, 0.42]; // the beats of his rubato
const TIN = [0.62, 0.68, 0.74];
const HELD = 3.4; // seconds he stands in his last chord
const LANES = 2.7;

/** how long a beat is at this moment of his own time */
const beatLen = (e, at) => e.push || (SLOWEST + QUICKEST) / 2 + ((SLOWEST - QUICKEST) / 2) * S(at * 0.42);

/** seconds until he comes to his nth beat from now */
function until(e, n) {
  const STEP = 0.01;
  let t = 0;
  let left = n - (e.beat || 0);
  while (left > 0) {
    left -= STEP / beatLen(e, (e.clock || 0) + t);
    t += STEP;
  }
  return t;
}

/** what the organ and the two arms behind him do; the rest of him moves as it always has */
const ORGAN = {
  open: { fan: 1.25, lean: -0.1, up: 2.5, low: 0.35 },
  chord: { fan: 1.5, lean: -0.05, up: 2.95, low: 0.1 },
  shut: { fan: 0.3, lean: 0.2, up: 0.9, low: 1.1 },
  rest: { fan: 1, lean: -0.16, up: 2.1, low: 0.7 },
};
const STOPS = { conduct: 'open', organ: 'open', roar: 'chord', chord: 'chord', kneel: 'shut', hurt: 'shut' };

const relPose = (r, e, dt) => {
  ewaPose(r, e, dt);
  const own = e.stun > 0 ? 'hurt' : e.pn;
  const o = ORGAN[STOPS[own] || 'rest'];
  const beat = e.beat || 0;
  const b = Math.abs(S(beat * Math.PI)); // up between two beats, down on each
  for (const [q, s] of SIDES) {
    for (let i = 0; i < 4; i++) {
      const breath = S(e.t * 1.7 - i * 0.7) * 0.03;
      r.set('p' + q + i, o.lean - i * 0.05, 0, -s * ((0.13 + i * 0.31) * o.fan + breath));
    }
    r.set('tn' + q, 0, 0, S(e.t * 46 + s) * 0.012 * (1 + (own === 'chord' ? 3 : 0)));
    r.set('up' + q, -0.25, 0, s * (o.up - (own ? 0.2 : 0.35) * b));
    r.set('low' + q, -0.2, 0, s * (o.low - b * 0.75));
    r.set('ba' + q, -0.9 + b * 0.7);
  }
  if (own === 'chord' || own === 'organ') {
    r.pos('hips', 0, 0.35 + S(e.t * 2) * 0.05, 0);
    r.set('chest', -0.28, 0, S(e.t * 40) * 0.006);
    r.set('head', -0.3);
    for (const [q, s] of SIDES) {
      r.set('arm' + q, -2.5, 0, s * (own === 'chord' ? 0.55 : 1.1));
      r.set('fore' + q, -0.35);
      r.set('w' + q, -0.55);
    }
  }
  if (own === 'rise') {
    r.pos('hips', 0, 0.5 + S(e.t * 2) * 0.05, 0);
    r.set('chest', -0.4);
    r.set('head', 0.15 + S(e.t * 3) * 0.05);
    for (const [q, s] of SIDES) {
      r.set('arm' + q, 0.25, 0, s * 0.75);
      r.set('fore' + q, -0.4);
    }
  }
};

/** he remembers his last three strokes, where and how he made them */
const struck = (e) => (s) => {
  e.score = [...(e.score || []), { shape: s.shape, r: s.r, half: s.half, x: s.x, z: s.z, ang: s.ang }].slice(-3);
};

/** air out of the pipes */
function blow(e, c, n = 8) {
  for (let i = 0; i < n; i++) {
    const p = at(e, 'p' + (i % 2 ? 'L' : 'R') + (i >> 1), 0, [2.9, 2.45, 1.95, 1.45][i >> 1], 0);
    fx.show('ball', p[0], p[1] + 0.3, p[2], c, 0.4, 0, Math.random(), 1, deep(c));
    if (Math.random() < 0.4) fx.mote(p[0], p[1] + 0.3, p[2], c, 0.09, 0.8, 2.6);
  }
}

/** one lane of the hall sounds: a breath of light low over the floor, so that the next warning can be seen */
function sounding(h, c) {
  const [f, g] = [S(h.ang), K(h.ang)];
  const [x1, z1] = [h.x + f * h.len, h.z + g * h.len];
  zone({
    x: h.x,
    z: h.z,
    r: 0.1,
    dur: 0.42,
    every: 99,
    c,
    draw: (z, k, a) => fx.ray(FLOW.light, h.x, 0.5, h.z, x1, 0.5, z1, h.w * 0.75, c, deep(c), 0.8 * a),
  });
  for (let u = 3 + Math.random() * 3; u < h.len; u += 4.5) {
    fx.art('gush', h.x + f * u, 0, h.z + g * u, c, 1.5, 0, deep(c), Math.random() < 0.5);
  }
}

const TIMES = [
  {
    // it begins too slowly, and ends too fast
    n: 'rubato',
    w: 2.2,
    near: 7,

    *f(e) {
      yield* approach(e, 5.2, 2, 1.35);
      const n = RALLY.length;
      for (let i = 0; i < n; i++) {
        e.push = RALLY[i];
        const last = i === n - 1;
        const s = i % 2;
        yield* strike(e, {
          r: last ? 7 : 5.8,
          half: last ? 1.35 : 1.05,
          t: until(e, last ? 2 : 1),
          track: 0.6,
          tr: 7,
          wind: last ? 'windX' : s ? 'wind2' : 'wind',
          hit: last ? 'cross' : s ? 'hit2' : 'hit',
          dir: s ? -1 : 1,
          hue: s ? GO : AQ,
          lunge: 7 + i,
          rec: 0.05,
          m: last ? 1.2 : 0.9,
          snd: last ? 'heavy' : 'swing2',
          fn: struck(e),
        });
      }
      e.push = 0;
      yield* wait(e, 0.9);
    },
  },
  {
    // his shots stop in the air. Then they go on, one row to a beat
    n: 'fermata',
    w: 1.5,

    *f(e) {
      const ROWS = 3;
      const N = 7;
      const rows = [];
      go(e, 'conduct', 10);
      snd(e, 'charge', 0.5, 1.2);
      yield* wait(e, 0.5, () => turn(e));
      const a0 = rand(TAU);
      for (let v = 0; v < ROWS; v++) {
        const row = [];
        const c = v % 2 ? AQ : GO;
        for (let i = 0; i < N; i++) {
          const one = { on: true };
          one.q = shot(e, {
            ang: a0 + ((i + v / ROWS) / N) * TAU,
            sp: 12 - v * 2.6,
            life: 12,
            minSp: 0,
            c,
            size: 0.5,
            snd: i ? 'blip' : 'fire',
            onEnd: () => (one.on = false),
          });
          row.push(one);
        }
        rows.push(row);
        yield* wait(e, 0.24, () => turn(e, 4));
      }
      const each = (row, f) => row.forEach((o) => o.on && f(o.q));
      yield* wait(e, 0.45);
      go(e, 'chord', 20);
      snd(e, 'bell', 0.8, 0.7);
      yield* wait(e, Math.max(0.5, until(e, 1)), () => {
        for (const row of rows) each(row, (q) => (q.sp = damp(q.sp, 0, 12, e.dt)));
      });
      for (const row of rows) {
        const T = Math.max(0.6, until(e, 1));
        yield* wait(e, T, (k) => {
          for (const o of rows) if (o !== row) each(o, (q) => (q.held !== e.uid ? (q.sp = 0) : 0));
          each(row, (q) => {
            q.sp = 0;
            if (k < 0.72) q.ang = angOf(e.target.x - q.x, e.target.z - q.z);
            fx.line(q.x, q.z, q.ang, 11, 0.32, RED, 0.8, k);
          });
        });
        go(e, 'cross', 30);
        snd(e, 'arrow', 0.7, 0.8);
        each(row, (q) => {
          q.held = e.uid;
          q.sp = 15;
          q.life = 1.7;
        });
        yield* wait(e, 0.1);
        go(e, 'chord', 14);
      }
      yield* wait(e, 0.9);
    },
  },
  {
    // every other lane of the hall, and then the others
    n: 'fullOrgan',
    w: 1.6,

    *f(e) {
      go(e, 'organ', 9);
      snd(e, 'charge', 0.8, 0.6);
      G.ui?.bark(e.def.name, tr('bosses.ewaldRelit.bark.organ'));
      yield* wait(e, 0.5, () => turn(e, 6));
      const a = e.yaw;
      const WARN = 1;
      const from = Math.max(2, Math.ceil(2 - (e.beat || 0)));
      for (let v = 0; v < 4; v++) {
        const c = v % 2 ? AQ : GO;
        const falls = until(e, from + v * 2 - (v > 1 ? v - 1 : 0));
        for (let j = -4; j <= 4; j++) {
          if ((j + v) & 1) continue;
          const x = e.x + K(a) * j * LANES - S(a) * 17;
          const z = e.z - S(a) * j * LANES - K(a) * 17;
          hazard({
            shape: 'line',
            x,
            z,
            ang: a,
            len: 34,
            w: LANES * 0.42,
            wait: Math.max(0, falls - WARN),
            delay: Math.min(WARN, falls),
            dmg: dmgOf(e),
            from: e,
            fn: (h) => {
              sounding(h, c);
              if (j > 1 || j < -1) return;
              snd(e, 'boom', 0.5, 0.7 + v * 0.12);
              fx.shake(0.25);
              blow(e, c);
            },
          });
        }
      }
      yield* wait(e, until(e, from + 4) + 0.7);
    },
  },
  {
    // the last three strokes once more, from the end to the beginning
    n: 'daCapo',
    w: 1.5,
    if: (e) => e.score?.length === 3,

    *f(e) {
      const l = [...e.score].reverse();
      e.score = [];
      go(e, 'conduct', 12);
      G.ui?.bark(e.def.name, tr('bosses.ewaldRelit.bark.again'));
      snd(e, 'bell', 0.9, 1.3);
      yield* wait(e, until(e, 1) + 0.25, (k) => {
        l.forEach((s, i) => {
          const R = s.r * 0.5;
          fx.show('orb', s.x + S(s.ang) * R, 1.4, s.z + K(s.ang) * R, i % 2 ? GO : AQ, 0.7 * k, 0, e.t, 0.9, deep(AQ));
          fx.cone(s.x, s.z, s.r * 1.2, s.ang, s.half, RED, 0.3, 0);
        });
      });
      for (const [i, s] of l.entries()) {
        yield* blink(e, s.x, s.z, 0.12);
        e.yaw = s.ang;
        yield* strike(e, {
          r: s.r * 1.2,
          half: s.half,
          t: Math.max(0.55, until(e, 1)),
          track: 0,
          wind: i % 2 ? 'wind' : 'wind2',
          hit: i % 2 ? 'hit' : 'hit2',
          dir: i % 2 ? 1 : -1,
          hue: i % 2 ? GO : AQ,
          rec: 0.06,
          m: 1.1,
          snd: 'heavy',
        });
      }
      // and one more that was never written down
      yield* rush(e, { t: 0.78, len: 13, v: 28, w: 0.95, stop: 3, wind: 'aim', run: 'stab', rec: 0.15, m: 1.1 });
      yield* wait(e, 0.7);
    },
  },
  {
    // his opening: the last chord. He holds it far too long
    n: 'chord',
    w: 9,
    if: (e) => (e.played || 0) >= 4,

    *f(e) {
      e.played = 0;
      go(e, 'up', 9);
      e.push = 0.62;
      snd(e, 'charge', 0.9, 0.6);
      for (let i = 0; i < 3; i++) {
        yield* wait(e, i ? until(e, 1) : until(e, 2), (k) => {
          turn(e, 3);
          fx.circ(e.x, e.z, 2.6, RED, 0.95, k);
        });
        go(e, 'chord', 26);
        snd(e, 'nova', 0.6, 0.6 + i * 0.15);
        const c = i % 2 ? AQ : GO;
        blow(e, c);
        fx.shake(0.35);
        const gap = { ang: aimAt(e) + rand(-0.9, 0.9), half: 0.5 };
        shockring(e.x, e.z, { r0: 1.2, r1: 16, v: 9.5, dmg: dmgOf(e, 0.9), from: e, c, gap });
      }
      G.ui?.bark(e.def.name, tr('bosses.ewaldRelit.bark.hold'));
      e.vuln = HELD;
      yield* wait(e, HELD);
      go(e, 'kneel', 7);
      e.push = 0;
      yield* wait(e, 0.5);
    },
  },
  again(EWALD, 'undertow', { w: 1.3 }),
  again(EWALD, 'crossing', { w: 1.1 }),
].map((m) => ({
  ...m,
  *f(e) {
    e.played = (e.played || 0) + 1;
    yield* m.f(e);
  },
}));

/** the ring at his feet: it closes on the beat, blue when he drags and gold when he runs */
function keepTime(e, dt) {
  e.clock += dt;
  const len = beatLen(e, e.clock);
  e.beat += dt / len;
  const q = clamp((SLOWEST - len) / (SLOWEST - QUICKEST), 0, 1);
  const c = AQ.map((v, i) => v + (GO[i] - v) * q);
  fx.ring(e.x, e.z, 4.4 - 2.4 * e.beat, c, 0.25 + e.beat * 0.55, 0.07);
  fx.ring(e.x, e.z, 2, c, 0.5, 0.06);
  if (e.beat < 1) return;
  e.beat -= 1;
  fx.wave(e.x, e.z, 2.6, c, 0.22);
  snd(e, 'blip', 0.22, 0.6 + q * 0.5);
}

boss('ewaldRelit', {
  name: tr('bosses.ewaldRelit.name'),
  title: tr('bosses.ewaldRelit.title'),
  line: tr('bosses.ewaldRelit.line'),
  place: 'chapel',
  hall: 'pipes',
  hp: 1980,
  dmg: 19,
  sp: 4.1,
  r: 1.15,
  h: 6.8,
  top: 8.4,
  scale: 1.2,
  soul: 0xffc850,
  swing: 'cut',
  view: { zoom: 1.2, pitch: 0.8 },
  pose: relPose,
  ai: (e) => fight(e, TIMES),
  moves: TIMES,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
    Object.assign(e, { beat: 0, clock: 0, push: 0, played: 0, score: [] });
  },

  wake: (e, k) => {
    // the pipes come through the cope one after another
    if (Math.random() < 0.35) {
      const p = at(e, (Math.random() < 0.5 ? 'pL' : 'pR') + Math.floor(k * 3.99), 0, 1.2, 0);
      fx.art('puff', p[0], p[1], p[2], TIN, 1.1, 0, SOOT, Math.random() < 0.5, 0.8);
    }
  },

  tick: (e) => {
    if (e.inv <= 1) keepTime(e, e.dt);
    for (const [n, c] of [
      ['wL', GO],
      ['wR', AQ],
    ]) {
      const p = at(e, n, 0, 0, 2.2);
      fx.lamp(p[0], p[1], p[2], c, 6, 1);
    }
    if (e.pn === 'chord' && e.vuln > 0) blow(e, Math.random() < 0.5 ? GO : AQ, 4);
  },
});

// ================================================================ HESK, the Hunted
const WILD = rgb(0x4dffcf);
const LEAF = [0.3, 0.44, 0.24];
const MIST = [0.26, 0.35, 0.33];
const MIST2 = [0.05, 0.1, 0.1];
const HORN = rgb(0xe6d8b4);
const HORN2 = [0.16, 0.1, 0.05];
const MOON = rgb(0xd6fff0);
const CAUGHT = 3.4; // seconds his antlers hang in the thorns
const UNSEEN = new Set([undefined, null, 'run', 'stalk']); // poses in which the mist closes over him

const racks = (r, f, m, b) => r.set('rackF', f).set('rackM', m).set('rackB', b);
const split = (r, k) => r.set('skL', 0, k * 0.6, k * 0.12).set('skR', 0, -k * 0.6, -k * 0.12);

const hunPose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.pos('body', 0, S(t * 1.9) * 0.04 - 0.12 + S(w * 2) * 0.12 * m, 0);
    r.set('body', 0.05 + S(w * 2 + 0.8) * 0.09 * m);
    r.set('fore', S(w * 2) * 0.12 * m, S(t * 0.7) * 0.07);
    r.set('rear', -S(w * 2) * 0.12 * m, -S(t * 0.7) * 0.07);
    r.set('neck', 0.22 - m * 0.12, S(t * 0.7) * 0.16);
    r.set('head', 0.12, S(t * 0.9) * 0.14, S(t * 0.6) * 0.09);
    r.set('jaw', 0.12 + Math.max(0, S(t * 1.9)) * 0.08);
    split(r, 0.04 + Math.max(0, S(t * 1.9)) * 0.05);
    racks(r, S(t * 1.9) * 0.03, S(t * 1.9 - 0.4) * 0.03, S(t * 1.9 - 0.8) * 0.04);
  },
  {
    run: (r, e) => {
      const g = e.walk * 1.5;
      r.pos('body', 0, -0.25 + S(g) * 0.16, 0);
      r.set('body', 0.05 + S(g + 0.9) * 0.14);
      r.set('fore', S(g) * 0.16);
      r.set('rear', -S(g) * 0.16);
      r.set('neck', 0.05);
      r.set('head', -0.05);
      racks(r, -0.25, -0.3, -0.3);
    },
    crouch: {
      $body: [0, -0.62, -0.3],
      body: [-0.08],
      neck: [0.45],
      head: [-0.35],
      jaw: [0.35],
      rackF: [-0.2],
      rackM: [-0.2],
      rackB: [-0.2],
      skL: [0, 0.25, 0],
      skR: [0, -0.25, 0],
    },
    air: {
      $body: [0, 0.3, 0],
      body: [-0.4],
      fore: [-0.2],
      rear: [0.35],
      neck: [-0.2],
      head: [-0.1],
      jaw: [0.9],
      skL: [0, 0.6, 0.1],
      skR: [0, -0.6, -0.1],
      rackF: [-0.45],
      rackM: [-0.45],
      rackB: [-0.4],
    },
    slam: {
      $body: [0, -0.7, 0.2],
      body: [0.12],
      neck: [0.5],
      head: [-0.2],
      jaw: [0.7],
      skL: [0, 0.5, 0.1],
      skR: [0, -0.5, -0.1],
    },
    // antlers down, everything behind them
    low: {
      $body: [0, -0.5, -0.35],
      body: [0.1],
      fore: [0.12],
      neck: [0.72],
      head: [0.5],
      rackF: [0.3],
      rackM: [0.12],
    },
    gallop: (r, e) => {
      const g = e.t * 17;
      r.pos('body', 0, -0.35 + S(g) * 0.12, 0);
      r.set('body', 0.08 + S(g + 1) * 0.1);
      r.set('fore', S(g) * 0.13);
      r.set('rear', -S(g) * 0.13);
      r.set('neck', 0.62);
      r.set('head', 0.42);
      r.set('jaw', 0.5);
      racks(r, 0.25, 0.05, -0.1);
    },
    caught: (r, e) => {
      const g = e.t;
      r.pos('body', S(g * 17) * 0.12, -0.35 + S(g * 13) * 0.08, -0.25 + S(g * 7) * 0.2);
      r.set('body', 0.1, S(g * 11) * 0.16, S(g * 9) * 0.1);
      r.set('rear', 0, -S(g * 11) * 0.3);
      r.set('neck', 0.6, S(g * 15) * 0.25);
      r.set('head', 0.35, S(g * 19) * 0.2, S(g * 14) * 0.25);
      r.set('jaw', 0.6 + S(g * 21) * 0.3);
      split(r, 0.5 + S(g * 12) * 0.3);
    },
    // the whole back stands up
    bristle: (r, e) => {
      const q = S(e.t * 33) * 0.05;
      r.pos('body', 0, -0.4, 0);
      r.set('body', 0.05, 0, q);
      r.set('neck', 0.5);
      r.set('head', 0.4, 0, q * 2);
      racks(r, 0.55 + q, 0.6 - q, 0.65 + q);
    },
    shake: (r, e) => {
      const q = S(e.t * 46);
      r.pos('body', 0, 0.05, 0);
      r.set('body', 0, 0, q * 0.2);
      r.set('fore', 0, 0, -q * 0.12);
      r.set('neck', 0.1, q * 0.3);
      r.set('head', 0, q * 0.4, q * 0.3);
      r.set('jaw', 0.7);
      racks(r, 0.2 + q * 0.2, 0.1 - q * 0.2, 0.1 + q * 0.2);
    },
    howl: (r, e) => {
      r.pos('body', 0, 0.1, -0.2);
      r.set('body', -0.42);
      r.set('rear', 0.25);
      r.set('neck', -0.65);
      r.set('head', -0.45, 0, S(e.t * 30) * 0.04);
      r.set('jaw', 0.85);
      split(r, 0.35);
      racks(r, -0.3, -0.3, -0.25);
    },
    up: { $body: [0, 0.05, -0.3], body: [-0.42], rear: [0.25], neck: [-0.15], head: [-0.1], jaw: [0.6] },
    kneel: { $body: [0, -1.05, 0], body: [0.08], neck: [0.75], head: [0.3], rackF: [-0.2], rackM: [-0.2] },
    rise: { $body: [0, -0.6, 0], body: [0.02], neck: [0.7], head: [0.2], jaw: [0.2] },
    roar: (r, e) => {
      r.pos('body', 0, 0.05, -0.1);
      r.set('body', -0.22);
      r.set('neck', -0.2, 0, S(e.t * 34) * 0.05);
      r.set('head', -0.2, 0, S(e.t * 38) * 0.06);
      r.set('jaw', 1.05);
      split(r, 1.15);
      racks(r, 0.4, 0.45, 0.45);
    },
    hurt: { $body: [0, -0.4, 0], body: [0, 0.1, 0.12], neck: [0.3, 0.3, 0], jaw: [0.8] },
  },
);

/** how far somebody gets from here in this direction before the thorns begin */
function toThorns(x, z, a) {
  let d = 2;
  while (d < 32 && G.arena.sdf(x + S(a) * d, z + K(a) * d) < -1.7) d += 0.4;
  return d;
}

/** round and round you, as fast as he can and always out of reach */
const circleRound = (e, way, r, sp) => {
  const p = e.target;
  const [x, z] = mid();
  const a = angOf(e.x - p.x, e.z - p.z) + way * 0.5;
  let [X, Z] = [p.x + S(a) * r, p.z + K(a) * r];
  const d = hypot(X - x, Z - z);
  if (d > 11) [X, Z] = [x + ((X - x) / d) * 11, z + ((Z - z) / d) * 11];
  const to = angOf(X - e.x, Z - e.z);
  e.yaw = angTo(e.yaw, to, 7 * e.dt);
  move(e, e.yaw, sp);
};

/** between two attacks he is in the mist */
function* lurk(e, t) {
  const way = rand() < 0.5 ? 1 : -1;
  go(e, 'run', 10);
  let k = 0;
  while (k < t + 0.5) {
    k += e.dt;
    circleRound(e, way, 7.5, 7.5);
    yield;
  }
  go(e, 'stalk', 9);
  yield* wait(e, 0.25, () => turn(e, 9));
}

const HUNTED = [
  {
    // he runs round you in the mist, and then he is on top of you
    n: 'circling',
    w: 2,

    *f(e) {
      for (let v = 0; v < 2; v++) {
        const way = rand() < 0.5 ? 1 : -1;
        const T = v ? rand(0.6, 1.1) : rand(1.3, 2.2);
        go(e, 'run', 12);
        snd(e, 'wave', 0.4, 0.7);
        yield* wait(e, T, () => circleRound(e, way, 8, 11));
        snd(e, 'roar', 0.4, 1.7);
        yield* leap(e, { r: 2.6, h: 3.4, t0: 0.42, t: 1.05, f: 4.5, c: WILD, rec: 0.35, m: 1.15 });
      }
      yield* wait(e, 0.75);
    },
  },
  {
    // antlers down. He turns once, and the second time he does not stop before the thorns do it for him
    n: 'gore',
    w: 2.2,

    *f(e) {
      const run = { v: 25, w: 1.45, wind: 'low', run: 'gallop', m: 1.2, track: 0.6, draw: tracks };
      yield* rush(e, { ...run, t: 0.85, len: 17, stop: 4.5, rec: 0.05 });
      if (inThorns(e)) return void (yield* hangFast(e));
      snd(e, 'roar', 0.4, 1.5);
      yield* rush(e, { ...run, t: 0.62, len: 32, v: 28, rec: 0, tr: 10 });
      if (inThorns(e)) yield* hangFast(e);
      else yield* wait(e, 0.8);
    },
  },
  {
    // what has grown on his back comes off as splinters, three times, and never twice the same way
    n: 'shake',
    w: 1.6,

    *f(e) {
      const N = 10;
      const a0 = rand(TAU);
      const NEAR = 2.9;
      for (let v = 0; v < 3; v++) {
        const a = a0 + ((v % 2) * TAU) / N / 2;
        go(e, 'bristle', 12);
        snd(e, 'charge', 0.4, 1.2 + v * 0.1);
        yield* wait(e, v ? 0.62 : 0.85, (k) => {
          fx.circ(e.x, e.z, NEAR, RED, 0.95, k);
          for (let i = 0; i < N; i++) {
            const w = a + (i / N) * TAU;
            fx.line(e.x + S(w) * NEAR, e.z + K(w) * NEAR, w, 7, 0.22, RED, 0.8, k);
          }
        });
        go(e, 'shake', 40);
        snd(e, 'shatter', 0.7, 0.8);
        fx.shake(0.3);
        fx.art('rubble', e.x, 0.4, e.z, HORN, 1.7, 0, HORN2, v % 2);
        eachHero((p) => dist(e, p) < NEAR + 0.2 && hurtHero(p, dmgOf(e, 1), e));
        for (let i = 0; i < N; i++) {
          shot(e, {
            ang: a + (i / N) * TAU,
            sp: 13,
            life: 1.5,
            c: HORN,
            size: 0.62,
            art: 'shard',
            snd: i ? 'blip' : 'arrow',
          });
        }
        yield* wait(e, 0.22);
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // the mist opens. In the light he runs four lines, in the order in which they were drawn. At the end of each the
    // thorns swallow him, and he comes out of them somewhere else
    n: 'moonlit',
    w: 1.5,

    *f(e) {
      e.clear = true;
      go(e, 'howl', 9);
      snd(e, 'roar', 0.9, 1.35);
      G.ui?.bark(e.def.name, tr('bosses.heskRelit.bark.moon'));
      yield* wait(e, 0.75);
      const V = 38;
      const GAP = 0.42;
      const runs = [];
      const way = rand() < 0.5 ? 1 : -1;
      let t = 0;
      const plan = () => {
        const p = e.target;
        let a = angOf(p.x - e.x, p.z - e.z);
        let [x, z] = [e.x, e.z];
        if (runs.length) {
          a = runs[runs.length - 1].a + way * rand(1.75, 2.3);
          const back = toThorns(p.x, p.z, a + Math.PI);
          [x, z] = [p.x - S(a) * back, p.z - K(a) * back];
        }
        const len = toThorns(x, z, a);
        const last = runs[runs.length - 1];
        const from = last ? last.from + last.len / V + 0.24 : 1.15;
        runs.push({ x, z, a, len, seen: t, from: Math.max(from, t + 0.8) });
        snd(e, 'blip', 0.6, 0.8 + runs.length * 0.2);
      };
      const light = (q, k) => {
        fx.line(q.x, q.z, q.a, q.len, 1.35, RED, 0.95, k);
        const g = q.len * 0.5;
        fx.ray(FLOW.light, q.x, 0.06, q.z, q.x + S(q.a) * q.len, 0.06, q.z + K(q.a) * q.len, 0.05, MOON, MIST2, 0.5);
        fx.pool(q.x + S(q.a) * g, q.z + K(q.a) * g, 4, MOON, 0.1);
      };
      e.free = true;
      let i = 0;
      let bitten = false;
      while (i < 4) {
        t += e.dt;
        if (runs.length < 4 && t >= runs.length * GAP) plan();
        for (let j = i; j < runs.length; j++)
          light(runs[j], clamp((t - runs[j].seen) / (runs[j].from - runs[j].seen), 0, 1));
        const q = runs[i];
        const d = (t - q.from) * V;
        if (d < 0) {
          e.yaw = angTo(e.yaw, q.a, 16 * e.dt);
          if (e.pn !== 'low') go(e, 'low', 18);
        } else {
          if (e.pn !== 'gallop') {
            go(e, 'gallop', 40);
            snd(e, 'dash', 0.9, 0.7);
          }
          e.yaw = q.a;
          const s = Math.min(d, q.len);
          [e.x, e.z] = [q.x + S(q.a) * s, q.z + K(q.a) * s];
          tracks(e);
          if (!bitten) bitten = eachHero((p) => dist(e, p) < 1.95 && hurtHero(p, dmgOf(e, 1.15), e));
          if (d >= q.len) {
            i++;
            bitten = false;
            go(e, 'low', 18);
            snd(e, 'slam', 0.5, 1.2);
            fx.art('brier', e.x, 0, e.z, WILD, 1.8, rand(TAU), deep(WILD));
            if (i < 4) {
              vanish(e);
              [e.x, e.z, e.yaw] = [runs[i].x, runs[i].z, runs[i].a];
              vanish(e);
            }
          }
        }
        yield;
      }
      e.free = false;
      go(e, 'crouch', 9);
      yield* wait(e, 1.15);
      e.clear = false;
    },
  },
  again(HESK, 'roots', { w: 1.1 }),
  again(HESK, 'garden', { w: 0.9 }),
];

const inThorns = (e) => G.arena.sdf(e.x + S(e.yaw) * 1.6, e.z + K(e.yaw) * 1.6) > -0.8;

/** grass and earth that he tears up as he runs */
function tracks(e) {
  if (Math.random() < 0.4) fx.art('puff', e.x, 0.1, e.z, MIST, 0.9, 0, MIST2, Math.random() < 0.5, 0.8);
  if (Math.random() < 0.3) fx.art('rubble', e.x, 0, e.z, SOIL, 0.8, 0, SHADE, Math.random() < 0.5);
}

/** his opening: the antlers are in the thorns, and the thorns were his */
function* hangFast(e) {
  snd(e, 'slam', 0.9, 0.7);
  snd(e, 'block', 0.8, 0.6);
  fx.shake(0.6);
  const [x, z] = [e.x + S(e.yaw) * 2.4, e.z + K(e.yaw) * 2.4];
  root(x, z, 2);
  root(x + K(e.yaw) * 1.3, z - S(e.yaw) * 1.3, 1.4);
  root(x - K(e.yaw) * 1.3, z + S(e.yaw) * 1.3, 1.4);
  G.ui?.bark(e.def.name, tr('bosses.heskRelit.bark.caught'));
  go(e, 'caught', 12);
  e.vuln = CAUGHT;
  let next = 0;
  yield* wait(e, CAUGHT, () => {
    if ((next -= e.dt) > 0) return;
    next = 0.45;
    fx.art('thorns', x + rand(-0.8, 0.8), 0, z + rand(-0.8, 0.8), LEAF, 1.3, 0, MIST2, rand() < 0.5);
    snd(e, 'hit1', 0.35, 0.7);
  });
  go(e, 'up', 18);
  snd(e, 'shatter', 0.7, 0.8);
  fx.art('rubble', x, 0.3, z, HORN, 1.6, 0, HORN2);
  yield* wait(e, 0.45);
}

boss('heskRelit', {
  name: tr('bosses.heskRelit.name'),
  title: tr('bosses.heskRelit.title'),
  line: tr('bosses.heskRelit.line'),
  place: 'briar',
  hall: 'mist',
  hp: 2500,
  dmg: 20,
  sp: 5.2,
  r: 1.3,
  h: 3.8,
  scale: 1.32,
  soul: 0x4dffcf,
  view: { zoom: 1.2, pitch: 0.82 },
  thud: 0.35,
  stride: 1.5,
  stepT: 0.2,
  lift: 0.45,
  pose: hunPose,
  ai: (e) => fight(e, HUNTED, lurk),
  moves: HUNTED,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
  },

  wake: (e, k) => {
    // the horse's hide comes off, and the mist comes in
    if (Math.random() > 0.55) return;
    const a = Math.random() * TAU;
    const d = 1.2 + k * 4;
    fx.art('puff', e.x + S(a) * d, 0.1, e.z + K(a) * d, MIST, 1.7, 0, MIST2, a > 3, 1);
  },

  tick: (e, dt) => {
    const awake = e.inv <= 1;
    const gone = awake && !e.clear && !(e.vuln > 0) && !(e.stun > 0) && UNSEEN.has(e.pn);
    e.veil = damp(e.veil || 0, gone ? 0.84 : 0, gone ? 5 : 12, dt);
    e.fadeV = e.veil;
    // what one still sees of him
    for (const n of ['skL', 'skR']) {
      const q = at(e, n, n === 'skL' ? 0.27 : -0.27, 0.05, 0.36);
      fx.glow(q[0], q[1], q[2], 0.3 + e.veil * 0.28, WILD, 0.6 + e.veil);
    }
    const c = at(e, 'core');
    fx.lamp(c[0], c[1], c[2], WILD, 6, 1.3 - e.veil);
    if (e.veil < 0.3 || !(hypot(e.mvx, e.mvz) > 2)) return;
    e.grass = (e.grass || 0) - dt;
    if (e.grass > 0) return;
    e.grass = 0.11;
    const s = rand() < 0.5 ? 1 : -1;
    const [x, z] = [e.x + K(e.yaw) * s * 0.7, e.z - S(e.yaw) * s * 0.7];
    fx.art('thorns', x, 0, z, LEAF, 0.75, 0, MIST2, s > 0, 0.7);
    fx.art('puff', x, 0.1, z, MIST, 0.8, 0, MIST2, s < 0, 0.8);
  },
});
