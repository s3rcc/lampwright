// The Tidal Abyss when it gets up again. Orrhal: the Sun has torn itself out of his ribs and floats over the hall. Only
// its light keeps the water off, it does not stay where it is, and he goes where it goes.
import { go } from '../foes/poses.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { zone } from '../combat/hazards.js';
import { eachHero } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { TAU, angOf, clamp, damp, hypot, rand } from '../../core/utils.js';
import { RED, dmgOf, snd, shockring, blink } from '../foes/attacks.js';
import { turn, wait } from '../foes/steering.js';
import { AQ, GO, again, boss, crash, fight, mid, poser, spot, spray } from './kit.js';
import { FLOW, deep, fall } from './ink.js';
import { ORR } from './abyss.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;

// ================================================================ ORRHAL, the Tide Itself
const pose = poser(
  (r, e) => {
    const { t, moveAmt: m } = e;
    r.pos('hips', S(t * 0.9) * 0.1, S(t * 1.3) * 0.14, 0);
    r.set('hips', m * 0.12, 0, S(t * 0.9) * 0.05);
    r.set('spine', 0.05 + m * 0.12, S(t * 0.6) * 0.08, -S(t * 0.9) * 0.05);
    r.set('chest', 0.05 + S(t * 1.3 - 0.5) * 0.04);
    r.set('head', 0.1, S(t * 0.5) * 0.16);
    ['g1', 'g2', 'g3'].forEach((b, i) => {
      r.set(b, S(t * 1.1 + i) * 0.05, -((t * (1.5 - i * 0.3)) % TAU), 0);
      r.snap(b);
    });
    r.set('v1', -0.05 + S(t * 0.8) * 0.05);
    r.set('v2', S(t * 0.8 - 0.6) * 0.07);
    r.set('v3', S(t * 0.8 - 1.2) * 0.1);
    r.set('v4', S(t * 0.8 - 1.8) * 0.14);
    r.set('armR', -0.5, 0, -0.35);
    r.set('foreR', -0.8);
    r.set('wpn', 0.3);
    r.set('armL', -0.15, 0, 0.45);
    r.set('foreL', -0.55 + S(t * 1.1) * 0.1);
  },
  {
    wind: {
      spine: [-0.08, -0.4, 0],
      chest: [-0.05, -0.45, 0],
      head: [0, 0.6, 0],
      armR: [-1.8, 0, -0.9],
      foreR: [-1],
    },
    hit: {
      spine: [0.2, 0.4, 0],
      chest: [0.2, 0.45, 0],
      head: [0, -0.5, 0],
      armR: [-1.4, 0.5, 0.35],
      foreR: [-0.1],
      wpn: [0],
      armL: [0.4, 0, 0.8],
    },
    wind2: {
      spine: [0, 0.45, 0],
      chest: [0, 0.45, 0],
      head: [0, -0.6, 0],
      armR: [-1.35, 0.9, 0.6],
      foreR: [-0.9],
    },
    hit2: { spine: [0.2, -0.4, 0], chest: [0.2, -0.45, 0], armR: [-1.5, -0.8, -0.8], foreR: [0], wpn: [0] },
    aimback: {
      spine: [-0.1, -0.45, 0],
      chest: [-0.05, -0.45, 0],
      head: [0, 0.8, 0],
      armR: [-1.5, -0.3, -0.5],
      foreR: [-1.35],
      wpn: [1.3],
      armL: [-1.5],
      foreL: [-0.1],
    },
    point: { spine: [0.15, 0.3, 0], chest: [0.12, 0.35, 0], armR: [-1.6], foreR: [0], wpn: [0] },
    up: {
      $hips: [0, 0.4, 0],
      spine: [-0.18],
      chest: [-0.2],
      head: [-0.3],
      v2: [-0.25],
      v3: [-0.2],
      armR: [-2.75, 0, -0.35],
      armL: [-2.75, 0, 0.35],
      foreL: [-0.25],
      foreR: [-0.25],
      wpn: [0.1],
    },
    // everything he is made of comes down at once
    slam: {
      $hips: [0, -0.8, 0.2],
      spine: [0.35],
      chest: [0.3],
      head: [0.15],
      v1: [0.12],
      v2: [0.2],
      v3: [0.1],
      v4: [0.5],
      armR: [-1.0, 0, 0.1],
      foreR: [0],
      wpn: [0.75],
      armL: [-1.0, 0, 0.2],
      foreL: [0],
    },
    spread: (r, e) => {
      r.pos('hips', 0, 0.3, 0);
      r.set('spine', -0.15);
      r.set('chest', -0.25);
      r.set('head', -0.2);
      r.set('armL', -0.7, 0, 1.4 + S(e.t * 3) * 0.06);
      r.set('armR', -0.7, 0, -1.4 - S(e.t * 3) * 0.06);
      r.set('foreL', -0.3);
      r.set('foreR', -0.3);
      r.set('wpn', -0.4);
      r.set('v3', 0.25);
    },
    // both hands go out for the light
    grasp: (r, e) => {
      r.set('spine', 0.35);
      r.set('chest', 0.3);
      r.set('head', 0.1);
      r.set('armL', -1.6, -0.35, S(e.t * 9) * 0.04);
      r.set('foreL', -0.15);
      r.set('armR', -0.3, 0, -0.7);
      r.set('v2', 0.12);
      r.set('v4', 0.4);
    },
    // the light has burnt him: he is only a body now
    burnt: (r, e) => {
      r.pos('hips', 0, -1, 0);
      r.set('spine', 0.4);
      r.set('chest', 0.4 + S(e.t * 3) * 0.04);
      r.set('head', 0.5);
      r.set('armL', -0.9, -0.4, 0.1);
      r.set('foreL', -1.1);
      r.set('armR', -0.6, 0, -0.2);
      r.set('wpn', 1.0);
      r.set('v2', 0.1);
      r.set('v4', 0.6);
    },
    kneel: { $hips: [0, -1, 0], spine: [0.4], chest: [0.3], head: [0.5], armL: [-0.7], armR: [-1.1], wpn: [1.0] },
    rise: {
      $hips: [0, -2.1, 0],
      spine: [0.5],
      chest: [0.5],
      head: [0.6],
      v1: [0.4],
      v2: [0.6],
      v3: [0.6],
      armL: [-0.4, 0, 0.6],
      armR: [-0.4, 0, -0.6],
      wpn: [0.9],
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.45, 0);
      r.set('spine', -0.2);
      r.set('chest', -0.3);
      r.set('head', -0.4, 0, S(e.t * 36) * 0.04);
      r.set('v2', -0.2);
      r.set('armL', -0.5, 0, 1.4);
      r.set('foreL', -0.4);
      r.set('armR', -0.7, 0, -1.3);
      r.set('foreR', -0.3);
      r.set('wpn', -0.5);
    },
    hurt: { chest: [-0.35], head: [-0.4], armL: [0.2, 0, 0.8], armR: [0.2, 0, -0.8] },
  },
);

