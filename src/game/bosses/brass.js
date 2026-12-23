// The Brass Necropolis: Ossuar (Tomb Row), Vharok (Gear Foundry), Cinder and Rime (Hall of Hours).
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { C, hazard, eachHero, hurtPlayer, zone, alive, playerInside } from '../combat.js';
import { rgb, rand, chance, clamp, damp, hypot, angOf, angTo, angDiff, TAU } from '../../core/utils.js';
import {
  RED,
  P,
  dist,
  aimAt,
  turn,
  dmgOf,
  go,
  snd,
  wait,
  approach,
  strafe,
  strike,
  rush,
  shot,
  shockring,
  blink,
  move,
  steer,
} from '../foekit.js';
import { lob } from '../foes.js';
import {
  FI,
  IC,
  GO,
  BN,
  at,
  local,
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
  quake,
  crash,
  rock,
  mid,
  add,
} from './kit.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;
const OR = rgb(0xff8a2a);
// ================================================================ OSSUAR: stands in a pit at the rim, fights
// with his hands
export const PITS = [-2.356, -1.3, -3.4];
export const RIM = 14.4;

const reachFor = (e, i, x, y, z) => {
  e.rig.legs[i].free = local(e, x, y, z);
};

const letGo = (e) => {
  e.rig.legs[0].free = e.rig.legs[1].free = null;
};

const near = (e) => {
  const p = P();
  const a = aimAt(e);
  const d = clamp(dist(e), 5, 10.5);
  return [e.x + S(a) * d, e.z + K(a) * d, p];
};

const ossPose = poser(
  (r, e) => {
    const t = e.t;
    r.pos('base', 0, S(t * 0.9) * 0.08 - 1.5 - (e.sink || 0), 0);
    r.set('sp1', 0.14 + (e.lean || 0) * 0.32 + S(t * 0.9) * 0.02);
    r.set('sp2', 0.14 + (e.lean || 0) * 0.3, S(t * 0.5) * 0.04);
    r.set('chest', 0.12 + (e.lean || 0) * 0.28 + S(t * 0.9 - 0.4) * 0.025, S(t * 0.5) * 0.05);
    r.set('neck', -0.1 - (e.lean || 0) * 0.3);
    r.set('head', -0.12 - (e.lean || 0) * 0.35, S(t * 0.45) * 0.14, S(t * 0.6) * 0.05);
    r.set('jaw', 0.08 + Math.max(0, S(t * 0.8)) * 0.05);
    r.set('l1', 0, 0, S(t * 1.7) * 0.12);
    r.set('fgL', S(t * 1.1) * 0.05);
    r.set('fgR', S(t * 1.2 + 1) * 0.05);
  },
  {
    wind: { chest: [-0.05, -0.45, 0.1], head: [0, 0.35, 0], fgR: [0.5] },
    wind2: { chest: [-0.05, 0.45, -0.1], head: [0, -0.35, 0], fgL: [0.5] },
    hit: { sp1: [0.4], chest: [0.45, 0.45, 0], fgR: [-0.1] },
    hit2: { sp1: [0.4], chest: [0.45, -0.45, 0], fgL: [-0.1] },
    up: { sp1: [-0.15], sp2: [-0.1], chest: [-0.2], head: [-0.2], jaw: [0.4], fgL: [0.6], fgR: [0.6] },
    slam: { sp1: [0.45], sp2: [0.4], chest: [0.35], head: [-0.7], jaw: [0.2] },
    inhale: { sp1: [-0.1], chest: [-0.25], head: [-0.25], jaw: [0.5] },

    breath: (r, e) => {
      r.set('sp1', 0.3);
      r.set('chest', 0.3);
      r.set('head', -0.35, 0, S(e.t * 30) * 0.03);
      r.set('jaw', 0.85);
    },

    roar: (r, e) => {
      r.set('sp1', -0.15);
      r.set('sp2', -0.12);
      r.set('chest', -0.3);
      r.set('neck', -0.2);
      r.set('head', -0.45, 0, S(e.t * 38) * 0.05);
      r.set('jaw', 0.95);
    },

    kneel: { sp1: [0.5], sp2: [0.4], chest: [0.3], head: [0.5] },
    hurt: { chest: [-0.3, 0.2, 0], head: [-0.4], jaw: [0.6] },
  },
);

/** sink into the ground, come up at another grave */
function* sink(e, spotAt) {
  letGo(e);
  go(e, 'kneel', 6);
  snd(e, 'slam', 0.7, 0.5);
  e.noWalk = true;
  yield* wait(e, 0.8, (k) => {
    e.sink = k * k * 10;
    e.ghost = k > 0.6;
    if (chance(0.6)) rock(e.x + rand(-2, 2), e.z + rand(-2, 2), 1);
  });
  const l = PITS.filter((a) => Math.abs(angDiff(a, e.pit)) > 0.2);
  e.pit = spotAt ?? l[(Math.random() * l.length) | 0];
  const q = mid();
  e.x = q[0] + S(e.pit) * RIM;
  e.z = q[1] + K(e.pit) * RIM;
  e.yaw = e.pit + Math.PI;
  yield* wait(e, 0.75, (k) => {
    fx.circ(e.x + S(e.yaw) * 2, e.z + K(e.yaw) * 2, 5.4, RED, 0.95, k);
    fx.shake(0.12);
    if (chance(0.7)) rock(e.x + rand(-4, 4), e.z + rand(-4, 4), 0.8);
  });
  eachHero(() => hypot(P().x - e.x - S(e.yaw) * 2, P().z - e.z - K(e.yaw) * 2) < 5.6 && hurtPlayer(dmgOf(e, 1.2), e));
  crash(e, e.x + S(e.yaw) * 2, e.z + K(e.yaw) * 2, 5, { c: OR, rock: BN });
  e.ghost = false;
  go(e, 'up', 20);
  yield* wait(e, 0.4, (k) => {
    e.sink = 10 * (1 - k) * (1 - k);
  });
  e.sink = 0;
  for (const f of e.rig.legs) f.on = false;
  e.noWalk = false;
  yield* wait(e, 0.3);
}

const loom = function* (e, t) {
  letGo(e);
  go(e, null);
  const far = dist(e) > 13;
  e.lean = 0;
  if (far && chance(0.4) && G.time > (e.sunk || 0)) {
    e.sunk = G.time + 14;
    yield* sink(e);
    return;
  }
  yield* wait(e, t + 0.3, () => turn(e, 2));
};

