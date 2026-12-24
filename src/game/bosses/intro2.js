// How the second boss of every hall comes in. Same tools as intro.js: a sign of the thing first, then the thing.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { rand, chance, TAU } from '../../core/utils.js';
import { T, FI, AQ, VI, PK, GO, BN, crash, rock, root } from './kit.js';
import { plunge } from './ink.js';
import { D, LM, Y0, cut, drift, ease, fog, hold, scream, snd } from './stage.js';

const S = Math.sin;
const K = Math.cos;

/** one beat after another, and what sounds on each of them */
const beats = (n, f) => {
  let i = 0;
  return (k) => {
    if (k * n >= i && i < n) f(i++);
  };
};

const spatter = (x, z, c, n = 12, up = 8) => fx.burst({ n, x, z, y: 0.2, sp: 4, up, c, life: 0.8, size: 0.22 });

export const INTRO2 = {
  // an empty hall, and somebody counting it in
  *ewald([e]) {
    e.pn = 'kneel';
    G.darkT = 0.45;
    cut(LM, 9, LM, 17, 0.1);
    drift({ x: e.x, z: e.z, y: 3, d: 18, pitch: 0.18 }, 2.4);
    const bar = beats(4, (i) => {
      snd('bell', 0.45 + i * 0.12, 1.5);
      fx.wave(e.x, e.z, 3 + i * 1.6, GO, 0.5);
    });
    yield* hold(2.4, (k) => {
      fog(2);
      bar(k);
      fx.lamp(e.x, 3, e.z, GO, 9, 0.6 + k);
    });
    e.pn = 'up';
    e.rig.rate = 5;
    cut(e.x, 4.6, e.z, 14, 0, Y0 + 0.28);
    drift({ d: 11.5, y: 5.2 }, 1.2);
    snd('charge', 0.5, 0.6);
    yield* hold(1.2);
    // and the downbeat
    e.pn = 'slam';
    e.rig.rate = 40;
    snd('bell', 1, 0.5);
    fx.shake(0.5);
    fx.wave(e.x, e.z, 10, GO, 0.7);
    G.darkT = 0;
    yield* hold(0.35);
    yield* scream(e, GO, { p: 0.9 });
  },

  // the floor is dug from below
  *morchel([e]) {
    e.sink = 9;
    e.noWalk = true;
    cut(-9, 5, -9, 21, 0.3);
    drift({ x: e.x, z: e.z, y: 1.5, d: 16 }, 2.2);
    const dig = beats(5, (i) => {
      const a = i * 2.4;
      snd('slam', 0.4 + i * 0.1, 0.8);
      fx.shake(0.2 + i * 0.07);
      rock(e.x + S(a) * 2, e.z + K(a) * 2, 1);
    });
    yield* hold(2.2, (k) => {
      fog(2);
      dig(k);
      if (chance(0.25)) fx.mote(e.x + rand(-3, 3), 0.3, e.z + rand(-3, 3), PK, 0.1, 1.6, 1);
    });
    e.pn = 'up';
    crash(e, e.x, e.z, 4.5, { c: BN, p: 0.6 });
    cut(e.x, 2.4, e.z, 19, 0.12, Y0 - 0.2);
    drift({ y: 3.8, d: 17 }, 0.9);
    yield* hold(0.55, (k) => {
      e.sink = 9 * (1 - ease(k));
      fx.shake(0.4);
      if (chance(0.3)) rock(e.x + rand(-3, 3), e.z + rand(-3, 3), 0.9);
    });
    e.sink = 0;
    e.pn = 'slam';
    e.rig.rate = 30;
    snd('step', 1, 0.5);
    yield* hold(0.7);
    yield* scream(e, PK, { p: 0.65 });
  },

  // a pyre nobody lit, until he turns his head
  *harrow([e]) {
    e.pn = 'kneel';
    e.yaw = Y0 + 0.5;
    G.darkT = 0.5;
    cut(LM + 3, 8, LM + 3, 20, 0.12);
    drift({ x: e.x, z: e.z, y: 3, d: 19, pitch: 0.14 }, 2.1);
    yield* hold(2.1, (k) => {
      fog(3, 1.5);
      if (k > 0.5 && chance(0.12)) root(e.x + rand(-4, 4), e.z + rand(-4, 4), 0.7);
    });
    snd('step', 0.9, 0.5);
    cut(e.x, 5.4, e.z, 11, 0, Y0 + 0.35);
    drift({ d: 9.5 }, 1);
    e.rig.rate = 4;
    e.pn = null;
    yield* hold(1, (k) => {
      e.yaw = Y0 + 0.5 * (1 - ease(k));
    });
    e.pn = 'up';
    e.rig.rate = 6;
    cut(e.x, 3.6, e.z, 23, 0.1);
    drift({ y: 5, d: 20 }, 1);
    snd('charge', 0.8, 0.5);
    yield* hold(1, () => {
      fx.shake(0.15);
      if (chance(0.2)) root(e.x + rand(-6, 6), e.z + rand(-6, 6), 1);
    });
    e.pn = 'slam';
    e.rig.rate = 38;
    crash(e, e.x, e.z, 4, { c: T });
    G.darkT = 0;
    yield* hold(0.35);
    yield* scream(e, T, { p: 0.6, two: 1 });
  },

  // he has been kneeling at the one stone without a name
  *halvard([e]) {
    e.pn = 'kneel';
    cut(LM, 7, LM, 16, 0.1);
    drift({ x: e.x, z: e.z, y: 2.4, d: 13, pitch: 0.12 }, 2.3);
    yield* hold(2.3, () => fog(2));
    snd('gear', 0.6, 1.4);
    cut(e.x, 2.2, e.z, 8.5, 0.02, Y0 + 0.4);
    drift({ y: 4, d: 9.5 }, 1);
    e.pn = null;
    e.rig.rate = 4;
    yield* hold(1);
    // a salute, because it is a fight between two people
    e.pn = 'guard';
    e.rig.rate = 9;
    snd('bell', 0.8, 1.3);
    yield* hold(0.9, (k) => k > 0.3 && fx.lamp(e.x, 4, e.z, BN, 8, 1.4));
    e.pn = 'hit';
    e.rig.rate = 38;
    snd('heavy', 1, 0.9);
    fx.wave(e.x, e.z, 6, BN, 0.5);
    yield* hold(0.35);
    yield* scream(e, BN, { p: 1.1 });
  },

  // the whistle, the pressure, the furnace door
  *brannock([e]) {
    e.pn = 'stall';
    e.heat = 0;
    G.darkT = 0.35;
    cut(LM, 8, LM, 19, 0.08);
    drift({ x: e.x, z: e.z, y: 2.6, d: 18, pitch: 0.14 }, 2);
    const tick = beats(5, (i) => snd('gear', 0.4 + i * 0.1, 0.6 + i * 0.12));
    yield* hold(2, (k) => {
      fog(2);
      tick(k);
      e.heat = k * 2;
    });
    e.pn = 'open';
    e.rig.rate = 8;
    snd('charge', 0.8, 1.1);
    cut(e.x, 3.4, e.z, 10, 0.04, Y0 + 0.22);
    drift({ d: 8.6 }, 1.1);
    yield* hold(1.1, (k) => {
      e.heat = 2 + k * 2;
      fx.lamp(e.x + 2, 3, e.z + 2, FI, 12, 1 + k * 3);
      fx.shake(0.1 + k * 0.15);
    });
    e.pn = 'slam';
    e.rig.rate = 40;
    cut(e.x, 3.6, e.z, 21, 0.08);
    crash(e, e.x + 1.6, e.z + 1.6, 4, { c: FI, p: 0.6 });
    G.darkT = 0;
    yield* hold(0.4);
    e.heat = 0;
    yield* scream(e, FI, { p: 0.7, two: 1 });
  },

  // loose pages, then the hand that was holding them
  *quillon([e]) {
    e.fadeV = 1;
    e.ghost = true;
    cut(LM, 8, LM, 18, 0.08);
    drift({ x: e.x, z: e.z, y: 3.4, d: 17, pitch: 0.12 }, 2.2);
    const leaf = beats(12, (i) => {
      const a = i * 2.4;
      snd('blip', 0.35, 0.8 + i * 0.05);
      fx.art('shard', e.x + S(a) * (6 - i * 0.4), 1 + i * 0.25, e.z + K(a) * (6 - i * 0.4), BN, 1.2, a);
    });
    yield* hold(2.2, (k) => {
      fog(1);
      leaf(k);
      fx.show('closing', e.x, 2.4, e.z, VI, 5 - k * 2, 0, (k * 6 * 0.34) % 0.34, 0.9);
    });
    snd('hex', 0.8, 0.7);
    e.pn = 'shut';
    e.rig.rate = 30;
    yield* hold(0.45, (k) => {
      e.fadeV = 1 - k;
    });
    e.fadeV = 0;
    e.pn = 'write';
    e.rig.rate = 8;
    cut(e.x, 4.8, e.z, 10, 0, Y0 - 0.25);
    drift({ d: 8.8 }, 1.3);
    snd('arrow', 0.5, 1.4);
    yield* hold(1.3);
    yield* scream(e, VI, { p: 1.2, two: 1 });
  },

  // she finishes the figure she was dancing
  *ysmere([e]) {
    const [x, z] = D.home[0];
    e.free = true;
    e.pn = 'spin';
    cut(LM, 7, LM, 19, 0.08);
    drift({ x, z, y: 2.6, d: 18, pitch: 0.16 }, 2.4);
    const bar = beats(6, (i) => {
      snd('bell', i % 3 ? 0.35 : 0.7, i % 3 ? 1.7 : 1.25);
      spatter(e.x, e.z, AQ, 8, 5);
    });
    yield* hold(2.4, (k) => {
      fog(1);
      bar(k);
      const a = -2.4 + ease(k) * TAU;
      const r = 6 * (1 - ease(k));
      e.x = x + S(a) * r;
      e.z = z + K(a) * r;
      e.spinA = k * TAU * 3;
      e.hop = Math.abs(S(k * TAU * 1.5)) * 0.5;
      fx.lamp(e.x, 2, e.z, PK, 6, 1);
    });
    e.x = x;
    e.z = z;
    e.spinA = e.hop = 0;
    e.pn = 'curtsy';
    e.rig.rate = 7;
    cut(e.x, 3.4, e.z, 11, 0.04, Y0 + 0.3);
    drift({ d: 9.4 }, 1.3);
    yield* hold(1.3);
    e.pn = 'aim';
    e.rig.rate = 16;
    snd('swing1', 0.9, 1.2);
    yield* hold(0.55);
    yield* scream(e, PK, { p: 1.4, two: 1 });
  },

  // a lantern comes along the sea floor and up over the rail
  *holm([e]) {
    const [x, z] = D.home[0];
    e.free = true;
    e.ghost = true;
    const from = [-20, -8];
    [e.x, e.z] = from;
    e.yaw = Math.atan2(x - from[0], z - from[1]);
    e.hop = -9;
    G.darkT = 0.5;
    cut(LM, 7, LM, 19, 0.1);
    drift({ y: 2, d: 22, pitch: 0.2 }, 2);
    const bell = beats(3, (i) => snd('bell', 0.5 + i * 0.2, 0.6));
    yield* hold(2, (k) => {
      fog(3, 1.5);
      bell(k);
      const q = from[0] - 3 + k * 5;
      fx.glow(q, -1.6 + k * 1.6, from[1], 1.6, GO, 1);
      fx.lamp(q, 0.8, from[1], GO, 5 + k * 5, 1 + k);
    });
    e.pn = 'air';
    e.rig.rate = 20;
    snd('water', 1, 0.5);
    spatter(from[0] + 3, from[1], AQ, 26, 12);
    cut(-8, 3.4, -7, 22, 0.12);
    yield* hold(0.8, (k) => {
      e.x = from[0] + (x - from[0]) * k;
      e.z = from[1] + (z - from[1]) * k;
      e.hop = -9 * (1 - k) + S(k * 3.14) * 9;
    });
    e.hop = 0;
    e.yaw = Y0;
    e.pn = 'slam';
    e.rig.rate = 40;
    crash(e, e.x, e.z, 4, { c: AQ, p: 0.6 });
    plunge(e.x, e.z, 3, AQ);
    yield* hold(0.4);
    // he holds the light up to see whether you are one of his
    e.pn = 'order';
    e.rig.rate = 5;
    G.darkT = 0;
    cut(e.x, 4, e.z, 10.5, 0, Y0 - 0.3);
    drift({ d: 9 }, 1.2);
    yield* hold(1.2, () => fx.lamp(e.x + 1, 6, e.z + 1, GO, 12, 2));
    yield* scream(e, AQ, { p: 0.5 });
  },

  // one light too many in the sky
  *vael([e]) {
    e.free = true;
    e.ghost = true;
    e.hop = 40;
    e.pn = 'curl';
    G.darkT = 0.8;
    cut(LM, 9, LM, 21, -0.05);
    drift({ x: e.x, z: e.z, y: 6, d: 26, pitch: 0.06 }, 2.2);
    yield* hold(2.2, (k) => {
      fog(1);
      const h = 26 - k * 8;
      fx.show('star', e.x, h * 0.5, e.z, VI, 1 + k * 2, 0, (k * 7 * 0.3) % 0.3, 1);
      fx.lamp(e.x, 3, e.z, VI, 6 + k * 10, 0.6 + k * 2);
      if (k > 0.6) fx.shake(0.2 * k);
    });
    snd('charge', 1, 0.5);
    cut(e.x, 3, e.z, 26, 0.12);
    yield* hold(0.4, (k) => {
      e.hop = 40 * (1 - k * k);
    });
    e.hop = 0;
    e.pn = 'slam';
    e.rig.rate = 40;
    e.rig.squash(0.8, 0.35);
    crash(e, e.x, e.z, 6, { c: VI, p: 0.45 });
    fx.climax(e.x, e.z, 0.7);
    yield* hold(0.8);
    e.pn = 'kneel';
    e.rig.rate = 5;
    cut(e.x, 3.2, e.z, 12, 0.02, Y0 + 0.3);
    drift({ y: 5.4, d: 13 }, 1.3);
    yield* hold(0.5);
    e.pn = 'call';
    snd('hex', 0.8, 0.5);
    yield* hold(0.9);
    G.darkT = 0;
    yield* scream(e, VI, { p: 0.5, two: 1 });
  },
};
