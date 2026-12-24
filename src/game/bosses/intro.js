// Boss entrances. Each is a short script with its own camera: the hall first, then a sign of the thing, then the thing.
// Any of attack, dash or interact skips to the fight; settle() puts everything where the fight expects it.
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { R } from '../../render/renderer.js';
import { audio } from '../../core/audio.js';
import { input } from '../../core/input.js';
import { C } from '../combat/colors.js';
import { rgb, rand, chance, clamp, angOf, TAU } from '../../core/utils.js';
import { T, FI, IC, AQ, PK, GO, BN, crash, rock, root } from './kit.js';
import { surface, layTrail } from './abyss.js';

const S = Math.sin;
const K = Math.cos;
const Y0 = Math.PI / 4;
const ease = (k) => k * k * (3 - 2 * k);
const LM = -14.4;
let D = null;

const cut = (x, y, z, d, pitch, yaw = Y0) => {
  G.shot = { x, y, z, d, pitch, yaw, w: 1 };
  D.to = null;
};

const drift = (o, t) => {
  const s = G.shot;
  const a = { ...s };
  D.to = { a, b: { ...s, ...o }, t: 0, T: t };
};

function* hold(t, f) {
  let k = 0;
  while (k < t) {
    k += D.dt;
    f?.(Math.min(1, k / t));
    yield;
  }
}

const snd = (n, v = 0.8, p = 1) => audio.play(n, { v, p });

const name = (e) => {
  G.ui.bossCard(D.info.name, D.info.title);
};

/** the roar every entrance ends on: title, shake, wave, wind on the camera */
function* scream(e, c, o = {}) {
  const [y, d] = VIEW[D.id];
  cut(
    D.id === 'twins' ? -3.7 : e.x,
    y,
    D.id === 'twins' ? -3.7 : e.z,
    d,
    -Math.asin(clamp((y - 1.5) / (d * (R.cam.aspect < 1.3 ? 1.5 : 1)), 0, 0.4)),
    Y0 + 0.13,
  );
  drift({ d: d * 0.94, yaw: Y0 + 0.1 }, 1.7);
  e.pn = 'roar';
  e.rig.rate = 24;
  snd('roar', 1, o.p || 0.75);
  if (o.two) later(0.18, () => snd('roar', 0.7, (o.p || 0.75) * 1.5));
  name(e);
  fx.shake(1);
  fx.wave(e.x, e.z, 16, c, 1, 0.12, 1.5);
  fx.light(e.x, 4, e.z, c, 18, 0.9, 5);
  yield* hold(o.t || 1.7, (k) => {
    if (k < 0.7) fx.shake(0.25);
    fx.wind?.();
    if (chance(0.7)) {
      const a = rand(TAU);
      fx.burst({
        n: 1,
        x: e.x + S(a) * 2,
        z: e.z + K(a) * 2,
        y: rand(0.5, 3),
        ang: a,
        spread: 0.2,
        sp: rand(9, 15),
        up: 1,
        drag: 1.5,
        c,
        kind: 0,
        size: 0.2,
        life: 0.7,
      });
    }
  });
}

/** height and distance that hold each boss, head to foot, from just behind the hero */
const VIEW = {
  vesper: [5.6, 25],
  hesk: [4.8, 23],
  groth: [4, 22.5],
  ossuar: [6.2, 28],
  vharok: [6, 29],
  twins: [3.4, 18.5],
  ormgrath: [5.6, 26],
  ygrith: [6.6, 30],
  orrhal: [5, 24],
};

const fog = (n, y = 0.6) => {
  for (let i = 0; i < n; i++) {
    if (chance(0.4)) {
      fx.burst({
        n: 1,
        x: rand(-15, 6),
        z: rand(-15, 6),
        y: rand(0, y),
        sp: 0.7,
        up: 0.2,
        grav: 0,
        drag: 0.2,
        c: rgb(G.arena.realm.orn).map((v) => v * 0.13 + 0.03),
        kind: 2,
        size: rand(1.4, 2.6),
        life: 2.4,
        a: 0.3,
      });
    }
  }
};