// ------------------------------------------------------------ the Sun, and the water everywhere else
const DARK = [0.02, 0.09, 0.26];
const LIGHT = 6.6; // how far it reaches
const HELD = 3.4; // and how far with a hand round it
const HOVER = 3.6;
const BREATH = 1.1; // seconds a hero can stand in the dark water before it hurts
const GULP = 0.8; // and how often from then on

const sunOf = (e) =>
  (e.sun ||= { x: e.x, z: e.z, y: HOVER, tx: e.x, tz: e.z, r: 1, reach: LIGHT, speed: 1.7, next: 0, held: false });

/** is this place dry? Under the Sun, or under a star that has come down */
const inLight = (e, x, z, pad = 0) =>
  hypot(x - e.sun.x, z - e.sun.z) < e.sun.r + pad || e.stars.some((q) => hypot(x - q.x, z - q.z) < q.r + pad);

/** it drifts from one end of the hall to the other, and rests a while where it has got to */
function drift(e, s, dt) {
  s.r = damp(s.r, s.held ? HELD : s.reach, 2.2, dt);
  s.y = damp(s.y, s.held ? 1.9 : HOVER, 2, dt);
  if (s.held) return;
  const d = hypot(s.tx - s.x, s.tz - s.z);
  if (d > 0.2) {
    const v = Math.min(d, s.speed * dt);
    s.x += ((s.tx - s.x) / d) * v;
    s.z += ((s.tz - s.z) / d) * v;
    return;
  }
  s.next -= dt;
  if (s.next > 0) return;
  s.next = 2.5 + Math.random() * 2;
  const q = mid();
  const a = Math.random() * TAU;
  const o = 3 + Math.random() * 4.5;
  s.tx = q[0] + S(a) * o;
  s.tz = q[1] + K(a) * o;
}

