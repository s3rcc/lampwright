// The Sunken Wood: Vesper (Drowned Chapel), Groth (Mushroom Hollow), Hesk (Briar Garden).
import { go } from '../foes/poses.js';
import { afflict } from '../afflict.js';
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { C } from '../combat/colors.js';
import { hazard } from '../combat/hazards.js';
import { eachHero, alive } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { rgb, rand, chance, clamp, hypot, angOf, TAU } from '../../core/utils.js';
import { RED, dmgOf, snd, strike, rush, shot, shockring, blink } from '../foes/attacks.js';
import { dist, aimAt, turn, move, wait, approach } from '../foes/steering.js';
import { lob } from '../foes/ordinary.js';
import {
  T,
  GO,
  PK,
  AQ,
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
  quake,
  noose,
  crash,
  spray,
  root,
  mid,
  add,
  count,
} from './kit.js';
import { FLOW, deep, burst } from './ink.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;
// ================================================================ VESPER
const ARM = ['a', 'b', 'c'];

const six = (r, f) =>
  ARM.forEach((n, i) => {
    for (const [q, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const [u, l] = f(i, s);
      r.set(n + q, ...u);
      r.set(n + 'f' + q, ...l);
    }
  });

const vesPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    r.pos('hips', 0, S(t * 1.5) * 0.16 + 0.12, 0);
    r.set('hips', m * 0.22, 0, S(t * 0.9) * 0.02);
    r.set('spine', 0.04 + S(t * 1.5) * 0.02);
    r.set('chest', 0.05, S(t * 0.7) * 0.05);
    r.set('head', 0.12, S(t * 0.6) * 0.14, S(t * 0.8) * 0.05);
    e.ha = (e.ha || 0) + (e.pn || e.phase > 1 ? 1.6 : 0.25) / 60;
    r.set('halo', 0, 0, e.ha);
    r.snap('halo');
    six(r, (i, s) => [
      [-0.35 - i * 0.22 + S(t * 1.3 - i) * 0.07, 0, s * (0.35 + i * 0.28)],
      [-1.0 + S(t * 1.6 - i * 0.8) * 0.1, 0, -s * 0.2],
    ]);
  },
  {
    wind: (r, e) => {
      r.set('chest', -0.15, -0.55);
      r.set('head', 0.1, 0.5);
      six(r, (i, s) =>
        s < 0
          ? [
              [-2.0 + i * 0.35, 0, -0.7 - i * 0.3],
              [-0.7, 0, 0],
            ]
          : [
              [-0.7, 0, 0.5 + i * 0.3],
              [-1.2, 0, 0],
            ],
      );
    },

    hit: (r) => {
      r.set('hips', 0.25);
      r.set('chest', 0.35, 0.6);
      six(r, (i, s) =>
        s < 0
          ? [
              [-1.5 + i * 0.25, 0.5, 0.25 - i * 0.2],
              [-0.1, 0, 0],
            ]
          : [
              [0.4, 0, 0.8 + i * 0.2],
              [-0.5, 0, 0],
            ],
      );
    },

    wind2: (r) => {
      r.set('chest', -0.1, 0.6);
      six(r, (i, s) =>
        s > 0
          ? [
              [-2.0 + i * 0.35, 0, 0.7 + i * 0.3],
              [-0.7, 0, 0],
            ]
          : [
              [-0.7, 0, -0.5 - i * 0.3],
              [-1.2, 0, 0],
            ],
      );
    },

    hit2: (r) => {
      r.set('hips', 0.25);
      r.set('chest', 0.35, -0.6);
      six(r, (i, s) =>
        s > 0
          ? [
              [-1.5 + i * 0.25, -0.5, -0.25 + i * 0.2],
              [-0.1, 0, 0],
            ]
          : [
              [0.4, 0, -0.8 - i * 0.2],
              [-0.5, 0, 0],
            ],
      );
    },

    up: (r, e) => {
      r.set('chest', -0.28);
      r.set('head', -0.35);
      six(r, (i, s) => [
        [-2.75 + i * 0.35 + S(e.t * 30 + i) * 0.02, 0, s * (0.35 + i * 0.42)],
        [-0.25, 0, -s * 0.15],
      ]);
    },

    slam: (r) => {
      r.pos('hips', 0, -0.75, 0);
      r.set('hips', 0.35);
      r.set('chest', 0.5);
      r.set('head', -0.4);
      six(r, (i, s) => [
        [-1.15 - i * 0.15, 0, s * (0.15 + i * 0.35)],
        [-0.1, 0, 0],
      ]);
    },

    grab: (r) => {
      r.set('hips', 0.3);
      r.set('chest', 0.3);
      six(r, (i, s) => [
        [-1.5 + i * 0.15, -s * 0.5, -s * (0.1 + i * 0.05)],
        [-0.5, 0, 0],
      ]);
    },

    pray: (r, e) => {
      r.set('head', 0.55);
      r.set('chest', 0.2);
      six(r, (i, s) =>
        i
          ? [
              [-0.5 - i * 0.2, 0, s * (0.9 + i * 0.25)],
              [-0.5, 0, 0],
            ]
          : [
              [-1.0, -s * 0.5, -s * 0.35],
              [-1.35, 0, 0],
            ],
      );
    },

    kneel: (r) => {
      r.pos('hips', 0, -1.1, 0);
      r.set('chest', 0.5);
      r.set('head', 0.6);
      six(r, (i, s) =>
        i
          ? [
              [-0.3, 0, s * 0.3],
              [-0.6, 0, 0],
            ]
          : [
              [-1.0, -s * 0.5, -s * 0.35],
              [-1.35, 0, 0],
            ],
      );
    },

    roar: (r, e) => {
      r.pos('hips', 0, 0.45, 0);
      r.set('chest', -0.45);
      r.set('head', -0.5, 0, S(e.t * 38) * 0.06);
      six(r, (i, s) => [
        [-0.9 + i * 0.55, 0, s * (1.5 - i * 0.12)],
        [-0.35, 0, S(e.t * 33 + i) * 0.05],
      ]);
    },

    spin: (r) => {
      r.set('head', -0.2);
      six(r, (i, s) => [
        [-0.3 + i * 0.3, 0, s * (1.45 - i * 0.2)],
        [0, 0, 0],
      ]);
    },

    hurt: (r) => {
      r.set('chest', -0.4);
      r.set('head', -0.5);
      six(r, (i, s) => [
        [0.3, 0, s * (0.7 + i * 0.2)],
        [-0.5, 0, 0],
      ]);
    },
  },
);

