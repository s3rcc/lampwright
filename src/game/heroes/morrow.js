// MORROW, the Necromancer. Candle Scythe. Each of the dead gets a candle, and while it burns they walk.
// The dead are thralls (game/thralls). There is one way to call them, the same with every weapon: hold the Attack. Two
// calls are kept in store (summon, combat/charges.js); which kind gets up is said by `thrall`, here or in the Aspect.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { rgb } from '../../core/utils.js';
import { ROOM_STATE } from '../../constants/rooms.js';
import { fx } from '../../render/fx.js';
import { damageEnemy, heal, hitCircle, hitLine } from '../combat/blows.js';
import { hazard } from '../combat/hazards.js';
import { eachIn, nearest } from '../combat/space.js';
import { callThralls, hurryThralls, maddenThralls, raiseThrall, sendThralls, snuffThrall } from '../thralls/thralls.js';
import { T, w, col, face, swing, bolt, pose, both, lamp, draw, gain, say, stun, tm, aspect, node } from '../kit.js';
import { tr } from '../../lang/index.js';
import { DEEP, flash, hands, shot } from './forms/ink.js';

const S = Math.sin;
const K = Math.cos;
const SOUL = DEEP.soul;
const PACK = 4; // of the Mourner's guests at once
const WILD = 5; // seconds the dead are wild when the gauge has filled
const VIGIL = 8; // seconds of the Long Vigil
const NEAR = 6.5; // how far away the dead can be called

/** the kind that comes in numbers, also for whoever leads the one big one */
const common = (p) => (p.moves.thrall === 'hound' ? 'hound' : 'walker');

const fighting = () => G.run?.state === ROOM_STATE.FIGHT;
export const wisp = () => shot('wisp', 0.75, { deep: SOUL });

/** the gauge is full: whoever is up goes wild, and one more can be called */
const wake = (p) => {
  p.tr = 0;
  p.wildUntil = G.time + WILD;
  p.callBack();
  maddenThralls(WILD);
  audio.play('bell', { v: 0.35, p: 1.6 });
  fx.wave(p.x, p.z, 3.2, p.col, 0.45, 0.16, 1.3);
  say(p, tr('heroes.morrow.trait.up'), p.col);
};

const isWild = (p) => G.time < (p.wildUntil ?? -9);
const inVigil = (p) => G.time < (p.vigilUntil ?? -9);

/** the one skill that calls the dead: they get up where the hero points, and whoever stands there feels it */
function* call(p) {
  face(p);
  pose(p, both(0, -2.8, 0.2, -0.25), 34);
  yield* w(p, 0.05);
  pose(p, both(-0.1, -1.05, 1.1, 0.45), 48);
  const t = p.aimPoint(NEAR);
  const c = col(p, 'attack');
  const o = { om: 1, heavy: true, kb: 5, pc: 1, stag: 0.35 };
  fx.art('grave', t.x, 0, t.z, c, 2.6, p.yaw, SOUL);
  flash(t.x, t.z, c, 2.6);
  audio.play('slam', { x: t.x, z: t.z, v: 0.35, p: 1.35 });
  hitCircle(t.x, t.z, 2.4, 42, 'attack', o);
  callThralls(p, p.moves.thrall, t, inVigil(p) ? { extra: true, wax: 0.5 } : {});
  yield* w(p, 0.16);
}

/** a circle that hurts, with the light of the dead. o: src, om */
export const deadlight = (x, z, r, dmg, c, o = {}) => {
  fx.art('grave', x, 0, z, c, r, 0, SOUL);
  fx.art('snuff', x, 0, z, c, r * 0.8, 0, SOUL);
  flash(x, z, c, r);
  audio.play('fire', { x, z, v: 0.5, p: 0.8, gap: 0.04 });
  hitCircle(x, z, r, dmg, o.src || 'burst', { om: o.om, heavy: true, kb: 6, pc: 0.8, c: o.src ? undefined : c });
};