const OSSUAR = [
  {
    n: 'fists',
    w: 2,
    near: 11,

    *f(e) {
      const n = 2 + e.phase;
      for (let j = 0; j < n; j++) {
        const i = j & 1;
        const s = i ? -1 : 1;
        let [x, z] = near(e);
        go(e, i ? 'wind' : 'wind2', 8);
        yield* wait(e, j ? 0.55 : 0.85, (k) => {
          turn(e, 1.6);
          e.lean = damp(e.lean || 0, 0.5, 5, e.dt);
          if (k < 0.72) [x, z] = near(e);
          reachFor(e, i, x + s * 0.4, 8.5, z);
          fx.circ(x, z, 3, RED, 0.95, k);
        });
        go(e, i ? 'hit' : 'hit2', 30);
        e.lean = 1.25;
        reachFor(e, i, x, 0, z);
        yield* wait(e, 0.09);
        crash(e, x, z, 3, { c: OR });
        eachHero(() => hypot(P().x - x, P().z - z) < 3.3 && hurtPlayer(dmgOf(e, 1.2), e));
        if (e.phase > 1) shockring(x, z, { r0: 2.5, r1: 9, v: 8, dmg: dmgOf(e, 0.7), from: e, c: OR });
        yield* wait(e, 0.3);
      }
      letGo(e);
      e.lean = 0;
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'sweep',
    w: 1.6,
    near: 10,

    *f(e) {
      for (let j = 0; j < e.phase; j++) {
        const i = j & 1;
        const s = i ? -1 : 1;
        const y0 = e.yaw;
        go(e, i ? 'wind' : 'wind2', 8);
        const a0 = y0 + s * 1.15;
        yield* wait(e, j ? 0.6 : 0.95, (k) => {
          e.lean = damp(e.lean || 0, 0.9, 4, e.dt);
          reachFor(e, i, e.x + S(a0) * 8, 1.6, e.z + K(a0) * 8);
          fx.cone(e.x, e.z, 11.5, y0, 1.15, RED, 0.95, k);
        });
        snd(e, 'heavy', 1, 0.6);
        go(e, i ? 'hit' : 'hit2', 20);
        let hit = false;
        e.lean = 1.2;
        yield* wait(e, 0.42, (k) => {
          const a = a0 - s * 2.3 * k;
          reachFor(e, i, e.x + S(a) * 9.5, 0.4, e.z + K(a) * 9.5);
          fx.cone(e.x, e.z, 11.5, a, 0.16, OR, 0.9, 1);
          for (let q = 4; q < 11; q += 2) {
            fx.burst({
              n: 1,
              x: e.x + S(a) * q,
              z: e.z + K(a) * q,
              y: 0.2,
              sp: 4,
              up: 3,
              c: BN,
              kind: 2,
              size: 0.8,
              life: 0.5,
              a: 0.5,
            });
          }
          if (!hit) {
            hit = eachHero(
              () =>
                dist(e) < 11.6 &&
                Math.abs(angDiff(a, aimAt(e))) < 0.24 &&
                (hurtPlayer(dmgOf(e, 1.2), e) || P().inv > 0),
            );
          }
        });
      }
      letGo(e);
      e.lean = 0;
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'clap',
    w: 1.2,
    near: 9,

    *f(e) {
      let [x, z] = near(e);
      go(e, 'up', 7);
      yield* wait(e, 1, (k) => {
        turn(e, 1.8);
        if (k < 0.75) [x, z] = near(e);
        const a = e.yaw + Math.PI / 2;
        for (const i of [0, 1]) {
          const s = i ? -1 : 1;
          reachFor(e, i, x + S(a) * s * 6, 4, z + K(a) * s * 6);
        }
        fx.circ(x, z, 4.6, RED, 0.95, k);
      });
      go(e, 'slam', 34);
      e.lean = 1.2;
      for (const i of [0, 1]) {
        const a = e.yaw + Math.PI / 2;
        const s = i ? -1 : 1;
        reachFor(e, i, x + S(a) * s * 0.7, 0.6, z + K(a) * s * 0.7);
      }
      yield* wait(e, 0.1);
      crash(e, x, z, 4.4, { c: OR, p: 0.6 });
      fx.climax(x, z, 0.5);
      eachHero(() => hypot(P().x - x, P().z - z) < 4.8 && hurtPlayer(dmgOf(e, 1.5), e));
      for (let i = 0; i < 10; i++) shot(e, { x, z, off: 0, ang: (i / 10) * TAU, sp: 7, c: OR, size: 0.45 });
      yield* wait(e, 0.9);
      letGo(e);
      e.lean = 0;
      yield* wait(e, 0.5);
    },
  },
  {
    n: 'graves',
    w: 1.6,

    *f(e) {
      go(e, 'up', 7);
      snd(e, 'charge', 0.7, 0.6);
      for (const i of [0, 1]) {
        reachFor(e, i, e.x + S(e.yaw) * 4 + K(e.yaw) * (i ? -4 : 4), 7, e.z + K(e.yaw) * 4 - S(e.yaw) * (i ? -4 : 4));
      }
      yield* wait(e, 0.7, () => turn(e, 3));
      letGo(e);
      go(e, 'slam', 34);
      snd(e, 'slam', 1, 0.7);
      fx.shake(0.6);
      const a0 = aimAt(e);
      const n = e.phase > 1 ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i - (n - 1) / 2) * 0.27;
        for (let j = 2; j < 14; j++) {
          hazard({
            x: e.x + S(a) * j * 2,
            z: e.z + K(a) * j * 2,
            r: 1.1,
            wait: j * 0.09,
            delay: 0.6,
            dmg: dmgOf(e),
            from: e,

            fn: (h) => {
              fx.shards(h.x, h.z, 3, { r: 0.35, h: 2.4, w: 0.42, c: RKG, d: 1.1, lean: 0.12, fill: 1 });
              fx.burst({ n: 4, x: h.x, z: h.z, y: 0.2, c: OR, sp: 3, up: 5 });
              if (j % 3 === 0) audio.play('hitH', { x: h.x, z: h.z, v: 0.45, p: 0.6 });
            },
          });
        }
      }
      yield* wait(e, 1.7);
    },
  },
  {
    n: 'boulders',
    w: 1.4,
    far: 9,

    *f(e) {
      for (let v = 0; v < 1 + e.phase; v++) {
        go(e, v & 1 ? 'wind2' : 'wind', 9);
        const i = v & 1 ? 0 : 1;
        yield* wait(e, 0.55, () => {
          turn(e, 3);
          reachFor(e, i, e.x + S(e.yaw) * 2, 9, e.z + K(e.yaw) * 2);
        });
        go(e, v & 1 ? 'hit2' : 'hit', 30);
        letGo(e);
        for (let j = 0; j < 5; j++) {
          const p = P();
          const a = rand(TAU);
          const d = j ? rand(2, 6) : 0;
          lob(e, p.x + p.vx * 0.5 + S(a) * d, p.z + p.vz * 0.5 + K(a) * d, {
            t: 1.0 + j * 0.06,
            r: 2.1,
            y: 7,
            arc: 7,
            c: OR,
            m: 1.1,
            fn: (h) => fx.shards(h.x, h.z, 6, { r: 1, h: 1, w: 0.4, c: RKG, d: 0.7, lean: 0.7 }),
          });
        }
        yield* wait(e, 0.35);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'dirge',
    w: 1.3,

    *f(e) {
      const d = chance(0.5) ? 1 : -1;
      for (const s of e.phase > 1 ? [d, -d] : [d]) {
        yield* spinBeams(e, {
          n: 1,
          L: 32,
          w: 0.95,
          a: aimAt(e) - s * 0.95,
          sp: s * 0.85,
          t: 0.85,
          d: 2.35,
          c: OR,
          from: ['l1', 0, -0.4, 0.2],
          wind: 'inhale',
          hit: 'breath',
          still: 1,
          rec: 0.3,
        });
      }
      yield* wait(e, 0.6);
    },
  },
  {
    n: 'hands',
    p: 2,
    w: 1.6,

    *f(e) {
      G.ui?.bark(tr('bosses.ossuar.6.ossuar'), tr('bosses.ossuar.6.everyGraveHasTwo'));
      go(e, 'kneel', 7);
      yield* wait(e, 0.5);
      for (let i = 0; i < 9; i++) {
        const p = P();
        spot(e, p.x + p.vx * 0.25, p.z + p.vz * 0.25, 1.9, {
          delay: 0.72,

          f: (x, z) => {
            for (let q = 0; q < 5; q++) {
              const a = (q / 5) * TAU;
              fx.shards(x + S(a) * 0.9, z + K(a) * 0.9, 1, {
                r: 0.1,
                h: 2.6,
                w: 0.34,
                c: BN,
                d: 0.9,
                lean: -0.5,
                fill: 1,
              });
            }
            fx.boom(x, z, 1.8, OR, 0.4);
            audio.play('slam', { x, z, v: 0.5, p: 1.2 });
          },

          fn: () => {},
        });
        yield* wait(e, 0.34);
      }
      yield* wait(e, 1);
    },
  },
  {
    n: 'rows',
    p: 2,
    w: 1.3,

    *f(e) {
      go(e, 'up', 7);
      snd(e, 'bell', 1, 0.5);
      G.ui?.bark(tr('bosses.ossuar.6.ossuar'), tr('bosses.ossuar.7.iHaveARow'));
      yield* wait(e, 0.5);
      const q = mid();
      const a = aimAt(e);
      const s = a + Math.PI / 2;
      for (let v = 0; v < 2; v++) {
        for (let i = -5; i <= 5; i++) {
          for (let j = -5; j <= 5; j++) {
            if (((i + j + v) & 1) === 0) {
              const x = q[0] + S(a) * i * 3 + S(s) * j * 3;
              const z = q[1] + K(a) * i * 3 + K(s) * j * 3;
              if (G.arena.sdf(x, z) < 0) {
                spot(e, x, z, 1.55, {
                  wait: v * 1.15 + (i + 5) * 0.05,
                  delay: 1,

                  f: (X, Z) => {
                    fx.shards(X, Z, 2, { r: 0.4, h: 2.2, w: 0.5, c: RKG, d: 0.9, lean: 0.1, fill: 1 });
                    if ((i + j) % 4 === 0) audio.play('slam', { x: X, z: Z, v: 0.35 });
                  },
                });
              }
            }
          }
        }
      }
      yield* wait(e, 3.4);
    },
  },
  {
    n: 'sink',
    w: 0.8,
    if: (e) => G.time > (e.sunk || 0),

    *f(e) {
      e.sunk = G.time + 12;
      yield* sink(e);
    },
  },
];

const RKG = [0.42, 0.34, 0.3];
boss('ossuar', {
  name: tr('bosses.ossuar.name'),
  title: 'the Gravewright',
  place: 'tombs',
  hp: 4300,
  dmg: 16,
  sp: 0,
  fixed: true,
  free: true,
  r: 2.9,
  h: 9,
  scale: 1.4,
  soul: 0xff8a2a,
  view: { zoom: 1.38, pitch: 0.7 },
  at: [S(-2.356) * RIM, K(-2.356) * RIM],
  thud: 1.4,
  stride: 0.8,
  stepT: 0.4,
  lift: 0.9,
  pose: ossPose,
  ai: (e) => fight(e, OSSUAR, loom),
  moves: OSSUAR,

  init: (e) => {
    e.pit = PITS[0];
    phases(
      e,
      [0.52],
      [
        function* (e) {
          letGo(e);
          e.lean = 0;
          e.sink = 0;
          e.ghost = false;
          yield* roar(e, OR, tr('bosses.ossuar.init.youWillBeThe'));
        },
      ],
    );
  },

  tick: (e) => {
    const L = (e.limbs ||= []);
    L.length = 0;
    if (!e.ghost) {
      for (const n of ['handL', 'handR']) {
        const q = at(e, n, 0, 0, 0.6);
        if (q[1] < 2.2) L.push({ x: q[0], z: q[2], r: 1.5 });
      }
    }
    const c = at(e, 'l1', 0, -0.4, -0.4);
    fx.lamp(c[0], c[1], c[2], OR, 9, 1.4 + S(e.t * 9) * 0.15);
    fx.scorch && chance(0.02) && fx.scorch(e.x, e.z, 4);
  },
});

// ================================================================ VHAROK
const wings = (r, a, f) => {
  for (const [q, s] of [
    ['L', 1],
    ['R', -1],
  ]) {
    r.set('wa' + q, a[0], s * a[1], s * a[2]);
    r.set('wb' + q, 0, s * a[3], s * a[4]);
    r.set('wf' + q, 0, s * f[0], 0);
    r.set('wg' + q, 0, s * f[1], 0);
    r.set('wh' + q, 0, s * f[2], 0);
  }
};

const FOLD = (r, k = 0) => wings(r, [-0.15, 0.95 - k, 0.75, -1.5 + k, 0.1], [2.05 - k, 1.25 - k, 0.55]);

const OPEN = (r, t, amp = 0.12, lift = 0.35) =>
  wings(r, [0, -0.05, lift + S(t) * amp, 0.05, 0.05 + S(t - 0.7) * amp], [0, 0, 0]);

const tail = (r, e, a) => {
  for (let i = 1; i < 6; i++) {
    r.set('t' + i, S(e.t * 1.3 - i * 0.6) * 0.05 + (i > 2 ? 0.05 : 0), S(e.t * 1.1 - i * 0.7) * a);
  }
};

const neck = (r, x, y = 0, h = 0) => {
  r.set('n1', x * 0.4, y * 0.33);
  r.set('n2', x * 0.35, y * 0.33);
  r.set('n3', x * 0.25, y * 0.33);
  r.set('head', h);
};

const flap = (r, e, f = 7.5) => {
  const k = e.t * f;
  OPEN(r, k, 0.75, 0.2);
  r.pos('body', 0, -S(k) * 0.35, 0);
  r.set('body', -0.3);
  neck(r, 0.4, 0, 0.35);
};

const vhaPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    r.pos('body', 0, S(t * 1.5) * 0.05, 0);
    r.set('body', S(t * 1.5) * 0.015);
    r.set('chest', S(t * 1.5 - 0.4) * 0.03);
    FOLD(r, S(t * 1.5) * 0.04);
    neck(r, -0.12 + m * 0.35 + S(t * 1.2) * 0.05, S(t * 0.7) * 0.3, 0.18);
    r.set('jaw', 0.12 + Math.max(0, S(t * 1.5)) * 0.08);
    tail(r, e, 0.16 + m * 0.08);
  },
  {
    wind: (r) => {
      r.set('body', -0.12, -0.2);
      r.set('chest', -0.1, -0.35);
      neck(r, -0.7, 0.5, 0.45);
      r.set('jaw', 0.3);
    },

    hit: (r) => {
      r.pos('body', 0, -0.1, 0.4);
      r.set('body', 0.1, 0.2);
      r.set('chest', 0.15, 0.3);
      neck(r, 0.95, -0.4, -0.5);
      r.set('jaw', 0.6);
    },

    wind2: (r) => {
      r.set('body', -0.12, 0.2);
      r.set('chest', -0.1, 0.35);
      neck(r, -0.7, -0.5, 0.45);
      r.set('jaw', 0.3);
    },

    hit2: (r) => {
      r.pos('body', 0, -0.1, 0.4);
      r.set('body', 0.1, -0.2);
      r.set('chest', 0.15, -0.3);
      neck(r, 0.95, 0.4, -0.5);
      r.set('jaw', 0.6);
    },

    bitew: (r) => {
      r.pos('body', 0, -0.1, -0.5);
      neck(r, -1.1, 0, 0.75);
      r.set('jaw', 0.75);
    },

    bite: (r) => {
      r.pos('body', 0, -0.2, 0.8);
      r.set('body', 0.12);
      neck(r, 1.35, 0, -0.85);
      r.set('jaw', 0.05);
    },

    tailw: (r, e) => {
      r.pos('body', 0, -0.35, 0);
      r.set('body', 0, -0.25);
      neck(r, 0.1, -0.8);
      for (let i = 1; i < 6; i++) r.set('t' + i, 0, 0.3);
      FOLD(r, 0.3);
    },

    tail: (r) => {
      r.pos('body', 0, -0.3, 0);
      for (let i = 1; i < 6; i++) r.set('t' + i, 0.04, -0.22);
      FOLD(r, 0.4);
      neck(r, 0.2, 0.5);
    },

    inhale: (r, e) => {
      r.pos('body', 0, 0.25, -0.35);
      r.set('body', -0.28);
      r.set('chest', -0.15);
      neck(r, -0.95, 0, 0.85 + S(e.t * 32) * 0.03);
      r.set('jaw', 0.35);
      OPEN(r, e.t * 3, 0.08, 0.7);
    },

    breath: (r, e) => {
      r.pos('body', 0, -0.05, 0.35);
      r.set('body', 0.06);
      neck(r, 0.75, 0, -0.25 + S(e.t * 28) * 0.03);
      r.set('jaw', 0.85);
      OPEN(r, e.t * 3, 0.08, 0.45);
    },

    gustw: (r, e) => {
      r.pos('body', 0, 0.7, -0.6);
      r.set('body', -0.65);
      neck(r, 0.4, 0, 0.3);
      OPEN(r, 0, 0, 1.15);
    },

    gust: (r, e) => {
      r.pos('body', 0, 0.3, 0.2);
      r.set('body', -0.35);
      neck(r, 0.5, 0, 0.2);
      OPEN(r, 0, 0, -0.55);
      r.set('jaw', 0.5);
    },

    crouch: (r) => {
      r.pos('body', 0, -0.8, -0.2);
      neck(r, 0.4, 0, -0.2);
      OPEN(r, 0, 0, 1.0);
    },

    fly: (r, e) => flap(r, e),
    air: (r, e) => flap(r, e, 11),

    glide: (r, e) => {
      OPEN(r, e.t * 4, 0.1, 0.16);
      r.set('body', 0.12);
      neck(r, 0.55, 0, 0.1);
      r.set('jaw', 0.85);
      tail(r, e, 0.1);
    },

    dive: (r, e) => {
      r.set('body', 0.65);
      neck(r, 0.1, 0, 0.1);
      r.set('jaw', 0.6);
      wings(r, [0, 0.75, 0.35, -0.4, 0], [0.7, 0.4, 0.15]);
    },

    slam: (r) => {
      r.pos('body', 0, -0.9, 0);
      r.set('body', 0.1);
      neck(r, 0.6, 0, -0.4);
      r.set('jaw', 0.5);
      OPEN(r, 0, 0, 0.35);
    },

    up: (r, e) => {
      r.pos('body', 0, 0.8, -0.6);
      r.set('body', -0.7);
      neck(r, 0.1, 0, 0.55);
      r.set('jaw', 0.5);
      OPEN(r, e.t * 3, 0.1, 0.8);
    },

    roar: (r, e) => {
      r.pos('body', 0, 0.55, -0.45);
      r.set('body', -0.5);
      r.set('chest', -0.15);
      neck(r, -0.35, S(e.t * 3) * 0.2, 0.05 + S(e.t * 40) * 0.05);
      r.set('jaw', 1.0);
      OPEN(r, e.t * 4, 0.12, 0.85);
      tail(r, e, 0.3);
    },

    kneel: (r) => {
      r.pos('body', 0, -1.0, 0);
      neck(r, 1.0, 0, -0.4);
      FOLD(r);
    },

    hurt: (r) => {
      neck(r, -0.6, 0.5, -0.3);
      r.set('jaw', 0.7);
      FOLD(r, 0.4);
    },

    sleep: (r, e) => {
      r.pos('body', 0, -1.45 + S(e.t * 0.8) * 0.06, 0);
      neck(r, 1.5, 0.9, -0.9);
      FOLD(r);
      for (let i = 1; i < 6; i++) r.set('t' + i, 0, -0.42);
    },
  },
);

