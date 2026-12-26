// LIGEIA, the Last Siren. Shell Harp. She plays from a distance, and every different thing she plays is held: three of
// them, and the room sings it back.
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { rand, TAU } from '../../core/utils.js';
import { C } from '../combat/colors.js';
import { hitCircle, heal } from '../combat/blows.js';
import { zone, hazard } from '../combat/hazards.js';
import { shoot } from '../combat/projectiles.js';
import { alive, gap, eachIn, nearest } from '../combat/space.js';
import { status } from '../combat/status.js';
import { T, w, col, face, front, pose, lamp, inLamp, gain, spend, draw, stun, tm, aspect, node } from '../kit.js';
import { DEEP, flash, shot, surf } from './forms/ink.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;
const { sea: SEA, lagoon: LAGOON } = DEEP;
const ROOM = 12; // whoever is further away than this hears nothing
export const FOAM = [0.35, 0.94, 0.85];
const PEARL = [1, 0.86, 0.92];

/** a tune, one step for each pluck: the game keeps it in the key of the music (KEYED in core/audio.js) */
const TUNE = [0, 4, 7, 12, 9, 7];
export const step = (i) => 2 ** (TUNE[i % TUNE.length] / 12);

/** water is the colour of the sea, until a gift colours it */
export const wet = (p, slot) => p.slotCol[slot] || FOAM;

/** water thrown up where somebody came down */
export const plash = (x, z, c, k = 1) => {
  fx.art('gush', x, 0, z, c, 0.85 * k, 0, SEA);
  fx.art('toll', x, 0, z, c, 1.9 * k, 0, SEA);
};

// ------------------------------------------------------------ the trait
/** three different ones have been played: everybody hears them again */
function refrain(p) {
  spend(p);
  p.sung = [];
  const sing = (k) => {
    if (p.dead) return;
    const R = 5 * (1 + p.st.castR);
    const c = p.col;
    fx.art('refrain', p.x, 0.1, p.z, c, R, rand(TAU), LAGOON);
    fx.light(p.x, 1.6, p.z, c, 8, 0.4, 3);
    audio.play('chord', { v: 0.55 * k });
    const n = hitCircle(p.x, p.z, R, 56 * k * (p.st.f_lure ? 1.6 : 1), 'burst', {
      c,
      heavy: true,
      kb: 4,
      noProc: true,
    });
    eachIn(p.x, p.z, R, (e) => status.dazzle(e, 1.5));
    if (p.st.f_lure) draw(p.x, p.z, R + 1, 13);
    if (!n) return;
    heal(p.st.f_balm ? 4 : 1, true);
    if (p.st.f_balm) p.gainLumen(10);
  };
  sing(1);
  const again = p.st.f_encore ? [0.4, 0.8] : T(p).has('coda') ? [0.45] : [];
  for (const t of again) later(t, () => sing(0.6));
}

/** she has played something. The same thing twice is not a tune */
export function held(p, what) {
  if (!p.tr) p.sung = [];
  p.sung ||= [];
  if (p.sung.includes(what) || !nearest(p.x, p.z, ROOM)) return;
  p.sung.push(what);
  audio.play('pluck', { v: 0.4, p: step(p.sung.length) });
  if (gain(p, 1)) refrain(p);
}

// ------------------------------------------------------------ how she stands
/** the harp against her shoulder, the right hand on its strings. k: 0 the longest string, 1 the shortest */
export const playing =
  (k, lean = 0) =>
  (r) => {
    r.set('torso', 0.04 + lean, -0.4 + k * 0.3, 0);
    r.set('head', 0.05, 0.35 - k * 0.2, 0.08);
    r.set('armL', -0.95, 0, 0.3);
    r.set('foreL', -1.35);
    r.set('armR', -1.15 - k * 0.35, 0, 0.35 - k * 0.85);
    r.set('foreR', -1.25 + k * 0.7);
  };

/** arms wide and head back: this one is sung */
export const singing = (r) => {
  r.set('torso', -0.22, 0, 0);
  r.set('head', -0.3, 0, 0);
  r.set('armL', -0.95, 0, 0.9);
  r.set('foreL', -0.8);
  r.set('armR', -1.6, 0, -1.0);
  r.set('foreR', -0.35);
};

