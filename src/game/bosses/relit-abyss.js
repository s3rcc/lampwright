// The Tidal Abyss when it gets up again. Orrhal: the Sun has torn itself out of his ribs and floats over the hall. Only
// its light keeps the water off, it does not stay where it is, and he goes where it goes. Vael: a star that has fallen in
// on itself. It pulls, and on the beat it pushes. Holm: the ship has taken him back. Her floor leans to
// one side, and everything on it slides. Ormgrath: she has let the skin go, and now the court. Its rim sinks piece by piece.
// Ysmere: there was only light behind the mask. Somebody has stepped out of her gown and does everything she does, on the other
// side of the hall. Ygrith: the ship has broken off her, and she has pulled herself onto the deck. The voices of those who
// drowned with it look for her, and they are her shield unless somebody stands in their way.
import { go } from '../foes/poses.js';
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { hazard, heroInside, zone } from '../combat/hazards.js';
import { eachHero, inLine } from '../combat/space.js';
import { afflict } from '../afflict.js';
import { hurtHero } from '../combat/blows.js';
import { TAU, angDiff, angOf, angTo, clamp, damp, hypot, rand, rgb } from '../../core/utils.js';
import { RED, dmgOf, snd, shockring, shot, blink, strike } from '../foes/attacks.js';
import { aimAt, approach, dist, move, turn, wait } from '../foes/steering.js';
import { DEF } from '../foes/registry.js';
import { spawnFoe } from '../foes/spawn.js';
import { AQ, GO, PK, VI, again, at, boss, crash, fight, local, mid, poser, spot, spray } from './kit.js';
import { FLOW, WOOD, burst, deep, fall, gash, ground, plunge, smash, vanish } from './ink.js';
import { ORM, ORR, YGR, coil, drag, face as watch, prowl, swim } from './abyss.js';
import { HOLM, IRON, VAEL } from './abyss2.js';
import { SOFT_ARMS } from '../../models/bosses/relit-abyss.js';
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

// ================================================================ VAEL, the Star That Went Out
const WHITE = rgb(0xdfe2ff);
const INK = [0.03, 0.015, 0.09];
const ARMS = 6;
const BEAT = 3.4; // seconds between one side of the pull and the other
const SIZE = 1.25;
const SHOULDER = [1.15, 3.5]; // how far out and how high an arm begins, and how long its two halves are
const UPPER = 2.4;
const LOWER = 3.6;

/** puts the hand of arm i where it is wanted: ang as seen from the body, far and up in the body's own measure */
function hold(r, i, ang, far, up, lift = 0) {
  const x = Math.max(0.4, far - SHOULDER[0]);
  const y = up - SHOULDER[1] - lift;
  const d = clamp(hypot(x, y), 1.4, UPPER + LOWER - 0.05);
  const down = Math.atan2(-y, x);
  const a = Math.acos(clamp((UPPER * UPPER + d * d - LOWER * LOWER) / (2 * UPPER * d), -1, 1));
  const b = Math.acos(clamp((UPPER * UPPER + LOWER * LOWER - d * d) / (2 * UPPER * LOWER), -1, 1));
  const now = r.bones[r.ix['o' + i]].r[1];
  r.set('o' + i, 0, now + angDiff(now, ang), 0); // the short way round
  r.set('u' + i, down - a);
  r.set('f' + i, Math.PI - b);
}

/** all six: f(i) says angle, distance and height */
const six = (r, f, lift) => {
  for (let i = 0; i < ARMS; i++) hold(r, i, ...f(i), lift);
};
const round = (i, t = 0) => (i / ARMS) * TAU + t;

const CAMERA = Math.PI / 4;

/** the white edge always looks at whoever is watching, as an edge of nothing does */
const face = (r, e, lift = 0, k = 1) => {
  r.pos('edge', 0, lift, 0);
  if (G.cine)
    r.set('edge', -0.12, 0, 0); // the scene is seen from in front of it, and from low down
  else r.set('edge', -0.78, CAMERA - e.yaw, S(e.t * 0.3) * 0.2);
  r.sc('edge', k);
  r.snap('edge');
};

const vaePose = poser(
  (r, e) => {
    const { t } = e;
    const lift = S(t * 1.1) * 0.2;
    r.pos('core', 0, lift, 0);
    r.set('head', 0.05 + S(t * 0.9) * 0.06, S(t * 0.6) * 0.15, S(t * 0.7) * 0.1);
    r.set('jaw', 0.12 + S(t * 2) * 0.06);
    r.set('ring', 0.35, t * 1.3 * (e.pull < 0 ? -1 : 1), 0.12);
    r.snap('ring');
    six(r, (i) => [round(i, 0.55 + t * 0.45), 3.3 + S(t * 0.9 + i * 2) * 0.35, 1.5 + S(t * 1.2 + i * 1.7) * 0.8], lift);
    face(r, e, lift);
  },
  {
    // the arms of the attack Orbit: every hand has its own way
    orbit: (r, e) => {
      six(r, (i) => [e.hands[i].a - e.yaw, e.hands[i].far / SIZE, 0.35]);
      r.set('jaw', 0.4);
      if (e.sweeps) for (let i = 0; i < ARMS; i++) r.snap('o' + i);
    },
    call: (r, e) => {
      r.set('head', -0.15, 0, S(e.t * 12) * 0.06);
      r.set('jaw', 0.55);
      six(r, (i) => [round(i, 0.52), 4.4, 3.8 + S(e.t * 8 + i) * 0.12]);
    },
    grasp: (r, e) => {
      r.pos('core', 0, -0.6, 0.3);
      r.set('head', 0.2);
      r.set('jaw', 0.7);
      six(r, (i) => [(i - 2.5) * 0.22, 3.6 + (i % 2) * 0.5, 0.6], -0.6);
      face(r, e, -0.6);
    },
    up: (r, e) => {
      six(r, (i) => [round(i, e.t * 0.6), 2.6, 7.2 + S(e.t * 9 + i) * 0.1], 0.3);
      r.set('head', -0.4);
      r.set('jaw', 0.4);
    },
    // everything goes in: the hands lie on the edge
    draw: (r, e) => {
      six(r, (i) => [round(i, e.t * 2.2), 1.7, 3.5 + S(i * 2.1) * 1.2]);
      r.set('jaw', 0.2);
      face(r, e, 0, 1 - 0.12 * S(e.t * 22));
    },
    burst: (r, e) => {
      six(r, (i) => [round(i, 0.3), 5.8, 3.6 + (i % 2) * 1.2]);
      r.set('head', -0.3, 0, S(e.t * 40) * 0.08);
      r.set('jaw', 0.9);
      face(r, e, 0, 1.25);
    },
    // a star like any other, and rather a small one
    small: (r, e) => {
      const lift = -1.75 + S(e.t * 2) * 0.08;
      r.pos('core', 0, lift, 0);
      r.sc('core', 0.82);
      r.set('head', 0.5, 0, S(e.t * 1.4) * 0.12);
      r.set('jaw', 0.5);
      six(r, (i) => [round(i, 0.4), 4.2 + (i % 2) * 0.5, 0.25], lift);
      face(r, e, lift, 0.7);
    },
    rise: (r, e) => {
      const lift = -2.3;
      r.pos('core', 0, lift, 0);
      r.sc('core', 0.6);
      r.set('head', 0.7);
      six(r, (i) => [round(i, 0.2), 1.9, 0.6], lift);
      face(r, e, lift, 0.3);
    },
    roar: (r, e) => {
      r.pos('core', 0, 0.5, 0);
      r.set('head', -0.45, 0, S(e.t * 36) * 0.08);
      r.set('jaw', 1);
      six(r, (i) => [round(i, 0.52), 5.2, 4.6 + (i % 2) * 1.6 + S(e.t * 30 + i) * 0.06], 0.5);
      face(r, e, 0.5, 1.2);
    },
    hurt: (r, e) => {
      r.set('head', -0.5, 0.3, 0.2);
      r.set('jaw', 0.8);
      six(r, (i) => [round(i, e.t), 4.6, 2.4]);
    },
  },
);

// ------------------------------------------------------------ which way everything falls
/** changes sides on the beat. An attack may hold it still: e.held is 1 for in, -1 for out, 0 for not at all */
function beat(e, dt) {
  e.clock += dt;
  const left = BEAT - (e.clock % BEAT);
  const now = e.held ?? (Math.floor(e.clock / BEAT) % 2 ? -1 : 1);
  if (now !== e.pull) {
    e.pull = now;
    if (now) {
      snd(e, 'bell', 0.45, now > 0 ? 0.8 : 1.3);
      fx.ripple(FLOW.shock, e.x, e.z, now > 0 ? 9 : 1.5, now > 0 ? 1.5 : 9, 0.4, VI, deep(VI), 0.16);
    }
  }
  if (e.held === undefined && left < 0.6) fx.ring(e.x, e.z, 2 + left * 3, WHITE, 1 - left, 0.08); // about to turn
}

const NEAR = 1.9;
const FAR = 15;

function pullAll(e, dt) {
  const { pull } = e;
  if (!pull) return;
  eachHero((p) => {
    const d = dist(e, p);
    if (d > FAR || (pull > 0 && d < NEAR)) return;
    const a = angOf(e.x - p.x, e.z - p.z);
    const f = 14 * (1 - (d / FAR) * 0.5) * pull * dt;
    p.kx += S(a) * f;
    p.kz += K(a) * f;
  });
  for (const q of G.proj) {
    const d = hypot(q.x - e.x, q.z - e.z);
    if (d > 11 || d < 1) continue;
    const to = angOf(e.x - q.x, e.z - q.z) + (pull < 0 ? Math.PI : 0);
    q.ang = angTo(q.ang, to, 1.7 * (1 - d / 14) * dt);
  }
}

function drawPull(e) {
  if (!e.pull) return;
  const k = (e.t * 0.62) % 0.34;
  fx.show('closing', e.x, 0.12, e.z, VI, 6.4, 0, e.pull > 0 ? k : 0.339 - k, 0.45, deep(VI));
  const a = Math.random() * TAU;
  const d = 3 + Math.random() * 9;
  const l = -e.pull * 1.3;
  fx.streak(e.x + S(a) * d, 0.35, e.z + K(a) * d, S(a) * l, 0, K(a) * l, 0.045, WHITE, 0.5);
}

// ------------------------------------------------------------ what has fallen down and stays
const ROCK = [0.46, 0.43, 0.58];
const ROCK2 = [0.07, 0.05, 0.12];
const STONE = 1.3;
const STONES = 6;

function stoneFalls(e, x, z, wait = 0) {
  return hazard({
    x,
    z,
    r: 2.2,
    wait,
    delay: 1,
    dmg: dmgOf(e, 1.05),
    from: e,
    draw: fall('boulder', ROCK, 1.5, 17, 0.2),
    fn: (h) => {
      smash(h.x, h.z, 2.2, VI);
      snd(h, 'slam', 0.7, 0.9);
      fx.shake(0.25);
      e.stones = e.stones.filter((q) => hypot(q.x - h.x, q.z - h.z) > 1.6);
      e.stones.push({ x: h.x, z: h.z });
      if (e.stones.length > STONES) crumble(e.stones.shift());
    },
  });
}

const crumble = (q) => fx.art('rubble', q.x, 0, q.z, ROCK, 1.6, 0, ROCK2);

/** is somebody behind a stone, seen from Vael? */
const sheltered = (e, p) =>
  e.stones.some((q) => {
    const d = hypot(q.x - e.x, q.z - e.z);
    const l = dist(e, p);
    const off = angDiff(angOf(q.x - e.x, q.z - e.z), angOf(p.x - e.x, p.z - e.z));
    return l > d - 0.2 && Math.abs(off) < Math.PI / 2 && Math.abs(S(off) * l) < STONE + 0.1;
  });

/** a place for the next one, not on top of another and not outside */
function placeForStone(e, d0, d1) {
  const q = mid();
  for (let i = 0; i < 14; i++) {
    const a = rand(TAU);
    const d = rand(d0, d1);
    const [x, z] = [q[0] + S(a) * d, q[1] + K(a) * d];
    if (G.arena.sdf(x, z) < -1.6 && !e.stones.some((o) => hypot(o.x - x, o.z - z) < 4)) return [x, z];
  }
  return [q[0] + d0, q[1]];
}

const goMiddle = function* (e) {
  const q = mid();
  if (hypot(q[0] - e.x, q[1] - e.z) > 1.5) yield* blink(e, q[0], q[1], 0.3);
};

