// NERYS, the Ferrykeeper. Tidepike. Fights at the far end of a long pole, with a rope on everything: foes
// come to her, or she goes to them.
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { rand, clamp, hypot, angOf, TAU } from '../../core/utils.js';
import { C, hitCircle, hitLine, inLine, zone, alive, status, gap, damageEnemy, heal } from '../combat.js';
import {
  T,
  w,
  col,
  face,
  swing,
  bolt,
  pose,
  both,
  low,
  lamp,
  gain,
  spend,
  say,
  draw,
  stun,
  tm,
  aspect,
  node,
} from '../kit.js';

const S = Math.sin;
const K = Math.cos;
/** small enough to be pulled off its feet */
const light = (e) => !e.boss && !e.mini && !e.def?.fixed && (e.def?.mass || 1) < 2.6;

const rope = (x, z, X, Z, c, a = 1) => {
  fx.beam(x, 1.1, z, X, 1, Z, 0.09, c, 0.9 * a);
  fx.beam(x, 1.1, z, X, 1, Z, 0.035, C.white, 0.9 * a);
};

const splash = (x, z, c, k = 1) => {
  fx.wave(x, z, 1.8 * k, c, 0.3, 0.25);
  fx.burst({ n: Math.round(9 * k), x, z, y: 0.3, rad: 0.5 * k, c, sp: 3.5 * k, up: 6, grav: 15, life: 0.6 });
};

/** one long stab. o: len, dmg, off, src, heavy, kb */
function thrust(p, o) {
  const a = p.yaw + (o.off || 0);
  const c = col(p, 'attack');
  const L = o.len * (1 + p.st.reach);
  const s = S(a);
  const k = K(a);
  const X = p.x + s * L;
  const Z = p.z + k * L;
  audio.play('swing1', { v: 0.5, p: o.p || 1.3 });
  fx.bolt(p.x + s * 0.7, 1.1, p.z + k * 0.7, X, 1.05, Z, c, 0.17, o.w || 0.5, 3);
  fx.bolt(p.x + s * L * 0.55, 1.1, p.z + k * L * 0.55, X, 1.05, Z, C.white, 0.12, 0.22, 3);
  fx.wave(X, Z, 0.8, c, 0.18, 0.3);
  fx.burst({ n: 4, x: X, z: Z, y: 1, ang: a, spread: 0.5, sp: 6, up: 1.5, c, life: 0.3 });
  return hitLine(p.x, p.z, a, L, 0.6, o.dmg, o.src || 'attack', {
    pc: o.pc ?? 0.9,
    kb: o.kb ?? 5,
    heavy: o.heavy,
    om: o.om,
  });
}

/** a wall of water that walks away from her. o: a, half (width), L (length), v (speed), dmg, src, seen(e) */
function roll(x, z, o) {
  const s = S(o.a);
  const k = K(o.a);
  const done = new Set();
  audio.play('water', { x, z, v: 0.7, p: o.p || 0.9 });
  zone({
    x,
    z,
    r: 0.1,
    own: 0,
    dur: o.L / o.v,
    every: 99,
    tick: () => {},

    move: (q, dt) => {
      q.x += s * o.v * dt;
      q.z += k * o.v * dt;
      for (const e of G.enemies) {
        if (alive(e) && !e.ghost && !done.has(e)) {
          const l = clamp((e.x - q.x) * k - (e.z - q.z) * s, -o.half, o.half);
          if (gap(e, q.x + k * l, q.z - s * l) < 0.9) {
            done.add(e);
            damageEnemy(e, o.dmg, o.src || 'special', {
              heavy: true,
              kb: o.kb ?? 13,
              pc: 1,
              ox: e.x - s,
              oz: e.z - k,
              om: o.om,
              snd: 'hitH',
            });
            o.seen?.(e);
          }
        }
      }
    },

    draw: (q, t) => {
      const a = Math.min(1, t * 6) * Math.min(1, (1 - t) * 4);
      const f = o.half;
      for (const [y, b, wd, c] of [
        [0.35, 0.5, 1.1, o.c],
        [0.95, 0.15, 0.8, o.c],
        [1.45, -0.15, 0.34, C.white],
      ]) {
        fx.streak(
          q.x - s * b,
          y,
          q.z - k * b,
          k * f,
          0,
          -s * f,
          wd * (f > 4 ? 0.7 : 1),
          c,
          (f > 4 ? 0.42 : 0.85) * a,
          3,
        );
      }
      fx.line(q.x - s * 1.6, q.z - k * 1.6, o.a, 1.8, f, o.c, 0.5 * a, 1);
      fx.lamp(q.x, 1.4, q.z, o.c, 6, 1.3 * a);
      for (let i = 0; i < 2; i++) {
        const l = rand(-f, f);
        fx.burst({
          n: 1,
          x: q.x + k * l,
          z: q.z - s * l,
          y: 1.3,
          ang: o.a,
          spread: 0.7,
          c: i ? C.white : o.c,
          sp: 5,
          up: 4,
          grav: 14,
          life: 0.45,
          size: 0.13,
        });
      }
    },
  });
}