/** one note, looking for somebody. o: off, dmg, big, pierce */
const note = (p, o) =>
  shoot({
    x: p.x + S(p.yaw) * 0.9,
    z: p.z + K(p.yaw) * 0.9,
    y: 1.25,
    ang: p.yaw + (o.off || 0),
    sp: 20,
    home: 4.5,
    life: 0.42 * (1 + p.st.reach),
    dmg: o.dmg,
    r: o.big ? 0.6 : 0.48,
    pierce: o.pierce ?? 1,
    style: 'none',
    kb: o.big ? 6 : 3,
    pc: o.big ? 0.9 : 0.7,
    c: col(p, 'attack'),
    lit: o.big,
    draw: shot(o.big ? 'chord' : 'note', o.big ? 0.56 : 0.46, { deep: LAGOON }),
  });

/** a jet of water from under somebody */
const jet = (p, x, z, r, dmg, delay, om) =>
  hazard({
    own: 0,
    hide: true,
    x,
    z,
    r,
    delay,
    dmg,
    src: 'cast',
    c: wet(p, 'cast'),
    o: { om, heavy: true, kb: 2, pc: 0.9, stag: 0.4 },
    draw: (h, k) => fx.circ(h.x, h.z, r, h.c, 0.35, k),

    fn: (h) => {
      fx.art('gush', h.x, 0, h.z, h.c, r, 0, SEA, rand() < 0.5);
      flash(h.x, h.z, h.c, r);
      audio.play('water', { x: h.x, z: h.z, v: 0.45, p: 1.2, gap: 0.06 });
    },
  });

/** n of them: first under those who are near, the rest round the middle */
const jets = (p, x, z, R, n, dmg, om) => {
  const l = G.enemies.filter((e) => alive(e) && !e.ghost && gap(e, x, z) < R);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.4;
    const e = l[i];
    const [X, Z] = e ? [e.x, e.z] : [x + S(a) * R * 0.6, z + K(a) * R * 0.6];
    jet(p, X, Z, 1.6, dmg, 0.18 + i * 0.09, om);
  }
};

