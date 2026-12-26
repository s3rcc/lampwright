// How each Lampwright shows who they are: a breath in, one big gesture with their own weapon, and what it does to the air.
// The gestures themselves are in models/signatures.js.
import { rgb, TAU } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { HIT, LENGTH, SIGNATURES } from '../../models/signatures.js';
import { C } from '../combat/colors.js';
import { hold, rising, say, spark, thud } from './kit.js';

const TIDE = rgb(0x4fc3ff);
const BONE = rgb(0xc6f25a);
const SONG = rgb(0x58f0d8);
const S = Math.sin;
const COAT = ['coat', 0.8];

/**
 * hit(d): the moment itself. air(d, k): while it is held. spin: how often they turn round on the way into it.
 * snd: what the gesture itself sounds like, if it is not a coat swept round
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
    hit(d) {
      fx.burst({ n: 16, x: d.x, z: d.z, y: 1.1, c: [0.85, 0.3, 0.5], sp: 7, up: 1, life: 0.4, size: 0.12 });
    },
  },
  bram: {
    snd: ['settle', 0.9],
    hit(d) {
      thud(d.x, d.z, C.ember, 0.9);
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
  ligeia: {
    snd: ['gliss', 0.8],
    hit(d) {
      fx.wave(d.x, d.z, 5.5, SONG, 0.8);
      fx.burst({ n: 22, x: d.x, z: d.z, y: 0.3, rad: 0.9, c: SONG, sp: 2, up: 9, life: 0.8, size: 0.13 });
    },
    air(d, k) {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + d.animT * 1.6;
        fx.glow(d.x + S(a) * 1.4, 1 + d.h + k * 1.4, d.z + Math.cos(a) * 1.4, 0.6, SONG, 0.9);
      }
    },
  },
};

const TURNING = 0.42; // seconds one turn takes
const slowly = (k) => k * k * (3 - 2 * k);

/** T: how long all of it takes */
export function* flourish(d, T = LENGTH) {
  const f = FLOURISH[d.hid];
  const speed = LENGTH / T;
  const yaw = d.face;
  const hit = HIT / speed;
  d.play(SIGNATURES[d.hid], { speed });
  yield* hold(hit * 0.5);
  const turning = (TURNING * (f.spin || 0)) / speed;
  let t = hit * 0.5;
  let done = false;
  yield* hold(T - t, (k) => {
    t = hit * 0.5 + k * (T - hit * 0.5);
    if (f.spin && t - hit * 0.5 < turning) d.yaw = d.face = yaw + slowly((t - hit * 0.5) / turning) * f.spin * TAU;
    else if (f.spin && d.face !== yaw) d.yaw = d.face = yaw;
    if (!done && t > hit) {
      done = true;
      f.hit(d);
      say(...(f.snd || COAT));
    }
    if (done && t < T * 0.8) f.air?.(d, (t - hit) / (T * 0.8 - hit));
  });
  d.yaw = d.face = yaw;
  say('pouch', 0.7);
}