const COLLAPSE = [
  {
    // six hands on three rounds, one against the other, and the pull will not let you stand between them
    n: 'orbit',
    w: 1.9,

    *f(e) {
      const RINGS = [3, 5.7, 8.2];
      const WIDE = 0.95;
      const way = Math.random() < 0.5 ? 1 : -1;
      yield* goMiddle(e);
      const a = rand(TAU);
      e.hands = Array.from({ length: ARMS }, (_, i) => ({
        far: RINGS[i % 3],
        a: a + (i % 3) * 0.9 + (i > 2 ? Math.PI : 0),
        v: way * [1.75, -1.25, 0.95][i % 3],
      }));
      go(e, 'orbit', 9);
      snd(e, 'charge', 0.9, 0.7);
      const spots = (k) => {
        for (const h of e.hands) {
          const [x, z] = [e.x + S(h.a) * h.far, e.z + K(h.a) * h.far];
          fx.circ(x, z, WIDE, RED, 0.95, k);
          for (let i = 1; i < 5; i++) {
            const b = h.a + h.v * i * 0.16;
            fx.circ(e.x + S(b) * h.far, e.z + K(b) * h.far, WIDE * 0.8, RED, 0.5 - i * 0.1, 1);
          }
          if (k < 1) continue;
          fx.show('star', x, 0.7, z, VI, 0.9, 0, (e.t * 0.7 + h.far) % 0.3, 1, deep(VI));
          fx.lamp(x, 0.8, z, VI, 5, 1.4);
        }
      };
      yield* wait(e, 1.15, (k) => {
        for (const r of RINGS) fx.ring(e.x, e.z, r + WIDE, RED, 0.4 + k * 0.4, (WIDE * 2) / (r + WIDE), 1);
        spots(k);
      });
      snd(e, 'beam', 0.9, 0.7);
      e.sweeps = true;
      yield* wait(e, 5, (k) => {
        for (const h of e.hands) {
          h.a += h.v * Math.min(1, k * 8) * e.dt;
          const [x, z] = [e.x + S(h.a) * h.far, e.z + K(h.a) * h.far];
          eachHero((p) => hypot(p.x - x, p.z - z) < WIDE + 0.25 && hurtHero(p, dmgOf(e, 0.95), e));
        }
        spots(1);
      });
      e.sweeps = false;
      yield* wait(e, 0.6);
    },
  },
  {
    // inside, outside, inside. Whatever is the wrong side, that is where it sends you
    n: 'horizon',
    w: 1.8,

    *f(e) {
      const R = 5;
      const FARTHEST = 18;
      yield* goMiddle(e);
      G.ui?.bark(e.def.name, tr('bosses.vaelRelit.bark.edge'));
      for (let i = 0; i < 3; i++) {
        const inside = i !== 1; // is it safe in there?
        go(e, 'draw', 9);
        snd(e, 'charge', 0.8, inside ? 0.6 : 0.9);
        e.held = inside ? -1 : 1;
        yield* wait(e, i ? 1.25 : 1.6, (k) => {
          if (inside) {
            fx.ring(e.x, e.z, FARTHEST, RED, 0.6 + k * 0.4, (FARTHEST - R) / FARTHEST, 1);
            fx.band(FLOW.shock, e.x, e.z, R + (1 - k) * 11, 0.4, VI, deep(VI), 1);
          } else {
            fx.circ(e.x, e.z, R + 1.3, RED, 0.95, k);
          }
          fx.ring(e.x, e.z, inside ? R : R + 1.3, WHITE, 1, 0.05);
        });
        go(e, 'burst', 34);
        if (inside) {
          snd(e, 'nova', 0.9, 0.7);
          fx.shake(0.6);
          fx.ripple(FLOW.shock, e.x, e.z, R, FARTHEST, 0.45, VI, deep(VI), 1.2);
          fx.ripple(FLOW.light, e.x, e.z, R, R + 2, 0.4, WHITE, INK, 0.4);
          eachHero((p) => dist(e, p) > R + 0.2 && hurtHero(p, dmgOf(e, 1.2), e));
        } else {
          crash(e, e.x, e.z, R + 1.3, { c: VI, p: 0.6 });
          eachHero((p) => dist(e, p) < R + 1.5 && hurtHero(p, dmgOf(e, 1.2), e));
        }
        yield* wait(e, 0.35);
      }
      e.held = undefined;
      yield* wait(e, 0.8);
    },
  },
  {
    // what it has pulled down stays where it lands. Remember where
    n: 'debris',
    w: 1.7,

    *f(e) {
      go(e, 'up', 9);
      snd(e, 'charge', 0.9, 0.8);
      yield* wait(e, 0.45, () => turn(e, 4));
      for (let i = 0; i < 7; i++) {
        const p = e.target;
        const [x, z] = i % 2 ? placeForStone(e, 5, 11) : [p.x + p.vx * 0.3, p.z + p.vz * 0.3];
        stoneFalls(e, x, z);
        yield* wait(e, 0.3, () => turn(e, 4));
      }
      yield* wait(e, 0.9);
    },
  },
  {
    // everything it ever swallowed, all at once. Then there is only a small light left, and it is not even hot
    n: 'nova',
    w: 2,

    *f(e) {
      const R = 18;
      const T = 2.7;
      const REST = 3.4;
      yield* goMiddle(e);
      e.held = 0;
      go(e, 'up', 10);
      const missing = 3 - e.stones.length;
      for (let i = 0; i < missing; i++) stoneFalls(e, ...placeForStone(e, 5, 8.5), i * 0.2);
      if (missing > 0) yield* wait(e, 1 + missing * 0.2);
      G.ui?.bark(e.def.name, tr('bosses.vaelRelit.bark.light'));
      go(e, 'draw', 8);
      snd(e, 'charge', 1, 0.4);
      yield* wait(e, T, (k) => {
        fx.circ(e.x, e.z, R, RED, 0.3 + k * 0.45, k);
        for (const q of e.stones) {
          const a = angOf(q.x - e.x, q.z - e.z);
          fx.line(q.x, q.z, a, Math.max(2.5, R - 3 - hypot(q.x - e.x, q.z - e.z)), STONE, WHITE, 0.85, 1);
        }
        fx.show('closing', e.x, 0.5, e.z, WHITE, 9 - k * 3, 0, (e.t * 1.3) % 0.34, 1, INK);
        fx.lamp(e.x, 3.5, e.z, WHITE, 6 + k * 12, k * 3);
        fx.shake(k * 0.25);
      });
      go(e, 'burst', 40);
      snd(e, 'nova', 1, 0.5);
      fx.climax(e.x, e.z, 1);
      fx.shake(1);
      fx.punch(2);
      for (const w of [0.7, 0.45]) fx.ripple(FLOW.light, e.x, e.z, 1, R, w, VI, deep(VI), 1);
      eachHero((p) => dist(e, p) < R + 4 && !sheltered(e, p) && hurtHero(p, dmgOf(e, 1.8), e));
      e.stones.forEach(crumble);
      e.stones = [];
      yield* wait(e, 0.3);
      go(e, 'small', 6);
      e.vuln = REST;
      yield* wait(e, REST);
      e.held = undefined;
      go(e, 'burst', 20);
      snd(e, 'boom', 0.7, 0.8);
      yield* wait(e, 0.35);
    },
  },
  again(VAEL, 'figure', { w: 1.4 }),
  again(VAEL, 'grasp', { w: 1.4 }),
];

boss('vaelRelit', {
  name: tr('bosses.vaelRelit.name'),
  title: tr('bosses.vaelRelit.title'),
  line: tr('bosses.vaelRelit.line'),
  place: 'trench',
  hall: 'void',
  hp: 2600,
  dmg: 19,
  sp: 4,
  r: 1.4,
  h: 6.4,
  scale: SIZE,
  soul: 0xc8c4ff,
  hue: 0xb070ff,
  view: { zoom: 1.28, pitch: 0.8 },
  pose: vaePose,
  ai: (e) => fight(e, COLLAPSE),
  moves: COLLAPSE,

  init: (e) => {
    e.phase = 2; // the old attacks in the strength they had at the end
    e.stones = [];
    e.clock = 0;
    e.pull = 0;
  },

  wake: (e, k) => {
    fx.show('closing', e.x, 0.6, e.z, WHITE, 8 - k * 4, 0, (k * 2) % 0.34, 1, INK);
    fx.lamp(e.x, 2.4, e.z, WHITE, 6 + k * 8, 1 + k);
  },

  tick: (e, dt) => {
    const p = at(e, 'core');
    fx.lamp(p[0], p[1], p[2], VI, 9, 1.3);
    for (const q of e.stones) fx.show('boulder', q.x, 0.75, q.z, ROCK, STONE, 0, 0, 1, ROCK2, q.x > 0);
    if (e.pn === 'small') {
      // in front of the dark, seen from where the camera is
      fx.show('ball', p[0] + 0.75, p[1] + 1, p[2] + 0.75, GO, 1.15 + S(e.t * 4) * 0.05, 0, e.t % 0.4, 1, deep(GO));
      fx.lamp(p[0], p[1], p[2], GO, 11, 2.4);
      fx.pool(e.x, e.z, 5, GO, 0.5);
    }
    if (e.inv > 1) return; // still getting up
    beat(e, dt);
    pullAll(e, dt);
    drawPull(e);
  },
});

// ================================================================ HOLM and the Mercy
const TURNS_AT = 8.5; // seconds between two bells
const FOAM = [0.17, 0.42, 0.46]; // water that runs over the deck, dull beside a warning
const LEAN = 13; // how the floor pulls while it leans a little
const HEEL = 24; // and how it pulls when she lies on her side
const EMPTY = 2.5; // seconds with both anchors out

const BOTH = [
  ['L', 1],
  ['R', -1],
];
/** ribs: how far they are spread. They close over him when he braces */
const ribs = (r, k, t = 0) => {
  for (const [q, s] of BOTH) {
    for (let i = 1; i < 4; i++) {
      r.set('r' + i + q, -k * 0.25, -s * (0.25 - k * 0.45), s * (k * 0.3 + S(t * 1.5 - i * 0.6) * 0.03));
    }
  }
};

const holPose = poser(
  (r, e) => {
    const { t, moveAmt: m, walk: w } = e;
    r.pos('hips', S(w) * 0.1 * m, S(t * 1.4) * 0.03 - 0.1 - Math.abs(K(w)) * 0.1 * m, 0);
    r.set('hips', 0.08, S(w) * 0.12 * m, S(w) * 0.1 * m);
    r.set('torso', 0.12 + m * 0.08, 0, S(t * 0.9) * 0.03);
    r.set('chest', 0.12 + S(t * 1.4 - 0.4) * 0.03);
    r.set('head', -0.3, S(t * 0.6) * 0.25, S(t * 1.1) * 0.08);
    ribs(r, 0.2, t);
    r.set('armL', 0.1 + S(w) * 0.2 * m, 0, 0.5);
    r.set('foreL', -0.45);
    r.set('ancL', 1.05);
    r.set('armR', 0.1 - S(w) * 0.2 * m, 0, -0.5);
    r.set('foreR', -0.45);
    r.set('ancR', 1.05);
    r.sc('bow', 0.01);
    if (e.bare) for (const n of ['ancL', 'ancR']) r.sc(n, 0.01).snap(n);
  },
  {
    wind: {
      hips: [0, -0.35, 0],
      torso: [-0.05, -0.45, 0],
      chest: [-0.05, -0.35, 0],
      head: [-0.1, 0.8, 0],
      armR: [-1.4, 0, -1.4],
      foreR: [-0.4],
      ancR: [-0.3],
      armL: [-0.5, 0, 0.7],
    },
    hit: {
      $hips: [0, -0.2, 0.15],
      hips: [0.15, 0.35, 0],
      torso: [0.3, 0.45, 0],
      chest: [0.15, 0.4, 0],
      head: [-0.2, -0.7, 0],
      armR: [-1.35, 0.75, 0.35],
      foreR: [-0.05],
      ancR: [0.05],
      armL: [0.6, 0, 0.9],
    },
    wind2: {
      hips: [0, 0.35, 0],
      torso: [-0.05, 0.45, 0],
      chest: [-0.05, 0.35, 0],
      head: [-0.1, -0.8, 0],
      armL: [-1.4, 0, 1.4],
      foreL: [-0.4],
      ancL: [-0.3],
      armR: [-0.5, 0, -0.7],
    },
    hit2: {
      $hips: [0, -0.2, 0.15],
      hips: [0.15, -0.35, 0],
      torso: [0.3, -0.45, 0],
      chest: [0.15, -0.4, 0],
      head: [-0.2, 0.7, 0],
      armL: [-1.35, -0.75, -0.35],
      foreL: [-0.05],
      ancL: [0.05],
      armR: [0.6, 0, -0.9],
    },
    up: {
      $hips: [0, 0.05, -0.1],
      torso: [-0.3],
      chest: [-0.25],
      head: [0],
      armL: [-2.75, 0, 0.35],
      foreL: [-0.35],
      ancL: [-0.8],
      armR: [-2.75, 0, -0.35],
      foreR: [-0.35],
      ancR: [-0.8],
    },
    slam: {
      $hips: [0, -0.5, 0.1],
      hips: [0.3],
      torso: [0.5],
      chest: [0.25],
      head: [-0.75],
      armL: [-1.15, 0, 0.2],
      foreL: [-0.05],
      ancL: [0.55],
      armR: [-1.15, 0, -0.2],
      foreR: [-0.05],
      ancR: [0.55],
    },
    crouch: {
      $hips: [0, -0.6, 0],
      hips: [0.35],
      torso: [0.35],
      head: [-0.6],
      armL: [0.7, 0, 0.7],
      ancL: [0.7],
      armR: [0.7, 0, -0.7],
      ancR: [0.7],
    },
    air: {
      hips: [-0.15],
      torso: [-0.25],
      chest: [-0.2],
      head: [0.1],
      armL: [-2.6, 0, 0.7],
      foreL: [-0.3],
      ancL: [-0.8],
      armR: [-2.6, 0, -0.7],
      foreR: [-0.3],
      ancR: [-0.8],
    },
    // both hands are empty, and both chains are tight
    cast: (r, e) => {
      r.pos('hips', 0, -0.4, 0.2);
      r.set('hips', 0.25);
      r.set('torso', 0.3);
      r.set('head', -0.5, S(e.t * 3) * 0.2);
      r.set('armL', -1.5, 0, 0.45);
      r.set('foreL', -0.05 + S(e.t * 21) * 0.03);
      r.set('armR', -1.5, 0, -0.45);
      r.set('foreR', -0.05 - S(e.t * 19) * 0.03);
      ribs(r, 0.9, e.t);
    },
    haul: (r, e) => {
      r.pos('hips', 0, -0.35, -0.3);
      r.set('hips', -0.15);
      r.set('torso', -0.3);
      r.set('chest', -0.15);
      r.set('head', 0);
      r.set('armL', -0.7 + S(e.t * 19) * 0.12, 0.3, 0.5);
      r.set('foreL', -1.5);
      r.set('armR', -0.7 - S(e.t * 19) * 0.12, -0.3, -0.5);
      r.set('foreR', -1.5);
    },
    // the floor goes, and he does not
    brace: (r, e) => {
      r.pos('hips', 0, -0.45, 0);
      r.set('hips', 0.1);
      r.set('torso', 0.1, 0, S(e.t * 2) * 0.04);
      r.set('head', -0.45);
      ribs(r, 0.8, e.t);
      r.set('armL', -0.5, 0, 0.95);
      r.set('foreL', -0.2);
      r.set('ancL', 1.9);
      r.set('armR', -0.5, 0, -0.95);
      r.set('foreR', -0.2);
      r.set('ancR', 1.9);
    },
    order: (r, e) => {
      r.set('torso', -0.15);
      r.set('chest', -0.15);
      r.set('head', -0.35, 0, S(e.t * 34) * 0.05);
      ribs(r, 0.7, e.t);
      r.set('armR', -2.7, 0, -0.25);
      r.set('foreR', -0.1);
      r.set('ancR', -0.4);
      r.set('mast', 0, 0, S(e.t * 13) * 0.09); // the bell
    },
    // nothing is left of him but her bow
    ram: (r, e) => {
      r.sc('hips', 0.01);
      r.sc('bow', 1);
      r.pos('bow', 0, -0.25 + S(e.t * 23) * 0.06, 0);
      r.set('bow', -0.12 + S(e.t * 17) * 0.03, 0, S(e.t * 13) * 0.05);
    },
    kneel: {
      $hips: [0, -0.85, 0],
      torso: [0.4],
      chest: [0.3],
      head: [0.3],
      armL: [-0.8, 0, 0.3],
      armR: [-0.8, 0, -0.3],
      ancL: [1],
      ancR: [1],
    },
    // on one knee with a ship on his back, and he gets up with it
    rise: (r, e) => {
      r.pos('hips', 0, -0.95, 0);
      r.set('hips', 0.4);
      r.set('torso', 0.55);
      r.set('chest', 0.35, 0, S(e.t * 14) * 0.02);
      r.set('head', 0.3);
      ribs(r, -0.5);
      r.set('armL', -0.9, 0, 0.35);
      r.set('foreL', -0.3);
      r.set('ancL', 1.2);
      r.set('armR', -0.9, 0, -0.35);
      r.set('foreR', -0.3);
      r.set('ancR', 1.2);
    },
    roar: (r, e) => {
      r.set('torso', -0.3);
      r.set('chest', -0.3);
      r.set('head', -0.45, 0, S(e.t * 37) * 0.09);
      ribs(r, 1.1, e.t * 4);
      r.set('armL', -1.0, 0, 1.4);
      r.set('foreL', -0.5);
      r.set('ancL', -0.3);
      r.set('armR', -1.0, 0, -1.4);
      r.set('foreR', -0.5);
      r.set('ancR', -0.3);
    },
    hurt: (r, e) => {
      r.set('torso', -0.2);
      r.set('chest', -0.25);
      r.set('head', -0.4);
      ribs(r, 0.9, e.t);
      r.set('armL', 0.3, 0, 0.9);
      r.set('armR', 0.3, 0, -0.9);
    },
  },
);

// ---------------------------------------------------------------- the floor leans
/** the bell: from now on everything slides this way. hard: how much, 1 is a little */
const bell = (e, a, hard = 1) => {
  e.lean.to = a;
  e.lean.hard = hard;
  e.lean.t = 0;
  snd(e, 'bell', hard > 1 ? 1 : 0.7, hard > 1 ? 0.55 : 0.75);
};