function drownHeroes(e, dt) {
  eachHero((p) => {
    const under = !p.dead && !inLight(e, p.x, p.z);
    const t = under ? (e.wet.get(p) || 0) + dt : Math.max(0, (e.wet.get(p) || 0) - dt * 3);
    e.wet.set(p, t);
    if (!under) return;
    const k = clamp(t / BREATH, 0, 1);
    fx.ring(p.x, p.z, 1.9 - k * 0.7, k < 1 ? AQ : RED, 0.5 + k * 0.5, 0.14);
    if (t < BREATH + GULP) return;
    e.wet.set(p, BREATH);
    hurtHero(p, dmgOf(e, 0.4), e, { dot: true });
    fx.art('gush', p.x, 0, p.z, AQ, 0.8, 0, deep(AQ));
  });
}

function drawSun(e, s) {
  const pulse = 1 + S(e.t * 3) * 0.06;
  fx.show('ball', s.x, s.y, s.z, GO, 1.15 * pulse, 0, e.t % 0.4, 1, deep(GO));
  fx.glow(s.x, s.y, s.z, 2.2 * pulse, GO, 0.35);
  fx.lamp(s.x, s.y, s.z, GO, s.r * 1.9, 2.2);
  fx.pool(s.x, s.z, s.r * 1.25, GO, 0.5);
  fx.band(FLOW.surf, s.x, s.z, s.r + 0.35, 0.35, AQ, deep(AQ), 1.3);
  for (const q of e.stars) {
    const a = Math.min(1, q.t * 3, (q.life - q.t) * 1.5);
    fx.show('ball', q.x, 0.9, q.z, GO, 0.5, 0, (q.t + q.x) % 0.4, a, deep(GO));
    fx.lamp(q.x, 1.2, q.z, GO, 6, 1.4 * a);
    fx.pool(q.x, q.z, q.r * 1.2, GO, 0.55 * a);
    fx.ring(q.x, q.z, q.r, GO, 0.9 * a, 0.1);
  }
  if (Math.random() < 0.35) {
    const a = Math.random() * TAU;
    const d = s.r + 1 + Math.random() * 8;
    const x = s.x + S(a) * d;
    const z = s.z + K(a) * d;
    if (G.arena.sdf(x, z) < 0 && !inLight(e, x, z, 0.6))
      fx.art('puff', x, 0, z, DARK, 0.8, 0, [0.002, 0.01, 0.05], a > 3, 0.9);
  }
}

