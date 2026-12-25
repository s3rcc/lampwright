import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { FLOW } from '../../render/flow.js';
import { audio } from '../../core/audio.js';
import { C } from '../combat/colors.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachHero, alive } from '../combat/space.js';
import { hurtHero, killEnemy } from '../combat/blows.js';
import { rgb, rand, chance, clamp, hypot, angOf, angTo, angDiff, lerp, TAU } from '../../core/utils.js';
import { DEF } from './registry.js';
import { RED, dmgOf, snd, token, done, strike, rush, shot, shockring, blink, tricky, v3 } from './attacks.js';
import { dist, aimAt, turn, move, steer, wait, approach, strafe } from './steering.js';
import { go, hum, wob } from './poses.js';
import { spawnFoe } from './spawn.js';
import { tr } from '../../lang/index.js';
import { stuff, burst, UP } from '../bosses/ink.js';

export const D = (id, o) => {
  DEF[id] = Object.assign({ mass: 1, r: 0.5, h: 1.7, cost: 1, soul: 0xffa050 }, o);
};

/** arcing shell that lands on a telegraphed circle. o.soft: how it lands is drawn by o.fn alone */
export function lob(e, x, z, o) {
  const x0 = e.x;
  const z0 = e.z;
  const y0 = o.y || 1.2;
  const T = o.t || 0.9;
  const c = o.c || RED;
  const great = e.boss || e.mini;
  const look = great ? stuff(c) : null;
  snd(e, 'throw', 0.45);
  hazard({
    x,
    z,
    r: o.r || 1.7,
    delay: T,
    dmg: dmgOf(e, o.m),
    from: e,
    c: RED,

    draw: (h, k) => {
      const q = 1 - k;
      const X = lerp(x0, x, k);
      const Z = lerp(z0, z, k);
      const Y = y0 * q + 4 * (o.arc || 3) * k * q * 0.5;
      if (great) {
        const name = o.art || look.shot[0];
        const way = UP.has(name) ? 0 : Math.atan2(x - x0, z - z0);
        fx.show(name, X, Y, Z, o.tint || c, o.size || 0.55, way, h.t, 1, o.deep || look.deep);
        return void fx.pool(X, Z, 1.1, c, 0.3);
      }
      fx.orb(X, Y, Z, 0.42, c, 1.2);
      fx.pool(X, Z, 1, c, 0.3);
      if (chance(0.5)) {
        fx.burst({ n: 1, x: X, z: Z, y: Y, c, sp: 0.5, up: 0.5, grav: 0, kind: 0, size: 0.13, life: 0.3 });
      }
    },

    fn: (h) => {
      if (great && !o.soft) burst(h.x, h.z, h.r, c);
      else if (!great) fx.boom(h.x, h.z, h.r, c, 0.5);
      audio.play('boom', { x: h.x, z: h.z, v: 0.4, p: 1.3 });
      o.fn?.(h);
    },
  });
}