const MOUTH = ['jaw', 0, 0.15, 0.8];

const flame = (e, x, z, r = 1.5, d = 3) =>
  zone({ x, z, r, dur: d, every: 0.35, own: 1, dmg: dmgOf(e, 0.5), from: e, c: FI });

function* takeoff(e) {
  go(e, 'crouch', 9);
  yield* wait(e, 0.4);
  go(e, 'air', 16);
  snd(e, 'dash', 1, 0.4);
  fx.wave(e.x, e.z, 7, C.grey, 0.5, 0.2);
  fx.shake(0.5);
  for (let i = 0; i < 24; i++) {
    const a = rand(TAU);
    fx.burst({
      n: 1,
      x: e.x + S(a) * 2,
      z: e.z + K(a) * 2,
      y: 0.2,
      ang: a,
      spread: 0.2,
      sp: 11,
      up: 1,
      drag: 2,
      c: [0.24, 0.2, 0.2],
      kind: 2,
      size: 1,
      life: 0.7,
      a: 0.5,
    });
  }
  e.free = true;
  yield* wait(e, 0.75, (k) => {
    e.hop = 13 * k * k;
    if (k > 0.3) e.ghost = true;
  });
}

function* land(e, R = 5, x, z) {
  const p = P();
  let tx = x ?? p.x;
  let tz = z ?? p.z;
  go(e, 'fly', 14);
  yield* wait(e, 1.05, (k) => {
    if (x === undefined && k < 0.62) {
      tx += clamp(p.x - tx, -9 * e.dt, 9 * e.dt);
      tz += clamp(p.z - tz, -9 * e.dt, 9 * e.dt);
    }
    e.x += (tx - e.x) * Math.min(1, e.dt * 7);
    e.z += (tz - e.z) * Math.min(1, e.dt * 7);
    e.hop = 13;
    fx.circ(tx, tz, R, RED, 0.95, k);
  });
  go(e, 'dive', 30);
  snd(e, 'dash', 1, 0.5);
  e.x = tx;
  e.z = tz;
  yield* wait(e, 0.17, (k) => {
    e.hop = 13 * (1 - k);
  });
  e.hop = 0;
  e.free = e.ghost = false;
  go(e, 'slam', 44);
  e.rig.squash(0.8, 0.3);
  G.arena.collide(e, 1.4);
  G.crush?.(e);
  crash(e, e.x, e.z, R, { c: FI, p: 0.6 });
  fx.climax(e.x, e.z, 0.6);
  eachHero(() => dist(e) < R + 0.3 && hurtPlayer(dmgOf(e, 1.5), e));
  shockring(e.x, e.z, { r0: R, r1: 15, v: 9.5, dmg: dmgOf(e, 0.8), from: e, c: FI });
  yield* wait(e, 0.75);
}