// ------------------------------------------------------------ what he does
/** a wall of water across the whole hall. It breaks where the light lies */
function wave(e, ang, delay) {
  const q = mid();
  const s = e.sun;
  const FROM = 17;
  const WIDE = 17;
  const v = 9.5;
  const across = (x, z) => (x - q[0]) * K(ang) - (z - q[1]) * S(ang);
  const gap = across(s.x, s.z);
  const HALF = 2.7;
  const hit = new Set();
  let at = -FROM;
  return zone({
    x: q[0],
    z: q[1],
    r: 1,
    dur: delay + (FROM * 2) / v,
    every: 99,
    own: 1,
    from: e,
    move: (o, dt) => {
      if (o.t < delay) return;
      at += v * dt;
      eachHero((p) => {
        const along = (p.x - q[0]) * S(ang) + (p.z - q[1]) * K(ang);
        if (hit.has(p) || Math.abs(along - at) > 0.75 || Math.abs(across(p.x, p.z) - gap) < HALF) return;
        if (hurtHero(p, dmgOf(e, 1.15), e)) hit.add(p);
      });
    },
    draw: (o) => {
      const near = clamp(o.t / delay, 0, 1);
      const put = (w, l) => [q[0] + K(ang) * w + S(ang) * l, q[1] - S(ang) * w + K(ang) * l];
      // red where it will run over the floor, and a dry road through it
      for (const [a, b] of [
        [-WIDE, gap - HALF],
        [gap + HALF, WIDE],
      ]) {
        const [x, z] = put((a + b) / 2, Math.max(at, -FROM + 2));
        if (b > a) fx.line(x, z, ang, 6, (b - a) / 2, RED, 0.5, near);
      }
      const [gx, gz] = put(gap, -FROM);
      fx.line(gx, gz, ang, FROM * 2, HALF, GO, 0.3, 1);
      if (o.t < delay) return;
      for (let w = -WIDE; w <= WIDE; w += 1.5) {
        if (Math.abs(w - gap) < HALF) continue;
        const [x, z] = put(w, at);
        if (G.arena.sdf(x, z) > 1) continue;
        fx.show('gush', x, 0, z, AQ, 1.25, 0, 0.2 + ((o.t * 1.3 + w * 0.17) % 0.18), 1, deep(AQ), Math.round(w) % 2);
      }
    },
  });
}