export default {
  name: tr('heroes.ligeia.name'),
  title: tr('heroes.ligeia.title'),
  weapon: tr('heroes.ligeia.weapon'),
  arm: 'harp',
  role: tr('heroes.ligeia.role'),
  icon: 'shell',
  cost: 90,
  size: 1,
  rate: [3, 3, 4, 2],
  line: tr('heroes.ligeia.line'),
  blurb: tr('heroes.ligeia.blurb'),
  base: { life: 95, lumen: 90, speed: 6.8, regen: 5.6, armor: 0.05 },
  trait: {
    name: tr('heroes.ligeia.trait.name'),
    icon: 'lyre',
    max: 3,
    pips: 1,
    d: tr('heroes.ligeia.trait.d'),

    used: (p, k) => {
      // of an Attack only the last blow of the chain is worth holding
      if (k !== 'attack' || p.combo >= p.moves.combo) held(p, k);
    },
    omega: (p) => held(p, 'omega'),

    tick: (p) => {
      // what she holds goes round her until she lets it go
      const n = Math.floor(p.tr);
      for (let i = 0; i < n; i++) {
        const a = p.animT * 1.7 + (i / 3) * TAU;
        fx.show(
          'note',
          p.x + S(a) * 0.95,
          1.75 + S(p.animT * 2.3 + i) * 0.12,
          p.z + K(a) * 0.95,
          p.col,
          0.3,
          0,
          p.animT,
          1,
        );
      }
    },
  },
  combo: 4,
  range: 6.5,
  castCd: 3.2,
  sk: {
    attack: [tr('heroes.ligeia.sk.attack.0'), tr('heroes.ligeia.sk.attack.1')],
    special: [tr('heroes.ligeia.sk.special.0'), tr('heroes.ligeia.sk.special.1')],
    cast: [tr('heroes.ligeia.sk.cast.0'), tr('heroes.ligeia.sk.cast.1')],
    dash: [tr('heroes.ligeia.sk.dash.0'), tr('heroes.ligeia.sk.dash.1')],
    omA: [tr('heroes.ligeia.sk.omA.0'), 20, 0.55, tr('heroes.ligeia.sk.omA.3')],
    omS: [tr('heroes.ligeia.sk.omS.0'), 24, 0.65, tr('heroes.ligeia.sk.omS.3')],
    omC: [tr('heroes.ligeia.sk.omC.0'), 25, 0.6, tr('heroes.ligeia.sk.omC.3')],
  },
  aspects: [
    aspect(
      'base',
      tr('heroes.ligeia.aspects.base.name'),
      tr('heroes.ligeia.aspects.base.d'),
      (s) => {
        s.lumRegen += 0.8;
      },
      0x58f0d8,
      0,
    ),
    aspect(
      'conch',
      tr('heroes.ligeia.aspects.conch.name'),
      tr('heroes.ligeia.aspects.conch.d'),
      (s) => {
        s.special += 0.2;
        s.armor += 0.06;
      },
      0xffa878,
    ),
    aspect(
      'fiddle',
      tr('heroes.ligeia.aspects.fiddle.name'),
      tr('heroes.ligeia.aspects.fiddle.d'),
      (s) => {
        s.speed += 0.06;
        s.crit += 0.05;
      },
      0xff6ab0,
    ),
  ],
  techs: [
    tm('grace', 'attack', tr('heroes.ligeia.techs.grace.name'), tr('heroes.ligeia.techs.grace.d')),
    tm('canon', 'twins', tr('heroes.ligeia.techs.canon.name'), tr('heroes.ligeia.techs.canon.d')),
    tm('lure', 'might', tr('heroes.ligeia.techs.lure.name'), tr('heroes.ligeia.techs.lure.d')),
    tm('ninth', 'tide', tr('heroes.ligeia.techs.ninth.name'), tr('heroes.ligeia.techs.ninth.d')),
    tm('geyser', 'spring', tr('heroes.ligeia.techs.geyser.name'), tr('heroes.ligeia.techs.geyser.d')),
    tm('flukes', 'dash', tr('heroes.ligeia.techs.flukes.name'), tr('heroes.ligeia.techs.flukes.d')),
    tm('coda', 'lyre', tr('heroes.ligeia.techs.coda.name'), tr('heroes.ligeia.techs.coda.d')),
    tm('allegro', 'bolt', tr('heroes.ligeia.techs.allegro.name'), tr('heroes.ligeia.techs.allegro.d')),
  ],
  tech: (p, s) => {
    if (T(p).has('allegro')) s.atkSpeed += 0.2;
  },
  mastery: [
    {
      name: tr('heroes.ligeia.mastery.0.name'),
      icon: 'attack',
      nodes: [
        node(
          'a1',
          tr('heroes.ligeia.mastery.0.nodes.a1.name'),
          tr('heroes.ligeia.mastery.0.nodes.a1.d'),
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          tr('heroes.ligeia.mastery.0.nodes.a2.name'),
          tr('heroes.ligeia.mastery.0.nodes.a2.d'),
          (s) => {
            s.special += 0.2;
          },
          40,
        ),
        node(
          'a3',
          tr('heroes.ligeia.mastery.0.nodes.a3.name'),
          tr('heroes.ligeia.mastery.0.nodes.a3.d'),
          (s) => {
            s.omega += 0.25;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.ligeia.mastery.1.name'),
      icon: 'lyre',
      nodes: [
        node(
          'b1',
          tr('heroes.ligeia.mastery.1.nodes.b1.name'),
          tr('heroes.ligeia.mastery.1.nodes.b1.d'),
          (s) => {
            s.maxLumen += 15;
          },
          20,
        ),
        node(
          'b2',
          tr('heroes.ligeia.mastery.1.nodes.b2.name'),
          tr('heroes.ligeia.mastery.1.nodes.b2.d'),
          (s) => {
            s.speed += 0.06;
          },
          40,
        ),
        node(
          'b3',
          tr('heroes.ligeia.mastery.1.nodes.b3.name'),
          tr('heroes.ligeia.mastery.1.nodes.b3.d'),
          (s) => {
            s.vsDazzle += 0.15;
          },
          75,
        ),
      ],
    },
    {
      name: tr('heroes.ligeia.mastery.2.name'),
      icon: 'cast',
      nodes: [
        node(
          'c1',
          tr('heroes.ligeia.mastery.2.nodes.c1.name'),
          tr('heroes.ligeia.mastery.2.nodes.c1.d'),
          (s) => {
            s.cast += 0.15;
            s.castR += 0.1;
          },
          20,
        ),
        node(
          'c2',
          tr('heroes.ligeia.mastery.2.nodes.c2.name'),
          tr('heroes.ligeia.mastery.2.nodes.c2.d'),
          (s) => {
            s.novaGain += 0.15;
          },
          40,
        ),
        node('c3', tr('heroes.ligeia.mastery.2.nodes.c3.name'), tr('heroes.ligeia.mastery.2.nodes.c3.d'), () => {}, 75),
      ],
    },
    {
      name: tr('heroes.ligeia.mastery.3.name'),
      icon: 'shield',
      nodes: [
        node(
          'd1',
          tr('heroes.ligeia.mastery.3.nodes.d1.name'),
          tr('heroes.ligeia.mastery.3.nodes.d1.d'),
          (s) => {
            s.maxHp += 12;
          },
          20,
        ),
        node(
          'd2',
          tr('heroes.ligeia.mastery.3.nodes.d2.name'),
          tr('heroes.ligeia.mastery.3.nodes.d2.d'),
          (s) => {
            s.armor += 0.05;
          },
          40,
        ),
        node(
          'd3',
          tr('heroes.ligeia.mastery.3.nodes.d3.name'),
          tr('heroes.ligeia.mastery.3.nodes.d3.d'),
          (s) => {
            s.dodge += 0.07;
          },
          75,
        ),
      ],
    },
  ],

  /** three notes that find their way, and a chord */
  *attack(p, n) {
    face(p);
    if (n < 3) {
      pose(p, playing(0.15 + n * 0.3), 34);
      yield* w(p, 0.09);
      face(p);
      pose(p, playing(0.75 + n * 0.12, -0.05), 46);
      p.lunge(-1);
      audio.play('pluck', { v: 0.6, p: step(n) });
      note(p, { dmg: 27 });
      yield* w(p, 0.14);
      return;
    }
    pose(p, playing(-0.1, 0.08), 32);
    yield* w(p, 0.12);
    face(p);
    pose(p, playing(1.3, -0.12), 40);
    p.lunge(-2.5);
    audio.play('chord', { v: 0.45 });
    const more = T(p).has('grace') ? 2 : 1;
    for (let i = -more; i <= more; i++) note(p, { off: i * 0.17, dmg: 30, big: true, pierce: 2 });
    yield* w(p, 0.26);
  },

  /** the back of the hand over every string at once: the air itself moves */
  *special(p) {
    face(p);
    pose(p, playing(-0.3, 0.12), 36);
    yield* w(p, 0.1);
    face(p);
    pose(p, playing(1.5, -0.2), 48);
    p.lunge(-4);
    const go = (k) => {
      const c = col(p, 'special');
      const a = p.yaw;
      audio.play('gliss', { v: 0.6 });
      front(p.x + S(a) * 0.4, p.z + K(a) * 0.4, {
        a,
        half: 2.1,
        L: 7.5 * (1 + p.st.reach),
        v: 21,
        dmg: 54 * k,
        src: 'special',
        kb: 12,

        draw: (q) => {
          if ((q.lap = (q.lap ?? 0) - G.dt) <= 0) {
            q.lap = 0.085;
            fx.art('strain', q.x - S(a) * 1.6, 0.8, q.z - K(a) * 1.6, c, 2.7, a, LAGOON);
          }
          fx.lamp(q.x, 1.4, q.z, c, 5, 1.2);
        },
      });
    };
    go(1);
    if (T(p).has('canon')) later(0.2, () => p.dead || go(0.5));
    yield* w(p, 0.22);
  },

  /** nobody has ever heard the end of it */
  *omAttack(p) {
    const c = col(p, 'attack');
    const lure = T(p).has('lure');
    const R = 5.4 * (1 + p.st.reach);
    pose(p, singing, 20);
    p.free = 0.6;
    const n = lure ? 10 : 7;
    for (let i = 0; i < n; i++) {
      audio.play('pluck', { v: 0.45, p: step(i) });
      fx.art('refrain', p.x, 0.1, p.z, c, R * (0.75 + 0.25 * (i % 2)), i, LAGOON);
      hitCircle(p.x, p.z, R, 31, 'attack', { om: 1, soft: true, kb: 0, pc: 0.6, stag: 0.35 });
      eachIn(p.x, p.z, R, (e) => status.dazzle(e, 1));
      draw(p.x, p.z, R + 2.5, lure ? 11 : 7);
      yield* w(p, 0.17);
    }
    p.free = 0;
    pose(p, playing(1.5, 0.25), 44);
    audio.play('chord', { v: 0.6 });
    audio.play('water', { v: 0.6, p: 0.9 });
    plash(p.x, p.z, wet(p, 'attack'), 1.9);
    hitCircle(p.x, p.z, 3.8, 82, 'attack', { om: 1, heavy: true, kb: 14, pc: 1.3, stag: 0.5 });
    yield* w(p, 0.2);
  },

  /** the sea has been standing behind her all this time */
  *omSpecial(p) {
    face(p);
    pose(p, singing, 26);
    yield* w(p, 0.12);
    pose(p, playing(1.4, 0.3), 40);
    const k = T(p).has('ninth') ? 1.4 : 1;
    const a = p.yaw;
    audio.play('water', { v: 0.9, p: 0.7 });
    audio.play('chord', { v: 0.4 });
    fx.shake(0.4);
    surf(p.x - S(a) * 1.5, p.z - K(a) * 1.5, {
      a,
      half: 3.4 * k,
      L: 14,
      v: 17,
      dmg: 145 * k,
      src: 'special',
      om: 1,
      kb: 16,
      c: wet(p, 'special'),
    });
    yield* w(p, 0.32);
  },

  /** a pool of the sea she came from. Whoever stands in it is stuck, but she is at home there */
  cast(p, om) {
    const t = p.aimPoint(6.5);
    const c = wet(p, 'cast');
    audio.play('water', { x: t.x, z: t.z, v: 0.6, p: 1.1 });
    plash(t.x, t.z, c, 1.5);
    let wait = 1;
    lamp(p, {
      ...t,
      r: 3.1,
      dmg: 17,
      every: 0.5,
      c,
      move: p.st.f_well
        ? (z, dt) => {
            // it goes where she goes
            z.x += (p.x - z.x) * Math.min(1, dt * 3);
            z.z += (p.z - z.z) * Math.min(1, dt * 3);
            if ((wait -= dt) > 0) return;
            wait = 0.9;
            const e = nearest(z.x, z.z, z.r + 1.5);
            if (e) jet(p, e.x, e.z, 1.5, 46, 0.15);
          }
        : undefined,

      tick: (z) => {
        if (!inLamp(p, z)) return;
        heal(0.5, true);
        p.gainLumen(2);
      },

      draw: (z, k, a, c, R) => {
        fx.pool(z.x, z.z, R * 1.2, c, 0.4 * a);
        fx.show('whirl', z.x, 0, z.z, c, R, 0, z.t * 0.45, 0.75 * a, SEA);
        fx.ring(z.x, z.z, R, c, 0.6 * a, 0.07);
        // a pearl stands over it for a lamp
        fx.orb(z.x, 1 + S(z.t * 2) * 0.12, z.z, 0.42, PEARL, 1.2 * a);
        fx.lamp(z.x, 1.4, z.z, c, R * 2, 1.4 * a);
      },

      end: (z) => {
        if (T(p).has('geyser')) jets(p, z.x, z.z, z.r + 0.5, 5, 46);
      },
    });
    if (om) jets(p, t.x, t.z, 4.6, 8, 62, 1);
  },

  /** out of the water, through the air, and in again */
  dash: {
    style: tr('heroes.ligeia.dash.style'),
    t: 0.32,
    v: 19,
    inv: 0.38,
    cd: 0.62,
    n: 1,

    start(p) {
      plash(p.x, p.z, wet(p, 'dash'), 0.75);
      audio.play('water', { v: 0.35, p: 1.4 });
    },

    during(p) {
      const k = 1 - Math.max(0, p.dashT) / 0.32;
      p.leap = S(Math.min(1, k) * Math.PI) * 1.15;
      fx.burst({
        n: 1,
        x: p.x,
        z: p.z,
        y: 0.6 + p.leap,
        c: wet(p, 'dash'),
        sp: 1.5,
        up: 1,
        grav: 12,
        life: 0.45,
        size: 0.12,
      });
    },

    end(p) {
      p.leap = 0;
      const c = wet(p, 'dash');
      const hard = T(p).has('flukes');
      plash(p.x, p.z, c, hard ? 1.5 : 1.2);
      audio.play('water', { v: 0.55, p: 1.05 });
      hitCircle(p.x, p.z, hard ? 2.9 : 2.3, hard ? 62 : 28, 'dash', { heavy: true, kb: 7, pc: 0.6, c });
      if (hard) eachIn(p.x, p.z, 2.9, (e) => stun(e, 0.6));
    },
  },

  /** the tail, once round */
  *dashAttack(p) {
    yield* slap(p, 50, 3.4);
  },

  novas: {
    siren: {
      name: tr('heroes.ligeia.novas.siren.name'),
      icon: 'lyre',
      chips: [
        ['might', '6 × 64', tr('heroes.ligeia.novas.siren.chips.0.2')],
        ['heal', '12', tr('heroes.ligeia.novas.siren.chips.1.2')],
      ],
      d: tr('heroes.ligeia.novas.siren.d'),

      /** they all sing with her, once more */
      *run(p) {
        audio.play('nova', { v: 0.5, p: 1.1 });
        pose(p, singing, 24);
        fx.climax(p.x, p.z, 0.5);
        const c = p.col;
        for (let i = 0; i < 6; i++) {
          later(i * 0.55, () => {
            if (p.dead) return;
            const R = 6 + i * 0.7;
            audio.play('chord', { v: 0.75 });
            fx.art('refrain', p.x, 0.1, p.z, c, R, i * 0.7, LAGOON);
            fx.light(p.x, 2, p.z, c, 10, 0.4, 3);
            // where each of the others would have stood
            for (let j = 0; j < 5; j++) {
              const a = (j / 5) * TAU + i * 0.5;
              fx.art('gush', p.x + S(a) * R * 0.7, 0, p.z + K(a) * R * 0.7, c, 1.15, 0, SEA, j & 1, 0.7);
              fx.art('chord', p.x + S(a) * R * 0.7, 1.8, p.z + K(a) * R * 0.7, c, 0.5, 0, LAGOON, 0, 0.6);
            }
            hitCircle(p.x, p.z, R, 64, 'nova', { heavy: true, kb: 0, stag: 0.5 });
            eachIn(p.x, p.z, R, (e) => status.dazzle(e, 2));
            draw(p.x, p.z, R + 2, 9);
            heal(2, true);
          });
        }
        yield* w(p, 0.45);
      },
    },
    maelstrom: {
      name: tr('heroes.ligeia.novas.maelstrom.name'),
      icon: 'well',
      chips: [
        ['might', '240 + 150', tr('heroes.ligeia.novas.maelstrom.chips.0.2')],
        ['clock', '3.6 s', ''],
      ],
      d: tr('heroes.ligeia.novas.maelstrom.d'),

      /** there is a hole in the sea, and it is here now */
      *run(p) {
        const t = p.aimPoint(8);
        const c = p.col;
        const R = 6.4;
        audio.play('nova', { v: 0.5, p: 0.8 });
        audio.play('water', { x: t.x, z: t.z, v: 1, p: 0.6 });
        pose(p, singing, 24);
        zone({
          x: t.x,
          z: t.z,
          r: R,
          own: 0,
          dur: 3.6,
          every: 0.3,

          draw: (z, k, a) => {
            draw(z.x, z.z, R + 1.5, 46 * G.dt);
            fx.pool(z.x, z.z, R * 1.15, C.dark, 0.7 * a);
            fx.show('whirl', z.x, 0, z.z, c, R, 0, z.t * 1.3, a, SEA);
            fx.show('whirl', z.x, 0.12, z.z, c, R * 0.55, 0, z.t * 2, a, SEA);
            fx.lamp(z.x, 1.5, z.z, c, R * 2, 1.8 * a);
          },
          tick: (z) => hitCircle(z.x, z.z, R, 20, 'nova', { soft: true, kb: 0, stag: 0.2 }),

          end: (z) => {
            plash(z.x, z.z, c, 3);
            for (let i = 0; i < 7; i++) {
              const a = (i / 7) * TAU;
              fx.art('gush', z.x + S(a) * 3.6, 0, z.z + K(a) * 3.6, c, 1.3, 0, SEA, i & 1, 0.8);
            }
            audio.play('water', { x: z.x, z: z.z, v: 1, p: 0.8 });
            audio.play('slam', { x: z.x, z: z.z, v: 0.6, p: 0.9 });
            fx.shake(0.8);
            hitCircle(z.x, z.z, R, 150, 'nova', { heavy: true, kb: 14, stag: 0.8 });
          },
        });
        yield* w(p, 0.35);
      },
    },
  },
  callings: {
    lorelei: {
      name: tr('heroes.ligeia.callings.lorelei.name'),
      icon: 'crown',
      scene: 'tide',
      c: 0xff8ab8,
      line: tr('heroes.ligeia.callings.lorelei.line'),
      steps: {
        lu0: {
          icon: 'lyre',
          name: tr('heroes.ligeia.callings.lorelei.steps.lu0.name'),
          d: tr('heroes.ligeia.callings.lorelei.steps.lu0.d'),
          st: (s) => {
            s.f_lure = 1;
          },
        },
        lu1: {
          icon: 'eye',
          name: tr('heroes.ligeia.callings.lorelei.steps.lu1.name'),
          d: tr('heroes.ligeia.callings.lorelei.steps.lu1.d'),
          st: (s) => {
            s.crit += 0.07;
            s.critDmg += 0.3;
          },
        },
        lu2: {
          icon: 'dizzy',
          name: tr('heroes.ligeia.callings.lorelei.steps.lu2.name'),
          d: tr('heroes.ligeia.callings.lorelei.steps.lu2.d'),
          st: (s) => {
            s.vsDazzle += 0.2;
          },
        },
        lu3: {
          icon: 'haste',
          name: tr('heroes.ligeia.callings.lorelei.steps.lu3.name'),
          d: tr('heroes.ligeia.callings.lorelei.steps.lu3.d'),
          st: (s) => {
            s.atkSpeed += 0.1;
            s.attack += 0.1;
          },
        },
        luc: {
          cap: 1,
          icon: 'crowns',
          name: tr('heroes.ligeia.callings.lorelei.steps.luc.name'),
          d: tr('heroes.ligeia.callings.lorelei.steps.luc.d'),
          st: (s) => {
            s.f_encore = 1;
          },
        },
      },
    },
    nereid: {
      name: tr('heroes.ligeia.callings.nereid.name'),
      icon: 'spring',
      scene: 'tide',
      c: 0x58c8ff,
      line: tr('heroes.ligeia.callings.nereid.line'),
      steps: {
        ne0: {
          icon: 'heart',
          name: tr('heroes.ligeia.callings.nereid.steps.ne0.name'),
          d: tr('heroes.ligeia.callings.nereid.steps.ne0.d'),
          st: (s) => {
            s.f_balm = 1;
          },
        },
        ne1: {
          icon: 'cast',
          name: tr('heroes.ligeia.callings.nereid.steps.ne1.name'),
          d: tr('heroes.ligeia.callings.nereid.steps.ne1.d'),
          st: (s) => {
            s.castDur += 1.5;
            s.castR += 0.1;
          },
        },
        ne2: {
          icon: 'lumen',
          name: tr('heroes.ligeia.callings.nereid.steps.ne2.name'),
          d: tr('heroes.ligeia.callings.nereid.steps.ne2.d'),
          st: (s) => {
            s.lumRegen += 1.5;
            s.maxLumen += 10;
          },
        },
        ne3: {
          icon: 'toughness',
          name: tr('heroes.ligeia.callings.nereid.steps.ne3.name'),
          d: tr('heroes.ligeia.callings.nereid.steps.ne3.d'),
          st: (s) => {
            s.maxHp += 20;
            s.armor += 0.05;
          },
        },
        nec: {
          cap: 1,
          icon: 'well',
          name: tr('heroes.ligeia.callings.nereid.steps.nec.name'),
          d: tr('heroes.ligeia.callings.nereid.steps.nec.d'),
          st: (s) => {
            s.f_well = 1;
            s.cast += 0.25;
          },
        },
      },
    },
  },
};

/** her tail, flat, once round: what an Attack straight out of a leap is, whatever she plays */
export function* slap(p, dmg, r) {
  const R = r * (1 + p.st.reach);
  held(p, 'tail');
  pose(p, singing, 50);
  p.lunge(4);
  fx.art('tideround', p.x, 0.6, p.z, wet(p, 'attack'), R, p.yaw, SEA, true, 0, p);
  audio.play('swing2', { v: 0.5, p: 0.9 });
  audio.play('water', { v: 0.5, p: 1.2 });
  hitCircle(p.x, p.z, R, dmg, 'attack', { heavy: true, kb: 9, pc: 1.1 });
  let k = 0;
  while (k < 0.24) {
    k += G.dt * p.aspd;
    p.spin = Math.min(1, k / 0.24) * TAU;
    yield;
  }
  p.spin = 0;
  yield* w(p, 0.06);
}
