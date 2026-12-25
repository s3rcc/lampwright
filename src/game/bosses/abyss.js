// The Tidal Abyss: Ormgrath (Coral Court), Ygrith (the Wreck of the Mercy), Orrhal (Crystal Trench).
import { go } from '../foes/poses.js';
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio, music } from '../../core/audio.js';
import { C } from '../combat/colors.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero, alive, inLine } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { rand, chance, clamp, damp, hypot, angOf, angTo, angDiff, TAU } from '../../core/utils.js';
import { DEF } from '../foes/registry.js';
import { RED, dmgOf, snd, strike, shot, shockring, blink } from '../foes/attacks.js';
import { dist, aimAt, turn, wait, approach } from '../foes/steering.js';
import { lob } from '../foes/ordinary.js';
import { ARMS, SPINE, SL } from '../../models/bosses/abyss.js';
import {
  AQ,
  VI,
  PK,
  GO,
  IC,
  at,
  boss,
  poser,
  fight,
  roar,
  phases,
  leap,
  breath,
  spinBeams,
  lane,
  spot,
  walls,
  crash,
  spray,
  rock,
  mid,
  add,
  count,
} from './kit.js';
import { FLOW, WOOD, burst, deep, fall, ground, needle, plunge } from './ink.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;
const SP = [...Array(SPINE)].map((_, i) => 's' + i);

const whirl = (e, x, z, dur = 6.5) =>
  zone({
    x,
    z,
    r: 2.2,
    dur,
    every: 0.4,
    own: 1,
    dmg: dmgOf(e, 0.8),
    from: e,

    move: (q, d) => {
      eachHero((p) => {
        const dx = q.x - p.x;
        const dz = q.z - p.z;
        const l = hypot(dx, dz);
        if (l < 11 && p.dashT <= 0 && l > 0.3) {
          const f = 3.1 * d;
          p.x += (dx / l) * f + (dz / l) * f * 0.45;
          p.z += (dz / l) * f - (dx / l) * f * 0.45;
        }
      });
    },

    draw: (q, k, a) => {
      fx.circ(q.x, q.z, 2.2, RED, 0.8 * a, 1);
      // the whole water turns, faster in the middle, and foam is pulled in
      fx.show('whirl', q.x, 0, q.z, AQ, 8.6 * Math.min(1, a * 0.7 + 0.3), 0, q.t, 0.85 * a, deep(AQ));
      // the red eye is what kills
      fx.show('whirl', q.x, 0.02, q.z, RED, 2.5, 1, q.t * 1.7, a, deep(RED), true);
      const f = (q.t * 0.55) % 1;
      fx.band(FLOW.surf, q.x, q.z, 9 * (1 - f) + 1.4, 0.35, AQ, deep(AQ), a * Math.min(1, f * 4, (1 - f) * 4));
      if (chance(0.06)) {
        const w = rand(TAU);
        const r = rand(2.6, 7);
        fx.art('gush', q.x + S(w) * r, 0, q.z + K(w) * r, AQ, 0.9, 0, deep(AQ), chance(0.5));
      }
    },
  });

// ================================================================ ORMGRATH: the body goes where the head has been
export const layTrail = (e, fx0) => {
  e.path = [];
  for (let i = 0; i < 150; i++) e.path.push(fx0(i * 0.25));
};

export function coil(r, e, dt) {
  if (!e.path) {
    const a = angOf(e.x, e.z);
    layTrail(e, (s) => [
      e.x + S(a) * s * 0.6 + S(s * 0.5) * 1.4 * K(a),
      s > 7 ? -(s - 7) * 0.8 : 0,
      e.z + K(a) * s * 0.6 - S(s * 0.5) * 1.4 * S(a),
    ]);
  }
  const A = e.path;
  const h = e.y0 || 0;
  const l = A[0];
  if (hypot(l[0] - e.x, l[2] - e.z) + Math.abs(l[1] - h) > 0.22) {
    const d = Math.hypot(l[0] - e.x, l[1] - h, l[2] - e.z);
    const n = Math.min(12, Math.ceil(d / 0.25));
    for (let i = 1; i <= n; i++) {
      A.unshift([l[0] + ((e.x - l[0]) * i) / n, l[1] + ((h - l[1]) * i) / n, l[2] + ((e.z - l[2]) * i) / n]);
    }
    if (A.length > 190) A.length = 190;
  }
  e.rear = damp(e.rear ?? 4, e.rearT ?? 4, e.rearK || 4, dt);
  const R = e.rear;
  const sc = r.scale;
  const ds = SL * sc;
  const N = 6.2 * sc;
  const f = (s) => {
    const k = clamp(1 - s / N, 0, 1);
    return k * k * (3 - 2 * k);
  };
  const pts = (e.pts ||= [...Array(SPINE + 1)].map(() => [0, 0, 0]));
  const sy = S(e.yaw);
  const cy = K(e.yaw);
  let arc = 0;
  let j = 0;
  let seg = 0;
  for (let i = 0; i <= SPINE; i++) {
    const s = i * ds;
    while (j < A.length - 2) {
      const L = Math.hypot(A[j][0] - A[j + 1][0], A[j][1] - A[j + 1][1], A[j][2] - A[j + 1][2]);
      if (seg + L >= arc) break;
      seg += L;
      j++;
    }
    const a = A[j];
    const b = A[j + 1] || a;
    const L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1;
    const k = clamp((arc - seg) / L, 0, 1);
    const px = -(b[2] - a[2]) / L;
    const pz = (b[0] - a[0]) / L;
    const w = S(s * 0.55 - e.t * 2.1) * 0.42 * clamp(s / 5, 0, 1) * (1 - Math.min(0.7, (e.hot || 0) * 1));
    const fw = R * 0.42 * clamp(1 - s / (3.4 * sc), 0, 1) ** 2;
    const sw = S(e.t * 1.1) * 0.35 * R * 0.25 * f(s);
    const q = pts[i];
    q[0] = a[0] + (b[0] - a[0]) * k + px * w + sy * fw + cy * sw;
    q[1] = a[1] + (b[1] - a[1]) * k + R * f(s) + 0.75 * sc + S(e.t * 1.6 - s) * 0.05;
    q[2] = a[2] + (b[2] - a[2]) * k + pz * w + cy * fw - sy * sw;
    const dy = R * (f(s) - f(s + ds));
    arc += Math.sqrt(Math.max(0.12 * ds * ds, ds * ds - dy * dy));
  }
  r.spine(SP, pts);
  e.hp0 = damp(e.hp0 || 0, e.nod || 0, 8, dt);
  const cp = K(e.hp0);
  const sp = S(e.hp0);
  const m = r.bones[r.ix.s0].m;
  const M = m.elements;
  const X = [cy * sc, 0, -sy * sc];
  const Z = [sy * cp * sc, -sp * sc, cy * cp * sc];
  const Y = [sy * sp * sc, cp * sc, cy * sp * sc];
  for (let i = 0; i < 3; i++) {
    M[i] = X[i];
    M[4 + i] = Y[i];
    M[8 + i] = Z[i];
  }
}