const TIDE = [
  {
    // three walls, each from another side, and the only way through is where the Sun lies
    n: 'highTide',
    w: 1.8,

    *f(e) {
      go(e, 'up', 8);
      snd(e, 'charge', 0.9, 0.5);
      G.ui?.bark(e.def.name, tr('bosses.orrhalRelit.bark.everyTide'));
      const a = rand(TAU);
      for (let i = 0; i < 3; i++) {
        go(e, 'up', 10);
        wave(e, a + i * 2.1, 1.15);
        yield* wait(e, 1.15, () => turn(e, 3));
        go(e, 'slam', 26);
        snd(e, 'water', 1, 0.5);
        fx.shake(0.5);
        yield* wait(e, 0.55);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    // the floor runs away from the light, and takes you with it
    n: 'undertow',
    w: 1.6,

    *f(e) {
      const s = sunOf(e);
      go(e, 'spread', 9);
      snd(e, 'water', 1, 0.45);
      yield* wait(e, 0.5);
      let next = 0;
      yield* wait(e, 3.4, (k) => {
        eachHero((p) => {
          const a = angOf(p.x - s.x, p.z - s.z);
          p.kx += S(a) * 27 * e.dt;
          p.kz += K(a) * 27 * e.dt;
        });
        fx.band(FLOW.surf, s.x, s.z, 1 + ((k * 8) % 1) * (s.r + 3), 0.3, AQ, deep(AQ), 0.9);
        next -= e.dt;
        if (next > 0) return;
        next = 0.36;
        const p = e.target;
        spot(e, p.x + rand(-0.8, 0.8), p.z + rand(-0.8, 0.8), 2, { delay: 0.85, f: spray, c: AQ });
      });
      yield* wait(e, 0.4);
    },
  },
  {
    // his hand is round the Sun. It can be reached, and it can be hurt
    n: 'drownIt',
    w: 1.9,

    *f(e) {
      const s = sunOf(e);
      const T = 3.3;
      const a = angOf(e.x - s.x, e.z - s.z);
      yield* blink(e, s.x + S(a) * 4.6, s.z + K(a) * 4.6, 0.25);
      G.ui?.bark(e.def.name, tr('bosses.orrhalRelit.bark.backDown'));
      go(e, 'grasp', 8);
      snd(e, 'charge', 1, 0.4);
      s.held = true;
      const enough = e.hp - e.maxHp * 0.1;
      let k = 0;
      while (k < T && e.hp > enough) {
        k += e.dt;
        e.yaw = angOf(s.x - e.x, s.z - e.z);
        e.limbs = [{ x: s.x, z: s.z, r: 1.3 }];
        fx.circ(s.x, s.z, 4.6, RED, 0.9, k / T);
        fx.show('closing', s.x, 0.8, s.z, AQ, 4, 0, (k * 0.9) % 0.34, 1, deep(AQ));
        yield;
      }
      e.limbs = null;
      if (k < T) {
        s.held = false;
        snd(e, 'nova', 0.9, 1.2);
        fx.climax(s.x, s.z, 0.8);
        fx.ripple(FLOW.light, s.x, s.z, 1, 9, 0.6, GO, deep(GO), 0.8);
        fx.flare(FLOW.light, s.x, s.y, s.z, e.x, 3, e.z, 0.6, GO, deep(GO), 0.5);
        e.vuln = 2.6;
        go(e, 'burnt', 9);
        yield* wait(e, 2.6);
        return;
      }
      go(e, 'slam', 34);
      crash(e, s.x, s.z, 4.6, { c: AQ });
      eachHero((p) => hypot(p.x - s.x, p.z - s.z) < 4.9 && hurtHero(p, dmgOf(e, 1.5), e));
      shockring(s.x, s.z, { r0: 4, r1: 17, v: 9, dmg: dmgOf(e, 0.8), from: e, c: AQ });
      yield* wait(e, 0.7);
      s.held = false;
    },
  },
  {
    // they come down hard, but where one has come down it stays light for a while
    n: 'everyStar',
    w: 1.6,

    *f(e) {
      const q = mid();
      go(e, 'spread', 9);
      snd(e, 'charge', 0.9, 0.9);
      yield* wait(e, 0.5);
      for (let i = 0; i < 12; i++) {
        const p = e.target;
        const a = rand(TAU);
        const d = rand(3, 13);
        const [x, z] = i % 3 ? [q[0] + S(a) * d, q[1] + K(a) * d] : [p.x, p.z];
        if (G.arena.sdf(x, z) > -0.8) continue;
        spot(e, x, z, 2.3, {
          delay: 1,
          draw: fall('meteor', GO, 1.1),
          c: GO,
          fn: () => e.stars.push({ x, z, r: 2.3, t: 0, life: 7 }),
        });
        yield* wait(e, 0.2, () => turn(e, 3));
      }
      yield* wait(e, 0.8);
    },
  },
  again(ORR, 'trident', { w: 1.7 }),
  again(ORR, 'sweep', { w: 1.7 }),
];

/** between two attacks he goes back to his Sun, and no further from it than an arm reaches */
function* follow(e, t) {
  const s = sunOf(e);
  yield* wait(e, t, () => {
    turn(e, 5);
    const a = angOf(s.x - e.x, s.z - e.z);
    const d = hypot(s.x - e.x, s.z - e.z);
    const v = clamp((d - 4) * 2, 0, e.def.sp * 2);
    e.mvx = S(a) * v;
    e.mvz = K(a) * v;
  });
}

boss('orrhalRelit', {
  name: tr('bosses.orrhalRelit.name'),
  title: tr('bosses.orrhalRelit.title'),
  line: tr('bosses.orrhalRelit.line'),
  place: 'trench',
  hall: 'flood',
  hp: 2640,
  dmg: 21,
  sp: 4,
  r: 1.6,
  h: 8.2,
  scale: 1.2,
  soul: 0x8af0ff,
  hue: 0x5fc8ff,
  view: { zoom: 1.32, pitch: 0.78 },
  pose,
  ai: (e) => fight(e, TIDE, follow),
  moves: TIDE,

  init: (e) => {
    e.phase = 3; // his old attacks in the strength they had at the end
    e.stars = [];
    e.wet = new Map();
    sunOf(e);
  },

  wake: (e, k) => {
    const a = k * 14;
    fx.art('gush', e.x + S(a) * 3, 0, e.z + K(a) * 3, AQ, 1.2, 0, deep(AQ), a % 2 > 1, 0.6);
    const s = sunOf(e);
    s.r = 1 + k * 3;
    s.y = 1 + k * 2.6;
  },

  tick: (e, dt) => {
    const s = sunOf(e);
    drawSun(e, s);
    if (e.inv > 1) return; // still getting up
    G.darkT = 0.55;
    drift(e, s, dt);
    for (const q of e.stars) q.t += dt;
    e.stars = e.stars.filter((q) => q.t < q.life);
    if (s.r > LIGHT * 0.7 || s.held) drownHeroes(e, dt);
  },
});