const INTRO = {
  *vesper([e]) {
    // candles walk toward a kneeling statue
    e.pn = 'kneel';
    e.yaw = Y0;
    e.eclipse = 0;
    G.darkT = 0.5;
    cut(LM, 9.5, LM, 15, 0.12);
    drift({ x: e.x, z: e.z, y: 3.4, d: 17, pitch: 0.2 }, 2.3);
    const lit = [];
    yield* hold(2.3, (k) => {
      fog(2);
      if (k * 8 > lit.length) {
        const i = lit.length;
        const s = i % 2 ? 1 : -1;
        const d = 9 - i * 1.15;
        lit.push([e.x + 0.707 * d + s * 2.4, e.z + 0.707 * d - s * 2.4]);
        snd('bell', 0.25 + i * 0.05, 1.7 - i * 0.12);
      }
      for (const [x, z] of lit) {
        fx.glow(x, 0.9, z, 0.7, GO, 1.2);
        fx.lamp(x, 1, z, GO, 5, 1);
      }
    });
    e.pn = 'pray';
    cut(e.x, 6.3, e.z, 12, -0.06, Y0 + 0.3);
    drift({ d: 9.5, y: 7 }, 1.1);
    snd('charge', 0.5, 0.5);
    yield* hold(1.1, (k) => {
      e.hop = ease(k) * 0.5;
    });
    e.pn = 'spin';
    e.rig.rate = 5;
    snd('bell', 1, 0.45);
    cut(e.x, 5, e.z, 22, 0.04, Y0 - 0.25);
    drift({ d: 20, y: 5.4 }, 1);
    yield* hold(0.9, (k) => {
      e.hop = 0.5 + ease(k) * 0.9;
    });
    G.darkT = 0;
    yield* scream(e, GO, { p: 1.15, two: 1 });
  },

  *groth([e]) {
    // a hill with an eye in it
    e.pn = 'sleep';
    e.yaw = Y0;
    cut(e.x - 3, 5.5, e.z - 3, 22, 0.34);
    drift({ d: 15, y: 2.4, x: e.x, z: e.z, pitch: 0.2 }, 2.1);
    yield* hold(2.1, (k) => {
      fog(2);
      if (chance(0.3)) fx.mote(e.x + rand(-3, 3), 3.5, e.z + rand(-3, 3), PK, 0.1, 2, 0.9);
      if (k > 0.55) fx.shake(0.1 * k);
    });
    snd('step', 1, 0.4);
    const p = e.rig;
    const ex = e.x + 0.9 * S(Y0) * 2 + K(Y0) * 1.2;
    const ez = e.z + 0.9 * K(Y0) * 2 - S(Y0) * 1.2;
    void p;
    cut(ex, 2.6, ez, 6.5, 0.12, Y0 + 0.25);
    yield* hold(0.55);
    e.pn = 'kneel';
    e.rig.rate = 7;
    snd('hex', 0.7, 0.5);
    yield* hold(0.75);
    e.pn = 'up';
    e.rig.rate = 5;
    cut(e.x, 2.6, e.z, 20, 0.14);
    drift({ y: 3.6, d: 17 }, 0.9);
    snd('slam', 1, 0.5);
    yield* hold(0.85, () => {
      fx.shake(0.35);
      if (chance(0.14)) rock(e.x + rand(-4, 4), e.z + rand(-4, 4), 1);
    });
    e.pn = 'slam';
    e.rig.rate = 40;
    crash(e, e.x, e.z, 5, { c: PK, p: 0.5 });
    yield* hold(0.25);
    yield* scream(e, PK, { p: 0.5 });
  },

  *hesk([e]) {
    // hooves in the mist, twice round, then over the thorns
    const h = [e.x, e.z];
    e.free = true;
    e.pn = 'gallop';
    e.fadeV = 0;
    G.darkT = 0.35;
    cut(-10, 2.5, -10, 24, 0.12);
    const run = function* (x0, z0, x1, z1, t) {
      e.yaw = angOf(x1 - x0, z1 - z0);
      e.x = x0;
      e.z = z0;
      let n = 0;
      yield* hold(t, (k) => {
        e.x = x0 + (x1 - x0) * k;
        e.z = z0 + (z1 - z0) * k;
        e.hop = Math.abs(S(k * 14)) * 0.5;
        e.walk = k * 26;
        fog(5, 2);
        n += D.dt;
        if (n > 0.16) {
          n = 0;
          snd('step', 0.6, 1.1);
          fx.burst({
            n: 4,
            x: e.x,
            z: e.z,
            y: 0.3,
            sp: 3,
            up: 2,
            c: [0.1, 0.2, 0.17],
            kind: 2,
            size: 1.2,
            life: 0.8,
            a: 0.5,
          });
        }
      });
    };
    yield* run(-27, 1, 1, -27, 1.15);
    cut(-10, 2.8, -10, 19, 0.05, Y0 + 0.25);
    yield* run(0, -20, -20, 0, 1.05);
    e.yaw = Y0;
    e.x = e.z = -19;
    e.hop = 0;
    yield* hold(0.35, () => fog(5, 2));
    e.pn = 'air';
    e.rig.rate = 20;
    snd('dash', 1, 0.5);
    cut(-7, 4, -7, 21, 0.1);
    yield* hold(0.85, (k) => {
      e.x = -19 + (h[0] + 19) * k;
      e.z = -19 + (h[1] + 19) * k;
      e.hop = S(k * 3.14) * 7;
    });
    e.hop = 0;
    e.pn = 'slam';
    e.rig.rate = 40;
    crash(e, e.x, e.z, 4.5, { c: T });
    for (let i = 0; i < 10; i++) root(e.x + rand(-5, 5), e.z + rand(-5, 5), 1);
    yield* hold(0.4);
    G.darkT = 0;
    e.pn = 'rear';
    e.rig.rate = 8;
    drift({ y: 4.4, d: 16.5, x: e.x, z: e.z }, 0.6);
    yield* hold(0.6);
    yield* scream(e, T, { p: 0.95 });
  },

  *ossuar([e]) {
    // two hands, then the rest of him
    const L = e.rig.legs;
    const c = K(e.yaw);
    const s = S(e.yaw);
    const W = (x, z) => [e.x + (x * c + z * s) * e.scale, e.z + (-x * s + z * c) * e.scale];
    const P2 = [W(2.6, 2.6), W(-2.6, 2.6)];
    e.sink = 11;
    e.noWalk = true;
    cut(LM - 2, 9, LM - 2, 22, 0.1);
    drift({ x: -10, z: -10, y: 2, d: 18, pitch: 0.3 }, 1.7);
    yield* hold(1.7, (k) => {
      fog(2);
      if (k > 0.5) {
        fx.shake(0.12);
        if (chance(0.08)) rock(e.x + rand(-3, 3), e.z + rand(-3, 3), 0.7);
      }
    });
    e.sink = 6.3;
    for (const i of [0, 1]) {
      const [x, z] = P2[i];
      cut(x, 1.4, z, 9, 0.2, Y0 + (i ? -0.35 : 0.35));
      e.pn = 'up';
      L[i].free = [i ? -2.6 : 2.6, 3.4, 2.6];
      crash(e, x, z, 2.6, { c: FI, rock: BN });
      yield* hold(0.38);
      L[i].free = [i ? -2.6 : 2.6, 0, 2.6];
      yield* hold(0.12);
      snd('slam', 1, 0.7);
      fx.shake(0.6);
      fx.shards(x, z, 9, { r: 1.4, h: 0.9, w: 0.3, c: BN, d: 0.8, lean: 0.8 });
      yield* hold(0.36);
    }
    cut(e.x + 1, 3, e.z + 1, 27, 0.16);
    drift({ y: 7, d: 24, pitch: 0.06 }, 1.5);
    e.pn = 'kneel';
    snd('charge', 0.8, 0.4);
    yield* hold(1.4, (k) => {
      e.sink = 6.3 * (1 - ease(k));
      fx.shake(0.3);
      if (chance(0.12)) rock(e.x + rand(-4, 4), e.z + rand(-4, 4), 1);
    });
    e.sink = 0;
    yield* hold(0.35);
    yield* scream(e, FI, { p: 0.45, two: 1 });
  },

  *vharok([e]) {
    // a shadow crosses the floor, then the sky lands
    const h = [e.x, e.z];
    e.free = true;
    e.x = e.z = -46;
    e.yaw = Y0;
    e.hop = 17;
    e.pn = 'glide';
    cut(LM, 7.5, LM, 17, 0.05);
    yield* hold(1.0, () => {
      fog(1);
      if (chance(0.5)) {
        fx.burst({
          n: 2,
          x: LM + 1.5,
          z: LM + 1.5,
          y: 3.9,
          sp: 2,
          up: 5,
          c: FI,
          kind: 0,
          size: 0.4,
          life: 1,
        });
      }
    });
    snd('roar', 0.6, 0.55);
    cut(-4, 7, -4, 26, 0.02);
    yield* hold(1.25, (k) => {
      e.x = e.z = -46 + 66 * k * k;
      e.hop = 17 - S(k * 3.14) * 7;
      if (k > 0.5) {
        fx.shake(0.4);
        if (k < 0.8 && !D.w) {
          D.w = 1;
          snd('dash', 1, 0.35);
        }
      }
    });
    cut(0, 1, 0, 24, 0.7);
    e.x = h[0];
    e.z = h[1];
    e.hop = 40;
    yield* hold(0.7, (k) => {
      fx.circ(h[0], h[1], 6 * k, [0.02, 0.01, 0.01], 1, 1);
      fx.pool(h[0], h[1], 8 * k, FI, 0.5 * k);
    });
    e.pn = 'dive';
    yield* hold(0.22, (k) => {
      e.hop = 26 * (1 - k);
    });
    e.hop = 0;
    e.pn = 'slam';
    e.rig.rate = 44;
    e.rig.squash(0.8, 0.3);
    crash(e, e.x, e.z, 6, { c: FI, p: 0.5 });
    fx.climax(e.x, e.z, 0.7);
    yield* hold(0.55);
    cut(e.x, 4, e.z, 24, -0.04, Y0 - 0.3);
    drift({ y: 6, d: 22 }, 0.8);
    e.pn = 'inhale';
    e.rig.rate = 6;
    yield* hold(0.7);
    D.each = () => {
      const v = e.rig.at('jaw', new D.V(), 0, 0.2, 0.9);
      for (let i = 0; i < 3; i++) {
        fx.burst({
          n: 1,
          x: v.x,
          y: v.y,
          z: v.z,
          ang: Y0 + rand(-0.3, 0.3),
          spread: 0.1,
          sp: rand(9, 15),
          up: rand(6, 11),
          grav: -1,
          drag: 1,
          c: FI,
          kind: i ? 0 : 2,
          size: rand(0.6, 1.2),
          life: 0.7,
        });
      }
      fx.lamp(v.x, v.y, v.z, FI, 14, 3);
    };
    yield* scream(e, FI, { p: 0.55, two: 1 });
    D.each = null;
  },

  *twins([a, b]) {
    // the two hands step down from the clock
    const H = [a, b].map((e) => [e.x, e.z]);
    const n = [0.707, 0.707];
    for (const [i, e] of [a, b].entries()) {
      e.free = true;
      e.x = LM + 1.4;
      e.z = LM + 1.4;
      e.yaw = Y0;
      e.hop = 7.0;
      e.pn = 'hand';
      e.fadeV = 0;
      e.rig.roll = 0;
      e.off = i;
    }
    cut(LM, 7.4, LM, 27, 0.02);
    drift({ d: 21 }, 2.3);
    let st = 0;
    yield* hold(2.4, (k) => {
      if (k * 4 > st) {
        st++;
        snd('bell', 1, 0.55);
        fx.shake(0.25);
        fx.wave(LM + 2, LM + 2, 5, GO, 0.5);
      }
      const f = 1 - Math.floor(k * 4) / 4;
      a.rig.roll = 0.5 + f * 1.1;
      b.rig.roll = f * 4.2;
    });
    snd('gear', 1, 0.8);
    const r0 = [a.rig.roll, b.rig.roll];
    cut(-6, 3.6, -6, 20, 0.14);
    for (const e of [a, b]) {
      e.pn = 'spin';
      e.rig.rate = 10;
    }
    yield* hold(1.0, (k) => {
      const q = ease(k);
      [a, b].forEach((e, i) => {
        e.x = LM + 1.4 + (H[i][0] - LM - 1.4) * q;
        e.z = LM + 1.4 + (H[i][1] - LM - 1.4) * q;
        e.hop = 7.0 * (1 - q) + S(k * 3.14) * 3;
        e.spinA = (1 - q) * 16 * (i ? 1 : -1);
        e.rig.roll = r0[i] * (1 - q);
        fx.streak(e.x, e.hop + 2, e.z, 0, 1.2, 0, 0.4, i ? IC : FI, 1);
      });
    });
    [a, b].forEach((e, i) => {
      e.hop = 0;
      e.spinA = 0;
      e.rig.roll = 0;
      fx.wave(e.x, e.z, 4, i ? IC : FI, 0.5);
    });
    snd('bell', 1, 0.8);
    void n;
    cut(-3.7, 2.4, -3.7, 13.5, 0.06);
    drift({ d: 12.3 }, 1.6);
    for (const e of [a, b]) {
      e.pn = 'bow';
      e.rig.rate = 6;
    }
    yield* hold(1.1);
    b.pn = 'up';
    yield* scream(a, FI, { p: 1.5, t: 1.6 });
  },

  *ormgrath([e]) {
    // lights go round under the court
    e.y0 = -14;
    e.x = e.z = -18;
    e.ghost = true;
    layTrail(e, (l) => [-18 - l * 0.2, -14 - l, -18 - l * 0.2]);
    cut(LM, 6.5, LM, 19, 0.08);
    drift({ x: -5, y: 1, z: -5, d: 26, pitch: 0.4 }, 2.2);
    let n = 0;
    yield* hold(2.2, (k) => {
      fog(1);
      const a = Y0 + k * 5.2;
      for (let i = 0; i < 7; i++) {
        const b = a - i * 0.13;
        fx.glow(S(b) * 17.5, -1.6, K(b) * 17.5, 1.8 - i * 0.18, PK, 1);
      }
      fx.lamp(S(a) * 16, 0.5, K(a) * 16, PK, 7, 2);
      n += D.dt;
      if (n > 0.4) {
        n = 0;
        snd('water', 0.5, 0.6);
        fx.shake(0.2);
        fx.burst({
          n: 10,
          x: S(a) * 16.6,
          z: K(a) * 16.6,
          y: -0.3,
          sp: 3,
          up: 8,
          c: AQ,
          life: 0.8,
          size: 0.2,
        });
      }
    });
    cut(-6, 3, -6, 25, 0.1);
    drift({ y: 4 }, 1.2);
    snd('roar', 0.5, 1.2);
    yield* surface(e, -2.356, 6.5);
    e.pn = 'kneel';
    e.rearT = 2;
    cut(e.x - 1, 3, e.z - 1, 19, 0.08);
    yield* hold(0.55, () => {
      e.yaw = Y0;
    });
    e.rearT = 6.2;
    e.rearK = 3;
    e.pn = 'up';
    drift({ y: 5.6, d: 17.5 }, 0.9);
    snd('charge', 0.7, 0.5);
    yield* hold(0.8, () => {
      e.yaw = Y0;
    });
    yield* scream(e, PK, { p: 0.85, two: 1 });
  },

  *ygrith([e]) {
    // the ship's bell, then arms over every rail, then her
    e.hop = -17;
    e.ghost = true;
    G.darkT = 0.3;
    cut(LM + 2, 9, LM + 2, 19, 0.02);
    drift({ x: -8, y: 2, z: -8, d: 27, pitch: 0.26 }, 1.8);
    let b = 0;
    yield* hold(1.8, (k) => {
      fog(3, 1.5);
      if (k * 3 > b) {
        b++;
        snd('bell', 0.9, 0.5);
      }
    });
    const A = e.arms;
    const an = [-2.95, -1.75, 2.75, -0.95];
    for (let i = 0; i < 4; i++) {
      const a = an[i];
      const s = S(a);
      const c = K(a);
      const B = [s * 16, c * 16];
      const X = A[i];
      X.c = null;
      X.k = 9;
      X.g = [
        [B[0], -9, B[1]],
        [B[0], -8, B[1]],
        [B[0], -7, B[1]],
        [B[0], -6, B[1]],
      ];
      X.snap = true;
      later(0.05, () => {
        X.g = [
          [B[0], -2, B[1]],
          [B[0] * 1.02, 5, B[1] * 1.02],
          [B[0], 9, B[1]],
          [B[0] * 0.86, 11, B[1] * 0.86],
        ];
      });
      fx.burst({ n: 20, x: B[0], z: B[1], y: 0, sp: 5, up: 10, c: AQ, life: 0.9, size: 0.25 });
      snd('water', 0.9, 0.6 + i * 0.08);
      later(0.42, () => {
        X.k = 22;
        X.g = [
          [B[0], -2, B[1]],
          [B[0] * 0.98, 2.6, B[1] * 0.98],
          [B[0] * 0.8, 1.2, B[1] * 0.8],
          [B[0] * 0.62, 0.4, B[1] * 0.62],
        ];
      });
      later(0.56, () => {
        snd('slam', 0.9, 0.7);
        fx.shake(0.55);
        rock(B[0] * 0.75, B[1] * 0.75, 2);
        fx.wave(B[0] * 0.7, B[1] * 0.7, 3, AQ, 0.4);
      });
      yield* hold(0.36, () => fog(2));
    }
    yield* hold(0.55);
    cut(e.x + 1, 2, e.z + 1, 25, 0.16);
    drift({ y: 7.4, d: 23, pitch: 0.03 }, 1.6);
    snd('charge', 0.9, 0.35);
    e.pn = 'slam';
    yield* hold(1.5, (k) => {
      e.hop = -17 * (1 - ease(k));
      fx.shake(0.25);
      for (let i = 0; i < 2; i++) {
        fx.burst({
          n: 2,
          x: e.x + rand(-3, 3),
          z: e.z + rand(-3, 3),
          y: rand(0, 5),
          sp: 2,
          up: 4,
          c: AQ,
          life: 0.8,
          size: 0.2,
        });
      }
    });
    e.hop = 0;
    for (const X of A) {
      X.k = 5;
      X.g = null;
    }
    G.darkT = 0;
    yield* hold(0.3);
    yield* scream(e, AQ, { p: 0.4, two: 1 });
  },

  *orrhal([e]) {
    // the light first
    e.hop = -13;
    e.eclipse = 1;
    e.pn = 'kneel';
    e.yaw = Y0;
    G.dark = G.darkT = 0.92;
    cut(LM, 8, LM, 19, 0.05);
    drift({ x: e.x, z: e.z, y: 2.5, d: 20, pitch: 0.12 }, 2.2);
    yield* hold(2.2, (k) => {
      fog(1);
      const q = ease(k);
      fx.glow(e.x, -3 + q * 4, e.z, 1 + q * 3, GO, q);
      fx.lamp(e.x, -1 + q * 3, e.z, GO, 4 + q * 12, q * 2.2);
      if (chance(0.3)) fx.mote(e.x + rand(-3, 3), 0.2, e.z + rand(-3, 3), GO, 0.08, 1.8, 1.5);
    });
    e.eclipse = 0;
    snd('water', 1, 0.4);
    yield* hold(1.6, (k) => {
      const q = ease(k);
      e.hop = -13 * (1 - q);
      G.shot.y = 2.5 + q * 3.4;
      G.shot.pitch = 0.12 - q * 0.09;
      fx.shake(0.18);
      for (let i = 0; i < 2; i++) {
        fx.burst({
          n: 1,
          x: e.x + rand(-2, 2),
          z: e.z + rand(-2, 2),
          y: rand(1, 6),
          sp: 1,
          up: 0,
          grav: 7,
          c: AQ,
          life: 0.9,
          size: 0.16,
        });
      }
    });
    e.hop = 0;
    e.pn = 'offer';
    e.rig.rate = 5;
    cut(e.x, 5.6, e.z, 13, -0.1, Y0 - 0.2);
    drift({ d: 11 }, 1.2);
    snd('charge', 0.6, 0.7);
    yield* hold(1.2, (k) => {
      fx.lamp(e.x + 2, 5, e.z + 2, GO, 12, 2 + k);
    });
    e.pn = 'up';
    e.rig.rate = 9;
    cut(e.x, 4.8, e.z, 21, 0.08);
    yield* hold(0.4);
    e.pn = 'slam';
    e.rig.rate = 40;
    crash(e, e.x + 2, e.z + 2, 5, { c: AQ, p: 0.5 });
    G.darkT = 0;
    yield* hold(0.35);
    yield* scream(e, AQ, { p: 0.55, two: 1 });
  },
};

