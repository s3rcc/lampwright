// MAREN, the last Lampwright. Wickstaff. Stores flames with every skill, then looses them all at the end of a combo.
import { G, hitstop, later } from '../../core/state.js';
import { input } from '../../core/input.js';
import { fx } from '../../render/fx.js';
import { FLOW } from '../../render/flow.js';
import { audio } from '../../core/audio.js';
import { TAU, angOf, hypot } from '../../core/utils.js';
import { C } from '../combat/colors.js';
import { hitCircle, hitLine, heal } from '../combat/blows.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachIn, nearest, alive, gap } from '../combat/space.js';
import { T, w, col, face, swing, bolt, pose, both, lamp, gain, spend, tm, aspect, node } from '../kit.js';
import { tr } from '../../lang/index.js';
import { ROOM_STATE } from '../../constants/rooms.js';

export default {
  name: tr('heroes.maren.name'),
  title: tr('heroes.maren.title'),
  weapon: tr('heroes.maren.weapon'),
  arm: 'staff',
  role: tr('heroes.maren.role'),
  icon: 'wick',
  cost: 0,
  size: 1,
  rate: [3, 3, 4, 3],
  line: tr('heroes.maren.line'),
  blurb: tr('heroes.maren.blurb'),
  base: { life: 100, lumen: 60, speed: 6.9, regen: 4, armor: 0.06 },
  trait: {
    name: tr('heroes.maren.trait.name'),
    icon: 'ember',
    max: 3,
    pips: 1,
    d: tr('heroes.maren.trait.d'),
    used: (p, k) => {
      if (k === 'special' || k === 'cast') gain(p, 1);
    },
    omega: (p) => gain(p, 1),
  },
  combo: 3,
  range: 2.9,
  castCd: 2.4,
  sk: {
    attack: [tr('heroes.maren.sk.attack.0'), tr('heroes.maren.sk.attack.1')],
    special: [tr('heroes.maren.sk.special.0'), tr('heroes.maren.sk.special.1')],
    cast: [tr('heroes.maren.sk.cast.0'), tr('heroes.maren.sk.cast.1')],
    dash: [tr('heroes.maren.sk.dash.0'), tr('heroes.maren.sk.dash.1')],
    omA: [tr('heroes.maren.sk.omA.0'), 15, 0.55, tr('heroes.maren.sk.omA.3')],
    omS: [tr('heroes.maren.sk.omS.0'), 22, 0.75, tr('heroes.maren.sk.omS.3')],
    omC: [tr('heroes.maren.sk.omC.0'), 25, 0.6, tr('heroes.maren.sk.omC.3')],
  },
  aspects: [
    aspect(
      'base',
      tr('heroes.maren.aspects.base.name'),
      tr('heroes.maren.aspects.base.d'),
      (s) => {
        s.all += 0.12;
      },
      0xffb040,
      0,
    ),
    aspect(
      'moon',
      tr('heroes.maren.aspects.moon.name'),
      tr('heroes.maren.aspects.moon.d'),
      (s) => {
        s.omCost -= 0.3;
        s.omega += 0.2;
        s.attack -= 0.1;
      },
      0x9ab8ff,
    ),
    aspect(
      'coil',
      tr('heroes.maren.aspects.coil.name'),
      tr('heroes.maren.aspects.coil.d'),
      (s) => {
        s.atkSpeed += 0.08;
        s.special -= 0.1;
      },
      0xffe14a,
    ),
  ],
  techs: [
    tm('split', 'star', tr('heroes.maren.techs.split.name'), tr('heroes.maren.techs.split.d')),
    tm('wideorb', 'area', tr('heroes.maren.techs.wideorb.name'), tr('heroes.maren.techs.wideorb.d')),
    tm('twinbeam', 'dawn', tr('heroes.maren.techs.twinbeam.name'), tr('heroes.maren.techs.twinbeam.d')),
    tm('quickwick', 'bolt', tr('heroes.maren.techs.quickwick.name'), tr('heroes.maren.techs.quickwick.d')),
    tm('orbs3', 'orrery', tr('heroes.maren.techs.orbs3.name'), tr('heroes.maren.techs.orbs3.d')),
    tm('flames', 'ember', tr('heroes.maren.techs.flames.name'), tr('heroes.maren.techs.flames.d')),
    tm('echo', 'flare', tr('heroes.maren.techs.echo.name'), tr('heroes.maren.techs.echo.d')),
    tm('twinlamp', 'lantern', tr('heroes.maren.techs.twinlamp.name'), tr('heroes.maren.techs.twinlamp.d')),
  ],

  tech: (p, s) => {
    if (T(p).has('quickwick')) s.atkSpeed += 0.22;
    if (T(p).has('flames')) s.trMax += 2;
  },

  mastery: [
    {
      name: tr('heroes.maren.mastery.0.name'),
      icon: 'attack',
      nodes: [
        node(
          'a1',
          tr('heroes.maren.mastery.0.nodes.a1.name'),
          tr('heroes.maren.mastery.0.nodes.a1.d'),
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          tr('heroes.maren.mastery.0.nodes.a2.name'),
          tr('heroes.maren.mastery.0.nodes.a2.d'),
          (s) => {
            s.omega += 0.12;
          },
          40,
        ),
        node(
          'a3',
          tr('heroes.maren.mastery.0.nodes.a3.name'),
          tr('heroes.maren.mastery.0.nodes.a3.d'),
          (s) => {
            s.f_ring = 1;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.maren.mastery.1.name'),
      icon: 'ember',
      nodes: [
        node(
          'b1',
          tr('heroes.maren.mastery.1.nodes.b1.name'),
          tr('heroes.maren.mastery.1.nodes.b1.d'),
          (s) => {
            s.maxHp += 10;
            s.maxLumen += 10;
          },
          20,
        ),
        node(
          'b2',
          tr('heroes.maren.mastery.1.nodes.b2.name'),
          tr('heroes.maren.mastery.1.nodes.b2.d'),
          (s) => {
            s.f_flame = 0.6;
          },
          40,
        ),
        node(
          'b3',
          tr('heroes.maren.mastery.1.nodes.b3.name'),
          tr('heroes.maren.mastery.1.nodes.b3.d'),
          (s) => {
            s.f_start = 1;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.maren.mastery.2.name'),
      icon: 'nova',
      nodes: [
        node(
          'c1',
          tr('heroes.maren.mastery.2.nodes.c1.name'),
          tr('heroes.maren.mastery.2.nodes.c1.d'),
          (s) => {
            s.cast += 0.15;
            s.castR += 0.1;
          },
          20,
        ),
        node(
          'c2',
          tr('heroes.maren.mastery.2.nodes.c2.name'),
          tr('heroes.maren.mastery.2.nodes.c2.d'),
          (s) => {
            s.novaGain += 0.15;
          },
          40,
        ),
        node('c3', tr('heroes.maren.mastery.2.nodes.c3.name'), tr('heroes.maren.mastery.2.nodes.c3.d'), () => {}, 75),
      ],
    },
    {
      name: tr('heroes.maren.mastery.3.name'),
      icon: 'shield',
      nodes: [
        node(
          'd1',
          tr('heroes.maren.mastery.3.nodes.d1.name'),
          tr('heroes.maren.mastery.3.nodes.d1.d'),
          (s) => {
            s.armor += 0.04;
          },
          20,
        ),
        node(
          'd2',
          tr('heroes.maren.mastery.3.nodes.d2.name'),
          tr('heroes.maren.mastery.3.nodes.d2.d'),
          (s) => {
            s.maxHp += 15;
          },
          40,
        ),
        node(
          'd3',
          tr('heroes.maren.mastery.3.nodes.d3.name'),
          tr('heroes.maren.mastery.3.nodes.d3.d'),
          (s) => {
            s.lowGuard = Math.max(s.lowGuard || 0, 0.2);
          },
          75,
        ),
      ],
    },
  ],

  *attack(p, n) {
    const d = [26, 26, 38][n];
    face(p);
    p.lunge(n === 2 ? 4.5 : 6);
    if (n < 2) {
      const s = n ? 1 : -1;
      pose(p, both(-1.0 * s, -1.3, 1.2));
      yield* w(p, 0.07);
      pose(p, both(1.1 * s, -1.45, 1.4), 34);
      swing(p, { dmg: d, arc: 2.5, r: 2.9, dir: s, kb: 5 });
      yield* w(p, 0.17);
    } else {
      pose(p, both(-0.4, -0.9, 0.7, -0.1));
      yield* w(p, 0.13);
      pose(p, both(0.25, -1.55, 1.55, 0.35), 36);
      swing(p, {
        dmg: d,
        arc: p.st.f_ring ? TAU : 1.3,
        r: 3.3,
        kb: 9,
        heavy: true,
        dir: 1,
        d: 0.2,
        snd: 'swing2',
      });
      this.zap(p, 1);
      this.loose(p);
      yield* w(p, 0.27);
    }
  },

  loose(p) {
    const n = spend(p);
    if (!n) return;
    audio.play('fire', { v: 0.4, p: 1.5 });
    for (let i = 0; i < n; i++) {
      bolt(p, {
        off: (i - (n - 1) / 2) * 0.42,
        sp: 17,
        acc: 12,
        home: 7,
        dmg: 22 * (1 + (p.st.f_flame || 0)),
        r: 0.35,
        size: 0.34,
        life: 1.1,
        pc: 0.4,
        kb: 3,
        pierce: T(p).has('flames') ? 1 : 0,
        c: C.gold,
      });
    }
  },

  zap(p, m) {
    audio.play('bolt', { v: 0.45 });
    const k = T(p).has('split') ? [-0.22, 0, 0.22] : [0];
    for (const o of k) {
      bolt(p, {
        off: o,
        sp: 24,
        dmg: 20 * m,
        r: 0.35,
        size: 0.36,
        style: 'streak',
        life: 0.7,
        pc: 0.6 * m,
        kb: 4,
      });
    }
  },

  *special(p) {
    face(p);
    pose(p, both(-0.5, -2.3, 0.6, -0.15));
    yield* w(p, 0.13);
    pose(p, both(0.2, -1.4, 1.4, 0.3), 32);
    audio.play('throw', { v: 0.6 });
    const R = T(p).has('wideorb') ? 3 : 2.05;
    const fire = T(p).has('wideorb')
      ? (q) => zone({ x: q.x, z: q.z, r: R * 0.8, dur: 2.5, every: 0.4, own: 0, dmg: 7, c: col(p, 'special') })
      : null;
    bolt(p, {
      src: 'special',
      sp: 14,
      dmg: 50,
      r: 0.45,
      size: 0.5,
      boom: R,
      life: 0.85,
      kb: 9,
      onEnd: fire,
      lit: 1,
    });
    if (T(p).has('orbs3')) {
      for (const o of [-0.45, 0.45]) {
        bolt(p, {
          off: o,
          src: 'special',
          sp: 12,
          dmg: 18,
          r: 0.35,
          size: 0.34,
          boom: 1.3,
          life: 0.7,
          kb: 5,
          pc: 0.4,
        });
      }
    }
    yield* w(p, 0.24);
  },

  *omAttack(p) {
    face(p);
    pose(p, both(0.1, -1.55, 1.55, 0.25), 40);
    const c = col(p, 'attack');
    const L = 15;
    audio.play('beam', { v: 0.9 });
    fx.shake(0.45);
    p.lunge(-7);
    for (const o of T(p).has('twinbeam') ? [-0.28, 0, 0.28] : [0]) {
      const a = p.yaw + o;
      const x = p.x + Math.sin(a) * 1.2;
      const z = p.z + Math.cos(a) * 1.2;
      hitLine(x, z, a, L, 0.95, o ? 54 : 96, 'attack', { om: 1, kb: 11, heavy: true, pc: 2 });
      for (const [ww, dd] of [
        [1.7, 0.3],
        [0.7, 0.4],
      ]) {
        fx.bolt(x, 1.1, z, x + Math.sin(a) * L, 1.1, z + Math.cos(a) * L, c, dd, ww, 3);
      }
      for (let i = 1; i < 6; i++) {
        fx.light(x + Math.sin(a) * i * 2.4, 1, z + Math.cos(a) * i * 2.4, c, 5, 0.3, 2);
      }
    }
    yield* w(p, 0.34);
  },

  *omSpecial(p) {
    face(p);
    pose(p, both(0.2, -1.5, 1.4, 0.3), 32);
    const c = col(p, 'special');
    const R = T(p).has('wideorb') ? 5 : 3.9;
    audio.play('fire', { v: 0.9 });
    bolt(p, {
      src: 'special',
      sp: 8.5,
      dmg: 125,
      r: 0.8,
      size: 1.05,
      boom: R,
      life: 1.1,
      kb: 16,
      om: 1,
      pc: 2.2,
      lit: 1,

      draw: (q, dt) => {
        fx.rune(q.x, q.z, 1.6, c, 0.7, 1, 4);
        eachIn(q.x, q.z, 3.2, (e) => {
          if (!e.boss) {
            const a = angOf(q.x - e.x, q.z - e.z);
            const k = (22 * dt) / (e.def?.mass || 1);
            e.kx += Math.sin(a) * k;
            e.kz += Math.cos(a) * k;
          }
        });
      },

      onEnd: () => {
        fx.shake(0.7);
        hitstop(0.08);
      },
    });
    yield* w(p, 0.3);
  },

  cast(p, om) {
    const t = p.aimPoint(8.5);
    const c = p.slotCol.cast || C.gold;
    audio.play('spawn', { v: 0.8, p: 1.3 });
    fx.bolt(p.x, 1.4, p.z, t.x, 1.4, t.z, c, 0.25, 0.4, 3);
    const look = (z, k, a, c, R) => {
      fx.rune(z.x, z.z, R, c, a * 0.95, 1, 0.8);
      fx.orb(z.x, 1.5 + Math.sin(z.t * 4) * 0.12, z.z, 0.6, c, a * 1.4);
      fx.glow(z.x, 1.5, z.z, 1.6, c, a * 0.5);
      fx.pool(z.x, z.z, R * 1.2, c, 0.25 * a);
      fx.lamp(z.x, 1.8, z.z, c, R * 2, 1.6 * a);
    };
    const z = lamp(p, { ...t, r: om ? 3.7 : 2.8, dmg: 9, c: C.gold, draw: look });
    const R = z.r;
    if (T(p).has('twinlamp')) {
      zone({
        x: p.x,
        z: p.z,
        r: 2,
        own: 0,
        dur: 3.2,
        every: 0.5,
        dmg: 7,
        src: 'cast',
        c,
        draw: (q, k, a) => look(q, k, a * 0.8, c, 2),
      });
    }
    if (om) {
      hazard({
        own: 0,
        hide: true,
        x: t.x,
        z: t.z,
        r: R,
        delay: 0.5,

        draw: (h, k) => {
          fx.circ(h.x, h.z, R, c, 0.8, k);
          fx.glow(h.x, 1.5, h.z, 1 + k * 2, c, k);
        },

        fn: (h) => {
          fx.boom(h.x, h.z, R, c, 1.2);
          fx.bolt(h.x, 0, h.z, h.x, 9, h.z, c, 0.5, 1.5, 3);
          audio.play('boom', { x: h.x, z: h.z, v: 0.9 });
          hitCircle(h.x, h.z, R, 95, 'cast', { om: 1, heavy: true, kb: 6, pc: 2, stag: 0.6 });
          z.t = Math.max(z.t, z.dur - 2.5);
        },
      });
    }
  },

  dash: {
    style: tr('heroes.maren.dash.style'),
    t: 0.19,
    v: 27,
    inv: 0.27,
    cd: 0.45,
    n: 1,

    start(p) {
      if (T(p).has('echo')) {
        const c = p.slotCol.dash || C.gold;
        hazard({
          own: 0,
          hide: true,
          x: p.x,
          z: p.z,
          r: 2.2,
          delay: 0.45,
          dmg: 34,
          src: 'dash',
          c,

          draw: (h, k) => {
            fx.orb(h.x, 1, h.z, 0.4 + k * 0.5, c, 1.2);
            fx.circ(h.x, h.z, 2.2, c, 0.5, k);
          },

          o: { heavy: true, kb: 7 },
        });
      }
      p.fed = false;
    },

    during(p) {
      if (!p.fed && G.enemies.some((e) => alive(e) && !e.ghost && gap(e, p.x, p.z) < 0.7)) {
        p.fed = true;
        p.gainLumen(6);
        fx.wave(p.x, p.z, 1.6, C.gold, 0.25);
      }
    },
  },

  *dashAttack(p) {
    p.lunge(8);
    pose(p, both(0.15, -1.55, 1.55, 0.5), 50);
    const c = col(p, 'attack');
    const a = p.yaw;
    const L = 4 * (1 + p.st.reach);
    audio.play('swing2', { v: 0.7, p: 1.1 });
    fx.bolt(p.x, 1.1, p.z, p.x + Math.sin(a) * L, 1.1, p.z + Math.cos(a) * L, c, 0.2, 0.9, 3);
    fx.wave(p.x + Math.sin(a) * L * 0.8, p.z + Math.cos(a) * L * 0.8, 1.3, c, 0.2);
    hitLine(p.x, p.z, a, L, 0.8, 28, 'attack', { pc: 1, kb: 8 });
    yield* w(p, 0.18);
  },

  novas: {
    flare: {
      name: tr('heroes.maren.novas.flare.name'),
      icon: 'flare',
      chips: [
        ['might', '240', 'damage'],
        ['area', '', tr('heroes.maren.novas.flare.chips.1.2')],
      ],
      d: tr('heroes.maren.novas.flare.d'),

      *run(p) {
        audio.play('nova');
        fx.shake(1);
        fx.climax(p.x, p.z, 1);
        fx.punch(3);
        hitstop(0.09);
        input.rumble(250, 0.9, 0.6);
        G.slow = 0.25;
        G.slowT = 0.35;
        for (const e of G.proj) if (e.own) e.life = 0;
        for (const [r, d] of [
          [9, 0.7],
          [7, 0.5],
          [4.5, 0.35],
        ]) {
          fx.wave(p.x, p.z, r, C.gold, d, 0.09, 1.2);
        }
        fx.boom(p.x, p.z, 7.5, C.gold, 1.1);
        fx.burst({ n: 60, x: p.x, z: p.z, c: C.gold, sp: 20, up: 8, life: 0.9 });
        hitCircle(p.x, p.z, 8.5, 240, 'nova', { heavy: true, kb: 18, stag: 1 });
        yield* w(p, 0.35);
      },
    },
    lance: {
      name: tr('heroes.maren.novas.lance.name'),
      icon: 'lance',
      chips: [
        ['clock', '2.6 s', tr('heroes.maren.novas.lance.chips.0.2')],
        ['reach', '', tr('heroes.maren.novas.lance.chips.1.2')],
      ],
      d: tr('heroes.maren.novas.lance.d'),

      *run(p) {
        let k = 0;
        let h = 0;
        p.free = 0.35;
        const L = 17;
        while (k < 2.6) {
          const dt = G.dt;
          k += dt;
          h -= dt;
          p.yaw = p.aim;
          pose(p, (r) => {
            r.set('armL', -1.6, 0, 0);
            r.set('foreL', 0);
            r.set('torso', 0.2, -0.3);
            r.set('armR', 0.4, 0, -0.5);
          });
          const a = p.yaw;
          const x = p.x + Math.sin(a) * 0.9;
          const z = p.z + Math.cos(a) * 0.9;
          const X = x + Math.sin(a) * L;
          const Z = z + Math.cos(a) * L;
          fx.ray(FLOW.light, x, 1.2 + fx.H(x, z), z, X, 1.2 + fx.H(X, Z), Z, 0.85 + Math.sin(k * 50) * 0.08, C.gold);
          for (let i = 0; i < 5; i++) {
            fx.lamp(x + Math.sin(a) * i * 3, 1, z + Math.cos(a) * i * 3, C.gold, 5, 1.6);
          }
          fx.shakeA = Math.max(fx.shakeA, 0.28);
          if (h <= 0) {
            h = 0.1;
            audio.play('beam', { v: 0.35, p: 0.8, gap: 0.09 });
            hitLine(x, z, a, L, 1.1, 24, 'nova', { soft: true, kb: 3, pc: 0.3 });
          }
          yield;
        }
        p.free = 0;
      },
    },
  },
  callings: {
    keeper: {
      name: tr('heroes.maren.callings.keeper.name'),
      icon: 'cast',
      scene: 'wick',
      c: 0xffc65a,
      line: tr('heroes.maren.callings.keeper.line'),
      steps: {
        k0: {
          icon: 'shield',
          name: tr('heroes.maren.callings.keeper.steps.k0.name'),
          d: tr('heroes.maren.callings.keeper.steps.k0.d.block1HitIn'),

          st: (s) => {
            s.roomBarrier += 1;
            s.maxHp += 20;
          },

          hurt: () => {
            const p = G.player;
            fx.wave(p.x, p.z, 4.2, C.gold, 0.35);
            later(0.02, () => hitCircle(p.x, p.z, 4, 45, 'thorns', { c: C.gold, kb: 12 }));
          },
        },
        k1: {
          icon: 'hearth',
          name: tr('heroes.maren.callings.keeper.steps.k1.name'),
          d: 'Below 40% life, take <b>35%</b> less damage.',
          st: (s) => {
            s.lowGuard = Math.max(s.lowGuard || 0, 0.35);
          },
        },
        k2: {
          icon: 'cast',
          name: tr('heroes.maren.callings.keeper.steps.k2.name'),
          d: 'Standing inside your Cast restores <b>2</b> life with each pulse.',

          castTick: (z) => {
            const p = G.player;
            if (hypot(p.x - z.x, p.z - z.z) < z.r) heal(2);
          },
        },
        k3: {
          icon: 'bell',
          name: tr('heroes.maren.callings.keeper.steps.k3.name'),
          d: 'When your barrier breaks, foes nearby take <b>120</b> damage and are stunned for 1.6 s.',
          st: (s) => {
            s.barrierBlast = 120;
          },
        },
        k4: {
          icon: 'toughness',
          name: tr('heroes.maren.callings.keeper.steps.k4.name'),
          d: tr('heroes.maren.callings.keeper.steps.k4.d.n12DefenseEvery10'),

          st: (s) => {
            s.armor += 0.12;
            s.killHeal += 0.5;
          },
        },
        kc: {
          cap: 1,
          icon: 'wick',
          name: tr('heroes.maren.callings.keeper.steps.kc.name'),
          d: tr('heroes.maren.callings.keeper.steps.kc.d.gainASecondWick'),
          gain: (p) => {
            p.wicks++;
          },
          st: (s) => {
            s.maxHp += 30;
          },

          tick: (p, dt) => {
            if (p.barrier > 0) {
              p.barT = 0;
            } else if (G.run?.state === ROOM_STATE.FIGHT && (p.barT = (p.barT || 0) + dt) > 20) {
              p.barT = 0;
              p.barrier = 1;
              audio.play('ready', { v: 0.5 });
            }
          },
        },
      },
    },
    star: {
      name: tr('heroes.maren.callings.star.name'),
      icon: 'nova',
      scene: 'night',
      c: 0x8ab4ff,
      line: tr('heroes.maren.callings.star.line'),
      steps: {
        s0: {
          icon: 'orrery',
          name: tr('heroes.maren.callings.star.steps.s0.name'),
          d: tr('heroes.maren.callings.star.steps.s0.d.movesCost25Less'),

          st: (s) => {
            s.omCost -= 0.25;
            s.novaGain += 0.3;
            s.maxLumen += 15;
          },
        },
        s1: {
          icon: 'meteors',
          name: tr('heroes.maren.callings.star.steps.s1.name'),
          d: tr('heroes.maren.callings.star.steps.s1.d.eachMoveCalls3'),

          omega: (p) => {
            const seen = new Set();
            for (let i = 0; i < 3; i++) {
              const e = nearest(p.x, p.z, 13, seen) || nearest(p.x, p.z, 13);
              if (!e) break;
              seen.add(e);
              hazard({
                x: e.x,
                z: e.z,
                r: 1.7,
                own: 0,
                delay: 0.42 + i * 0.13,
                dmg: 55,
                src: 'burst',
                c: C.gold,

                follow: (o) => {
                  if (alive(e) && o.t < 0.25) {
                    o.x = e.x;
                    o.z = e.z;
                  }
                },

                draw: (o, k) => {
                  fx.streak(
                    o.x + (1 - k) * 4,
                    0.4 + (1 - k) * 11,
                    o.z - (1 - k) * 2,
                    0.5,
                    1.5,
                    -0.25,
                    0.36,
                    C.gold,
                    1.6,
                  );
                },
              });
            }
          },
        },
        s2: {
          icon: 'lumen',
          name: tr('heroes.maren.callings.star.steps.s2.name'),
          d: tr('heroes.maren.callings.star.steps.s2.d.criticalHitsRestore3'),
          st: (s) => {
            s.crit += 0.06;
          },
          crit: () => G.player.gainLumen(3),
        },
        s3: {
          icon: 'lantern',
          name: tr('heroes.maren.callings.star.steps.s3.name'),
          d: tr('heroes.maren.callings.star.steps.s3.d.castIsReady45'),

          st: (s) => {
            s.castHaste = 0.45;
            s.castR += 0.25;
          },
        },
        s4: {
          icon: 'reach',
          name: tr('heroes.maren.callings.star.steps.s4.name'),
          d: tr('heroes.maren.callings.star.steps.s4.d.foesFarFromYou'),

          st: (s) => {
            s.far += 0.25;
            s.lumRegen += 2;
          },
        },
        sc: {
          cap: 1,
          icon: 'eclipse',
          name: tr('heroes.maren.callings.star.steps.sc.name'),
          d: tr('heroes.maren.callings.star.steps.sc.d.for7SAfter'),
          st: (s) => {
            s.zenith = 7;
          },
        },
      },
    },
  },
};
