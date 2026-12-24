// MORROW, the Necromancer. Candlecrook. Each of the dead gets a candle, and while it burns they walk.
// The dead are thralls (game/thralls). Which kind gets up is said by `thrall`, here or in the Aspect.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { rgb } from '../../core/utils.js';
import { ROOM_STATE } from '../../constants/rooms.js';
import { fx } from '../../render/fx.js';
import { heal, hitCircle } from '../combat/blows.js';
import { burstThralls, hurryThralls, raiseThrall, sendThralls, snuffThrall } from '../thralls/thralls.js';
import { T, w, col, face, swing, bolt, pose, both, lamp, gain, say, tm, aspect, node } from '../kit.js';
import { tr } from '../../lang/index.js';
import { THRALL } from '../thralls/registry.js';
import { DEEP, flash, shot } from './forms/ink.js';

const S = Math.sin;
const K = Math.cos;
const SOUL = DEEP.soul;
const PACK = 4; // of the Mourner's guests at once

/** the kind that comes in numbers, also for whoever leads the one big one */
const common = (p) => (p.moves.thrall === 'hound' ? 'hound' : 'walker');

const fighting = () => G.run?.state === ROOM_STATE.FIGHT;
export const wisp = () => shot('wisp', 0.75, { deep: SOUL });

/** the gauge is full: somebody gets up. Beside the hero, a little to one side */
const wake = (p) => {
  p.tr = 0;
  const side = (p.wakeSide = -(p.wakeSide || 1));
  const a = p.yaw + side * 1.3;
  audio.play('bell', { v: 0.3, p: 1.7 });
  const t = raiseThrall(p, p.moves.thrall, { x: p.x + S(a) * 1.7, z: p.z + K(a) * 1.7 });
  if (t?.phase !== 'rise') hurryThralls(3); // nobody left to wake: a candle was changed instead
};

/** a circle that hurts, with the light of the dead. o: src, om */
export const deadlight = (x, z, r, dmg, c, o = {}) => {
  fx.art('grave', x, 0, z, c, r, 0, SOUL);
  fx.art('snuff', x, 0, z, c, r * 0.8, 0, SOUL);
  flash(x, z, c, r);
  audio.play('boom', { x, z, v: 0.45, p: 1.3, gap: 0.04 });
  hitCircle(x, z, r, dmg, o.src || 'burst', { om: o.om, heavy: true, kb: 6, pc: 0.8, c: o.src ? undefined : c });
};