// ================================================================ SUNKEN WOOD
D('husk', {
  rank: 1,
  note: tr('foes.husk.note'),
  trick: tr('foes.husk.trick'),
  name: tr('foes.husk.name'),
  realm: 'wood',
  hp: 92,
  dmg: 9,
  sp: 3.7,
  soul: 0xff8a30,

  pose: (r, e) =>
    hum(e, r, {
      lean: 0.35,

      arms: (r) => {
        r.set('armL', -0.75, 0, 0.35);
        r.set('armR', -0.75, 0, -0.35);
        r.set('foreL', -0.7);
        r.set('foreR', -0.7);
      },
    }),

  *ai(e) {
    yield* strafe(e, rand(0.1, 0.7), 3, 6);
    yield* token(e);
    yield* approach(e, 2.4, 3.5, 1.15);
    yield* strike(e, { r: 2.3, half: 0.75, t: 0.5, lunge: 9, rec: 0.12 });
    if (dist(e) < 3.6 && chance(0.6)) {
      const held = tricky(e); // whoever dashes at the usual moment dashes too early
      yield* strike(e, {
        wind: 'wind2',
        hit: 'hit2',
        r: 2.4,
        half: 0.8,
        t: held ? 0.85 : 0.42,
        track: held ? 0.8 : 0.65,
        lunge: held ? 12 : 8,
        rec: 0.1,
        dir: -1,
      });
    }
    yield* wait(e, 0.45);
    done(e);
    yield* strafe(e, rand(0.7, 1.4), 3.5, 6.5);
  },
});
D('sporecap', {
  rank: 1,
  from: 1,
  note: tr('foes.sporecap.note'),
  trick: tr('foes.sporecap.trick'),
  name: tr('foes.sporecap.name'),
  realm: 'wood',
  hp: 72,
  dmg: 10,
  sp: 2.4,
  cost: 1.2,
  h: 1.35,
  soul: 0xff70a0,

  pose: (r, e) => {
    const m = e.moveAmt;
    const w = e.walk * 1.4;
    r.zero();
    r.pos('body', 0, Math.abs(Math.sin(w)) * 0.12 * m, 0);
    r.set('body', Math.sin(e.t * 2) * 0.04, 0, Math.sin(w) * 0.14 * m);
    r.set('cap', Math.sin(e.t * 2.4) * 0.05);
    r.set('legL', Math.sin(w) * 0.8 * m);
    r.set('legR', -Math.sin(w) * 0.8 * m);
    if (e.pn === 'wind') {
      r.sc('cap', 1.22);
      r.set('body', -0.25);
    }
    if (e.pn === 'hit') {
      r.sc('cap', 0.82);
      r.set('body', 0.35);
    }
    if (e.stagger > 0) r.set('body', -0.5);
  },

  *ai(e) {
    yield* strafe(e, rand(0.6, 1.4), 5, 8.5);
    yield* token(e, 5, 8.5);
    go(e, 'wind', 7);
    yield* wait(e, 0.5, () => turn(e));
    go(e, 'hit', 40);
    e.rig.squash(0.8);
    const p = e.target;
    const n = e.elite ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const l = i * 0.35;
      const a = rand(TAU);
      const q = i ? rand(0.8, 2.6) : 0;
      lob(e, p.x + p.vx * 0.35 + Math.sin(a) * q, p.z + p.vz * 0.35 + Math.cos(a) * q, {
        t: 0.85 + l * 0.6,
        r: 1.6,
        c: rgb(0xff70a0),
      });
    }
    yield* wait(e, 0.5);
    if (tricky(e)) {
      // two late ones: where the hero is, and where they will be if they keep running
      const t = 0.85;
      for (const lead of [0.1, t]) {
        lob(e, p.x + p.vx * lead, p.z + p.vz * lead, { t, r: 1.8, c: rgb(0xff70a0) });
      }
      yield* wait(e, 0.3);
    }
    done(e);
    yield* strafe(e, rand(1, 1.8), 5.5, 9);
  },
});
D('wisp', {
  rank: 2,
  from: 2,
  fly: true,
  note: tr('foes.wisp.note'),
  name: tr('foes.wisp.name'),
  realm: 'wood',
  hp: 60,
  dmg: 8,
  sp: 4.4,
  h: 1.7,
  r: 0.42,
  mass: 0.8,
  soul: 0x5affea,

  pose: (r, e) => {
    r.zero();
    r.pos('body', 0, Math.sin(e.t * 3) * 0.13, 0);
    r.set('body', e.pn === 'hit' ? 0.4 : e.pn === 'wind' ? -0.5 : 0.08, 0, Math.sin(e.t * 2.2) * 0.12);
    r.set('jaw', e.pn ? 0.65 : 0.12 + Math.sin(e.t * 6) * 0.08);
    wob(r, ['t1', 't2'], e.t, 0.35, 5);
    if (e.stagger > 0) r.set('body', -0.8);
  },

  *ai(e) {
    yield* strafe(e, rand(0.4, 1.1), 4.5, 7.5);
    yield* token(e, 4.5, 7.5);
    yield* rush(e, {
      t: 0.55,
      len: 8,
      v: 19,
      w: 0.55,
      rec: 0.3,

      draw: (e) =>
        fx.burst({
          n: 2,
          x: e.x,
          z: e.z,
          y: 1.2,
          c: rgb(0x5affea),
          sp: 1,
          up: 0.5,
          grav: 0,
          kind: 0,
          size: 0.2,
          life: 0.4,
        }),
    });
    done(e);
    yield* strafe(e, rand(0.8, 1.6), 4.5, 7.5);
  },
});
D('thornling', {
  rank: 1,
  note: tr('foes.thornling.note'),
  name: tr('foes.thornling.name'),
  realm: 'wood',
  hp: 36,
  dmg: 12,
  sp: 5,
  h: 0.85,
  r: 0.36,
  mass: 0.6,
  cost: 0.6,
  soul: 0xb8f060,

  pose: (r, e) => {
    const w = e.walk * 1.6;
    const m = e.moveAmt;
    r.zero();
    r.pos('body', 0, Math.abs(Math.sin(w)) * 0.12 * m, 0);
    r.set('body', e.stagger > 0 ? -0.6 : 0.1 * m, 0, 0);
    r.set('lFL', Math.sin(w) * 0.8 * m);
    r.set('lBR', Math.sin(w) * 0.8 * m);
    r.set('lFR', -Math.sin(w) * 0.8 * m);
    r.set('lBL', -Math.sin(w) * 0.8 * m);
    if (e.fuse) r.sc('body', 1 + 0.35 * e.fuse + Math.sin(e.t * 45) * 0.06);
  },

  *ai(e) {
    let k = 0;
    while (dist(e) > 1.9 && k < 8) {
      k += e.dt;
      turn(e, 9);
      move(e, steer(e, aimAt(e)) + Math.sin(e.t * 4) * 0.4, e.def.sp);
      yield;
    }
    snd(e, 'charge', 0.35, 1.8);
    e.unstop = true;
    k = 0;
    while (k < 0.65) {
      k += e.dt;
      e.fuse = k / 0.65;
      e.flash = Math.sin(k * 38) > 0 ? 0.6 : 0;
      fx.circ(e.x, e.z, 2, RED, 0.95, e.fuse);
      if (e.freeze > 0) k = 0;
      yield;
    }
    eachHero((hero) => hypot(hero.x - e.x, hero.z - e.z) < 2.3 && hurtHero(hero, dmgOf(e), e));
    fx.boom(e.x, e.z, 2, rgb(0xb8f060), 0.6);
    fx.shards(e.x, e.z, 8, { r: 1.2, h: 1, w: 0.12, c: rgb(0xb8f060), d: 0.6, lean: 0.9 });
    snd(e, 'boom', 0.6, 1.2);
    killEnemy(e, 'burst');
    yield;
  },
});
D('brute', {
  rank: 3,
  note: tr('foes.brute.note'),
  name: tr('foes.brute.name'),
  realm: 'wood',
  hp: 250,
  dmg: 17,
  sp: 2.5,
  mass: 3,
  r: 0.85,
  h: 2.4,
  armor: 60,
  cost: 3,
  soul: 0xff7a2a,
  pose: (r, e) => hum(e, r, { lean: 0.25, stride: 0.6 }),

  *ai(e) {
    yield* approach(e, 3.4, 4);
    yield* token(e, 3, 6);
    if (chance(0.5)) {
      yield* strike(e, {
        shape: 'circle',
        wind: 'up',
        hit: 'slam',
        off: 1.9,
        r: 2,
        t: 0.8,
        rec: 0.1,
        snd: 'slam',

        fn: (s) => {
          shockring(s.x, s.z, { r1: 6.5, v: 8, dmg: dmgOf(e, 0.7), from: e });
          fx.shake(0.45);
        },
      });
      yield* wait(e, 0.85);
    } else {
      yield* strike(e, { r: 3.5, half: 1.25, t: 0.65, lunge: 5, m: 0.9, rec: 0.15, snd: 'heavy' });
      yield* strike(e, {
        wind: 'wind2',
        hit: 'hit2',
        r: 3.5,
        half: 1.25,
        t: 0.5,
        lunge: 6,
        m: 0.9,
        dir: -1,
        rec: 0.7,
        snd: 'heavy',
      });
    }
    done(e);
    yield* strafe(e, rand(0.5, 1), 2.5, 5);
  },
});
D('moth', {
  rank: 2,
  from: 3,
  fly: true,
  note: tr('foes.moth.note'),
  name: tr('foes.moth.name'),
  realm: 'wood',
  hp: 85,
  dmg: 7,
  sp: 3.6,
  h: 2.0,
  r: 0.45,
  mass: 0.7,
  cost: 2,
  soul: 0xc8a8ff,

  pose: (r, e) => {
    r.zero();
    const f = Math.sin(e.t * (e.pn ? 26 : 13));
    r.pos('body', 0, Math.sin(e.t * 2.6) * 0.14 - f * 0.04, 0);
    r.set('wL', 0, -0.25 - f * 0.75, 0.1);
    r.set('wR', 0, 0.25 + f * 0.75, -0.1);
    r.set('body', 0.12 + e.moveAmt * 0.3, 0, 0);
    if (e.stagger > 0) r.set('body', -0.6);
  },

  *ai(e) {
    yield* strafe(e, rand(0.8, 1.5), 6, 9.5);
    const l = G.enemies
      .filter(
        (o) =>
          alive(o) &&
          o !== e &&
          !o.ghost &&
          o.shield <= 0 &&
          !o.boss &&
          o.id !== 'moth' &&
          hypot(o.x - e.x, o.z - e.z) < 11,
      )
      .slice(0, 2);
    if (l.length && chance(0.7)) {
      go(e, 'wind');
      snd(e, 'hex', 0.4, 1.4);
      yield* wait(e, 0.75, (k) => {
        for (const o of l) if (alive(o)) fx.beam(e.x, 1.5, e.z, o.x, 1, o.z, 0.12 + k * 0.2, C.moth, 0.9);
      });
      for (const o of l) {
        if (alive(o)) {
          o.shield = 3;
          fx.wave(o.x, o.z, 1.6, C.moth, 0.3);
        }
      }
      snd(e, 'ready', 0.4);
      go(e, null);
      yield* strafe(e, 1.6, 6, 9.5);
    } else {
      yield* token(e, 6, 9.5);
      go(e, 'wind');
      yield* wait(e, 0.5, (k) => {
        turn(e);
        fx.cone(e.x, e.z, 6, e.yaw, 0.5, RED, 0.5, k);
      });
      for (const o of [-0.38, 0, 0.38]) shot(e, { ang: e.yaw + o, sp: 7.5, c: rgb(0xff70c0), size: 0.36 });
      done(e);
      yield* strafe(e, 1.2, 6, 9.5);
    }
  },
});
// ================================================================ BRASS NECROPOLIS
D('sentinel', {
  rank: 2,
  note: tr('foes.sentinel.note'),
  name: tr('foes.sentinel.name'),
  realm: 'brass',
  hp: 170,
  dmg: 13,
  sp: 2.9,
  mass: 2,
  r: 0.6,
  h: 2.0,
  guard: true,
  cost: 2,
  soul: 0xffa050,

  pose: (r, e) =>
    hum(e, r, {
      arms: (r) => {
        if (e.guard) {
          r.set('armL', -1.25, -0.35, 0);
          r.set('foreL', -0.6, 0, 0);
        }
        r.set('armR', -0.5, 0, -0.2);
        r.set('foreR', -0.8);
      },
    }),

  *ai(e) {
    yield* approach(e, 3.2, 3.5);
    yield* token(e, 3, 5);
    e.guard = false;
    if (dist(e) > 3.6 || chance(0.4)) {
      yield* rush(e, { t: 0.6, len: 7, v: 17, w: 0.7, rec: 0.5 });
    } else {
      yield* strike(e, {
        shape: 'line',
        wind: 'aimback',
        hit: 'point',
        len: 4.2,
        w: 0.55,
        t: 0.55,
        lunge: 6,
        rec: 0.15,
      });
      yield* strike(e, { r: 3, half: 0.95, t: 0.42, lunge: 5, rec: 0.6 });
    }
    done(e);
    e.guard = true;
    yield* strafe(e, rand(1, 1.9), 3, 5.5);
  },
});
D('bombard', {
  rank: 2,
  note: tr('foes.bombard.note'),
  name: tr('foes.bombard.name'),
  realm: 'brass',
  hp: 140,
  dmg: 12,
  sp: 1,
  fixed: true,
  mass: 9,
  r: 0.75,
  h: 1.6,
  cost: 1.8,
  soul: 0xff7a40,

  pose: (r, e) => {
    r.zero();
    r.set('bar', e.pn === 'hit' ? -0.35 : -0.08);
    r.pos('bar', 0, 0, e.pn === 'hit' ? -0.3 : 0);
    r.set('tur', 0, 0, Math.sin(e.t * 1.4) * 0.03);
  },

  *ai(e) {
    yield* wait(e, rand(0.6, 1.4), () => turn(e, 2.5));
    while (G.atk >= (G.maxAtk || 4) + 1) {
      turn(e, 2.5);
      yield;
    }
    e.tok = true;
    yield* wait(e, 0.85, (k) => {
      if (k < 0.8) turn(e, 3.4, 0.25);
      fx.line(e.x, e.z, e.yaw, 15, 0.12 + k * 0.08, RED, 0.8, k);
    });
    for (let i = 0; i < 3; i++) {
      go(e, 'hit', 45);
      shot(e, {
        ang: e.yaw + rand(-0.04, 0.04),
        sp: 15,
        c: C.ember,
        size: 0.46,
        off: 1.1,
        p: 0.8,
        snd: 'heavy',
      });
      fx.light(e.x, 1.2, e.z, C.ember, 5, 0.2, 3);
      e.rig.squash(0.88);
      yield* wait(e, 0.09);
      go(e, null, 14);
      yield* wait(e, 0.14, () => turn(e, 2));
    }
    done(e);
    yield* wait(e, rand(1.2, 1.9), () => turn(e, 2));
  },
});
D('hound', {
  rank: 1,
  from: 2,
  note: tr('foes.hound.note'),
  trick: tr('foes.hound.trick'),
  name: tr('foes.hound.name'),
  realm: 'brass',
  hp: 110,
  dmg: 12,
  sp: 5.6,
  mass: 1.3,
  r: 0.55,
  h: 1.3,
  cost: 1.4,
  soul: 0xff5030,

  pose: (r, e, dt) => {
    const m = e.moveAmt;
    const w = e.walk * 0.9;
    const ru = e.pn === 'hit' ? 1 : m;
    r.zero();
    e.sawA = (e.sawA || 0) + (e.pn ? 26 : 5) * dt;
    r.set('saw', e.sawA);
    r.snap('saw');
    const ph = e.pn === 'hit' ? e.t * 22 : w;
    r.pos('body', 0, Math.sin(ph * 2) * 0.05 * ru - (e.pn === 'wind' ? 0.15 : 0), 0);
    r.set('body', e.pn === 'wind' ? 0.16 : 0);
    r.set('head', e.pn ? 0.15 : Math.sin(e.t) * 0.1);
    r.set('jaw', e.pn ? 0.5 : 0.1);
    r.set('tail', Math.sin(e.t * 6) * 0.2, Math.sin(e.t * 5) * 0.4, 0);
    r.set('lFL', Math.sin(ph) * 0.9 * ru);
    r.set('lFR', Math.sin(ph + 0.6) * 0.9 * ru);
    r.set('lBL', -Math.sin(ph) * 0.9 * ru);
    r.set('lBR', -Math.sin(ph + 0.6) * 0.9 * ru);
    if (e.stagger > 0 || e.stun > 0) {
      r.set('body', -0.2, 0, 0.35);
      r.set('head', 0.5);
    }
  },

  *ai(e) {
    yield* strafe(e, rand(0.4, 1), 4.5, 7);
    yield* token(e, 4.5, 7);
    const trick = tricky(e); // brakes just behind the hero, turns and comes twice more; only a wall close by stops it
    yield* rush(e, {
      t: 0.6,
      stop: trick && 2,
      len: 12,
      v: 18,
      w: 0.65,
      wall: 1.6,
      rec: 0.25,
      lead: 0.15,

      draw: (e) => {
        if (chance(0.7)) {
          fx.burst({
            n: 2,
            x: e.x,
            z: e.z,
            y: 0.3,
            ang: e.yaw + Math.PI,
            spread: 0.5,
            c: C.gold,
            sp: 7,
            up: 4,
            life: 0.3,
          });
        }
      },
    });
    if (trick) {
      for (const rec of [0.1, 0.5]) {
        yield* rush(e, { t: 0.45, len: 11, v: 18, w: 0.65, wall: 1.6, rec, lead: 0.4, tr: 14, stop: 2 });
      }
    } else if (chance(0.5)) {
      yield* rush(e, { t: 0.45, len: 9, v: 18, w: 0.65, wall: 1.6, rec: 0.4 });
    }
    done(e);
    yield* strafe(e, rand(0.6, 1.2), 4.5, 7);
  },
});
D('priest', {
  rank: 3,
  fly: true,
  note: tr('foes.priest.note'),
  name: tr('foes.priest.name'),
  realm: 'brass',
  hp: 120,
  dmg: 11,
  sp: 2.4,
  r: 0.5,
  h: 2.2,
  cost: 2.2,
  soul: 0xff6040,

  pose: (r, e) => {
    r.zero();
    r.pos('body', 0, Math.sin(e.t * 2) * 0.1, 0);
    r.set('body', 0.05 + e.moveAmt * 0.25, 0, 0);
    r.set('armL', -0.35, 0, 0.3);
    r.set('armR', -0.6 + Math.sin(e.t * 2) * 0.1, 0, -0.25);
    r.set('r1', -e.moveAmt * 0.4);
    if (e.pn === 'up') {
      r.set('armR', -2.8 + Math.sin(e.t * 30) * 0.15, 0, -0.2);
      r.set('armL', -1.2, 0, 0.9);
      r.set('body', -0.2);
    }
    if (e.pn === 'slam') {
      r.set('armR', -0.9, 0, -0.2);
      r.set('body', 0.35);
    }
    if (e.stagger > 0) r.set('body', -0.5);
  },

  *ai(e) {
    yield* strafe(e, rand(0.7, 1.4), 5.5, 9);
    if (dist(e) < 4) {
      const q = G.arena.randomPoint(1, e.target, 7);
      yield* blink(e, q.x, q.z);
    }
    yield* token(e, 5.5, 9);
    const n = G.enemies.filter((o) => alive(o) && o.minion === e.uid).length;
    if (n < 2 && chance(0.45)) {
      go(e, 'up');
      snd(e, 'bell', 0.5, 1.5);
      yield* wait(e, 0.8, (k) => fx.rune(e.x, e.z, 2.2, C.ember, k, 1, 4));
      for (let i = 0; i < 2; i++) {
        const a = e.yaw + (i ? 1 : -1);
        spawnFoe('cogwheel', e.x + Math.sin(a) * 1.8, e.z + Math.cos(a) * 1.8, {
          quick: true,
          minion: e.uid,
        });
      }
    } else {
      for (let i = 0; i < 2; i++) {
        go(e, 'up');
        yield* wait(e, i ? 0.4 : 0.6, (k) => {
          turn(e);
          fx.circ(e.x, e.z, 1.3, RED, 0.9, k);
        });
        go(e, 'slam', 34);
        snd(e, 'bell', 0.7, 1.1 + i * 0.2);
        shockring(e.x, e.z, { r1: 8.5, v: 7.5, dmg: dmgOf(e), from: e, c: C.ember });
      }
    }
    done(e);
    yield* wait(e, 0.5);
    yield* strafe(e, rand(0.8, 1.5), 5.5, 9);
  },
});
D('duelist', {
  rank: 2,
  from: 3,
  note: tr('foes.duelist.note'),
  trick: tr('foes.duelist.trick'),
  name: tr('foes.duelist.name'),
  realm: 'brass',
  hp: 130,
  dmg: 12,
  sp: 4.6,
  r: 0.45,
  h: 2.0,
  cost: 2,
  soul: 0xff4060,

  pose: (r, e) =>
    hum(e, r, {
      cape: 1,

      arms: (r) => {
        r.set('armR', -1.0, 0, -0.1);
        r.set('foreR', -0.5);
        r.set('armL', 0.4, 0, 0.5);
        r.set('foreL', -1.2);
      },
    }),

  *ai(e) {
    yield* strafe(e, rand(0.6, 1.2), 4, 6.5);
    yield* token(e, 4, 6.5);
    const p = e.target;
    if (chance(0.55)) {
      const a = p.yaw + Math.PI + rand(-0.5, 0.5);
      yield* blink(e, p.x + Math.sin(a) * 2.6, p.z + Math.cos(a) * 2.6, 0.18);
      e.yaw = aimAt(e);
    } else {
      yield* approach(e, 3, 2, 1.1);
    }
    const n = e.elite ? 4 : 3;
    for (let i = 0; i < n; i++) {
      yield* strike(e, {
        shape: 'line',
        wind: 'aimback',
        hit: 'point',
        len: i === n - 1 ? 5 : 3.6,
        w: 0.42,
        t: i ? 0.3 : 0.52,
        track: 0.8,
        lunge: i === n - 1 ? 14 : 8,
        m: i === n - 1 ? 1.2 : 0.8,
        rec: 0.08,
        snd: 'swing1',
      });
    }
    if (tricky(e)) {
      // one more from the hero's other side, when they think it is over
      const a = aimAt(e);
      yield* blink(e, p.x + Math.sin(a) * 2.8, p.z + Math.cos(a) * 2.8, 0.15);
      e.yaw = aimAt(e);
      yield* strike(e, {
        shape: 'line',
        wind: 'aimback',
        hit: 'point',
        len: 5,
        w: 0.42,
        t: 0.45,
        track: 0.8,
        lunge: 14,
        rec: 0.08,
        snd: 'swing1',
      });
    }
    yield* wait(e, 0.7);
    done(e);
    yield* strafe(e, rand(0.6, 1.2), 4.5, 7);
  },
});
D('cogwheel', {
  rank: 1,
  note: tr('foes.cogwheel.note'),
  name: tr('foes.cogwheel.name'),
  realm: 'brass',
  hp: 60,
  dmg: 10,
  sp: 5.2,
  r: 0.5,
  h: 1.5,
  mass: 1.1,
  cost: 0.9,
  soul: 0xff8040,

  pose: (r, e, dt) => {
    r.zero();
    e.wa = (e.wa || 0) + (e.pn === 'hit' ? 16 : e.pn === 'wind' ? 24 : e.moveAmt * 7) * dt;
    r.set('wheel', e.wa, 0, 0);
    r.snap('wheel');
    r.roll = e.stagger > 0 || e.stun > 0 ? 0.5 : Math.sin(e.t * 3) * 0.05;
  },

  *ai(e) {
    yield* strafe(e, rand(0.3, 0.9), 4, 7);
    yield* token(e, 4, 7);
    yield* wait(e, 0.5, (k) => {
      go(e, 'wind');
      turn(e, 9);
      fx.line(e.x, e.z, e.yaw, 6, 0.55, RED, 0.9, k);
    });
    go(e, 'hit');
    snd(e, 'gear', 0.5);
    let t = 0;
    let cd = 0;
    while (t < 2.1) {
      const q = e.dt;
      t += q;
      cd -= q;
      const ox = e.x;
      const oz = e.z;
      e.x += Math.sin(e.yaw) * 12 * q;
      e.z += Math.cos(e.yaw) * 12 * q;
      const bx = e.x;
      const bz = e.z;
      if (G.arena.collide(e, e.r)) {
        const nx = e.x - bx;
        const nz = e.z - bz;
        const l = hypot(nx, nz) || 1;
        const vx = Math.sin(e.yaw);
        const vz = Math.cos(e.yaw);
        const dn = (vx * nx + vz * nz) / l;
        if (dn < 0) e.yaw = angOf(vx - (2 * dn * nx) / l, vz - (2 * dn * nz) / l);
        snd(e, 'block', 0.35);
        fx.burst({ n: 5, x: e.x, z: e.z, y: 0.5, c: C.gold, sp: 6 });
      }
      if (cd <= 0) {
        if (eachHero((hero) => dist(e, hero) < e.r + 0.7 && hurtHero(hero, dmgOf(e), e))) cd = 0.8;
      }
      if (chance(0.6)) fx.burst({ n: 1, x: ox, z: oz, y: 0.1, c: C.ember, sp: 2, up: 3, life: 0.35 });
      yield;
    }
    done(e);
    yield* wait(e, 0.8);
  },
});
// ================================================================ TIDAL ABYSS
D('knight', {
  rank: 3,
  note: tr('foes.knight.note'),
  name: tr('foes.knight.name'),
  realm: 'abyss',
  hp: 260,
  dmg: 18,
  sp: 2.9,
  mass: 3,
  r: 0.7,
  h: 2.1,
  armor: 70,
  cost: 2.6,
  soul: 0x8af0ff,

  pose: (r, e) =>
    hum(e, r, {
      arms: (r) => {
        r.set('armR', -0.6, 0, -0.35);
        r.set('foreR', -0.9);
      },
    }),

  *ai(e) {
    yield* approach(e, 3.4, 3.5);
    yield* token(e, 3, 5);
    if (chance(0.5)) {
      go(e, 'wind');
      yield* wait(e, 0.65, (k) => fx.circ(e.x, e.z, 3, RED, 0.95, k));
      go(e, 'spin', 40);
      let k = 0;
      snd(e, 'heavy', 0.8);
      while (k < 1.15) {
        const o = k;
        k += e.dt;
        e.spinA = k * 15;
        move(e, aimAt(e), 4.2);
        eachHero((hero) => dist(e, hero) < 3.1 && hurtHero(hero, dmgOf(e, 0.75), e));
        if (((o * 5) | 0) !== ((k * 5) | 0)) {
          fx.slash({
            x: e.x,
            z: e.z,
            ang: e.yaw + e.spinA,
            arc: 4.5,
            r0: 1,
            r1: 3.1,
            c: rgb(0x8af0ff),
            follow: e,
            d: 0.28,
          });
          snd(e, 'swing2', 0.4);
        }
        fx.ring(e.x, e.z, 3, RED, 0.8, 0.08);
        yield;
      }
      e.spinA = 0;
      yield* wait(e, 0.9);
    } else {
      yield* strike(e, {
        shape: 'line',
        wind: 'up',
        hit: 'slam',
        len: 7.5,
        w: 1,
        t: 0.8,
        m: 1.1,
        rec: 0.9,
        snd: 'slam',

        fn: (s) => {
          fx.shake(0.4);
          for (let i = 1; i < 6; i++) {
            fx.shards(s.x + Math.sin(s.ang) * i * 1.3, s.z + Math.cos(s.ang) * i * 1.3, 3, {
              r: 0.5,
              h: 1.3,
              w: 0.26,
              c: C.tide,
              d: 0.5,
              lean: 0.4,
            });
          }
        },
      });
    }
    done(e);
    yield* strafe(e, rand(0.6, 1.2), 3, 5.5);
  },
});
D('eelcaster', {
  rank: 1,
  fly: true,
  note: tr('foes.eelcaster.note'),
  name: tr('foes.eelcaster.name'),
  realm: 'abyss',
  hp: 130,
  dmg: 12,
  sp: 3.2,
  h: 2.1,
  r: 0.45,
  cost: 1.8,
  soul: 0xff70c0,

  pose: (r, e) => {
    r.zero();
    const t = e.t;
    r.pos('body', 0, Math.sin(t * 2.4) * 0.08, 0);
    r.set('body', 0.1 + e.moveAmt * 0.25, 0, Math.sin(t * 1.6) * 0.07);
    r.set('t1', Math.sin(t * 3) * 0.2);
    r.set('t2', 0.3 + Math.sin(t * 3 - 1) * 0.3, Math.sin(t * 2) * 0.3, 0);
    r.set('t3', 0, Math.sin(t * 3 - 2) * 0.5, 0);
    r.set('armL', -0.5, 0, 0.35);
    r.set('armR', -0.5, 0, -0.35);
    if (e.pn === 'up') {
      r.set('armL', -2.7, 0, 0.35);
      r.set('armR', -2.7, 0, -0.35);
      r.set('body', -0.15);
    }
    if (e.pn === 'hit') {
      r.set('armL', -1.5);
      r.set('armR', -1.5);
      r.set('body', 0.3);
    }
    if (e.stagger > 0) r.set('body', -0.5);
  },

  *ai(e) {
    yield* strafe(e, rand(0.6, 1.3), 6, 9);
    yield* token(e, 6, 9);
    go(e, 'up');
    snd(e, 'charge', 0.35, 1.3);
    const c = rgb(0xff70c0);
    yield* wait(e, 0.65, (k) => {
      turn(e);
      fx.orb(e.x, e.h + 0.4, e.z, k * 0.8, c, 1.2);
    });
    go(e, 'hit', 34);
    for (const o of e.elite ? [-0.8, -0.3, 0.3, 0.8] : [-0.55, 0, 0.55]) {
      shot(e, { ang: e.yaw + o, sp: 6.8, home: 1.5, life: 3.4, c, size: 0.46, snd: 'zap' });
    }
    yield* wait(e, 0.5);
    done(e);
    if (dist(e) < 4) {
      const q = G.arena.randomPoint(1, e.target, 7);
      yield* blink(e, q.x, q.z);
    }
    yield* strafe(e, rand(1.2, 1.9), 6, 9);
  },
});
D('jelly', {
  rank: 1,
  fly: true,
  note: tr('foes.jelly.note'),
  trick: tr('foes.jelly.trick'),
  name: tr('foes.jelly.name'),
  realm: 'abyss',
  hp: 105,
  dmg: 11,
  sp: 2.3,
  h: 2.0,
  r: 0.55,
  mass: 0.9,
  cost: 1.3,
  soul: 0xc080ff,

  pose: (r, e) => {
    r.zero();
    const f = Math.sin(e.t * 2.6);
    r.pos('body', 0, f * 0.16, 0);
    r.sc('body', 1 + f * 0.05 + (e.fuse || 0) * 0.25);
    wob(r, ['a1', 'a2', 'a3', 'a4'], e.t, 0.3, 2.6);
    r.sc('core', 1 + (e.fuse || 0) * 0.9);
    if (e.stagger > 0) r.set('body', -0.5);
  },

  *ai(e) {
    let k = 0;
    e.fuse = 0;
    while (dist(e) > 2.4 && k < 5) {
      k += e.dt;
      turn(e, 4);
      move(e, steer(e, aimAt(e)), e.def.sp * (0.6 + 0.8 * Math.max(0, Math.sin(e.t * 2.6))));
      yield;
    }
    yield* token(e, 2, 5);
    snd(e, 'charge', 0.35, 1.5);
    const drifts = tricky(e); // after its first shock it comes along
    yield* wait(e, 0.75, (q) => {
      e.fuse = q;
      fx.circ(e.x, e.z, 3, RED, 0.95, q);
    });
    for (let i = 0; i < (drifts ? 4 : 3); i++) {
      eachHero((hero) => dist(e, hero) < 3.15 && hurtHero(hero, dmgOf(e, 0.8), e));
      fx.wave(e.x, e.z, 3, C.storm, 0.28, 0.2);
      for (let j = 0; j < 4; j++) {
        const a = rand(TAU);
        fx.bolt(e.x, 1.3, e.z, e.x + Math.sin(a) * 3, 0.1, e.z + Math.cos(a) * 3, rgb(0xc8a0ff), 0.18, 0.5);
      }
      fx.light(e.x, 1.3, e.z, C.moth, 6, 0.2, 3);
      snd(e, 'zap', 0.5);
      yield* wait(e, 0.32, (q) => {
        if (drifts) move(e, steer(e, aimAt(e)), 4.6);
        fx.circ(e.x, e.z, 3, RED, 0.8, q);
      });
    }
    e.fuse = 0;
    done(e);
    yield* strafe(e, rand(1.2, 2), 3, 7);
  },
});
/** throws its hook. t: how long it aims, quick: how fast it follows the hero, lead: seconds ahead of them */
function* hook(e, t, quick = 5, lead = 0.2) {
  go(e, 'aimback', 9);
  yield* wait(e, t, (k) => {
    if (k < 0.8) turn(e, quick, lead);
    fx.line(e.x, e.z, e.yaw, 11, 0.35, RED, 0.9, k);
  });
  go(e, 'point', 44);
  let live = true;
  const q = shot(e, {
    ang: e.yaw,
    sp: 24,
    life: 0.48,
    r: 0.35,
    size: 0.6,
    style: 'blade',
    c: rgb(0xd8f4ff),
    m: 0.8,
    snd: 'throw',
    draw: (q) => {
      if (alive(e)) fx.beam(e.x, 1.1, e.z, q.x, 1, q.z, 0.07, rgb(0xc89050), 1);
    },
    onEnd: () => {
      live = false;
    },

    onHit: (p) => {
      if (alive(e) && !p.dead) {
        p.pull = { e, t: 0.45, v: 17 };
        snd(e, 'gear', 0.6);
        e.hooked = true;
      }
    },
  });
  while (live && q) yield;
}

