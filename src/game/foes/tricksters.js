// Fifteen foes that change how you see, move or fight, and one that only wants your money.
// Grammar: what it does to you is in its silhouette, its colour, and a mark on the floor before it lands.
import { go } from './poses.js';
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { FLOW } from '../../render/flow.js';
import { C } from '../combat/colors.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero } from '../combat/space.js';
import { hurtHero } from '../combat/blows.js';
import { shoot } from '../combat/projectiles.js';
import { rgb, rand, chance, hypot, angOf, angDiff, clamp, TAU } from '../../core/utils.js';
import { DEF } from './registry.js';
import { RED, dmgOf, snd, token, done, strike, rush, shot, shockring, blink } from './attacks.js';
import { dist, aimAt, turn, fwd, move, steer, wait, approach, strafe } from './steering.js';
import { D, lob } from './ordinary.js';
import { afflict } from '../afflict.js';
import { dropGold } from '../setpieces.js';
import { tr } from '../../lang/index.js';

const like = (id) => (r, e, dt) => DEF[id].pose(r, e, dt);

/** a patch of ground that afflicts whoever stands in it */
const puddle = (x, z, r, dur, id, t, c, kind = 0) =>
  zone({
    x,
    z,
    r,
    dur,
    every: 0.3,
    own: 1,
    c,

    tick: (q) => {
      eachHero((hero) => hero.dashT <= 0 && hypot(hero.x - q.x, hero.z - q.z) < q.r && afflict(hero, id, t));
    },

    draw: (q, k, a) => {
      fx.circ(x, z, r, c, 0.4 * a, 1);
      fx.pool(x, z, r * 1.3, c, 0.4 * a);
      if (chance(0.25 * a)) {
        fx.burst({
          n: 1,
          x,
          z,
          y: 0.3,
          rad: r * 0.9,
          c,
          kind: kind ? 2 : 0,
          size: kind ? 0.7 : 0.16,
          sp: 0.4,
          up: 0.9,
          grav: -0.3,
          life: 1.1,
          a: 0.5,
        });
      }
    },
  });

