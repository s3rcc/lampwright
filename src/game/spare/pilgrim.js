// The Iron Pilgrim, an engine of war that is worn. It burns down while it fights (`left` is seconds of fuel), and its
// hull takes what would have cost the hero life. When either is gone it bursts, with everything around it.
import { G } from '../../core/state.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { TAU, rgb } from '../../core/utils.js';
import { lungeStep, squat } from '../../models/pilgrim.js';
import { fx } from '../../render/fx.js';
import { damageEnemy, hitArc, hitCircle } from '../combat/blows.js';
import { hazard } from '../combat/hazards.js';
import { eachIn, nearest } from '../combat/space.js';
import { DEEP, flash } from '../heroes/forms/ink.js';
import { face, pose, swing, w } from '../kit.js';
import { might, tint } from './votives.js';
import { tr } from '../../lang/index.js';

const HIGH = 2.7; // how high it jumps
const LANDING = 0.34; // seconds until it stands straight again
const S = Math.sin;
const K = Math.cos;
const EARTH = [0.4, 0.34, 0.32];

const TALL = 3.9;
/** what a blow of it is worth down here, and how far it goes with the gifts for reach */
const hits = (dmg) => dmg * might();
const reachOf = (p) => 1 + p.st.reach;
const ahead = (p, d) => [p.x + S(p.yaw) * d, p.z + K(p.yaw) * d];

// ------------------------------------------------------------ poses: first drawn back, then struck. s: 1 the left arm
const arms = (s) => (s > 0 ? ['L', 'R'] : ['R', 'L']);

/** the fist beside the hip, the whole body turned away */
const cocked = (s) => (r) => {
  const [hit, other] = arms(s);
  lungeStep(r, -s, 0.75);
  r.set('hips', 0.05, s * 0.45, 0);
  r.set('torso', 0.1, s * 0.75, 0);
  r.set('head', 0, s * -1.05, 0);
  r.set('arm' + hit, 0.75, 0, s * 0.35);
  r.set('fore' + hit, -1.75);
  r.set('arm' + other, -1.15, 0, s * -0.15);
  r.set('fore' + other, -0.9);
};

/** straight out, hips and shoulders behind it */
const straight = (s) => (r) => {
  const [hit, other] = arms(s);
  lungeStep(r, s, 1.2);
  r.set('hips', 0.2, s * -0.4, 0);
  r.set('torso', 0.22, s * -0.65, 0);
  r.set('head', -0.2, s * 0.95, 0);
  r.set('arm' + hit, -1.6, s * 0.15, s * -0.1);
  r.set('fore' + hit, -0.02);
  r.set('arm' + other, 0.6, 0, s * -0.4);
  r.set('fore' + other, -1.8);
};

/** out to the side with a bent arm, and round */
const hookBack = (s) => (r) => {
  const [hit, other] = arms(s);
  lungeStep(r, -s, 0.6);
  r.set('hips', 0, s * 0.5, 0);
  r.set('torso', -0.05, s * 0.95, s * 0.12);
  r.set('head', 0, s * -1.2, 0);
  r.set('arm' + hit, -0.35, 0, s * 1.5);
  r.set('fore' + hit, -1.1);
  r.set('arm' + other, -0.9, 0, s * -0.2);
  r.set('fore' + other, -1.4);
};
const hookThrough = (s) => (r) => {
  const [hit, other] = arms(s);
  lungeStep(r, s, 1);
  r.set('hips', 0.1, s * -0.65, 0);
  r.set('torso', 0.2, s * -1.05, s * -0.1);
  r.set('head', -0.1, s * 1.2, 0);
  r.set('arm' + hit, -1.45, 0, s * 0.45);
  r.set('fore' + hit, -0.75);
  r.set('arm' + other, 0.4, 0, s * -0.7);
  r.set('fore' + other, -1.2);
};

