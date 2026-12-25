// How each Lampwright shows who they are: a breath in, one big gesture with their own weapon, and what it does to the air.
// The gestures are those of their Cast and their Nova, so they always fit the body (src/models/player.js).
import { rgb, TAU } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { MOTION } from '../../models/player.js';
import { C } from '../combat/colors.js';
import { hold, rising, say, spark, thud } from './kit.js';

const TIDE = rgb(0x4fc3ff);
const BONE = rgb(0xc6f25a);
const S = Math.sin;
const COAT = ['coat', 0.8];

/**
 * wind, big: more on top of the two poses (rig, seconds). hit(d): the moment itself. air(d, k): while it is held.
 * spin: turns round once on the way into it. snd: what the gesture itself sounds like, if it is not a coat swept round
 */
const FLOURISH = {
  maren: {
    hit(d) {
      spark(d.x, 2.4, d.z, C.gold, 18);
      fx.wave(d.x, d.z, 5, C.gold, 0.6);
    },
    air: (d) => rising(d.x, d.z, C.gold, 1.2, 4),
  },
  sorrel: {
    spin: 1,
    big: (r, t) => {
      r.set('wR', t * 16, 0, 0);
      r.set('wL', t * -16, 0, 0);
    },
    hit(d) {
      fx.burst({ n: 16, x: d.x, z: d.z, y: 1.1, c: [0.85, 0.3, 0.5], sp: 7, up: 1, life: 0.4, size: 0.12 });
    },
  },
  bram: {
    snd: ['settle', 0.9],
    hit(d) {
      thud(d.x, d.z, C.ember, 0.9);
    },
    /** up, and straight down into the floor */
    big(r, t) {
      const k = Math.min(1, Math.max(0, t - 0.12) * 9);
      r.set('torso', -0.3 + 0.7 * k);
      for (const [n, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        r.set('arm' + n, -2.9 + 1.9 * k, 0, s * 0.2 - s * 0.35 * k);
        r.set('fore' + n, -0.2 - 0.3 * k);
      }
      r.set('head', -0.2 + 0.1 * k);
      r.set('wR', 0.9 * k);
      r.set('legL', -0.35 * k, 0, 0.15);
      r.set('shinL', 0.4 * k);
    },
  },
  ilse: {
    snd: ['coat', 0.7, 1.2],
    hit(d) {
      fx.beam(d.x, 2.2 + d.h, d.z, d.x, 16 + d.h, d.z, 0.5, C.frost);
      fx.burst({ n: 20, x: d.x, z: d.z, y: 2.4, c: C.frost, sp: 1.5, up: 15, grav: 6, life: 1, size: 0.13 });
      fx.light(d.x, 3, d.z, C.frost, 9, 0.5, 4);
    },
    air: (d) => rising(d.x, d.z, C.frost, 1.4, 2),
  },
  odo: {
    spin: 2,
    hit(d) {
      fx.wave(d.x, d.z, 6, C.ember, 0.8);
    },
    air(d) {
      for (let i = 0; i < 2; i++) {
        const a = d.animT * 7 + i * Math.PI;
        fx.glow(d.x + S(a) * 1.6, 1.3 + d.h, d.z + Math.cos(a) * 1.6, 0.9, C.ember, 0.8);
      }
    },
  },
  tove: {
    snd: ['settle', 0.7],
    hit(d) {
      spark(d.x, 1.5, d.z, C.ember, 22);
      fx.burst({
        n: 8,
        x: d.x,
        z: d.z,
        y: 1.8,
        c: [0.6, 0.55, 0.52],
        kind: 2,
        sp: 1.6,
        up: 3,
        size: 0.6,
        life: 1,
        a: 0.5,
      });
      fx.shake(0.3);
    },
    air: (d) => rising(d.x, d.z, C.ember, 0.9, 4),
  },
  nerys: {
    snd: ['coat', 0.8, 1.1],
    big: (r, t) => r.set('wR', 0.2, 0, Math.max(0, 0.5 - t) * 24),
    hit(d) {
      fx.wave(d.x, d.z, 5.5, TIDE, 0.7);
      fx.burst({ n: 24, x: d.x, z: d.z, y: 0.3, rad: 1.2, c: TIDE, sp: 1.5, up: 8, life: 0.8, size: 0.13 });
    },
  },
  morrow: {
    snd: ['coat', 0.8, 0.8],
    hit(d) {
      fx.wave(d.x, d.z, 5, BONE, 0.9);
    },
    air(d, k) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + d.animT * 0.8;
        fx.glow(d.x + S(a) * 1.5, 0.5 + d.h + k * 1.6, d.z + Math.cos(a) * 1.5, 0.55, BONE, 0.9);
      }
    },
  },
};