const ormPose = poser(
  (r, e) => {
    const t = e.t;
    r.set('head', 0.05 + S(t * 1.3) * 0.05, 0, S(t * 0.8) * 0.08);
    r.set('jaw', 0.14 + S(t * 1.5) * 0.05);
    const f = 0.25 + S(t * 1.4) * 0.12;
    r.set('frL', 0, f, 0);
    r.set('frR', 0, -f, 0);
    r.set('fnL', 0, 0.3 + S(t * 2) * 0.2, 0.1);
    r.set('fnR', 0, -0.3 - S(t * 2) * 0.2, -0.1);
  },
  {
    wind: { head: [-0.25], jaw: [0.5], frL: [0, -0.35, 0], frR: [0, 0.35, 0] },
    hit: { head: [0.1], jaw: [0.95], frL: [0, 0.8, 0], frR: [0, -0.8, 0] },
    swim: { jaw: [0.35], frL: [0, 0.9, 0], frR: [0, -0.9, 0] },
    inhale: { head: [-0.35], jaw: [0.35], frL: [0, -0.4, 0], frR: [0, 0.4, 0] },

    breath: (r, e) => {
      r.set('head', 0.05, 0, S(e.t * 30) * 0.03);
      r.set('jaw', 0.95);
      r.set('frL', 0, -0.5 + S(e.t * 25) * 0.08);
      r.set('frR', 0, 0.5 - S(e.t * 25) * 0.08);
    },

    roar: (r, e) => {
      r.set('head', -0.4, 0, S(e.t * 38) * 0.05);
      r.set('jaw', 1.1);
      r.set('frL', 0, -0.55 + S(e.t * 34) * 0.1);
      r.set('frR', 0, 0.55 - S(e.t * 34) * 0.1);
    },

    kneel: { head: [0.5], jaw: [0.05], frL: [0, 0.9, 0], frR: [0, -0.9, 0] },
    up: { head: [-0.5], jaw: [0.6], frL: [0, -0.4, 0], frR: [0, 0.4, 0] },
    hurt: { head: [-0.4, 0.3, 0.2], jaw: [0.7] },
  },
);

/** move the head along world points [x, y, z]; the body follows by itself */
export function* swim(e, pts, sp, o = {}) {
  let i = 0;
  while (i < pts.length) {
    const q = pts[i];
    const dx = q[0] - e.x;
    const dy = q[1] - (e.y0 || 0);
    const dz = q[2] - e.z;
    const d = Math.hypot(dx, dy, dz);
    const s = sp * e.dt;
    if (d <= s + 0.05) {
      e.x = q[0];
      e.y0 = q[1];
      e.z = q[2];
      o.at?.(i);
      i++;
    } else {
      e.x += (dx / d) * s;
      e.y0 = (e.y0 || 0) + (dy / d) * s;
      e.z += (dz / d) * s;
    }
    if (hypot(dx, dz) > 0.3 && !o.look) e.yaw = angTo(e.yaw, angOf(dx, dz), (o.turn || 12) * e.dt);
    e.nod = clamp(-dy / Math.max(d, 0.1), -1, 1) * 0.9;
    e.hop = Math.max(0, e.y0);
    e.ghost = e.y0 < -1.5 || e.y0 > 5;
    o.f?.(e.dt);
    yield;
  }
  e.nod = 0;
}

const rimP = (a, r, y) => {
  const q = mid();
  return [q[0] + S(a) * r, y, q[1] + K(a) * r];
};

const out = (e) => {
  const q = mid();
  return angOf(e.x - q[0], e.z - q[1]);
};

const arcTo = (from, to, h, n = 9) =>
  [...Array(n)].map((_, i) => {
    const k = (i + 1) / n;
    return [
      from[0] + (to[0] - from[0]) * k,
      from[1] + (to[1] - from[1]) * k + S(k * Math.PI) * h,
      from[2] + (to[2] - from[2]) * k,
    ];
  });

export function* under(e) {
  go(e, 'swim');
  e.rearT = 0.4;
  const a = out(e);
  snd(e, 'water', 0.9, 0.6);
  yield* swim(e, [rimP(a, 17.5, 0.6), rimP(a, 19.5, -3), rimP(a, 21, -13)], 24);
  e.hot = 0;
  yield* wait(e, 0.5);
}

/** come out of the sea at angle a and settle on the court */
export function* surface(e, a, d = 8.5) {
  const s = rimP(a, 22, -14);
  e.x = s[0];
  e.z = s[2];
  e.y0 = -14;
  layTrail(e, (l) => rimP(a, 22 + l * 0.1, -14 - l));
  go(e, 'swim');
  e.rearT = 1;
  yield* swim(e, [rimP(a, 18, -2), rimP(a, 15.5, 4.5), rimP(a, 12, 4), rimP(a, d, 0)], 19, {
    at: (i) => {
      if (i === 3) crash(e, e.x, e.z, 3.4, { c: PK });
      if (!i) {
        const q = rimP(a, 16.5, 0);
        plunge(q[0], q[2], 3.4, AQ);
        snd(e, 'water', 1, 0.6);
      }
    },
  });
  e.rearT = 4.4;
  e.ghost = false;
  e.y0 = 0;
  go(e, null);
}

export const face = function* (e, t) {
  e.rearT = 4.4;
  yield* wait(e, t, () => turn(e, 5));
};

export const prowl = function* (e, t) {
  go(e, null);
  e.rearT = 4.2;
  e.hot = 0;
  const p = e.target;
  const q = mid();
  const a = angOf(e.x - p.x, e.z - p.z) + rand(-0.7, 0.7);
  let x = p.x + S(a) * 7.5;
  let z = p.z + K(a) * 7.5;
  const l = hypot(x - q[0], z - q[1]);
  if (l > 12) {
    x = q[0] + ((x - q[0]) * 12) / l;
    z = q[1] + ((z - q[1]) * 12) / l;
  }
  let k = 0;
  while (k < t + 0.7) {
    k += e.dt;
    turn(e, 4);
    const dx = x - e.x;
    const dz = z - e.z;
    const d = hypot(dx, dz);
    if (d > 0.4) {
      e.x += (dx / d) * 4.6 * e.dt;
      e.z += (dz / d) * 4.6 * e.dt;
    }
    yield;
  }
};