/** a full Tide goes out all at once */
function breaks(p) {
  spend(p);
  const b = p.st.f_sea ? 1 : 0;
  const c = p.slotCol.attack || C.tide;
  const one = () => {
    const a = p.yaw;
    roll(p.x + S(a) * 0.6, p.z + K(a) * 0.6, {
      a,
      half: b ? 4.4 : 2.2,
      L: 10,
      v: 21,
      dmg: b ? 176 : 110,
      c,

      seen: (e) => {
        if (p.st.f_cold || T(p).has('cold')) p.chillHit(e, 3);
        if (p.st.f_salt) {
          p.gainLumen(3);
          heal(0.5, true);
        }
      },
    });
  };
  fx.punch(1);
  fx.shake(0.3);
  one();
  if (p.st.f_second) {
    later(0.24, () => {
      if (!p.dead) one();
    });
  }
}

/** the line goes taut: small things fly to her, she flies to big ones */
function reel(p, e, c) {
  if (!alive(e)) return;
  if (p.st.f_chain) e.hookT = G.time + 4;
  if (light(e)) {
    const x0 = e.x;
    const z0 = e.z;
    e.stagger = Math.max(e.stagger || 0, 0.4);
    zone({
      x: e.x,
      z: e.z,
      r: 0.1,
      own: 0,
      dur: 0.24,
      every: 99,
      tick: () => {},

      move: (z) => {
        if (!alive(e)) {
          z.kill = true;
          return;
        }
        const k = Math.min(1, z.t / 0.22);
        const a = angOf(x0 - p.x, z0 - p.z);
        const d = Math.min(hypot(x0 - p.x, z0 - p.z), 1.7 + e.r);
        const f = 1 - (1 - k) * (1 - k);
        e.x = x0 + (p.x + S(a) * d - x0) * f;
        e.z = z0 + (p.z + K(a) * d - z0) * f;
        e.kx = e.kz = 0;
      },

      draw: () => rope(p.x, p.z, e.x, e.z, c),

      end: () => {
        if (!alive(e)) return;
        splash(e.x, e.z, c, 0.8);
        if (T(p).has('gaff')) {
          stun(e, 1);
          damageEnemy(e, 40, 'special', { pc: 0.4, kb: 0 });
        }
      },
    });
    return;
  }
  p.pull = { e, t: 0.34, v: 27 };
  p.inv = Math.max(p.inv, 0.28);
  zone({
    x: p.x,
    z: p.z,
    r: 0.1,
    own: 0,
    dur: 0.3,
    every: 99,
    tick: () => {},
    draw: () => {
      if (alive(e)) rope(p.x, p.z, e.x, e.z, c);
    },
  });
  if (T(p).has('gaff')) {
    later(0.26, () => {
      if (alive(e)) damageEnemy(e, 40, 'special', { pc: 0.4, kb: 0 });
    });
  }
}

