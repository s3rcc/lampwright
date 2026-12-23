// MAREN, the last Lampwright. Wickstaff. Stores flames with every skill, then looses them all at the end of a combo.
import { G, hitstop, later } from '../../core/state.js';
import { input } from '../../core/input.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { TAU, angOf, hypot } from '../../core/utils.js';
import { C, hitCircle, hitLine, hazard, zone, eachIn, heal, nearest, alive, gap } from '../combat.js';
import { T, w, col, face, swing, bolt, pose, both, lamp, gain, spend, tm, aspect, node } from '../kit.js';

export default {
  name: 'Maren',
  title: 'The Last Lampwright',
  weapon: 'Wickstaff',
  arm: 'staff',
  role: 'Balanced',
  icon: 'wick',
  cost: 0,
  size: 1,
  rate: [3, 3, 4, 3],
  line: 'Seven went down. I am the one who came to look for them.',
  blurb: 'Sweeps up close, bolts at range, and always has a flame to spare. A good first lamp.',
  base: { life: 100, lumen: 60, speed: 6.9, regen: 4, armor: 0.06 },
  trait: {
    name: 'Pilot Light',
    icon: 'ember',
    max: 3,
    pips: 1,
    d: 'Special, Cast and every Ω move light a flame, up to 3. Your third Attack looses them all as seeking bolts, 22 damage each.',
    used: (p, k) => {
      if (k === 'special' || k === 'cast') gain(p, 1);
    },
    omega: (p) => gain(p, 1),
  },
  combo: 3,
  range: 2.9,
  castCd: 2.4,
  sk: {
    attack: ['Sweep and Bolt', 'Two wide sweeps, then a thrust that fires a bolt.'],
    special: ['Lantern Orb', 'Lob an orb that bursts on impact.'],
    cast: ['Thrown Lantern', 'A ring of light that slows and burns.'],
    dash: ['Lamp-step', 'Quick and even. Passing through a foe restores 6 Lumen.'],
    omA: ['Sunbeam', 15, 0.55, 'A beam through everything in line.'],
    omS: ['Small Sun', 22, 0.75, 'A slow sun that drags foes in, then bursts.'],
    omC: ['Shatterglass', 25, 0.6, 'The lantern bursts for 95 damage.'],
  },
  aspects: [
    aspect(
      'base',
      'First Wick',
      'The staff every Lampwright is given. All damage +12%.',
      (s) => {
        s.all += 0.12;
      },
      0xffb040,
      0,
    ),
    aspect(
      'moon',
      'Moonlit Taper',
      'Ω moves cost 30% less and deal +20% damage. Attacks -10%.',
      (s) => {
        s.omCost -= 0.3;
        s.omega += 0.2;
        s.attack -= 0.1;
      },
      0x9ab8ff,
    ),
    aspect(
      'coil',
      'Storm Coil',
      'Every attack fires a bolt, not just the last. Special -15%.',
      (s) => {
        s.special -= 0.15;
        s.f_coil = 1;
      },
      0xffe14a,
    ),
  ],
  techs: [
    tm('split', 'star', 'Split Flame', 'Bolts split into 3.'),
    tm('wideorb', 'area', 'Swollen Orb', 'Orb blast radius +45% and it burns the ground.'),
    tm('twinbeam', 'dawn', 'Prism Lens', 'Sunbeam fires three beams.'),
    tm('quickwick', 'bolt', 'Quick Wick', 'Attack speed +22%.'),
    tm('orbs3', 'orrery', 'Orbit Orbs', 'Lantern Orb throws 2 extra small orbs.'),
    tm('flames', 'ember', 'Crowded Wick', 'Pilot Light holds 5 flames, and each one pierces a foe.'),
    tm('echo', 'flare', 'After-image', 'Lamp-step leaves a light behind that bursts for 34 damage.'),
    tm('twinlamp', 'lantern', 'Second Lantern', 'Cast drops another, smaller lantern at your feet.'),
  ],

  tech: (p, s) => {
    if (T(p).has('quickwick')) s.atkSpeed += 0.22;
    if (T(p).has('flames')) s.trMax += 2;
  },

  mastery: [
    {
      name: 'The Staff',
      icon: 'attack',
      nodes: [
        node(
          'a1',
          'Worn Grip',
          'Attack deals +10% damage.',
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          'Bright Lens',
          'Ω moves deal +12% damage.',
          (s) => {
            s.omega += 0.12;
          },
          40,
        ),
        node(
          'a3',
          'Full Circle',
          'Your third hit sweeps all the way round.',
          (s) => {
            s.f_ring = 1;
          },
          75,
        ),
      ],
    },
    {
      name: 'The Flame',
      icon: 'ember',
      nodes: [
        node(
          'b1',
          'Good Oil',
          '+10 max life and +10 max Lumen.',
          (s) => {
            s.maxHp += 10;
            s.maxLumen += 10;
          },
          20,
        ),
        node(
          'b2',
          'Hungry Flames',
          'Pilot Light bolts deal +60% damage.',
          (s) => {
            s.f_flame = 0.6;
          },
          40,
        ),
        node(
          'b3',
          'Lit Already',
          'Begin every chamber with a full Pilot Light.',
          (s) => {
            s.f_start = 1;
          },
          75,
        ),
      ],
    },
    {
      name: 'The Lamp',
      icon: 'nova',
      nodes: [
        node(
          'c1',
          'Clean Glass',
          'Cast deals +15% damage and reaches 10% further.',
          (s) => {
            s.cast += 0.15;
            s.castR += 0.1;
          },
          20,
        ),
        node(
          'c2',
          'Quick to Dawn',
          'Nova charges 15% faster.',
          (s) => {
            s.novaGain += 0.15;
          },
          40,
        ),
        node('c3', 'Learn Sunlance', 'A second Nova to choose from.', () => {}, 75),
      ],
    },
    {
      name: 'The Coat',
      icon: 'shield',
      nodes: [
        node(
          'd1',
          'Waxed Wool',
          '+4% Defense.',
          (s) => {
            s.armor += 0.04;
          },
          20,
        ),
        node(
          'd2',
          'Stout Boots',
          '+15 max life.',
          (s) => {
            s.maxHp += 15;
          },
          40,
        ),
        node(
          'd3',
          'Not Tonight',
          'Below 40% life, take 20% less damage.',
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
      if (p.st.f_coil) this.zap(p, 0.7);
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
    style: 'Step',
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
      name: 'Solar Flare',
      icon: 'flare',
      chips: [
        ['might', '240', 'damage'],
        ['area', '', 'All around you'],
      ],
      d: 'Burst outward for 240 damage, clearing enemy shots.',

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
      name: 'Sunlance',
      icon: 'lance',
      chips: [
        ['clock', '2.6 s', 'of beam'],
        ['reach', '', 'Aim it yourself'],
      ],
      d: 'A beam follows your aim for 2.6 s, burning all it touches.',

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
          fx.beam(x, 1.2, z, X, 1.2, Z, 1.3 + Math.sin(k * 50) * 0.15, C.gold, 1.3);
          fx.beam(x, 1.2, z, X, 1.2, Z, 0.5, C.white, 1.5);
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
      name: 'The Keeper',
      icon: 'cast',
      scene: 'wick',
      c: 0xffc65a,
      line: 'Hold the light. Let them break on it.',
      steps: {
        k0: {
          icon: 'shield',
          name: "Keeper's Oath",
          d: 'Block <b>1</b> hit in each chamber. <b>+20</b> max life. When something hurts you, a ring of light strikes back for <b>45</b>.',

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
          name: 'Banked Fire',
          d: 'Below 40% life, take <b>35%</b> less damage.',
          st: (s) => {
            s.lowGuard = Math.max(s.lowGuard || 0, 0.35);
          },
        },
        k2: {
          icon: 'cast',
          name: 'Long Burning',
          d: 'Standing inside your Cast restores <b>2</b> life with each pulse.',

          castTick: (z) => {
            const p = G.player;
            if (hypot(p.x - z.x, p.z - z.z) < z.r) heal(2);
          },
        },
        k3: {
          icon: 'bell',
          name: 'Returned Blow',
          d: 'When your barrier breaks, foes nearby take <b>120</b> damage and are stunned for 1.6 s.',
          st: (s) => {
            s.barrierBlast = 120;
          },
        },
        k4: {
          icon: 'toughness',
          name: 'Stone Lamp',
          d: '<b>+12%</b> Defense. Every <b>10</b> kills restore 5 life.',

          st: (s) => {
            s.armor += 0.12;
            s.killHeal += 0.5;
          },
        },
        kc: {
          cap: 1,
          icon: 'wick',
          name: 'Undying Flame',
          d: 'Gain a <b>Second Wick</b> now. <b>+30</b> max life. Your barrier returns every 20 seconds.',
          gain: (p) => {
            p.wicks++;
          },
          st: (s) => {
            s.maxHp += 30;
          },

          tick: (p, dt) => {
            if (p.barrier > 0) {
              p.barT = 0;
            } else if (G.run?.state === 'fight' && (p.barT = (p.barT || 0) + dt) > 20) {
              p.barT = 0;
              p.barrier = 1;
              audio.play('ready', { v: 0.5 });
            }
          },
        },
      },
    },
    star: {
      name: 'The Stargazer',
      icon: 'nova',
      scene: 'night',
      c: 0x8ab4ff,
      line: 'Seven stars fell. You remember how it is done.',
      steps: {
        s0: {
          icon: 'orrery',
          name: "Stargazer's Chart",
          d: 'Ω moves cost <b>25%</b> less. Nova charges <b>30%</b> faster. <b>+15</b> max Lumen.',

          st: (s) => {
            s.omCost -= 0.25;
            s.novaGain += 0.3;
            s.maxLumen += 15;
          },
        },
        s1: {
          icon: 'meteors',
          name: 'Falling Stars',
          d: 'Each Ω move calls <b>3</b> stars onto nearby foes for <b>55</b> damage each.',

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
          name: 'Open Sky',
          d: 'Critical hits restore <b>3</b> Lumen. <b>+6%</b> critical chance.',
          st: (s) => {
            s.crit += 0.06;
          },
          crit: () => G.player.gainLumen(3),
        },
        s3: {
          icon: 'lantern',
          name: 'Second Lamp',
          d: 'Cast is ready <b>45%</b> sooner and its ring is <b>25%</b> wider.',

          st: (s) => {
            s.castHaste = 0.45;
            s.castR += 0.25;
          },
        },
        s4: {
          icon: 'reach',
          name: 'Far Light',
          d: 'Foes far from you take <b>+25%</b> damage. <b>+2</b> Lumen each second.',

          st: (s) => {
            s.far += 0.25;
            s.lumRegen += 2;
          },
        },
        sc: {
          cap: 1,
          icon: 'eclipse',
          name: 'Zenith',
          d: 'For <b>7 s</b> after a Nova, Lumen never runs out and you deal <b>+40%</b> damage.',
          st: (s) => {
            s.zenith = 7;
          },
        },
      },
    },
  },
};