export const VESPER = [
  {
    n: 'censer',
    w: 2,
    near: 7,

    *f(e) {
      yield* approach(e, 5, 2, 1.4);
      yield* strike(e, { r: 5.8, half: 1.25, t: 0.62, lunge: 8, rec: 0.1, snd: 'heavy' });
      yield* strike(e, {
        wind: 'wind2',
        hit: 'hit2',
        dir: -1,
        r: 5.8,
        half: 1.25,
        t: 0.46,
        lunge: 8,
        rec: 0.1,
        snd: 'heavy',
      });
      if (e.phase > 1) yield* strike(e, { r: 5.8, half: 1.25, t: 0.4, lunge: 8, rec: 0.08, snd: 'heavy' });
      yield* strike(e, {
        shape: 'circle',
        wind: 'up',
        hit: 'slam',
        off: 1.8,
        r: 4.6,
        t: 0.7,
        m: 1.2,
        rec: 0.7,
        snd: 'bell',
        noSlash: 1,

        fn: (s) => {
          crash(e, s.x, s.z, 4, { c: T });
          shockring(s.x, s.z, { r0: 4, r1: 14, v: 8.5, dmg: dmgOf(e, 0.8), from: e, c: T });
        },
      });
    },
  },
  {
    n: 'candles',
    w: 1.6,

    *f(e) {
      go(e, 'up', 9);
      snd(e, 'charge', 0.6, 1.1);
      yield* wait(e, 0.6, () => turn(e));
      const n = 9 + e.phase * 3;
      for (let i = 0; i < n; i++) {
        const a = -1.2 + (i / (n - 1)) * 2.4;
        const c = at(e, 'halo', S(a) * 1.2, K(a) * 1.2, 0);
        shot(e, {
          x: c[0],
          z: c[2],
          y: 1.1,
          ang: aimAt(e) + a * 0.9,
          sp: 5,
          acc: 5,
          home: 0.9,
          life: 3.4,
          c: GO,
          size: 0.46,
          snd: 'fire',
        });
        yield* wait(e, 0.09, () => turn(e, 3));
      }
      yield* wait(e, 0.7);
    },
  },
  {
    n: 'flood',
    w: 1.5,

    *f(e) {
      go(e, 'pray', 8);
      G.ui?.bark(tr('bosses.vesper.2.vesper'), tr('bosses.vesper.2.kneelTheWaterIs'));
      yield* wait(e, 0.45);
      const q = mid();
      const a = e.yaw + (chance(0.5) ? Math.PI / 2 : 0);
      const s = a + Math.PI / 2;
      const V = e.phase > 1 ? 4 : 3;
      for (let v = 0; v < V; v++) {
        for (let i = -6; i <= 6; i++) {
          if ((i + v) & 1) {
            lane(e, q[0] + S(s) * i * 2.5 - S(a) * 15, q[1] + K(s) * i * 2.5 - K(a) * 15, a, 30, 1.15, {
              wait: v * 0.95,
              delay: 0.95,
              f: spray,
              step: 3.4,
              snd: 'water',
              quiet: Math.abs(i) > 1,
            });
          }
        }
      }
      yield* wait(e, 1);
      go(e, 'up', 6);
      yield* wait(e, V * 0.95 - 0.2);
    },
  },
  {
    n: 'embrace',
    w: 1.4,

    *f(e) {
      for (let i = 0; i < 1 + e.phase; i++) {
        const p = e.target;
        const a = p.yaw + Math.PI + rand(-0.8, 0.8);
        yield* blink(e, p.x + S(a) * 4.2, p.z + K(a) * 4.2, 0.26);
        e.yaw = aimAt(e);
        yield* strike(e, {
          r: 6,
          half: 0.75,
          t: 0.62,
          wind: 'spin',
          hit: 'grab',
          lunge: 9,
          m: 1.25,
          rec: 0.25,
          snd: 'slam',
          fn: () => fx.shake(0.4),
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'choir',
    w: 1.3,

    *f(e) {
      go(e, 'up', 7);
      snd(e, 'bell', 0.9, 0.6);
      const q = mid();
      const n = 6 + e.phase * 2;
      const o = rand(TAU);
      for (let i = 0; i < n; i++) {
        const a = o + (((i * 3) % n) / n) * TAU;
        const x = q[0] + S(a) * 14;
        const z = q[1] + K(a) * 14;
        later(0.35 + i * 0.32, () => {
          if (!alive(e)) return;
          const b = angOf(e.target.x + e.target.vx * 0.35 - x, e.target.z + e.target.vz * 0.35 - z);
          lane(e, x, z, b, 27, 0.55, {
            delay: 0.8,
            quiet: true,
            f: () => {},

            // a voice gathers in the window, then it is one note long
            draw: (h, k) => fx.show('ball', x, 2.3, z, T, 0.35 + 0.65 * k, 0, h.t, 1, deep(T)),

            fn: () => {
              fx.flare(FLOW.light, x, 2.2, z, x + S(b) * 27, 0.5, z + K(b) * 27, 0.85, T, deep(T), 0.42);
              fx.art('star', x, 2.3, z, T, 1.4, 0, deep(T));
              audio.play('beam', { x, z, v: 0.5, p: 1.2 });
            },
          });
        });
      }
      yield* wait(e, 0.7 + n * 0.32);
      yield* wait(e, 0.6);
    },
  },
  {
    n: 'toll',
    p: 2,
    w: 1.4,

    *f(e) {
      const q = mid();
      yield* blink(e, q[0], q[1], 0.35);
      let g = aimAt(e);
      for (let i = 0; i < 5; i++) {
        go(e, 'up', 12);
        yield* wait(e, i ? 0.32 : 0.6, (k) => fx.rune(e.x, e.z, 3, RED, k, 1, 3));
        go(e, 'slam', 36);
        snd(e, 'bell', 1, 0.6 + i * 0.07);
        fx.shake(0.35);
        g += rand(-0.9, 0.9);
        shockring(e.x, e.z, {
          r0: 1,
          r1: 16,
          v: 7.6,
          dmg: dmgOf(e),
          from: e,
          c: GO,
          th: 0.5,
          gap: { ang: g, half: 0.42 },
        });
        yield* wait(e, 0.3);
      }
      yield* wait(e, 1);
    },
  },
  {
    n: 'rose',
    p: 2,
    w: 1.5,

    *f(e) {
      const q = mid();
      yield* blink(e, q[0], q[1], 0.35);
      G.ui?.bark(tr('bosses.vesper.2.vesper'), tr('bosses.vesper.6.lookThroughTheWindow'));
      yield* spinBeams(e, {
        n: 6,
        L: 17,
        lens: [1, 0.62, 1, 0.62, 1, 0.62],
        w: 0.5,
        t: 1.1,
        d: 4.6,
        sp: (chance(0.5) ? 1 : -1) * 0.52,
        c: GO,
        from: ['halo'],
        wind: 'up',
        hit: 'spin',
        still: 1,
      });
    },
  },
];

boss('vesper', {
  name: tr('bosses.vesper.name'),
  title: tr('bosses.vesper.title'),
  place: 'chapel',
  hp: 3100,
  dmg: 15,
  sp: 3.4,
  r: 1.2,
  h: 6.8,
  scale: 1.25,
  soul: 0x7affe0,
  view: { zoom: 1.18, pitch: 0.8 },
  pose: vesPose,
  ai: (e) => fight(e, VESPER),
  moves: VESPER,

  init: (e) => {
    e.halo = 1;
    phases(
      e,
      [0.52],
      [
        function* (e) {
          yield* roar(e, GO, tr('bosses.vesper.init.singSingTheWater'));
          G.darkT = 0.45;
          add('husk', 2, e);
        },
      ],
    );
  },

  tick: (e) => {
    const c = at(e, 'halo');
    fx.lamp(c[0], c[1], c[2], GO, 7, 1.2);
    if (chance(0.2)) {
      fx.burst({
        n: 1,
        x: e.x,
        z: e.z,
        y: 0.4,
        rad: 1.4,
        c: AQ,
        sp: 0.4,
        up: -0.5,
        grav: 3,
        size: 0.09,
        life: 0.5,
        kind: 0,
      });
    }
  },
});

// ================================================================ GROTH
const mush = (r, e, a) =>
  ['m1', 'm2', 'm3', 'm4'].forEach((n, i) => r.set(n, S(e.t * 1.2 + i) * a, 0, K(e.t * 1.4 + i * 2) * a));

const groPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    r.pos('body', 0, S(t * 1.6) * 0.09 - 0.05, 0);
    r.set('body', S(t * 1.6) * 0.02 + S(e.walk) * 0.04 * m, 0, S(e.walk * 0.5) * 0.06 * m);
    r.set('chest', -0.04 + S(t * 1.6 - 0.5) * 0.03);
    r.set('jaw', 0.06 + Math.max(0, S(t * 0.7)) * 0.08);
    r.sc('sac', 1 + S(t * 3.2) * 0.12);
    const bl = t % 4.3 < 0.14 ? 0.35 : 1;
    r.sc('eyL', bl);
    r.sc('eyR', bl);
    mush(r, e, 0.05);
  },
  {
    wind: { $body: [0, -0.25, -0.4], body: [-0.22, -0.3, 0], chest: [-0.12, -0.2, 0], jaw: [0.1] },
    hit: { $body: [0, 0, 0.6], body: [0.2, 0.25, 0], chest: [0.12, 0.25, 0], jaw: [0.5] },
    wind2: { $body: [0, -0.25, -0.4], body: [-0.22, 0.3, 0], jaw: [0.1] },
    hit2: { $body: [0, 0, 0.6], body: [0.2, -0.25, 0], jaw: [0.5] },
    crouch: { $body: [0, -0.75, -0.2], body: [-0.1], chest: [0.15], jaw: [0] },
    air: { body: [-0.35], chest: [-0.15], jaw: [0.4] },
    slam: { $body: [0, -0.7, 0.2], body: [0.1], chest: [0.1], jaw: [0.3] },
    up: { $body: [0, 0.35, -0.3], body: [-0.5], chest: [-0.2], jaw: [0.15] },

    inhale: (r, e) => {
      r.pos('body', 0, 0.15, -0.3);
      r.set('body', -0.25);
      r.set('chest', -0.2);
      r.set('jaw', 0.75 + S(e.t * 30) * 0.04);
      r.sc('sac', 1.6);
    },

    breath: (r, e) => {
      r.pos('body', 0, -0.1, 0.5);
      r.set('body', 0.1);
      r.set('chest', 0.05, S(e.t * 25) * 0.02);
      r.set('jaw', 0.95);
      r.sc('sac', 0.75);
    },

    roar: (r, e) => {
      r.pos('body', 0, 0.3, 0);
      r.set('body', -0.35);
      r.set('chest', -0.25, 0, S(e.t * 40) * 0.03);
      r.set('jaw', 1.05);
      r.sc('sac', 1.5);
      mush(r, e, 0.25);
    },

    kneel: { $body: [0, -0.95, 0], chest: [0.12], jaw: [0], eyL: [0.6], eyR: [0.6] },
    hurt: { body: [-0.2, 0.1, 0.1], chest: [-0.2], jaw: [0.6] },

    sleep: (r, e) => {
      r.pos('body', 0, -1.0 + S(e.t * 0.9) * 0.08, 0);
      r.set('chest', 0.14);
      r.sc('eyL', 0.02);
      r.sc('eyR', 0.02);
      mush(r, e, 0.02);
    },
  },
);

const LICK = rgb(0xff4a7a);
const RAW = [0.3, 0.01, 0.06];
const spore = (x, z, r, c = PK) => {
  burst(x, z, r, c);
  audio.play('boom', { x, z, v: 0.45, p: 1.2 });
};

export const GROTH = [
  {
    n: 'hops',
    w: 2,

    *f(e) {
      const n = e.phase + 1;
      for (let i = 0; i < n; i++) {
        yield* leap(e, {
          r: 4.4,
          h: 7,
          t: 0.95,
          t0: i ? 0.22 : 0.5,
          rec: 0.18,
          m: 1.3,
          c: PK,

          fn: (e) => {
            if (i === n - 1) {
              shockring(e.x, e.z, { r0: 4, r1: 15, v: 9, dmg: dmgOf(e, 0.8), from: e, c: PK });
              if (e.phase > 1) {
                later(
                  0.4,
                  () => alive(e) && shockring(e.x, e.z, { r0: 3, r1: 15, v: 9, dmg: dmgOf(e, 0.8), from: e, c: PK }),
                );
              }
            }
          },
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'tongue',
    w: 1.8,
    far: 5,

    *f(e) {
      for (let i = 0; i < 1 + e.phase; i++) {
        yield* strike(e, {
          shape: 'line',
          wind: 'inhale',
          hit: 'breath',
          len: 15,
          w: 0.85,
          t: i ? 0.46 : 0.8,
          track: 0.75,
          m: 1.1,
          rec: 0,
          snd: 'water',
          noSlash: 1,

          fn: (s) => {
            const L = 15;
            eachHero((p) => {
              if (dist(e, p) >= L || Math.abs(Math.sin(aimAt(e, 0, p) - e.yaw)) * dist(e, p) >= 1.6) return;
              const a = aimAt(e, 0, p) + Math.PI;
              p.kx += S(a) * 20;
              p.kz += K(a) * 20;
              afflict(p, 'slow', 2, e);
            });
            fx.kick(e.yaw, 0.6);
            e.tg = 0.34;
            e.tgL = L;
          },
        });
        yield* wait(e, 0.34);
      }
      yield* wait(e, 0.5);
    },
  },
  {
    n: 'belch',
    w: 1.5,
    near: 9,

    *f(e) {
      yield* breath(e, {
        len: 10.5,
        half: 0.55,
        sweep: 0.9,
        t: 0.9,
        d: 1.8,
        c: PK,
        flow: FLOW.cloud,
        from: ['jaw', 0, 0.2, 1],
        zone: 4,
        zr: 1.4,
        aff: 'blur',
        m: 0.8,
      });
    },
  },
  {
    n: 'bite',
    w: 1.6,
    near: 6,

    *f(e) {
      yield* approach(e, 4.5, 1.6, 1.5);
      yield* strike(e, { r: 5.6, half: 1.1, t: 0.6, lunge: 10, rec: 0.1, snd: 'heavy' });
      yield* strike(e, {
        wind: 'wind2',
        hit: 'hit2',
        dir: -1,
        r: 5.6,
        half: 1.1,
        t: 0.45,
        lunge: 10,
        rec: 0.5,
        snd: 'heavy',
      });
    },
  },
  {
    n: 'pods',
    w: 1.4,

    *f(e) {
      go(e, 'crouch', 9);
      yield* wait(e, 0.5);
      go(e, 'up', 20);
      snd(e, 'throw', 0.9, 0.6);
      const n = 9 + e.phase * 3;
      for (let i = 0; i < n; i++) {
        const p = e.target;
        const a = rand(TAU);
        const d = i % 3 ? rand(2, 8) : 0;
        lob(e, p.x + S(a) * d, p.z + K(a) * d, {
          t: 0.95,
          r: 1.2,
          y: 4.5,
          arc: 6,
          m: 0.7,
          c: PK,

          fn: (h) => {
            if (G.arena.sdf(h.x, h.z) < 0) {
              hazard({
                x: h.x,
                z: h.z,
                r: 2.6,
                delay: 1.15,
                dmg: dmgOf(e),
                from: e,

                draw: (o, k) => {
                  fx.show('pod', o.x, 0, o.z, PK, 1.15, 0, k, 1, deep(PK));
                  fx.pool(o.x, o.z, 2, PK, k);
                },

                fn: (o) => spore(o.x, o.z, 2.6),
              });
            }
          },
        });
        yield* wait(e, 0.1);
      }
      yield* wait(e, 1.4);
    },
  },
  {
    n: 'quake',
    w: 1.3,

    *f(e) {
      for (let i = 0; i < e.phase; i++) {
        go(e, 'up', 8);
        yield* wait(e, 0.35);
        snd(e, 'charge', 0.5, 0.6);
        yield* wait(e, 0.35);
        go(e, 'slam', 40);
        e.rig.squash(0.78, 0.3);
        yield* quake(e, { t: 0.4, gap: 0.4, c: PK, rec: 0.1 });
      }
      yield* wait(e, 0.6);
    },
  },
  {
    n: 'swallow',
    p: 2,
    w: 1.5,

    *f(e) {
      G.ui?.bark(tr('bosses.groth.6.groth'), tr('bosses.groth.6.hungry'));
      go(e, 'inhale', 8);
      snd(e, 'charge', 1, 0.5);
      yield* wait(e, 0.5, () => turn(e));
      yield* wait(e, 2.3, (k) => {
        turn(e, 2.5);
        eachHero((p) => {
          const d = dist(e, p);
          const a = aimAt(e, 0, p) + Math.PI;
          const f = (d < 14 ? 3.4 + k * 1.4 : 1.5) * e.dt;
          if (p.dashT <= 0 && d > 2) {
            p.x += S(a) * f;
            p.z += K(a) * f;
          }
        });
        fx.cone(e.x, e.z, 6.2, e.yaw, 1.05, RED, 0.95, k);
        // the air goes in: gusts closing on the mouth
        for (let i = 0; i < 3; i++) {
          const f = (k * 3.2 + i / 3) % 1;
          const R = 13 - 10 * f;
          fx.show('shove', e.x + S(e.yaw), 0.5 + f, e.z + K(e.yaw), PK, R, e.yaw, 0.12 + 0.1 * f, 1, deep(PK));
        }
        if (chance(0.3)) {
          const w = e.yaw + rand(-0.9, 0.9);
          const q = rand(6, 13);
          fx.art('puff', e.x + S(w) * q, 0.4, e.z + K(w) * q, PK, 0.7, 0, deep(PK), chance(0.5), 0.5);
        }
      });
      yield* strike(e, {
        r: 6.4,
        half: 1.1,
        t: 0.18,
        wind: 'inhale',
        hit: 'hit',
        lunge: 12,
        m: 1.7,
        rec: 1.1,
        snd: 'slam',

        fn: (s) => {
          fx.shake(0.8);
          fx.climax(e.x, e.z, 0.5);
        },
      });
    },
  },
];

boss('groth', {
  name: tr('bosses.groth.name'),
  title: 'the Hill That Hungers',
  place: 'hollow',
  hp: 3700,
  dmg: 16,
  sp: 2.7,
  r: 2.1,
  h: 4.6,
  scale: 1.3,
  soul: 0xff8ae8,
  view: { zoom: 1.2, pitch: 0.82 },
  thud: 1.3,
  stride: 1.1,
  stepT: 0.34,
  lift: 0.7,
  pose: groPose,
  ai: (e) => fight(e, GROTH),
  moves: GROTH,

  init: (e) =>
    phases(
      e,
      [0.5],
      [
        function* (e) {
          yield* roar(e, PK, tr('bosses.groth.init.theHillIsAwake'));
          add('sporecap', 2, e);
        },
      ],
    ),

  tick: (e, dt) => {
    if (e.tg > 0) {
      e.tg -= dt;
      const k = S(clamp(e.tg / 0.34, 0, 1) * 3.14);
      const m = at(e, 'jaw', 0, 0.1, 0.9);
      const L = e.tgL * k;
      const x = e.x + S(e.yaw) * L;
      const z = e.z + K(e.yaw) * L;
      fx.ray(FLOW.flesh, m[0], m[1], m[2], x, 0.7, z, 0.62, LICK, RAW);
      fx.show('ball', x, 0.8, z, LICK, 0.95, 0, 0, 1, RAW);
    }
    if (chance(0.15)) fx.mote(e.x + rand(-2, 2), 3.5, e.z + rand(-2, 2), PK, 0.09, 2, 0.8);
  },
});

// ================================================================ HESK
const hesPose = poser(
  (r, e) => {
    const t = e.t;
    const m = e.moveAmt;
    const w = e.walk;
    r.pos('body', 0, S(t * 1.8) * 0.04 + Math.abs(S(w)) * 0.1 * m, 0);
    r.set('body', S(w * 2) * 0.03 * m);
    r.set('fore', S(w * 2 + 0.6) * 0.04 * m);
    r.set('torso', 0.1 + m * 0.12 + S(t * 1.8) * 0.02, S(t * 0.8) * 0.05);
    r.set('chest', 0.06 + S(t * 1.8 - 0.5) * 0.025);
    r.set('head', 0.05, S(t * 0.55) * 0.16, S(t * 0.7) * 0.05);
    r.set('jaw', 0.08);
    r.set('armR', -0.55, 0, -0.3);
    r.set('foreR', -0.85);
    r.set('wpn', 0.35);
    r.set('armL', 0.05, 0, 0.35);
    r.set('foreL', -0.55);
  },
  {
    wind: {
      torso: [-0.1, -0.6, 0],
      chest: [-0.05, -0.35, 0],
      head: [0.1, 0.8, 0],
      armR: [-1.9, 0, -1.0],
      foreR: [-0.9],
      wpn: [0.9],
      armL: [-0.9, 0, 0.2],
      foreL: [-0.9],
      fore: [-0.1],
    },
    hit: {
      torso: [0.35, 0.55, 0],
      chest: [0.15, 0.35, 0],
      head: [0, -0.6, 0],
      armR: [-1.35, 0.6, 0.35],
      foreR: [-0.1],
      wpn: [0],
      armL: [0.5, 0, 0.6],
      fore: [0.15],
    },
    wind2: {
      torso: [-0.05, 0.6, 0],
      chest: [0, 0.35, 0],
      head: [0.1, -0.7, 0],
      armR: [-1.5, 0.9, 0.8],
      foreR: [-0.9],
      wpn: [0.5],
      fore: [-0.05],
    },
    hit2: {
      torso: [0.3, -0.55, 0],
      chest: [0.15, -0.35, 0],
      armR: [-1.4, -0.9, -0.9],
      foreR: [-0.05],
      wpn: [0],
      fore: [0.12],
    },
    up: {
      body: [-0.35],
      $body: [0, 0.35, -0.3],
      torso: [-0.2],
      head: [-0.2],
      armR: [-2.8, 0, -0.4],
      foreR: [-0.4],
      wpn: [-0.6],
      armL: [-2.5, 0, 0.5],
      foreL: [-0.4],
    },
    slam: {
      body: [0.12],
      $body: [0, -0.3, 0.2],
      torso: [0.6],
      head: [-0.4],
      armR: [-1.0, 0, 0.1],
      foreR: [-0.05],
      wpn: [0.8],
      armL: [-1.0, 0, -0.1],
      foreL: [-0.3],
    },
    spin: {
      torso: [0.15, 0, 0],
      armR: [-1.45, 0, -1.2],
      foreR: [0],
      wpn: [0],
      armL: [-0.3, 0, 1.4],
      foreL: [0],
    },
    aimback: {
      torso: [-0.1, -0.8, 0],
      chest: [0, -0.3, 0],
      head: [0, 1.0, 0],
      armR: [-1.4, -0.4, -0.6],
      foreR: [-1.4],
      wpn: [1.5],
      armL: [-1.5, 0.3, 0],
      foreL: [-0.05],
    },
    point: {
      torso: [0.3, 0.4, 0],
      armR: [-1.55, 0.1, 0.05],
      foreR: [0],
      wpn: [0],
      armL: [0.4, 0, 0.5],
      fore: [0.12],
    },
    gallop: {
      $body: [0, -0.15, 0],
      body: [0.08],
      torso: [0.65],
      chest: [0.15],
      head: [-0.6],
      armR: [-1.35, 0, -0.15],
      foreR: [-0.05],
      wpn: [-0.1],
      armL: [0.6, 0, 0.5],
      jaw: [0.4],
    },
    crouch: { $body: [0, -0.55, -0.25], body: [-0.05], torso: [0.35], head: [-0.3], armR: [-0.4, 0, -0.6] },
    air: {
      body: [-0.45],
      torso: [-0.1],
      armR: [-2.7, 0, -0.3],
      foreR: [-0.4],
      wpn: [-0.6],
      armL: [-0.8, 0, 0.9],
    },

    rear: (r, e) => {
      r.pos('body', 0, 0.75, -0.7);
      r.set('body', -0.72);
      r.set('torso', 0.25);
      r.set('head', -0.15, 0, S(e.t * 30) * 0.03);
      r.set('jaw', 0.5);
      r.set('armR', -2.6, 0, -0.9);
      r.set('foreR', -0.3);
      r.set('wpn', -0.4);
      r.set('armL', -1.2, 0, 1.0);
      hoof(e, 1);
    },

    roar: (r, e) => {
      r.pos('body', 0, 0.6, -0.55);
      r.set('body', -0.6);
      r.set('torso', -0.1);
      r.set('chest', -0.25);
      r.set('head', -0.45, 0, S(e.t * 38) * 0.05);
      r.set('jaw', 0.75);
      r.set('armR', -1.6, 0, -1.4);
      r.set('foreR', -0.3);
      r.set('wpn', -0.5);
      r.set('armL', -0.9, 0, 1.5);
      r.set('foreL', -0.4);
      hoof(e, 1);
    },

    kneel: {
      $body: [0, -0.8, 0],
      body: [0.12],
      torso: [0.5],
      head: [0.5],
      armR: [-0.9, 0, -0.1],
      wpn: [1.4],
    },
    hurt: { torso: [-0.4, 0.2, 0], head: [-0.4], armR: [0.3, 0, -0.8], armL: [0.3, 0, 0.8] },
  },
);

/** front hooves paw the air while it rears */
function hoof(e, on) {
  const L = e.rig.legs;
  for (let i = 0; i < 2; i++) {
    L[i].free = on ? [i ? -0.55 : 0.55, 2.3 + S(e.t * 11 + i * 2.4) * 0.45, 2.25 + K(e.t * 11 + i * 2.4) * 0.3] : null;
  }
}

export const HESK = [
  {
    n: 'combo',
    w: 2,
    near: 7,

    *f(e) {
      yield* approach(e, 5, 2.2, 1.4);
      yield* strike(e, { r: 6.6, half: 1.25, t: 0.62, lunge: 9, rec: 0.1, snd: 'heavy' });
      yield* strike(e, {
        wind: 'wind2',
        hit: 'hit2',
        dir: -1,
        r: 6.6,
        half: 1.25,
        t: 0.46,
        lunge: 9,
        rec: 0.1,
        snd: 'heavy',
      });
      if (e.phase > 1) {
        yield* strike(e, {
          shape: 'circle',
          wind: 'spin',
          hit: 'spin',
          r: 6.4,
          t: 0.62,
          rec: 0.1,
          snd: 'heavy',
        });
      }
      yield* wait(e, 0.65);
    },
  },
  {
    n: 'gallop',
    w: 1.6,
    far: 6,

    *f(e) {
      const n = e.phase > 1 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        yield* rush(e, {
          t: i ? 0.44 : 0.75,
          len: 21,
          v: 26,
          w: 1.4,
          wind: 'crouch',
          run: 'gallop',
          stop: 6,
          lead: 0.12,
          rec: 0.14,
          m: 1.1,

          draw: (e) => {
            fx.lamp(e.x, 1.5, e.z, T, 6, 1.4);
            if (e.phase > 1 && chance(0.3)) {
              lob(e, e.x + rand(-2, 2), e.z + rand(-2, 2), { t: 0.7, r: 1.3, c: T, m: 0.7, art: 'serpent', size: 1 });
            }
          },
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'leap',
    w: 1.4,

    *f(e) {
      for (let i = 0; i < e.phase; i++) {
        yield* leap(e, {
          r: 4,
          h: 6.5,
          t0: 0.4,
          t: 0.9,
          c: T,
          rec: 0.35,

          fn: (e) => {
            for (let j = 0; j < e.phase; j++) {
              later(
                j * 0.4,
                () => alive(e) && shockring(e.x, e.z, { r0: 3, r1: 15, v: 9, dmg: dmgOf(e, 0.8), from: e, c: T }),
              );
            }
          },
        });
      }
      yield* wait(e, 0.6);
    },
  },
  {
    n: 'rear',
    w: 1.5,
    near: 6,

    *f(e) {
      for (let i = 0; i < 1 + e.phase; i++) {
        go(e, 'rear', 9);
        if (!i) snd(e, 'roar', 0.5, 1.4);
        const s = { x: 0, z: 0 };
        yield* wait(e, i ? 0.55 : 0.85, (k) => {
          if (k < 0.7) turn(e, 6);
          s.x = e.x + S(e.yaw) * 3;
          s.z = e.z + K(e.yaw) * 3;
          fx.circ(s.x, s.z, 3.7, RED, 0.95, k);
        });
        hoof(e, 0);
        go(e, 'slam', 40);
        crash(e, s.x, s.z, 3.7, { c: T });
        eachHero((hero) => hypot(hero.x - s.x, hero.z - s.z) < 4 && hurtHero(hero, dmgOf(e, 1.25), e));
        for (let j = -1; j < 2; j++) {
          lane(e, s.x, s.z, e.yaw + j * 0.5, 11, 0.7, { delay: 0.5, f: root, step: 1.5, m: 0.8, quiet: j });
        }
        yield* wait(e, 0.4);
      }
      yield* wait(e, 0.5);
    },
  },
  {
    n: 'roots',
    w: 1.3,

    *f(e) {
      go(e, 'up', 10);
      snd(e, 'charge', 0.6, 0.8);
      yield* wait(e, 0.5, () => turn(e));
      go(e, 'slam', 36);
      snd(e, 'slam', 0.7);
      const p = e.target;
      const a0 = aimAt(e);
      const n = e.phase > 1 ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i - (n - 1) / 2) * 0.42;
        for (let j = 1; j < 9; j++) {
          hazard({
            x: e.x + S(a) * (1 + j * 1.9),
            z: e.z + K(a) * (1 + j * 1.9),
            r: 1.05,
            wait: j * 0.07,
            delay: 0.55,
            dmg: dmgOf(e, 0.9),
            from: e,

            fn: (h) => {
              root(h.x, h.z, 1);
              if (j % 3 === 0) audio.play('hitH', { x: h.x, z: h.z, v: 0.4, p: 0.7 });
            },
          });
        }
      }
      for (let i = 0; i < 3; i++) {
        yield* wait(e, 0.35);
        spot(e, p.x, p.z, 1.7, {
          delay: 0.7,

          f: (x, z) => {
            fx.art('brier', x, 0, z, T, 1.9, rand(TAU), deep(T));
            root(x, z, 1.7);
            audio.play('slam', { x, z, v: 0.5 });
          },
        });
      }
      yield* wait(e, 0.8);
    },
  },
  {
    n: 'hunt',
    w: 1.2,
    far: 5,

    *f(e) {
      for (let i = 0; i < 2 + e.phase; i++) {
        yield* strike(e, {
          shape: 'line',
          wind: 'aimback',
          hit: 'point',
          len: 16,
          w: 0.8,
          t: i ? 0.42 : 0.68,
          track: 0.8,
          m: 1.1,
          rec: 0.12,
          snd: 'heavy',
          noSlash: 1,

          fn: (s) => {
            const x = s.x + S(s.ang) * 16;
            const z = s.z + K(s.ang) * 16;
            fx.flare(FLOW.light, s.x, 1.6, s.z, x, 0.6, z, 0.6, T, deep(T), 0.34);
            fx.art('lance', s.x, 1.2, s.z, T, 16, s.ang, deep(T));
          },
        });
      }
      yield* wait(e, 0.6);
    },
  },
  {
    n: 'garden',
    p: 2,
    w: 1.6,

    *f(e) {
      G.ui?.bark(tr('bosses.hesk.6.hesk'), tr('bosses.hesk.6.theGardenClosesAt'));
      go(e, 'up', 8);
      snd(e, 'roar', 0.7, 0.7);
      yield* wait(e, 0.8);
      noose(e, { r: 8, d: 10, c: rgb(0x9cc850) });
      for (let i = 0; i < 3; i++) {
        yield* rush(e, {
          t: 0.55,
          len: 16,
          v: 25,
          w: 1.4,
          wind: 'crouch',
          run: 'gallop',
          stop: 3.5,
          lead: 0.1,
          rec: 0.3,
        });
      }
    },
  },
  {
    n: 'spiral',
    p: 2,
    w: 1.4,

    *f(e) {
      const q = mid();
      yield* leap(e, { x: q[0], z: q[1], r: 3.4, t: 0.7, t0: 0.3, c: T, rec: 0.1 });
      go(e, 'spin');
      snd(e, 'charge', 0.8, 0.8);
      yield* wait(e, 0.6, (k) => fx.rune(e.x, e.z, 3, RED, k, 1, 4));
      let a = rand(TAU);
      e.noWalk = true;
      for (let i = 0; i < 46; i++) {
        a += 0.235;
        e.spinA = a;
        for (let j = 0; j < 3; j++) {
          shot(e, {
            ang: a + (j * TAU) / 3,
            sp: 6.4,
            c: T,
            size: 0.42,
            life: 3,
            snd: i % 2 ? 'arrow' : 'blip',
          });
        }
        yield* wait(e, 0.065);
      }
      e.noWalk = false;
      e.spinA = 0;
      yield* wait(e, 1.1);
    },
  },
];

boss('hesk', {
  name: tr('bosses.hesk.name'),
  title: 'the Drowned Huntsman',
  place: 'briar',
  hp: 4300,
  dmg: 15,
  sp: 3.8,
  r: 1.35,
  h: 5.6,
  scale: 1.15,
  soul: 0x4dffcf,
  view: { zoom: 1.18, pitch: 0.82 },
  thud: 0.8,
  stride: 1.3,
  stepT: 0.26,
  lift: 0.6,

  pose: (r, e, dt) => {
    if (e.pn !== 'rear' && e.pn !== 'roar') hoof(e, 0);
    hesPose(r, e, dt);
  },

  ai: (e) => fight(e, HESK),
  moves: HESK,

  init: (e) =>
    phases(
      e,
      [0.52],
      [
        function* (e) {
          yield* roar(e, T, tr('bosses.hesk.init.theWoodRemembersIts'));
          add('wisp', 3, e);
        },
      ],
    ),
});
void move;
void C;
void count;