/** from below, with straight legs at the end of it */
const upperBack = (s) => (r) => {
  const [hit, other] = arms(s);
  squat(r, 0.95);
  r.set('torso', 0.5, s * 0.5, s * 0.2);
  r.set('head', -0.4, s * -0.4, 0);
  r.set('arm' + hit, 0.5, 0, s * 0.2);
  r.set('fore' + hit, -0.9);
  r.set('arm' + other, -1.3, 0, s * -0.2);
  r.set('fore' + other, -1.3);
};
const upperThrough = (s) => (r) => {
  const [hit, other] = arms(s);
  r.pos('hips', 0, 0.12, 0.1);
  r.set('hips', -0.15, s * -0.4, 0);
  r.set('torso', -0.3, s * -0.5, 0);
  r.set('head', -0.35, s * 0.5, 0);
  r.set('arm' + hit, -2.75, 0, s * -0.1);
  r.set('fore' + hit, -0.35);
  r.set('arm' + other, 0.5, 0, s * -0.45);
  r.set('fore' + other, -1.1);
  r.set('leg' + hit, -0.5);
  r.set('shin' + hit, 0.95);
  r.set('leg' + other, 0.25);
  r.set('footL', 0.2);
  r.set('footR', 0.2);
};

/** both arms wide, and round it goes */
const windmill = (r) => {
  squat(r, 0.4);
  r.set('torso', 0.25, 0, 0);
  for (const [n, s] of [
    ['L', 1],
    ['R', -1],
  ]) {
    r.set('arm' + n, -0.15, 0, s * 1.5);
    r.set('fore' + n, -0.12);
  }
};

/** over the head with both fists, high above everybody */
const overhead = (r) => {
  r.set('hips', -0.15);
  r.set('torso', -0.35);
  r.set('head', -0.1);
  for (const [n, s] of [
    ['L', 1],
    ['R', -1],
  ]) {
    r.set('arm' + n, -2.95, 0, s * -0.25);
    r.set('fore' + n, -0.55);
    r.set('leg' + n, -0.9 + s * 0.2, 0, s * 0.12);
    r.set('shin' + n, 1.5);
    r.set('foot' + n, 0.4);
  }
};
const hammered = (r) => {
  squat(r, 1.05);
  r.set('torso', 0.95);
  r.set('head', -0.6);
  for (const [n, s] of [
    ['L', 1],
    ['R', -1],
  ]) {
    r.set('arm' + n, -1.1, 0, s * -0.22);
    r.set('fore' + n, -0.1);
  }
};

/** out of the jump: a long low flight behind one fist */
const meteor = (r) => {
  r.pos('hips', 0, -0.3, 0);
  r.set('hips', 1.0, 0, 0);
  r.set('torso', 0.2, 0.45, 0);
  r.set('head', -1.0, -0.3, 0);
  r.set('armR', -2.75, 0, 0.1);
  r.set('foreR', -0.02);
  r.set('armL', 0.9, 0, 0.5);
  r.set('foreL', -0.5);
  r.set('legL', 0.35);
  r.set('legR', -0.2);
  r.set('shinL', 0.4);
  r.set('shinR', 0.8);
  r.set('footL', 0.7);
  r.set('footR', 0.5);
};

/** wide on its feet with both shoulders lowered. It answers every shot: s is the shoulder that fired, k how much of the
 *  kick is left */
const battery = (r, p) => {
  const { s = 0, k = 0 } = p.spare?.recoil || {};
  squat(r, 0.75);
  r.pos('hips', 0, -0.4 - k * 0.12, -0.1 - k * 0.18);
  r.set('hips', 0, s * k * 0.22, 0);
  r.set('torso', 0.42 - k * 0.38, s * k * 0.4, s * k * 0.12);
  r.set('head', -0.3 + k * 0.2, s * k * -0.3, 0);
  for (const [n, side] of [
    ['L', 1],
    ['R', -1],
  ]) {
    r.set('arm' + n, 0.2 + (s === side ? k * 0.35 : 0), 0, side * 0.75);
    r.set('fore' + n, -1.5);
  }
};