/** T: how long all of it takes */
export function* flourish(d, T = 1.7) {
  const f = FLOURISH[d.hid];
  const M = MOTION[d.hid];
  const yaw = d.yaw;
  let t = 0;
  d.poseRate = 14;
  d.pose = (r) => {
    M.cast(r, d);
    f.wind?.(r, t);
  };
  yield* hold(T * 0.22);
  d.poseRate = 22;
  d.pose = (r) => {
    M.nova(r, d);
    f.big?.(r, t);
  };
  let hit = false;
  yield* hold(T * 0.62, (k) => {
    t = k * T * 0.62;
    if (f.spin) d.yaw = d.face = yaw + Math.min(1, t / 0.4) * f.spin * TAU;
    if (!hit && t > 0.2) {
      hit = true;
      f.hit(d);
      say(...(f.snd || COAT));
    }
    if (hit) f.air?.(d, k);
  });
  d.yaw = d.face = yaw;
  d.poseRate = 12;
  d.pose = null;
  say('pouch', 0.7);
  yield* hold(T * 0.16);
}

/** they lift the lantern over their head and it burns brighter. For any hero */
export const liftLamp = (r, k = 1) => {
  r.set('armL', -2.95 * k, 0, 0.12);
  r.set('foreL', -0.1 * k);
  r.set('torso', -0.12 * k);
  r.set('head', -0.3 * k);
};

/** down on one knee, head bowed. k: how far */
export const kneeling = (r, k = 1) => {
  r.pos('hips', 0, -0.43 * k, 0);
  r.set('hips', 0.12 * k);
  r.set('torso', 0.32 * k);
  r.set('head', 0.4 * k);
  r.set('legL', -1.5 * k, 0, 0.1);
  r.set('shinL', 1.5 * k);
  r.set('legR', -0.1 * k);
  r.set('shinR', 1.75 * k);
};

/** flat on the back. k: how far */
export const lying = (r, k = 1) => {
  r.set('hips', -1.45 * k, 0, 0);
  r.pos('hips', 0, -0.66 * k, 0);
  r.set('torso', 0.05 * k);
  r.set('head', 0.15 * k, 0.4 * k, 0);
  r.set('armL', -0.2, 0, 1.1 * k);
  r.set('armR', -0.2, 0, -0.7 * k);
  r.set('legL', -0.15 * k, 0, 0.15);
  r.set('shinL', 0.35 * k);
  r.set('legR', 0, 0, -0.12);
};

/** they look down at themselves, and shake it off */
export const dusting = (r, t) => {
  r.set('torso', 0.3);
  r.set('head', 0.35, S(t * 9) * 0.25, 0);
  r.set('armL', -0.7 + S(t * 16) * 0.25, 0, 0.1);
  r.set('foreL', -0.9);
  r.set('armR', 0.1, 0, -0.35);
};

/** arms crossed: nothing here impresses them */
export const crossed = (r) => {
  r.set('armL', -0.75, 0, -0.45);
  r.set('foreL', -1.5, 0, -0.5);
  r.set('armR', -0.7, 0, 0.45);
  r.set('foreR', -1.45, 0, 0.5);
  r.set('head', -0.08);
  r.set('legR', 0.1, -0.3, -0.12);
};

/** falling, arms and coat up */
export const falling = (r, t) => {
  r.set('torso', 0.25);
  r.set('head', 0.25);
  r.set('armL', -0.4, 0, 2.1 + S(t * 17) * 0.15);
  r.set('armR', -0.4, 0, -2.1 - S(t * 19) * 0.15);
  r.set('legL', -0.9, 0, 0.15);
  r.set('shinL', 1.2);
  r.set('legR', 0.3, 0, -0.15);
  r.set('shinR', 0.5);
  r.set('skF', -0.9);
  r.set('skB', 1.1);
};

/** the moment they are down: one fist on the floor */
export const landed = (r) => {
  kneeling(r, 1);
  r.set('torso', 0.6);
  r.set('head', -0.35);
  r.set('armR', -0.7, 0, -0.1);
  r.set('foreR', 0.2);
  r.set('armL', 0.7, 0, 0.9);
};