/** everybody who is up leaps to one place. o: dmg, r, all, land, foe, stun */
export const order = (p, t, o) => {
  const stern = T(p).has('stern');
  const sent = sendThralls(t.x, t.z, {
    src: 'special',
    pc: 0.4,
    ...o,
    stag: stern ? 0.9 : 0.25,
    stun: Math.max(o.stun || 0, stern ? 0.8 : 0),
  });
  if (stern && !sent) eachIn(t.x, t.z, o.r, (e) => stun(e, 0.8));
  if (sent) fx.wave(t.x, t.z, o.r, col(p, 'special'), 0.34, 0.1);
};

/** a flame leaves a foe that was reaped, and goes for the next one */
const soulOut = (p, e, c) => {
  const to = nearest(e.x, e.z, 7, new Set([e])) || e;
  bolt(p, {
    x: e.x,
    z: e.z,
    ang: to === e ? p.yaw + Math.PI : Math.atan2(to.x - e.x, to.z - e.z),
    src: 'special',
    c,
    sp: 9,
    acc: 14,
    home: 9,
    dmg: 34,
    r: 0.5,
    life: 1.4,
    kb: 2,
    om: 1,
    pc: 0.4,
    style: 'none',
    draw: wisp(),
  });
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
  rate: [3, 4, 3, 4],
  line: tr('heroes.morrow.line'),
  blurb: tr('heroes.morrow.blurb'),
  base: { life: 100, lumen: 80, speed: 6.8, regen: 5, armor: 0.05 },
  /** the kind in thralls/registry.js that gets up for them */
  thrall: 'walker',
  /** Attack held down calls them: how many calls are kept, and seconds until one is back. free: when none is used up */
  summon: { n: 2, cd: 5, free: inVigil },
  trait: {
    name: tr('heroes.morrow.trait.name'),
    icon: 'skull',
    max: 20,
    d: tr('heroes.morrow.trait.d'),

    hit: (p, e, d, src) => {
      if (src === 'attack' || src === 'special') p.marked = e;
      if (!isWild(p)) gain(p, src === 'thrall' ? 0.5 : 1);
    },

    kill: (p, e) => {
      if (!isWild(p)) gain(p, 2);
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
      hitCircle(x, z, 2.2, 16, 'burst', { c: p.col });
    },

    /** a thrall's candle has gone out */
    out: (p, t) => {
      if (p.st.f_tithe) heal(p.st.f_tithe, true);
      if (p.st.f_dirge) p.gainLumen(p.st.f_dirge);
      if (p.st.f_last) deadlight(t.x, t.z, 2.5, p.st.f_last, t.def.c);
    },
  },
  combo: 3,
  range: 3.4,
  castCd: 4.5,
  sk: {
    attack: [tr('heroes.morrow.sk.attack.0'), tr('heroes.morrow.sk.attack.1')],
    special: [tr('heroes.morrow.sk.special.0'), tr('heroes.morrow.sk.special.1')],
    cast: [tr('heroes.morrow.sk.cast.0'), tr('heroes.morrow.sk.cast.1')],
    dash: [tr('heroes.morrow.sk.dash.0'), tr('heroes.morrow.sk.dash.1')],
    omA: [tr('heroes.morrow.sk.omA.0'), 0, 0.4, tr('heroes.morrow.sk.omA.3')],
    omS: [tr('heroes.morrow.sk.omS.0'), 22, 0.6, tr('heroes.morrow.sk.omS.3')],
    omC: [tr('heroes.morrow.sk.omC.0'), 28, 0.7, tr('heroes.morrow.sk.omC.3')],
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
        s.trMax -= 5;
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
    if (l.has('words')) s.f_last = (s.f_last || 0) + 55;
    if (l.has('again')) s.f_twice = 1;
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
            s.f_spade = (s.f_spade || 0) + 0.25;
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

  /** out, back, and once through the floor: where the blade has been, there is light in the cut */
  *attack(p, n) {
    face(p);
    if (n < 2) {
      const s = n ? -1 : 1;
      p.lunge(5.5);
      pose(p, both(s * 1.1, -1.25, 1.2, 0.1, 0.45, s * 0.9), 28);
      yield* w(p, 0.09);
      pose(p, both(-s * 1.1, -1.5, 1.6, 0.24, 0.2, -s * 0.9), 40);
      swing(p, { dmg: 24, arc: 2.8, r: 3.5, dir: s, kb: n ? -4 : 3, pc: 0.8, art: 'reap', deep: SOUL, p: 0.95 });
      yield* w(p, 0.17);
      return;
    }
    pose(p, both(0.35, -2.7, 0.3, -0.2), 26);
    yield* w(p, 0.13);
    p.lunge(6);
    pose(p, both(-0.15, -1.05, 1.5, 0.45), 48);
    const a = p.yaw;
    const c = col(p, 'attack');
    audio.play('heavy', { v: 0.45, p: 1.1 });
    fx.art('chop', p.x, 0.9, p.z, c, 3.4 * (1 + p.st.reach), a, SOUL, 0, 0, p);
    fx.row('grave', p.x + S(a) * 1.6, p.z + K(a) * 1.6, a, 4.2, 3, c, 1.15, SOUL, 0.05, 0.1);
    flash(p.x + S(a) * 2.4, p.z + K(a) * 2.4, c, 2.6, 0.25);
    fx.shake(0.2);
    hitLine(p.x, p.z, a, 6 * (1 + p.st.reach), 1.05, 50, 'attack', { heavy: true, kb: 8, pc: 1.3, stag: 0.3 });
    yield* w(p, 0.26);
  },

  /** the scythe goes there by itself, turning, and comes back. The dead go with it */
  *special(p) {
    face(p);
    pose(p, both(0.9, -1.8, 1, -0.05, 0.4, 0.7), 34);
    yield* w(p, 0.09);
    pose(p, both(-0.8, -1.5, 1.7, 0.3, 0.1, -0.6), 46);
    const t = p.aimPoint(9);
    audio.play('throw', { v: 0.6, p: 0.9 });
    bolt(p, {
      src: 'special',
      sp: 25,
      acc: -56,
      minSp: -99,
      ret: 0.45,
      life: 1.5,
      dmg: 34,
      r: 0.95,
      size: 0.8,
      pierce: 99,
      kb: 4,
      pc: 0.8,
      lit: 1,
      wall: false,
      style: 'none',
      draw: shot('disc', 1.35, { deep: SOUL, spin: 15 }),
    });
    order(p, t, { dmg: 24, r: 1.9 });
    yield* w(p, 0.22);
  },

  *omAttack(p) {
    yield* call(p);
  },

  /** all the way round, and what is reaped does not lie still: a flame leaves every one of them for the next */
  *omSpecial(p) {
    const twice = T(p).has('scythe');
    const c = col(p, 'special');
    for (let i = 0; i <= +twice; i++) {
      face(p);
      pose(p, both(1.4, -1.35, 1.4, 0.05, 0.5, 1), 30);
      yield* w(p, 0.1);
      p.lunge(5);
      pose(p, both(-1.4, -1.5, 1.6, 0.3, 0.2, -1), 42);
      const R = 4.8 * (1 + p.st.reach);
      fx.art('harvest', p.x, 1, p.z, c, R, p.yaw, SOUL, !(i & 1), 0, p);
      audio.play('swing2', { v: 0.8, p: 0.7 });
      flash(p.x, p.z, c, 4);
      fx.shake(0.35);
      eachIn(p.x, p.z, R, (e) => {
        damageEnemy(e, 112, 'special', { om: 1, heavy: true, kb: 6, pc: 1.6, ox: p.x, oz: p.z });
        soulOut(p, e, c);
      });
      hurryThralls(3);
      yield* w(p, 0.24);
    }
  },

  /** a grave that nobody filled in. It pulls at whoever is near, and at the end somebody shuts it */
  cast(p, om) {
    const t = p.aimPoint(7);
    const deep = T(p).has('deep');
    const shut = (om ? 135 : 62) * (deep ? 1.6 : 1);
    audio.play('slam', { x: t.x, z: t.z, v: 0.45, p: 0.8 });
    if (om) order(p, t, { dmg: 40, r: 2.4, all: true });
    lamp(p, {
      ...t,
      r: (om ? 4.6 : 3.2) * (deep ? 1.25 : 1),
      dmg: om ? 18 : 12,
      c: rgb(p.aspect.c),
      dur: 3.6,

      draw: (z, k, a, c, R) => {
        draw(z.x, z.z, R + 1.4, 26 * G.dt);
        fx.pool(z.x, z.z, R * 1.2, c, 0.35 * a);
        fx.ring(z.x, z.z, R, c, 0.7 * a, 0.08);
        fx.show('pit', z.x, 0, z.z, c, R, 0, z.t, a, SOUL);
        fx.lamp(z.x, 0.8, z.z, c, R * 2, a);
      },

      tick: (z) => {
        const n = Math.random() * 6.28;
        fx.art('hand', z.x + S(n) * z.r * 0.6, 0, z.z + K(n) * z.r * 0.6, p.slotCol.cast || p.col, 0.6, 0, SOUL, n > 3);
      },

      end: (z) => {
        const c = p.slotCol.cast || p.col;
        hands(z.x, z.z, z.r * 0.8, c, SOUL);
        deadlight(z.x, z.z, z.r, shut, c, { src: 'cast', om: om ? 1 : 0 });
      },
    });
  },

  /** gone, and a candle stands where they were. It does not stand there long */
  dash: {
    style: tr('heroes.morrow.dash.style'),
    t: 0.27,
    v: 21,
    inv: 0.35,
    cd: 0.6,
    n: 1,

    start(p) {
      hurryThralls(1.6);
      const c = p.slotCol.dash || p.col;
      fx.art('snuff', p.x, 0, p.z, c, 1.1, 0, SOUL);
      hazard({
        own: 0,
        hide: true,
        x: p.x,
        z: p.z,
        r: 2.3,
        delay: 0.5,
        dmg: 30,
        src: 'dash',
        c,
        o: { heavy: true, kb: 5, pc: 0.6 },

        draw: (h, k) => {
          fx.glow(h.x, 0.5 + k * 0.25, h.z, 0.35 + k * 0.7, c, 0.9);
          fx.circ(h.x, h.z, 2.3, c, 0.3, k);
        },

        fn: (h) => {
          fx.art('grave', h.x, 0, h.z, c, 2.1, 0, SOUL);
          fx.art('snuff', h.x, 0, h.z, c, 1.7, 0, SOUL);
          flash(h.x, h.z, c, 2, 0.22);
          audio.play('fire', { x: h.x, z: h.z, v: 0.4, p: 1.3 });
        },
      });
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

  /** round the ankles, and up */
  *dashAttack(p) {
    p.lunge(4);
    pose(p, both(1.1, -1.1, 1.3, 0.25, 0.4, 0.9), 42);
    yield* w(p, 0.05);
    pose(p, both(-1.2, -1.6, 1.6, 0.3, 0.2, -0.9), 46);
    swing(p, { dmg: 44, arc: 3.2, r: 4.1, kb: -8, heavy: true, pc: 1.2, art: 'reap', deep: SOUL, p: 0.8 });
    yield* w(p, 0.2);
  },

  novas: {
    vigil: {
      name: tr('heroes.morrow.novas.vigil.name'),
      icon: 'crowd',
      chips: [
        ['might', '110', tr('heroes.morrow.novas.vigil.chips.0.2')],
        ['clock', `${VIGIL} s`, tr('heroes.morrow.novas.vigil.chips.1.2')],
      ],
      d: tr('heroes.morrow.novas.vigil.d'),

      *run(p) {
        audio.play('nova', { v: 0.8, p: 0.8 });
        audio.play('bell', { v: 0.6, p: 0.7 });
        pose(p, both(0, -2.9, 0.1, -0.25));
        const c = p.col;
        fx.wave(p.x, p.z, 5, c, 0.6, 0.2, 1.4);
        deadlight(p.x, p.z, 4.6, 110, c, { src: 'nova' });
        p.vigilUntil = G.time + VIGIL;
        p.callBack();
        p.callBack();
        maddenThralls(VIGIL);
        yield* w(p, 0.25);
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
            s.trMax -= 4;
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