export default {
  name: tr('heroes.morrow.name'),
  title: tr('heroes.morrow.title'),
  weapon: tr('heroes.morrow.weapon'),
  arm: 'crook',
  role: tr('heroes.morrow.role'),
  icon: 'skull',
  cost: 90,
  size: 1.03,
  rate: [2, 4, 3, 4],
  line: tr('heroes.morrow.line'),
  blurb: tr('heroes.morrow.blurb'),
  base: { life: 90, lumen: 70, speed: 6.7, regen: 4.6, armor: 0.04 },
  /** the kind in thralls/registry.js that gets up for them */
  thrall: 'walker',
  trait: {
    name: tr('heroes.morrow.trait.name'),
    icon: 'skull',
    max: 12,
    d: tr('heroes.morrow.trait.d'),

    hit: (p, e, d, src) => {
      if (src === 'attack' || src === 'special') p.marked = e;
      if (!gain(p, 1) || G.time - (p.saidAt ?? -9) < 9) return; // not every time: the dead show it themselves
      p.saidAt = G.time;
      say(p, tr('heroes.morrow.trait.up'), p.col);
    },

    kill: (p, e) => {
      gain(p, 2);
      if (!p.st.f_all || e.boss || G.thralls.filter((t) => t.guest).length >= PACK) return;
      raiseThrall(p, common(p), { x: e.x, z: e.z, guest: true, wax: 0.4 });
    },

    tick: (p) => {
      if (p.tr >= p.trMax && fighting()) wake(p);
    },

    /** somebody else pays */
    hurt: (p) => {
      if (!p.st.f_stead || G.time - (p.steadAt ?? -9) < 8 || !snuffThrall()) return;
      p.steadAt = G.time;
      heal(8);
    },

    /** a thrall has struck at x, z */
    bite: (p, x, z) => {
      if (!p.st.f_parish) return;
      fx.wave(x, z, 2.2, p.col, 0.25, 0.1);
      hitCircle(x, z, 2.2, 14, 'burst', { c: p.col });
    },

    /** a thrall's candle has gone out */
    out: (p, t) => {
      if (p.st.f_tithe) heal(p.st.f_tithe, true);
      if (p.st.f_dirge) p.gainLumen(p.st.f_dirge);
      if (p.st.f_last) deadlight(t.x, t.z, 2.5, p.st.f_last, t.def.c);
    },
  },
  combo: 3,
  range: 3.2,
  castCd: 5,
  sk: {
    attack: [tr('heroes.morrow.sk.attack.0'), tr('heroes.morrow.sk.attack.1')],
    special: [tr('heroes.morrow.sk.special.0'), tr('heroes.morrow.sk.special.1')],
    cast: [tr('heroes.morrow.sk.cast.0'), tr('heroes.morrow.sk.cast.1')],
    dash: [tr('heroes.morrow.sk.dash.0'), tr('heroes.morrow.sk.dash.1')],
    omA: [tr('heroes.morrow.sk.omA.0'), 18, 0.6, tr('heroes.morrow.sk.omA.3')],
    omS: [tr('heroes.morrow.sk.omS.0'), 24, 0.65, tr('heroes.morrow.sk.omS.3')],
    omC: [tr('heroes.morrow.sk.omC.0'), 30, 0.7, tr('heroes.morrow.sk.omC.3')],
  },
  aspects: [
    aspect(
      'base',
      tr('heroes.morrow.aspects.base.name'),
      tr('heroes.morrow.aspects.base.d'),
      (s) => {
        s.f_wax = 0.15;
      },
      0xc6f25a,
      0,
    ),
    aspect(
      'hunt',
      tr('heroes.morrow.aspects.hunt.name'),
      tr('heroes.morrow.aspects.hunt.d'),
      (s) => {
        s.trMax -= 4;
        s.speed += 0.05;
      },
      0xe8c46c,
    ),
    aspect(
      'barrow',
      tr('heroes.morrow.aspects.barrow.name'),
      tr('heroes.morrow.aspects.barrow.d'),
      (s) => {
        s.maxHp += 20;
        s.speed -= 0.05;
      },
      0xffb878,
    ),
  ],
  techs: [
    tm('tallow', 'lantern', tr('heroes.morrow.techs.tallow.name'), tr('heroes.morrow.techs.tallow.d')),
    tm('room', 'twins', tr('heroes.morrow.techs.room.name'), tr('heroes.morrow.techs.room.d')),
    tm('words', 'flare', tr('heroes.morrow.techs.words.name'), tr('heroes.morrow.techs.words.d')),
    tm('stern', 'dizzy', tr('heroes.morrow.techs.stern.name'), tr('heroes.morrow.techs.stern.d')),
    tm('deep', 'gate', tr('heroes.morrow.techs.deep.name'), tr('heroes.morrow.techs.deep.d')),
    tm('scythe', 'slash', tr('heroes.morrow.techs.scythe.name'), tr('heroes.morrow.techs.scythe.d')),
    tm('again', 'hearth', tr('heroes.morrow.techs.again.name'), tr('heroes.morrow.techs.again.d')),
    tm('quick', 'haste', tr('heroes.morrow.techs.quick.name'), tr('heroes.morrow.techs.quick.d')),
  ],
  tech: (p, s) => {
    const l = T(p);
    if (l.has('tallow')) s.f_wax = (s.f_wax || 0) + 0.5;
    if (l.has('room')) s.f_more = (s.f_more || 0) + 1;
    if (l.has('words')) s.f_last = (s.f_last || 0) + 45;
    if (l.has('quick')) s.atkSpeed += 0.22;
  },
  mastery: [
    {
      name: tr('heroes.morrow.mastery.0.name'),
      icon: 'attack',
      nodes: [
        node(
          'a1',
          tr('heroes.morrow.mastery.0.nodes.a1.name'),
          tr('heroes.morrow.mastery.0.nodes.a1.d'),
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          tr('heroes.morrow.mastery.0.nodes.a2.name'),
          tr('heroes.morrow.mastery.0.nodes.a2.d'),
          (s) => {
            s.reach += 0.1;
          },
          40,
        ),
        node(
          'a3',
          tr('heroes.morrow.mastery.0.nodes.a3.name'),
          tr('heroes.morrow.mastery.0.nodes.a3.d'),
          (s) => {
            s.special += 0.4;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.morrow.mastery.1.name'),
      icon: 'lantern',
      nodes: [
        node(
          'b1',
          tr('heroes.morrow.mastery.1.nodes.b1.name'),
          tr('heroes.morrow.mastery.1.nodes.b1.d'),
          (s) => {
            s.f_wax = (s.f_wax || 0) + 0.2;
          },
          20,
        ),
        node(
          'b2',
          tr('heroes.morrow.mastery.1.nodes.b2.name'),
          tr('heroes.morrow.mastery.1.nodes.b2.d'),
          (s) => {
            s.thrall += 0.2;
          },
          40,
        ),
        node(
          'b3',
          tr('heroes.morrow.mastery.1.nodes.b3.name'),
          tr('heroes.morrow.mastery.1.nodes.b3.d'),
          (s) => {
            s.f_start = 1;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.morrow.mastery.2.name'),
      icon: 'cast',
      nodes: [
        node(
          'c1',
          tr('heroes.morrow.mastery.2.nodes.c1.name'),
          tr('heroes.morrow.mastery.2.nodes.c1.d'),
          (s) => {
            s.cast += 0.15;
            s.castR += 0.1;
          },
          20,
        ),
        node(
          'c2',
          tr('heroes.morrow.mastery.2.nodes.c2.name'),
          tr('heroes.morrow.mastery.2.nodes.c2.d'),
          (s) => {
            s.novaGain += 0.15;
          },
          40,
        ),
        node('c3', tr('heroes.morrow.mastery.2.nodes.c3.name'), tr('heroes.morrow.mastery.2.nodes.c3.d'), () => {}, 75),
      ],
    },
    {
      name: tr('heroes.morrow.mastery.3.name'),
      icon: 'shield',
      nodes: [
        node(
          'd1',
          tr('heroes.morrow.mastery.3.nodes.d1.name'),
          tr('heroes.morrow.mastery.3.nodes.d1.d'),
          (s) => {
            s.armor += 0.04;
          },
          20,
        ),
        node(
          'd2',
          tr('heroes.morrow.mastery.3.nodes.d2.name'),
          tr('heroes.morrow.mastery.3.nodes.d2.d'),
          (s) => {
            s.maxHp += 15;
          },
          40,
        ),
        node(
          'd3',
          tr('heroes.morrow.mastery.3.nodes.d3.name'),
          tr('heroes.morrow.mastery.3.nodes.d3.d'),
          (s) => {
            s.f_stead = 1; // somebody else pays
          },
          75,
        ),
      ],
    },
  ],

  /** two hooks, and a flame from the candle at the end of the crook */
  *attack(p, n) {
    face(p);
    if (n < 2) {
      const s = n ? -1 : 1;
      p.lunge(5);
      pose(p, both(s * 0.8, -1.2, 1.1, 0.12, 0.4, s * 0.8), 28);
      yield* w(p, 0.08);
      pose(p, both(-s * 0.9, -1.45, 1.6, 0.2, 0.2, -s * 0.8), 36);
      swing(p, { dmg: 13, arc: 2.4, r: 3.2, dir: s, kb: 3, pc: 0.8, art: 'reap', deep: SOUL, p: 1.1 });
      yield* w(p, 0.17);
      return;
    }
    pose(p, both(0.3, -2.5, 0.5, -0.15), 26);
    yield* w(p, 0.13);
    p.lunge(3);
    pose(p, both(-0.2, -1.3, 1.5, 0.3), 42);
    audio.play('fire', { v: 0.4, p: 1.4 });
    bolt(p, {
      dmg: 25,
      sp: 19,
      r: 0.45,
      home: 3,
      pierce: 1,
      life: 0.8,
      kb: 5,
      pc: 1,
      lit: 1,
      style: 'none',
      draw: wisp(),
    });
    yield* w(p, 0.27);
  },

  /** says where, and they go. One flame of their own goes along */
  *special(p) {
    face(p);
    pose(p, both(0.5, -2.3, 0.7, -0.1), 34);
    yield* w(p, 0.09);
    pose(p, both(-0.3, -1.5, 1.6, 0.25), 44);
    const t = p.aimPoint(9);
    audio.play('throw', { v: 0.5, p: 1.2 });
    bolt(p, {
      src: 'special',
      dmg: 24,
      sp: 21,
      r: 0.5,
      home: 2.5,
      life: 0.7,
      kb: 4,
      pc: 0.9,
      lit: 1,
      style: 'none',
      draw: wisp(),
    });
    const stern = T(p).has('stern');
    if (
      sendThralls(t.x, t.z, {
        dmg: 24,
        r: 1.9,
        src: 'special',
        pc: 0.4,
        stag: stern ? 0.9 : 0.25,
        stun: stern ? 0.8 : 0,
      })
    ) {
      fx.wave(t.x, t.z, 1.9, col(p, 'special'), 0.34, 0.1);
    }
    yield* w(p, 0.24);
  },

  /** once around, for everybody who is due */
  *omAttack(p) {
    const twice = T(p).has('scythe');
    const c = col(p, 'attack');
    for (let i = 0; i <= +twice; i++) {
      face(p);
      pose(p, both(1.1, -1.3, 1.4, 0.05, 0.5, 0.9), 30);
      yield* w(p, 0.09);
      p.lunge(5);
      pose(p, both(-1.2, -1.45, 1.6, 0.3, 0.2, -0.9), 40);
      const n = swing(p, {
        dmg: twice ? 52 : 70,
        arc: 4.6,
        r: 4.7,
        dir: i ? -1 : 1,
        kb: 6,
        heavy: true,
        om: 1,
        pc: 1.4,
        art: 'harvest',
        deep: SOUL,
        snd: 'swing2',
        v: 0.8,
        p: 0.7,
      });
      gain(p, n);
      flash(p.x, p.z, c, 4);
      fx.shake(0.35);
      yield* w(p, 0.22);
    }
  },

  /** all their light at once. What is left of it goes where the hero points */
  *omSpecial(p) {
    face(p);
    pose(p, both(0, -2.9, 0.1, -0.2), 30);
    yield* w(p, 0.1);
    pose(p, both(0, -0.9, 1.5, 0.55), 48);
    const c = col(p, 'special');
    const t = p.aimPoint(8);
    audio.play('bell', { v: 0.6, p: 0.8 });
    const spots = burstThralls({ src: 'special', om: 1 });
    deadlight(t.x, t.z, 2.6, 78, c, { src: 'special', om: 1 });
    if (T(p).has('again')) for (const q of spots) raiseThrall(p, q.kind, { x: q.x, z: q.z, wax: 0.5 });
    fx.shake(0.4);
    yield* w(p, 0.3);
  },

  /** a grave that nobody filled in. It holds whoever stands at its edge, and lets one out */
  cast(p, om) {
    const t = p.aimPoint(7);
    const n = (om ? 3 : 1) + (T(p).has('deep') ? 1 : 0);
    audio.play('slam', { x: t.x, z: t.z, v: 0.45, p: 0.8 });
    const kind = common(p);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + p.yaw;
      const far = n > 1 ? 1.3 : 0;
      const at = { x: t.x + S(a) * far, z: t.z + K(a) * far };
      if (i || p.moves.thrall === 'warden') raiseThrall(p, kind, { ...at, extra: true, wax: 0.5 });
      else raiseThrall(p, kind, at);
    }
    lamp(p, {
      ...t,
      r: om ? 4.6 : 3.1,
      dmg: om ? 16 : 10,
      c: rgb(p.aspect.c),

      draw: (z, k, a, c, R) => {
        fx.pool(z.x, z.z, R * 1.2, c, 0.35 * a);
        fx.ring(z.x, z.z, R, c, 0.7 * a, 0.08);
        fx.show('pit', z.x, 0, z.z, c, R, 0, z.t, a, SOUL);
        fx.lamp(z.x, 0.8, z.z, c, R * 2, a);
      },

      tick: (z) => {
        const n = Math.random() * 6.28;
        fx.art('hand', z.x + S(n) * z.r * 0.6, 0, z.z + K(n) * z.r * 0.6, p.slotCol.cast || p.col, 0.6, 0, SOUL, n > 3);
      },
    });
  },

  /** where they were there is smoke, as over a candle. Everybody hurries after them */
  dash: {
    style: tr('heroes.morrow.dash.style'),
    t: 0.27,
    v: 20,
    inv: 0.33,
    cd: 0.62,
    n: 1,

    start(p) {
      hurryThralls(1.4);
      fx.art('snuff', p.x, 0, p.z, p.slotCol.dash || p.col, 1.1, 0, SOUL);
    },

    during(p) {
      const c = p.slotCol.dash || p.col;
      fx.glow(p.x, 1.1, p.z, 0.8, c, 0.6);
      p.trailT = (p.trailT || 0) - G.dt;
      if (p.trailT > 0) return;
      p.trailT = 0.08;
      const smoke = [c[0] * 0.35 + 0.03, c[1] * 0.35 + 0.03, c[2] * 0.35 + 0.04];
      fx.art('puff', p.x, 0.3, p.z, smoke, 0.6, 0, SOUL, Math.random() < 0.5, 0.6);
    },
  },

  /** round the ankles */
  *dashAttack(p) {
    p.lunge(3);
    pose(p, both(0.9, -1.2, 1.3, 0.2, 0.4, 0.8), 40);
    yield* w(p, 0.05);
    pose(p, both(-1, -1.3, 1.6, 0.3, 0.2, -0.8), 44);
    swing(p, { dmg: 28, arc: 2.8, r: 3.9, kb: -8, heavy: true, pc: 1, art: 'reap', deep: SOUL, p: 0.9 });
    yield* w(p, 0.22);
  },

  novas: {
    vigil: {
      name: tr('heroes.morrow.novas.vigil.name'),
      icon: 'crowd',
      chips: [
        ['crowd', '+5', tr('heroes.morrow.novas.vigil.chips.0.2')],
        ['clock', '9 s', tr('heroes.morrow.novas.vigil.chips.1.2')],
      ],
      d: tr('heroes.morrow.novas.vigil.d'),

      *run(p) {
        audio.play('nova', { v: 0.8, p: 0.8 });
        audio.play('bell', { v: 0.6, p: 0.7 });
        pose(p, both(0, -2.9, 0.1, -0.25));
        const c = p.col;
        fx.wave(p.x, p.z, 5, c, 0.6, 0.2, 1.4);
        deadlight(p.x, p.z, 4.2, 60, c, { src: 'nova' });
        const kind = common(p);
        const nine = 9 / THRALL[kind].wax;
        for (let i = 0; i < 5; i++) {
          const a = p.yaw + (i / 5) * Math.PI * 2;
          raiseThrall(p, kind, { x: p.x + S(a) * 2.8, z: p.z + K(a) * 2.8, extra: true, wax: nine });
          yield* w(p, 0.05);
        }
        hurryThralls(5);
        yield* w(p, 0.2);
      },
    },
    king: {
      name: tr('heroes.morrow.novas.king.name'),
      icon: 'crown',
      chips: [
        ['might', '72', tr('heroes.morrow.novas.king.chips.0.2')],
        ['clock', '10 s', tr('heroes.morrow.novas.king.chips.1.2')],
      ],
      d: tr('heroes.morrow.novas.king.d'),

      *run(p) {
        const t = p.aimPoint(7);
        audio.play('nova', { v: 0.8, p: 0.6 });
        pose(p, both(0, -2.9, 0.1, -0.25));
        yield* w(p, 0.18);
        pose(p, both(0, -0.8, 1.5, 0.6), 44);
        deadlight(t.x, t.z, 4, 110, p.col, { src: 'nova' });
        raiseThrall(p, 'king', { ...t, extra: true });
        fx.shake(0.7);
        yield* w(p, 0.35);
      },
    },
  },
  callings: {
    shepherd: {
      name: tr('heroes.morrow.callings.shepherd.name'),
      icon: 'lantern',
      scene: 'thorn',
      c: 0xb8e060,
      line: tr('heroes.morrow.callings.shepherd.line'),
      steps: {
        sh0: {
          icon: 'twins',
          name: tr('heroes.morrow.callings.shepherd.steps.sh0.name'),
          d: tr('heroes.morrow.callings.shepherd.steps.sh0.d'),
          st: (s) => {
            s.f_more = (s.f_more || 0) + 1;
            s.f_wax = (s.f_wax || 0) + 0.25;
          },
        },
        sh1: {
          icon: 'might',
          name: tr('heroes.morrow.callings.shepherd.steps.sh1.name'),
          d: tr('heroes.morrow.callings.shepherd.steps.sh1.d'),
          st: (s) => {
            s.thrall += 0.3;
          },
        },
        sh2: {
          icon: 'haste',
          name: tr('heroes.morrow.callings.shepherd.steps.sh2.name'),
          d: tr('heroes.morrow.callings.shepherd.steps.sh2.d'),
          st: (s) => {
            s.f_brisk = (s.f_brisk || 0) + 0.2;
          },
        },
        sh3: {
          icon: 'toughness',
          name: tr('heroes.morrow.callings.shepherd.steps.sh3.name'),
          d: tr('heroes.morrow.callings.shepherd.steps.sh3.d'),
          st: (s) => {
            s.maxHp += 15;
            s.armor += 0.05;
            s.f_tithe = 1.5;
          },
        },
        shc: {
          cap: 1,
          icon: 'crowd',
          name: tr('heroes.morrow.callings.shepherd.steps.shc.name'),
          d: tr('heroes.morrow.callings.shepherd.steps.shc.d'),
          st: (s) => {
            s.f_parish = 1;
          },
        },
      },
    },
    mourner: {
      name: tr('heroes.morrow.callings.mourner.name'),
      icon: 'wick',
      scene: 'moth',
      c: 0x9fb8c8,
      line: tr('heroes.morrow.callings.mourner.line'),
      steps: {
        mo0: {
          icon: 'flare',
          name: tr('heroes.morrow.callings.mourner.steps.mo0.name'),
          d: tr('heroes.morrow.callings.mourner.steps.mo0.d'),
          st: (s) => {
            s.f_last = (s.f_last || 0) + 50;
          },
        },
        mo1: {
          icon: 'vial',
          name: tr('heroes.morrow.callings.mourner.steps.mo1.name'),
          d: tr('heroes.morrow.callings.mourner.steps.mo1.d'),
          st: (s) => {
            s.f_dirge = 4;
          },
        },
        mo2: {
          icon: 'ash',
          name: tr('heroes.morrow.callings.mourner.steps.mo2.name'),
          d: tr('heroes.morrow.callings.mourner.steps.mo2.d'),
          st: (s) => {
            s.trMax -= 3;
            s.f_wax = (s.f_wax || 0) - 0.25;
          },
        },
        mo3: {
          icon: 'blade',
          name: tr('heroes.morrow.callings.mourner.steps.mo3.name'),
          d: tr('heroes.morrow.callings.mourner.steps.mo3.d'),
          st: (s) => {
            s.crit += 0.07;
            s.critDmg += 0.3;
          },
        },
        moc: {
          cap: 1,
          icon: 'skull',
          name: tr('heroes.morrow.callings.mourner.steps.moc.name'),
          d: tr('heroes.morrow.callings.mourner.steps.moc.d'),
          st: (s) => {
            s.f_all = 1;
          },
        },
      },
    },
  },
};