// ================================================================ SUNKEN WOOD
D('mireling', {
  name: tr('foes.mireling.name'),
  realm: 'wood',
  rank: 1,
  hp: 62,
  dmg: 6,
  sp: 3.4,
  h: 1.0,
  r: 0.42,
  scale: 1.15,
  cost: 1,
  soul: 0xc89a5a,
  tint: 0xd8b088,
  note: tr('foes.mireling.note'),
  pose: like('thornling'),

  *ai(e) {
    yield* strafe(e, rand(0.6, 1.4), 4.5, 7.5);
    yield* token(e, 4.5, 7.5);
    yield* wait(e, 0.45, (k) => {
      turn(e);
      e.fuse = k * 0.5;
    });
    e.fuse = 0;
    e.rig.squash(0.75);
    const p = e.target;
    lob(e, p.x + p.vx * 0.3, p.z + p.vz * 0.3, {
      t: 0.85,
      r: 1.7,
      y: 0.7,
      c: rgb(0xc89a5a),
      fn: (h) => puddle(h.x, h.z, 1.8, 4, 'slow', 1.2, rgb(0xa8743a)),
    });
    yield* wait(e, 0.4);
    done(e);
    yield* strafe(e, rand(1.2, 2), 4, 8);
  },
});
D('hazecap', {
  name: tr('foes.hazecap.name'),
  realm: 'wood',
  rank: 2,
  from: 2,
  hp: 118,
  dmg: 7,
  sp: 2.6,
  cost: 1.9,
  h: 1.75,
  r: 0.6,
  scale: 1.25,
  soul: 0xff9ae0,
  tint: 0xd0b0ff,
  aff: ['blur', 3.5],
  note: tr('foes.hazecap.note'),
  pose: like('sporecap'),

  *ai(e) {
    yield* approach(e, 4.6, 3);
    yield* token(e, 4, 7);
    go(e, 'wind', 7);
    snd(e, 'charge', 0.35, 0.8);
    yield* wait(e, 0.75, (k) => {
      if (k < 0.7) turn(e, 5);
      fx.cone(e.x, e.z, 5.4, e.yaw, 0.55, RED, 0.9, k);
    });
    go(e, 'hit', 40);
    e.rig.squash(0.78);
    snd(e, 'dash', 0.6, 0.6);
    const c = rgb(0xff9ae0);
    const a0 = e.yaw;
    for (let i = 0; i < 26; i++) {
      fx.burst({
        n: 1,
        x: e.x,
        z: e.z,
        y: 0.9,
        ang: a0,
        spread: 0.55,
        sp: rand(4, 15),
        up: 0.6,
        c,
        kind: 2,
        size: 0.9,
        life: 1,
        grav: -0.3,
        a: 0.55,
        drag: 2,
      });
    }
    eachHero(
      (hero) => dist(e, hero) < 5.6 && Math.abs(angDiff(a0, aimAt(e, 0, hero))) < 0.6 && hurtHero(hero, dmgOf(e), e),
    );
    for (const d of [2.2, 4.2]) {
      const q = { x: e.x + Math.sin(a0) * d, z: e.z + Math.cos(a0) * d };
      if (G.arena.free(q.x, q.z, 0.4)) puddle(q.x, q.z, 1.5, 3, 'blur', 2.5, c, 1);
    }
    yield* wait(e, 0.7);
    done(e);
    yield* strafe(e, rand(1, 1.8), 4, 8);
  },
});
D('snuffer', {
  name: tr('foes.snuffer.name'),
  realm: 'wood',
  rank: 2,
  from: 3,
  hp: 96,
  dmg: 9,
  sp: 4.6,
  h: 2.1,
  r: 0.45,
  mass: 0.8,
  cost: 1.9,
  fly: true,
  scale: 1.12,
  soul: 0xb8a0ff,
  tint: 0x9a8ac8,
  aff: ['gloom', 4.5],
  note: tr('foes.snuffer.note'),
  pose: like('wisp'),

  *ai(e) {
    yield* strafe(e, rand(0.6, 1.3), 5, 8);
    yield* token(e, 5, 8);
    const p = e.target;
    if (dist(e) > 4 || chance(0.4)) {
      const a = p.yaw + Math.PI + rand(-1, 1);
      yield* blink(e, p.x + Math.sin(a) * 1.9, p.z + Math.cos(a) * 1.9, 0.25);
    }
    go(e, 'wind');
    snd(e, 'hex', 0.5, 0.7);
    yield* wait(e, 0.72, (k) => {
      fx.circ(e.x, e.z, 2.7, RED, 0.95, k);
      fx.rune(e.x, e.z, 2.7 * (1.4 - k * 0.4), rgb(0x9a7ad8), k, 1, -4);
    });
    go(e, 'hit', 36);
    eachHero((hero) => dist(e, hero) < 2.9 && hurtHero(hero, dmgOf(e), e));
    fx.wave(e.x, e.z, 2.9, rgb(0x9a7ad8), 0.35, 0.3);
    fx.px('dark', e.x, 0.1, e.z, rgb(0x9a7ad8), fx.fit('dark', 2.9));
    snd(e, 'shatter', 0.4, 0.6);
    yield* wait(e, 0.6);
    done(e);
    yield* strafe(e, rand(1, 1.8), 5.5, 9);
  },
});
D('lullaby', {
  name: tr('foes.lullaby.name'),
  realm: 'wood',
  rank: 2,
  from: 3,
  hp: 90,
  dmg: 6,
  sp: 3.4,
  h: 2.1,
  r: 0.45,
  mass: 0.7,
  cost: 2,
  fly: true,
  soul: 0xffa6d8,
  tint: 0xffc0dc,
  aff: ['dizzy', 3],
  note: tr('foes.lullaby.note'),
  pose: like('moth'),

  *ai(e) {
    yield* strafe(e, rand(0.8, 1.5), 6, 9.5);
    yield* token(e, 6, 9.5);
    go(e, 'wind');
    snd(e, 'bell', 0.35, 1.9);
    yield* wait(e, 0.6, (k) => {
      turn(e);
      fx.rune(e.x, e.z, 1.5, rgb(0xffa6d8), k, 1, 3);
    });
    const s = chance(0.5) ? 1 : -1;
    for (let i = 0; i < 12; i++) {
      shot(e, {
        ang: e.yaw + s * i * 0.52,
        sp: 4.6,
        turn: s * 0.35,
        life: 3.2,
        c: rgb(0xff9ad8),
        size: 0.4,
        snd: 'blip',
        p: 1 + i * 0.06,
      });
      if (i % 4 === 1) {
        shot(e, {
          ang: aimAt(e),
          sp: 6,
          home: 0.5,
          life: 2.6,
          c: rgb(0xffe08a),
          size: 0.45,
          snd: 'blip',
          p: 1.6,
        });
      }
      yield* wait(e, 0.1);
    }
    done(e);
    go(e, null);
    yield* strafe(e, rand(1.4, 2.2), 6, 9.5);
  },
});
D('rootsnare', {
  name: tr('foes.rootsnare.name'),
  realm: 'wood',
  rank: 3,
  hp: 300,
  dmg: 15,
  sp: 2.3,
  mass: 3.2,
  r: 0.85,
  h: 2.6,
  armor: 60,
  cost: 3.4,
  soul: 0xb8f060,
  tint: 0xc0e098,
  note: tr('foes.rootsnare.note'),
  pose: like('brute'),

  *ai(e) {
    yield* approach(e, 6, 3);
    yield* token(e, 4, 7);
    const g = rgb(0xa0e050);
    if (dist(e) > 3.4 || chance(0.5)) {
      go(e, 'up');
      yield* wait(e, 0.5, () => turn(e));
      go(e, 'slam', 34);
      snd(e, 'slam', 0.7, 0.8);
      fx.shake(0.3);
      const a0 = e.yaw;
      const x0 = e.x;
      const z0 = e.z;
      for (const o of e.elite ? [-0.6, -0.2, 0.2, 0.6] : [-0.38, 0, 0.38]) {
        for (let i = 0; i < 6; i++) {
          const d = 1.6 + i * 1.55;
          const x = x0 + Math.sin(a0 + o) * d;
          const z = z0 + Math.cos(a0 + o) * d;
          if (G.arena.sdf(x, z) > -0.4) break;
          hazard({
            x,
            z,
            r: 0.95,
            wait: i * 0.09,
            delay: 0.55,
            from: e,
            c: RED,

            fn: () => {
              fx.shards(x, z, 5, { r: 0.45, h: 1.5, w: 0.15, c: g, d: 0.9, lean: 0.3 });
              if (!i) snd(e, 'shatter', 0.4, 0.8);
              eachHero(
                (hero) =>
                  hypot(hero.x - x, hero.z - z) < 1.2 &&
                  hurtHero(hero, dmgOf(e, 0.55), e) &&
                  afflict(hero, 'root', 1.8),
              );
            },
          });
        }
      }
      yield* wait(e, 1.2);
    } else {
      yield* strike(e, { r: 3.6, half: 1.3, t: 0.65, lunge: 5, rec: 0.2, snd: 'heavy' });
      yield* strike(e, {
        shape: 'circle',
        wind: 'up',
        hit: 'slam',
        off: 1.8,
        r: 2.3,
        t: 0.6,
        m: 1.2,
        rec: 0.9,
        snd: 'slam',
      });
    }
    done(e);
    yield* strafe(e, rand(0.6, 1.2), 3, 6);
  },
});
// ================================================================ BRASS NECROPOLIS
D('razorcog', {
  name: tr('foes.razorcog.name'),
  realm: 'brass',
  rank: 1,
  hp: 70,
  dmg: 8,
  sp: 5.4,
  r: 0.5,
  h: 1.5,
  mass: 1,
  cost: 1,
  soul: 0xff4a4a,
  tint: 0xffb0a8,
  aff: ['bleed', 3],
  note: tr('foes.razorcog.note'),
  pose: like('cogwheel'),

  *ai(e) {
    yield* strafe(e, rand(0.4, 1), 4, 7);
    yield* token(e, 4, 7);
    for (let i = 0; i < (e.elite ? 3 : 2); i++) {
      yield* rush(e, {
        t: i ? 0.34 : 0.5,
        len: 6.5,
        v: 17,
        w: 0.55,
        stop: 2,
        wall: 0.8,
        rec: 0.12,
        snd: 'gear',
        draw: (q) => fx.burst({ n: 1, x: q.x, z: q.z, y: 0.2, c: C.gold, sp: 4, up: 3, life: 0.3 }),
      });
    }
    yield* wait(e, 0.5);
    done(e);
    yield* strafe(e, rand(0.7, 1.4), 4, 7);
  },
});
D('sootpriest', {
  name: tr('foes.sootpriest.name'),
  realm: 'brass',
  rank: 2,
  hp: 128,
  dmg: 9,
  sp: 2.7,
  r: 0.5,
  h: 2.3,
  cost: 2.1,
  soul: 0x8a7a9a,
  tint: 0x8a7a88,
  aff: ['gloom', 4.5],
  note: tr('foes.sootpriest.note'),
  pose: like('priest'),

  *ai(e) {
    yield* strafe(e, rand(0.7, 1.4), 6, 9.5);
    if (dist(e) < 3.6) {
      const q = G.arena.randomPoint(1, e.target, 7);
      yield* blink(e, q.x, q.z);
    }
    yield* token(e, 6, 9.5);
    go(e, 'up');
    yield* wait(e, 0.55, () => turn(e));
    go(e, 'slam', 34);
    const p = e.target;
    const n = e.elite ? 5 : 3;
    const k = rgb(0x4a4058);
    for (let i = 0; i < n; i++) {
      const a = rand(TAU);
      const q = i ? rand(1.4, 3.4) : 0;
      lob(e, p.x + p.vx * 0.4 + Math.sin(a) * q, p.z + p.vz * 0.4 + Math.cos(a) * q, {
        t: 0.9 + i * 0.16,
        r: 1.9,
        y: 1.8,
        c: rgb(0xb08ad0),

        fn: (h) =>
          fx.burst({
            n: 12,
            x: h.x,
            z: h.z,
            y: 0.6,
            rad: 1.4,
            c: k,
            kind: 2,
            size: 1.1,
            sp: 1,
            up: 1.4,
            grav: -0.4,
            life: 1.6,
            a: 0.8,
            add: 0,
          }),
      });
    }
    yield* wait(e, 0.7);
    done(e);
    yield* strafe(e, rand(1.2, 2), 6, 9.5);
  },
});
D('scalder', {
  name: tr('foes.scalder.name'),
  realm: 'brass',
  rank: 2,
  from: 2,
  hp: 155,
  dmg: 8,
  sp: 1,
  fixed: true,
  mass: 9,
  r: 0.8,
  h: 1.75,
  cost: 2,
  soul: 0xffe0c0,
  tint: 0xfff0e4,
  aff: ['scald', 3],
  note: tr('foes.scalder.note'),
  pose: like('bombard'),

  *ai(e) {
    yield* wait(e, rand(0.6, 1.4), () => turn(e, 2.2));
    while (G.atk >= (G.maxAtk || 4) + 1) {
      turn(e, 2.2);
      yield;
    }
    e.tok = true;
    const L = 7.2;
    const H = 0.32;
    snd(e, 'charge', 0.4, 0.7);
    yield* wait(e, 0.9, (k) => {
      if (k < 0.75) turn(e, 3);
      fx.cone(e.x, e.z, L, e.yaw, H, RED, 0.9, k);
    });
    go(e, 'hit');
    let t = 0;
    const s = Math.sign(angDiff(e.yaw, aimAt(e))) || 1;
    while (t < 1.7) {
      t += e.dt;
      e.yaw += clamp(angDiff(e.yaw, aimAt(e)), -0.75 * e.dt, 0.75 * e.dt) + s * 0.02 * e.dt;
      if (chance(0.5)) snd(e, 'step', 0.3, 0.5);
      fx.cone(e.x, e.z, L, e.yaw, H, RED, 0.55, 1);
      for (let i = 0; i < 3; i++) {
        fx.burst({
          n: 1,
          x: e.x + Math.sin(e.yaw) * 1.3,
          z: e.z + Math.cos(e.yaw) * 1.3,
          y: 0.9,
          ang: e.yaw,
          spread: H * 0.9,
          sp: rand(9, 16),
          up: 0.8,
          drag: 1.6,
          grav: -0.5,
          c: [0.75, 0.68, 0.62],
          kind: 2,
          size: 0.8,
          life: 0.6,
          a: 0.5,
        });
      }
      eachHero(
        (hero) =>
          dist(e, hero) < L &&
          Math.abs(angDiff(e.yaw, aimAt(e, 0, hero))) < H + 0.05 &&
          G.arena.sees(e.x, e.z, hero.x, hero.z, Math.max(e.gy || 0, hero.gy || 0) + 0.6) &&
          hurtHero(hero, dmgOf(e), e),
      );
      yield;
    }
    go(e, null);
    done(e);
    yield* wait(e, rand(1.3, 2), () => turn(e, 2));
  },
});
D('bellwarden', {
  name: tr('foes.bellwarden.name'),
  realm: 'brass',
  rank: 3,
  hp: 290,
  dmg: 14,
  sp: 2.5,
  mass: 2.8,
  r: 0.7,
  h: 2.6,
  scale: 1.2,
  armor: 60,
  guard: true,
  cost: 3.2,
  soul: 0xffd060,
  tint: 0xffe8c0,
  aff: ['hush', 4],
  note: tr('foes.bellwarden.note'),
  pose: like('sentinel'),

  *ai(e) {
    yield* approach(e, 5, 3);
    yield* token(e, 3.5, 6);
    e.guard = false;
    if (chance(0.6) || dist(e) > 4.5) {
      const n = e.elite ? 3 : 2;
      for (let i = 0; i < n; i++) {
        go(e, 'up', 9);
        yield* wait(e, i ? 0.45 : 0.8, (k) => fx.circ(e.x, e.z, 1.7, RED, 0.95, k));
        go(e, 'slam', 36);
        snd(e, 'bell', 0.9, 0.62 + i * 0.12);
        fx.shake(0.35);
        fx.climax(e.x, e.z, 0.4);
        shockring(e.x, e.z, { r1: 10, v: 7 + i * 1.2, dmg: dmgOf(e, 0.75), from: e, c: C.gold });
      }
      yield* wait(e, 0.9);
    } else {
      yield* strike(e, { r: 3.4, half: 1.1, t: 0.55, lunge: 6, rec: 0.12, snd: 'heavy' });
      yield* strike(e, {
        wind: 'wind2',
        hit: 'hit2',
        r: 3.4,
        half: 1.1,
        t: 0.45,
        lunge: 6,
        dir: -1,
        rec: 0.7,
        snd: 'heavy',
      });
    }
    done(e);
    e.guard = true;
    yield* strafe(e, rand(1, 1.8), 3.5, 6);
  },
});
D('executioner', {
  name: tr('foes.executioner.name'),
  realm: 'brass',
  rank: 3,
  hp: 235,
  dmg: 16,
  sp: 4.4,
  r: 0.55,
  h: 2.4,
  scale: 1.2,
  mass: 1.6,
  cost: 3,
  soul: 0xff3a50,
  tint: 0xff9a98,
  aff: ['marked', 4],
  note: tr('foes.executioner.note'),
  pose: like('duelist'),

  *ai(e) {
    yield* strafe(e, rand(0.6, 1.2), 5, 8);
    yield* token(e, 5, 8);
    const p = e.target;
    go(e, 'point');
    snd(e, 'charge', 0.45, 1.2);
    yield* wait(e, 0.8, (k) => {
      turn(e, 9);
      fx.beam(e.x, 1.5, e.z, p.x, 1, p.z, 0.05 + k * 0.08, RED, 1);
      fx.rune(p.x, p.z, 1.6 - k * 0.5, RED, k, 1, 5);
    });
    if (G.arena.sees(e.x, e.z, p.x, p.z, (e.gy || 0) + 0.6)) afflict(e.target, 'marked', 4);
    const a = p.yaw + (chance(0.5) ? 1.2 : -1.2);
    yield* blink(e, p.x + Math.sin(a) * 3, p.z + Math.cos(a) * 3, 0.2);
    e.yaw = aimAt(e);
    yield* strike(e, {
      shape: 'line',
      wind: 'up',
      hit: 'slam',
      len: 5.2,
      w: 0.75,
      t: 0.62,
      track: 0.55,
      lunge: 8,
      m: 1.25,
      rec: 0.15,
      snd: 'slam',
    });
    if (dist(e) < 4) yield* strike(e, { r: 3.6, half: 1.4, t: 0.42, lunge: 6, rec: 0.1, snd: 'heavy' });
    yield* wait(e, 0.85);
    done(e);
    yield* strafe(e, rand(0.8, 1.4), 5, 8);
  },
});
// ================================================================ TIDAL ABYSS
D('inkling', {
  name: tr('foes.inkling.name'),
  realm: 'abyss',
  rank: 1,
  hp: 88,
  dmg: 8,
  sp: 3.6,
  h: 2.0,
  r: 0.45,
  scale: 0.85,
  mass: 0.8,
  cost: 1.1,
  fly: true,
  soul: 0x8a6aff,
  tint: 0xa898d8,
  aff: ['blur', 3],
  note: tr('foes.inkling.note'),
  pose: like('jelly'),

  *ai(e) {
    yield* strafe(e, rand(0.5, 1.2), 4.5, 8);
    yield* token(e, 4.5, 8);
    snd(e, 'charge', 0.3, 1.4);
    yield* wait(e, 0.5, (k) => {
      turn(e, 7);
      e.fuse = k * 0.6;
      fx.line(e.x, e.z, e.yaw, 8, 0.4, RED, 0.7, k);
    });
    e.fuse = 0;
    e.rig.squash(0.7);
    for (const o of e.elite ? [-0.3, -0.1, 0.1, 0.3] : [-0.14, 0.14]) {
      shot(e, { ang: e.yaw + o, sp: 10.5, size: 0.5, r: 0.32, c: rgb(0x7a4ae0), snd: 'water', p: 1.4 });
    }
    e.kx -= Math.sin(e.yaw) * 9;
    e.kz -= Math.cos(e.yaw) * 9;
    yield* wait(e, 0.4);
    done(e);
    yield* strafe(e, rand(1, 1.8), 5, 8.5);
  },
});
D('frostlancer', {
  name: tr('foes.frostlancer.name'),
  realm: 'abyss',
  rank: 2,
  hp: 142,
  dmg: 11,
  sp: 3.1,
  r: 0.55,
  h: 1.85,
  mass: 1.4,
  cost: 2,
  soul: 0xa0f0ff,
  tint: 0xb8e8ff,
  aff: ['chill', 3.5],
  note: tr('foes.frostlancer.note'),
  pose: like('harpooner'),

  *ai(e) {
    yield* strafe(e, rand(0.6, 1.2), 5.5, 8.5);
    yield* token(e, 5.5, 8.5);
    const p = e.target;
    go(e, 'aimback', 9);
    yield* wait(e, 0.5, () => turn(e, 6));
    go(e, 'point', 40);
    const vx = p.vx;
    const vz = p.vz;
    const c = rgb(0xa0f0ff);
    for (let i = 0; i < (e.elite ? 5 : 4); i++) {
      const x = p.x + vx * i * 0.16 + rand(-0.4, 0.4);
      const z = p.z + vz * i * 0.16 + rand(-0.4, 0.4);
      hazard({
        x,
        z,
        r: 1.3,
        wait: i * 0.17,
        delay: 0.62,
        from: e,
        dmg: dmgOf(e, 0.85),
        c: RED,
        draw: (o, k) => fx.streak(x, 0.6 + (1 - k) * 9, z, 0, 1.3, 0, 0.32, c, 1.4, 8),

        fn: () => {
          fx.shards(x, z, 6, { r: 0.6, h: 1.4, w: 0.2, c, d: 0.7, lean: 0.4 });
          fx.px('snow', x, 0.1, z, C.frost, 0.034);
          snd(e, 'ice', 0.4, 1.2);
        },
      });
    }
    yield* wait(e, 1.1);
    done(e);
    yield* strafe(e, rand(0.9, 1.6), 5.5, 8.5);
  },
});
D('siren', {
  name: tr('foes.siren.name'),
  realm: 'abyss',
  rank: 2,
  from: 3,
  hp: 136,
  dmg: 9,
  sp: 3,
  h: 2.2,
  r: 0.45,
  cost: 2.1,
  fly: true,
  soul: 0xffa6d8,
  tint: 0xffd8f0,
  aff: ['dizzy', 3],
  note: tr('foes.siren.note'),
  pose: like('eelcaster'),

  *ai(e) {
    yield* strafe(e, rand(0.7, 1.4), 6, 9);
    yield* token(e, 6, 9);
    go(e, 'up');
    snd(e, 'bell', 0.4, 1.6);
    const c = rgb(0xffa6d8);
    yield* wait(e, 0.55, (k) => {
      turn(e);
      fx.rune(e.x, e.z, 2, c, k, 1, 2);
    });
    let t = 0;
    const R = 9;
    while (t < 2.2) {
      t += e.dt;
      turn(e);
      for (let i = 0; i < 3; i++) {
        const q = 1 - ((t * 0.9 + i / 3) % 1);
        fx.ring(e.x, e.z, R * q, c, 0.7 * (1 - q) + 0.15, 0.05 / Math.max(0.15, q));
      }
      fx.circ(e.x, e.z, 2.4, RED, 0.8, t / 2.2);
      eachHero((p) => {
        const a = aimAt(e, 0, p) + Math.PI;
        if (dist(e, p) < R && p.dashT <= 0) {
          p.x += Math.sin(a) * 3.1 * e.dt;
          p.z += Math.cos(a) * 3.1 * e.dt;
        }
      });
      yield;
    }
    go(e, 'hit', 34);
    snd(e, 'zap', 0.7, 0.8);
    fx.wave(e.x, e.z, 2.6, c, 0.3, 0.3);
    fx.boom(e.x, e.z, 2.2, c, 0.5);
    eachHero((hero) => dist(e, hero) < 2.7 && hurtHero(hero, dmgOf(e, 1.4), e));
    yield* wait(e, 0.8);
    done(e);
    yield* strafe(e, rand(1.2, 2), 6, 9);
  },
});
D('urchin', {
  name: tr('foes.urchin.name'),
  realm: 'abyss',
  rank: 2,
  hp: 175,
  dmg: 10,
  sp: 3.8,
  h: 1.6,
  r: 0.75,
  mass: 2,
  cost: 2,
  soul: 0xff9ae8,
  tint: 0xe8c8ff,
  aff: ['bleed', 3.5],
  note: tr('foes.urchin.note'),
  pose: like('crab'),

  *ai(e) {
    yield* approach(e, 5, 2.5);
    yield* token(e, 3.5, 6.5);
    for (let k = 0; k < 2; k++) {
      go(e, 'wind');
      snd(e, 'charge', 0.4, 1.5);
      yield* wait(e, k ? 0.5 : 0.75, (q) => {
        fx.circ(e.x, e.z, 1.7, RED, 0.95, q);
        e.rig.scale = e.scale * (1 + q * 0.08);
      });
      e.rig.scale = e.scale;
      go(e, 'hit', 40);
      e.rig.squash(0.75);
      const n = e.elite ? 14 : 10;
      for (let i = 0; i < n; i++) {
        shot(e, {
          ang: e.yaw + ((i + k * 0.5) / n) * TAU,
          sp: 8.5,
          style: 'blade',
          size: 0.42,
          life: 1.3,
          c: rgb(0xffa0e8),
          snd: 'throw',
          m: 0.8,
        });
      }
    }
    yield* wait(e, 0.8);
    done(e);
    yield* strafe(e, rand(0.9, 1.6), 4, 7);
  },
});
D('blindeye', {
  name: tr('foes.blindeye.name'),
  realm: 'abyss',
  rank: 3,
  hp: 270,
  dmg: 13,
  sp: 2.1,
  h: 2.5,
  r: 0.65,
  scale: 1.25,
  mass: 2.2,
  armor: 40,
  cost: 3.2,
  fly: true,
  soul: 0xb8a0ff,
  tint: 0xd8d0f0,
  aff: ['gloom', 3],
  note: tr('foes.blindeye.note'),
  pose: like('watcher'),

  *ai(e) {
    yield* strafe(e, rand(0.7, 1.4), 5, 8.5);
    yield* token(e, 5, 8.5);
    const c = rgb(0x9a7aff);
    if (chance(0.5)) {
      go(e, 'wind');
      yield* wait(e, 0.7, (k) => {
        turn(e);
        fx.orb(e.x, 1.7, e.z, k * 1.1, c, 1.1);
      });
      go(e, 'hit');
      for (let i = 0; i < 6; i++) {
        shot(e, {
          ang: e.yaw + (i - 2.5) * 0.42,
          sp: 5.4,
          home: 1.15,
          life: 4,
          size: 0.5,
          c,
          snd: 'hex',
          p: 1 + i * 0.05,
        });
        yield* wait(e, 0.1);
      }
      yield* wait(e, 0.6);
    } else {
      go(e, 'wind');
      snd(e, 'charge', 0.5, 0.6);
      const w = chance(0.5) ? 1 : -1;
      let a = aimAt(e) + 0.785;
      yield* wait(e, 0.9, (k) => {
        for (let i = 0; i < 4; i++) fx.line(e.x, e.z, a + (i * TAU) / 4, 10, 0.3, RED, 0.85, k);
      });
      go(e, 'hit');
      snd(e, 'beam', 0.6, 0.7);
      let t = 0;
      while (t < 2.4) {
        t += e.dt;
        a += w * 0.62 * e.dt;
        e.yaw = a;
        for (let i = 0; i < 4; i++) {
          const q = a + (i * TAU) / 4;
          const sx = Math.sin(q);
          const sz = Math.cos(q);
          const h = fx.H(e.x, e.z);
          fx.ray(FLOW.light, e.x + sx * 0.7, 1.1 + h, e.z + sz * 0.7, e.x + sx * 10, 0.6 + h, e.z + sz * 10, 0.32, c);
          fx.line(e.x, e.z, q, 10, 0.32, RED, 0.6, 1);
          eachHero((hero) => {
            const dx = hero.x - e.x;
            const dz = hero.z - e.z;
            const f = dx * sx + dz * sz;
            return f > 0.5 && f < 10 && Math.abs(dx * sz - dz * sx) < 0.5 && hurtHero(hero, dmgOf(e, 0.8), e);
          });
        }
        yield;
      }
      yield* wait(e, 0.8);
    }
    done(e);
    yield* strafe(e, rand(1, 1.8), 5, 9);
  },

  tick(e, dt) {
    if (e.dead || e.stun > 0 || e.freeze > 0) return;
    const R = 4.2;
    fx.ring(e.x, e.z, R, rgb(0x6a4ac0), 0.5, 0.05);
    fx.pool(e.x, e.z, R * 1.2, rgb(0x2a1660), 0.5);
    e.gl = (e.gl || 0) + dt;
    if (e.gl > 0.5) {
      e.gl = 0;
      eachHero((hero) => dist(e, hero) < R && afflict(hero, 'gloom', 2));
    }
  },
});
// ================================================================ TREASURE
D('magpie', {
  name: tr('foes.magpie.name'),
  realm: 'any',
  treasure: true,
  hp: 170,
  dmg: 0,
  sp: 6.2,
  h: 2.1,
  r: 0.5,
  mass: 0.8,
  cost: 0,
  fly: true,
  soul: 0xffd060,
  tint: 0xffe08a,
  note: tr('foes.magpie.note'),
  pose: like('moth'),

  init(e) {
    e.life = 16;
    e.sack = 0;
    e.onDamage = () => {
      const lost = e.maxHp - e.hp;
      const n = Math.floor(lost / (e.maxHp / 9));
      if (n > e.sack) {
        dropGold(e.x, e.z, (n - e.sack) * 3);
        e.sack = n;
      }
    };
    e.onDeath = () => {
      dropGold(e.x, e.z, 34 + (G.run?.realm || 0) * 14);
      fx.boom(e.x, e.z, 2, C.gold, 0.8);
      G.ui?.callout(tr('foes.magpie.init.caughtIt'));
    };
    G.ui?.toast(tr('foes.magpie.init.giltMagpie'), tr('foes.magpie.init.itHasYourCoins'));
  },

  *ai(e) {
    const s = chance(0.5) ? 1 : -1;
    let k = 0;
    while (true) {
      k += e.dt;
      const d = dist(e);
      const a = aimAt(e) + Math.PI;
      const A = G.arena;
      let g = d < 7 ? a + s * 0.5 * Math.sin(k * 1.3) : aimAt(e) + s * 1.7;
      if (A.sdf(e.x + Math.sin(g) * 2.4, e.z + Math.cos(g) * 2.4) > -0.6) {
        g = angOf(A.cx - e.x, A.cz - e.z) + s * 0.9;
      }
      e.yaw = g;
      move(e, steer(e, g), e.def.sp * (d < 7 ? 1 : 0.5));
      if (chance(0.12)) fx.mote(e.x, 1.4, e.z, C.gold, 0.08, 0.8, 0.4);
      yield;
    }
  },

  tick(e, dt) {
    e.life -= dt;
    fx.glow(e.x, 1.6, e.z, 1.2, C.gold, 0.4);
    if (e.life <= 0 && !e.dead) {
      e.life = 99;
      fx.wave(e.x, e.z, 3, C.gold, 0.4);
      G.ui?.toast(tr('foes.magpie.tick.gone'), tr('foes.magpie.tick.theMagpieGotAway'));
      e.dead = true;
      e.deadT = 0.3;
    }
  },
});
export { later, shoot, fwd };