export const ORM = [
  {
    n: 'lunge',
    w: 2,

    *f(e) {
      for (let i = 0; i < 1 + e.phase; i++) {
        go(e, 'wind', 10);
        e.rearK = 6;
        e.rearT = 6;
        yield* wait(e, i ? 0.5 : 0.85, (k) => {
          if (k < 0.75) turn(e, 7, 0.1);
          fx.line(e.x, e.z, e.yaw, 15, 1.4, RED, 0.95, k);
        });
        go(e, 'hit', 30);
        snd(e, 'roar', 0.6, 1.4);
        e.rearK = 16;
        e.rearT = 0.3;
        e.hot = 1;
        const q = mid();
        let L = Math.min(15, dist(e) + 5);
        let x = e.x + S(e.yaw) * L;
        let z = e.z + K(e.yaw) * L;
        const l = hypot(x - q[0], z - q[1]);
        if (l > 14) {
          x = q[0] + ((x - q[0]) * 14) / l;
          z = q[1] + ((z - q[1]) * 14) / l;
        }
        let hit = false;
        let zt = 0;
        yield* swim(e, [[x, 0, z]], 32, {
          f: (d) => {
            if (!hit) hit = eachHero((hero) => dist(e, hero) < 2.5 && hurtHero(hero, dmgOf(e, 1.3), e));
            if ((zt += d) > 1.3) {
              zt = 0;
              spray(e.x, e.z, 1.6);
            }
          },
        });
        snd(e, 'slam', 0.7);
        fx.shake(0.4);
        yield* wait(e, 0.2);
        e.hot = 0;
        e.rearK = 5;
        yield* face(e, 0.4);
      }
      e.rearK = 4;
      yield* wait(e, 0.5);
    },
  },
  {
    n: 'breach',
    w: 1.7,

    *f(e) {
      yield* under(e);
      const n = 1 + e.phase;
      for (let i = 0; i < n; i++) {
        const p = e.target;
        const a = rand(TAU);
        const A = rimP(a, 21, -13);
        e.x = A[0];
        e.z = A[2];
        e.y0 = -13;
        layTrail(e, (s) => [A[0], -13 - s, A[2]]);
        let tx = p.x;
        let tz = p.z;
        const E = rimP(a, 16.3, 0);
        yield* wait(e, i ? 0.95 : 1.25, (k) => {
          if (k < 0.7) {
            tx = damp(tx, p.x + p.vx * 0.3, 6, e.dt);
            tz = damp(tz, p.z + p.vz * 0.3, 6, e.dt);
          }
          const b = angOf(tx - E[0], tz - E[2]);
          fx.circ(tx, tz, 3.4, RED, 0.95, k);
          fx.line(tx, tz, b, 34, 1.35, RED, 0.8, k);
          fx.shake(0.1);
          if (chance(0.16))
            fx.art('gush', E[0] + rand(-1.5, 1.5), -0.5, E[2] + rand(-1.5, 1.5), AQ, 1.6 + k, 0, deep(AQ), chance(0.5));
        });
        const b = angOf(tx - E[0], tz - E[2]);
        go(e, 'swim', 20);
        e.rearT = 0.2;
        snd(e, 'water', 1, 0.5);
        snd(e, 'roar', 0.7, 1.1);
        plunge(E[0], E[2], 3.6, AQ);
        const land = [tx, 0, tz];
        yield* swim(e, [[E[0], 2, E[2]], ...arcTo([E[0], 2, E[2]], land, 6)], 30);
        e.hot = 1;
        go(e, 'hit', 30);
        crash(e, tx, tz, 3.4, { c: PK, p: 0.65 });
        eachHero((hero) => hypot(hero.x - tx, hero.z - tz) < 3.7 && hurtHero(hero, dmgOf(e, 1.4), e));
        shockring(tx, tz, { r0: 3, r1: 11, v: 9, dmg: dmgOf(e, 0.7), from: e, c: PK });
        const X = tx + S(b) * 34;
        const Z = tz + K(b) * 34;
        const w = angOf(X, Z);
        void w;
        const q = mid();
        let d = 0;
        while (hypot(tx + S(b) * d - q[0], tz + K(b) * d - q[1]) < 17.5) d += 0.5;
        yield* swim(
          e,
          [
            [tx + S(b) * d, 0.4, tz + K(b) * d],
            [tx + S(b) * (d + 2.5), -3, tz + K(b) * (d + 2.5)],
            [tx + S(b) * (d + 4), -13, tz + K(b) * (d + 4)],
          ],
          26,
        );
        e.hot = 0;
        yield* wait(e, 0.25);
      }
      yield* surface(e, rand(-3.2, -1.5));
      yield* face(e, 0.9);
    },
  },
  {
    n: 'pearls',
    w: 1.5,

    *f(e) {
      for (let i = 0; i < 2 + e.phase; i++) {
        go(e, 'inhale', 10);
        e.rearT = 5;
        yield* wait(e, i ? 0.35 : 0.6, (k) => {
          turn(e, 7);
          fx.cone(e.x, e.z, 9, e.yaw, 0.75, RED, 0.5, k);
        });
        go(e, 'breath', 30);
        const n = 7 + (i & 1);
        for (let j = 0; j < n; j++) {
          shot(e, { ang: e.yaw + (j - (n - 1) / 2) * 0.21, sp: 8.6, c: PK, size: 0.52, snd: 'water' });
        }
        yield* wait(e, 0.18);
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'brine',
    w: 1.4,
    far: 5,

    *f(e) {
      const d = chance(0.5) ? 1 : -1;
      e.rearT = 5.4;
      for (const s of e.phase > 1 ? [d, -d] : [d]) {
        yield* spinBeams(e, {
          n: 1,
          L: 26,
          w: 0.9,
          a: aimAt(e) - s * 0.9,
          sp: s * 0.95,
          t: 0.85,
          d: 2,
          c: AQ,
          from: ['jaw', 0, 0.2, 1.2],
          wind: 'inhale',
          hit: 'breath',
          face: 1,
          rec: 0.25,
        });
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'dance',
    w: 1.5,

    *f(e) {
      G.ui?.bark(tr('bosses.orm.4.ormgrath'), tr('bosses.orm.4.danceTheyAllDanced'));
      go(e, 'swim');
      e.rearT = 0.4;
      const q = mid();
      const a0 = angOf(e.x - q[0], e.z - q[1]);
      const dir = chance(0.5) ? 1 : -1;
      const L = [];
      const n = 64;
      const sp = e.phase > 1 ? 21 : 18;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const a = a0 + dir * k * TAU * 2.4;
        const r = 12.5 - S(Math.min(1, k * 1.25) * 1.57) * 6.2;
        L.push([q[0] + S(a) * r, 0, q[1] + K(a) * r]);
      }
      let z = 0;
      yield* wait(e, 0.75, (k) => {
        fx.ring(q[0], q[1], 8.4, RED, k, 0.35);
        fx.ring(q[0], q[1], 12.5, RED, k * 0.8, 0.2);
      });
      e.hot = 1;
      yield* swim(e, L, sp, {
        turn: 9,

        f: (d) => {
          z += d;
          if (z > 0.55) {
            z = 0;
            const p = e.target;
            spot(e, p.x + rand(-2, 2), p.z + rand(-2, 2), 1.7, {
              delay: 0.9,
              draw: fall('pearl', PK, 0.75, 12),

              f: (x, Z, r) => {
                burst(x, Z, r, PK);
                audio.play('boom', { x, z: Z, v: 0.4, p: 1.4 });
              },
            });
          }
        },
      });
      e.hot = 0;
      e.rearT = 4.4;
      go(e, 'hurt', 6);
      yield* wait(e, 1.3);
    },
  },
  {
    n: 'quills',
    w: 1.2,

    *f(e) {
      go(e, 'roar', 12);
      e.rearT = 5.6;
      snd(e, 'shatter', 0.8, 0.7);
      yield* wait(e, 0.6);
      for (let i = 0; i < 16 + e.phase * 5; i++) {
        const p = e.target;
        const a = rand(TAU);
        const d = i % 4 ? rand(1.5, 10) : 0;
        spot(e, p.x + S(a) * d, p.z + K(a) * d, 1.35, {
          delay: 0.9,
          m: 0.9,

          draw: needle(PK, 1.1),

          f: (x, z) => {
            fx.art('spines', x, 0, z, PK, 1.9, 0, deep(PK), chance(0.5));
            if (i % 3 === 0) audio.play('ice', { x, z, v: 0.45, p: 0.8 });
          },
        });
        yield* wait(e, 0.09);
      }
      yield* wait(e, 1.3);
    },
  },
  {
    n: 'maelstrom',
    p: 2,
    w: 1.4,

    *f(e) {
      const q = mid();
      go(e, 'up', 8);
      snd(e, 'water', 1, 0.5);
      yield* wait(e, 0.9, (k) => {
        fx.circ(q[0], q[1], 7.5, C.tide, 0.5, k);
        fx.circ(q[0], q[1], 2.2, RED, 0.95, k);
      });
      whirl(e, q[0], q[1], 7);
      yield* under(e);
      const o = rand(TAU);
      for (let i = 0; i < 6; i++) {
        const a = o + i * 2.4;
        const s = rimP(a, 16, 0);
        lane(e, s[0], s[2], angOf(q[0] - s[0] + rand(-3, 3), q[1] - s[2] + rand(-3, 3)), 32, 0.95, {
          wait: i * 0.75,
          delay: 0.95,
          f: spray,
          step: 2.6,
          snd: 'water',
        });
      }
      yield* wait(e, 5.2);
      yield* surface(e, rand(-3.2, -1.5));
      yield* face(e, 0.8);
    },
  },
];

/** the rest of her: burns while it is hot, can be struck where it touches the floor, and carries its lamps */
export function drag(e, c) {
  if (e.hot > 0) {
    eachHero((p) => {
      if (p.inv > 0) return false;
      for (let i = 3; i < SPINE - 1; i++) {
        const q = e.pts[i];
        if (q[1] < 2.2 && q[1] > -0.5 && hypot(q[0] - p.x, q[2] - p.z) < 1.35) {
          return hurtHero(p, dmgOf(e, 0.8), e);
        }
      }
      return false;
    });
  }
  if (!e.pts) return;
  const L = (e.limbs ||= []);
  L.length = 0;
  for (let i = 3; i < SPINE - 2; i += 2) {
    const q = e.pts[i];
    if (q[1] < 2.4 && q[1] > -0.6) L.push({ x: q[0], z: q[2], r: 0.95 - i * 0.022 });
  }
  for (const i of [0, 7, 14]) {
    const q = e.pts[i];
    if (q[1] > -2) fx.lamp(q[0], q[1] + 0.8, q[2], c, 5, 0.9);
  }
}

boss('ormgrath', {
  name: tr('bosses.ormgrath.name'),
  title: tr('bosses.ormgrath.title'),
  place: 'reef',
  hp: 3500,
  dmg: 16,
  sp: 4,
  free: true,
  r: 1.9,
  h: 6,
  top: 8,
  scale: 1.25,
  soul: 0xff8ae0,
  view: { zoom: 1.24, pitch: 0.82 },
  pose: ormPose,
  solve: coil,
  ai: (e) => fight(e, ORM, prowl),
  moves: ORM,

  init: (e) =>
    phases(
      e,
      [0.52],
      [
        function* (e) {
          e.hot = 0;
          if (e.y0) yield* swim(e, [[e.x, 0, e.z]], 14);
          e.rearT = 6;
          yield* roar(e, PK, tr('bosses.ormgrath.init.iHeldThisCourt'));
        },
      ],
    ),

  tick: (e) => drag(e, PK),
});

// ================================================================ YGRITH: eight arms laid on curves
const DIR = [-0.55, 0.55, -1.15, 1.15, -1.75, 1.75, -2.5, 2.5];

function limbs(r, e, dt) {
  const t = e.t;
  const dz = Math.max(0, -(e.hop || 0));
  e.arms ||= ARMS.map(() => ({ c: null, g: null, k: 6 }));
  e.arms.forEach((A, i) => {
    let g = A.g;
    if (!g) {
      const a = e.yaw + DIR[i] * (1 + S(t * 0.5 + i) * 0.06);
      const s = S(a);
      const c = K(a);
      const L = (i < 4 ? 8.2 : 5.2) + S(t * 0.8 + i * 1.7) * 0.8;
      const w = S(t * 1.1 + i * 2.1);
      const px = c;
      const pz = -s;
      const h = 2.2 + S(t * 0.9 + i) * 0.9;
      g = [
        [e.x + s * 1.9, 0.3 - dz, e.z + c * 1.9],
        [e.x + s * L * 0.45, 1.9 + S(t * 1.2 + i) * 0.5 - dz, e.z + c * L * 0.45],
        [e.x + s * L * 0.95 + px * w, 0.2 - dz, e.z + c * L * 0.95 + pz * w],
        [e.x + s * L * 0.9 + px * w * 1.7, h - dz, e.z + c * L * 0.9 + pz * w * 1.7],
      ];
    }
    if (!A.c || A.snap) {
      A.c = g.map((q) => q.slice());
      A.snap = false;
    } else {
      const f = 1 - Math.exp(-(A.g ? A.k : 5) * dt);
      for (let j = 0; j < 4; j++) for (let m = 0; m < 3; m++) A.c[j][m] += (g[j][m] - A.c[j][m]) * f;
    }
    const c = A.c;
    const dx = c[3][0] - c[0][0];
    const dq = c[3][2] - c[0][2];
    const l = hypot(dx, dq) || 1;
    r.curve(ARMS[i], c[0], c[1], c[2], c[3], [(-dx / l) * 0.75, 0.65, (-dq / l) * 0.75], A.th || 1);
  });
}

const raiseArm = (A, b, a, L, k = 8) => {
  const s = S(a);
  const c = K(a);
  A.k = k;
  A.g = [
    [b[0], -1.5, b[1]],
    [b[0] - s * 0.5, 5, b[1] - c * 0.5],
    [b[0] - s * 1.5 + s * L * 0.1, 11, b[1] - c * 1.5 + c * L * 0.1],
    [b[0] + s * L * 0.3, 12.5, b[1] + c * L * 0.3],
  ];
};

const dropArm = (A, b, a, L, k = 24) => {
  const s = S(a);
  const c = K(a);
  A.k = k;
  A.g = [
    [b[0], -1.2, b[1]],
    [b[0] + s * L * 0.12, 2.6, b[1] + c * L * 0.12],
    [b[0] + s * L * 0.55, 0.6, b[1] + c * L * 0.55],
    [b[0] + s * L, 0.45, b[1] + c * L],
  ];
};

/** one arm comes over the rail at b and falls along ang */
function slam(e, i, b, ang, L, o = {}) {
  const A = e.arms[i];
  const T = o.t || 0.95;
  A.th = o.away ? 1.5 : 1.15;
  if (o.away) {
    A.c = null;
    A.g = [
      [b[0], -9, b[1]],
      [b[0], -8, b[1]],
      [b[0], -7, b[1]],
      [b[0], -6, b[1]],
    ];
    A.snap = true;
    later(0.03, () => raiseArm(A, b, ang, L, 5));
  } else {
    raiseArm(A, b, ang, L);
  }
  hazard({
    shape: 'line',
    x: b[0],
    z: b[1],
    ang,
    len: L,
    w: 1.25,
    delay: T,
    dmg: dmgOf(e, 1.15),
    from: e,

    draw: (h, k) => {
      if (k > 0.86 && !A.dr) {
        A.dr = true;
        dropArm(A, b, ang, L);
      }
    },

    fn: () => {
      A.dr = false;
      if (!alive(e)) return;
      snd(e, 'slam', 1, 0.75);
      fx.shake(0.5);
      for (let j = 1; j < 9; j++) {
        const d = (j / 9) * L;
        const x = b[0] + S(ang) * d;
        const z = b[1] + K(ang) * d;
        if (G.arena.sdf(x, z) < 0) {
          if (j % 2) rock(x, z, 1.5);
          else spray(x, z, 1.6);
        }
      }
      later(o.hold || 0.5, () => {
        if (o.away) {
          A.k = 5;
          A.g = A.g?.map((q) => [b[0] + (q[0] - b[0]) * 0.3, q[1] - 10, b[1] + (q[2] - b[1]) * 0.3]) || null;
          later(0.7, () => {
            A.g = null;
            A.snap = true;
            A.c = null;
          });
        } else {
          A.g = null;
        }
      });
    },
  });
}

const side = (e, o) => [e.x + K(e.yaw) * o, e.z - S(e.yaw) * o];

const ygrPose = poser(
  (r, e) => {
    const t = e.t;
    r.pos('head', 0, S(t * 1.2) * 0.14, 0);
    r.set('head', 0.05 + S(t * 1.2) * 0.03, S(t * 0.5) * 0.08, S(t * 0.7) * 0.03);
    r.sc('m1', 1 + S(t * 1.8) * 0.025);
    r.set('m1', -0.05 + S(t * 1.2 - 0.5) * 0.04, 0, S(t * 0.8) * 0.05);
    r.set('m2', -0.1 + S(t * 1.2 - 1) * 0.07, 0, S(t * 0.8 - 0.6) * 0.08);
    r.set('bkU', 0);
    r.set('bkL', 0.05 + Math.max(0, S(t * 1.1)) * 0.1);
    const b = t % 5.1 < 0.15 ? 0.3 : 1;
    r.sc('eyL', b);
    r.sc('eyR', b);
    r.set('ship', 0, S(t * 0.4) * 0.05, S(t * 1.2) * 0.02);
  },
  {
    up: { $head: [0, 0.5, -0.4], head: [-0.25], m1: [-0.2], bkU: [-0.4], bkL: [0.5] },
    slam: { $head: [0, -0.4, 0.5], head: [0.25], m1: [0.2], m2: [0.25] },
    wind: { head: [-0.1, -0.3, 0], m1: [-0.1, 0, 0.12] },
    hit: { head: [0.15, 0.3, 0], m1: [0.1, 0, -0.12] },

    inhale: (r, e) => {
      r.set('head', -0.3);
      r.sc('m1', 1.12 + S(e.t * 28) * 0.01);
      r.sc('m2', 1.1);
      r.set('bkU', -0.3);
      r.set('bkL', 0.4);
    },

    breath: (r, e) => {
      r.set('head', 0.15);
      r.sc('m1', 0.93);
      r.set('m2', 0.2);
      r.set('bkU', -0.7 + S(e.t * 30) * 0.05);
      r.set('bkL', 0.9);
    },

    roar: (r, e) => {
      r.pos('head', 0, 0.7, 0);
      r.set('head', -0.35, 0, S(e.t * 36) * 0.03);
      r.sc('m1', 1.08);
      r.set('m1', -0.15);
      r.set('m2', -0.3);
      r.set('bkU', -0.9);
      r.set('bkL', 1.1 + S(e.t * 34) * 0.08);
    },

    kneel: { $head: [0, -1, 0], head: [0.3], eyL: [0.3], eyR: [0.3] },
    hurt: { head: [-0.2, 0.2, 0.1], bkL: [0.7] },
  },
);

function* dive(e, to) {
  for (const A of e.arms) A.g = null;
  go(e, 'kneel', 6);
  snd(e, 'water', 1, 0.5);
  yield* wait(e, 0.9, (k) => {
    e.hop = -k * k * 14;
    e.ghost = k > 0.5;
    if (chance(0.2))
      fx.art('gush', e.x + rand(-3, 3), 0, e.z + rand(-3, 3), AQ, rand(1.6, 2.8), 0, deep(AQ), chance(0.5));
  });
  const l = [-2.356, -1.25, -3.45].filter((a) => Math.abs(angDiff(a, e.pit)) > 0.2);
  e.pit = to ?? l[(Math.random() * l.length) | 0];
  const q = rimP(e.pit, 14.2, 0);
  e.x = q[0];
  e.z = q[2];
  e.yaw = e.pit + Math.PI;
  yield* wait(e, 0.8, (k) => {
    fx.circ(e.x, e.z, 5.6, RED, 0.95, k);
    fx.shake(0.12);
    if (chance(0.2))
      fx.art('gush', e.x + rand(-3, 3), 0, e.z + rand(-3, 3), AQ, rand(1.2, 2.2), 0, deep(AQ), chance(0.5));
  });
  eachHero((hero) => dist(e, hero) < 5.9 && hurtHero(hero, dmgOf(e, 1.2), e));
  crash(e, e.x + S(e.yaw), e.z + K(e.yaw), 5, { c: AQ });
  plunge(e.x, e.z, 4.4, AQ);
  e.ghost = false;
  go(e, 'roar', 20);
  yield* wait(e, 0.5, (k) => {
    e.hop = -14 * (1 - k) * (1 - k);
  });
  e.hop = 0;
  yield* wait(e, 0.3);
}

const brood = function* (e, t) {
  go(e, null);
  if (dist(e) > 15 && G.time > (e.sunk || 0) && chance(0.5)) {
    e.sunk = G.time + 14;
    yield* dive(e);
    return;
  }
  yield* wait(e, t + 0.35, () => turn(e, 1.6));
};

export const YGR = [
  {
    n: 'slams',
    w: 2,

    *f(e) {
      const n = 2 + e.phase;
      for (let i = 0; i < n; i++) {
        const a = [0, 1, 3, 2][i % 4];
        const b = side(e, [-3, 3, 5.5, -5.5][i % 4] * -1);
        const p = e.target;
        const an = angOf(p.x + p.vx * 0.25 - b[0], p.z + p.vz * 0.25 - b[1]);
        go(e, i & 1 ? 'hit' : 'wind', 8);
        slam(e, a, b, an, Math.min(24, hypot(p.x - b[0], p.z - b[1]) + 4.5), { t: i ? 0.8 : 1 });
        yield* wait(e, e.phase > 1 ? 0.45 : 0.6, () => turn(e, 2));
      }
      yield* wait(e, 1.5);
    },
  },
  {
    n: 'rails',
    w: 1.6,

    *f(e) {
      G.ui?.bark(tr('bosses.ygr.1.ygrith'), tr('bosses.ygr.1.allHands'));
      go(e, 'up', 7);
      snd(e, 'roar', 0.5, 0.7);
      yield* wait(e, 0.5);
      for (let v = 0; v < e.phase; v++) {
        const p = e.target;
        const o = rand(TAU);
        for (let i = 0; i < 4; i++) {
          const s = rimP(o + (i / 4) * TAU + rand(-0.2, 0.2), 16.2, 0);
          const b = [s[0], s[2]];
          slam(e, i, b, angOf(p.x + rand(-1.5, 1.5) - b[0], p.z + rand(-1.5, 1.5) - b[1]), 20, {
            t: 1.15 + i * 0.22,
            away: 1,
            hold: 0.35,
          });
        }
        yield* wait(e, 2.9);
      }
      yield* wait(e, 0.5);
    },
  },
  {
    n: 'scythe',
    w: 1.5,

    *f(e) {
      for (let v = 0; v < e.phase; v++) {
        const s = chance(0.5) ? 1 : -1;
        const i = s > 0 ? 0 : 1;
        const A = e.arms[i];
        const b = [e.x, e.z];
        const L = 25;
        const a0 = e.yaw + s * 1.25;
        go(e, 'wind', 7);
        A.k = 6;
        A.g = null;
        yield* wait(e, 1, (k) => {
          const c = a0;
          A.g = [
            [b[0], 0.6, b[1]],
            [b[0] + S(c) * 5, 3, b[1] + K(c) * 5],
            [b[0] + S(c) * 12, 0.8, b[1] + K(c) * 12],
            [b[0] + S(c) * 17, 0.7, b[1] + K(c) * 17],
          ];
          fx.line(b[0], b[1], a0, L, 1.1, RED, 0.95, k);
          fx.cone(b[0], b[1], L, a0 - s * 0.35 * k, 0.35 * k, RED, 0.35, 0.5);
        });
        go(e, 'hit', 12);
        snd(e, 'heavy', 1, 0.4);
        let hit = false;
        let zt = 0;
        A.k = 22;
        yield* wait(e, 1.35, (k) => {
          const c = a0 - s * 2.6 * k;
          const d = c + s * 0.12;
          A.g = [
            [b[0], 0.6, b[1]],
            [b[0] + S(c) * 7, 1.4, b[1] + K(c) * 7],
            [b[0] + S(d) * 16, 0.5, b[1] + K(d) * 16],
            [b[0] + S(d + s * 0.06) * L, 0.5, b[1] + K(d + s * 0.06) * L],
          ];
          fx.line(b[0], b[1], c, L, 1.0, RED, 0.7, 1);
          // the arm pushes a wall of water ahead of it
          fx.ray(
            FLOW.surf,
            b[0] + S(c) * 3,
            0.35,
            b[1] + K(c) * 3,
            b[0] + S(c) * L,
            0.35,
            b[1] + K(c) * L,
            0.75,
            AQ,
            deep(AQ),
          );
          if ((zt += e.dt) > 0.05) {
            zt = 0;
            const q = rand(5, L);
            spray(b[0] + S(c) * q, b[1] + K(c) * q, 1);
          }
          if (!hit) {
            hit = eachHero(
              (hero) =>
                inLine({ x: hero.x, z: hero.z, r: 0.25 }, b[0], b[1], c, L, 1.0) && hurtHero(hero, dmgOf(e, 1.1), e),
            );
          }
        });
        A.g = null;
        yield* wait(e, 0.35);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'ink',
    w: 1.4,

    *f(e) {
      yield* breath(e, {
        len: 19,
        half: 0.42,
        sweep: 0.9,
        t: 1,
        d: 1.6,
        c: VI,
        flow: FLOW.cloud,
        tint: [0.3, 0.14, 0.52],
        from: ['bkU', 0, -0.3, 0.8],
        aff: 'gloom',
        m: 0.7,
        zone: 4.5,
        zr: 1.7,
      });
      for (let i = 0; i < 6 + e.phase * 3; i++) {
        shot(e, {
          ang: aimAt(e) + ((i % 5) - 2) * 0.3,
          sp: 6 + (i % 3) * 1.4,
          c: VI,
          size: 0.55,
          home: 0.35,
          life: 4,
          snd: 'water',
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'cargo',
    w: 1.4,
    far: 7,

    *f(e) {
      for (let v = 0; v < 2 + e.phase; v++) {
        const i = v & 1;
        const A = e.arms[i];
        const b = side(e, i ? 3.5 : -3.5);
        go(e, i ? 'hit' : 'wind', 8);
        raiseArm(A, b, e.yaw, 12, 9);
        yield* wait(e, 0.5, () => {
          turn(e, 2);
          const c = A.c?.[3];
          if (c) fx.show('cask', c[0], c[1], c[2], WOOD, 0.95, 0, 0, 1, deep(GO));
        });
        A.k = 22;
        A.g = null;
        for (let j = 0; j < 4; j++) {
          const p = e.target;
          const a = rand(TAU);
          const d = j ? rand(2, 5.5) : 0;
          lob(e, p.x + p.vx * 0.4 + S(a) * d, p.z + p.vz * 0.4 + K(a) * d, {
            t: 1.05 + j * 0.07,
            r: 2.1,
            y: 9,
            arc: 6,
            c: GO,
            art: 'cask',
            tint: WOOD,
            size: 0.95,
            m: 1.05,

            fn: (h) => {
              fx.art('rubble', h.x, 0, h.z, WOOD, 1.7, 0, [0.09, 0.04, 0.02]);
              if (e.phase > 1 && G.arena.sdf(h.x, h.z) < 0) {
                zone({
                  x: h.x,
                  z: h.z,
                  r: 1.4,
                  dur: 2.5,
                  every: 0.35,
                  own: 1,
                  dmg: dmgOf(e, 0.5),
                  from: e,
                  c: GO,
                  draw: ground(GO, 1.4),
                });
              }
            },
          });
        }
        yield* wait(e, 0.35);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'broadside',
    p: 2,
    w: 1.5,

    *f(e) {
      G.ui?.bark(tr('bosses.ygr.1.ygrith'), tr('bosses.ygr.5.sheStillAnswersThe'));
      go(e, 'roar', 8);
      snd(e, 'bell', 1, 0.5);
      const q = mid();
      const a = chance(0.5) ? 0 : Math.PI / 2;
      const s = a + Math.PI / 2;
      const o = rand(-1, 1);
      const d = chance(0.5) ? 1 : -1;
      for (let v = 0; v < 2; v++) {
        for (let i = -6; i <= 6; i++) {
          if (i === Math.round(o * 4) * (v ? -1 : 1)) continue;
          lane(e, q[0] + S(s) * i * 2.45 - S(a) * 15, q[1] + K(s) * i * 2.45 - K(a) * 15, a, 30, 1.0, {
            wait: v * 2 + (d * i + 6) * 0.13,
            delay: 0.9,
            step: 4,
            quiet: true,
            f: false,

            fn: (h) => {
              fx.flare(FLOW.fire, h.x, 1, h.z, h.x + S(a) * 30, 1, h.z + K(a) * 30, 0.8, GO, deep(GO), 0.42);
              fx.art('blow', h.x, 1, h.z, GO, 2.6, a, deep(GO));
              fx.light(h.x + S(a) * 4, 1.5, h.z + K(a) * 4, GO, 8, 0.25, 4);
              audio.play('boom', { x: h.x, z: h.z, v: 0.5, p: 0.8 });
              fx.shake(0.2);
            },
          });
        }
      }
      yield* wait(e, 5.2);
    },
  },
  {
    n: 'undertow',
    p: 2,
    w: 1.3,

    *f(e) {
      const q = mid();
      go(e, 'inhale', 8);
      snd(e, 'water', 1, 0.5);
      yield* wait(e, 0.9, (k) => {
        fx.circ(q[0], q[1], 7.5, C.tide, 0.5, k);
        fx.circ(q[0], q[1], 2.2, RED, 0.95, k);
      });
      whirl(e, q[0], q[1], 6.5);
      for (let i = 0; i < 4; i++) {
        const b = side(e, [-3, 3, -5.5, 5.5][i]);
        const p = e.target;
        slam(e, i, b, angOf(p.x - b[0], p.z - b[1]), 22, { t: 1 });
        yield* wait(e, 1.1, () => turn(e, 2));
      }
      yield* wait(e, 1);
    },
  },
  {
    n: 'dive',
    w: 0.8,
    if: (e) => G.time > (e.sunk || 0),

    *f(e) {
      e.sunk = G.time + 12;
      yield* dive(e);
    },
  },
];

boss('ygrith', {
  name: tr('bosses.ygrith.name'),
  title: tr('bosses.ygrith.title'),
  place: 'wreck',
  hp: 4500,
  dmg: 16,
  sp: 0,
  fixed: true,
  free: true,
  r: 3,
  h: 8.6,
  top: 12,
  scale: 1.45,
  soul: 0x7affe8,
  view: { zoom: 1.4, pitch: 0.7 },
  at: rimAt(-2.356, 14.2),
  pose: ygrPose,
  solve: limbs,
  ai: (e) => fight(e, YGR, brood),
  moves: YGR,

  init: (e) => {
    e.pit = -2.356;
    phases(
      e,
      [0.52],
      [
        function* (e) {
          for (const A of e.arms) A.g = null;
          e.hop = 0;
          e.ghost = false;
          yield* roar(e, AQ, tr('bosses.ygrith.init.comeBelowThereIs'));
        },
      ],
    );
  },

  tick: (e) => {
    const L = (e.limbs ||= []);
    L.length = 0;
    for (const A of e.arms || []) {
      if (A.c && A.c[3][1] < 1.4 && !e.ghost) {
        const c = A.c;
        for (const t of [0.45, 0.6, 0.75, 0.9]) {
          const u = 1 - t;
          const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
          const g = (m) => w[0] * c[0][m] + w[1] * c[1][m] + w[2] * c[2][m] + w[3] * c[3][m];
          if (g(1) < 2) L.push({ x: g(0), z: g(2), r: 0.95 - t * 0.35 });
        }
      }
    }
    for (const n of ['eyL', 'eyR']) {
      const q = at(e, n, 0, 0, 0.6);
      fx.lamp(q[0], q[1], q[2], GO, 4, 0.8);
    }
    const l = at(e, 'ship', 1.6, 1.5, 0.9);
    fx.lamp(l[0], l[1], l[2], GO, 8, 1.3);
  },
});

function rimAt(a, r) {
  return [S(a) * r, K(a) * r];
}

// ================================================================ ORRHAL
DEF.tentacle = {
  name: tr('bosses.name'),
  hp: 170,
  dmg: 14,
  sp: 0,
  fixed: true,
  mass: 9,
  r: 0.55,
  h: 2.6,
  cost: 0,
  soul: 0x8affff,

  pose: (r, e) => {
    r.zero();
    const b = e.pn === 'wind' ? -0.32 : e.pn === 'hit' ? 0.5 : 0;
    for (let i = 0; i < 6; i++) {
      r.set('s' + i, b + S(e.t * 2.4 - i * 0.7) * (b ? 0.05 : 0.17), 0, K(e.t * 1.9 - i * 0.6) * (b ? 0.04 : 0.15));
    }
  },

  *ai(e) {
    yield* wait(e, rand(0.4, 1.2), () => turn(e, 3));
    for (;;) {
      if (dist(e) < 6.5) {
        yield* strike(e, {
          shape: 'line',
          len: 5.6,
          w: 0.7,
          t: 0.85,
          track: 0.6,
          tr: 3,
          rec: 0.7,
          snd: 'slam',
          fn: () => fx.shake(0.25),
        });
      } else {
        go(e, 'wind');
        yield* wait(e, 0.7, () => turn(e, 4));
        go(e, 'hit', 34);
        shot(e, { ang: aimAt(e, 0.3), sp: 9, c: AQ, size: 0.48, snd: 'water' });
      }
      go(e, null);
      yield* wait(e, rand(1, 1.8), () => turn(e, 3));
    }
  },
};

const orrPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    r.pos('hips', 0, S(t * 1.2) * 0.1, 0);
    r.set('hips', m * 0.08);
    r.set('spine', 0.05 + m * 0.1 + S(t * 1.2) * 0.02, S(t * 0.6) * 0.05);
    r.set('chest', 0.05 + S(t * 1.2 - 0.5) * 0.025);
    r.set('head', 0.08, S(t * 0.5) * 0.14);
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * TAU;
      const w = S(t * 1.4 + i * 1.1) * 0.12 + S(e.walk * 1.2 + i * 2) * 0.22 * m;
      r.set('q' + i, K(a) * w, 0, -S(a) * w);
      r.set('w' + i, K(a) * w * 0.8, S(t + i) * 0.15, -S(a) * w * 0.8);
      r.set('e' + i, 0, S(t * 1.3 + i * 2) * 0.35, 0);
    }
    r.set('sun', 0, 0, t * 0.6);
    r.snap('sun');
    r.sc('sun', e.eclipse ? 0.02 : 1 + S(t * 3) * 0.05 + (e.phase > 2 ? 0.15 : 0));
    r.set('armR', -0.45, 0, -0.35);
    r.set('foreR', -0.9);
    r.set('wpn', 0.35);
    r.set('armL', 0.05, 0, 0.4);
    r.set('foreL', -0.6);
    r.set('b2', 0, 0, S(t * 1.7) * 0.12);
    r.set('b3', 0, 0, -S(t * 1.7) * 0.12);
  },
  {
    wind: {
      spine: [-0.08, -0.4, 0],
      chest: [-0.05, -0.4, 0],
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
      spine: [-0.18],
      chest: [-0.15],
      head: [-0.3],
      armR: [-2.75, 0, -0.35],
      armL: [-2.75, 0, 0.35],
      foreL: [-0.25],
      foreR: [-0.25],
      wpn: [0.1],
    },
    crouch: { $hips: [0, -0.9, 0], spine: [0.25], armR: [-0.9, 0, -0.3], armL: [-0.5, 0, 0.6] },
    air: { spine: [-0.2], armR: [-2.8, 0, -0.2], foreR: [-0.3], wpn: [-0.9], armL: [-1.4, 0, 1.0] },
    slam: {
      $hips: [0, -0.6, 0],
      spine: [0.35],
      chest: [0.35],
      head: [-0.4],
      armR: [-1.0, 0, 0.1],
      foreR: [0],
      wpn: [0.75],
      armL: [-1.0, 0, 0.2],
      foreL: [0],
    },
    spin: { armR: [-1.5, 0, -1.2], foreR: [0], wpn: [0], armL: [-0.2, 0, 1.4], foreL: [0] },

    offer: (r, e) => {
      r.set('spine', -0.15);
      r.set('chest', -0.25);
      r.set('head', 0.35);
      r.set('armL', -0.6, 0, 1.35);
      r.set('armR', -0.6, 0, -1.35);
      r.set('foreL', -0.4);
      r.set('foreR', -0.4);
      r.set('wpn', -0.6);
    },

    roar: (r, e) => {
      r.pos('hips', 0, 0.35, 0);
      r.set('spine', -0.2);
      r.set('chest', -0.28);
      r.set('head', -0.4, 0, S(e.t * 36) * 0.04);
      r.set('armL', -0.5, 0, 1.4);
      r.set('foreL', -0.4);
      r.set('armR', -0.7, 0, -1.3);
      r.set('foreR', -0.3);
      r.set('wpn', -0.5);
    },

    kneel: {
      $hips: [0, -1.1, 0],
      spine: [0.4],
      chest: [0.3],
      head: [0.5],
      armL: [-0.7],
      armR: [-1.1],
      wpn: [1.0],
    },
    hurt: { chest: [-0.35], head: [-0.4], armL: [0.2, 0, 0.8], armR: [0.2, 0, -0.8] },
  },
);

export const ORR = [
  {
    n: 'trident',
    w: 2,

    *f(e) {
      for (let i = 0; i < 2 + e.phase; i++) {
        go(e, i % 2 ? 'wind2' : 'aimback', 12);
        const ws = e.phase > 1 ? [-0.36, 0, 0.36] : [-0.2, 0, 0.2];
        yield* wait(e, i ? 0.46 : 0.75, (k) => {
          if (k < 0.75) turn(e, 6, 0.1);
          for (const o of ws) fx.line(e.x, e.z, e.yaw + o, 18, 0.7, RED, 0.9, k);
        });
        go(e, 'point', 42);
        snd(e, 'heavy', 0.9);
        snd(e, 'water', 0.7);
        fx.shake(0.35);
        eachHero(
          (hero) =>
            ws.some((o) => inLine({ x: hero.x, z: hero.z, r: 0.27 }, e.x, e.z, e.yaw + o, 18, 0.7)) &&
            hurtHero(hero, dmgOf(e), e),
        );
        for (const o of ws) {
          fx.art('lance', e.x + S(e.yaw + o) * 2, 1.2, e.z + K(e.yaw + o) * 2, AQ, 15, e.yaw + o, deep(AQ), false, 0.3);
          spray(e.x + S(e.yaw + o) * 2, e.z + K(e.yaw + o) * 2, 0.8, e.yaw + o, 16);
        }
        yield* wait(e, 0.18);
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'sweep',
    w: 1.8,
    near: 8,

    *f(e) {
      yield* approach(e, 6, 2, 1.4);
      yield* strike(e, { r: 8, half: 1.3, t: 0.68, lunge: 8, rec: 0.1, snd: 'heavy' });
      yield* strike(e, {
        wind: 'wind2',
        hit: 'hit2',
        dir: -1,
        r: 8,
        half: 1.3,
        t: 0.5,
        lunge: 8,
        rec: 0.1,
        snd: 'heavy',
      });
      yield* strike(e, {
        shape: 'circle',
        wind: 'up',
        hit: 'slam',
        off: 4.2,
        noSlash: 1,
        r: 4.6,
        t: 0.78,
        m: 1.3,
        rec: 0.9,
        snd: 'slam',

        fn: (s) => {
          crash(e, s.x, s.z, 4.4, { c: AQ });
          for (let j = 0; j < e.phase; j++) {
            later(
              j * 0.45,
              () => alive(e) && shockring(s.x, s.z, { r0: 3 - j, r1: 16, v: 9, dmg: dmgOf(e, 0.8), from: e, c: AQ }),
            );
          }
        },
      });
    },
  },
  {
    n: 'crash',
    w: 1.5,
    far: 5,

    *f(e) {
      for (let i = 0; i < (e.phase > 1 ? 2 : 1); i++) {
        yield* leap(e, {
          r: 5,
          h: 9,
          t: 1.05,
          t0: 0.5,
          c: AQ,
          m: 1.4,
          rec: 0.4,

          fn: (e) => {
            const a = rand(TAU);
            for (let j = 0; j < 6; j++) {
              lane(e, e.x, e.z, a + (j / 6) * TAU, 15, 0.85, {
                delay: 0.65,
                f: spray,
                quiet: j,
                snd: 'water',
                m: 0.9,
              });
            }
          },
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'walls',
    w: 1.4,

    *f(e) {
      go(e, 'up', 9);
      snd(e, 'charge', 0.7, 0.6);
      walls(e, 1 + e.phase, AQ);
      yield* wait(e, 1.4 + e.phase * 0.9, () => turn(e, 2));
    },
  },
  {
    n: 'lash',
    w: 1.4,
    near: 6,

    *f(e) {
      go(e, 'crouch', 9);
      yield* wait(e, 0.75, (k) => fx.circ(e.x, e.z, 6.4, RED, 0.95, k));
      go(e, 'spin', 20);
      snd(e, 'heavy', 1, 0.6);
      fx.art('spin', e.x, 0.9, e.z, AQ, 6.4, e.yaw, deep(AQ), false, 0.5);
      let h = false;
      yield* wait(e, 0.4, (k) => {
        e.spinA = k * TAU;
        fx.band(FLOW.surf, e.x, e.z, 5.6 * k + 1, 0.55, AQ, deep(AQ));
        if (!h) h = eachHero((hero) => dist(e, hero) < 6.6 && hurtHero(hero, dmgOf(e, 1.1), e));
      });
      e.spinA = 0;
      for (let i = 0; i < 14; i++) shot(e, { ang: (i / 14) * TAU, sp: 7, c: VI, size: 0.48, snd: 'water' });
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'whirl',
    p: 2,
    w: 1.4,

    *f(e) {
      const q = mid();
      go(e, 'up', 9);
      snd(e, 'water', 0.9, 0.6);
      yield* wait(e, 0.8, (k) => {
        fx.circ(q[0], q[1], 7.5, C.tide, 0.5, k);
        fx.circ(q[0], q[1], 2.2, RED, 0.95, k);
      });
      whirl(e, q[0], q[1]);
      for (let i = 0; i < 3; i++) {
        yield* wait(e, 0.7, () => turn(e, 5));
        go(e, i % 2 ? 'hit' : 'hit2', 34);
        for (const o of [-0.45, -0.15, 0.15, 0.45]) {
          shot(e, { ang: aimAt(e) + o, sp: 8, c: VI, size: 0.46, snd: 'water' });
        }
      }
      yield* wait(e, 0.6);
    },
  },
  {
    n: 'arms',
    p: 2,
    w: 1.2,
    if: () => count('tentacle') < 2,

    *f(e) {
      go(e, 'up', 9);
      snd(e, 'roar', 0.6, 0.8);
      yield* wait(e, 0.6);
      add('tentacle', 3, e, 3.5, 1.4);
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'eclipse',
    p: 2,
    w: 1.3,

    *f(e) {
      G.ui?.bark(tr('bosses.orr.7.orrhal'), tr('bosses.orr.7.standByMyLight'));
      go(e, 'kneel', 7);
      snd(e, 'charge', 1, 0.4);
      const q = mid();
      const a = rand(TAU);
      const T = 1.5;
      const l = [0, 1, 2].map((i) => [q[0] + S(a + i * 2.09) * 8, q[1] + K(a + i * 2.09) * 8]);
      const pd = G.darkT;
      G.darkT = 0.9;
      e.eclipse = 1;
      for (let v = 0; v < (e.phase > 2 ? 3 : 2); v++) {
        const s = l[(v + (a > 3 ? 1 : 0)) % 3];
        yield* wait(e, T + (v ? 0 : 0.7), (k) => {
          fx.circ(s[0], s[1], 3, GO, 1.2, 1);
          fx.ring(s[0], s[1], 3.1, GO, 1.6, 0.2);
          fx.lamp(s[0], 2, s[1], GO, 9, 2.2);
          fx.show('pillar', s[0], 0, s[1], GO, 2.7, 0, k * 1.5, 0.45 + k * 0.45, deep(GO));
          fx.ring(q[0], q[1], 16 * k, RED, 0.9, 0.12);
        });
        fx.shake(0.8);
        snd(e, 'boom', 1, 0.5);
        fx.ripple(FLOW.light, q[0], q[1], 2, 17, 0.6, VI, deep(VI), 0.8);
        fx.ripple(FLOW.shock, q[0], q[1], 1, 15, 0.75, VI, deep(VI), 0.9);
        fx.art('volt', q[0], 0, q[1], VI, 7, rand(TAU), deep(VI));
        eachHero((hero) => hypot(hero.x - s[0], hero.z - s[1]) > 3.2 && hurtHero(hero, dmgOf(e, 1.5), e));
        yield* wait(e, 0.35);
      }
      G.darkT = pd;
      e.eclipse = 0;
      yield* wait(e, 0.9);
    },
  },
  {
    n: 'sun',
    p: 3,
    w: 1.8,

    *f(e) {
      const q = mid();
      yield* blink(e, q[0], q[1], 0.35);
      G.ui?.bark(tr('bosses.orr.7.orrhal'), tr('bosses.orr.8.lookAtItLook'));
      yield* spinBeams(e, {
        n: 5,
        L: 18,
        w: 0.65,
        t: 1.15,
        d: 5,
        sp: (chance(0.5) ? 1 : -1) * 0.5,
        c: C.gold,
        from: ['sun'],
        wind: 'up',
        hit: 'offer',
        still: 1,
      });
    },
  },
  {
    n: 'rain',
    p: 3,
    w: 1.3,

    *f(e) {
      go(e, 'spin');
      snd(e, 'charge', 0.8, 0.7);
      yield* wait(e, 0.5);
      let a = rand(TAU);
      for (let i = 0; i < 34; i++) {
        a += 0.52;
        e.spinA = a * 0.5;
        for (let j = 0; j < 4; j++) {
          shot(e, {
            ang: a + (j * TAU) / 4,
            sp: i % 2 ? 6 : 8,
            c: j % 2 ? VI : AQ,
            size: 0.42,
            life: 3.2,
            snd: 'blip',
          });
        }
        if (i % 6 === 0) {
          const p = e.target;
          spot(e, p.x, p.z, 1.9, { delay: 0.85, c: VI });
        }
        yield* wait(e, 0.1);
      }
      e.spinA = 0;
      yield* wait(e, 1);
    },
  },
];

boss('orrhal', {
  name: tr('bosses.orrhal.name'),
  title: 'the Tide King',
  place: 'trench',
  hp: 4400,
  dmg: 15,
  sp: 3.3,
  r: 1.7,
  h: 8,
  scale: 1.3,
  soul: 0x8af0ff,
  view: { zoom: 1.28, pitch: 0.76 },
  pose: orrPose,
  ai: (e) => fight(e, ORR),
  moves: ORR,

  init: (e) =>
    phases(
      e,
      [0.68, 0.34],
      [
        function* (e) {
          yield* roar(e, AQ, tr('bosses.orrhal.init.youAreACandle'));
          add('tentacle', 2, e, 4, 1.4);
        },
        function* (e) {
          G.darkT = 0.85;
          music.target = 1;
          yield* roar(e, C.gold, tr('bosses.orrhal.init.thenLetThereBe'));
        },
      ],
    ),

  tick: (e) => {
    const q = at(e, 'sun');
    if (!e.eclipse) {
      fx.glow(q[0], q[1], q[2], 1.4 + e.phase * 0.4, C.gold, 0.5);
      fx.lamp(q[0], q[1], q[2], C.gold, 8 + e.phase, 1.1 + e.phase * 0.25);
    }
  },
});
void IC;