/** heroes slide, and so does the water. That is how you see which way */
function heave(e, dt) {
  const o = e.lean;
  if (o.to === null) return;
  o.t += dt;
  // it rights itself first, then it goes over to the other side
  const k = o.a === o.to ? Math.min(1, o.k + dt * 1.2) : Math.max(0, o.k - dt * 2.5);
  if (!k) o.a = o.to;
  o.k = k;
  o.f = damp(o.f, o.hard > 1 ? HEEL : LEAN, 3, dt);
  const [s, c] = [S(o.a), K(o.a)];
  eachHero((p) => {
    p.kx += s * o.f * k * dt;
    p.kz += c * o.f * k * dt;
  });
  const q = mid();
  const v = o.hard > 1 ? 9 : 4;
  const R = 13;
  for (let i = 0; i < 20; i++) {
    const w = (((i * 0.618) % 1) - 0.5) * 2 * R;
    const d = ((i * 7.7 + e.t * v * (0.8 + ((i * 0.37) % 1) * 0.5)) % (R * 2)) - R;
    const [x, z] = [q[0] + c * w + s * d, q[1] - s * w + c * d];
    if (G.arena.sdf(x, z) > -0.6) continue;
    const l = (o.hard > 1 ? 1.9 : 1.1) * k;
    fx.ray(FLOW.surf, x, 0.12, z, x + s * l, 0.12, z + c * l, 0.075, FOAM, deep(FOAM), k * 0.75);
  }
}

/** a barrel on its way down the deck: it shows its lane first */
function barrel(e, x, z, a, len) {
  const T = 0.85;
  const V = 11;
  const sp = Math.random() * 0.6;
  return zone({
    x,
    z,
    r: 1.05,
    dur: T + len / V,
    every: 99,
    own: 1,
    move: (o, d) => {
      if (o.t < T) return;
      o.x += S(a) * V * d;
      o.z += K(a) * V * d;
      eachHero((p) => {
        if (o.hit?.has(p) || hypot(p.x - o.x, p.z - o.z) > 1.2 || !hurtHero(p, dmgOf(e, 0.85), e)) return;
        (o.hit ||= new Set()).add(p);
      });
    },
    draw: (o) => {
      const k = Math.min(1, o.t / T);
      const left = o.t < T ? len : len - (o.t - T) * V;
      fx.line(o.x, o.z, a, Math.max(0.1, left), 1.05, RED, o.t < T ? 0.9 : 0.5, k);
      const hop = o.t < T ? (1 - k) * 5 : Math.abs(S(o.t * 7)) * 0.5;
      fx.show('cask', o.x, 0.95 + hop, o.z, WOOD, 1.15, 0, (o.t * 1.4 + sp) % 0.6, 1, deep(AQ));
    },
    end: (o) => {
      fx.art('rubble', o.x, 0, o.z, WOOD, 1.3, 0, [0.1, 0.05, 0.02]);
      snd(o, 'shatter', 0.4, 0.7);
    },
  });
}

/** from his hand to the anchor, wherever both are by now */
const chain = (e, q, x, z, a) => {
  const h = at(e, 'fore' + q, 0, -0.85, 0);
  const long = hypot(x - h[0], z - h[2]);
  if (long > 0.5) fx.show('chain', h[0], 1.1, h[2], IRON, 3.6, angOf(x - h[0], z - h[2]), 0, 1, deep(IRON), 0, long);
  fx.show('iron', x, 0.8, z, IRON, 2.9, a, e.t % 0.2, 1, deep(IRON));
};

const splash = (e, x, z, r) => {
  crash(e, x, z, r, { c: AQ });
  plunge(x, z, r * 0.45, AQ);
};

const CREW = 7; // sailors in a row, with him in the middle of it