const VHAROK = [
  {
    n: 'claws',
    w: 2,
    near: 7,

    *f(e) {
      yield* approach(e, 5.4, 2, 1.4);
      yield* strike(e, { r: 7, half: 1.15, t: 0.6, lunge: 9, rec: 0.1, snd: 'heavy' });
      yield* strike(e, {
        wind: 'wind2',
        hit: 'hit2',
        dir: -1,
        r: 7,
        half: 1.15,
        t: 0.45,
        lunge: 9,
        rec: 0.1,
        snd: 'heavy',
      });
      yield* strike(e, {
        wind: 'bitew',
        hit: 'bite',
        shape: 'line',
        len: 8,
        w: 1.4,
        t: 0.55,
        lunge: 11,
        m: 1.3,
        rec: 0.7,
        snd: 'slam',
      });
    },
  },
  {
    n: 'tail',
    w: 1.4,
    near: 6,

    *f(e) {
      for (let i = 0; i < e.phase && i < 2; i++) {
        go(e, 'tailw', 9);
        yield* wait(e, 0.7, (k) => fx.circ(e.x, e.z, 7.4, RED, 0.9, k));
        go(e, 'tail', 20);
        snd(e, 'heavy', 1, 0.55);
        e.noWalk = true;
        const y = e.yaw;
        let hit = false;
        yield* wait(e, 0.38, (k) => {
          e.yaw = y - k * TAU;
          const a = e.yaw + Math.PI;
          fx.cone(e.x, e.z, 7.4, a, 0.3, FI, 0.8, 1);
          for (let q = 3; q < 8; q += 2) {
            fx.burst({ n: 1, x: e.x + S(a) * q, z: e.z + K(a) * q, y: 0.3, c: FI, sp: 3, up: 3, life: 0.4 });
          }
          if (!hit) {
            hit = eachHero(() => dist(e) < 7.5 && Math.abs(angDiff(a, aimAt(e))) < 0.5 && hurtPlayer(dmgOf(e, 1.1), e));
          }
        });
        e.yaw = y;
        e.noWalk = false;
        yield* wait(e, 0.35);
      }
      yield* wait(e, 0.4);
    },
  },
  {
    n: 'breath',
    w: 1.8,

    *f(e) {
      yield* breath(e, {
        len: 14.5,
        half: 0.4,
        sweep: 1.5,
        t: 0.95,
        d: 2.1,
        c: FI,
        from: MOUTH,
        zone: e.phase > 1 ? 4 : 2.5,
        zr: 1.3,
        aff: 'scald',
      });
      if (e.phase > 1) {
        yield* breath(e, {
          len: 14.5,
          half: 0.4,
          sweep: 1.5,
          t: 0.6,
          d: 1.6,
          c: FI,
          from: MOUTH,
          zone: 3,
          aff: 'scald',
        });
      }
    },
  },
  {
    n: 'strafe',
    w: 1.7,

    *f(e) {
      yield* takeoff(e);
      const n = 1 + e.phase;
      for (let i = 0; i < n; i++) {
        const p = P();
        const a = i ? angOf(p.x - e.x, p.z - e.z) : rand(TAU);
        const L = 44;
        const sx = p.x + p.vx * 0.4 - S(a) * 22;
        const sz = p.z + p.vz * 0.4 - K(a) * 22;
        e.x = sx;
        e.z = sz;
        e.yaw = a;
        e.hop = 5.2;
        go(e, 'glide', 20);
        snd(e, 'roar', 0.7, 1.2);
        yield* wait(e, i ? 0.85 : 1.1, (k) => {
          e.x = sx - S(a) * 14 * (1 - k);
          e.z = sz - K(a) * 14 * (1 - k);
          fx.line(sx + S(a) * 5, sz + K(a) * 5, a, 34, 2.3, RED, 0.95, k);
        });
        snd(e, 'beam', 1, 0.6);
        let d = 0;
        let zt = 0;
        let hit = false;
        while (d < L) {
          const q = 34 * e.dt;
          d += q;
          zt += q;
          e.x += S(a) * q;
          e.z += K(a) * q;
          const m = at(e, ...MOUTH);
          const fxx = e.x + S(a) * 4;
          const fzz = e.z + K(a) * 4;
          for (let j = 0; j < 3; j++) {
            fx.burst({
              n: 1,
              x: m[0],
              y: m[1],
              z: m[2],
              ang: a,
              spread: 0.3,
              sp: 38,
              up: -13,
              grav: 0,
              drag: 0,
              life: 0.34,
              c: FI,
              kind: j ? 0 : 2,
              size: 1.1,
            });
          }
          fx.lamp(fxx, 2, fzz, FI, 10, 2.6);
          fx.shake(0.2);
          if (!hit) {
            hit = eachHero(() => {
              const h = hypot(P().x - fxx, P().z - fzz) < 2.7 && hurtPlayer(dmgOf(e, 1.1), e);
              if (h) G.afflict?.('scald', 3, e);
              return h;
            });
          }
          if (zt > 2.3) {
            zt = 0;
            if (G.arena.sdf(fxx, fzz) < 0) {
              flame(e, fxx, fzz, 1.9, 2.8);
              fx.boom(fxx, fzz, 1.9, FI, 0.5);
            }
          }
          yield;
        }
      }
      e.hop = 13;
      yield* land(e);
    },
  },
  {
    n: 'dive',
    w: 1.3,
    far: 6,

    *f(e) {
      yield* takeoff(e);
      for (let i = 0; i < (e.phase > 2 ? 2 : 1); i++) {
        if (i) yield* takeoff(e);
        yield* land(e, 5.2);
      }
    },
  },
  {
    n: 'gust',
    w: 1.2,

    *f(e) {
      for (let i = 0; i < 1 + e.phase; i++) {
        go(e, 'gustw', 10);
        yield* wait(e, i ? 0.4 : 0.6, () => turn(e, 5));
        go(e, 'gust', 26);
        snd(e, 'dash', 1, 0.4);
        fx.shake(0.35);
        eachHero(() => {
          const a = aimAt(e);
          if (dist(e) < 15) {
            P().kx += S(a) * 14;
            P().kz += K(a) * 14;
          }
        });
        fx.wave(e.x, e.z, 12, C.grey, 0.5, 0.1);
        for (let j = 0; j < 7; j++) {
          shot(e, {
            ang: e.yaw + (j - 3) * 0.24 + (i & 1) * 0.12,
            sp: 9.5,
            c: FI,
            size: 0.55,
            r: 0.36,
            life: 2.4,
          });
        }
        yield* wait(e, 0.25);
      }
      yield* wait(e, 0.6);
    },
  },
  {
    n: 'meteors',
    p: 2,
    w: 1.4,

    *f(e) {
      yield* takeoff(e);
      const q = mid();
      e.x = q[0] - 8;
      e.z = q[1] - 8;
      e.yaw = Math.PI / 4;
      e.hop = 8;
      go(e, 'fly', 12);
      snd(e, 'roar', 0.9, 0.8);
      G.ui?.bark(tr('bosses.vharok.6.vharok'), tr('bosses.vharok.6.burnDownToThe'));
      for (let i = 0; i < 20; i++) {
        const p = P();
        const a = rand(TAU);
        const d = i % 3 ? rand(1.5, 9) : 0;
        const x = p.x + p.vx * 0.4 + S(a) * d;
        const z = p.z + p.vz * 0.4 + K(a) * d;
        hazard({
          x,
          z,
          r: 2.1,
          delay: 1,
          dmg: dmgOf(e, 1.1),
          from: e,

          draw: (h, k) => {
            const y = (1 - k) * 15;
            fx.streak(h.x + y * 0.4, y + 0.8, h.z + y * 0.4, 0.9, 2.4, 0.9, 1, FI, 1.7);
          },

          fn: (h) => {
            fx.boom(h.x, h.z, 2.1, FI, 0.8);
            audio.play('boom', { x: h.x, z: h.z, v: 0.5 });
            if (chance(0.5)) flame(e, h.x, h.z, 1.4, 2.4);
          },
        });
        yield* wait(e, 0.15);
      }
      yield* wait(e, 0.6);
      e.hop = 13;
      yield* land(e);
    },
  },
  {
    n: 'crucible',
    p: 3,
    w: 1.6,

    *f(e) {
      const q = mid();
      yield* takeoff(e);
      yield* land(e, 5, q[0], q[1]);
      go(e, 'up', 9);
      snd(e, 'charge', 1, 0.5);
      const o = rand(TAU);
      const sg = chance(0.5) ? 1 : -1;
      for (let v = 0; v < 6; v++) {
        for (let i = 0; i < 3; i++) {
          const a = o + (i / 3) * TAU + v * sg * 0.62;
          hazard({
            shape: 'cone',
            x: e.x,
            z: e.z,
            r: 17,
            half: 0.36,
            ang: a,
            wait: v * 0.5,
            delay: 0.85,
            dmg: dmgOf(e, 1.1),
            from: e,

            fn: () => {
              audio.play('boom', { v: 0.5, p: 0.8 });
              fx.shake(0.3);
              for (let j = 1; j < 7; j++) {
                for (let k = 0; k < 2; k++) {
                  const b = a + rand(-0.3, 0.3);
                  const d = j * 2.5;
                  fx.burst({
                    n: 3,
                    x: e.x + S(b) * d,
                    z: e.z + K(b) * d,
                    y: 0.2,
                    c: FI,
                    sp: 2,
                    up: 10,
                    grav: 4,
                    life: 0.7,
                    kind: 0,
                    size: 0.4,
                  });
                }
              }
              fx.light(e.x + S(a) * 9, 2, e.z + K(a) * 9, FI, 12, 0.4, 4);
            },
          });
        }
      }
      yield* wait(e, 4.2);
    },
  },
];

