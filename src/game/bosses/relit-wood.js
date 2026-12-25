// The Sunken Wood when it gets up again. Harrow: nothing but the ember is left of him, and he is quick now. Wherever he
// has been, his shape stays behind in ash, and bursts.
import { go } from '../foes/poses.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { TAU, angOf, rand } from '../../core/utils.js';
import { RED, dmgOf, snd, strike, rush, shockring, blink } from '../foes/attacks.js';
import { dist, turn, wait } from '../foes/steering.js';
import { FI, again, at, boss, crash, fight, mid, poser } from './kit.js';
import { burst, deep, ground } from './ink.js';
import { HARROW } from './wood2.js';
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
