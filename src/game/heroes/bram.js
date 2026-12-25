// BRAM, the Gravedigger. Gloamcleaver. Slow, enormous, and every blow he takes is written down for later.
import { G, hitstop, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { TAU, angOf } from '../../core/utils.js';
import { C } from '../combat/colors.js';
import { hitCircle, heal, damageEnemy } from '../combat/blows.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachIn, alive, gap } from '../combat/space.js';
import {
  T,
  w,
  ready,
  col,
  face,
  swing,
  bolt,
  pose,
  both,
  lamp,
  inLamp,
  gain,
  spend,
  draw,
  stun,
  say,
  tm,
  aspect,
  node,
} from '../kit.js';
import { tr } from '../../lang/index.js';
import { ROOM_STATE } from '../../constants/rooms.js';

/** call in every grudge at once: how much harder this blow lands */
export const settle = (p) => {
  const n = spend(p);
  if (n > 1) {
    heal(n * (0.8 + (p.st.f_mend || 0)), true);
    fx.wave(p.x, p.z, 2 + n * 0.2, p.col, 0.35);
    if (n >= 8) {
      say(p, tr('heroes.settle.paidInFull'), p.col);
      fx.climax(p.x, p.z, 0.5);
    }
  }
  return 1 + n * (0.06 + (p.st.f_spite || 0));
};

export const SLAB = [0.24, 0.22, 0.3];

export default {
  name: tr('heroes.bram.name'),
  title: tr('heroes.bram.title'),
  weapon: tr('heroes.bram.weapon'),
  arm: 'cleaver',
  role: tr('heroes.bram.role'),
  icon: 'weight',
  cost: 60,
  size: 1.16,
  rate: [5, 1, 3, 4],
  line: tr('heroes.bram.line'),
  blurb: tr('heroes.bram.blurb'),
  base: { life: 140, lumen: 50, speed: 6.3, regen: 3.6, armor: 0.14 },
  trait: {
    name: tr('heroes.bram.trait.name'),
    icon: 'claw',
    max: 10,
    pips: 1,
    d: tr('heroes.bram.trait.d'),
    hit: (p) => {
      if (p.unfall > 0) heal(2, true);
    },
    hurt: (p) => gain(p, 3),
    kill: (p) => gain(p, 1),
  },
  combo: 3,
  range: 3.4,
  castCd: 3,
  charges: { n: 3, cd: 1.8 }, // one is a single turn: held, he goes on turning until they are used up
  sk: {
    attack: [tr('heroes.bram.sk.attack.0'), tr('heroes.bram.sk.attack.1')],
    special: [tr('heroes.bram.sk.special.0'), tr('heroes.bram.sk.special.1')],
    cast: [tr('heroes.bram.sk.cast.0'), tr('heroes.bram.sk.cast.1')],
    dash: [tr('heroes.bram.sk.dash.0'), tr('heroes.bram.sk.dash.1')],
    omA: [tr('heroes.bram.sk.omA.0'), 22, 0.8, tr('heroes.bram.sk.omA.3')],
    omS: [tr('heroes.bram.sk.omS.0'), 22, 0.8, tr('heroes.bram.sk.omS.3')],
    omC: [tr('heroes.bram.sk.omC.0'), 25, 0.7, tr('heroes.bram.sk.omC.3')],
  },
  aspects: [
    aspect(
      'base',
      tr('heroes.bram.aspects.base.name'),
      tr('heroes.bram.aspects.base.d'),
      (s) => {
        s.kb += 0.25;
      },
      0xb08aff,
      0,
    ),
    aspect(
      'bulwark',
      tr('heroes.bram.aspects.bulwark.name'),
      tr('heroes.bram.aspects.bulwark.d'),
      (s) => {
        s.maxHp += 25;
        s.armor += 0.1;
        s.speed -= 0.05;
      },
      0xffc65a,
    ),
    aspect(
      'red',
      tr('heroes.bram.aspects.red.name'),
      tr('heroes.bram.aspects.red.d'),
      (s) => {
        s.killHeal += 2;
        s.all += 0.1;
        s.maxHp -= 20;
      },
      0xff4060,
    ),
  ],
  techs: [
    tm('quake', 'weight', tr('heroes.bram.techs.quake.name'), tr('heroes.bram.techs.quake.d')),
    tm('reach', 'reach', tr('heroes.bram.techs.reach.name'), tr('heroes.bram.techs.reach.d')),
    tm('spin', 'slash', tr('heroes.bram.techs.spin.name'), tr('heroes.bram.techs.spin.d')),
    tm('swift', 'bolt', tr('heroes.bram.techs.swift.name'), tr('heroes.bram.techs.swift.d')),
    tm('cross', 'blade', tr('heroes.bram.techs.cross.name'), tr('heroes.bram.techs.cross.d')),
    tm('memory', 'claw', tr('heroes.bram.techs.memory.name'), tr('heroes.bram.techs.memory.d')),
    tm('ram', 'shield', tr('heroes.bram.techs.ram.name'), tr('heroes.bram.techs.ram.d')),
    tm('plot', 'throne', tr('heroes.bram.techs.plot.name'), tr('heroes.bram.techs.plot.d')),
  ],

  tech: (p, s) => {
    if (T(p).has('swift')) s.atkSpeed += 0.25;
    if (T(p).has('reach')) s.reach += 0.25;
    if (T(p).has('memory')) {
      s.trMax += 5;
      s.f_begin = 5;
    }
  },

  mastery: [
    {
      name: tr('heroes.bram.mastery.0.name'),
      icon: 'attack',
      nodes: [
        node(
          'a1',
          tr('heroes.bram.mastery.0.nodes.a1.name'),
          tr('heroes.bram.mastery.0.nodes.a1.d'),
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          tr('heroes.bram.mastery.0.nodes.a2.name'),
          tr('heroes.bram.mastery.0.nodes.a2.d'),
          (s) => {
            s.f_spite = 0.03;
          },
          40,
        ),
        node(
          'a3',
          tr('heroes.bram.mastery.0.nodes.a3.name'),
          tr('heroes.bram.mastery.0.nodes.a3.d'),
          (s) => {
            s.vsArmor += 0.6;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.bram.mastery.1.name'),
      icon: 'toughness',
      nodes: [
        node(
          'b1',
          tr('heroes.bram.mastery.1.nodes.b1.name'),
          tr('heroes.bram.mastery.1.nodes.b1.d'),
          (s) => {
            s.maxHp += 15;
          },
          20,
        ),
        node(
          'b2',
          tr('heroes.bram.mastery.1.nodes.b2.name'),
          tr('heroes.bram.mastery.1.nodes.b2.d'),
          (s) => {
            s.f_mend = 0.8;
          },
          40,
        ),
        node(
          'b3',
          tr('heroes.bram.mastery.1.nodes.b3.name'),
          tr('heroes.bram.mastery.1.nodes.b3.d'),
          (s) => {
            s.roomBarrier += 1;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.bram.mastery.2.name'),
      icon: 'throne',
      nodes: [
        node(
          'c1',
          tr('heroes.bram.mastery.2.nodes.c1.name'),
          tr('heroes.bram.mastery.2.nodes.c1.d'),
          (s) => {
            s.cast += 0.15;
            s.castR += 0.1;
          },
          20,
        ),
        node(
          'c2',
          tr('heroes.bram.mastery.2.nodes.c2.name'),
          tr('heroes.bram.mastery.2.nodes.c2.d'),
          (s) => {
            s.novaGain += 0.15;
          },
          40,
        ),
        node('c3', tr('heroes.bram.mastery.2.nodes.c3.name'), tr('heroes.bram.mastery.2.nodes.c3.d'), () => {}, 75),
      ],
    },
    {
      name: tr('heroes.bram.mastery.3.name'),
      icon: 'shield',
      nodes: [
        node(
          'd1',
          tr('heroes.bram.mastery.3.nodes.d1.name'),
          tr('heroes.bram.mastery.3.nodes.d1.d'),
          (s) => {
            s.armor += 0.04;
          },
          20,
        ),
        node(
          'd2',
          tr('heroes.bram.mastery.3.nodes.d2.name'),
          tr('heroes.bram.mastery.3.nodes.d2.d'),
          (s) => {
            s.lowGuard = Math.max(s.lowGuard || 0, 0.2);
          },
          40,
        ),
        node(
          'd3',
          tr('heroes.bram.mastery.3.nodes.d3.name'),
          tr('heroes.bram.mastery.3.nodes.d3.d'),
          (s) => {
            s.armor += 0.06;
            s.maxHp += 20;
          },
          75,
        ),
      ],
    },
  ],

  *attack(p, n) {
    face(p);
    const s = n === 1 ? 1 : -1;
    if (n < 2) {
      pose(p, both(-1.35 * s, -1.2, 1.0, 0.05), 16);
      yield* w(p, 0.17);
      p.lunge(8);
      pose(p, both(1.5 * s, -1.4, 1.45, 0.25), 30);
      swing(p, {
        dmg: n ? 50 : 44,
        arc: 2.9,
        r: 3.5,
        r0: 0.7,
        dir: s,
        kb: 11,
        heavy: true,
        pc: 1.5,
        snd: 'heavy',
        d: 0.32,
        v: 0.7,
      });
      yield* w(p, 0.33);
    } else {
      pose(p, both(0, -3.0, 0.4, -0.3, 0.3, -1.57), 18);
      yield* w(p, 0.24);
      p.lunge(10);
      pose(p, both(0, -0.9, 1.3, 0.75, 0.3, -1.57), 46);
      yield* w(p, 0.05);
      const x = p.x + Math.sin(p.yaw) * 2.3;
      const z = p.z + Math.cos(p.yaw) * 2.3;
      const c = col(p, 'attack');
      fx.boom(x, z, 2.8, c, 0.8);
      fx.shards(x, z, 9, { r: 1.7, h: 1.1, w: 0.3, c: [0.2, 0.17, 0.24], d: 0.7, lean: 0.8 });
      audio.play('slam', { v: 1 });
      fx.shake(0.5);
      hitCircle(x, z, 2.8, 80 * settle(p), 'attack', { heavy: true, kb: 15, pc: 2 });
      if (T(p).has('quake')) {
        for (const o of [-0.5, 0, 0.5]) {
          bolt(p, {
            off: o,
            sp: 15,
            dmg: 26,
            r: 0.8,
            size: 0.8,
            style: 'wave',
            pierce: 9,
            life: 0.55,
            pc: 0.7,
            wall: false,
          });
        }
      }
      yield* w(p, 0.42);
    }
  },

  *special(p) {
    p.guard = true;
    p.guardHits = 0;
    yield* ready(p);
    audio.play('heavy', { v: 0.7, p: 1.2 });
    for (let i = 0; i < 2; i++) {
      let k = 0;
      swing(p, {
        src: 'special',
        dmg: 30,
        arc: TAU,
        r: 3,
        r0: 0.8,
        kb: 9,
        pc: 0.9,
        d: 0.26,
        v: 0.4,
        off: p.spinA || 0,
      });
      while (k < 0.22) {
        k += G.dt * p.aspd;
        p.spin = (k / 0.22) * TAU;
        pose(p, both(0.2, -1.45, 1.45, 0.1), 40);
        yield;
      }
    }
    p.guard = false;
    p.spin = 0;
    if (p.guardHits) {
      gain(p, p.guardHits * 2);
      audio.play('boom');
      fx.boom(p.x, p.z, 3.5, col(p, 'special'));
      hitCircle(p.x, p.z, 3.5, 70, 'special', { heavy: true, kb: 14 });
    }
    yield* w(p, 0.1);
  },

  *omAttack(p) {
    const m = settle(p);
    const D = T(p).has('spin') ? 2.4 : 1.5;
    let k = 0;
    let h = 0;
    p.free = 0.85;
    while (k < D) {
      const dt = G.dt;
      k += dt;
      h -= dt * p.aspd;
      p.spin = (p.spin || 0) + dt * 19;
      pose(p, both(0.2, -1.5, 1.5, 0.1), 40);
      if (h <= 0) {
        h = 0.17;
        swing(p, {
          dmg: 27 * m,
          arc: TAU,
          r: 3.7,
          r0: 1,
          kb: 3,
          om: 1,
          pc: 0.7,
          d: 0.28,
          v: 0.55,
          snd: 'heavy',
          off: p.spin,
        });
      }
      if (T(p).has('spin')) {
        eachIn(p.x, p.z, 7, (e) => {
          if (!e.boss) {
            const a = angOf(p.x - e.x, p.z - e.z);
            const q = (24 * dt) / (e.def?.mass || 1);
            e.kx += Math.sin(a) * q;
            e.kz += Math.cos(a) * q;
          }
        });
      }
      yield;
    }
    p.spin = 0;
    p.free = 0;
    yield* w(p, 0.15);
  },

  *omSpecial(p) {
    const m = settle(p);
    face(p);
    p.lunge(6);
    pose(p, both(0, -0.8, 1.25, 0.8, 0.3, -1.57), 46);
    yield* w(p, 0.05);
    audio.play('slam', { v: 1 });
    fx.shake(0.7);
    const c = col(p, 'special');
    for (const o of T(p).has('cross') ? [-0.55, 0, 0.55] : [0]) {
      const a = p.yaw + o;
      for (let i = 0; i < 7; i++) {
        hazard({
          own: 0,
          hide: true,
          x: p.x + Math.sin(a) * (1.8 + i * 1.8),
          z: p.z + Math.cos(a) * (1.8 + i * 1.8),
          r: 1.5,
          delay: 0.02 + i * 0.055,
          dmg: (o ? 55 : 88) * m,
          src: 'special',
          c,
          o: { om: 1, heavy: true, kb: 10, pc: 1.6 },

          fn: (h) => {
            fx.boom(h.x, h.z, 1.5, c, 0.6);
            fx.shards(h.x, h.z, 6, {
              r: 0.7,
              h: 2.1,
              w: 0.34,
              c: [c[0] * 0.55 + 0.08, c[1] * 0.55 + 0.07, c[2] * 0.55 + 0.1],
              d: 0.9,
              lean: 0.35,
              fill: 1,
            });
            audio.play('boom', { x: h.x, z: h.z, v: 0.4 });
          },
        });
      }
    }
    yield* w(p, 0.42);
  },

  cast(p, om) {
    face(p);
    const a = p.aim;
    const t = { x: p.x + Math.sin(a) * 3.2, z: p.z + Math.cos(a) * 3.2 };
    const c = p.slotCol.cast || p.col;
    const m = om ? settle(p) : 1;
    G.arena.collide(t, 0.7);
    audio.play('slam', { v: 0.7, p: 0.8 });
    fx.shake(0.25);
    const slab = (x, z, k, d) => {
      fx.shards(x, z, 1, { r: 0, h: 2.3 * k, w: 0.85 * k, c: SLAB, d, lean: 0.05 });
      fx.burst({
        n: 8,
        x,
        z,
        y: 0.2,
        c: [0.25, 0.22, 0.2],
        kind: 2,
        size: 0.5,
        sp: 3.5,
        up: 2,
        life: 0.6,
        a: 0.5,
      });
      fx.wave(x, z, 2 * k, c, 0.3);
    };
    const D = 4.4 + p.st.castDur;
    slab(t.x, t.z, 1, om ? 0.7 : D);
    const z = lamp(p, {
      ...t,
      r: om ? 3.8 : 3.1,
      dmg: 10,
      dur: 4.4,
      every: 0.6,
      c,

      draw: (z, k, a, c, R) => {
        fx.rune(z.x, z.z, R, c, a * 0.8, 1, 0.3);
        fx.pool(z.x, z.z, R, c, 0.3 * a);
        fx.lamp(z.x, 1.4, z.z, c, R * 1.8, 1.1 * a);
        if (inLamp(p, z)) p.ward = 0.15;
        draw(z.x, z.z, R + 1.5, 16 * G.dt);
      },
    });
    if (T(p).has('plot')) {
      for (const s of [-1, 1]) {
        const x = t.x + Math.cos(a) * 3.4 * s;
        const q = t.z - Math.sin(a) * 3.4 * s;
        later(0.12, () => {
          slab(x, q, 0.75, 3.4);
          zone({
            x,
            z: q,
            r: 1.8,
            own: 0,
            dur: 3.4,
            every: 0.6,
            dmg: 9,
            src: 'cast',
            c,
            draw: (z, k, a) => fx.rune(z.x, z.z, 1.8, c, a * 0.6, 1, -0.3),
          });
        });
      }
    }
    if (om) {
      hazard({
        own: 0,
        hide: true,
        x: t.x,
        z: t.z,
        r: z.r,
        delay: 0.55,
        draw: (h, k) => fx.circ(h.x, h.z, z.r, c, 0.8, k),

        fn: (h) => {
          fx.boom(h.x, h.z, z.r, c, 1.2);
          for (const [n, r] of [
            [7, 1.4],
            [12, z.r * 0.85],
          ]) {
            fx.shards(h.x, h.z, n, { r, h: 2.4, w: 0.5, c: SLAB, d: 1.1, lean: 0.5 });
          }
          audio.play('slam', { v: 1 });
          audio.play('boom', { x: h.x, z: h.z, v: 0.8, p: 0.8 });
          fx.shake(0.7);
          eachIn(h.x, h.z, z.r, (e) => stun(e, 1.1));
          hitCircle(h.x, h.z, z.r, 120 * m, 'cast', { om: 1, heavy: true, kb: 9, pc: 2, stag: 0.6 });
          z.t = Math.max(z.t, z.dur - 1.6);
        },
      });
    }
  },

  /** not a dodge so much as a disagreement */
  dash: {
    style: tr('heroes.bram.dash.style'),
    t: 0.31,
    v: 22,
    inv: 0.33,
    cd: 0.85,
    n: 1,

    start(p) {
      p.shoved = new Set();
      audio.play('heavy', { v: 0.5, p: 1.3 });
    },

    during(p) {
      const c = p.slotCol.dash || p.col;
      const R = T(p).has('ram');
      fx.ring(p.x + Math.sin(p.dashA) * 0.7, p.z + Math.cos(p.dashA) * 0.7, 1, c, 0.7, 0.2);
      for (const e of G.enemies) {
        if (alive(e) && !e.ghost && !p.shoved.has(e) && gap(e, p.x, p.z) < 1) {
          p.shoved.add(e);
          damageEnemy(e, R ? 40 : 20, 'dash', { heavy: true, kb: 15, pc: 0.8, stag: 0.4 });
          if (R) stun(e, 0.8);
        }
      }
    },

    end(p) {
      fx.burst({
        n: 6,
        x: p.x,
        z: p.z,
        y: 0.1,
        c: [0.22, 0.2, 0.2],
        kind: 2,
        size: 0.5,
        sp: 4,
        up: 1,
        life: 0.5,
        a: 0.4,
      });
    },
  },

  *dashAttack(p) {
    pose(p, both(0, -2.9, 0.4, -0.2, 0.3, -1.57), 40);
    p.lunge(9);
    yield* w(p, 0.09);
    pose(p, both(0, -0.9, 1.3, 0.75, 0.3, -1.57), 52);
    yield* w(p, 0.03);
    const a = p.yaw;
    const x = p.x + Math.sin(a) * 2;
    const z = p.z + Math.cos(a) * 2;
    const c = col(p, 'attack');
    fx.boom(x, z, 2.3, c, 0.6);
    fx.shards(x, z, 6, { r: 1.2, h: 0.9, w: 0.28, c: SLAB, d: 0.6, lean: 0.8 });
    audio.play('slam', { v: 0.8, p: 1.1 });
    fx.shake(0.35);
    hitCircle(x, z, 2.4, 46, 'attack', { heavy: true, kb: 12, pc: 1.3 });
    yield* w(p, 0.28);
  },

  novas: {
    graves: {
      name: tr('heroes.bram.novas.graves.name'),
      icon: 'weight',
      chips: [
        ['might', '3 × 95', 'damage'],
        ['area', '', tr('heroes.bram.novas.graves.chips.1.2')],
      ],
      d: tr('heroes.bram.novas.graves.d'),

      *run(p) {
        pose(p, both(0, -3.0, 0.4, -0.35, 0.3, -1.57), 24);
        audio.play('nova', { v: 0.8, p: 0.8 });
        yield* w(p, 0.16);
        pose(p, both(0, -0.8, 1.3, 0.85, 0.3, -1.57), 60);
        const c = p.col;
        const x = p.x;
        const z = p.z;
        fx.climax(x, z, 1);
        fx.punch(3);
        hitstop(0.08);
        [
          [3.4, 7],
          [6.2, 12],
          [9, 17],
        ].forEach(([r, n], i) =>
          later(i * 0.2, () => {
            fx.shake(0.8);
            fx.wave(x, z, r, c, 0.4, 0.2, 1.4);
            fx.shards(x, z, n, { r: r * 0.86, h: 2.6, w: 0.62, c: SLAB, d: 1.3, lean: 0.25 });
            fx.burst({ n: 24, x, z, y: 0.3, rad: r * 0.8, c, sp: 6, up: 7, life: 0.7 });
            audio.play('slam', { v: 1, p: 1 - i * 0.12 });
            eachIn(x, z, r, (e) => stun(e, 1));
            hitCircle(x, z, r, 95, 'nova', { heavy: true, kb: 8, stag: 0.8 });
          }),
        );
        yield* w(p, 0.4);
      },
    },
    oath: {
      name: tr('heroes.bram.novas.oath.name'),
      icon: 'toughness',
      chips: [
        ['clock', '6 s', tr('heroes.bram.novas.oath.chips.0.2')],
        ['might', '+30%', tr('heroes.bram.novas.oath.chips.1.2')],
        ['drop', '2', tr('heroes.bram.novas.oath.chips.2.2')],
      ],
      d: tr('heroes.bram.novas.oath.d'),

      *run(p) {
        pose(p, both(0, -2.6, 0.2, -0.3), 30);
        audio.play('nova', { v: 0.7, p: 0.7 });
        audio.play('bell', { v: 0.8, p: 0.7 });
        fx.climax(p.x, p.z, 0.8);
        fx.wave(p.x, p.z, 7, C.enemy2, 0.7, 0.2, 1.4);
        fx.shards(p.x, p.z, 9, { r: 2.2, h: 1.7, w: 0.4, c: SLAB, d: 1, lean: 0.4 });
        hitCircle(p.x, p.z, 4, 60, 'nova', { heavy: true, kb: 14 });
        p.unfall = 6;
        p.rage = 6;
        p.rageV = 0.3;
        yield* w(p, 0.3);
      },
    },
  },
  callings: {
    wall: {
      name: tr('heroes.bram.callings.wall.name'),
      icon: 'shield',
      scene: 'forge',
      c: 0xffc65a,
      line: tr('heroes.bram.callings.wall.line'),
      steps: {
        wl0: {
          icon: 'shield',
          name: tr('heroes.bram.callings.wall.steps.wl0.name'),
          d: tr('heroes.bram.callings.wall.steps.wl0.d.n25MaxLifeBlocked'),

          st: (s) => {
            s.maxHp += 25;
            s.f_riposte = 50;
          },
        },
        wl1: {
          icon: 'throne',
          name: tr('heroes.bram.callings.wall.steps.wl1.name'),
          d: 'Beside your Grave Marker, restore <b>1</b> life with each pulse.',

          castTick: (z) => {
            const p = G.player;
            if (inLamp(p, z)) heal(1, true);
          },
        },
        wl2: {
          icon: 'bell',
          name: tr('heroes.bram.callings.wall.steps.wl2.name'),
          d: tr('heroes.bram.callings.wall.steps.wl2.d.n10DefenseBeingHurt'),
          st: (s) => {
            s.armor += 0.1;
          },
          hurt: () => gain(G.player, 2),
        },
        wl3: {
          icon: 'weight',
          name: tr('heroes.bram.callings.wall.steps.wl3.name'),
          d: tr('heroes.bram.callings.wall.steps.wl3.d.knockback60FoesThrown'),

          st: (s) => {
            s.kb += 0.6;
            s.wallSlam = Math.max(s.wallSlam, 45);
          },
        },
        wlc: {
          cap: 1,
          icon: 'toughness',
          name: tr('heroes.bram.callings.wall.steps.wlc.name'),
          d: tr('heroes.bram.callings.wall.steps.wlc.d.gainASecondWick'),
          gain: (p) => {
            p.wicks++;
          },

          tick: (p, dt) => {
            if (p.barrier > 0) {
              p.barT = 0;
            } else if (G.run?.state === ROOM_STATE.FIGHT && (p.barT = (p.barT || 0) + dt) > 12) {
              p.barT = 0;
              p.barrier = 1;
              audio.play('ready', { v: 0.5 });
            }
          },
        },
      },
    },
    reaper: {
      name: tr('heroes.bram.callings.reaper.name'),
      icon: 'skull',
      scene: 'moth',
      c: 0xff5a7a,
      line: tr('heroes.bram.callings.reaper.line'),
      steps: {
        rp0: {
          icon: 'skull',
          name: tr('heroes.bram.callings.reaper.steps.rp0.name'),
          d: tr('heroes.bram.callings.reaper.steps.rp0.d.foesBelow35Life'),
          st: (s) => {
            s.vsLow = Math.max(s.vsLow || 0, 0.4);
          },
          kill: () => gain(G.player, 1),
        },
        rp1: {
          icon: 'drop',
          name: tr('heroes.bram.callings.reaper.steps.rp1.name'),
          d: 'Each kill restores <b>1.5</b> life.',
          st: (s) => {
            s.killHeal += 1.5;
          },
        },
        rp2: {
          icon: 'slash',
          name: tr('heroes.bram.callings.reaper.steps.rp2.name'),
          d: tr('heroes.bram.callings.reaper.steps.rp2.d.reach18AttackDeals'),

          st: (s) => {
            s.reach += 0.18;
            s.attack += 0.12;
          },
        },
        rp3: {
          icon: 'haste',
          name: tr('heroes.bram.callings.reaper.steps.rp3.name'),
          d: 'A kill makes you swing <b>25%</b> faster for 3 s.',
          kill: () => {
            G.player.swift = 3;
          },
        },
        rpc: {
          cap: 1,
          icon: 'crown',
          name: tr('heroes.bram.callings.reaper.steps.rpc.name'),
          d: 'A foe you kill leaves a headstone that bursts for <b>70</b> damage, and its neighbours fall into it.',

          kill: (e) => {
            const x = e.x;
            const z = e.z;
            fx.shards(x, z, 1, { r: 0, h: 1.8, w: 0.7, c: SLAB, d: 0.5, lean: 0.05 });
            draw(x, z, 5, 9);
            later(0.4, () => {
              fx.boom(x, z, 2.8, C.enemy2, 0.7);
              fx.shards(x, z, 6, { r: 1.2, h: 1.2, w: 0.3, c: SLAB, d: 0.7, lean: 0.8 });
              audio.play('boom', { x, z, v: 0.45, p: 0.9 });
              hitCircle(x, z, 2.9, 70, 'burst', { c: C.enemy2 });
            });
          },
        },
      },
    },
  },
};