export default {
  name: 'Nerys',
  title: 'The Ferrykeeper',
  weapon: 'Tidepike',
  arm: 'pike',
  role: 'Lancer',
  icon: 'lance',
  cost: 90,
  size: 1.02,
  rate: [3, 3, 5, 3],
  line: 'Everyone pays the ferry. I am still waiting on a few.',
  blurb: 'Fights at the far end of a long pole. Keep them on the point, and the tide does the rest.',
  base: { life: 110, lumen: 55, speed: 6.9, regen: 4, armor: 0.1 },
  trait: {
    name: 'Tide',
    icon: 'tide',
    max: 8,
    pips: 1,
    d: 'Attacks that strike with the point, more than 2 paces away, add Tide. At 8, your next Attack breaks as a wave: 110 damage to everything it rolls over.',

    hit: (p, e, d, src) => {
      if (src === 'attack' && !p.tideF && gap(e, p.x, p.z) > 1.55) {
        p.tideF = 1;
        if (gain(p, 1)) {
          say(p, 'HIGH TIDE', C.tide);
          audio.play('ready', { v: 0.5, p: 0.8 });
          splash(p.x, p.z, C.tide);
        }
      }
    },

    tick: (p, dt) => {
      p.tideF = 0;
      const L = p.line;
      if (L) {
        L.t -= dt;
        if (L.t <= 0) {
          p.line = null;
        } else {
          const c = p.slotCol.dash || C.tide;
          fx.ring(L.x, L.z, 0.7, c, Math.min(1, L.t * 4), 0.25);
          rope(p.x, p.z, L.x, L.z, c, Math.min(0.8, L.t * 3));
        }
      }
      if (p.tr >= p.trMax) {
        fx.rune(p.x, p.z, 1.25, C.tide, 0.55, 1, 1.5);
        if (rand() < 0.2) {
          fx.burst({
            n: 1,
            x: p.x,
            z: p.z,
            y: 0.1,
            rad: 0.8,
            c: C.tide,
            sp: 0.6,
            up: 4,
            grav: 6,
            life: 0.6,
            size: 0.12,
          });
        }
      }
    },
  },
  combo: 3,
  range: 4.4,
  castCd: 3.2,
  sk: {
    attack: ['Stab, Stab, Sweep', 'Two long stabs and a wide sweep.'],
    special: ['Harpoon', 'Throw it on a rope. Small foes are hauled to you. You are hauled to big ones.'],
    cast: ['Ferry Lamp', 'A lantern on a raft. It drifts the way you aim, and burns whatever it floats over.'],
    dash: [
      'Slack Line',
      'Dash again at once and the rope hauls you back to where you began, through anything in the way.',
    ],
    omA: ['Run Through', 14, 0.6, 'Charge the whole length of the room behind the point.'],
    omS: ['Whale Line', 22, 0.75, 'Pierce everything in a long line, then haul it all to your feet.'],
    omC: ['Spring Flood', 25, 0.6, 'A great raft that carries foes along with it, and breaks at the end.'],
  },
  aspects: [
    aspect(
      'base',
      'Landing Pike',
      'Reach +10%.',
      (s) => {
        s.reach += 0.1;
      },
      0x4ab8ff,
      0,
    ),
    aspect(
      'whaler',
      "Whaler's Iron",
      'Harpoon and the wave deal +35% damage. Move speed -4%.',
      (s) => {
        s.special += 0.35;
        s.speed -= 0.04;
      },
      0xff7a4a,
    ),
    aspect(
      'moon',
      'Moon Gaff',
      'Tide is full at 6, and the wave chills.',
      (s) => {
        s.trMax -= 2;
        s.f_cold = 1;
      },
      0xb8e0ff,
    ),
  ],
  techs: [
    tm('barbs', 'crowd', 'Three Barbs', 'Harpoon throws two smaller ones beside it.'),
    tm('foam', 'tide', 'Breakers', 'The sweep sends out a low wave for 34 damage.'),
    tm('gaff', 'dizzy', 'Gaff', 'What you reel in takes 40 damage, and is stunned for 1 s.'),
    tm('raft', 'cast', 'Two Rafts', 'Cast sends a second raft the other way.'),
    tm('haul', 'dash', 'Hard Haul', 'Being hauled back deals 65 damage and restores 10 Lumen.'),
    tm('through', 'lance', 'Right Through', 'Run Through deals +40% and ends in a breaking wave.'),
    tm('cold', 'frost', 'Cold Current', 'The wave chills everything it strikes.'),
    tm('quickp', 'bolt', 'Loose Wrists', 'Attack and charge speed +22%.'),
  ],
  tech: (p, s) => {
    if (T(p).has('quickp')) s.atkSpeed += 0.22;
  },
  mastery: [
    {
      name: 'The Pike',
      icon: 'attack',
      nodes: [
        node(
          'a1',
          'New Edge',
          'Attack deals +10% damage.',
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          'Ash Pole',
          'Reach +10%.',
          (s) => {
            s.reach += 0.1;
          },
          40,
        ),
        node(
          'a3',
          'Heavy Iron',
          'Harpoon and the wave deal +30% damage.',
          (s) => {
            s.special += 0.3;
          },
          75,
        ),
      ],
    },
    {
      name: 'The Tide',
      icon: 'tide',
      nodes: [
        node(
          'b1',
          "Ship's Biscuit",
          '+10 max life and +10 max Lumen.',
          (s) => {
            s.maxHp += 10;
            s.maxLumen += 10;
          },
          20,
        ),
        node(
          'b2',
          'Sea Legs',
          'Move 6% faster.',
          (s) => {
            s.speed += 0.06;
          },
          40,
        ),
        node(
          'b3',
          'High Water',
          'Begin every chamber with a full Tide.',
          (s) => {
            s.f_start = 1;
          },
          75,
        ),
      ],
    },
    {
      name: 'The Ferry',
      icon: 'cast',
      nodes: [
        node(
          'c1',
          'Dry Timber',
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
        node('c3', 'Learn The Old Whale', 'A second Nova to choose from.', () => {}, 75),
      ],
    },
    {
      name: 'The Oilskin',
      icon: 'shield',
      nodes: [
        node(
          'd1',
          'Tarred Seams',
          '+4% Defense.',
          (s) => {
            s.armor += 0.04;
          },
          20,
        ),
        node(
          'd2',
          'Salt Beef',
          '+15 max life.',
          (s) => {
            s.maxHp += 15;
          },
          40,
        ),
        node(
          'd3',
          'Paid Passage',
          'Block 1 hit in every chamber.',
          (s) => {
            s.roomBarrier += 1;
          },
          75,
        ),
      ],
    },
  ],

  /** both hands on the rope, leaning back */
  haul: (r) => {
    r.set('torso', -0.35, -0.5, 0);
    r.set('armR', -0.6, 0, -0.3);
    r.set('foreR', -1.7);
    r.set('armL', -0.9, 0, 0.2);
    r.set('foreL', -1.4);
    r.set('legL', -0.9);
    r.set('shinL', 0.4);
    r.set('legR', 0.5);
    r.set('shinR', 0.6);
  },

  *attack(p, n) {
    face(p);
    if (p.tr >= p.trMax) breaks(p);
    const L = 4.3;
    if (n < 2) {
      pose(p, both(n ? -1.2 : -1.0, -0.8, 0.95, -0.08), 40);
      yield* w(p, 0.1);
      face(p);
      pose(p, low(both(n ? -0.32 : -0.5, -1.6, 1.62, 0.42, 0.2), 0.1), 64);
      p.lunge(5.5);
      thrust(p, { len: L, dmg: 39, p: n ? 1.45 : 1.3 });
      yield* w(p, 0.16);
      return;
    }
    pose(p, both(-1.45, -1.25, 1.1, 0.05), 24);
    yield* w(p, 0.13);
    pose(p, both(1.5, -1.45, 1.5, 0.28), 34);
    p.lunge(6);
    swing(p, {
      dmg: 56,
      arc: 2.7,
      r: 4.1,
      r0: 1.1,
      dir: -1,
      kb: 10,
      heavy: true,
      pc: 1.2,
      d: 0.28,
      snd: 'swing2',
      v: 0.7,
    });
    if (T(p).has('foam')) {
      roll(p.x + S(p.yaw), p.z + K(p.yaw), {
        a: p.yaw,
        half: 1.7,
        L: 6.5,
        v: 17,
        dmg: 46,
        kb: 7,
        c: col(p, 'attack'),
        p: 1.2,
      });
    }
    yield* w(p, 0.27);
  },

  /** o: dmg, off, big (reels) */
  throwIt(p, o) {
    const c = col(p, 'special');
    bolt(p, {
      off: o.off || 0,
      src: 'special',
      sp: 34,
      dmg: o.dmg,
      r: o.big ? 0.42 : 0.32,
      size: o.big ? 0.62 : 0.42,
      style: 'blade',
      life: 0.3 * (1 + p.st.reach),
      kb: o.big ? 0 : 6,
      pc: o.big ? 1.2 : 0.5,
      soft: false,
      snd: 'hitH',
      draw: (q) => rope(p.x, p.z, q.x, q.z, c),
      onHit: o.big
        ? (e) => {
            gain(p, 2);
            if (p.st.f_fell && e.hp > 0 && e.hp < e.maxHp * 0.3) {
              splash(e.x, e.z, C.enemy2, 1.6);
              later(0.12, () => {
                if (alive(e)) {
                  damageEnemy(e, light(e) ? e.hp + (e.armor || 0) + 5 : 220, 'burst', { c: C.enemy2 });
                }
              });
            }
            reel(p, e, c);
          }
        : null,
    });
  },

  *special(p) {
    face(p);
    pose(
      p,
      (r) => {
        r.set('torso', -0.15, -0.9, 0);
        r.set('head', 0, 0.7, 0);
        r.set('armR', -2.5, 0, -0.5);
        r.set('foreR', -0.9);
        r.set('wR', 2.4, 0, 0);
        r.set('armL', -1.4, 0, 0.3);
        r.set('legL', -0.5);
        r.set('legR', 0.55);
      },
      36,
    );
    yield* w(p, 0.15);
    face(p);
    pose(
      p,
      (r) => {
        r.set('torso', 0.45, 0.55, 0);
        r.set('armR', -1.5, 0, 0.2);
        r.set('foreR', 0);
        r.set('wR', 1.5, 0, 0);
        r.sc('wR', 0.01);
        r.set('armL', 0.5, 0, 0.5);
        r.set('legL', -0.7);
        r.set('shinL', 0.6);
        r.set('legR', 0.6);
      },
      54,
    );
    audio.play('throw', { v: 0.8, p: 0.9 });
    this.throwIt(p, { dmg: 56, big: 1 });
    if (T(p).has('barbs')) for (const off of [-0.24, 0.24]) this.throwIt(p, { dmg: 27, off });
    yield* w(p, 0.2);
    pose(p, this.haul, 40);
    yield* w(p, 0.13);
  },

  *omAttack(p) {
    face(p);
    const a = p.yaw;
    const s = S(a);
    const k = K(a);
    const c = col(p, 'attack');
    const m = T(p).has('through') ? 1.4 : 1;
    const L = 8.4;
    pose(p, low(both(-0.42, -1.6, 1.5, 0.6, 0.2), 0.16), 60);
    audio.play('dash', { v: 0.9, p: 0.7 });
    audio.play('heavy', { v: 0.7, p: 1.2 });
    fx.shake(0.4);
    fx.punch(1.6);
    p.inv = Math.max(p.inv, 0.34);
    hitLine(p.x, p.z, a, L, 1.05, 104 * m, 'attack', { om: 1, heavy: true, kb: 9, pc: 2 });
    for (const [wd, d] of [
      [1.5, 0.3],
      [0.5, 0.38],
    ]) {
      fx.bolt(p.x, 1, p.z, p.x + s * L, 1, p.z + k * L, c, d, wd, 3);
    }
    p.kx = s * 52;
    p.kz = k * 52;
    let t = 0;
    while (t < 0.17) {
      t += G.dt;
      fx.burst({
        n: 2,
        x: p.x,
        z: p.z,
        y: 0.4,
        ang: a + Math.PI,
        spread: 0.5,
        sp: 5,
        up: 3,
        c,
        grav: 9,
        life: 0.4,
      });
      yield;
    }
    splash(p.x + s, p.z + k, c, 1.4);
    if (T(p).has('through')) roll(p.x + s, p.z + k, { a, half: 2.4, L: 6, v: 19, dmg: 60, om: 1, c });
    yield* w(p, 0.18);
  },

  *omSpecial(p) {
    face(p);
    const a = p.yaw;
    const s = S(a);
    const k = K(a);
    const c = col(p, 'special');
    const L = 13;
    const x = p.x;
    const z = p.z;
    pose(
      p,
      (r) => {
        r.set('torso', 0.45, 0.55, 0);
        r.set('armR', -1.5, 0, 0.2);
        r.set('wR', 1.5, 0, 0);
        r.sc('wR', 0.01);
        r.set('armL', 0.5, 0, 0.5);
        r.set('legL', -0.7);
        r.set('shinL', 0.6);
        r.set('legR', 0.6);
      },
      54,
    );
    audio.play('throw', { v: 1, p: 0.7 });
    audio.play('beam', { v: 0.35, p: 1.3 });
    fx.shake(0.35);
    const got = G.enemies.filter((e) => alive(e) && !e.ghost && inLine(e, x, z, a, L, 1.1));
    hitLine(x, z, a, L, 1.1, 58, 'special', { om: 1, heavy: true, kb: 0, pc: 1 });
    fx.bolt(x, 1.1, z, x + s * L, 1, z + k * L, c, 0.35, 0.9, 3);
    yield* w(p, 0.2);
    pose(p, this.haul, 44);
    for (const e of got) reel(p, e, c);
    audio.play('heavy', { v: 0.6, p: 1.3 });
    yield* w(p, 0.26);
    const X = p.x + s * 1.6;
    const Z = p.z + k * 1.6;
    splash(X, Z, c, 2);
    fx.boom(X, Z, 3, c, 0.9);
    audio.play('slam', { v: 0.8, p: 1.1 });
    fx.shake(0.5);
    hitCircle(X, Z, 3.1, 78, 'special', { om: 1, heavy: true, kb: 11, pc: 1.4 });
    yield* w(p, 0.22);
  },

  cast(p, om) {
    const raft = (a, r, big) => {
      const s = S(a);
      const k = K(a);
      const o = { x: p.x + s * 1.4, z: p.z + k * 1.4 };
      G.arena.collide(o, 0.6);
      return {
        ...o,
        r,
        dmg: big ? 18 : 14,
        dur: big ? 4.2 : 4.6,
        every: 0.45,
        c: C.tide,

        move: (z, dt) => {
          const v = (big ? 3.4 : 2.7) * dt;
          z.x += s * v;
          z.z += k * v;
          G.arena.collide(z, 0.6);
          if (big || p.st.f_under) draw(z.x, z.z, z.r + 0.8, (big ? 34 : 22) * dt);
        },

        draw: (z, q, al, c, R) => {
          const b = S(z.t * 3) * 0.08;
          fx.rune(z.x, z.z, R, c, al * 0.8, 1, 0.5);
          fx.pool(z.x, z.z, R * 1.2, c, 0.35 * al);
          for (const y of [-0.28, 0, 0.28]) {
            fx.beam(
              z.x - s * 0.7 + k * y,
              0.22 + b,
              z.z - k * 0.7 - s * y,
              z.x + s * 0.7 + k * y,
              0.22 + b,
              z.z + k * 0.7 - s * y,
              0.12,
              [0.42, 0.24, 0.1],
              0.55 * al,
            );
          }
          fx.beam(z.x, 0.2 + b, z.z, z.x, 1.45 + b, z.z, 0.06, [0.6, 0.42, 0.2], 0.7 * al);
          fx.orb(z.x, 1.5 + b, z.z, big ? 0.85 : 0.6, C.gold, 1.4 * al);
          fx.glow(z.x, 1.5 + b, z.z, 1.6, C.gold, 0.5 * al);
          fx.lamp(z.x, 1.7, z.z, C.gold, R * 2, 1.4 * al);
          if (rand() < 0.3) {
            fx.burst({
              n: 1,
              x: z.x,
              z: z.z,
              y: 0.1,
              rad: R * 0.8,
              c,
              sp: 1,
              up: 2.5,
              grav: 8,
              life: 0.5,
              size: 0.12,
            });
          }
        },
      };
    };
    audio.play('water', { v: 0.7, p: 1.1 });
    audio.play('spawn', { v: 0.5, p: 1.2 });
    splash(p.x + S(p.aim) * 1.4, p.z + K(p.aim) * 1.4, p.slotCol.cast || C.tide);
    const o = raft(p.aim, om ? 3.3 : 2.5, om);
    if (om) {
      o.end = (z) => {
        const c = p.slotCol.cast || C.tide;
        fx.boom(z.x, z.z, z.r + 0.4, c, 1.1);
        splash(z.x, z.z, c, 2.4);
        audio.play('boom', { x: z.x, z: z.z, v: 0.8, p: 0.9 });
        fx.shake(0.45);
        hitCircle(z.x, z.z, z.r + 0.4, 115, 'cast', { om: 1, heavy: true, kb: 11, pc: 2, stag: 0.5 });
      };
    }
    lamp(p, o);
    if (T(p).has('raft')) {
      const q = raft(p.aim + Math.PI, 1.9, 0);
      const c = p.slotCol.cast || C.tide;
      const d = q.draw;
      zone({ ...q, own: 0, src: 'cast', c, dmg: 9, draw: (z, k, a) => d(z, k, a * 0.8, c, 1.9) });
    }
  },

  /** out, and home again: the second dash is the rope's idea, not hers */
  dash: {
    style: 'There and back',
    t: 0.17,
    v: 30,
    inv: 0.25,
    cd: 0.65,
    n: 2,

    start(p) {
      const L = p.line;
      const d = L ? hypot(L.x - p.x, L.z - p.z) : 0;
      p.hauled = null;
      if (L && p.dashN % 2 === 0 && d > 0.6 && d < 14) {
        p.dashA = p.yaw = angOf(L.x - p.x, L.z - p.z);
        p.dashT = Math.min(0.34, d / (30 * (1 + p.st.speed * 0.5)));
        p.dashWin = p.dashT + 0.06;
        p.inv = Math.max(p.inv, p.dashT + 0.1);
        p.hauled = new Set();
        p.line = null;
        audio.play('heavy', { v: 0.4, p: 1.6 });
        if (T(p).has('haul')) p.gainLumen(10);
      } else {
        p.line = { x: p.x, z: p.z, t: 0.65 };
      }
      splash(p.x, p.z, p.slotCol.dash || C.tide, 0.7);
    },

    during(p) {
      if (!p.hauled) return;
      const c = p.slotCol.dash || C.tide;
      const H = T(p).has('haul');
      fx.ring(p.x, p.z, 0.9, c, 0.7, 0.2);
      for (const e of G.enemies) {
        if (alive(e) && !e.ghost && !p.hauled.has(e) && gap(e, p.x, p.z) < 0.9) {
          p.hauled.add(e);
          damageEnemy(e, H ? 65 : 26, 'dash', { heavy: H, kb: 8, pc: 0.6 });
        }
      }
    },
  },

  *dashAttack(p) {
    p.lunge(11);
    pose(p, low(both(-0.42, -1.6, 1.5, 0.55, 0.2), 0.14), 64);
    thrust(p, { len: 5.2, dmg: 38, heavy: true, kb: 8, pc: 1.1, w: 0.8, p: 1.1 });
    splash(p.x + S(p.yaw) * 4, p.z + K(p.yaw) * 4, col(p, 'attack'), 0.8);
    yield* w(p, 0.23);
  },

  novas: {
    spring: {
      name: 'Spring Tide',
      icon: 'tide',
      chips: [
        ['might', '3 × 105', 'damage'],
        ['area', '', 'As wide as a street'],
      ],
      d: 'Three great waves roll out one behind the other, 105 damage each.',

      *run(p) {
        audio.play('nova', { v: 0.8, p: 0.9 });
        fx.climax(p.x, p.z, 0.6);
        fx.punch(2.5);
        const a = p.yaw;
        const x = p.x - S(a) * 2;
        const z = p.z - K(a) * 2;
        fx.wave(p.x, p.z, 7, C.tide, 0.6, 0.2, 1.4);
        for (let i = 0; i < 3; i++) {
          roll(x, z, {
            a,
            half: 5.5,
            L: 19,
            v: 19,
            dmg: 105,
            kb: 10,
            src: 'nova',
            c: C.tide,
            p: 0.8 - i * 0.08,
          });
          fx.shake(0.5);
          yield* w(p, 0.24);
        }
        yield* w(p, 0.1);
      },
    },
    whale: {
      name: 'The Old Whale',
      icon: 'well',
      chips: [
        ['might', '130 + 250', 'damage'],
        ['area', '', 'Where you aim'],
      ],
      d: 'Something very old comes up under the place you aim at for 130 damage, and lands again for 250.',

      *run(p) {
        const t = p.aimPoint(9);
        const a = p.yaw;
        const s = S(a);
        const k = K(a);
        const D = 1.55;
        const up = 0.6;
        audio.play('nova', { v: 0.6, p: 0.7 });
        audio.play('bell', { v: 0.7, p: 0.5 });
        fx.wave(t.x, t.z, 6, C.tide, 0.6);
        const at = (u) => [t.x + s * (u - 0.5) * 7, S(Math.PI * clamp(u, 0, 1)) * 5.4 - 1.6, t.z + k * (u - 0.5) * 7];
        let hit = 0;
        zone({
          x: t.x,
          z: t.z,
          r: 5,
          own: 0,
          dur: D,
          every: 99,
          tick: () => {},

          move: (z) => {
            if (!hit && z.t > up) {
              hit = 1;
              const q = at(0.1);
              audio.play('water', { x: t.x, z: t.z, v: 1, p: 0.7 });
              audio.play('roar', { x: t.x, z: t.z, v: 0.5, p: 0.7 });
              fx.boom(q[0], q[2], 4, C.tide, 1.2);
              splash(q[0], q[2], C.tide, 3);
              fx.shake(0.7);
              hitCircle(t.x, t.z, 4.4, 130, 'nova', { heavy: true, kb: 5, stag: 0.8 });
            }
          },

          draw: (z) => {
            if (z.t < up) {
              fx.circ(t.x, t.z, 5, C.tide, 0.8, z.t / up);
              fx.pool(t.x, t.z, 3 + z.t * 5, C.dark, 0.9);
              return;
            }
            const u = (z.t - up) / (D - up);
            fx.ring(t.x, t.z, 5.2, C.tide, 0.6, 0.12);
            for (let i = 0; i < 9; i++) {
              const v = u * 1.35 - i * 0.045;
              const q = at(v);
              const r = [0.9, 1.5, 1.85, 1.95, 1.8, 1.5, 1.1, 0.75, 0.45][i];
              if (v < 0 || v > 1) continue;
              fx.glow(q[0], q[1], q[2], r * 1.7, C.tide, 0.75);
              fx.orb(q[0], q[1], q[2], r, C.tide, 0.9);
              if (i === 1) {
                for (const g of [-1, 1]) {
                  fx.orb(q[0] + k * g * 0.8, q[1] + 0.2, q[2] - s * g * 0.8, 0.22, C.white, 1.8);
                }
              }
              if (i === 3) {
                for (const g of [-1, 1]) {
                  fx.streak(
                    q[0] + k * g * 1.7,
                    q[1] - 0.4,
                    q[2] - s * g * 1.7,
                    k * g * 1.2,
                    -0.5,
                    -s * g * 1.2,
                    0.6,
                    C.tide,
                    1.2,
                  );
                }
              }
              if (i === 8) {
                for (const g of [-1, 1]) {
                  fx.streak(
                    q[0] + k * g * 0.8,
                    q[1] + 0.3,
                    q[2] - s * g * 0.8,
                    k * g * 1.1,
                    0.5,
                    -s * g * 1.1,
                    0.6,
                    C.white,
                    1.1,
                  );
                }
              }
            }
            fx.lamp(t.x, 3, t.z, C.tide, 12, 2.4);
          },

          end: () => {
            const X = t.x + s * 2;
            const Z = t.z + k * 2;
            fx.boom(X, Z, 5.4, C.tide, 1.5);
            fx.climax(X, Z, 1);
            splash(X, Z, C.tide, 4);
            for (const r of [4, 7]) fx.wave(X, Z, r, C.white, 0.5, 0.15, 1.2);
            audio.play('slam', { x: X, z: Z, v: 1, p: 0.7 });
            audio.play('water', { x: X, z: Z, v: 1, p: 0.8 });
            fx.shake(1);
            hitCircle(t.x, t.z, 5.4, 250, 'nova', { heavy: true, kb: 15, stag: 1 });
          },
        });
        yield* w(p, 0.35);
      },
    },
  },
  callings: {
    whaler: {
      name: 'The Whaler',
      icon: 'lance',
      scene: 'tide',
      c: 0xff8a5a,
      line: 'Once the line is in, there is only the one way it ends.',
      steps: {
        wh0: {
          icon: 'lance',
          name: "Whaler's Oath",
          d: 'A foe struck by your Harpoon stays on the line for <b>4</b> s. Your Attacks deal it <b>+30%</b> damage.',
          st: (s) => {
            s.f_chain = 1;
          },

          hit: (e, d, src) => {
            if (src === 'attack' && e.hookT > G.time) {
              later(0.03, () => {
                if (alive(e)) damageEnemy(e, d * 0.3, 'burst', { c: C.enemy2 });
              });
            }
          },

          tick: (p) => {
            for (const e of G.enemies) {
              if (e.hookT > G.time && alive(e)) rope(p.x, p.z, e.x, e.z, C.enemy2, 0.5);
            }
          },
        },
        wh1: {
          icon: 'claw',
          name: 'Barbed',
          d: 'Critical chance <b>+7%</b>. Critical hits deal <b>+30%</b> more.',

          st: (s) => {
            s.crit += 0.07;
            s.critDmg += 0.3;
          },
        },
        wh2: {
          icon: 'might',
          name: 'Boarding Party',
          d: 'Foes close to you take <b>+20%</b> damage.',
          st: (s) => {
            s.near += 0.2;
          },
        },
        wh3: {
          icon: 'toughness',
          name: 'Blubber',
          d: '<b>+20</b> max life. <b>+6%</b> Defense.',

          st: (s) => {
            s.maxHp += 20;
            s.armor += 0.06;
          },
        },
        whc: {
          cap: 1,
          icon: 'skull',
          name: 'There She Falls',
          d: 'Harpoon finishes any foe below <b>30%</b> life. Giants take <b>220</b> instead.',
          st: (s) => {
            s.f_fell = 1;
          },
        },
      },
    },
    tidewife: {
      name: 'The Tidewife',
      icon: 'tide',
      scene: 'tide',
      c: 0x4ab8ff,
      line: 'It comes in. It always comes in. I just say when.',
      steps: {
        td0: {
          icon: 'tide',
          name: "Tidewife's Oath",
          d: 'When the wave breaks, a <b>second</b> one follows it.',
          st: (s) => {
            s.f_second = 1;
          },
        },
        td1: {
          icon: 'moth',
          name: 'Neap and Spring',
          d: 'Tide is full <b>2</b> hits sooner.',
          st: (s) => {
            s.trMax = Math.max(3, s.trMax - 2);
          },
        },
        td2: {
          icon: 'lumen',
          name: 'Salt Water',
          d: 'Each foe the wave strikes restores <b>3</b> Lumen and <b>0.5</b> life.',
          st: (s) => {
            s.f_salt = 1;
          },
        },
        td3: {
          icon: 'cast',
          name: 'Undertow',
          d: 'Ferry Lamp drags foes along with it and deals <b>+25%</b> damage.',

          st: (s) => {
            s.f_under = 1;
            s.cast += 0.25;
          },
        },
        tdc: {
          cap: 1,
          icon: 'crown',
          name: 'The Sea Comes In',
          d: 'The wave is <b>twice</b> as wide and deals <b>+60%</b> damage.',
          st: (s) => {
            s.f_sea = 1;
          },
        },
      },
    },
  },
};