boss('vharok', {
  name: tr('bosses.vharok.name'),
  title: tr('bosses.vharok.title'),
  place: 'foundry',
  hp: 4200,
  dmg: 14,
  sp: 3.6,
  r: 1.7,
  h: 5.4,
  scale: 1.25,
  soul: 0xff6a24,
  view: { zoom: 1.3, pitch: 0.82 },
  thud: 1.1,
  stride: 1.05,
  stepT: 0.3,
  lift: 0.6,
  pose: vhaPose,
  ai: (e) => fight(e, VHAROK),
  moves: VHAROK,

  init: (e) =>
    phases(
      e,
      [0.66, 0.33],
      [
        function* (e) {
          e.free = e.ghost = false;
          yield* roar(e, FI, tr('bosses.vharok.init.youBroughtFireTo'));
        },
        function* (e) {
          e.free = e.ghost = false;
          yield* roar(e, GO, tr('bosses.vharok.init.theFurnaceIsOpen'));
          e.dm *= 1.08;
        },
      ],
    ),

  tick: (e) => {
    const m = at(e, 'chest', 0, -0.3, 0.9);
    fx.lamp(m[0], m[1], m[2], FI, 8, 1.2 + e.phase * 0.3 + S(e.t * 11) * 0.15);
    if (chance(0.25 + e.phase * 0.1)) {
      const j = at(e, ...MOUTH);
      fx.burst({
        n: 1,
        x: j[0],
        y: j[1],
        z: j[2],
        c: FI,
        sp: 0.6,
        up: 2.5,
        grav: -1,
        life: 0.7,
        kind: 0,
        size: 0.16,
      });
    }
  },
});