// ------------------------------------------------------------ moves
function strikeAt(p, d, c, snd = 0.8) {
  const [x, z] = ahead(p, d);
  audio.play('heavy', { v: 0.75, p: snd });
  audio.play('gear', { v: 0.4, p: 1.4 });
  flash(x, z, c, 3.4);
  fx.shake(0.2);
  return [x, z];
}

/** the floor under both fists or both feet */
function quake(p, x, z, r, dmg, src) {
  audio.play('slam', { v: 1, p: 0.7 });
  fx.art('quake', x, 0, z, EARTH, r, p.yaw, DEEP.gate);
  fx.art('rubble', x, 0, z, EARTH, r * 0.55, 0, DEEP.gate);
  fx.scorch(x, z, r * 0.45);
  flash(x, z, tint(p, src), 4);
  fx.shake(0.6);
  input.rumble(160, 0.8, 0.4);
  hitCircle(x, z, r, hits(dmg), src, { heavy: true, kb: 18, pc: 1.6, stag: 0.7 });
}

/** the five blows of a round, one after the other */
const ROUND = [
  function* cross(p, c) {
    pose(p, cocked(-1), 30);
    yield* w(p, 0.15);
    p.lunge(12);
    pose(p, straight(-1), 62);
    yield* w(p, 0.03);
    const [x, z] = strikeAt(p, 2.1, c);
    fx.art('fist', x, 1.7, z, c, 3.2 * reachOf(p), p.yaw, DEEP.gate);
    fx.art('shove', p.x, 0.9, p.z, c, 4.4 * reachOf(p), p.yaw, DEEP.gate);
    hitArc(p.x, p.z, p.yaw, 1.5, 4.5 * reachOf(p), hits(86), 'attack', { heavy: true, kb: 14, pc: 1, stag: 0.4 });
    yield* w(p, 0.17);
  },

  function* hook(p, c) {
    pose(p, hookBack(1), 30);
    yield* w(p, 0.14);
    p.lunge(9);
    pose(p, hookThrough(1), 56);
    yield* w(p, 0.03);
    strikeAt(p, 1.8, c, 0.9);
    swing(p, { arc: 3.1, r: 4.4, y: 1.7, dir: -1, dmg: hits(92), c, heavy: true, kb: 13, pc: 1, stag: 0.4, d: 0.26 });
    yield* w(p, 0.19);
  },

  function* uppercut(p, c) {
    pose(p, upperBack(-1), 32);
    yield* w(p, 0.16);
    p.lunge(8);
    pose(p, upperThrough(-1), 60);
    p.rig.squash(1.1);
    yield* w(p, 0.03);
    const [x, z] = strikeAt(p, 2.2, c, 0.7);
    fx.shaft(x, 0.2, z, 2.2, 9, c, 1.4);
    fx.art('blow', x, 1.8, z, c, 4.2, p.yaw, DEEP.gate);
    fx.burst({ n: 18, x, z, y: 0.4, c, sp: 3, up: 12, grav: 16, life: 0.7, size: 0.15 });
    hitArc(p.x, p.z, p.yaw, 1.3, 4.6 * reachOf(p), hits(108), 'attack', { heavy: true, kb: 6, pc: 1.2, stag: 0.9 });
    yield* w(p, 0.22);
  },

  function* whirl(p, c) {
    pose(p, windmill, 34);
    yield* w(p, 0.12);
    const r = 4.3 * reachOf(p);
    for (let turn = 0; turn < 2; turn++) {
      audio.play('swing2', { v: 0.8, p: 0.6 + turn * 0.1 });
      fx.slash({ x: p.x, z: p.z, y: 1.8, ang: p.yaw, arc: TAU, r0: 1.4, r1: r, c, dir: 1, d: 0.26, follow: p, a: 1 });
      hitCircle(p.x, p.z, r, hits(64), 'attack', { heavy: true, kb: 9, pc: 0.8, stag: 0.4 });
      fx.shake(0.15);
      for (let k = 0; k < 1;) {
        k = Math.min(1, k + (G.dt * p.aspd) / 0.2);
        p.spin = k * TAU;
        yield;
      }
    }
    p.spin = 0;
    yield* w(p, 0.06);
  },

  function* hammer(p) {
    pose(p, overhead, 26);
    p.rig.squash(1.12);
    jet(p, 14);
    audio.play('dash', { v: 0.6, p: 0.7 });
    p.lunge(16);
    for (let k = 0; k < 1;) {
      k = Math.min(1, k + (G.dt * p.aspd) / 0.42);
      p.leap = S(k * Math.PI) * 2.3;
      if (k > 0.62) pose(p, hammered, 60);
      yield;
    }
    p.leap = 0;
    p.rig.squash(0.8, 0.3);
    const [x, z] = ahead(p, 1.9);
    quake(p, x, z, 4.4 * reachOf(p), 165, 'attack');
    yield* w(p, 0.36);
  },
];