D('harpooner', {
  rank: 2,
  note: tr('foes.harpooner.note'),
  trick: tr('foes.harpooner.trick'),
  name: tr('foes.harpooner.name'),
  realm: 'abyss',
  hp: 140,
  dmg: 13,
  sp: 3,
  r: 0.55,
  h: 1.75,
  mass: 1.4,
  cost: 1.8,
  soul: 0xffb040,

  pose: (r, e) =>
    hum(e, r, {
      lean: 0.2,

      arms: (r) => {
        r.set('armR', -0.7, 0, -0.2);
        r.set('foreR', -0.7);
      },
    }),

  *ai(e) {
    yield* strafe(e, rand(0.6, 1.2), 5, 8);
    yield* token(e, 5, 8);
    if (dist(e) < 3) {
      yield* strike(e, { r: 2.8, half: 0.9, t: 0.5, lunge: 5, rec: 0.6 });
    } else {
      yield* hook(e, 0.75);
      // missed: once more at once, toward where the hero is heading
      if (!e.hooked && tricky(e)) yield* hook(e, 0.55, 9, 0.35);
      yield* wait(e, 0.3);
      if (e.hooked) {
        e.hooked = false;
        yield* strike(e, { r: 3, half: 1.1, t: 0.5, m: 1.2, rec: 0.6 });
      } else {
        yield* wait(e, 0.6);
      }
    }
    done(e);
    yield* strafe(e, rand(0.8, 1.5), 5, 8);
  },
});
D('watcher', {
  rank: 3,
  fly: true,
  note: tr('foes.watcher.note'),
  name: tr('foes.watcher.name'),
  realm: 'abyss',
  hp: 150,
  dmg: 14,
  sp: 2,
  h: 2.1,
  r: 0.55,
  mass: 1.6,
  cost: 2.2,
  soul: 0xff5a90,

  pose: (r, e) => {
    r.zero();
    r.pos('body', 0, Math.sin(e.t * 1.8) * 0.14, 0);
    r.set('body', e.pn === 'hit' ? -0.1 : 0.05, 0, Math.sin(e.t * 1.2) * 0.08);
    const l = e.pn ? -0.35 : Math.sin(e.t * 0.9) > 0.97 ? 0.9 : 0.15;
    r.set('lidT', l);
    r.set('lidB', -l * 0.7);
    r.sc('iris', e.pn ? 1.3 : 1);
    wob(r, ['t1', 't2', 't3'], e.t, 0.25, 2.2);
    if (e.stagger > 0) {
      r.set('lidT', 0.9);
      r.set('body', -0.4);
    }
  },

  *ai(e) {
    yield* strafe(e, rand(0.8, 1.6), 6, 9.5);
    yield* token(e, 6, 9.5);
    const s = chance(0.5) ? 1 : -1;
    const L = 13;
    let base = aimAt(e) - s * 0.75;
    go(e, 'wind');
    snd(e, 'charge', 0.5, 1.1);
    yield* wait(e, 0.85, (k) => {
      base = angTo(base, aimAt(e) - s * 0.75, 2.5 * e.dt);
      e.yaw = base;
      fx.line(e.x, e.z, base, L, 0.2 + k * 0.15, RED, 0.9, k);
      fx.orb(e.x + Math.sin(base) * 0.7, 1.4, e.z + Math.cos(base) * 0.7, k * 0.6, rgb(0xff5a90), 1.3);
    });
    go(e, 'hit');
    snd(e, 'beam', 0.6);
    let k = 0;
    while (k < 1.35) {
      k += e.dt;
      e.yaw = base + s * 1.5 * (k / 1.35);
      const sx = Math.sin(e.yaw);
      const sz = Math.cos(e.yaw);
      const x = e.x + sx * 0.6;
      const z = e.z + sz * 0.6;
      eachHero((hero) => {
        const dx = hero.x - x;
        const dz = hero.z - z;
        const f = dx * sx + dz * sz;
        return f > 0 && f < L && Math.abs(dx * sz - dz * sx) < 0.62 && hurtHero(hero, dmgOf(e), e);
      });
      const X = x + sx * L;
      const Z = z + sz * L;
      fx.ray(FLOW.light, x, 1.3 + fx.H(x, z), z, X, 0.5 + fx.H(X, Z), Z, 0.42, rgb(0xff3a70));
      fx.line(x, z, e.yaw, L, 0.4, RED, 0.6, 1);
      fx.lamp(x + sx * 4, 1, z + sz * 4, RED, 6, 1.5);
      fx.burst({ n: 1, x: x + sx * L, z: z + sz * L, y: 0.4, c: RED, sp: 4, up: 3 });
      yield;
    }
    yield* wait(e, 0.7);
    done(e);
    yield* strafe(e, rand(1, 1.8), 6, 9.5);
  },
});
D('crab', {
  rank: 2,
  from: 2,
  note: tr('foes.crab.note'),
  name: tr('foes.crab.name'),
  realm: 'abyss',
  hp: 160,
  dmg: 14,
  sp: 4.4,
  h: 1.15,
  r: 0.7,
  mass: 1.8,
  cost: 1.7,
  soul: 0xff8a70,

  pose: (r, e) => {
    r.zero();
    const w = e.walk * 1.5;
    const m = e.moveAmt;
    r.pos('body', 0, Math.abs(Math.sin(w)) * 0.05 * m, 0);
    r.set('body', 0, 0, Math.sin(w) * 0.06 * m);
    ['l1', 'l2', 'l3', 'l4'].forEach((k, i) => r.set(k, Math.sin(w + i * 1.6) * 0.45 * m, 0, 0));
    r.set('clL', 0, -0.2 + Math.sin(e.t * 1.7) * 0.08, 0);
    r.set('clR', 0, 0.2 - Math.sin(e.t * 1.7) * 0.08, 0);
    r.set('pL', -0.2);
    r.set('pR', -0.2);
    if (e.pn === 'wind') {
      r.set('clL', -0.7, 0.7, 0);
      r.set('clR', -0.7, -0.7, 0);
      r.set('pL', -0.7);
      r.set('pR', -0.7);
      r.set('body', -0.2);
    }
    if (e.pn === 'hit') {
      r.set('clL', 0.1, -0.6, 0);
      r.set('clR', 0.1, 0.6, 0);
      r.set('pL', 0.1);
      r.set('pR', 0.1);
      r.set('body', 0.2);
    }
    if (e.stagger > 0) r.set('body', -0.4, 0, 0.2);
  },

  *ai(e) {
    yield* strafe(e, rand(0.4, 1.1), 3.5, 6);
    yield* token(e, 3.5, 6);
    if (dist(e) > 4 && chance(0.75)) {
      e.ghost = true;
      snd(e, 'slam', 0.35, 1.4);
      yield* wait(e, 0.35, (k) => {
        e.hop = -k * 1.4;
        fx.burst({ n: 1, x: e.x, z: e.z, y: 0.1, rad: 0.6, c: [0.25, 0.25, 0.4], sp: 3, up: 4, life: 0.4 });
      });
      let k = 0;
      while (k < 1.5 && dist(e) > 0.8) {
        k += e.dt;
        const a = aimAt(e);
        e.x += Math.sin(a) * 8.5 * e.dt;
        e.z += Math.cos(a) * 8.5 * e.dt;
        fx.pool(e.x, e.z, 1.3, RED, 0.6);
        if (chance(0.6)) {
          fx.burst({
            n: 1,
            x: e.x,
            z: e.z,
            y: 0.1,
            c: [0.3, 0.3, 0.45],
            sp: 1.5,
            up: 3,
            life: 0.4,
            kind: 2,
            size: 0.4,
            a: 0.5,
          });
        }
        yield;
      }
      yield* wait(e, 0.6, (q) => fx.circ(e.x, e.z, 2.1, RED, 0.95, q));
      e.hop = 0;
      e.ghost = false;
      e.rig.squash(1.3, 0.3);
      eachHero((hero) => dist(e, hero) < 2.4 && hurtHero(hero, dmgOf(e), e));
      fx.boom(e.x, e.z, 2.1, rgb(0xff8a70), 0.6);
      fx.shards(e.x, e.z, 9, { r: 1.5, h: 1, w: 0.25, c: [0.25, 0.25, 0.42], d: 0.7, lean: 0.8 });
      snd(e, 'slam', 0.7);
      yield* wait(e, 0.7);
    } else {
      yield* approach(e, 2.4, 2);
      yield* strike(e, { r: 2.7, half: 1, t: 0.55, lunge: 8, rec: 0.12 });
      if (dist(e) < 3.6) yield* strike(e, { r: 2.7, half: 1, t: 0.42, lunge: 7, rec: 0.6, dir: -1 });
    }
    done(e);
    yield* strafe(e, rand(0.8, 1.4), 4, 7);
  },
});
export { clamp, angDiff, zone, v3 };