// ================================================================ CINDER and RIME
const twinPose = (r, e, dt) => {
  const t = e.t;
  const m = e.moveAmt;
  r.zero();
  r.pos('hips', 0, S(t * 2.2) * 0.1, 0);
  r.set('hips', m * 0.25);
  r.set('torso', 0.05 + m * 0.1, S(t) * 0.08, 0);
  r.set('head', 0, S(t * 0.8) * 0.12, S(t * 1.1) * 0.05);
  r.set('sk', -m * 0.15, t * 0.6, 0);
  r.snap('sk');
  e.ha = (e.ha || 0) + (e.pn ? 3 : 0.6) * dt;
  r.set('halo', 0, 0, e.ha);
  r.snap('halo');
  r.set('armL', -0.3, 0, 0.6);
  r.set('armR', -0.3, 0, -0.6);
  r.set('foreL', -0.6);
  r.set('foreR', -0.6);
  r.set('legL', 0.25 + m * 0.5);
  r.set('legR', 0.4 + m * 0.6);
  switch (e.pn) {
    case 'wind':
      r.set('torso', -0.1, -0.8, 0);
      r.set('armR', -1.6, 0, -0.9);
      r.set('armL', -1.2, 0, 0.4);
      break;
    case 'hit':
      r.set('torso', 0.35, 0.9, 0);
      r.set('armR', -1.4, 0.4, 0.4);
      r.set('foreR', 0);
      r.set('armL', 0.6, 0, 0.7);
      break;
    case 'wind2':
      r.set('torso', -0.1, 0.8, 0);
      r.set('armL', -1.6, 0, 0.9);
      r.set('armR', -1.2, 0, -0.4);
      break;
    case 'hit2':
      r.set('torso', 0.35, -0.9, 0);
      r.set('armL', -1.4, -0.4, -0.4);
      r.set('foreL', 0);
      r.set('armR', 0.6, 0, -0.7);
      break;
    case 'up':
    case 'crouch':
      r.set('armL', -2.8, 0, 0.4);
      r.set('armR', -2.8, 0, -0.4);
      r.set('foreL', -0.1);
      r.set('foreR', -0.1);
      r.set('torso', -0.25);
      break;
    case 'spin':
    case 'air':
      r.set('armL', -0.2, 0, 1.5);
      r.set('armR', -0.2, 0, -1.5);
      r.set('foreL', 0);
      r.set('foreR', 0);
      break;
    case 'hand':
      r.set('armL', -2.95, 0, 0.12);
      r.set('armR', -2.95, 0, -0.12);
      r.set('foreL', 0);
      r.set('foreR', 0);
      r.set('legL', 0.1);
      r.set('legR', 0.1);
      break;
    case 'bow':
      r.set('hips', 0.2);
      r.set('torso', 0.95);
      r.set('head', 0.35);
      r.set('armL', 0.3, 0, 1.2);
      r.set('armR', -0.9, 0, 0.4);
      r.set('foreR', -1.2);
      r.set('legL', 0.9);
      r.set('legR', -0.2);
      break;
    case 'roar':
      r.set('torso', -0.5);
      r.set('head', -0.4, 0, S(t * 38) * 0.06);
      r.set('armL', -0.4, 0, 1.4);
      r.set('armR', -0.4, 0, -1.4);
      break;
    case 'kneel':
      r.set('torso', 0.7);
      r.set('head', 0.4);
      r.set('armL', -0.9, 0, -0.2);
      r.set('armR', -0.9, 0, 0.2);
      break;
    case 'point':
    case 'slam':
      r.set('torso', 0.4);
      r.set('armL', -1.5);
      r.set('armR', -1.5);
      r.set('foreL', 0);
      r.set('foreR', 0);
  }
};