const MERCY = [
  {
    // one, the other, and then both at once, as far as the chains go. While they are out he has nothing in his hands
    n: 'bothAnchors',
    w: 2.3,

    *f(e) {
      yield* approach(e, 6, 1.5, 1.6);
      const swing = { r: 7, half: 1.2, lunge: 8, rec: 0.1, snd: 'heavy', hue: AQ };
      yield* strike(e, { ...swing, t: 0.62 });
      yield* strike(e, { ...swing, t: 0.5, wind: 'wind2', hit: 'hit2', dir: -1 });
      const L = 16;
      const WIDE = 0.3;
      go(e, 'up', 11);
      snd(e, 'charge', 0.7, 0.8);
      yield* wait(e, 0.85, (k) => {
        if (k < 0.5) turn(e, 6);
        for (const [, s] of BOTH) fx.line(e.x, e.z, e.yaw + s * WIDE, L, 1.3, RED, 0.95, k);
      });
      e.bare = true;
      go(e, 'cast', 34);
      snd(e, 'throw', 1, 0.7);
      // they go no further than there is deck to lie on
      const ways = BOTH.map(([q, s]) => {
        const a = e.yaw + s * WIDE;
        let len = L;
        while (len > 5 && G.arena.sdf(e.x + S(a) * len, e.z + K(a) * len) > -1) len -= 0.5;
        return { q, a, len };
      });
      const lies = (o, k) => [e.x + S(o.a) * o.len * k, e.z + K(o.a) * o.len * k];
      eachHero((p) => {
        const h = { x: p.x, z: p.z, r: 0.3 };
        if (ways.some((o) => inLine(h, e.x, e.z, o.a, L, 1.3))) hurtHero(p, dmgOf(e, 1.25), e);
      });
      yield* wait(e, 0.16, (k) => ways.forEach((o) => chain(e, o.q, ...lies(o, k), o.a)));
      for (const o of ways) splash(e, ...lies(o, 1), 2.6);
      e.vuln = EMPTY;
      yield* wait(e, EMPTY, (k) => {
        const back = Math.max(0, k - 0.72) / 0.28;
        for (const o of ways) {
          chain(e, o.q, ...lies(o, 1), o.a);
          if (back) fx.line(e.x, e.z, o.a, L, 1.5, RED, 0.95, back);
        }
      });
      go(e, 'haul', 26);
      snd(e, 'gear', 0.9, 1.2);
      const caught = new Set();
      yield* wait(e, 0.4, (k) => {
        for (const o of ways) {
          const [x, z] = lies(o, 1 - k * 0.92);
          chain(e, o.q, x, z, o.a);
          eachHero((p) => {
            if (caught.has(p) || hypot(p.x - x, p.z - z) > 1.65 || !hurtHero(p, dmgOf(e, 0.8), e)) return;
            caught.add(p);
            const f = Math.min(30, dist(e, p) * 4);
            p.kx -= S(o.a) * f;
            p.kz -= K(o.a) * f;
          });
        }
      });
      e.bare = false;
      yield* wait(e, 0.35);
    },
  },
  {
    // she goes over on her side, and whatever is not lashed down comes
    n: 'heel',
    w: 2,

    *f(e) {
      const q = mid();
      const a = rand(TAU);
      G.ui?.bark(e.def.name, tr('bosses.holmRelit.bark.heel'));
      go(e, 'order', 12);
      bell(e, a, 2);
      yield* wait(e, 0.9, () => fx.shake(0.15));
      go(e, 'brace', 12);
      const side = a + Math.PI / 2;
      let old = 9;
      for (let i = 0; i < 5; i++) {
        // five to a wave, never where the last wave came down
        const o = (old + 2 + Math.floor(rand(2))) % 5;
        old = o;
        for (const n of [-10, -5, 0, 5, 10]) {
          const w = n + o - 2;
          const [x, z] = [q[0] + S(side) * w, q[1] + K(side) * w];
          let up = 0;
          while (up < 16 && G.arena.sdf(x - S(a) * (up + 0.5), z - K(a) * (up + 0.5)) < -1.3) up += 0.5;
          let down = 0;
          while (down < 16 && G.arena.sdf(x + S(a) * (down + 0.5), z + K(a) * (down + 0.5)) < -1) down += 0.5;
          if (up + down > 6) barrel(e, x - S(a) * up, z - K(a) * up, a, up + down);
        }
        yield* wait(e, 1.3, () => turn(e, 3));
      }
      bell(e, e.lean.a, 1);
      yield* wait(e, 0.9);
    },
  },
  {
    // a row of men stands up out of the deck, and strikes when he does
    n: 'allHands',
    w: 1.9,

    *f(e) {
      go(e, 'order', 10);
      G.ui?.bark(e.def.name, tr('bosses.holmRelit.bark.hands'));
      snd(e, 'bell', 0.9, 0.9);
      const GAP = 3.1;
      const LEN = 24;
      const BEAT = 0.85;
      const BEATS = 4;
      const RISE = 1;
      const a = aimAt(e);
      const side = a + Math.PI / 2;
      const half = (CREW - 1) / 2;
      const men = [];
      for (let i = -half - 1; i <= half + 1; i++) {
        const [x, z] = [e.x + S(side) * i * GAP, e.z + K(side) * i * GAP];
        if (i && G.arena.sdf(x, z) < -0.4) men.push({ i, x, z });
      }
      const T = RISE + BEATS * BEAT;
      const [x0, z0] = [e.x, e.z];
      const row = (t) => {
        for (const o of men) {
          // up to the shoulder, then every second beat a cut
          const b = (t - RISE) / BEAT;
          const n = Math.floor(b);
          const mine = b >= 0 && (o.i + n) % 2 === 0;
          const u = b - n;
          const m = t < RISE ? (t / RISE) * 0.3 : t > T - 0.25 ? 0.86 + (t - T + 0.25) * 0.5 : mine ? 0.3 + u * 0.42 : (u < 0.3 && n ? 0.8 : 0.4); // prettier-ignore
          fx.show('sailor', o.x, 0, o.z, AQ, 2.1, 0, clamp(m, 0, 0.98), 1, deep(AQ), S(a) - K(a) < 0);
        }
      };
      let t = 0;
      yield* wait(e, RISE, () => {
        t += e.dt;
        e.yaw = angTo(e.yaw, a, 6 * e.dt);
        row(t);
      });
      for (let n = 0; n < BEATS; n++) {
        const now = [...men, { i: 0, x: x0, z: z0 }].filter((o) => (o.i + n) % 2 === 0);
        const his = n % 2 === 0;
        go(e, his ? 'up' : 'brace', 12);
        yield* wait(e, BEAT, (k) => {
          t += e.dt;
          row(t);
          for (const o of now) fx.line(o.x, o.z, a, LEN, o.i ? 1.2 : 1.5, RED, 0.95, k);
        });
        if (his) go(e, 'slam', 42);
        snd(e, his ? 'slam' : 'heavy', 0.9, his ? 0.8 : 1.1);
        fx.shake(his ? 0.5 : 0.25);
        for (const o of now) {
          // a cut of water down his lane, and it leaves the next lane to be seen
          const [X, Z] = [o.x + S(a) * LEN, o.z + K(a) * LEN];
          fx.flare(FLOW.surf, o.x, 0.4, o.z, X, 0.4, Z, o.i ? 0.7 : 1.1, AQ, deep(AQ), 0.3);
        }
        eachHero((p) => {
          const h = { x: p.x, z: p.z, r: 0.25 };
          if (now.some((o) => inLine(h, o.x, o.z, a, LEN, o.i ? 1.2 : 1.5))) hurtHero(p, dmgOf(e, 1.05), e);
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    // he goes down into the deck, and her bow comes up through it
    n: 'ram',
    w: 2,

    *f(e) {
      go(e, 'crouch', 12);
      snd(e, 'charge', 0.8, 0.5);
      yield* wait(e, 0.4);
      e.ghost = e.free = true;
      plunge(e.x, e.z, 2.4, AQ);
      snd(e, 'water', 0.9, 0.7);
      yield* wait(e, 0.35, (k) => {
        e.hop = -8 * k;
      });
      for (let i = 0; i < 3; i++) {
        // from the rim, across the hall, through where you are
        const p = e.target;
        const LEN = 30;
        const from = angOf(p.x - mid()[0], p.z - mid()[1]) + Math.PI + rand(-0.8, 0.8);
        let [a, x, z] = [0, 0, 0];
        yield* wait(e, i ? 1.05 : 1.3, (k) => {
          if (k < 0.55) {
            a = from + Math.PI;
            let d = 4;
            while (d < 26 && G.arena.sdf(p.x - S(a) * (d + 0.5), p.z - K(a) * (d + 0.5)) < -1) d += 0.5;
            [x, z] = [p.x - S(a) * d, p.z - K(a) * d];
          }
          fx.line(x, z, a, LEN, 2.2, RED, 0.95, k);
          fx.shake(0.08 + k * 0.12);
          if (Math.random() < 0.35) fx.art('gush', x + rand(-1, 1), 0, z + rand(-1, 1), AQ, 0.8, 0, deep(AQ));
        });
        [e.x, e.z, e.yaw] = [x, z, a];
        e.gy = e.vy = fx.H(x, z);
        e.hop = 0;
        go(e, 'ram', 60);
        splash(e, x, z, 3);
        snd(e, 'boom', 0.9, 0.6);
        const hurt = new Set();
        let d = 0;
        let next = 0;
        while (d < LEN) {
          const v = 24 * e.dt;
          d += v;
          const [X, Z] = [e.x + S(a) * v, e.z + K(a) * v];
          if (d > 4 && G.arena.sdf(X, Z) > -0.8) break;
          [e.x, e.z] = [X, Z];
          fx.line(X, Z, a, Math.max(0.1, LEN - d), 2.2, RED, 0.7, 1);
          if (d > next) {
            next = d + 1.7;
            for (const s of [-1, 1]) {
              fx.art('gush', X + K(a) * s * 1.9, 0, Z - S(a) * s * 1.9, AQ, 1.15, 0, deep(AQ), s > 0);
            }
            fx.art('rubble', X, 0, Z, WOOD, 1.5, 0, [0.1, 0.05, 0.02], d % 2 < 1);
          }
          eachHero((h) => {
            if (hurt.has(h) || hypot(h.x - e.x, h.z - e.z) > 2.35 || !hurtHero(h, dmgOf(e, 1.35), e)) return;
            hurt.add(h);
          });
          yield;
        }
        splash(e, e.x, e.z, 2.8);
        yield* wait(e, 0.22, (k) => {
          e.hop = -8 * k;
        });
      }
      // and he climbs out where nobody stands
      const [mx, mz] = mid();
      [e.x, e.z] = [e.x + (mx - e.x) * 0.45, e.z + (mz - e.z) * 0.45];
      yield* wait(e, 0.5, (k) => fx.circ(e.x, e.z, 3, RED, 0.9, k));
      e.gy = e.vy = fx.H(e.x, e.z);
      e.hop = 0;
      e.ghost = e.free = false;
      splash(e, e.x, e.z, 3);
      eachHero((h) => dist(e, h) < 3.2 && hurtHero(h, dmgOf(e, 1), e));
      go(e, 'slam', 26);
      yield* wait(e, 0.9);
    },
  },
  again(HOLM, 'broadside', { w: 1.2 }),
  again(HOLM, 'leaps', { w: 1.3 }),
];

boss('holmRelit', {
  name: tr('bosses.holmRelit.name'),
  title: tr('bosses.holmRelit.title'),
  line: tr('bosses.holmRelit.line'),
  place: 'wreck',
  hall: 'gale',
  hp: 2420,
  dmg: 20.5,
  sp: 4,
  r: 1.55,
  h: 6.6,
  scale: 1.4,
  soul: 0x4ab4ff,
  swing: 'tide',
  view: { zoom: 1.24, pitch: 0.82 },
  thud: 1.2,
  stride: 0.8,
  stepT: 0.3,
  lift: 0.32,
  pose: (r, e, dt) => {
    holPose(r, e, dt);
    // he stands against it, she does not
    const { a, k, f } = e.lean;
    const tilt = (k * f) / 160;
    r.add('hips', K(a - e.yaw) * -tilt, 0, S(a - e.yaw) * tilt);
    r.add('mast', K(a - e.yaw) * tilt * 2.4, 0, S(a - e.yaw) * -tilt * 2.4);
  },
  ai: (e) => fight(e, MERCY),
  moves: MERCY,

  init: (e) => {
    e.phase = 2; // his old attacks in the strength they had at the end
    e.lean = { a: 0, to: null, k: 0, f: LEAN, hard: 1, t: 0 };
  },

  wake: (e, k) => {
    // her timbers find him
    if (Math.random() < 0.4) {
      const a = Math.random() * TAU;
      const d = 5 * (1 - k) + 1.4;
      fx.art('rubble', e.x + S(a) * d, 0, e.z + K(a) * d, WOOD, 1.2, 0, [0.1, 0.05, 0.02]);
      fx.art('gush', e.x + S(a) * d, 0, e.z + K(a) * d, AQ, 0.9, 0, deep(AQ));
    }
  },

  tick: (e, dt) => {
    if (e.inv <= 1) {
      const o = e.lean;
      if (o.to === null || (o.hard === 1 && o.t > TURNS_AT)) bell(e, (o.to ?? rand(TAU)) + rand(1.4, 2.6));
      heave(e, dt);
    }
    if (e.ghost) return;
    const p = at(e, 'lamp', 0, -0.4, 0);
    fx.lamp(p[0], p[1], p[2], GO, 8, 1.3);
    if (Math.random() < 0.2) {
      const c = at(e, 'c3', rand(-0.9, 0.9), -0.8, -0.2);
      fx.mote(c[0], c[1], c[2], AQ, 0.06, 0.9, -2);
    }
  },
});

// ================================================================ ORMGRATH, the Bare Coil
const SILK = [0.72, 0.66, 0.95];
const SILK2 = [0.16, 0.1, 0.34];
const RIM = 10.2; // from here outward the floor can sink
const PIECES = 8; // so many pieces the rim has
const LEFT = 2; // and so many of them always stay
const PIECE = TAU / PIECES;
const DEEP = [0.05, 0.16, 0.34];
const DEEP2 = [0.005, 0.02, 0.07];
const LIE = 2.9; // seconds her head lies there

const ormPose = poser(
  (r, e) => {
    const t = e.t;
    r.set('head', 0.05 + S(t * 1.3) * 0.05, 0, S(t * 0.8) * 0.08);
    r.set('jaw', 0.12 + S(t * 1.5) * 0.05);
    r.set('ring', S(t * 1.1) * 0.06, 0, S(t * 0.9) * 0.08);
    fans(r, 0.12 + S(t * 1.4) * 0.1, t);
  },
  {
    wind: (r, e) => {
      r.set('head', -0.25);
      r.set('jaw', 0.5);
      fans(r, -0.3, e.t);
    },
    hit: (r, e) => {
      r.set('head', 0.1);
      r.set('jaw', 0.95);
      fans(r, 0.9, e.t);
    },
    swim: (r, e) => {
      r.set('jaw', 0.3);
      fans(r, 0.95, e.t * 2);
    },
    inhale: (r, e) => {
      r.set('head', -0.35);
      r.set('jaw', 0.35);
      fans(r, -0.35, e.t);
    },
    breath: (r, e) => {
      r.set('head', 0.05, 0, S(e.t * 30) * 0.03);
      r.set('jaw', 0.95);
      fans(r, -0.4 + S(e.t * 25) * 0.08, e.t);
    },
    up: (r, e) => {
      r.set('head', -0.5);
      r.set('jaw', 0.65);
      fans(r, -0.4, e.t);
    },
    // she shakes herself, and what hangs in her comes off
    shake: (r, e) => {
      r.set('head', -0.3, S(e.t * 13) * 0.25, S(e.t * 13 + 1) * 0.2);
      r.set('jaw', 0.8);
      r.set('ring', S(e.t * 17) * 0.3, 0, S(e.t * 15) * 0.3);
      fans(r, -0.2 + S(e.t * 19) * 0.3, e.t);
    },
    // stretched out where the floor was
    lie: (r, e) => {
      r.set('head', 0.22, 0.1, 0.2 + S(e.t * 3) * 0.03);
      r.set('jaw', 0.35 + S(e.t * 4) * 0.08);
      r.set('ring', 0.5, 0, 0.35);
      fans(r, 1.05, e.t);
    },
    kneel: (r, e) => {
      r.set('head', 0.5);
      fans(r, 0.95, e.t);
    },
    rise: (r, e) => {
      r.set('head', 0.4 + S(e.t * 9) * 0.05);
      r.set('jaw', 0.2);
      fans(r, 1.2, e.t);
    },
    roar: (r, e) => {
      r.set('head', -0.4, 0, S(e.t * 38) * 0.05);
      r.set('jaw', 1.1);
      r.set('ring', 0, 0, S(e.t * 29) * 0.12);
      fans(r, -0.5 + S(e.t * 34) * 0.1, e.t);
    },
    hurt: (r, e) => {
      r.set('head', -0.4, 0.3, 0.2);
      r.set('jaw', 0.7);
      fans(r, 0.4, e.t);
    },
  },
);
/** every fan she has: below 0 wide open, 1 folded back along her */
function fans(r, k, t) {
  for (const [q, s] of BOTH) {
    r.set('fr' + q, 0, s * k, 0);
    for (const [i, n] of [3, 8, 13].entries()) {
      r.set(`f${n}${q}`, 0, s * (k * 0.9 + 0.05 + S(t * 1.7 - i * 0.8) * 0.14), s * S(t * 1.2 - i) * 0.08);
    }
  }
}

// ------------------------------------------------------------ the floor that is no longer there
const pieceOf = (a) => ((Math.round(a / PIECE) % PIECES) + PIECES) % PIECES;
const isSunk = (e, x, z) => {
  const q = mid();
  return hypot(x - q[0], z - q[1]) > RIM && e.sunk.some((o) => o.i === pieceOf(angOf(x - q[0], z - q[1])));
};
/** how fast she is: the more water there is, the more of the way she swims */
const quick = (e) => 1 + e.sunk.length * 0.04;

function water(e, dt) {
  const q = mid();
  for (const o of e.sunk) {
    o.t += dt;
    const k = Math.min(1, o.t * 1.4);
    const a = o.i * PIECE;
    for (const [d, w] of [
      [12.6, -0.2],
      [12.6, 0.2],
      [15.6, 0],
    ]) {
      const [x, z] = [q[0] + S(a + w) * d, q[1] + K(a + w) * d];
      fx.show('pool', x, 0, z, DEEP, 3.3 * k, a + d, (o.t * 0.6 + w) % 1, 0.9, DEEP2);
    }
    for (const d of [RIM + 0.4, RIM + 3.2]) {
      const beat = d > RIM + 1 ? 0.45 : 0.9;
      // only this piece of the ring: everything else is the gap
      fx.band(FLOW.surf, q[0], q[1], d + S(o.t * 1.3) * 0.15, 0.3, AQ, deep(AQ), beat * k, Math.PI - PIECE * 0.47, a + Math.PI); // prettier-ignore
    }
  }
  e.wade -= dt;
  if (e.wade > 0) return;
  e.wade = 0.25;
  eachHero((p) => {
    if (p.dashT > 0 || !isSunk(e, p.x, p.z)) return;
    afflict(p, 'slow', 0.6, e);
    fx.art('gush', p.x, 0, p.z, AQ, 0.45, 0, deep(AQ));
  });
}

/** a lamp out of her ribs: it breaks, and burns where it lies */
const lampAt = (e, x, z, o = {}) =>
  spot(e, x, z, 1.9, {
    delay: 1,
    m: 0.95,
    draw: fall('lantern', GO, 1.05, 13),
    ...o,
    f: (X, Z) => {
      burst(X, Z, 1.15, GO); // low, so that it hides no warning behind it
      snd({ x: X, z: Z }, 'shatter', 0.5, 1.3);
      zone({ x: X, z: Z, r: 1.35, dur: 3.4, every: 0.4, own: 1, dmg: dmgOf(e, 0.45), from: e, c: GO, draw: ground(GO, 1.35) }); // prettier-ignore
    },
  });

/** what she took off, still in her shape, on its way through the hall */
function skinRun(e, x, z, a, late) {
  const W = 1.75;
  const T = 1.05;
  const V = 21;
  const LONG = 10;
  const q = mid();
  // from one end of the hall to the other
  let back = 0;
  while (back < 30 && G.arena.sdf(x - S(a) * back, z - K(a) * back) < -0.4) back += 0.5;
  let len = 0;
  const [x0, z0] = [x - S(a) * back, z - K(a) * back];
  while (len < 40 && G.arena.sdf(x0 + S(a) * (len + 1), z0 + K(a) * (len + 1)) < -0.4) len += 0.5;
  const hit = new Set();
  const line = (d) => {
    const w = S(d * 0.85) * 1.05;
    return [x0 + S(a) * d + K(a) * w, z0 + K(a) * d - S(a) * w];
  };
  let loud = false;
  zone({
    x: q[0],
    z: q[1],
    r: 1,
    dur: late + T + (len + LONG) / V,
    every: 99,
    own: 1,
    from: e,
    move: (o) => {
      const d = (o.t - late - T) * V;
      if (d < 0) return;
      if (!loud) {
        loud = true;
        snd({ x: x0, z: z0 }, 'swing2', 1, 0.6);
        snd({ x: x0, z: z0 }, 'water', 0.6, 1.4);
      }
      eachHero((p) => {
        const along = (p.x - x0) * S(a) + (p.z - z0) * K(a);
        const off = (p.x - x0) * K(a) - (p.z - z0) * S(a);
        if (hit.has(p) || Math.abs(off) > W + 0.2 || along > d || along < d - LONG) return;
        if (hurtHero(p, dmgOf(e, 1), e)) hit.add(p);
      });
    },
    draw: (o) => {
      const t = o.t - late;
      if (t < 0) return;
      const d = Math.max(0, (t - T) * V);
      const from = Math.max(0, d - LONG);
      if (len > from) fx.line(x0 + S(a) * from, z0 + K(a) * from, a, len - from, W, RED, 0.9, Math.min(1, t / T));
      if (!d) return;
      const N = 7;
      for (let i = 0; i < N; i++) {
        const [u, v] = [d - (i * LONG) / N, d - ((i + 1) * LONG) / N];
        if (v > len || u < 0) continue;
        const [p, r] = [line(Math.min(len, u)), line(Math.max(0, v))];
        fx.ray(FLOW.flesh, p[0], 0.8, p[1], r[0], 0.8, r[1], 0.62 * (1 - i * 0.09), SILK, SILK2, 0.85);
      }
    },
  });
}

/** where the figure of eight goes: k from 0 to 1 is once round */
const eight = (a, k) => {
  const q = mid();
  const w = k * TAU;
  const d = 1 + S(w) ** 2;
  const u = (12.4 * K(w)) / d;
  const v = (15.5 * S(w) * K(w)) / d;
  return [q[0] + S(a) * u + K(a) * v, 0, q[1] + K(a) * u - S(a) * v];
};

const onFire = (e) => {
  for (let n = 0; n < 2; n++) {
    const q = e.pts[1 + Math.floor(Math.random() * 20)];
    if (q[1] > -0.5)
      fx.art('blaze', q[0], Math.max(0, q[1] - 0.6), q[2], GO, 0.85, 0, deep(GO), Math.random() < 0.5, 0.5);
  }
};

const LETGO = [
  {
    // round and round you, and the ring comes closer. There is one way out of it
    n: 'constrict',
    w: 2.1,

    *f(e) {
      const q = mid();
      const p = e.target;
      const far = hypot(p.x - q[0], p.z - q[1]);
      const m = Math.min(1, 4.5 / Math.max(far, 0.1));
      const [cx, cz] = [q[0] + (p.x - q[0]) * m, q[1] + (p.z - q[1]) * m];
      const R = 8.4;
      const V = 5.6;
      const HALF = 0.46;
      go(e, 'swim');
      e.rearT = 0.6;
      const a0 = angOf(e.x - cx, e.z - cz);
      const way = rand() < 0.5 ? 1 : -1;
      snd(e, 'water', 0.9, 0.7);
      G.ui?.bark(e.def.name, tr('bosses.ormgrathRelit.bark.closer'));
      const rings = [];
      let gap = aimAt(p, 0, { x: cx, z: cz, vx: 0, vz: 0 }) + rand(-0.6, 0.6);
      const ringOf = (at) => {
        gap += (rand() < 0.5 ? 1 : -1) * rand(0.9, 1.5);
        rings.push({ t: -0.9, at, gap, hit: new Set() });
      };
      for (let i = 0; i < 4; i++) ringOf(0.25 + i * 1.5);
      const T = 0.25 + 3 * 1.5 + 0.9 + R / V;
      const path = [];
      const turns = (T * 17 * quick(e)) / (TAU * R);
      const n = Math.round(turns * 28);
      for (let i = 0; i <= n; i++) {
        const a = a0 + way * (i / n) * turns * TAU;
        path.push([cx + S(a) * (R + 0.9), 0, cz + K(a) * (R + 0.9)]);
      }
      let t = 0;
      zone({
        x: cx,
        z: cz,
        r: 1,
        dur: T,
        every: 99,
        own: 1,
        from: e,
        move: (o, dt) => {
          t += dt;
          for (const g of rings) {
            if (t < g.at) continue;
            g.t += dt;
            if (g.t < 0) continue;
            const r = R - g.t * V;
            if (r < 0.5) continue;
            eachHero((h) => {
              const d = hypot(h.x - cx, h.z - cz);
              if (g.hit.has(h) || Math.abs(d - r) > 0.55) return;
              if (d > 0.9 && Math.abs(angDiff(g.gap, angOf(h.x - cx, h.z - cz))) < HALF) return;
              if (hurtHero(h, dmgOf(e, 0.95), e)) g.hit.add(h);
            });
          }
        },
        draw: () => {
          for (const g of rings) {
            if (t < g.at) continue;
            const r = R - Math.max(0, g.t) * V;
            if (r < 0.5) continue;
            const k = clamp(1 + g.t / 0.9, 0, 1);
            fx.gapRing(cx, cz, r + 0.4, RED, 0.35 + k * 0.6, 0.85 / (r + 0.4), HALF, g.gap);
            if (g.t > 0) fx.band(FLOW.surf, cx, cz, r, 0.55, PK, deep(PK), 1.4, HALF, g.gap);
          }
        },
      });
      e.hot = 0.6;
      yield* swim(e, path, 17 * quick(e), { turn: 9 });
      e.hot = 0;
      e.rearT = 4.4;
      yield* watch(e, 0.8);
    },
  },
  {
    // every lamp of the ballroom, one after another
    n: 'chandelier',
    w: 1.8,

    *f(e) {
      go(e, 'shake', 10);
      e.rearT = 5.6;
      snd(e, 'shatter', 0.8, 0.8);
      yield* wait(e, 0.6, () => turn(e));
      const p = e.target;
      // a ring of them round you, and you may not stand still in the middle of it
      const a0 = rand(TAU);
      const [x0, z0] = [p.x, p.z];
      for (let i = 0; i < 8; i++) {
        const a = a0 + (i / 8) * TAU;
        const [x, z] = [x0 + S(a) * 5.2, z0 + K(a) * 5.2];
        if (i % 4 !== 3 && G.arena.sdf(x, z) < -0.5) lampAt(e, x, z, { wait: i * 0.05 });
      }
      yield* wait(e, 0.5);
      for (let i = 0; i < 16; i++) {
        const a = rand(TAU);
        const d = i % 3 ? rand(2.2, 9) : 0;
        const [x, z] = [p.x + p.vx * 0.25 + S(a) * d, p.z + p.vz * 0.25 + K(a) * d];
        if (G.arena.sdf(x, z) < -0.5) lampAt(e, x, z);
        yield* wait(e, 0.17, () => turn(e, 3));
      }
      yield* wait(e, 1.2);
    },
  },
  {
    // it is empty, and it still knows how she moved
    n: 'skin',
    w: 1.9,

    *f(e) {
      go(e, 'up', 9);
      e.rearT = 6;
      snd(e, 'charge', 0.7, 1.2);
      yield* wait(e, 0.45, () => turn(e));
      const a = rand(TAU);
      for (let i = 0; i < 5; i++) {
        const p = e.target;
        const side = a + i * 1.2566 * 2;
        skinRun(e, p.x + p.vx * 0.3, p.z + p.vz * 0.3, side, 0);
        if (i === 4) skinRun(e, p.x, p.z, side + Math.PI / 2, 0.25);
        yield* wait(e, 0.72, () => turn(e, 4));
      }
      yield* wait(e, 1.5, () => turn(e, 3));
    },
  },
  {
    // the figure lies on the floor before she dances it, twice, and she burns
    n: 'lastDance',
    w: 1.7,

    *f(e) {
      const q = mid();
      const a = angOf(e.x - q[0], e.z - q[1]);
      G.ui?.bark(e.def.name, tr('bosses.ormgrathRelit.bark.dance'));
      go(e, 'swim');
      e.rearT = 0.6;
      const N = 26;
      const mark = (from, to, alpha, k) => {
        for (let i = 0; i < N; i++) {
          const m = i / N;
          if (m < from || m > to) continue;
          const [p, r] = [eight(a, i / N), eight(a, (i + 1) / N)];
          const l = hypot(r[0] - p[0], r[2] - p[2]);
          fx.line(p[0], p[2], angOf(r[0] - p[0], r[2] - p[2]), l * 1.1, 1.35, RED, alpha, k);
        }
      };
      yield* swim(e, [eight(a, 0)], 14 * quick(e), { f: () => mark(0, 1, 0.5, 0.2) });
      snd(e, 'charge', 0.9, 0.8);
      yield* wait(e, 0.85, (k) => mark(0, 1, 0.95, 0.2 + k * 0.8));
      e.hot = 1;
      snd(e, 'fire', 1, 0.6);
      const ROUNDS = 2;
      const steps = 44 * ROUNDS;
      const path = [...Array(steps)].map((_, i) => eight(a, (i + 1) / 44));
      let now = 0;
      let next = 0.6;
      yield* swim(e, path, 18.5 * quick(e), {
        turn: 11,
        at: (i) => (now = (i + 1) / 44),
        f: (d) => {
          const m = now % 1;
          mark(m, Math.min(1, m + 0.4), 0.6, 1);
          if (now < ROUNDS - 1 && m > 0.6) mark(0, m - 0.6, 0.6, 1);
          onFire(e);
          next -= d;
          if (next > 0) return;
          next = 0.62;
          const p = e.target;
          lampAt(e, p.x + rand(-1.5, 1.5), p.z + rand(-1.5, 1.5));
        },
      });
      e.hot = 0;
      e.rearT = 4.4;
      go(e, 'hurt', 6);
      yield* wait(e, 1.1);
    },
  },
  {
    // she lets go of a piece of it, and it takes her head down with it
    n: 'courtFalls',
    w: 2.4,

    *f(e) {
      const q = mid();
      const p = e.target;
      const here = angOf(p.x - q[0], p.z - q[1]);
      const free = [...Array(PIECES)].map((_, i) => i).filter((i) => !e.sunk.some((o) => o.i === i));
      const near = (i) => Math.abs(angDiff(here, i * PIECE));
      const i = free.sort((m, n) => near(m) - near(n))[0];
      const a = i * PIECE;
      const put = (d, w = 0) => [q[0] + S(a + w) * d, q[1] + K(a + w) * d];
      const stand = put(4.5);
      go(e, 'swim');
      e.rearT = 3;
      yield* swim(e, [[stand[0], 0, stand[1]]], 15 * quick(e));
      go(e, 'up', 9);
      e.rearT = 7;
      e.rearK = 6;
      snd(e, 'roar', 0.8, 0.8);
      G.ui?.bark(e.def.name, tr('bosses.ormgrathRelit.bark.letGo'));
      const falls = [put(13, -0.25), put(13, 0.25), put(16), put(10)];
      yield* wait(e, 1.3, (k) => {
        e.yaw = angTo(e.yaw, a, 8 * e.dt);
        for (const [x, z] of falls) fx.circ(x, z, 3.1, RED, 0.95, k);
        fx.line(e.x, e.z, a, 6.5, 1.5, RED, 0.95, k);
        fx.shake(k * 0.15);
      });
      go(e, 'hit', 34);
      e.rearK = 15;
      e.rearT = 0.1;
      const lies = put(10.2);
      const [x0, z0] = [e.x, e.z];
      yield* swim(e, [[lies[0], 0, lies[1]]], 34);
      eachHero((h) => {
        const o = { x: h.x, z: h.z, r: 0.3 };
        const under = falls.some(([x, z]) => hypot(h.x - x, h.z - z) < 3.25) || inLine(o, x0, z0, a, 6.5, 1.5);
        if (under) hurtHero(h, dmgOf(e, 1.5), e);
      });
      crash(e, lies[0], lies[1], 3.4, { c: AQ });
      for (const [x, z] of falls) {
        plunge(x, z, 1.25, AQ);
        fx.art('rubble', x, 0, z, SILK, 2, 0, SILK2, x > z);
      }
      snd(e, 'boom', 1, 0.5);
      snd(e, 'water', 1, 0.5);
      fx.shake(1);
      if (e.sunk.length < PIECES - LEFT) e.sunk.push({ i, t: 0 });
      else e.sunk = [...e.sunk.slice(1), { i, t: 0 }]; // the oldest one comes up again
      go(e, 'lie', 12);
      e.vuln = LIE;
      yield* wait(e, LIE);
      e.rearK = 4;
      go(e, null);
      yield* watch(e, 0.7);
    },
  },
  again(ORM, 'lunge', { w: 1.4 }),
  again(ORM, 'pearls', { w: 1.1 }),
];

boss('ormgrathRelit', {
  name: tr('bosses.ormgrathRelit.name'),
  title: tr('bosses.ormgrathRelit.title'),
  line: tr('bosses.ormgrathRelit.line'),
  place: 'reef',
  hall: 'gala',
  hp: 2300,
  dmg: 20.5,
  sp: 4.4,
  free: true,
  r: 1.9,
  h: 6.4,
  top: 8,
  scale: 1.25,
  soul: 0xffc8f0,
  hue: 0xff8ae0,
  view: { zoom: 1.28, pitch: 0.82 },
  pose: ormPose,
  solve: coil,
  ai: (e) => fight(e, LETGO, prowl),
  moves: LETGO,

  init: (e) => {
    e.phase = 2; // her old attacks in the strength they had at the end
    e.sunk = [];
    e.wade = 0;
  },

  wake: (e, k) => {
    // the old skin comes off her all along
    if (!e.pts || Math.random() > 0.6) return;
    const q = e.pts[Math.floor(k * 20)];
    fx.art('puff', q[0], Math.max(0.2, q[1] - 0.5), q[2], SILK, 1.5, 0, SILK2, Math.random() < 0.5, 0.9);
    if (Math.random() < 0.5) fx.art('rubble', q[0], 0, q[2], [0.3, 0.28, 0.6], 1.2, 0, SILK2);
  },

  tick: (e, dt) => {
    if (e.inv <= 1) water(e, dt);
    drag(e, GO);
    if (e.pts && Math.random() < 0.2) {
      const q = e.pts[Math.floor(Math.random() * 20)];
      if (q[1] > -1) fx.mote(q[0], q[1], q[2], GO, 0.06, 1.6, 0.7);
    }
  },
});

// ================================================================ YSMERE and PARTNER
const LOW = [0.26, 0.02, 0.2];
const CURTSY = 3.2; // seconds of the bow
const WIDE = 8.4; // how far from the middle they like to dance
const UNDER = 2.3; // so close to a gown it does not reach

/** the hub they both dance round, usually the middle of the hall */
const hubOf = (e) => e.hub || mid();
const opposite = (e) => {
  const [x, z] = hubOf(e);
  return [2 * x - e.x, 2 * z - e.z];
};
/** both of them, where they stand and look */
const pair = (e) =>
  e.mate && !e.mate.dead ? [e, { x: e.mate.x, z: e.mate.z, yaw: e.mate.yaw, h: e.h, r: e.r, def: e.def }] : [e];

/** who of the two is closer to the hero, and which way she has to look so that this one looks at them */
function leader(e) {
  const m = e.mate;
  const other = m && !m.dead && dist(m, e.target) < dist(e);
  const who = other ? m : e;
  return { who, turned: other ? Math.PI : 0, aim: angOf(e.target.x - who.x, e.target.z - who.z) };
}

const look = (e, k = 7) => {
  const { turned, aim } = leader(e);
  e.yaw = angTo(e.yaw, aim + turned, k * e.dt);
};

/** the closer one goes up to the hero; the other one has to go along */
function* glide(e, r, max = 2, sp = 1) {
  let k = 0;
  go(e, null);
  while (k < max) {
    const { who, turned, aim } = leader(e);
    if (hypot(e.target.x - who.x, e.target.z - who.z) < r) return;
    k += e.dt;
    look(e);
    move(e, aim + turned, e.def.sp * sp);
    yield;
  }
}

/** she goes to a place in this time, and so the partner to the other */
function* sweepTo(e, x, z, t, f) {
  const [x0, z0] = [e.x, e.z];
  yield* wait(e, t, (k) => {
    const u = k * k * (3 - 2 * k);
    e.x = x0 + (x - x0) * u;
    e.z = z0 + (z - z0) * u;
    f?.(k);
  });
}

/** the partner fades out and stands opposite her again */
function* regroup(e, t = 0.24) {
  const m = e.mate;
  if (m) {
    yield* wait(e, t, (k) => (m.fadeV = k));
    vanish(m);
  }
  e.hub = null;
  e.apart = false;
  yield* wait(e, t, (k) => m && (m.fadeV = 1 - k));
  if (m) m.fadeV = 0;
}

/** one blow, made twice */
function* together(e, o) {
  go(e, o.wind || 'wind', 11);
  yield* wait(e, o.t, (k) => {
    if (k < 0.5) look(e, 8);
    for (const p of pair(e)) fx.cone(p.x, p.z, o.r, p.yaw, o.half, RED, 0.95, k);
  });
  go(e, o.hit || 'hit', 42);
  e.kx += S(e.yaw) * (o.lunge || 0);
  e.kz += K(e.yaw) * (o.lunge || 0);
  snd(e, o.snd || 'swing2', 0.6);
  const both = pair(e);
  for (const p of both) gash(p, p.x, p.z, p.yaw, o.r, o.dir || 1, PK, 'cut');
  const inside = (h, p) => heroInside(h, { shape: 'cone', x: p.x, z: p.z, r: o.r, ang: p.yaw, half: o.half });
  eachHero((h) => both.some((p) => inside(h, p)) && hurtHero(h, dmgOf(e, o.m || 1), e));
  yield* wait(e, o.rec ?? 0.12);
}

/** the gown: how far each breadth stands out, and its ripple */
const cloth = (r, e, open, low = open * 0.5) => {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const w = open + S(e.t * 2.1 - i * 1.6) * 0.06;
    const l = low + S(e.t * 2.1 - i * 1.6 - 0.9) * 0.1;
    r.set('s' + i, -K(a) * w, 0, S(a) * w);
    r.set('q' + i, -K(a) * l, 0, S(a) * l);
  }
};

const dance = poser(
  (r, e) => {
    const { t, moveAmt: m } = e;
    r.pos('hips', S(t * 1.1) * 0.05, S(t * 2.2) * 0.04, 0);
    r.set('hips', 0.03 + m * 0.14, S(t * 1.1) * 0.12, S(t * 1.1) * 0.05);
    r.set('torso', 0.02 + m * 0.05, 0, -S(t * 1.1) * 0.05);
    r.set('chest', -0.06 + S(t * 2.2) * 0.02, -0.12 - S(t * 1.1) * 0.08);
    r.set('head', 0.04, 0.12 + S(t * 0.7) * 0.1, S(t * 1.1) * 0.1);
    r.set('ruff', -0.1 + S(t * 1.4) * 0.05);
    r.set('armL', -0.7, 0, 0.95 + S(t * 1.1) * 0.08);
    r.set('foreL', -0.7);
    r.set('haL', -0.3);
    r.set('armR', -0.15, 0, -0.55);
    r.set('foreR', -0.35);
    r.set('wpn', 0.55);
    cloth(r, e, 0.03 + m * 0.12);
  },
  {
    wind: {
      hips: [0, -0.4, 0],
      torso: [0, -0.35, 0],
      chest: [-0.05, -0.45, 0],
      head: [0, 0.95, 0],
      armR: [-1.5, 0, -1.3],
      foreR: [-0.7],
      wpn: [-0.4],
      armL: [-1.1, 0, 0.3],
    },
    hit: {
      hips: [0.14, 0.4, 0],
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
      hips: [0, 0.4, 0],
      torso: [0, 0.4, 0],
      chest: [0, 0.35, 0],
      head: [0, -0.8, 0],
      armR: [-1.4, 1.0, 0.7],
      foreR: [-1.0],
      wpn: [0.1],
      armL: [0.2, 0, 1.1],
    },
    hit2: {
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
      $hips: [0, 0.15, 0],
      torso: [-0.14],
      chest: [-0.22],
      head: [-0.25],
      armR: [-3.0, 0, 0.05],
      foreR: [-0.05],
      wpn: [-1.35],
      armL: [-2.4, 0, 0.8],
      foreL: [-0.4],
    },
    slam: (r, e) => {
      r.pos('hips', 0, -0.55, 0);
      r.set('hips', 0.3);
      r.set('chest', 0.35);
      r.set('head', -0.4);
      r.set('armR', -1.1, 0, 0.1);
      r.set('foreR', 0);
      r.set('wpn', 0.35);
      r.set('armL', 0.5, 0, 1.3);
      cloth(r, e, 0.42, 0.1);
    },
    aim: {
      hips: [0.05, -0.55, 0],
      chest: [0, -0.45, 0],
      head: [0, 0.95, 0],
      armR: [-1.2, -0.5, -0.4],
      foreR: [-1.4],
      wpn: [1.0],
      armL: [-1.5, 0.3, 0.2],
      foreL: [-0.05],
    },
    // on the way across: flat over the floor, the needle in front
    pas: (r, e) => {
      r.pos('hips', 0, -0.2, 0.2);
      r.set('hips', 0.6);
      r.set('torso', 0.1, 0.3);
      r.set('chest', 0, 0.35);
      r.set('head', -0.6, -0.5);
      r.set('armR', -1.95, 0.2, 0.1);
      r.set('foreR', 0);
      r.set('wpn', -0.15);
      r.set('armL', 0.9, 0, 0.8);
      r.set('foreL', -0.1);
      cloth(r, e, -0.05, 0.25);
      for (let i = 0; i < 8; i++) r.add('s' + i, 0.5);
    },
    // hands together above, and somebody goes up
    throw: {
      hips: [-0.1],
      torso: [-0.1],
      chest: [-0.35],
      head: [-0.45],
      armR: [-2.7, 0, -0.35],
      foreR: [-0.2],
      wpn: [0.9],
      armL: [-2.7, 0, 0.35],
      foreL: [-0.2],
    },
    lifted: (r, e) => {
      r.set('hips', -0.25);
      r.set('torso', -0.2);
      r.set('chest', -0.3);
      r.set('head', -0.5);
      r.set('armR', -2.2, 0, -1.1);
      r.set('foreR', -0.1);
      r.set('wpn', -0.8);
      r.set('armL', -1.6, 0, 1.4);
      r.set('foreL', -0.1);
      cloth(r, e, 0.65, 0.5);
    },
    // round and round, the needle out to the side
    turn: (r, e) => {
      r.set('hips', 0.05, 0, 0.08);
      r.set('chest', -0.1);
      r.set('head', -0.1, 0.4);
      r.set('armR', -0.25, 0, -1.5);
      r.set('foreR', -0.05);
      r.set('wpn', 0.1, -1.2);
      r.set('armL', -0.3, 0, 1.5);
      r.set('foreL', -0.3);
      cloth(r, e, 0.38, 0.3);
    },
    gather: (r, e) => {
      r.pos('hips', 0, -0.35, 0);
      r.set('chest', 0.35);
      r.set('head', 0.3);
      r.set('armR', -0.6, 0.6, 0.5);
      r.set('foreR', -1.2);
      r.set('armL', -0.6, -0.6, -0.5);
      r.set('foreL', -1.2);
      cloth(r, e, -0.12, -0.25);
    },
    curtain: (r, e) => {
      r.pos('hips', 0, 0.1, 0);
      r.set('chest', -0.3);
      r.set('head', -0.3);
      r.set('armR', -0.4, 0, -1.6);
      r.set('foreR', -0.05);
      r.set('armL', -0.4, 0, 1.6);
      r.set('foreL', -0.05);
      cloth(r, e, 0.8, 0.55);
    },
    bow: (r, e) => {
      r.pos('hips', 0, -0.75, 0);
      r.set('hips', 0.25);
      r.set('torso', 0.35);
      r.set('chest', 0.45 + S(e.t * 1.4) * 0.03);
      r.set('head', 0.55);
      r.set('armR', 0.55, 0, -1.15);
      r.set('foreR', -0.15);
      r.set('wpn', 0.6);
      r.set('armL', -0.5, -0.7, -0.1);
      r.set('foreL', -1.4);
      cloth(r, e, 0.5, 0.15);
    },
    rise: (r, e) => {
      r.set('chest', -0.2);
      r.set('head', 0.35, S(e.t * 0.9) * 0.2);
      r.set('armR', -0.4, 0, -0.9);
      r.set('foreR', -0.4);
      r.set('armL', -0.9, 0, 1.2);
      r.set('foreL', -0.5);
      cloth(r, e, 0.25, 0.2);
    },
    roar: (r, e) => {
      r.pos('hips', 0, 0.2, 0);
      r.set('chest', -0.45);
      r.set('head', -0.4, 0, S(e.t * 36) * 0.05);
      r.set('armR', -1.0, 0, -1.5);
      r.set('foreR', -0.2);
      r.set('armL', -1.0, 0, 1.5);
      r.set('foreL', -0.2);
      cloth(r, e, 0.7, 0.4);
    },
    kneel: (r, e) => {
      r.pos('hips', 0, -0.9, 0);
      r.set('chest', 0.5);
      r.set('head', 0.5);
      r.set('armR', -0.7, 0, -0.4);
      r.set('foreR', -0.6);
      r.set('armL', -0.7, 0, 0.4);
      r.set('foreL', -0.6);
      cloth(r, e, 0.6, 0.1);
    },
    hurt: { chest: [-0.4], head: [-0.5], armL: [0.3, 0, 1.1], armR: [0.3, 0, -1.1] },
  },
);

/** what is left for her is right for the partner */
const flip = (n) => {
  if (n === 'wpn') return 'haL';
  if (n === 'haL') return 'wpn';
  if (/^[sq]\d$/.test(n)) return n[0] + ((8 - Number(n[1])) % 8);
  return n.replace(/[LR]$/, (q) => (q === 'L' ? 'R' : 'L'));
};
const FLIP = Object.fromEntries(['armL', 'armR', 'foreL', 'foreR', 'haL', 'wpn', ...[...Array(8)].flatMap((_, i) => ['s' + i, 'q' + i])].map((n) => [n, flip(n)])); // prettier-ignore
const glass = new WeakMap();
/** a rig that does in a mirror what it is told */
function mirrored(r) {
  if (!glass.has(r)) {
    const to = (n) => FLIP[n] || n;
    glass.set(r, {
      ix: r.ix,
      names: r.names,
      zero: () => r.zero(),
      set: (n, x = 0, y = 0, z = 0) => r.set(to(n), x, -y, -z),
      add: (n, x = 0, y = 0, z = 0) => r.add(to(n), x, -y, -z),
      pos: (n, x = 0, y = 0, z = 0) => r.pos(to(n), -x, y, z),
    });
  }
  return glass.get(r);
}

DEF.partner = {
  name: tr('bosses.partner.name'),
  hp: 9999,
  dmg: 0,
  sp: 0,
  fixed: true,
  mass: 9,
  r: 0.95,
  h: 3.9,
  cost: 0,
  scale: 1.5,
  soul: 0xff8ae0,
  swing: 'cut',
  pose: (r, e, dt) => dance(mirrored(r), e, dt),
};

/** the partner does what she does, on the other side */
function mimic(e) {
  const m = e.mate;
  if (!m || m.dead) return;
  m.t = e.t;
  m.moveAmt = e.moveAmt;
  m.ghost = true; // nobody can strike what is only a reflection
  if (e.apart) return;
  // out of her gown beside her, and once she is up away to the other side
  if (e.inv <= 1) e.parted = Math.min(1, (e.parted || 0) + (e.dt || 0) * 1.4);
  const k = e.parted || 0;
  const u = k * k * (3 - 2 * k);
  const [x, z] = opposite(e);
  const [bx, bz] = [e.x + K(e.yaw) * 3.4, e.z - S(e.yaw) * 3.4];
  m.x = bx + (x - bx) * u;
  m.z = bz + (z - bz) * u;
  m.yaw = e.yaw + Math.PI * u;
  m.spinA = -(e.spinA || 0);
  m.hop = e.hop;
  m.fadeV = e.fadeV;
  m.pn = e.stun > 0 ? 'hurt' : e.pn;
}

const DUET = [
  {
    // three cuts, and each of them is made twice
    n: 'duet',
    w: 2,

    *f(e) {
      yield* glide(e, 4.4, 1.8, 1.4);
      yield* together(e, { r: 5.4, half: 1, t: 0.76, lunge: 5 });
      yield* together(e, { r: 5.4, half: 1, t: 0.52, lunge: 5, wind: 'wind2', hit: 'hit2', dir: -1 });
      yield* together(e, { r: 6.2, half: 1.2, t: 0.85, lunge: 6, wind: 'up', m: 1.2, rec: 0.6, snd: 'heavy' });
    },
  },
  {
    // both cross the hall, and they meet in the middle
    n: 'pasDeDeux',
    w: 1.8,

    *f(e) {
      for (let j = 0; j < 4; j++) {
        const [x, z] = hubOf(e);
        const at0 = angOf(e.x - x, e.z - z);
        // a line through the middle and through the hero
        let a = angOf(e.target.x - x, e.target.z - z);
        if (Math.abs(angDiff(at0, a)) > Math.PI / 2) a += Math.PI;
        go(e, 'aim', 10);
        const d0 = hypot(e.x - x, e.z - z);
        const T = j ? 0.68 : 0.95;
        yield* wait(e, T, (k) => {
          const u = Math.min(1, k / 0.55);
          const w = at0 + angDiff(at0, a) * u * u * (3 - 2 * u);
          const d = d0 + (WIDE - d0) * u;
          e.x = x + S(w) * d;
          e.z = z + K(w) * d;
          e.yaw = w + Math.PI;
          fx.line(x + S(a) * (WIDE + 1.4), z + K(a) * (WIDE + 1.4), a + Math.PI, WIDE * 2 + 2.8, 1.4, RED, 0.95, k);
        });
        go(e, 'pas', 40);
        snd(e, 'dash', 0.8, 0.9);
        snd(e, 'swing2', 0.6, 0.8);
        for (const p of pair(e)) fx.art('lance', p.x, 1.1, p.z, PK, WIDE * 1.5, p.yaw, LOW);
        const seen = new Set();
        yield* wait(e, 0.36, (k) => {
          const d = WIDE * (1 - 2 * k);
          e.x = x + S(a) * d;
          e.z = z + K(a) * d;
          eachHero((h) => {
            const near = pair(e).some((p) => hypot(h.x - p.x, h.z - p.z) < 1.75);
            if (near && !seen.has(h) && hurtHero(h, dmgOf(e, 1.1), e)) seen.add(h);
          });
        });
        yield* wait(e, 0.16);
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // one throws the other
    n: 'lift',
    w: 1.6,
    if: (e) => e.mate && !e.mate.dead,

    *f(e) {
      const m = e.mate;
      e.apart = true;
      for (let j = 0; j < 3; j++) {
        const [up, base] = j % 2 ? [e, m] : [m, e];
        const [x0, z0] = [up.x, up.z];
        const near = angOf(x0 - base.x, z0 - base.z);
        base.pn = 'throw';
        up.pn = 'gather';
        snd(e, 'charge', 0.5, 1.2 + j * 0.15);
        yield* wait(e, 0.42, (k) => {
          up.x = x0 + (base.x + S(near) * 1.1 - x0) * k * k;
          up.z = z0 + (base.z + K(near) * 1.1 - z0) * k * k;
          base.yaw = angTo(base.yaw, angOf(e.target.x - base.x, e.target.z - base.z), 6 * e.dt);
        });
        up.pn = 'lifted';
        const [x1, z1] = [up.x, up.z];
        let [tx, tz] = [e.target.x, e.target.z];
        snd(e, 'dash', 0.8, 0.7);
        yield* wait(e, 1, (k) => {
          if (k < 0.32) [tx, tz] = [e.target.x, e.target.z];
          up.x = x1 + (tx - x1) * k;
          up.z = z1 + (tz - z1) * k;
          up.hop = S(Math.PI * k) * 5 + 1.6 * (1 - k);
          up.yaw = angOf(tx - x1, tz - z1);
          fx.circ(tx, tz, 3.2, RED, 0.95, k);
        });
        up.hop = 0;
        up.pn = 'slam';
        crash(e, tx, tz, 3, { c: PK });
        eachHero((h) => hypot(h.x - tx, h.z - tz) < 3.4 && hurtHero(h, dmgOf(e, 1.25), e));
        if (j === 2) shockring(tx, tz, { r0: 3, r1: 13, v: 9, dmg: dmgOf(e, 0.8), from: e, c: PK });
        yield* wait(e, 0.3);
      }
      yield* regroup(e);
      go(e, null);
      yield* wait(e, 0.6);
    },
  },
  {
    // round you, and closer and closer
    n: 'promenade',
    w: 1.5,

    *f(e) {
      const [mx, mz] = mid();
      const T = 4.6;
      const dir = rand() < 0.5 ? 1 : -1;
      let r = hypot(e.x - mx, e.z - mz);
      let a = angOf(e.x - mx, e.z - mz);
      e.hub = [mx, mz];
      go(e, 'turn', 10);
      G.ui?.bark(e.def.name, tr('bosses.ysmereRelit.bark.closer'));
      const step = (k, sp) => {
        const h = e.hub;
        const f = 2.6 * e.dt * Math.min(1, k * 3);
        h[0] = clamp(h[0] + clamp(e.target.x - h[0], -f, f), mx - 5, mx + 5);
        h[1] = clamp(h[1] + clamp(e.target.z - h[1], -f, f), mz - 5, mz + 5);
        a += dir * sp * e.dt;
        e.x = h[0] + S(a) * r;
        e.z = h[1] + K(a) * r;
        e.yaw = a + dir * (Math.PI / 2);
      };
      const r0 = r;
      yield* wait(e, 0.7, (k) => {
        r = r0 + (7.6 - r0) * k;
        step(0.1, 0.9 * k);
        for (const p of pair(e)) fx.circ(p.x, p.z, 2.5, RED, 0.9, k);
      });
      snd(e, 'swing1', 0.6, 0.7);
      let beat = 0;
      yield* wait(e, T, (k) => {
        r = 7.6 - 3.5 * k;
        step(k + 0.3, 1.05 + k * 1.75);
        for (const p of pair(e)) fx.circ(p.x, p.z, 2.5, RED, 0.9, 1);
        eachHero((h) => pair(e).some((p) => hypot(h.x - p.x, h.z - p.z) < 2.4) && hurtHero(h, dmgOf(e, 0.9), e));
        if ((beat += e.dt) < 0.3) return;
        beat = 0;
        for (const p of pair(e)) fx.art('reapround', p.x, 0.6, p.z, PK, 2, rand(TAU), LOW, dir < 0);
        snd(e, 'swing1', 0.35, 0.9 + k * 0.5);
      });
      const [x, z] = e.hub;
      go(e, 'up', 14);
      yield* wait(e, 0.8, (k) => {
        e.yaw = angTo(e.yaw, angOf(x - e.x, z - e.z), 9 * e.dt);
        fx.circ(x, z, 3.5, RED, 0.95, k);
      });
      go(e, 'slam', 40);
      crash(e, x, z, 3.4, { c: PK });
      eachHero((h) => hypot(h.x - x, h.z - z) < 3.7 && hurtHero(h, dmgOf(e, 1.3), e));
      yield* wait(e, 0.5);
      yield* regroup(e);
      yield* wait(e, 0.4);
    },
  },
  {
    // two gowns sweep the floor. Under the arms of either there is room
    n: 'curtain',
    w: 1.6,

    *f(e) {
      for (let j = 0; j < 2; j++) {
        const [x, z] = hubOf(e);
        const a = angOf(e.x - x, e.z - z);
        go(e, 'gather', 9);
        yield* sweepTo(e, x + S(a) * 6, z + K(a) * 6, 0.35, () => look(e, 5));
        const FAR = 9;
        const [m, th] = [(FAR + UNDER) / 2, (FAR - UNDER) / 2];
        yield* wait(e, j ? 0.95 : 1.15, (k) => {
          for (const p of pair(e)) {
            fx.ring(p.x, p.z, FAR, RED, 0.5 + k * 0.5, (2 * th) / FAR);
            fx.ring(p.x, p.z, FAR, RED, 0.95, 0.03);
            fx.ring(p.x, p.z, UNDER + 0.1, GO, 0.4 + k * 0.4, 0.07);
          }
        });
        go(e, 'curtain', 30);
        snd(e, 'wave', 0.9, 0.8);
        fx.shake(0.4);
        const both = pair(e);
        for (const p of both) {
          fx.ripple(FLOW.surf, p.x, p.z, UNDER, FAR, 0.5, PK, LOW, 1);
          fx.art('tideround', p.x, 0.3, p.z, PK, m + th * 0.6, rand(TAU), LOW);
        }
        eachHero((h) => {
          const d = both.map((p) => hypot(h.x - p.x, h.z - p.z));
          if (Math.min(...d) > UNDER + 0.25 && Math.min(...d) < FAR + 0.2) hurtHero(h, dmgOf(e, 1.2), e);
        });
        yield* wait(e, 0.4, (k) => (e.spinA = k * TAU));
        e.spinA = 0;
      }
      yield* wait(e, 0.8);
    },
  },
  {
    // petals from both sides at once
    n: 'petals',
    w: 1.3,

    *f(e) {
      for (let i = 0; i < 4; i++) {
        const w = i % 2 ? -1 : 1;
        go(e, w > 0 ? 'wind' : 'wind2', 12);
        yield* wait(e, i ? 0.52 : 0.8, (k) => {
          if (k < 0.6) look(e, 8);
          for (const p of pair(e)) fx.cone(p.x, p.z, 7, p.yaw, 0.7, RED, 0.5, k);
        });
        go(e, w > 0 ? 'hit' : 'hit2', 40);
        for (const p of pair(e)) {
          for (let j = -2; j <= 2; j++) {
            shot(e, {
              x: p.x + S(p.yaw) * 1.2,
              z: p.z + K(p.yaw) * 1.2,
              off: 0,
              ang: p.yaw + j * 0.3,
              sp: 9,
              turn: w * 0.35,
              life: 2.6,
              c: PK,
              size: 0.55,
              art: 'crest',
              snd: j ? 'blip' : 'swing1',
            });
          }
        }
      }
      yield* wait(e, 0.7);
    },
  },
  {
    // their opening: the applause. Both stand still for it
    n: 'bow',
    w: 9,
    if: (e) => (e.danced || 0) >= 4,

    *f(e) {
      e.danced = 0;
      const [x, z] = hubOf(e);
      const a = angOf(e.x - x, e.z - z);
      go(e, 'turn', 10);
      yield* sweepTo(e, x + S(a) * 4.6, z + K(a) * 4.6, 0.6, (k) => {
        e.spinA = k * TAU;
        e.yaw = angTo(e.yaw, a + Math.PI, 6 * e.dt);
      });
      e.spinA = 0;
      go(e, 'bow', 8);
      G.ui?.bark(e.def.name, tr('bosses.ysmereRelit.bark.bow'));
      snd(e, 'bell', 0.7, 1.1);
      e.vuln = CURTSY;
      yield* wait(e, CURTSY);
      go(e, null);
      yield* wait(e, 0.35);
    },
  },
].map((m) => ({
  ...m,
  *f(e) {
    e.danced = (e.danced || 0) + 1;
    yield* m.f(e);
  },
}));

/** between two figures they go round the hall, always across from each other */
function* waltz(e, t) {
  const [x, z] = hubOf(e);
  const s = rand() < 0.5 ? 1 : -1;
  go(e, null);
  yield* wait(e, t + 0.25, () => {
    const a = angOf(e.x - x, e.z - z);
    const d = hypot(e.x - x, e.z - z);
    look(e, 6);
    move(e, a + s * (Math.PI / 2 + clamp((d - 6.5) * 0.3, -0.9, 0.9)), e.def.sp * 0.9);
  });
}

boss('ysmereRelit', {
  name: tr('bosses.ysmereRelit.name'),
  title: tr('bosses.ysmereRelit.title'),
  line: tr('bosses.ysmereRelit.line'),
  place: 'reef',
  hall: 'spawning',
  hp: 2020,
  dmg: 19,
  sp: 5,
  r: 1.1,
  h: 5.4,
  top: 6.6,
  scale: 1.5,
  soul: 0xff8ae0,
  swing: 'cut',
  view: { zoom: 1.22, pitch: 0.84 },
  pose: dance,
  ai: (e) => fight(e, DUET, waltz),
  moves: DUET,

  init: (e) => {
    e.phase = 2;
    e.danced = 0;
    e.parted = 0;
    const m = spawnFoe('partner', ...opposite(e), { minion: e.uid });
    m.spawnT = 0;
    m.rig.u.uDiss.value = 0;
    e.mate = m;
    mimic(e);
  },

  wake: (e, k) => {
    // the gown opens, and somebody goes out of it
    const a = Math.random() * TAU;
    const d = 0.8 + k * 3;
    if (Math.random() < 0.5) fx.art('puff', e.x + S(a) * d, 0.3, e.z + K(a) * d, PK, 1.2, 0, LOW, a > 3, 0.9);
    if (Math.random() < 0.4) fx.mote(e.x + S(a) * d, 1 + Math.random() * 3, e.z + K(a) * d, VI, 0.09, 1.6, 1.2);
  },

  tick: (e) => {
    mimic(e);
    const p = at(e, 'head', 0, 0.15, 0.3);
    fx.lamp(p[0], p[1], p[2], PK, 6, 1.1);
    if (e.pn === 'bow' && Math.random() < 0.4) {
      const a = Math.random() * TAU;
      fx.mote(e.x + S(a) * 2, 3 + Math.random() * 2, e.z + K(a) * 2, PK, 0.1, 1.6, -1.2);
    }
  },
});

// ================================================================ YGRITH, Without the Mercy
const SOFT = rgb(0xffd9e4);
const SONG = rgb(0x9fffe9); // the voices of those who went down with the ship
const SONG2 = [0.01, 0.2, 0.2];
const VOICES = 8; // so many of them make her shield whole
const EVERY = 4.2; // seconds until more of them come
const DAZED = 3.6; // seconds she cannot close the eye
const ARM = 4.3; // how far from her an arm lies when it has nothing to do
const AROUND = SOFT_ARMS.map((_, i) => ((i + 0.5) / 8) * TAU);

const softPose = poser(
  (r, e) => {
    const { t, moveAmt: m } = e;
    const b = S(t * 1.5);
    r.pos('head', 0, b * 0.09 + S(t * 6) * 0.08 * m, 0);
    r.set('head', 0.06 + b * 0.03, S(t * 0.6) * 0.1, S(t * 0.8) * 0.05);
    r.set('m1', -0.05 + S(t * 1.5 - 0.6) * 0.05, 0, S(t * 0.9) * 0.05);
    r.set('m2', -0.08 + S(t * 1.5 - 1.2) * 0.08, S(t * 0.7) * 0.1);
    r.set('m3', -0.1 + S(t * 1.5 - 1.8) * 0.12, S(t * 0.7 - 0.6) * 0.16);
    r.sc('m1', 1 + b * 0.03);
    r.sc('m2', 1 - b * 0.03);
    gazeAt(r, e, t % 4.3 < 0.13 ? 1 : 0.18);
  },
  {
    wind: (r, e) => {
      r.pos('head', 0, 0.1, -0.35);
      r.set('head', -0.15);
      gazeAt(r, e, 0.4);
    },
    hit: (r, e) => {
      r.pos('head', 0, -0.2, 0.45);
      r.set('head', 0.18);
      gazeAt(r, e, 0.1);
    },
    // she makes herself tall, and then all of it comes down
    tall: (r, e) => {
      r.pos('head', 0, 1.0 + S(e.t * 34) * 0.02, 0);
      r.set('head', -0.2);
      r.set('m1', -0.35);
      r.set('m2', -0.4);
      gazeAt(r, e, 0.45);
    },
    flat: (r, e) => {
      r.pos('head', 0, -0.45, 0);
      r.set('m1', 0.12);
      r.sc('m1', 1.08);
      gazeAt(r, e, 0.75);
    },
    // the eye stays open. She sees all of it
    gaze: (r, e) => {
      r.pos('head', 0, -0.4 + S(e.t * 1.6) * 0.04, 0.1);
      r.set('head', 0.12, S(e.t * 2.3) * 0.06, S(e.t * 1.7) * 0.05);
      r.sc('eye', 1.16);
      gazeAt(r, e, -0.25, S(e.t * 9) * 0.1);
    },
    sing: (r, e) => {
      r.pos('head', 0, 0.35 + S(e.t * 5) * 0.08, 0);
      r.set('head', -0.3, 0, S(e.t * 2.6) * 0.12);
      r.sc('m1', 1.08 + S(e.t * 5) * 0.05);
      gazeAt(r, e, 1);
    },
    under: (r, e) => {
      r.pos('head', 0, -0.95 + S(e.t * 2) * 0.05, 0);
      r.set('head', 0.1);
      gazeAt(r, e, 0.5);
    },
    inhale: (r, e) => {
      r.set('head', -0.25);
      r.sc('m1', 1.18 + S(e.t * 28) * 0.01);
      r.sc('m2', 1.15);
      r.set('bkU', -0.2);
      gazeAt(r, e, 0.5);
    },
    breath: (r, e) => {
      r.set('head', 0.1);
      r.sc('m1', 0.92);
      r.sc('m2', 0.9);
      r.set('bkU', -0.4 + S(e.t * 30) * 0.05);
      gazeAt(r, e, 0.7);
    },
    kneel: (r, e) => {
      r.pos('head', 0, -0.7, 0);
      r.set('head', 0.25);
      gazeAt(r, e, 1);
    },
    rise: (r, e) => {
      r.pos('head', 0, -0.35, 0);
      r.set('head', 0.15);
      gazeAt(r, e, Math.max(0.1, 1.2 - (e.up = (e.up || 0) + 0.02)));
    },
    roar: (r, e) => {
      r.pos('head', 0, 0.45, 0);
      r.set('head', -0.25, 0, S(e.t * 36) * 0.04);
      r.sc('m1', 1.12);
      r.set('m2', -0.3);
      r.sc('eye', 1.12);
      gazeAt(r, e, -0.3, S(e.t * 40) * 0.05);
    },
    hurt: (r, e) => {
      r.pos('head', 0, -0.3, -0.3);
      r.set('head', -0.2, 0.2, 0.1);
      gazeAt(r, e, 0.9);
    },
  },
);

/** the lids: 1 shut, 0 open. She looks at whom she is after */
function gazeAt(r, e, shut, off = 0) {
  r.set('eye', -0.5);
  r.set('lidU', -1.15 + shut * 1.1);
  r.set('lidL', 0.95 - shut * 0.9);
  const a = clamp(angDiff(e.yaw, aimAt(e)), -0.6, 0.6);
  r.set('pupil', off, a);
  r.sc('pupil', shut > 0.6 ? 0.01 : 1);
}

/** eight arms: laid on the four points an attack gives them, or on the deck where they find something to hold on to */
function tend(r, e, dt) {
  e.arms ||= AROUND.map(() => ({ c: null, g: null, k: 6, at: null, t: 1 }));
  const down = Math.min(0, e.hop || 0);
  e.arms.forEach((A, i) => {
    const a = e.yaw + AROUND[i];
    const [s, c] = [S(a), K(a)];
    const h = at(e, 'head', 0, -0.55, 0);
    const from = [h[0] + s * 1.05 * e.scale, h[1], h[2] + c * 1.05 * e.scale];
    let g = A.g;
    if (!g) {
      const want = [e.x + s * ARM + S(e.t * 0.7 + i * 2) * 0.5, e.z + c * ARM + K(e.t * 0.6 + i) * 0.5];
      A.at ||= [...want];
      if (A.t >= 1 && hypot(want[0] - A.at[0], want[1] - A.at[1]) > 1.8)
        Object.assign(A, { t: 0, was: [...A.at], to: want });
      if (A.t < 1) {
        A.t = Math.min(1, A.t + dt * 4.5);
        for (const j of [0, 1]) A.at[j] = A.was[j] + (A.to[j] - A.was[j]) * A.t;
      }
      const up = S(A.t * Math.PI) * 1.1 + down;
      const [X, Z] = A.at;
      const curl = S(e.t * 1.1 + i * 2.1) * 0.7;
      g = [
        from,
        [e.x + s * 2.6, 2.3 + S(e.t * 1.2 + i) * 0.35 + up, e.z + c * 2.6],
        [X - s * 0.6, 0.15 + up, Z - c * 0.6],
        [X + s * 0.8 + c * curl, 0.35 + Math.max(0, S(e.t * 0.9 + i * 1.7)) * 0.7 + up, Z + c * 0.8 - s * curl],
      ];
    } else {
      A.at = null;
      A.t = 1;
      g = [from, ...g];
    }
    A.c ||= g.map((q) => [...q]);
    const f = 1 - Math.exp(-(A.g ? A.k : 11) * dt);
    for (let j = 0; j < 4; j++) for (let m = 0; m < 3; m++) A.c[j][m] += (g[j][m] - A.c[j][m]) * (j ? f : 1);
    const q = A.c;
    const [dx, dz] = [q[3][0] - q[0][0], q[3][2] - q[0][2]];
    const l = hypot(dx, dz) || 1;
    r.curve(SOFT_ARMS[i], q[0], q[1], q[2], q[3], [(-dx / l) * 0.75, 0.65, (-dz / l) * 0.75]);
  });
  holdMast(r, e);
}

/** where the mast is. Without one it is not there */
function holdMast(r, e) {
  const M = e.mast;
  r.sc('mast', M ? 1 : 0.001);
  if (M) {
    r.pos('mast', ...local(e, M.x, M.y, M.z));
    r.set('mast', M.pitch, M.yaw - e.yaw);
  }
  r.snap('mast');
}

/** arm i goes up over a, and comes down along it. k: how fast */
const lift = (e, i, a, k = 7) => {
  const [s, c] = [S(a), K(a)];
  Object.assign(e.arms[i], {
    k,
    g: [
      [e.x + s * 1.6, 5, e.z + c * 1.6],
      [e.x + s * 1.2, 7.6, e.z + c * 1.2],
      [e.x + s * 3.4, 8.6, e.z + c * 3.4],
    ],
  });
};
const drop = (e, i, a, len, k = 26) => {
  const [s, c] = [S(a), K(a)];
  Object.assign(e.arms[i], {
    k,
    g: [
      [e.x + s * len * 0.3, 1.8, e.z + c * len * 0.3],
      [e.x + s * len * 0.65, 0.4, e.z + c * len * 0.65],
      [e.x + s * len, 0.35, e.z + c * len],
    ],
  });
};
const letGoAll = (e) => {
  for (const A of e.arms || []) A.g = null;
};

/** what an arm does to the deck where it lies down */
const lashed = (e, a, len, w) => {
  for (let d = 3; d < len; d += 2.6) {
    const [x, z] = [e.x + S(a) * d, e.z + K(a) * d];
    if (G.arena.sdf(x, z) < 0) fx.art('gush', x, 0, z, AQ, w * 0.9, 0, deep(AQ), Math.random() < 0.5);
  }
  fx.flare(
    FLOW.surf,
    e.x + S(a) * 1.8,
    0.3,
    e.z + K(a) * 1.8,
    e.x + S(a) * len,
    0.3,
    e.z + K(a) * len,
    w * 0.8,
    SOFT,
    deep(PK),
    0.3,
  );
};

/** one of two hundred. It looks for her, and if somebody stands in its way it finds them instead */
function voice(e, x, z) {
  const ph = rand(TAU);
  zone({
    x,
    z,
    r: 0.7,
    dur: 16,
    every: 99,
    move: (q, dt) => {
      if (e.dead) q.kill = true;
      if (q.kill) return;
      const a = angOf(e.x - q.x, e.z - q.z) + S(q.t * 1.7 + ph) * 0.45;
      const v = Math.min(2.5, 0.8 + q.t);
      q.x += S(a) * v * dt;
      q.z += K(a) * v * dt;
      if (eachHero((p) => hypot(p.x - q.x, p.z - q.z) < 1.35)) {
        q.kill = true;
        snd(q, 'pickup', 0.5, 0.8);
        fx.art('star', q.x, 1.1, q.z, SONG, 1, 0, SONG2);
      } else if (hypot(e.x - q.x, e.z - q.z) < e.r + 0.5) {
        q.kill = true;
        e.armor = Math.min(e.maxArmor, e.armor + e.maxArmor / VOICES);
        snd(q, 'take', 0.45, 1.2);
        fx.ripple(FLOW.light, e.x, e.z, 1.2, 3.4, 0.4, SONG, SONG2, 0.35);
      }
    },
    draw: (q, k, a) => {
      const y = 1.2 + S(q.t * 2.4 + ph) * 0.25;
      fx.show('wisp', q.x, y, q.z, SONG, 0.8, 0, (q.t * 0.8 + ph) % 0.6, a, SONG2);
      fx.ring(q.x, q.z, 0.75, SONG, 0.55 * a, 0.14);
      fx.lamp(q.x, y, q.z, SONG, 4, 0.8 * a);
    },
  });
}

/** they come up out of the water at the rim, a few at a time */
function choir(e, dt) {
  if ((e.nextVoices -= dt) > 0) return;
  e.nextVoices = EVERY;
  const [x, z] = mid();
  const o = rand(TAU);
  for (let i = 0; i < 3; i++) {
    const a = o + (i / 3) * TAU + rand(-0.4, 0.4);
    const d = rand(9.5, 11.5);
    const [X, Z] = [x + S(a) * d, z + K(a) * d];
    if (G.arena.sdf(X, Z) > -0.6 || hypot(X - e.x, Z - e.z) < 5) continue;
    fx.art('gush', X, 0, Z, SONG, 0.9, 0, SONG2);
    voice(e, X, Z);
  }
}

/** the ones who have reached her go round her. As many as you see, so much of her shield is left */
function drawShield(e) {
  const n = Math.ceil((e.armor / e.maxArmor) * VOICES - 0.01);
  for (let i = 0; i < n; i++) {
    const a = e.t * 1.3 + (i / n) * TAU;
    const [x, z] = [e.x + S(a) * 2.9, e.z + K(a) * 2.9];
    fx.show('wisp', x, 1.7 + S(e.t * 2 + i * 1.9) * 0.4, z, SONG, 0.6, 0, (e.t + i * 0.13) % 0.6, 1, SONG2);
  }
  if (n) fx.ring(e.x, e.z, 3.1, SONG, 0.35 + n * 0.06, 0.05 + n * 0.012);
}

const drawNear = (e, t) => approach(e, 6, t + 0.6);

const ALONE = [
  {
    // a broken mast is a spear, if you have eight arms and nothing else
    n: 'mast',
    w: 2.2,

    *f(e) {
      const LEN = 13.5;
      yield* approach(e, 8, 1.6, 1.4);
      snd(e, 'water', 0.6, 0.7);
      e.mast = { x: e.x, y: 1.6, z: e.z, yaw: e.yaw, pitch: 0 };
      const place = (a, back, y, pitch) => {
        const side = 1.5;
        Object.assign(e.mast, {
          x: e.x + S(a) * back + K(a) * side,
          y,
          z: e.z + K(a) * back - S(a) * side,
          yaw: a - 0.1,
          pitch,
        });
        // two arms on it
        for (const [i, d] of [
          [0, 1.8],
          [1, 0.2],
          [7, -1.4],
        ]) {
          const [x, z] = [e.mast.x + S(a) * d, e.mast.z + K(a) * d];
          Object.assign(e.arms[i], {
            k: 20,
            g: [
              [(e.x + x) / 2 + S(a), y + 1.6, (e.z + z) / 2 + K(a)],
              [x + 0.3, y + 0.8, z],
              [x, y - 0.35, z],
            ],
          });
        }
      };
      for (let v = 0; v < 3; v++) {
        let a = aimAt(e);
        go(e, 'wind', 9);
        yield* wait(e, v ? 0.66 : 1, (k) => {
          if (k < 0.45) a = aimAt(e, 0.1);
          e.yaw = angTo(e.yaw, a, 8 * e.dt);
          place(a, -1.5 - k * 2.2, 2, 0.06);
          fx.line(e.x, e.z, a, LEN, 1.05, RED, 0.95, k);
        });
        go(e, 'hit', 34);
        snd(e, 'heavy', 0.8, 0.8);
        yield* wait(e, 0.08, (k) => place(a, -3 + k * 6.5, 1.6, 0.05));
        fx.art('lance', e.x, 1, e.z, SOFT, LEN, a, deep(PK));
        lashed(e, a, LEN, 0.7);
        fx.shake(0.3);
        eachHero((p) => inLine({ x: p.x, z: p.z, r: 0.25 }, e.x, e.z, a, LEN, 1.05) && hurtHero(p, dmgOf(e, 1.1), e));
        yield* wait(e, 0.2, () => place(a, 3.5, 1.5, 0.05));
      }
      // and once around with it
      const R = 8.5;
      let a = aimAt(e);
      const way = rand() < 0.5 ? 1 : -1;
      go(e, 'wind', 9);
      yield* wait(e, 1, (k) => {
        if (k < 0.3) a = aimAt(e);
        e.yaw = angTo(e.yaw, a, 6 * e.dt);
        place(a - way * 1.5, 1, 1.7, 0.02);
        fx.cone(e.x, e.z, R, a, 1.35, RED, 0.9, k);
      });
      go(e, 'hit', 30);
      snd(e, 'heavy', 1, 0.6);
      gash(e, e.x, e.z, a, R, way, SOFT);
      eachHero(
        (p) =>
          dist(e, p) < R + 0.2 &&
          Math.abs(angDiff(a, angOf(p.x - e.x, p.z - e.z))) < 1.38 &&
          hurtHero(p, dmgOf(e, 1.15), e),
      );
      yield* wait(e, 0.18, (k) => place(a - way * (1.5 - k * 3), 1.4, 1.5, 0.02));
      yield* wait(e, 0.25);
      fx.art('rubble', e.mast.x, 0.4, e.mast.z, WOOD, 1.8, 0, [0.09, 0.04, 0.02]);
      snd(e, 'shatter', 0.6, 0.7);
      e.mast = null;
      letGoAll(e);
      yield* wait(e, 0.75);
    },
  },
  {
    // all arms outward, three times. After the last one the eye does not close
    n: 'eightWays',
    w: 2,

    *f(e) {
      const LEN = 13;
      const W = 0.95;
      const a0 = aimAt(e);
      for (let v = 0; v < 3; v++) {
        const a = a0 + (v % 2 ? TAU / 16 : 0);
        go(e, 'tall', 10);
        snd(e, 'charge', 0.6, 0.7 + v * 0.1);
        e.arms.forEach((_, i) => lift(e, i, a + (i / 8) * TAU, 9));
        const T = v ? 0.95 : 1.15;
        let falling = false;
        yield* wait(e, T, (k) => {
          e.yaw = angTo(e.yaw, a - AROUND[0], 5 * e.dt);
          for (let i = 0; i < 8; i++) fx.line(e.x, e.z, a + (i / 8) * TAU, LEN, W, RED, 0.9, k);
          if (k > 0.86 && !falling) {
            falling = true;
            e.arms.forEach((_, i) => drop(e, i, a + (i / 8) * TAU, LEN));
          }
        });
        go(e, 'flat', 40);
        snd(e, 'slam', 1, 0.8);
        fx.shake(0.6);
        for (let i = 0; i < 8; i++) lashed(e, a + (i / 8) * TAU, LEN, W);
        eachHero((p) => {
          for (let i = 0; i < 8; i++) {
            if (inLine({ x: p.x, z: p.z, r: 0.25 }, e.x, e.z, a + (i / 8) * TAU, LEN, W))
              return hurtHero(p, dmgOf(e, 1.2), e);
          }
          return false;
        });
        yield* wait(e, 0.28);
      }
      G.ui?.bark(e.def.name, tr('bosses.ygrithRelit.bark.eye'));
      go(e, 'gaze', 9);
      snd(e, 'water', 0.6, 0.5);
      e.vuln = DAZED;
      yield* wait(e, DAZED);
      letGoAll(e);
      go(e, null);
      yield* wait(e, 0.3);
    },
  },
  {
    // the choir of the Mercy: rings of sound, and in each of them somebody does not sing
    n: 'choir',
    w: 1.6,

    *f(e) {
      go(e, 'sing', 8);
      snd(e, 'bell', 0.8, 0.6);
      G.ui?.bark(e.def.name, tr('bosses.ygrithRelit.bark.choir'));
      let g = aimAt(e) + rand(-0.7, 0.7);
      yield* wait(e, 1, (k) => {
        fx.circ(e.x, e.z, 2.6, RED, 0.95, k);
        fx.gapRing(e.x, e.z, 4, SONG, k, 0.1, 0.5, g);
      });
      eachHero((p) => dist(e, p) < 2.7 && hurtHero(p, dmgOf(e), e));
      const n = 6;
      for (let i = 0; i < n; i++) {
        snd(e, 'bell', 0.7, [0.75, 0.84, 1, 0.94, 0.84, 0.67][i]);
        shockring(e.x, e.z, {
          r0: 2.2,
          r1: 17,
          v: 6.2,
          th: 0.5,
          dmg: dmgOf(e),
          from: e,
          c: SONG,
          flow: FLOW.light,
          gap: { ang: g, half: 0.46 },
        });
        g += (i % 2 ? -1 : 1) * rand(0.7, 1.05);
        if (i % 2) voice(e, e.x + S(g) * 7, e.z + K(g) * 7);
        yield* wait(e, 0.95);
      }
      yield* wait(e, 1);
    },
  },
  {
    // there is no deck round her any more, only water, and it goes where she is
    n: 'pullUnder',
    w: 1.6,

    *f(e) {
      const R = 6.2;
      const LAST = 5.2;
      go(e, 'wind', 7);
      snd(e, 'water', 1, 0.5);
      yield* wait(e, 1.25, (k) => {
        fx.circ(e.x, e.z, R, RED, 0.95, k);
        fx.band(FLOW.surf, e.x, e.z, R + 3 - k * 3, 0.4, AQ, deep(AQ), k * 0.7);
        eachHero((p) => {
          const d = dist(e, p);
          if (d > R + 5 || d < 1) return;
          const a = angOf(e.x - p.x, e.z - p.z);
          p.kx += S(a) * 9 * e.dt;
          p.kz += K(a) * 9 * e.dt;
        });
      });
      plunge(e.x, e.z, 3.4, AQ);
      snd(e, 'slam', 0.7, 0.7);
      fx.shake(0.5);
      go(e, 'under', 12);
      const [x, z] = [e.x, e.z];
      eachHero((p) => dist(e, p) < R && hurtHero(p, dmgOf(e, 1), e));
      const o = rand(TAU);
      zone({
        x,
        z,
        r: R - 0.2,
        dur: LAST,
        every: 0.5,
        dmg: dmgOf(e, 0.5),
        from: e,
        c: AQ,
        move: (q) => {
          if (e.dead) q.kill = true;
        },
        draw: (q, k, a) => {
          fx.show('whirl', x, 0, z, AQ, R * (0.9 + a * 0.1), o + q.t * 1.1, q.t, a, deep(AQ));
          fx.band(FLOW.surf, x, z, R, 0.35, AQ, deep(AQ), a);
          fx.ring(x, z, R, RED, 0.5 * a, 0.05, 1);
        },
      });
      // out of it she reaches for you
      const LEN = 14;
      for (let v = 0; v < 4; v++) {
        let a = aimAt(e);
        const i = v * 2;
        yield* wait(e, v ? 0.85 : 1, (k) => {
          if (k < 0.45) {
            a = aimAt(e);
            lift(e, i, a, 9);
          }
          e.yaw = angTo(e.yaw, a, 4 * e.dt);
          for (const s of v % 2 ? [-0.32, 0.32] : [0]) fx.line(e.x, e.z, a + s, LEN, 1, RED, 0.95, k);
          if (k > 0.85) drop(e, i, a + (v % 2 ? 0.32 : 0), LEN);
          if (k > 0.85 && v % 2) drop(e, i + 1, a - 0.32, LEN);
        });
        snd(e, 'slam', 0.8, 0.9);
        fx.shake(0.35);
        const ways = v % 2 ? [-0.32, 0.32] : [0];
        for (const s of ways) lashed(e, a + s, LEN, 1);
        eachHero(
          (p) =>
            ways.some((s) => inLine({ x: p.x, z: p.z, r: 0.25 }, e.x, e.z, a + s, LEN, 1)) &&
            hurtHero(p, dmgOf(e, 1.1), e),
        );
        yield* wait(e, 0.25);
      }
      letGoAll(e);
      go(e, null);
      yield* wait(e, 1);
    },
  },
  again(YGR, 'ink', { w: 1.1 }),
  again(YGR, 'broadside', { w: 0.9 }),
];

boss('ygrithRelit', {
  name: tr('bosses.ygrithRelit.name'),
  title: tr('bosses.ygrithRelit.title'),
  line: tr('bosses.ygrithRelit.line'),
  place: 'wreck',
  hall: 'voices',
  hp: 2500,
  armor: 620,
  dmg: 21,
  sp: 3.1,
  r: 1.6,
  h: 4.4,
  scale: 1.32,
  soul: 0x9fffe9,
  hue: 0x5fc8ff,
  view: { zoom: 1.28, pitch: 0.8 },
  pose: softPose,
  solve: tend,
  ai: (e) => fight(e, ALONE, drawNear),
  moves: ALONE,

  init: (e) => {
    e.phase = 2; // her old attacks in the strength they had at the end
    e.armor = 0; // nobody has come to her yet
    e.nextVoices = 2;
    // she pulls herself over the rail, onto the deck
    const [x, z] = mid();
    const d = hypot(e.x - x, e.z - z);
    if (d < 9) return;
    e.x = x + ((e.x - x) / d) * 8;
    e.z = z + ((e.z - z) / d) * 8;
  },

  wake: (e, k) => {
    // planks, water, and the first of the lights
    const a = Math.random() * TAU;
    const d = 2 + Math.random() * 4;
    const [x, z] = [e.x + S(a) * d, e.z + K(a) * d];
    if (Math.random() < 0.25) fx.art('rubble', x, 0.5, z, WOOD, 1.2, 0, [0.09, 0.04, 0.02], a > 3);
    if (Math.random() < 0.3) fx.art('gush', x, 0, z, AQ, 1 + k, 0, deep(AQ), a > 3);
    fx.mote(x, 0.4, z, SONG, 0.08, 1.8, 2.4);
  },

  tick: (e, dt) => {
    const L = (e.limbs ||= []);
    L.length = 0;
    for (const A of e.arms || []) {
      const c = A.c;
      if (!A.g || !c || c[3][1] > 1.3) continue;
      for (const j of [2, 3]) L.push({ x: c[j][0], z: c[j][2], r: 0.6 });
    }
    const q = at(e, 'eye', 0, 0, 0.7);
    fx.lamp(q[0], q[1], q[2], GO, 7, e.vuln > 0 ? 2.4 : 1.3);
    if (e.inv > 1) return;
    choir(e, dt);
    drawShield(e);
  },
});
