// SORREL, the Candle Thief. Twin Snuffers. Gets behind you, and gets paid.
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { rand, TAU, angOf, hypot } from '../../core/utils.js';
import { C } from '../combat/colors.js';
import { hitCircle, hitLine, damageEnemy } from '../combat/blows.js';
import { nearest, alive, gap } from '../combat/space.js';
import { status } from '../combat/status.js';
import { shoot } from '../combat/projectiles.js';
import { dropGold } from '../setpieces.js';
import { T, w, col, face, swing, bolt, pose, duo, low, lamp, inLamp, gain, say, tm, aspect, node } from '../kit.js';
import { tr } from '../../lang/index.js';

/** the gauge is full: for a moment, nobody can see them coming */
const unseen = (p) => {
  p.tr = 0;
  p.sure = 1.5 + (T(p).has('shade') ? 1.2 : 0);
  audio.play('ready', { v: 0.7, p: 0.8 });
  fx.burst({ n: 14, x: p.x, z: p.z, c: C.dark, kind: 2, size: 0.6, sp: 3, up: 2, life: 0.7, a: 0.5 });
  fx.wave(p.x, p.z, 2.6, p.col, 0.35);
  say(p, tr('heroes.unseen.unseen'), p.col);
  if (p.st.f_veil) {
    p.dashCd = 0;
    p.dashN = 0;
    p.rushT = Math.max(p.rushT, 2);
  }
  if (p.st.f_burst) {
    later(0.05, () => {
      fx.boom(p.x, p.z, 5.5, C.moth, 0.9);
      hitCircle(p.x, p.z, 6, 90, 'burst', { c: C.moth });
    });
  }
};