/** play the entrance for a boss; after() runs once, at the end or on skip */
export function playIntro(id, bosses, info, V, after) {
  D = { id, bosses, info, V, after, dt: 0, to: null, out: 0, home: bosses.map((e) => [e.x, e.z]) };
  G.cine = D;
  G.cutscene = 99;
  G.camTarget = null;
  G.ui.bars(true);
  for (const e of bosses) {
    e.yaw = Y0;
    e.pn = null;
  }
  if (id === 'ossuar' || id === 'ygrith') bosses[0].yaw = Y0;
  D.gen = INTRO[id](bosses);
}

function settle() {
  D.each = null;
  D.bosses.forEach((e, i) => {
    if (D.id !== 'ormgrath' || (e.y0 || 0) < -0.5) {
      [e.x, e.z] = D.home[i];
      if (e.path) e.path = null;
    }
    e.y0 = 0;
    e.hop = 0;
    e.sink = 0;
    e.spinA = 0;
    e.fadeV = 0;
    e.eclipse = 0;
    e.noWalk = false;
    e.ghost = false;
    e.free = !!e.def.free;
    e.pn = null;
    e.rig.roll = 0;
    e.rig.rate = 10;
    e.lx = e.x;
    e.lz = e.z;
    for (const l of e.rig.legs || []) {
      l.free = null;
    }
    if (e.arms) {
      for (const A of e.arms) {
        A.g = null;
        A.k = 6;
        if (A.c?.[0][1] < -3) A.snap = true;
      }
    }
    if (e.rearT) e.rearT = 4.4;
    e.rearK = 4;
  });
  G.darkT = 0;
}