const moves = {
  range: 4.2,

  /** cross, hook, uppercut, twice round, and down from above with both fists */
  *attack(p, n) {
    face(p);
    yield* ROUND[n % ROUND.length](p, tint(p, 'attack'));
  },

  /** straight out of the jump, behind one fist */
  *dashAttack(p) {
    face(p);
    const c = tint(p, 'attack');
    pose(p, meteor, 50);
    jet(p, 20);
    audio.play('beam', { v: 0.5, p: 0.6 });
    p.inv = Math.max(p.inv, 0.3);
    const struck = new Set();
    for (let k = 0; k < 0.26; k += G.dt) {
      p.kx = S(p.yaw) * 26;
      p.kz = K(p.yaw) * 26;
      jet(p, 2);
      eachIn(p.x + S(p.yaw), p.z + K(p.yaw), 2, (e) => {
        if (struck.has(e)) return;
        struck.add(e);
        fx.art('blow', e.x, 1.4, e.z, c, 3, p.yaw, DEEP.gate);
        damageEnemy(e, hits(120), 'attack', { heavy: true, kb: 20, pc: 1.4, stag: 0.7 });
      });
      yield;
    }
    p.kx *= 0.2;
    p.kz *= 0.2;
    const [x, z] = strikeAt(p, 1.8, c, 0.6);
    fx.art('fist', x, 1.4, z, c, 3.6, p.yaw, DEEP.gate);
    pose(p, straight(-1), 40);
    yield* w(p, 0.22);
  },

  /** both shoulders fire: one shell where it is aimed, the others at whoever is near that */
  *special(p) {
    face(p);
    const kick = (p.spare.recoil = { s: 0, k: 0 });
    pose(p, battery, 30);
    audio.play('gear', { v: 0.7, p: 0.8 });
    yield* w(p, 0.22);
    const c = tint(p, 'special');
    const o = p.aimPoint(11);
    const taken = new Set();
    for (let i = 0; i < 6; i++) {
      const foe = i ? nearest(o.x, o.z, 6, taken) : null;
      if (foe) taken.add(foe);
      const a = (i / 5) * TAU;
      const x = foe ? foe.x : o.x + (i ? S(a) * 2.6 : 0);
      const z = foe ? foe.z : o.z + (i ? K(a) * 2.6 : 0);
      const side = i % 2 ? 1 : -1;
      lob(p, x, z, side, c);
      p.poseRate = 60;
      Object.assign(kick, { s: side, k: 1 });
      for (let t = 0; t < 0.1; t += G.dt * p.aspd) {
        kick.k = Math.max(0, 1 - t / 0.1);
        yield;
      }
    }
    kick.k = 0;
    yield* w(p, 0.18);
  },
};

