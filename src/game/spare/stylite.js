// The Iron Stylite, a lighthouse that walks: an engine of war for whoever wants to be far away. Its right arm is a gun as
// long as a boat. It burns longer than the Pilgrim and stands less, and what comes close it jumps away from.
import { Vector3 } from 'three';
import { G } from '../../core/state.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { rgb } from '../../core/utils.js';
import { aim, planted } from '../../models/stylite.js';
import { FLOW } from '../../render/flow.js';
import { fx } from '../../render/fx.js';
import { hitArc, hitCircle, hitLine } from '../combat/blows.js';
import { hazard } from '../combat/hazards.js';
import { DEEP, flash } from '../heroes/forms/ink.js';
import { bolt, face, pose, w } from '../kit.js';
import { might, tint } from './votives.js';
import { tr } from '../../lang/index.js';

const HIGH = 3.6; // how high it leaps
const LANDING = 0.26; // seconds until it stands straight again
const BEAM = 16; // how far the great light reaches
const SMOKE = [0.42, 0.42, 0.46];
const S = Math.sin;
const K = Math.cos;

const hits = (dmg) => dmg * might();
const v3 = new Vector3();

/** the end of the barrel, wherever the arm holds it now; y from the floor */
function muzzle(p) {
  p.rig.at('wR', v3, 0, -0.25, 0);
  return { x: v3.x, y: v3.y - fx.H(v3.x, v3.z), z: v3.z };
}

// ------------------------------------------------------------ poses
const kickOf = (p) => p.spare?.recoil?.k || 0;
/** the legs go on walking: it shoots from the hip and need not stand */
const levelled = (r, p) => aim(r, kickOf(p));
const braced = (r, p) => {
  planted(r, 1 + kickOf(p) * 0.3);
  aim(r, kickOf(p));
};
/** the gun held low and across, out of the leap */
const snapped = (r, p) => {
  planted(r, 1.25);
  aim(r, kickOf(p));
  r.add('torso', 0.2, -0.2, 0);
};

// ------------------------------------------------------------ moves
/** light, smoke and noise at the end of the barrel. s: how much of it */
function report(p, c, s) {
  const at = muzzle(p);
  audio.play('boom', { v: 0.28 + s * 0.2, p: 2 - s * 0.6 });
  audio.play('heavy', { v: 0.35 + s * 0.2, p: 1.3 });
  fx.art('shove', at.x, at.y, at.z, c, 1.8 + s, p.yaw, DEEP.sea);
  fx.burst({
    n: 3 + s * 4,
    ...at,
    c: SMOKE,
    kind: 2,
    size: 0.5,
    ang: p.yaw,
    spread: 0.6,
    sp: 4,
    up: 1,
    life: 0.5,
    a: 0.4,
  });
  flash(at.x, at.z, c, 2.4 + s);
  fx.shake(0.08 + s * 0.12);
  p.spare.recoil = { s: -1, k: 1 };
  p.lunge(-4 - s * 5);
}

/** until the arm is back where it was */
function* settle(p, t) {
  const { recoil } = p.spare;
  for (let q = 0; q < t; q += G.dt * p.aspd) {
    recoil.k = Math.max(0, 1 - q / t);
    yield;
  }
  recoil.k = 0;
}

/** one long shot through everybody in the way */
function slug(p, c) {
  report(p, c, 0.3);
  bolt(p, {
    c,
    sp: 38,
    dmg: hits(66),
    r: 0.55,
    size: 0.5,
    style: 'none',
    pierce: 5,
    life: 0.42 * (1 + p.st.reach),
    kb: 5,
    pc: 0.8,
    lit: 1,
    draw: (q) => fx.show('arrow', q.x, 1.5, q.z, c, 1.7, q.ang, q.t, 1, DEEP.sea),
    onHit: (e) => fx.art('blow', e.x, 1.3, e.z, c, 1.7, p.yaw, DEEP.sea),
  });
}

/** the last shell of the drum bursts into five */
function fan(p, c) {
  report(p, c, 1);
  for (let i = -2; i <= 2; i++) {
    bolt(p, {
      c,
      off: i * 0.17,
      sp: 27 - Math.abs(i) * 2,
      dmg: hits(42),
      r: 0.5,
      size: 0.4,
      style: 'none',
      boom: 1.9 * (1 + p.st.reach),
      life: 0.36,
      kb: 9,
      pc: 0.7,
      lit: 1,
      draw: (q) => fx.show('shard', q.x, 1.4, q.z, c, 1.3, q.ang, q.t, 1, DEEP.sea),
    });
  }
}