/** no entrance: nobody holds still for one while friends are playing */
export function skipIntro() {
  const d = D;
  settle();
  G.haz.length = 0;
  G.ui.bars(false);
  G.ui.bossCard(d.info.name, d.info.title);
  G.shot = G.cine = null;
  G.cutscene = 0;
  d.after?.();
}

export function tickIntro(dt) {
  D.dt = dt;
  for (const e of D.bosses) e.dt = dt;
  if (D.out) {
    D.out += dt;
    if (G.shot) G.shot.w = Math.max(0, 1 - D.out / 0.7);
    if (D.out > 0.7) {
      G.shot = null;
      G.cine = null;
      G.cutscene = 0;
    }
    return;
  }
  D.t = (D.t || 0) + dt;
  const hit = [input.take('attack'), input.take('dash'), input.take('interact')].some(Boolean);
  const skip = D.t > 0.8 && hit;
  if (D.to) {
    const q = D.to;
    q.t += dt;
    const k = ease(clamp(q.t / q.T, 0, 1));
    for (const n in q.b) G.shot[n] = q.a[n] + (q.b[n] - q.a[n]) * k;
  }
  D.each?.();
  if (skip || D.gen.next().done) {
    if (skip) {
      G.ui.bossCard(D.info.name, D.info.title);
      G.haz.length = 0;
    }
    settle();
    G.ui.bars(false);
    D.out = 0.001;
    D.after?.();
  }
}

void C;