const both = (e) => alive(e.twin);
const other = (e) => (e.id === 'cinder' ? IC : FI);
const mine = (e) => (e.id === 'cinder' ? FI : IC);

function* enrage(e) {
  yield* roar(
    e,
    other(e),
    e.id === 'cinder' ? tr('bosses.enrage.rimeThenIWill') : tr('bosses.enrage.cinderIHadForgotten'),
  );
}

const twinInit = (e) => {
  e.phase = 1;
  e.onDeath = () => {
    const o = e.twin;
    if (alive(o)) {
      o.phase = 2;
      o.shift = enrage;
      o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.12);
    }
  };
};

const trail = (e, c, r = 1, dur = 3) =>
  zone({ x: e.x, z: e.z, r, dur, every: 0.35, own: 1, dmg: dmgOf(e, 0.55), from: e, c });

const clock = {
  n: 'clock',
  w: 1.4,

  *f(e) {
    const q = mid();
    yield* blink(e, q[0], q[1], 0.3);
    e.yaw = aimAt(e);
    G.ui?.bark(e.def.name, tr('bosses.clock.f.mindTheHour'));
    yield* spinBeams(e, {
      n: 2,
      L: 17,
      lens: [1, 0.6],
      w: 0.6,
      t: 1.05,
      d: 4.2,
      sp: (chance(0.5) ? 1 : -1) * (both(e) ? 0.85 : 1.15),
      c: mine(e),
    });
    if (!both(e)) {
      yield* spinBeams(e, {
        n: 3,
        L: 15,
        w: 0.55,
        t: 0.8,
        d: 3,
        sp: (chance(0.5) ? 1 : -1) * 0.9,
        c: other(e),
      });
    }
  },
};

const hours = {
  n: 'hours',
  w: 1.3,

  *f(e) {
    const q = mid();
    const c = mine(e);
    go(e, 'up', 9);
    snd(e, 'bell', 0.9, 0.8);
    const o = rand(TAU);
    const V = both(e) ? 2 : 4;
    for (let w = 0; w < V; w++) {
      for (let i = 0; i < 12; i++) {
        if ((i + w) & 1) {
          lane(e, q[0], q[1], o + (i / 12) * TAU, 16, 0.75, {
            wait: w * 0.85,
            delay: 0.95,
            quiet: i > 1,
            snd: 'bell',
            step: 2.6,

            f: (x, z) => {
              fx.burst({ n: 3, x, z, y: 0.3, c, sp: 3, up: 6, life: 0.5 });
              fx.shards(x, z, 1, { r: 0.4, h: 1.6, w: 0.24, c, d: 0.5, lean: 0.2, fill: 1 });
            },
          });
        }
      }
    }
    yield* wait(e, 0.9 + V * 0.85);
  },
};