export default {
  name: tr('heroes.sorrel.name'),
  title: tr('heroes.sorrel.title'),
  weapon: tr('heroes.sorrel.weapon'),
  arm: 'daggers',
  role: tr('heroes.sorrel.role'),
  icon: 'thief',
  cost: 0,
  size: 0.94,
  rate: [2, 5, 1, 2],
  line: tr('heroes.sorrel.line'),
  blurb: tr('heroes.sorrel.blurb'),
  base: {
    life: 80,
    lumen: 50,
    speed: 7.6,
    regen: 4,
    armor: 0,

    st: (s) => {
      s.crit += 0.04;
      s.dodge += 0.06;
    },
  },
  trait: {
    name: tr('heroes.sorrel.trait.name'),
    icon: 'cloak',
    max: 8,
    pips: 1,
    d: tr('heroes.sorrel.trait.d'),
    hit: (p, e, d, src, o, back, crit) => {
      if (p.sure <= 0 && (back || crit) && gain(p, 1)) unseen(p);
    },
    kill: (p) => {
      if (p.sure > 0 && T(p).has('shade')) p.sure += 0.4;
    },
  },
  combo: 5,
  range: 2.2,
  castCd: 2.6,
  sk: {
    attack: [tr('heroes.sorrel.sk.attack.0'), tr('heroes.sorrel.sk.attack.1')],
    special: [tr('heroes.sorrel.sk.special.0'), tr('heroes.sorrel.sk.special.1')],
    cast: [tr('heroes.sorrel.sk.cast.0'), tr('heroes.sorrel.sk.cast.1')],
    dash: [tr('heroes.sorrel.sk.dash.0'), tr('heroes.sorrel.sk.dash.1')],
    omA: [tr('heroes.sorrel.sk.omA.0'), 12, 0.4, tr('heroes.sorrel.sk.omA.3')],
    omS: [tr('heroes.sorrel.sk.omS.0'), 18, 0.6, tr('heroes.sorrel.sk.omS.3')],
    omC: [tr('heroes.sorrel.sk.omC.0'), 22, 0.5, tr('heroes.sorrel.sk.omC.3')],
  },
  aspects: [
    aspect(
      'base',
      tr('heroes.sorrel.aspects.base.name'),
      tr('heroes.sorrel.aspects.base.d'),
      (s) => {
        s.backstab += 0.25;
      },
      0xff7aa0,
      0,
    ),
    aspect(
      'viper',
      tr('heroes.sorrel.aspects.viper.name'),
      tr('heroes.sorrel.aspects.viper.d'),
      (s) => {
        s.crit += 0.12;
        s.maxHp -= 10;
      },
      0x7ce04a,
    ),
    aspect(
      'mist',
      tr('heroes.sorrel.aspects.mist.name'),
      tr('heroes.sorrel.aspects.mist.d'),
      (s) => {
        s.dodge += 0.1;
        s.speed += 0.1;
      },
      0x7fe8ff,
    ),
  ],
  techs: [
    tm('flurry', 'haste', tr('heroes.sorrel.techs.flurry.name'), tr('heroes.sorrel.techs.flurry.d')),
    tm('pierce', 'claw', tr('heroes.sorrel.techs.pierce.name'), tr('heroes.sorrel.techs.pierce.d')),
    tm('blinkx', 'dash', tr('heroes.sorrel.techs.blinkx.name'), tr('heroes.sorrel.techs.blinkx.d')),
    tm('finisher', 'crown', tr('heroes.sorrel.techs.finisher.name'), tr('heroes.sorrel.techs.finisher.d')),
    tm('homing', 'mark', tr('heroes.sorrel.techs.homing.name'), tr('heroes.sorrel.techs.homing.d')),
    tm('shade', 'cloak', tr('heroes.sorrel.techs.shade.name'), tr('heroes.sorrel.techs.shade.d')),
    tm('smokebomb', 'haze', tr('heroes.sorrel.techs.smokebomb.name'), tr('heroes.sorrel.techs.smokebomb.d')),
    tm('turned', 'thief', tr('heroes.sorrel.techs.turned.name'), tr('heroes.sorrel.techs.turned.d')),
  ],
  tech: (p, s) => {
    if (T(p).has('flurry')) s.atkSpeed += 0.25;
  },
  mastery: [
    {
      name: tr('heroes.sorrel.mastery.0.name'),
      icon: 'claw',
      nodes: [
        node(
          'a1',
          tr('heroes.sorrel.mastery.0.nodes.a1.name'),
          tr('heroes.sorrel.mastery.0.nodes.a1.d'),
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          tr('heroes.sorrel.mastery.0.nodes.a2.name'),
          tr('heroes.sorrel.mastery.0.nodes.a2.d'),
          (s) => {
            s.f_knives = (s.f_knives || 0) + 2;
          },
          40,
        ),
        node(
          'a3',
          tr('heroes.sorrel.mastery.0.nodes.a3.name'),
          tr('heroes.sorrel.mastery.0.nodes.a3.d'),
          (s) => {
            s.critDmg += 0.35;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.sorrel.mastery.1.name'),
      icon: 'cloak',
      nodes: [
        node(
          'b1',
          tr('heroes.sorrel.mastery.1.nodes.b1.name'),
          tr('heroes.sorrel.mastery.1.nodes.b1.d'),
          (s) => {
            s.speed += 0.06;
          },
          20,
        ),
        node(
          'b2',
          tr('heroes.sorrel.mastery.1.nodes.b2.name'),
          tr('heroes.sorrel.mastery.1.nodes.b2.d'),
          (s) => {
            s.trMax -= 2;
          },
          40,
        ),
        node(
          'b3',
          tr('heroes.sorrel.mastery.1.nodes.b3.name'),
          tr('heroes.sorrel.mastery.1.nodes.b3.d'),
          (s) => {
            s.dashes += 1;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.sorrel.mastery.2.name'),
      icon: 'haze',
      nodes: [
        node(
          'c1',
          tr('heroes.sorrel.mastery.2.nodes.c1.name'),
          tr('heroes.sorrel.mastery.2.nodes.c1.d'),
          (s) => {
            s.castDur += 1.5;
          },
          20,
        ),
        node(
          'c2',
          tr('heroes.sorrel.mastery.2.nodes.c2.name'),
          tr('heroes.sorrel.mastery.2.nodes.c2.d'),
          (s) => {
            s.novaGain += 0.15;
          },
          40,
        ),
        node('c3', tr('heroes.sorrel.mastery.2.nodes.c3.name'), tr('heroes.sorrel.mastery.2.nodes.c3.d'), () => {}, 75),
      ],
    },
    {
      name: tr('heroes.sorrel.mastery.3.name'),
      icon: 'cloak',
      nodes: [
        node(
          'd1',
          tr('heroes.sorrel.mastery.3.nodes.d1.name'),
          tr('heroes.sorrel.mastery.3.nodes.d1.d'),
          (s) => {
            s.armor += 0.04;
          },
          20,
        ),
        node(
          'd2',
          tr('heroes.sorrel.mastery.3.nodes.d2.name'),
          tr('heroes.sorrel.mastery.3.nodes.d2.d'),
          (s) => {
            s.dodge += 0.05;
          },
          40,
        ),
        node(
          'd3',
          tr('heroes.sorrel.mastery.3.nodes.d3.name'),
          tr('heroes.sorrel.mastery.3.nodes.d3.d'),
          (s) => {
            s.roomBarrier += 1;
          },
          75,
        ),
      ],
    },
  ],

  *attack(p, n) {
    face(p);
    p.lunge(n === 4 ? 8 : 4.5);
    const s = n % 2 ? 1 : -1;
    if (n < 4) {
      pose(p, duo([-0.7, 0.5], [-0.7, -0.5], -0.6 * s), 40);
      yield* w(p, 0.035);
      pose(p, s > 0 ? duo([-1.6, 0], [0.3, -0.4], -0.7) : duo([0.3, 0.4], [-1.6, 0], 0.7), 44);
      swing(p, {
        dmg: 14,
        arc: 1.9,
        r: 2.25,
        dir: s,
        kb: 2,
        pc: 0.6,
        snd: 'swing2',
        p: 1.1 + n * 0.05,
        tilt: 0.25 * s,
        d: 0.17,
        stag: 0.14,
      });
      yield* w(p, 0.115);
    } else {
      pose(p, duo([-2.4, 0.4], [-2.4, -0.4], 0, -0.2), 36);
      yield* w(p, 0.08);
      pose(p, duo([-1.1, -0.3], [-1.1, 0.3], 0, 0.5), 44);
      const F = T(p).has('finisher');
      swing(p, { dmg: F ? 52 : 28, arc: F ? TAU : 2.4, r: F ? 3 : 2.6, kb: 8, heavy: true, pc: 1.2, dir: 1 });
      swing(p, { dmg: 0.01, arc: 2.4, r: 2.4, kb: 0, dir: -1, v: 0, a: 0.8, pc: 0 });
      yield* w(p, 0.24);
    }
  },

  knife(p, off, dmg, o = {}) {
    bolt(p, {
      off,
      src: 'special',
      sp: 27,
      dmg: dmg * (T(p).has('pierce') ? 1.25 : 1),
      r: 0.25,
      size: 0.42,
      style: 'blade',
      life: 0.6,
      pierce: T(p).has('pierce') ? 2 : 0,
      home: T(p).has('homing') ? 7 : 0,
      kb: 2,
      pc: 0.45,
      ...o,
    });
  },

  *special(p) {
    face(p);
    pose(p, duo([-0.6, -0.9], [-0.6, 0.9], 0, 0), 40);
    yield* w(p, 0.06);
    pose(p, duo([-1.4, 0.8], [-1.4, -0.8], 0, 0.2), 40);
    audio.play('throw', { v: 0.55, p: 1.2 });
    const n = 5 + (p.st.f_knives || 0);
    for (let i = 0; i < n; i++) this.knife(p, (i - (n - 1) / 2) * 0.13, 14);
    yield* w(p, 0.2);
  },

  *omAttack(p) {
    for (let k = 0; k < (T(p).has('blinkx') ? 2 : 1); k++) {
      face(p);
      const a = p.yaw;
      const x0 = p.x;
      const z0 = p.z;
      const L = 6.5;
      p.inv = Math.max(p.inv, 0.35);
      pose(p, duo([-1.5, 0.9], [-1.5, -0.9], 0, 0.6), 50);
      audio.play('dash', { v: 0.8, p: 1.3 });
      let d = 0;
      while (d < L) {
        const s = Math.min(1.3, L - d);
        d += s;
        p.x += Math.sin(a) * s;
        p.z += Math.cos(a) * s;
        G.arena.collide(p, p.r);
        fx.burst({ n: 3, x: p.x, z: p.z, c: col(p, 'attack'), sp: 2 });
      }
      const l = hypot(p.x - x0, p.z - z0);
      fx.bolt(x0, 1, z0, p.x, 1, p.z, col(p, 'attack'), 0.35, 0.9, 3);
      p.ghost(x0, z0);
      yield* w(p, 0.09);
      hitLine(x0, z0, a, l, 1.35, 62, 'attack', { om: 1, heavy: true, kb: 3, pc: 1.8, crit: 0.15 });
      for (let i = 0; i < 4; i++) {
        fx.slash({
          x: x0 + (Math.sin(a) * l * (i + 0.5)) / 4,
          z: z0 + (Math.cos(a) * l * (i + 0.5)) / 4,
          ang: rand(TAU),
          arc: 2.5,
          r0: 0.3,
          r1: 1.9,
          c: col(p, 'attack'),
          d: 0.25,
          tilt: rand(-0.6, 0.6),
        });
      }
      fx.shake(0.3);
      yield* w(p, 0.16);
    }
  },

  *omSpecial(p) {
    pose(p, duo([-1.5, 1.4], [-1.5, -1.4], 0, 0), 40);
    audio.play('throw', { v: 0.8 });
    for (let r = 0; r < 2; r++) {
      const n = 12;
      for (let i = 0; i < n; i++) {
        this.knife(p, (i / n) * TAU + r * 0.26, 19, { sp: 15, acc: 18, home: 6, life: 1.25, om: 1 });
      }
      yield* w(p, 0.13);
    }
    yield* w(p, 0.1);
  },

  cast(p, om) {
    const c = p.slotCol.cast || C.moth;
    audio.play('spawn', { v: 0.7, p: 0.8 });
    fx.burst({
      n: 16,
      x: p.x,
      z: p.z,
      y: 0.5,
      c: C.dark,
      kind: 2,
      size: 0.9,
      sp: 5,
      up: 1.5,
      life: 0.9,
      a: 0.5,
    });
    const z = lamp(p, {
      x: p.x,
      z: p.z,
      r: 3,
      dmg: 7,
      dur: 3.8,
      c: C.moth,
      tick: (z) => {
        for (const e of G.enemies) if (alive(e) && gap(e, z.x, z.z) < z.r) status.dazzle(e, 1);
      },

      draw: (z, k, a, c, R) => {
        if (inLamp(p, z)) p.shroud = 0.15;
        fx.ring(z.x, z.z, R, c, a * 0.8, 0.07);
        fx.circ(z.x, z.z, R, c, a * 0.22, 1);
        fx.lamp(z.x, 1, z.z, c, R * 1.8, 0.8 * a);
        for (let i = 0; i < 2; i++) {
          const q = rand(TAU);
          const d = Math.sqrt(Math.random()) * R * 0.9;
          fx.burst({
            n: 1,
            x: z.x + Math.sin(q) * d,
            z: z.z + Math.cos(q) * d,
            y: rand(0.2, 1.1),
            c: i ? C.dark : [c[0] * 0.3, c[1] * 0.25, c[2] * 0.35],
            kind: 2,
            size: 0.8,
            sp: 0.5,
            up: 0.5,
            grav: -0.4,
            life: 0.8,
            a: 0.34 * a,
          });
        }
      },
    });
    if (om) {
      for (let i = 0; i < 10; i++) {
        later(0.12 + i * 0.05, () => {
          const e = nearest(z.x, z.z, 11, i % 3 ? new Set([this.last]) : undefined) || nearest(z.x, z.z, 11);
          const q = e ? angOf(e.x - z.x, e.z - z.z) + rand(-0.6, 0.6) : rand(TAU);
          this.last = e;
          audio.play('throw', { x: z.x, z: z.z, v: 0.35, p: 1.3 });
          shoot({
            x: z.x + Math.sin(q) * 0.6,
            z: z.z + Math.cos(q) * 0.6,
            ang: q,
            src: 'cast',
            sp: 21,
            dmg: 24,
            r: 0.35,
            size: 0.45,
            style: 'blade',
            life: 0.9,
            home: 9,
            kb: 2,
            pc: 0.5,
            om: 1,
            c,
          });
        });
      }
    }
  },

  /** a blink: too fast to see, and there is another one ready */
  dash: {
    style: tr('heroes.sorrel.dash.style'),
    t: 0.09,
    v: 46,
    inv: 0.22,
    cd: 0.6,
    n: 2,
    blink: 1,

    start(p) {
      fx.burst({
        n: 9,
        x: p.x,
        z: p.z,
        y: 0.9,
        c: C.dark,
        kind: 2,
        size: 0.55,
        sp: 2.4,
        up: 1,
        life: 0.6,
        a: 0.55,
      });
      if (T(p).has('smokebomb')) {
        fx.wave(p.x, p.z, 2.4, C.moth, 0.3);
        hitCircle(p.x, p.z, 2.4, 26, 'dash', { kb: 4, pc: 0.6 });
        for (const e of G.enemies) if (alive(e) && gap(e, p.x, p.z) < 2.4) status.dazzle(e, 2.5);
      }
      p.slipX = p.x;
      p.slipZ = p.z;
    },

    end(p) {
      p.ghost(p.slipX, p.slipZ);
      fx.burst({
        n: 6,
        x: p.x,
        z: p.z,
        y: 0.9,
        c: C.dark,
        kind: 2,
        size: 0.45,
        sp: 2,
        up: 1,
        life: 0.45,
        a: 0.45,
      });
    },
  },

  /** the strike out of a Slip, for whoever has learned Turned Around */
  slipped(p) {
    if (!T(p).has('turned')) return;
    p.shroud = 0.5;
    if (p.sure <= 0 && gain(p, 3)) unseen(p);
  },

  *dashAttack(p) {
    this.slipped(p);
    p.lunge(9);
    pose(p, low(duo([-1.6, 0.9], [-1.6, -0.9], 0, 0.55)), 55);
    yield* w(p, 0.03);
    for (const s of [1, -1]) {
      swing(p, {
        dmg: 18,
        arc: 2.1,
        r: 2.6,
        dir: s,
        kb: 1,
        pc: 0.7,
        crit: 0.25,
        tilt: 0.5 * s,
        d: 0.2,
        snd: 'swing2',
        p: 1.25,
      });
      pose(p, low(s > 0 ? duo([-1.4, -0.7], [-0.4, 0.5], 0.7) : duo([-0.4, -0.5], [-1.4, 0.7], -0.7)), 55);
      yield* w(p, 0.07);
    }
    yield* w(p, 0.06);
  },

  novas: {
    cuts: {
      name: tr('heroes.sorrel.novas.cuts.name'),
      icon: 'claw',
      chips: [
        ['attack', '14 × 32', 'damage'],
        ['cloak', '', tr('heroes.sorrel.novas.cuts.chips.1.2')],
      ],
      d: tr('heroes.sorrel.novas.cuts.d'),

      *run(p) {
        const x0 = p.x;
        const z0 = p.z;
        const c = col(p, 'nova');
        audio.play('nova', { v: 0.6, p: 1.3 });
        fx.wave(p.x, p.z, 10, C.moth, 0.6, 0.1);
        G.slow = 0.4;
        G.slowT = 0.2;
        for (let i = 0; i < 14; i++) {
          const l = G.enemies.filter((e) => alive(e) && !e.ghost && gap(e, x0, z0) < 10);
          if (!l.length) break;
          const e = l[i % l.length];
          const a = rand(TAU);
          const X = p.x;
          const Z = p.z;
          p.inv = 0.6;
          p.x = e.x + Math.sin(a) * (Math.min(e.r, 3) + 0.9);
          p.z = e.z + Math.cos(a) * (Math.min(e.r, 3) + 0.9);
          G.arena.collide(p, p.r);
          p.yaw = angOf(e.x - p.x, e.z - p.z);
          fx.bolt(X, 1, Z, p.x, 1, p.z, c, 0.22, 0.5, 3);
          pose(p, i % 2 ? duo([-1.6, 0], [0.3, -0.4], -0.8) : duo([0.3, 0.4], [-1.6, 0], 0.8), 70);
          fx.slash({
            x: e.x,
            z: e.z,
            y: 0.8 + rand(0, 0.8),
            ang: rand(TAU),
            arc: 2.7,
            r0: 0.4,
            r1: 2 + Math.min(2, e.r),
            c,
            d: 0.24,
            tilt: rand(-0.9, 0.9),
          });
          audio.play('swing2', { v: 0.5, p: 1.2 + i * 0.03 });
          damageEnemy(e, 32, 'nova', { pc: 0.7, kb: 1, heavy: i % 4 === 3, stag: 0.4 });
          yield* w(p, 0.065);
        }
        const X = p.x;
        const Z = p.z;
        p.x = x0;
        p.z = z0;
        G.arena.collide(p, p.r);
        fx.bolt(X, 1, Z, p.x, 1, p.z, c, 0.3, 0.5, 3);
        p.inv = Math.max(p.inv, 0.7);
        fx.shake(0.5);
        fx.wave(p.x, p.z, 4, C.moth, 0.4);
        yield* w(p, 0.12);
      },
    },
    still: {
      name: tr('heroes.sorrel.novas.still.name'),
      icon: 'still',
      chips: [
        ['clock', '5 s', tr('heroes.sorrel.novas.still.chips.0.2')],
        ['might', '+30%', tr('heroes.sorrel.novas.still.chips.1.2')],
      ],
      d: tr('heroes.sorrel.novas.still.d'),

      *run(p) {
        audio.play('bell', { v: 1, rv: 0.5 });
        fx.wave(p.x, p.z, 16, C.frost, 1.1, 0.1, 1.4);
        fx.shake(0.4);
        p.stillT = 5;
        p.rage = 5;
        p.rageV = 0.3;
        yield* w(p, 0.25);
      },
    },
  },
  callings: {
    shadow: {
      name: tr('heroes.sorrel.callings.shadow.name'),
      icon: 'cloak',
      scene: 'moth',
      c: 0xb088ff,
      line: tr('heroes.sorrel.callings.shadow.line'),
      steps: {
        sh0: {
          icon: 'thief',
          name: tr('heroes.sorrel.callings.shadow.steps.sh0.name'),
          d: tr('heroes.sorrel.callings.shadow.steps.sh0.d.hitsFromBehindDeal'),
          st: (s) => {
            s.backstab += 0.2;
          },
          hit: (e, d, src, o, back) => {
            if (back) G.player.gainLumen(2);
          },
        },
        sh1: {
          icon: 'speed',
          name: tr('heroes.sorrel.callings.shadow.steps.sh1.name'),
          d: 'Going unseen readies both dashes and makes you <b>25%</b> faster for 2 s.',
          st: (s) => {
            s.f_veil = 1;
          },
        },
        sh2: {
          icon: 'dizzy',
          name: tr('heroes.sorrel.callings.shadow.steps.sh2.name'),
          d: 'Your Dash Dazzles foes you pass. Dazzled foes take <b>+20%</b> damage.',
          st: (s) => {
            s.vsDazzle += 0.2;
          },
          during: (p) => {
            for (const e of G.enemies) if (alive(e) && gap(e, p.x, p.z) < 1.1) status.dazzle(e, 2.5);
          },
        },
        sh3: {
          icon: 'claw',
          name: tr('heroes.sorrel.callings.shadow.steps.sh3.name'),
          d: 'Critical hits hex the foe: after a moment it takes <b>30</b> more.',
          crit: (e, d, src) => {
            if (src !== 'nova') status.hex(e, 30);
          },
        },
        shc: {
          cap: 1,
          icon: 'eclipse',
          name: tr('heroes.sorrel.callings.shadow.steps.shc.name'),
          d: 'Going unseen strikes everything within 6 paces for <b>90</b> damage.',
          st: (s) => {
            s.f_burst = 1;
          },
        },
      },
    },
    magpie: {
      name: tr('heroes.sorrel.callings.magpie.name'),
      icon: 'purse',
      scene: 'ember',
      c: 0xffd060,
      line: tr('heroes.sorrel.callings.magpie.line'),
      steps: {
        mg0: {
          icon: 'gold',
          name: tr('heroes.sorrel.callings.magpie.steps.mg0.name'),
          d: tr('heroes.sorrel.callings.magpie.steps.mg0.d.n25GlintsEvery12th'),
          st: (s) => {
            s.gold += 0.25;
          },

          hit: (e) => {
            const p = G.player;
            p.mgN = (p.mgN || 0) + 1;
            if (p.mgN >= 12) {
              p.mgN = 0;
              dropGold(e.x, e.z, 2);
            }
          },
        },
        mg1: {
          icon: 'purse',
          name: tr('heroes.sorrel.callings.magpie.steps.mg1.name'),
          d: 'Deal <b>+4%</b> damage for each 60 Glints you carry, up to 28%.',
          tick: (p) => {
            p.addB = Math.min(7, Math.floor((G.run?.gold || 0) / 60)) * 0.04;
          },
        },
        mg2: {
          icon: 'star',
          name: tr('heroes.sorrel.callings.magpie.steps.mg2.name'),
          d: tr('heroes.sorrel.callings.magpie.steps.mg2.d.rareGiftsAre12'),
          st: (s) => {
            s.luck += 0.12;
          },
          gain: () => {
            if (G.run) G.run.rerolls++;
          },
        },
        mg3: {
          icon: 'attack',
          name: tr('heroes.sorrel.callings.magpie.steps.mg3.name'),
          d: 'Fan of Knives throws <b>3</b> more.',
          st: (s) => {
            s.f_knives = (s.f_knives || 0) + 3;
          },
        },
        mgc: {
          cap: 1,
          icon: 'crown',
          name: tr('heroes.sorrel.callings.magpie.steps.mgc.name'),
          d: tr('heroes.sorrel.callings.magpie.steps.mgc.d.every10thHitThrows'),

          hit: (e, d, src, o) => {
            const p = G.player;
            if (o.gild) return;
            p.mhN = (p.mhN || 0) + 1;
            if (p.mhN < 10) return;
            p.mhN = 0;
            audio.play('coin', { v: 0.5 });
            for (let i = 0; i < 5; i++) {
              const a = p.yaw + (i - 2) * 0.5;
              shoot({
                x: p.x + Math.sin(a),
                z: p.z + Math.cos(a),
                ang: a,
                src: 'burst',
                sp: 20,
                dmg: 26,
                r: 0.35,
                size: 0.46,
                style: 'blade',
                life: 0.9,
                home: 8,
                c: C.gold,
              });
            }
          },
        },
      },
    },
  },
};
