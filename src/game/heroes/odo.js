// ODO, the Drowned Cantor. Chain Censers. Nobody told him the service is over. Everything near him burns.
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { rnd, rand, TAU, angOf, hypot } from '../../core/utils.js';
import { C } from '../combat/colors.js';
import { hitCircle, heal, damageEnemy } from '../combat/blows.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachIn, alive, gap } from '../combat/space.js';
import { status } from '../combat/status.js';
import {
  T,
  w,
  col,
  face,
  swing,
  bolt,
  pose,
  duo,
  lamp,
  inLamp,
  gain,
  draw,
  stun,
  say,
  tm,
  aspect,
  node,
} from '../kit.js';
import { tr } from '../../lang/index.js';
import { ROOM_STATE } from '../../constants/rooms.js';

export const blaze = (z, r, c, a) => {
  fx.pool(z.x, z.z, r * 1.2, c, 0.45 * a);
  for (let i = 0; i < 2; i++) {
    const q = rand(TAU);
    const d = Math.sqrt(Math.random()) * r;
    fx.burst({
      n: 1,
      x: z.x + Math.sin(q) * d,
      z: z.z + Math.cos(q) * d,
      y: 0.2,
      c,
      sp: 0.4,
      up: 2.6,
      grav: -1.6,
      kind: 0,
      size: 0.2,
      life: 0.55,
      a,
    });
  }
};

/** the gauge is full: the Rite begins, and it walks with him */
const rite = (p) => {
  p.tr = 0;
  const c = p.col;
  const D = T(p).has('rite') ? 8 : 4;
  const R = 3.3 + (p.st.f_nave || 0);
  if (p.riteZ) p.riteZ.kill = true;
  audio.play('bell', { v: 0.55, p: 1.2 });
  audio.play('fire', { v: 0.6 });
  say(p, tr('heroes.rite.rite'), c);
  fx.wave(p.x, p.z, R + 1, c, 0.5);
  const z = (p.riteZ = zone({
    x: p.x,
    z: p.z,
    r: R,
    own: 0,
    dur: D,
    every: 0.4,
    dmg: 13,
    src: 'zone',
    c,

    move: (z) => {
      z.x = p.x;
      z.z = p.z;
    },

    draw: (z, k, a) => {
      fx.rune(z.x, z.z, R, c, 0.85 * a, 1, -0.7);
      fx.ring(z.x, z.z, R, c, a, 0.08);
      blaze(z, R, c, a);
      fx.lamp(z.x, 1.4, z.z, c, R * 2, 1.2 * a);
    },

    tick: (z) => {
      hitCircle(z.x, z.z, R, 11, 'zone', { c, soft: true, kb: 0, noProc: true });
      p.gainLumen(1.5);
      if (p.st.f_hymn) heal(p.st.f_hymn, true);
    },

    end: () => {
      if (p.riteZ === z) p.riteZ = null;
    },
  }));
};