const CINDER = [
  {
    n: 'dash',
    w: 2,

    *f(e) {
      const n = both(e) ? 3 : 5;
      let z = 0;
      for (let i = 0; i < n; i++) {
        yield* rush(e, {
          t: i ? 0.36 : 0.62,
          len: 12,
          v: 25,
          w: 0.95,
          stop: 3.5,
          lead: 0.1,
          rec: 0.08,

          draw: (e) => {
            z += e.dt;
            if (z > 0.07) {
              z = 0;
              trail(e, FI, 0.95, 2.6);
            }
          },
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'cut',
    w: 1.8,
    near: 6,

    *f(e) {
      yield* approach(e, 4, 2, 1.4);
      yield* strike(e, { r: 5, half: 1.15, t: 0.5, lunge: 8, rec: 0.05 });
      yield* strike(e, {
        wind: 'wind2',
        hit: 'hit2',
        dir: -1,
        r: 5,
        half: 1.15,
        t: 0.36,
        lunge: 8,
        rec: 0.05,
      });
      yield* strike(e, {
        shape: 'circle',
        wind: 'up',
        hit: 'spin',
        r: 5.2,
        t: 0.6,
        rec: 0.6,

        fn: () => {
          for (let i = 0; i < 10; i++) shot(e, { ang: (i / 10) * TAU, sp: 7.5, c: FI, size: 0.4 });
          if (!both(e)) shockring(e.x, e.z, { r1: 11, v: 8, dmg: dmgOf(e, 0.8), from: e, c: IC });
        },
      });
    },
  },
  {
    n: 'meteor',
    w: 1.3,

    *f(e) {
      go(e, 'up', 10);
      snd(e, 'charge', 0.6, 0.7);
      yield* wait(e, 0.55);
      for (let i = 0; i < 9; i++) {
        const p = P();
        const a = rand(TAU);
        const q = i % 3 ? rand(1.5, 6) : 0;
        hazard({
          x: p.x + p.vx * 0.4 + S(a) * q,
          z: p.z + p.vz * 0.4 + K(a) * q,
          r: 2,
          delay: 0.95,
          dmg: dmgOf(e, 1.1),
          from: e,

          draw: (h, k) => {
            const y = (1 - k) * 15;
            fx.streak(h.x + y * 0.3, y + 0.8, h.z - y * 0.2, -0.8, -2.6, 0.5, 0.8, FI, 1.6);
          },

          fn: (h) => {
            fx.boom(h.x, h.z, 2, FI, 0.8);
            audio.play('boom', { x: h.x, z: h.z, v: 0.5 });
            zone({
              x: h.x,
              z: h.z,
              r: 1.3,
              dur: 2,
              every: 0.35,
              own: 1,
              dmg: dmgOf(e, 0.5),
              from: e,
              c: both(e) ? FI : IC,
            });
          },
        });
        yield* wait(e, 0.17);
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'wheel',
    w: 1.4,

    *f(e) {
      go(e, 'spin', 12);
      snd(e, 'gear', 1, 1.2);
      yield* wait(e, 0.75, (k) => {
        e.spinA = k * k * 10;
        fx.circ(e.x, e.z, 3.4, RED, 0.9, k);
      });
      let k = 0;
      let z = 0;
      const T = both(e) ? 2.6 : 3.8;
      let a = aimAt(e);
      while (k < T) {
        k += e.dt;
        z += e.dt;
        e.spinA += 22 * e.dt;
        a = angTo(a, aimAt(e), 2.1 * e.dt);
        move(e, steer(e, a), 7.2);
        fx.circ(e.x, e.z, 3.2, RED, 0.6, 1);
        fx.ring(e.x, e.z, 3.3, FI, 1.2, 0.15);
        if (z > 0.2) {
          z = 0;
          trail(e, FI, 0.9, 1.6);
          snd(e, 'swing1', 0.4, 1.3);
        }
        eachHero(() => dist(e) < 3.4 && hurtPlayer(dmgOf(e, 0.9), e));
        yield;
      }
      e.spinA = 0;
      go(e, 'kneel', 8);
      yield* wait(e, 1.2);
    },
  },
  { ...clock, if: (e) => !both(e) },
  { ...hours, if: (e) => !both(e) },
];

const RIME = [
  {
    n: 'fan',
    w: 1.8,

    *f(e) {
      for (let i = 0; i < 3; i++) {
        go(e, i % 2 ? 'wind2' : 'wind', 12);
        yield* wait(e, i ? 0.34 : 0.55, (k) => {
          turn(e, 7);
          fx.cone(e.x, e.z, 8, e.yaw, 0.7, RED, 0.45, k);
        });
        go(e, i % 2 ? 'hit2' : 'hit', 40);
        const n = both(e) ? 5 : 7;
        for (let j = 0; j < n; j++) {
          shot(e, {
            ang: e.yaw + (j - (n - 1) / 2) * 0.23 + (i % 2) * 0.11,
            sp: 11,
            c: IC,
            style: 'blade',
            size: 0.6,
            snd: 'ice',
          });
        }
      }
      yield* wait(e, 0.6);
    },
  },
  {
    n: 'spikes',
    w: 1.5,

    *f(e) {
      go(e, 'up', 10);
      yield* wait(e, 0.4);
      snd(e, 'ice', 0.8, 0.7);
      go(e, 'slam', 34);
      const p = P();
      const ice = (x, z) => fx.shards(x, z, 2, { r: 0.4, h: 1.9, w: 0.26, c: C.frost, d: 0.6, lean: 0.2 });
      for (let w = 0; w < (both(e) ? 2 : 3); w++) {
        const a = rand(TAU);
        const s = a + Math.PI / 2;
        for (let i = -2; i <= 2; i++) {
          lane(e, p.x + S(s) * i * 2.7 - S(a) * 11, p.z + K(s) * i * 2.7 - K(a) * 11, a, 22, 0.6, {
            f: ice,
            step: 3,
            quiet: i,
            snd: 'ice',
          });
        }
        yield* wait(e, 0.75);
      }
      yield* wait(e, 0.5);
    },
  },
  {
    n: 'blinkcut',
    w: 1.5,

    *f(e) {
      for (let i = 0; i < 3; i++) {
        const p = P();
        const a = p.yaw + Math.PI + rand(-1, 1);
        yield* blink(e, p.x + S(a) * 3.8, p.z + K(a) * 3.8, 0.2);
        e.yaw = aimAt(e);
        yield* strike(e, {
          r: 5,
          half: 0.85,
          t: 0.48,
          lunge: 7,
          rec: 0.12,
          fn: () => {
            if (!both(e)) trail(e, FI, 1.6, 2.4);
          },
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'orbs',
    w: 1.2,

    *f(e) {
      go(e, 'spin', 10);
      snd(e, 'charge', 0.5, 1.2);
      yield* wait(e, 0.55, (k) => fx.rune(e.x, e.z, 2.6, IC, k, 1, 3));
      for (let i = 0; i < 8; i++) {
        shot(e, {
          ang: (i / 8) * TAU,
          sp: 4.2,
          home: 0.75,
          life: 5,
          c: both(e) || i % 2 ? IC : FI,
          size: 0.52,
          snd: 'zap',
        });
        yield* wait(e, 0.08);
      }
      yield* wait(e, 0.5);
    },
  },
  {
    n: 'hourglass',
    w: 1.3,

    *f(e) {
      go(e, 'up', 9);
      G.ui?.bark(e.def.name, tr('bosses.rime.4.timeRunsIn'));
      yield* wait(e, 0.5);
      for (let v = 0; v < (both(e) ? 2 : 3); v++) {
        const p = P();
        const g = rand(TAU);
        const n = 16;
        const X = p.x;
        const Z = p.z;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          if (Math.abs(angDiff(a, g)) < 0.55) continue;
          const x = X + S(a) * 9;
          const z = Z + K(a) * 9;
          later(
            0.55,
            () =>
              alive(e) &&
              shot(e, {
                x,
                z,
                off: 0,
                ang: a + Math.PI,
                sp: 5.2,
                life: 2.6,
                c: IC,
                size: 0.46,
                wall: false,
                snd: i ? 'blip' : 'ice',
              }),
          );
          hazard({ x, z, r: 0.5, delay: 0.55, from: e, fn: () => {} });
        }
        yield* wait(e, 1.15);
      }
      yield* wait(e, 0.6);
    },
  },
  clock,
  hours,
];

const TV = { zoom: 1.12, pitch: 0.82 };
boss('cinder', {
  name: tr('bosses.cinder.name'),
  title: 'the Hour Hand',
  place: 'archive',
  hp: 2700,
  dmg: 15,
  sp: 4.6,
  r: 0.95,
  h: 4.2,
  scale: 1.6,
  soul: 0xff7a30,
  view: TV,
  pose: twinPose,
  init: twinInit,
  ai: (e) => fight(e, CINDER),
  moves: CINDER,
});
boss('rime', {
  name: tr('bosses.rime.name'),
  title: 'the Minute Hand',
  place: 'archive',
  hp: 2700,
  dmg: 15,
  sp: 4.2,
  r: 0.95,
  h: 4.2,
  scale: 1.6,
  soul: 0x8af0ff,
  view: TV,
  pose: twinPose,
  init: twinInit,

  *ai(e) {
    yield* strafe(e, 1.4, 6, 9);
    yield* fight(e, RIME);
  },

  moves: RIME,
});
void playerInside;
void leap;
void quake;
void add;
