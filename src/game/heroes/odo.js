// ODO, the Drowned Cantor. Chain Censers. Nobody told him the service is over. Everything near him burns, for as long as
// he goes on striking.
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { rand, TAU, angOf, hypot } from '../../core/utils.js';
import { C } from '../combat/colors.js';
import { hitCircle, heal } from '../combat/blows.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachIn } from '../combat/space.js';
import { shoot } from '../combat/projectiles.js';
import { status } from '../combat/status.js';
import {
  T,
  w,
  col,
  face,
  swing,
  front,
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
import { DEEP } from './forms/ink.js';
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

const RITE = 6; // seconds until a Rite that nobody feeds has burnt down
const BURN = 10; // what its floor deals, every 0.4 s
const FED = 0.3; // what a hit puts back on the fire

/** the gauge is full: the Rite begins, and it walks with him. The gauge now says how much of it is left (trait.tick) */
const rite = (p) => {
  const c = p.col;
  const R = 3.5 + (p.st.f_nave || 0);
  if (p.riteZ) p.riteZ.kill = true;
  audio.play('bell', { v: 0.5, p: 1.2 });
  audio.play('fire', { v: 0.6 });
  say(p, tr('heroes.rite.rite'), c);
  fx.wave(p.x, p.z, R + 1, c, 0.5);
  hitCircle(p.x, p.z, R + 0.6, 40, 'zone', { c, heavy: true, kb: 5, noProc: true });
  const z = (p.riteZ = zone({
    x: p.x,
    z: p.z,
    r: R,
    own: 0,
    dur: 999,
    every: 0.4,
    dmg: BURN,
    src: 'zone',
    c,

    move: (z) => {
      z.x = p.x;
      z.z = p.z;
      if (p.riteZ !== z) z.kill = true; // he began something else without it
    },

    draw: (z) => {
      // it sinks as it burns down
      const a = Math.min(1, z.t * 4) * (0.45 + 0.55 * Math.min(1, (p.tr / p.trMax) * 1.6));
      fx.rune(z.x, z.z, R, c, 0.85 * a, 1, -0.7);
      fx.ring(z.x, z.z, R, c, a, 0.08);
      blaze(z, R, c, a);
      fx.lamp(z.x, 1.4, z.z, c, R * 2, 1.2 * a);
    },

    tick: (z) => {
      p.ward = Math.max(p.ward, 0.5);
      hitCircle(z.x, z.z, R, BURN, 'zone', { c, soft: true, kb: 0, noProc: true });
      p.gainLumen(1.2);
      if (p.st.f_hymn) heal(p.st.f_hymn, true);
    },

    end: () => {
      if (p.riteZ === z) p.riteZ = null;
    },
  }));
};

/** coals that lie where something burning came down */
const coals = (x, z, r, dur, dmg, c) =>
  zone({ x, z, r, own: 0, dur, every: 0.4, dmg, c, draw: (q, k, a) => blaze(q, r, c, a) });

/** a censer on its way through the air: a ball of coals, and the chain back to his hand */
const censer = (p, x, y, z, c, size = 0.7) => {
  fx.beam(p.x, 1.2, p.z, x, y, z, 0.09, C.gold, 0.7);
  fx.orb(x, y, z, size, c, 1.4);
  fx.pool(x, z, 2, c, 0.5);
  fx.burst({ n: 1, x, z, y, c, sp: 1, kind: 0, size: 0.17, grav: -2, life: 0.35 });
};

const BRONZE = [0.62, 0.38, 0.12];

/** cold light, for those who drowned */
export const VERDIGRIS = [0.16, 0.72, 0.36];
const SOUL = [0.26, 0.85, 0.5];
const GRAVE = [0.02, 0.26, 0.15];

/**
 * The wave that took the choir, this frame, and who is in it: souls that sing on its crest, or fewer of them and the ship
 * they went down with, burning. q: the wave, a: which way it goes, half its width, high: now, ship: how large, 0 for none
 */
export const organ = (q, a, half, high, c, ship = 0) => {
  const [s, k] = [Math.sin(a), Math.cos(a)];
  fx.choir(q.x, q.z, a, half, high, c, DEEP.crypt, ship ? 1 : 0, 1, q.t);
  for (const u of ship ? [-0.8, -0.52, 0.52, 0.8] : [-0.78, -0.4, 0, 0.4, 0.78]) {
    const l = u * half;
    const f = u * u * half * 0.22 - 0.18 * high; // just behind the crest, which bends
    const y = high * (1 - 0.3 * u * u) - 0.3 + 0.08 * Math.sin(q.t * 6 + u * 9);
    const size = 0.72 - Math.abs(u) * 0.12;
    fx.show('soul', q.x + s * f + k * l, y, q.z + k * f - s * l, SOUL, size, 0, q.t + u + 1, 1, GRAVE, u < 0);
  }
  if (!ship) return;
  // drawn from the side: its bow points to where it goes on the screen. Coming toward the eye it breaks out of the face,
  // or the water would hide it
  const out = 0.3 + Math.max(0, s + k) * 0.75;
  fx.show('wreck', q.x + s * out, high * 0.32, q.z + k * out, c, ship, 0, q.t, 1, undefined, s < k);
};

/** the way back of the Comet: along the chain to his hand, with everybody it meets */
const haul = (p, h, c) => {
  const a = angOf(p.x - h.x, p.z - h.z);
  const far = hypot(p.x - h.x, p.z - h.z);
  if (far < 1.5) return;
  shoot({
    x: h.x,
    z: h.z,
    ang: a,
    sp: 21,
    life: (far - 1) / 21,
    dmg: 28,
    src: 'special',
    r: 1.1,
    pierce: 99,
    wall: false,
    kb: 0,
    pc: 0.5,
    c,
    style: 'none',
    draw: (q) => censer(p, q.x, q.y, q.z, c),

    onHit: (e) => {
      if (e.boss || e.def?.fixed) return;
      const k = Math.min(17, hypot(p.x - e.x, p.z - e.z) * 5) / Math.sqrt(e.def?.mass || 1);
      e.kx += Math.sin(a) * k;
      e.kz += Math.cos(a) * k;
    },
  });
};

/** Spilled Oil: whatever he swings over catches fire */
export const spill = (p, c) => {
  if (!T(p).has('trail')) return;
  for (let i = -1; i < 2; i++)
    coals(p.x + Math.sin(p.yaw + i * 0.7) * 2.8, p.z + Math.cos(p.yaw + i * 0.7) * 2.8, 1, 1.8, 7, c);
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
  rate: [4, 3, 3, 5],
  line: tr('heroes.odo.line'),
  blurb: tr('heroes.odo.blurb'),
  base: { life: 110, lumen: 85, speed: 6.7, regen: 5.4, armor: 0.08 },
  trait: {
    name: tr('heroes.odo.trait.name'),
    icon: 'haze',
    max: 14,
    d: tr('heroes.odo.trait.d'),
    hit: (p) => {
      if (p.riteZ) {
        if (G.time - (p.fedAt ?? -9) < 0.08) return;
        p.fedAt = G.time;
        gain(p, FED);
      } else if (gain(p, 1)) {
        rite(p);
      }
    },

    tick: (p, dt) => {
      if (!p.riteZ) return;
      p.tr = Math.max(0, p.tr - (dt * p.trMax) / (T(p).has('rite') ? RITE * 2 : RITE));
      if (!p.tr) p.riteZ.kill = true;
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
    omA: [tr('heroes.odo.sk.omA.0'), 20, 0.55, tr('heroes.odo.sk.omA.3')],
    omS: [tr('heroes.odo.sk.omS.0'), 22, 0.65, tr('heroes.odo.sk.omS.3')],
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

  /** left, right, both across, and both down on somebody */
  *attack(p, n) {
    face(p);
    const c = col(p, 'attack');
    if (n < 3) {
      p.lunge(5);
      const s = n % 2 ? 1 : -1;
      const cross = n === 2;
      if (cross) pose(p, duo([-1.4, 1.5, -0.3], [-1.4, -1.5, -0.3], 0, -0.05), 30);
      else pose(p, s > 0 ? duo([-1.2, 0.9], [-0.4, -0.5], 0.9) : duo([-0.4, 0.5], [-1.2, -0.9], -0.9), 28);
      yield* w(p, cross ? 0.1 : 0.07);
      if (cross) pose(p, duo([-1.5, -0.9, -0.2], [-1.5, 0.9, -0.2], 0, 0.35), 42);
      else pose(p, s > 0 ? duo([-1.5, -0.8], [-0.4, -0.5], -0.9) : duo([-0.4, 0.5], [-1.5, 0.8], 0.9), 36);
      const o = { arc: 3.1, r: 3.7, r0: 1.4, kb: 4, pc: 0.75, d: 0.28, p: 0.85 };
      if (cross) for (const q of [-1, 1]) swing(p, { ...o, dmg: 17, dir: q, tilt: 0.16 * q, pc: 0.5 });
      else swing(p, { ...o, dmg: 22, dir: -s, tilt: 0.12 * s });
      audio.play('fire', { v: 0.25, p: 1.4 });
      spill(p, c);
      yield* w(p, 0.15);
      return;
    }
    pose(p, duo([-2.9, 0.3], [-2.9, -0.3], 0, -0.25), 28);
    yield* w(p, 0.13);
    p.lunge(6);
    pose(p, duo([-0.9, 0.1], [-0.9, -0.1], 0, 0.6), 48);
    yield* w(p, 0.03);
    const x = p.x + Math.sin(p.yaw) * 2.3;
    const z = p.z + Math.cos(p.yaw) * 2.3;
    const R = 2.6 * (1 + p.st.reach);
    audio.play('slam', { x, z, v: 0.45, p: 1.2 });
    audio.play('fire', { x, z, v: 0.4 });
    fx.art('quake', x, 0, z, c, R, p.yaw);
    fx.light(x, 1.4, z, c, 6, 0.3, 3);
    fx.shake(0.25);
    hitCircle(x, z, R, 44, 'attack', { heavy: true, kb: 9, pc: 1.4, stag: 0.35 });
    coals(x, z, 1.8, 1.8, 6, c);
    spill(p, c);
    yield* w(p, 0.24);
  },

  /** it comes down like something out of the sky, and on the way back it brings whoever it finds */
  *special(p) {
    face(p);
    pose(p, duo([-0.4, 0.5], [0.8, -0.6], -0.8), 34);
    yield* w(p, 0.09);
    pose(p, duo([-0.4, 0.5], [-1.6, 0], 0.6), 40);
    audio.play('throw', { v: 0.7, p: 0.8 });
    const c = col(p, 'special');
    const t = p.aimPoint(8);
    const two = T(p).has('twinb');
    for (const q of two ? [-1, 1] : [0]) {
      const x0 = p.x;
      const z0 = p.z;
      hazard({
        own: 0,
        hide: true,
        x: t.x + Math.cos(p.yaw) * 1.4 * q,
        z: t.z - Math.sin(p.yaw) * 1.4 * q,
        r: 2.3,
        delay: q > 0 ? 0.34 : 0.26,
        dmg: two ? 34 : 48,
        src: 'special',
        c,
        o: { heavy: true, kb: 2, pc: 1, stag: 0.35 },

        draw: (h, k) => {
          fx.circ(h.x, h.z, 2.3, c, 0.35, k);
          censer(p, x0 + (h.x - x0) * k, 1.2 + Math.sin(k * Math.PI) * 2.6, z0 + (h.z - z0) * k, c);
        },

        fn: (h) => {
          fx.art('quake', h.x, 0, h.z, c, 2.3, 0);
          fx.light(h.x, 1.4, h.z, c, 6, 0.3, 3);
          audio.play('slam', { x: h.x, z: h.z, v: 0.5, p: 1.25 });
          haul(p, h, c);
        },
      });
    }
    yield* w(p, 0.22);
  },

  /** both chains at full length, round and round, and then he lets the heat go */
  *omAttack(p) {
    const c = col(p, 'attack');
    const turns = T(p).has('orbit') ? 11 : 7;
    const R = 3.9 * (1 + p.st.reach);
    const TURN = 0.16;
    pose(p, duo([-1.5, 1.4, 0], [-1.5, -1.4, 0], 0, 0.05), 34);
    p.free = 0.75;
    let k = 0;
    for (let i = 0; i < turns; i++) {
      audio.play('swing1', { v: 0.35, p: 0.75 + i * 0.03 });
      if (i % 2 === 0) audio.play('fire', { v: 0.3, p: 1.2 });
      hitCircle(p.x, p.z, R, 30, 'attack', { om: 1, pc: 0.6, kb: 2, soft: true, stag: 0.2 });
      while (k < (i + 1) * TURN) {
        k += G.dt * p.aspd;
        p.spin = (k / (TURN * 2)) * TAU;
        for (const q of [0, Math.PI]) {
          const a = p.yaw + p.spin + Math.PI / 2 + q;
          censer(p, p.x + Math.sin(a) * (R - 0.6), 1.1, p.z + Math.cos(a) * (R - 0.6), c, 0.95);
        }
        yield;
      }
    }
    p.spin = 0;
    p.free = 0;
    pose(p, duo([-1.1, 0.2], [-1.1, -0.2], 0, 0.5), 46);
    fx.art('quake', p.x, 0, p.z, c, R + 1, 0);
    fx.wave(p.x, p.z, R + 1.2, c, 0.4, 0.2);
    audio.play('slam', { v: 0.55, p: 1 });
    fx.shake(0.4);
    hitCircle(p.x, p.z, R + 1, 70, 'attack', { om: 1, heavy: true, kb: 13, pc: 1.2 });
    yield* w(p, 0.2);
  },

  /** a cross of fire, out of the floor and as wide as a nave */
  *omSpecial(p) {
    face(p);
    pose(p, duo([-2.6, 0.2], [-2.6, -0.2], 0, -0.1), 30);
    yield* w(p, 0.06);
    pose(p, duo([-0.9, 0.1], [-0.9, -0.1], 0, 0.6), 44);
    audio.play('slam', { v: 0.6 });
    const c = col(p, 'special');
    const k = T(p).has('pillar') ? 1.4 : 1;
    const t = p.aimPoint(8);
    const pillar = (x, z, r, dmg, delay) =>
      hazard({
        own: 0,
        c,
        hide: true,
        x,
        z,
        r,
        delay,
        dmg,
        src: 'special',
        o: { om: 1, heavy: true, kb: 5, pc: 1.2 },
        draw: (h, q) => fx.circ(h.x, h.z, r, c, 0.4, q),

        fn: (h) => {
          fx.art('quake', h.x, 0, h.z, c, r, 0);
          fx.bolt(h.x, 0, h.z, h.x, 7, h.z, c, 0.45, r * 0.9, 3);
          fx.light(h.x, 1.6, h.z, c, 6, 0.3, 3);
          audio.play('fire', { x: h.x, z: h.z, v: 0.5, gap: 0.04 });
          coals(h.x, h.z, r, 2.2, 9, c);
        },
      });
    pillar(t.x, t.z, 2.1 * k, 120, 0.12);
    for (let arm = 0; arm < 4; arm++) {
      const a = p.yaw + (arm * Math.PI) / 2;
      for (let i = 1; i <= (arm ? 2 : 3); i++) {
        const d = (0.6 + i * 2.1) * k;
        pillar(t.x + Math.sin(a) * d, t.z + Math.cos(a) * d, 1.5 * k, 60, 0.12 + i * 0.09);
      }
    }
    yield* w(p, 0.3);
  },

  /** a bell over the middle of the room. It answers every few words, and in its light the oil runs back into the lamp */
  cast(p, om) {
    const c = p.slotCol.cast || C.ember;
    const t = p.aimPoint(6.5);
    audio.play('bell', { v: 0.4, p: 1.3 });
    fx.bolt(p.x, 1.4, p.z, t.x, 2.4, t.z, C.gold, 0.25, 0.3, 3);
    let rung = -9;
    lamp(p, {
      ...t,
      r: 3.5,
      dmg: 24,
      every: 0.75,
      c: C.ember,

      tick: (z) => {
        rung = z.t;
        fx.art('toll', z.x, 0, z.z, c, z.r, 0);
        audio.play('bell', { x: z.x, z: z.z, v: 0.28, p: 1.25 });
        if (inLamp(p, z)) p.gainLumen(4);
      },

      draw: (z, k, a, c, R) => {
        // it swings hardest right after a stroke
        const s = Math.sin(z.t * 8) * Math.max(0.15, 1 - (z.t - rung) * 1.5) * 0.3;
        fx.rune(z.x, z.z, R, c, a * 0.7, 1, 0.5);
        blaze(z, R, c, a * 0.7);
        fx.beam(z.x, 6, z.z, z.x + s, 3, z.z, 0.07, C.gold, 0.7 * a);
        fx.show('bell', z.x + s, 1.7, z.z, BRONZE, 0.8, 0, 0, a);
        fx.orb(z.x + s * 1.6, 1.75, z.z, 0.35, c, 1.4 * a);
        fx.lamp(z.x + s, 2, z.z, c, R * 2, 1.5 * a);
      },

      end: (z) => {
        if (!T(p).has('toll')) return;
        audio.play('bell', { x: z.x, z: z.z, v: 0.6 });
        fx.art('toll', z.x, 0, z.z, c, z.r * 1.3, 0);
        hitCircle(z.x, z.z, z.r * 1.2, 100, 'cast', { heavy: true, kb: 8, pc: 1 });
      },
    });
    if (!om) return;
    for (let i = 0; i < 4; i++) {
      hazard({
        own: 0,
        hide: true,
        x: t.x,
        z: t.z,
        r: 3 + i * 1.2,
        delay: 0.2 + i * 0.3,
        dmg: 54,
        src: 'cast',
        c,
        o: { om: 1, heavy: true, kb: 0, pc: 0.9 },

        fn: (h) => {
          fx.art('toll', h.x, 0, h.z, c, h.r, 0);
          fx.wave(h.x, h.z, h.r, c, 0.4, 0.25, 1.5);
          draw(h.x, h.z, h.r + 1, 7);
          for (let j = 0; j < 14; j++) {
            const q = (j / 14) * TAU;
            const x = h.x + Math.sin(q) * h.r * 0.85;
            const z = h.z + Math.cos(q) * h.r * 0.85;
            fx.burst({ n: 1, x, z, y: 0.3, c, sp: 0.5, up: 6, grav: -1, kind: 0, size: 0.34, life: 0.6 });
          }
          audio.play('bell', { x: h.x, z: h.z, v: 0.5, p: 1.3 - i * 0.15 });
        },
      });
    }
  },

  /** down through the floor, and up again a little further on, with a wave of coals */
  dash: {
    style: tr('heroes.odo.dash.style'),
    t: 0.3,
    v: 19.5,
    inv: 0.38,
    cd: 0.62,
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

    end(p) {
      const c = p.slotCol.dash || p.col;
      const hard = T(p).has('under');
      audio.play('fire', { v: 0.4, p: 0.9 });
      fx.art('quake', p.x, 0, p.z, c, 2.5, 0);
      fx.wave(p.x, p.z, 2.7, c, 0.3, 0.2);
      hitCircle(p.x, p.z, 2.5, hard ? 64 : 32, 'dash', { heavy: true, kb: 7, pc: 0.7, c });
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
    swing(p, { dmg: 48, arc: TAU, r: 4.1, r0: 1.3, kb: -7, heavy: true, pc: 1.1, d: 0.34, p: 0.8 });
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
        ['might', '190', tr('heroes.odo.novas.wreck.chips.1.2')],
        ['clock', '4 s', tr('heroes.odo.novas.wreck.chips.0.2')],
      ],
      d: tr('heroes.odo.novas.wreck.d'),

      /** the ship that took the choir down comes in once more, burning */
      *run(p) {
        audio.play('nova', { v: 0.7, p: 0.7 });
        audio.play('water', { v: 0.9, p: 0.7 });
        face(p);
        pose(p, duo([-2.6, 0.5], [-2.6, -0.5], 0, -0.1));
        const c = p.col;
        const a = p.yaw;
        const HALF = 3.6;
        let next = 0;
        yield* w(p, 0.12);
        pose(p, duo([-1.3, 0.2], [-1.3, -0.2], 0, 0.5), 40);
        fx.shake(0.6);
        front(p.x - Math.sin(a) * 1.5, p.z - Math.cos(a) * 1.5, {
          a,
          half: HALF,
          L: 16,
          v: 13,
          dmg: 190,
          src: 'nova',
          kb: 16,

          draw: (q) => {
            const [s, k] = [Math.sin(a), Math.cos(a)];
            const up = Math.min(1, q.t * 5) * Math.min(1, (q.dur - q.t) * 4);
            organ(q, a, HALF + 0.2, 2.3 * up, c, 2.3 * up);
            for (const l of [-1, 0, 1]) {
              const [x, z] = [q.x + k * l * HALF * 0.62, q.z - s * l * HALF * 0.62];
              fx.lamp(x, 1.6, z, c, 7, up);
              fx.burst({ n: 1, x, z, y: 1, rad: 0.8, c, sp: 1, up: 3, grav: -2, kind: 0, size: 0.34, life: 0.5 });
            }
            next -= G.dt;
            if (next > 0) return;
            next = 0.2;
            fx.shake(0.12);
            coals(q.x, q.z, HALF * 0.8, 4, 14, c);
          },
        });
        yield* w(p, 0.35);
      },
    },
    requiem: {
      name: tr('heroes.odo.novas.requiem.name'),
      icon: 'bell',
      chips: [
        ['might', '5 × 75', tr('heroes.odo.novas.requiem.chips.0.2')],
        ['dizzy', '', tr('heroes.odo.novas.requiem.chips.1.2')],
      ],
      d: tr('heroes.odo.novas.requiem.d'),

      *run(p) {
        pose(p, duo([-2.8, 0.3], [-2.8, -0.3], 0, -0.25));
        audio.play('nova', { v: 0.6 });
        for (let i = 0; i < 5; i++) {
          later(i * 0.5, () => {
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
            hitCircle(p.x, p.z, 10, 75, 'nova', { heavy: true, kb: 3, stag: 0.5 });
            heal(3, true);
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
            s.f_hymn = 0.4;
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