export default {
  name: tr('heroes.odo.name'),
  title: tr('heroes.odo.title'),
  weapon: tr('heroes.odo.weapon'),
  arm: 'censers',
  role: tr('heroes.odo.role'),
  icon: 'bell',
  cost: 90,
  size: 1.07,
  rate: [3, 3, 3, 5],
  line: tr('heroes.odo.line'),
  blurb: tr('heroes.odo.blurb'),
  base: { life: 105, lumen: 80, speed: 6.5, regen: 5.2, armor: 0.08 },
  trait: {
    name: tr('heroes.odo.trait.name'),
    icon: 'haze',
    max: 14,
    d: tr('heroes.odo.trait.d'),
    hit: (p) => {
      if (!p.riteZ && gain(p, 1)) rite(p);
    },
  },
  combo: 4,
  range: 3.6,
  castCd: 3,
  sk: {
    attack: [tr('heroes.odo.sk.attack.0'), tr('heroes.odo.sk.attack.1')],
    special: [tr('heroes.odo.sk.special.0'), tr('heroes.odo.sk.special.1')],
    cast: [tr('heroes.odo.sk.cast.0'), tr('heroes.odo.sk.cast.1')],
    dash: [tr('heroes.odo.sk.dash.0'), tr('heroes.odo.sk.dash.1')],
    omA: [tr('heroes.odo.sk.omA.0'), 18, 0.6, tr('heroes.odo.sk.omA.3')],
    omS: [tr('heroes.odo.sk.omS.0'), 22, 0.7, tr('heroes.odo.sk.omS.3')],
    omC: [tr('heroes.odo.sk.omC.0'), 28, 0.7, tr('heroes.odo.sk.omC.3')],
  },
  aspects: [
    aspect(
      'base',
      tr('heroes.odo.aspects.base.name'),
      tr('heroes.odo.aspects.base.d'),
      (s) => {
        s.cast += 0.25;
      },
      0xff7a30,
      0,
    ),
    aspect(
      'incense',
      tr('heroes.odo.aspects.incense.name'),
      tr('heroes.odo.aspects.incense.d'),
      (s) => {
        s.lumRegen += 2.2;
        s.omega += 0.1;
      },
      0xffa6c8,
    ),
    aspect(
      'drown',
      tr('heroes.odo.aspects.drown.name'),
      tr('heroes.odo.aspects.drown.d'),
      (s) => {
        s.reach += 0.2;
        s.kb += 0.4;
        s.atkSpeed -= 0.08;
      },
      0x2f9bff,
    ),
  ],
  techs: [
    tm('trail', 'ember', tr('heroes.odo.techs.trail.name'), tr('heroes.odo.techs.trail.d')),
    tm('twinb', 'twins', tr('heroes.odo.techs.twinb.name'), tr('heroes.odo.techs.twinb.d')),
    tm('orbit', 'orrery', tr('heroes.odo.techs.orbit.name'), tr('heroes.odo.techs.orbit.d')),
    tm('whirl', 'haste', tr('heroes.odo.techs.whirl.name'), tr('heroes.odo.techs.whirl.d')),
    tm('pillar', 'flare', tr('heroes.odo.techs.pillar.name'), tr('heroes.odo.techs.pillar.d')),
    tm('rite', 'haze', tr('heroes.odo.techs.rite.name'), tr('heroes.odo.techs.rite.d')),
    tm('toll', 'bell', tr('heroes.odo.techs.toll.name'), tr('heroes.odo.techs.toll.d')),
    tm('under', 'tide', tr('heroes.odo.techs.under.name'), tr('heroes.odo.techs.under.d')),
  ],
  tech: (p, s) => {
    if (T(p).has('whirl')) s.atkSpeed += 0.22;
  },
  mastery: [
    {
      name: tr('heroes.odo.mastery.0.name'),
      icon: 'attack',
      nodes: [
        node(
          'a1',
          tr('heroes.odo.mastery.0.nodes.a1.name'),
          tr('heroes.odo.mastery.0.nodes.a1.d'),
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          tr('heroes.odo.mastery.0.nodes.a2.name'),
          tr('heroes.odo.mastery.0.nodes.a2.d'),
          (s) => {
            s.reach += 0.1;
          },
          40,
        ),
        node(
          'a3',
          tr('heroes.odo.mastery.0.nodes.a3.name'),
          tr('heroes.odo.mastery.0.nodes.a3.d'),
          (s) => {
            s.special += 0.4;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.odo.mastery.1.name'),
      icon: 'haze',
      nodes: [
        node(
          'b1',
          tr('heroes.odo.mastery.1.nodes.b1.name'),
          '+20 max Lumen.',
          (s) => {
            s.maxLumen += 20;
          },
          20,
        ),
        node(
          'b2',
          tr('heroes.odo.mastery.1.nodes.b2.name'),
          tr('heroes.odo.mastery.1.nodes.b2.d'),
          (s) => {
            s.f_nave = 0.9;
          },
          40,
        ),
        node(
          'b3',
          tr('heroes.odo.mastery.1.nodes.b3.name'),
          tr('heroes.odo.mastery.1.nodes.b3.d'),
          (s) => {
            s.trMax -= 4;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.odo.mastery.2.name'),
      icon: 'bell',
      nodes: [
        node(
          'c1',
          tr('heroes.odo.mastery.2.nodes.c1.name'),
          tr('heroes.odo.mastery.2.nodes.c1.d'),
          (s) => {
            s.cast += 0.15;
            s.castR += 0.1;
          },
          20,
        ),
        node(
          'c2',
          tr('heroes.odo.mastery.2.nodes.c2.name'),
          tr('heroes.odo.mastery.2.nodes.c2.d'),
          (s) => {
            s.novaGain += 0.15;
          },
          40,
        ),
        node('c3', tr('heroes.odo.mastery.2.nodes.c3.name'), tr('heroes.odo.mastery.2.nodes.c3.d'), () => {}, 75),
      ],
    },
    {
      name: tr('heroes.odo.mastery.3.name'),
      icon: 'shield',
      nodes: [
        node(
          'd1',
          tr('heroes.odo.mastery.3.nodes.d1.name'),
          tr('heroes.odo.mastery.3.nodes.d1.d'),
          (s) => {
            s.armor += 0.04;
          },
          20,
        ),
        node(
          'd2',
          tr('heroes.odo.mastery.3.nodes.d2.name'),
          tr('heroes.odo.mastery.3.nodes.d2.d'),
          (s) => {
            s.roomHeal += 4;
          },
          40,
        ),
        node(
          'd3',
          tr('heroes.odo.mastery.3.nodes.d3.name'),
          tr('heroes.odo.mastery.3.nodes.d3.d'),
          (s) => {
            s.lowGuard = Math.max(s.lowGuard || 0, 0.25);
          },
          75,
        ),
      ],
    },
  ],

  *attack(p, n) {
    face(p);
    p.lunge(4.5);
    const s = n % 2 ? 1 : -1;
    const last = n === 3;
    pose(p, s > 0 ? duo([-1.2, 0.9], [-0.4, -0.5], 0.9) : duo([-0.4, 0.5], [-1.2, -0.9], -0.9), 28);
    yield* w(p, last ? 0.12 : 0.07);
    pose(p, s > 0 ? duo([-1.5, -0.8], [-0.4, -0.5], -0.9) : duo([-0.4, 0.5], [-1.5, 0.8], 0.9), 34);
    swing(p, {
      dmg: last ? 30 : 16,
      arc: last ? 4.6 : 3.1,
      r: last ? 4 : 3.6,
      r0: 1.4,
      dir: -s,
      kb: last ? 10 : 4,
      heavy: last,
      pc: last ? 1.2 : 0.75,
      d: 0.28,
      tilt: 0.12 * s,
      p: 0.85,
    });
    audio.play('fire', { v: 0.25, p: 1.4 });
    if (T(p).has('trail')) {
      for (let i = -1; i < 2; i++) {
        zone({
          x: p.x + Math.sin(p.yaw + i * 0.7) * 2.8,
          z: p.z + Math.cos(p.yaw + i * 0.7) * 2.8,
          r: 0.9,
          dur: 1.8,
          every: 0.4,
          own: 0,
          dmg: 5,
          c: col(p, 'attack'),
        });
      }
    }
    yield* w(p, last ? 0.27 : 0.16);
  },

  *special(p) {
    face(p);
    pose(p, duo([-0.4, 0.5], [0.8, -0.6], -0.8), 34);
    yield* w(p, 0.09);
    pose(p, duo([-0.4, 0.5], [-1.6, 0], 0.6), 40);
    audio.play('throw', { v: 0.7, p: 0.8 });
    const c = col(p, 'special');
    for (const o of T(p).has('twinb') ? [-0.3, 0.3] : [0]) {
      bolt(p, {
        off: o,
        src: 'special',
        sp: 25,
        acc: -62,
        minSp: -99,
        ret: 0.4,
        life: 1.5,
        dmg: 26,
        r: 0.65,
        size: 0.6,
        pierce: 99,
        kb: 5,
        pc: 0.9,
        lit: 1,
        wall: false,

        draw: (q) => {
          fx.beam(p.x, 1.1, p.z, q.x, q.y, q.z, 0.09, C.gold, 0.7);
          if (rnd() < 0.4) fx.burst({ n: 1, x: q.x, z: q.z, c, sp: 1.5, kind: 0, size: 0.16, grav: -2 });
        },
      });
    }
    yield* w(p, 0.22);
  },

  *omAttack(p) {
    audio.play('fire', { v: 0.9 });
    const c = col(p, 'attack');
    const D = T(p).has('orbit') ? 7 : 4;
    pose(p, duo([-1.4, 1.2], [-1.4, -1.2], 0, 0));
    if (p.orbitZ) p.orbitZ.kill = true;
    p.orbitZ = zone({
      x: p.x,
      z: p.z,
      r: 3,
      dur: D,
      every: 0.12,
      own: 0,

      move: (z) => {
        z.x = p.x;
        z.z = p.z;
      },

      draw: (z, k, a) => {
        z.h ||= new Map();
        for (let i = 0; i < 3; i++) {
          const an = z.t * 5.5 + (i * TAU) / 3;
          const x = p.x + Math.sin(an) * 2.9;
          const zz = p.z + Math.cos(an) * 2.9;
          fx.orb(x, 1, zz, 0.85, c, 1.3 * a);
          fx.beam(p.x, 1, p.z, x, 1, zz, 0.08, C.gold, 0.5 * a);
          fx.pool(x, zz, 2, c, 0.5 * a);
          fx.burst({ n: 1, x, z: zz, c, sp: 0.6, kind: 0, size: 0.17, grav: -2, life: 0.35 });
        }
        fx.lamp(p.x, 1.5, p.z, c, 6, 1);
      },

      tick: (z) => {
        for (const e of G.enemies) {
          if (alive(e) && !e.ghost && hypot(e.x - p.x, e.z - p.z) < 3.7 + e.r && G.time - (z.h.get(e) || -9) > 0.38) {
            z.h.set(e, G.time);
            damageEnemy(e, 24, 'attack', { om: 1, pc: 0.6, soft: true, kb: 4 });
          }
        }
      },
    });
    yield* w(p, 0.2);
  },

  *omSpecial(p) {
    face(p);
    pose(p, duo([-2.6, 0.2], [-2.6, -0.2], 0, -0.1), 30);
    yield* w(p, 0.06);
    pose(p, duo([-0.9, 0.1], [-0.9, -0.1], 0, 0.6), 44);
    audio.play('slam', { v: 0.7 });
    const c = col(p, 'special');
    const R = T(p).has('pillar') ? 2.2 : 1.55;
    const a = p.yaw;
    for (let i = 0; i < 5; i++) {
      hazard({
        own: 0,
        c,
        hide: true,
        x: p.x + Math.sin(a) * (2.4 + i * 2.3),
        z: p.z + Math.cos(a) * (2.4 + i * 2.3),
        r: R,
        delay: 0.05 + i * 0.09,
        dmg: 62,
        src: 'special',
        o: { om: 1, heavy: true, kb: 5, pc: 1.2 },

        fn: (h) => {
          fx.boom(h.x, h.z, R, c, 0.6);
          fx.bolt(h.x, 0, h.z, h.x, 7, h.z, c, 0.5, R * 0.9, 3);
          audio.play('fire', { x: h.x, z: h.z, v: 0.6 });
          zone({ x: h.x, z: h.z, r: R, dur: 2.2, every: 0.4, own: 0, dmg: 8, c });
        },
      });
    }
    yield* w(p, 0.3);
  },

  cast(p, om) {
    const c = p.slotCol.cast || C.ember;
    const t = p.aimPoint(6.5);
    audio.play('fire', { v: 0.7, p: 0.9 });
    fx.bolt(p.x, 1.4, p.z, t.x, 2.4, t.z, C.gold, 0.25, 0.3, 3);
    const z = lamp(p, {
      ...t,
      r: 3.4,
      dmg: 9,
      c: C.ember,
      tick: (z) => {
        if (inLamp(p, z)) p.gainLumen(1.5 + (p.st.f_font || 0));
      },

      draw: (z, k, a, c, R) => {
        const s = Math.sin(z.t * 2.2) * 0.8;
        fx.rune(z.x, z.z, R, c, a * 0.8, 1, 0.5);
        blaze(z, R, c, a);
        fx.beam(z.x, 5.5, z.z, z.x + s, 2, z.z + s * 0.4, 0.07, C.gold, 0.7 * a);
        fx.orb(z.x + s, 1.9, z.z + s * 0.4, 0.75, c, 1.4 * a);
        fx.lamp(z.x + s, 2, z.z, c, R * 2, 1.5 * a);
      },

      end: (z) => {
        if (!T(p).has('toll')) return;
        audio.play('bell', { x: z.x, z: z.z, v: 0.6 });
        fx.boom(z.x, z.z, z.r, c, 0.8);
        hitCircle(z.x, z.z, z.r, 70, 'cast', { heavy: true, kb: 8, pc: 1 });
      },
    });
    if (om) {
      for (let i = 0; i < 3; i++) {
        hazard({
          own: 0,
          hide: true,
          x: t.x,
          z: t.z,
          r: 2.6 + i * 1.5,
          delay: 0.25 + i * 0.32,

          fn: (h) => {
            fx.wave(h.x, h.z, h.r, c, 0.4, 0.25, 1.5);
            fx.boom(h.x, h.z, h.r * 0.7, c, 0.6);
            for (let j = 0; j < 14; j++) {
              const q = (j / 14) * TAU;
              fx.burst({
                n: 1,
                x: h.x + Math.sin(q) * h.r * 0.85,
                z: h.z + Math.cos(q) * h.r * 0.85,
                y: 0.3,
                c,
                sp: 0.5,
                up: 6,
                grav: -1,
                kind: 0,
                size: 0.34,
                life: 0.6,
              });
            }
            audio.play('bell', { x: h.x, z: h.z, v: 0.6, p: 1.3 - i * 0.2 });
            hitCircle(h.x, h.z, h.r, 48, 'cast', { om: 1, heavy: true, kb: 5, pc: 0.9 });
          },
        });
      }
    }
    void z;
  },

  /** he does not run. he is simply further along */
  dash: {
    style: tr('heroes.odo.dash.style'),
    t: 0.42,
    v: 14,
    inv: 0.47,
    cd: 0.8,
    n: 1,

    start(p) {
      p.trailT = 0;
      fx.burst({
        n: 8,
        x: p.x,
        z: p.z,
        y: 0.8,
        c: [0.3, 0.24, 0.24],
        kind: 2,
        size: 0.8,
        sp: 2,
        up: 1,
        life: 0.8,
        a: 0.45,
      });
    },

    during(p, dt) {
      const u = T(p).has('under');
      p.trailT -= dt;
      fx.burst({
        n: 1,
        x: p.x,
        z: p.z,
        y: rand(0.3, 1.4),
        rad: 0.3,
        c: [0.32, 0.26, 0.28],
        kind: 2,
        size: 0.7,
        sp: 0.6,
        up: 0.5,
        life: 0.7,
        a: 0.4,
      });
      if (u) draw(p.x, p.z, 5, 40 * dt);
      if (p.trailT <= 0) {
        p.trailT = 0.1;
        const c = p.slotCol.dash || p.col;
        zone({
          x: p.x,
          z: p.z,
          r: 1.15,
          own: 0,
          dur: 1.7,
          every: 0.35,
          dmg: u ? 14 : 7,
          src: 'zone',
          c,
          draw: (z, k, a) => blaze(z, 1.1, c, a * 0.8),
        });
      }
    },
  },

  *dashAttack(p) {
    p.lunge(4);
    const c = col(p, 'attack');
    pose(p, duo([-1.4, 1.2], [-1.4, -1.2], 0, 0.1), 40);
    let k = 0;
    swing(p, { dmg: 30, arc: TAU, r: 3.9, r0: 1.3, kb: -7, heavy: true, pc: 1.1, d: 0.34, p: 0.8 });
    audio.play('fire', { v: 0.4, p: 1.2 });
    fx.wave(p.x, p.z, 4, c, 0.35);
    while (k < 0.3) {
      k += G.dt * p.aspd;
      p.spin = (k / 0.3) * TAU;
      yield;
    }
    p.spin = 0;
  },

  novas: {
    wreck: {
      name: tr('heroes.odo.novas.wreck.name'),
      icon: 'brazier',
      chips: [
        ['clock', '4.5 s', tr('heroes.odo.novas.wreck.chips.0.2')],
        ['might', '65', tr('heroes.odo.novas.wreck.chips.1.2')],
      ],
      d: tr('heroes.odo.novas.wreck.d'),

      *run(p) {
        audio.play('nova', { v: 0.8, p: 0.7 });
        audio.play('fire', { v: 0.9 });
        fx.shake(0.6);
        const c = C.ember;
        const L = 4.6;
        pose(p, duo([-2.6, 0.5], [-2.6, -0.5], 0, -0.1));
        if (p.wreckZ) p.wreckZ.kill = true;
        p.wreckZ = zone({
          x: p.x,
          z: p.z,
          r: L,
          own: 0,
          dur: 4.5,
          every: 0.05,

          move: (z) => {
            z.x = p.x;
            z.z = p.z;
          },

          draw: (z, k, a) => {
            const an = z.t * 4.6;
            const x = p.x + Math.sin(an) * L;
            const q = p.z + Math.cos(an) * L;
            z.bx = x;
            z.bz = q;
            fx.beam(p.x, 2.4, p.z, x, 1.4, q, 0.16, C.gold, a);
            fx.orb(x, 1.4, q, 2.6, c, 1.6 * a);
            fx.glow(x, 1.4, q, 4.2, c, 0.8 * a);
            fx.pool(x, q, 4, c, 0.8 * a);
            fx.lamp(x, 1.6, q, c, 10, 2.4 * a);
            fx.burst({
              n: 3,
              x,
              z: q,
              y: 1.2,
              rad: 0.8,
              c,
              sp: 1,
              up: 3,
              grav: -2,
              kind: 0,
              size: 0.34,
              life: 0.5,
            });
          },

          tick: (z) => {
            z.h ||= new Map();
            for (const e of G.enemies) {
              if (alive(e) && !e.ghost && gap(e, z.bx ?? p.x, z.bz ?? p.z) < 2 && G.time - (z.h.get(e) || -9) > 0.45) {
                z.h.set(e, G.time);
                fx.shake(0.25);
                damageEnemy(e, 65, 'nova', { heavy: true, kb: 9, pc: 0.8 });
              }
            }
          },
        });
        yield* w(p, 0.35);
      },
    },
    requiem: {
      name: tr('heroes.odo.novas.requiem.name'),
      icon: 'bell',
      chips: [
        ['might', '4 × 65', 'damage'],
        ['dizzy', '', tr('heroes.odo.novas.requiem.chips.1.2')],
      ],
      d: tr('heroes.odo.novas.requiem.d'),

      *run(p) {
        pose(p, duo([-2.8, 0.3], [-2.8, -0.3], 0, -0.25));
        audio.play('nova', { v: 0.6 });
        for (let i = 0; i < 4; i++) {
          later(i * 0.55, () => {
            audio.play('bell', { v: 1, p: 1 - i * 0.1, rv: 0.6 });
            for (const [r, d] of [
              [10, 0.8],
              [7, 0.6],
              [4, 0.45],
            ]) {
              fx.wave(p.x, p.z, r, C.dawn, d, 0.1, 1.2);
            }
            fx.glow(p.x, 3.2, p.z, 4, C.dawn, 1);
            fx.shake(0.4);
            eachIn(p.x, p.z, 10, (e) => stun(e, 0.6));
            hitCircle(p.x, p.z, 10, 65, 'nova', { heavy: true, kb: 3, stag: 0.5 });
          });
        }
        yield* w(p, 0.4);
      },
    },
  },
  callings: {
    cantor: {
      name: tr('heroes.odo.callings.cantor.name'),
      icon: 'bell',
      scene: 'ember',
      c: 0xff9a4a,
      line: tr('heroes.odo.callings.cantor.line'),
      steps: {
        ct0: {
          icon: 'haze',
          name: tr('heroes.odo.callings.cantor.steps.ct0.name'),
          d: tr('heroes.odo.callings.cantor.steps.ct0.d.theRiteRestores1'),

          st: (s) => {
            s.f_hymn = 1;
            s.cast += 0.2;
          },
        },
        ct1: {
          icon: 'ember',
          name: tr('heroes.odo.callings.cantor.steps.ct1.name'),
          d: tr('heroes.odo.callings.cantor.steps.ct1.d.attackAndSpecialSet'),
          hit: (e, d, src) => {
            if (src === 'attack' || src === 'special') status.burn(e, 9);
          },
        },
        ct2: {
          icon: 'area',
          name: tr('heroes.odo.callings.cantor.steps.ct2.name'),
          d: 'Cast and the Rite are <b>25%</b> wider.',

          st: (s) => {
            s.castR += 0.25;
            s.f_nave = (s.f_nave || 0) + 0.85;
          },
        },
        ct3: {
          icon: 'cast',
          name: tr('heroes.odo.callings.cantor.steps.ct3.name'),
          d: 'Cast is ready <b>45%</b> sooner and lasts 1.5 s longer.',

          st: (s) => {
            s.castHaste = Math.max(s.castHaste || 0, 0.45);
            s.castDur += 1.5;
          },
        },
        ctc: {
          cap: 1,
          icon: 'flare',
          name: tr('heroes.odo.callings.cantor.steps.ctc.name'),
          d: "While the Rite burns, every hit you land strikes the foe's neighbours for <b>32</b>.",

          hit: (e) => {
            const p = G.player;
            if (!p.riteZ || G.time - (p.ctT || 0) < 0.12) return;
            p.ctT = G.time;
            fx.wave(e.x, e.z, 2.6, C.ember, 0.25);
            hitCircle(e.x, e.z, 2.6, 32, 'burst', { c: C.ember });
          },
        },
      },
    },
    drowned: {
      name: tr('heroes.odo.callings.drowned.name'),
      icon: 'tide',
      scene: 'tide',
      c: 0x4fb0ff,
      line: tr('heroes.odo.callings.drowned.line'),
      steps: {
        dr0: {
          icon: 'tide',
          name: tr('heroes.odo.callings.drowned.steps.dr0.name'),
          d: tr('heroes.odo.callings.drowned.steps.dr0.d.n25MaxLumenEvery'),
          st: (s) => {
            s.maxLumen += 25;
          },

          hit: (e, d, src) => {
            const p = G.player;
            p.drN = (p.drN || 0) + 1;
            if (p.drN < 5) return;
            p.drN = 0;
            status.surge(e, 34, angOf(e.x - p.x, e.z - p.z));
          },
        },
        dr1: {
          icon: 'vial',
          name: tr('heroes.odo.callings.drowned.steps.dr1.name'),
          d: tr('heroes.odo.callings.drowned.steps.dr1.d.n3LumenEachSecond'),

          st: (s) => {
            s.lumRegen += 3;
            s.omCost -= 0.12;
          },
        },
        dr2: {
          icon: 'well',
          name: tr('heroes.odo.callings.drowned.steps.dr2.name'),
          d: 'Foes near you are dragged closer, and close foes take <b>+15%</b> damage.',
          st: (s) => {
            s.near += 0.15;
          },
          tick: (p, dt) => {
            if (G.run?.state === ROOM_STATE.FIGHT) draw(p.x, p.z, 6.5, 5 * dt);
          },
        },
        dr3: {
          icon: 'drop',
          name: tr('heroes.odo.callings.drowned.steps.dr3.name'),
          d: tr('heroes.odo.callings.drowned.steps.dr3.d.n8DefenseEvery30'),
          st: (s) => {
            s.armor += 0.08;
          },

          omega: (p) => {
            p.drL = (p.drL || 0) + (p.lastCost || 20);
            while (p.drL >= 30) {
              p.drL -= 30;
              heal(3);
            }
          },
        },
        drc: {
          cap: 1,
          icon: 'eclipse',
          name: tr('heroes.odo.callings.drowned.steps.drc.name'),
          d: 'Every Ω move sends out a wave: <b>85</b> damage within 6 paces.',

          omega: (p) => {
            later(0.08, () => {
              audio.play('water', { v: 0.8 });
              fx.px('splash', p.x, 0.05, p.z, C.tide, 0.09);
              fx.wave(p.x, p.z, 6, C.tide, 0.5, 0.3, 1.5);
              hitCircle(p.x, p.z, 6, 85, 'burst', { c: C.tide });
            });
          },
        },
      },
    },
  },
};