const moves = {
  range: 13,

  /** three aimed shots, and then the whole drum */
  *attack(p, n) {
    face(p);
    const last = n % 4 === 3;
    p.free = 0.55;
    pose(p, levelled, 34);
    yield* w(p, last ? 0.2 : 0.11);
    face(p);
    const c = tint(p, 'attack');
    if (last) fan(p, c);
    else slug(p, c);
    p.free = 0.55;
    p.poseRate = 60;
    yield* settle(p, last ? 0.3 : 0.2);
  },

  /** out of the leap, at whoever is under its nose */
  *dashAttack(p) {
    face(p);
    const c = tint(p, 'attack');
    pose(p, snapped, 50);
    yield* w(p, 0.08);
    face(p);
    report(p, c, 1.4);
    const x = p.x + S(p.yaw) * 1.8;
    const z = p.z + K(p.yaw) * 1.8;
    fx.art('shove', x, 1, z, c, 5, p.yaw, DEEP.sea);
    fx.art('fist', x, 1.2, z, c, 3, p.yaw, DEEP.sea);
    hitArc(p.x, p.z, p.yaw, 1.4, 5.6 * (1 + p.st.reach), hits(105), 'attack', {
      heavy: true,
      kb: 22,
      pc: 1.2,
      stag: 0.7,
    });
    p.poseRate = 60;
    yield* settle(p, 0.26);
  },

  /** it digs its feet in, finds somebody in its light, and lets all of the light go */
  *special(p) {
    face(p);
    pose(p, braced, 24);
    audio.play('charge', { v: 0.5, p: 1.6 });
    const c = tint(p, 'special');
    for (let t = 0; t < 0.42; t += G.dt * p.aspd) {
      const k = Math.min(1, t / 0.42);
      p.yaw = p.aim;
      const at = muzzle(p);
      fx.line(p.x, p.z, p.yaw, BEAM * Math.min(1, k * 2), 0.16 + (1 - k) * 0.5, c, 0.8, 1);
      fx.glow(at.x, at.y, at.z, 0.4 + k * 1.5, c, 0.6 + k * 0.6);
      fx.lamp(at.x, at.y, at.z, c, 4 + k * 5, 1 + k * 1.5);
      yield;
    }
    yield* w(p, 0);
    const from = muzzle(p);
    const x = p.x + S(p.yaw) * BEAM;
    const z = p.z + K(p.yaw) * BEAM;
    audio.play('beam', { v: 1, p: 0.55 });
    audio.play('boom', { v: 0.7, p: 0.8 });
    fx.flare(FLOW.light, from.x, 1.5, from.z, x, 1.1, z, 1.7, c, DEEP.sea, 0.5);
    fx.art('lance', from.x, 1.5, from.z, c, 9, p.yaw, DEEP.sea);
    fx.climax(from.x, from.z, 0.35, p.yaw);
    fx.kick(p.yaw, 0.5);
    input.rumble(220, 0.9, 0.6);
    report(p, c, 1.8);
    hitLine(p.x, p.z, p.yaw, BEAM, 1.3, hits(230), 'special', { heavy: true, kb: 16, pc: 1.6, stag: 0.8 });
    fx.boom(x, z, 3.2, c, 1);
    fx.scorch(x, z, 1.8);
    hitCircle(x, z, 3.2, hits(80), 'special', { heavy: true, kb: 10, pc: 0.8 });
    p.poseRate = 50;
    yield* settle(p, 0.42);
  },
};

/** what it was standing on when it jumped */
function keg(p) {
  const { x, z } = p;
  const c = tint(p, 'dash');
  const r = 3 * (1 + p.st.reach);
  hazard({
    x,
    z,
    r,
    delay: 0.6,
    own: 0,
    c,

    draw: (o, k) => {
      fx.show('cask', x, 0.45, z, c, 0.8 + (k > 0.7 ? S(o.t * 60) * 0.06 : 0), 0, o.t, 1, DEEP.sea);
      fx.lamp(x, 0.8, z, c, 3 + k * 4, 0.6 + k);
    },

    fn: () => {
      fx.boom(x, z, r, c, 0.9);
      fx.scorch(x, z, r * 0.6);
      fx.shake(0.3);
      audio.play('boom', { x, z, v: 0.6, p: 0.95 });
      hitCircle(x, z, r, hits(95), 'dash', { heavy: true, kb: 14, pc: 1, stag: 0.6 });
    },
  });
}

/** one long step over everybody, and something left behind for whoever comes after it */
const dash = {
  t: 0.5,
  v: 18,
  inv: 0.52,
  cd: 1.1,
  n: 1,
  window: 0.3,

  start: (p) => {
    p.spare.flight = 0;
    p.spare.land = 0;
    p.rig.squash(0.78, 0.2);
    audio.play('heavy', { v: 0.5, p: 0.8 });
    fx.wave(p.x, p.z, 2, tint(p, 'dash'), 0.3);
    keg(p);
  },

  during: (p) => {
    const k = 1 - Math.max(0, p.dashT) / dash.t;
    p.spare.flight = k;
    p.leap = S(k * Math.PI) * HIGH;
    if (input.pressed.attack > 0) input.pressed.attack = 0.1; // asked for in the air, it comes out of the landing
  },

  end: (p) => {
    p.leap = 0;
    p.spare.land = LANDING;
    p.rig.squash(0.82, 0.24);
    audio.play('slam', { v: 0.45, p: 1.2 });
    fx.art('quake', p.x, 0, p.z, SMOKE, 1.9, p.yaw, DEEP.sea);
    fx.shake(0.18);
  },
};

export const STYLITE = {
  id: 'stylite',
  icon: 'stylite',
  c: rgb(0x7fe0d8),
  most: 48,
  hull: 170,
  costs: { attack: 0, special: 4 },
  burns: true,
  r: 0.7,
  tall: 4.6,
  stacks: [[0.02, 4.2, -0.86]],
  speed: 1,
  blast: { r: 5, dmg: 180 },
  moves,
  dash,
  name: tr('spare.stylite.name'),
  d: tr('spare.stylite.d'),
};