/** fire out of its back */
function jet(p, n) {
  const x = p.x - S(p.yaw) * 0.7;
  const z = p.z - K(p.yaw) * 0.7;
  const y = 1.5 + (p.leap || 0);
  fx.burst({ n, x, z, y, c: tint(p, 'dash'), ang: p.yaw + Math.PI, spread: 0.7, sp: 5, up: -3, life: 0.4, size: 0.2 });
  fx.burst({ n: Math.ceil(n / 5), x, z, y: 0.3, c: [0.4, 0.34, 0.3], kind: 2, size: 0.7, sp: 2.5, up: 1, a: 0.5 });
}

function lob(p, x, z, side, c) {
  const x0 = p.x + K(p.yaw) * side * 1.0;
  const z0 = p.z - S(p.yaw) * side * 1.0;
  const r = 2.5;
  audio.play('boom', { v: 0.35, p: 1.6 });
  fx.px('poof', x0, 3.4, z0, c, 0.02);
  flash(x0, z0, c, 2);
  hazard({
    x,
    z,
    r,
    delay: 0.55,
    own: 0,
    c,

    draw: (o, k) => {
      const X = x0 + (x - x0) * k;
      const Z = z0 + (z - z0) * k;
      const y = 3.3 * (1 - k) + 14 * k * (1 - k);
      fx.show('cask', X, y, Z, c, 0.55, 0, o.t, 1, DEEP.gate);
      fx.lamp(X, y, Z, c, 5, 1.3);
    },

    fn: () => {
      fx.boom(x, z, r, c, 0.8);
      fx.scorch(x, z, 1.6);
      fx.shake(0.25);
      audio.play('boom', { x, z, v: 0.55, p: 0.85 });
      hitCircle(x, z, r, 72 * might(), 'special', { heavy: true, kb: 12, pc: 1, stag: 0.5 });
    },
  });
}

/** it does not dodge, it jumps: up on two flames, over everybody, and down on whoever stands there */
const dash = {
  t: 0.56,
  v: 15,
  inv: 0.6,
  cd: 1.25,
  n: 1,
  window: 0.3, // how long after it has landed the Attack is still the one out of the jump

  start: (p) => {
    p.spare.flight = 0;
    p.spare.land = 0;
    p.rig.squash(0.75, 0.2);
    audio.play('heavy', { v: 0.6, p: 0.6 });
    audio.play('boom', { v: 0.35, p: 1.5 });
    fx.wave(p.x, p.z, 2.6, tint(p, 'dash'), 0.35);
    fx.shake(0.2);
    jet(p, 16);
  },

  during: (p) => {
    const k = 1 - Math.max(0, p.dashT) / dash.t;
    p.spare.flight = k;
    p.leap = S(Math.min(1, Math.max(0, (k - 0.08) / 0.92)) * Math.PI) * HIGH;
    if (k < 0.55) jet(p, 2);
    if (input.pressed.attack > 0) input.pressed.attack = 0.1; // asked for in the air, it comes out of the landing
  },

  end: (p) => {
    p.leap = 0;
    p.spare.land = LANDING;
    p.rig.squash(0.76, 0.3);
    quake(p, p.x, p.z, 3.4, 115, 'dash');
    G.crush(p);
  },
};

export const PILGRIM = {
  id: 'pilgrim',
  icon: 'pilgrim',
  c: rgb(0xffa040),
  most: 75,
  hull: 420,
  costs: { attack: 0, special: 3 },
  burns: true,
  r: 0.8,
  tall: TALL,
  stacks: [
    [0.58, 3.6, -0.84],
    [-0.58, 3.6, -0.84],
  ],
  speed: 0.93,
  blast: { r: 6, dmg: 220 },
  moves,
  dash,
  name: tr('spare.pilgrim.name'),
  d: tr('spare.pilgrim.d'),
};
