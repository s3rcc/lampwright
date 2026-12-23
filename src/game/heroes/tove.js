// TOVE, the Stoker. Furnace Fists. Every hit feeds the boiler, and the boiler would like to go faster.
import { G, hitstop, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { rand, lerp } from '../../core/utils.js';
import { C, hitArc, hitCircle, hazard, eachIn, heal, alive, damageEnemy, status, gap } from '../combat.js';
import { T, w, col, face, bolt, pose, duo, low, lamp, gain, stun, say, tm, aspect, node } from '../kit.js';

const steam = (x, z, n = 6, k = 1) =>
  fx.burst({
    n,
    x,
    z,
    y: 0.6,
    c: [0.42, 0.38, 0.36],
    kind: 2,
    size: 0.7 * k,
    sp: 2.5 * k,
    up: 3,
    life: 0.8,
    a: 0.4,
  });

/** past the red line */
const over = (p) => {
  p.hot = 3.5 + (p.st.f_long || 0);
  audio.play('ready', { v: 0.8, p: 0.7 });
  audio.play('fire', { v: 0.8 });
  say(p, 'OVERHEAT', C.ember);
  fx.wave(p.x, p.z, 3.4, C.ember, 0.35);
  steam(p.x, p.z, 14, 1.4);
  if (T(p).has('valve')) {
    fx.boom(p.x, p.z, 3.8, C.ember, 0.9);
    hitCircle(p.x, p.z, 3.8, 75, 'burst', { c: C.ember });
  }
};

export default {
  name: 'Tove',
  title: 'The Stoker',
  weapon: 'Furnace Fists',
  arm: 'fists',
  role: 'Brawler',
  icon: 'cinder',
  cost: 90,
  size: 0.98,
  rate: [4, 5, 1, 2],
  line: 'You are standing in the engine room. Mind your eyebrows.',
  blurb: 'Stay close and never stop. Every hit builds Heat, Heat builds speed, and past the red line everything burns.',
  base: { life: 115, lumen: 50, speed: 7.2, regen: 3.8, armor: 0.1 },
  trait: {
    name: 'Heat',
    icon: 'cinder',
    max: 30,
    d: 'Every hit builds Heat, and Heat makes you strike up to 30% faster. At the top you overheat for 3.5 s: every blow sets foes burning. It cools when you stop.',

    hit: (p, e, d, src, o) => {
      if (p.hot > 0) {
        if (src !== 'cast') status.burn(e, 10);
      } else if (gain(p, o.pc < 0.5 ? 0.5 : 1)) {
        over(p);
      }
      p.trT = 0;
      if (p.melt > 0 && G.time - (p.mlT || 0) > 0.14) {
        p.mlT = G.time;
        fx.boom(e.x, e.z, 2.3, C.ember, 0.4);
        hitCircle(e.x, e.z, 2.3, 34, 'burst', { c: C.ember });
      }
    },

    tick: (p, dt) => {
      if (p.melt > 0) {
        p.melt -= dt;
        p.hot = Math.max(p.hot, 0.2);
        p.tr = p.trMax;
      }
      if (p.hot > 0) {
        p.hot -= dt;
        p.tr = p.trMax * Math.max(0, Math.min(1, p.hot / 3.5));
        if (Math.random() < dt * 16) {
          fx.burst({
            n: 1,
            x: p.x,
            z: p.z,
            y: rand(0.4, 1.7),
            rad: 0.35,
            c: C.ember,
            sp: 0.6,
            up: 3,
            grav: -2,
            kind: 0,
            size: 0.2,
            life: 0.5,
          });
        }
        fx.pool(p.x, p.z, 2.4, C.ember, 0.4);
      } else {
        p.trT += dt;
        if (p.trT > 1.6 && !T(p).has('stoke')) p.tr = Math.max(0, p.tr - dt * 7);
      }
      p.haste = (p.hot > 0 ? 1 : p.tr / p.trMax) * 0.3;
    },
  },
  combo: 5,
  range: 1.9,
  castCd: 3,
  sk: {
    attack: ['Relentless', 'Four jabs and a hook that throws them back.'],
    special: ['Uppercut', 'Rise into it. Staggers almost anything.'],
    cast: ['Pressure Boiler', 'Set it down. It shoves foes away with every beat, then pops.'],
    dash: ['Boiler Kick', 'Very short, ready again almost at once, and it leaves a blast where you stood.'],
    omA: ['Hundred Blows', 16, 0.5, 'Exactly as many as it sounds.'],
    omS: ['Rocket Fists', 20, 0.55, 'Fire both fists. They come back.'],
    omC: ['Blowout', 24, 0.55, 'The boiler bursts at once for 120 damage and fills your Heat.'],
  },
  aspects: [
    aspect(
      'base',
      'Bellows',
      'Close-range damage +12%.',
      (s) => {
        s.near += 0.12;
      },
      0xff9a40,
      0,
    ),
    aspect(
      'titan',
      'Titan Knuckle',
      'Uppercut deals +50% and stuns. Attack speed -10%.',
      (s) => {
        s.special += 0.5;
        s.atkSpeed -= 0.1;
        s.f_stun = 1;
      },
      0xff4a4a,
    ),
    aspect(
      'spark',
      'Sparkplugs',
      'Each hit restores Lumen.',
      (s) => {
        s.lumHit += 0.9;
      },
      0xffe14a,
    ),
  ],
  techs: [
    tm('jab', 'haste', 'Overpressure', 'Attack speed +25%.'),
    tm('wavep', 'area', 'Shock Jabs', 'Punches send out short shockwaves.'),
    tm('double', 'twins', 'Double Rise', 'Uppercut hits twice.'),
    tm('more', 'claw', 'Two Hundred Blows', 'Hundred Blows lasts twice as long.'),
    tm('rocketb', 'meteors', 'Warheads', 'Rocket Fists explode wider and come in fours.'),
    tm('stoke', 'ember', 'Banked Fire', 'Heat never cools until you overheat.'),
    tm('kick', 'dash', 'Second Boiler', '+1 Dash, and the blast it leaves is 60% stronger.'),
    tm('valve', 'flare', 'Open Valve', 'Overheating bursts for 75 damage around you.'),
  ],

  tech: (p, s) => {
    if (T(p).has('jab')) s.atkSpeed += 0.25;
    if (T(p).has('kick')) s.dashes += 1;
  },

  mastery: [
    {
      name: 'The Fists',
      icon: 'attack',
      nodes: [
        node(
          'a1',
          'New Rivets',
          'Attack deals +10% damage.',
          (s) => {
            s.attack += 0.1;
          },
          20,
        ),
        node(
          'a2',
          'Shoulder In',
          'Uppercut deals +25% damage.',
          (s) => {
            s.special += 0.25;
          },
          40,
        ),
        node(
          'a3',
          'Haymaker',
          'The fifth blow hits twice as hard.',
          (s) => {
            s.f_hay = 1;
          },
          75,
        ),
      ],
    },
    {
      name: 'The Boiler',
      icon: 'cinder',
      nodes: [
        node(
          'b1',
          'Leather Apron',
          '+12 max life.',
          (s) => {
            s.maxHp += 12;
          },
          20,
        ),
        node(
          'b2',
          'Shorter Fuse',
          'You overheat at 24 Heat, not 30.',
          (s) => {
            s.trMax -= 6;
          },
          40,
        ),
        node(
          'b3',
          'Past the Red',
          'Overheat lasts 1.5 s longer.',
          (s) => {
            s.f_long = 1.5;
          },
          75,
        ),
      ],
    },
    {
      name: 'The Pressure',
      icon: 'cast',
      nodes: [
        node(
          'c1',
          'Thick Plate',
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
        node('c3', 'Learn Falling Hammer', 'A second Nova to choose from.', () => {}, 75),
      ],
    },
    {
      name: 'The Apron',
      icon: 'shield',
      nodes: [
        node(
          'd1',
          'Double Stitching',
          '+4% Defense.',
          (s) => {
            s.armor += 0.04;
          },
          20,
        ),
        node(
          'd2',
          'Fire Brick',
          '+5% Defense.',
          (s) => {
            s.armor += 0.05;
          },
          40,
        ),
        node(
          'd3',
          'Scar Tissue',
          'Every 10 kills restore 6 life.',
          (s) => {
            s.killHeal += 0.6;
          },
          75,
        ),
      ],
    },
  ],

  *attack(p, n) {
    face(p);
    const L = n % 2;
    const last = n === 4;
    p.lunge(last ? 10 : 5.5);
    pose(
      p,
      L ? duo([0.5, 0.2, -2.2, 0], [-1.2, 0, -1.2, 0], 0.5) : duo([-1.2, 0, -1.2, 0], [0.5, -0.2, -2.2, 0], -0.5),
      44,
    );
    yield* w(p, last ? 0.09 : 0.025);
    pose(
      p,
      L
        ? duo([-1.6, -0.1, 0, 0], [-0.4, 0, -1.8, 0], -0.75, 0.3)
        : duo([-0.4, 0, -1.8, 0], [-1.6, 0.1, 0, 0], 0.75, 0.3),
      55,
    );
    const c = col(p, 'attack');
    const a = p.yaw;
    const x = p.x + Math.sin(a) * 1.1;
    const z = p.z + Math.cos(a) * 1.1;
    fx.streak(x + Math.sin(a) * 0.5, 1.1, z + Math.cos(a) * 0.5, Math.sin(a) * 1.1, 0, Math.cos(a) * 1.1, 0.55, c, 1.4);
    fx.slash({
      x: p.x,
      z: p.z,
      ang: a + (L ? 0.35 : -0.35),
      arc: 1.5,
      r0: 0.5,
      r1: last ? 3.4 : 2.5,
      c,
      d: 0.2,
      dir: L ? 1 : -1,
      follow: p,
      a: 1.2,
    });
    fx.glow(x + Math.sin(a) * 0.9, 1.1, z + Math.cos(a) * 0.9, last ? 1.5 : 0.95, c, 1, 7);
    fx.wave(x + Math.sin(a) * 0.9, z + Math.cos(a) * 0.9, last ? 2 : 1.1, c, 0.18, 0.2);
    fx.burst({
      n: last ? 12 : 5,
      x: x + Math.sin(a) * 0.7,
      z: z + Math.cos(a) * 0.7,
      y: 1.1,
      ang: a,
      spread: 0.5,
      sp: last ? 14 : 10,
      up: 2,
      c,
      life: 0.28,
    });
    fx.light(x, 1.2, z, c, 3.5, 0.12, 1.5);
    audio.play('swing2', { v: 0.35, p: 1.25 });
    const r = 1.5 * (1 + p.st.reach);
    hitCircle(p.x + Math.sin(a) * 1.35, p.z + Math.cos(a) * 1.35, r, last ? 34 * (p.st.f_hay ? 2 : 1) : 17, 'attack', {
      pc: last ? 1.1 : 0.6,
      kb: last ? 12 : 2,
      heavy: last,
      snd: last ? undefined : 'punch',
      stag: 0.16,
    });
    if (T(p).has('wavep')) {
      bolt(p, { sp: 20, dmg: 9, r: 0.6, size: 0.5, style: 'wave', life: 0.28, pierce: 3, pc: 0.25 });
    }
    yield* w(p, last ? 0.23 : 0.105);
  },

  *special(p) {
    for (let k = 0; k < (T(p).has('double') ? 2 : 1); k++) {
      face(p);
      p.lunge(12);
      pose(p, duo([0.4, 0, -1.5, 0], [0.9, 0, -0.8, 0], -0.6, 0.6), 40);
      yield* w(p, 0.08);
      pose(p, duo([0.4, 0, -1.2, 0], [-2.9, 0, 0, 0], 0.5, -0.35), 50);
      const a = p.yaw;
      const x = p.x + Math.sin(a) * 1.4;
      const z = p.z + Math.cos(a) * 1.4;
      const c = col(p, 'special');
      p.hop = 0.28;
      fx.bolt(x, 0, z, x, 4, z, c, 0.25, 0.9, 3);
      fx.wave(x, z, 2.2, c, 0.25);
      audio.play('heavy', { v: 0.8, p: 1.3 });
      hitCircle(x, z, 1.9, 44, 'special', { heavy: true, kb: 11, pc: 1.2, stag: 0.5 });
      if (p.st.f_stun) {
        eachIn(x, z, 1.9, (e) => {
          if (!e.boss) e.stun = Math.max(e.stun, 0.9);
        });
      }
      yield* w(p, 0.2);
    }
    yield* w(p, 0.08);
  },

  *omAttack(p) {
    const n = T(p).has('more') ? 24 : 12;
    p.free = 0.45;
    const c = col(p, 'attack');
    for (let i = 0; i < n; i++) {
      p.yaw = p.aim;
      const L = i % 2;
      const a = p.yaw + rand(-0.25, 0.25);
      pose(
        p,
        L ? duo([-1.6, -0.1, 0, 0], [0, 0, -2, 0], -0.7, 0.3) : duo([0, 0, -2, 0], [-1.6, 0.1, 0, 0], 0.7, 0.3),
        70,
      );
      fx.streak(
        p.x + Math.sin(a) * rand(1.4, 2.6),
        rand(0.8, 1.6),
        p.z + Math.cos(a) * rand(1.4, 2.6),
        Math.sin(a) * 1.3,
        0,
        Math.cos(a) * 1.3,
        0.6,
        c,
        1.5,
      );
      audio.play('punch', { v: 0.5, p: 1.1, gap: 0.02 });
      const E = i === n - 1;
      hitArc(p.x, p.z, p.yaw, 1.5, 3.3, E ? 48 : 14, 'attack', {
        om: 1,
        pc: E ? 1.5 : 0.35,
        kb: E ? 16 : 0.5,
        heavy: E,
        soft: !E,
        snd: 'punch',
      });
      if (E) {
        fx.shake(0.4);
        fx.wave(p.x + Math.sin(a) * 2, p.z + Math.cos(a) * 2, 2.6, c, 0.3);
      }
      yield* w(p, 0.062);
    }
    p.free = 0;
    yield* w(p, 0.12);
  },

  *omSpecial(p) {
    const n = T(p).has('rocketb') ? 4 : 2;
    const R = T(p).has('rocketb') ? 3 : 2.3;
    for (let i = 0; i < n; i++) {
      face(p);
      pose(p, i % 2 ? duo([-1.6, 0, 0, 0], [0.3, 0, -1.6, 0], -0.5) : duo([0.3, 0, -1.6, 0], [-1.6, 0, 0, 0], 0.5), 50);
      audio.play('bolt', { v: 0.8, p: 0.6 });
      p.lunge(-5);
      fx.shake(0.2);
      bolt(p, {
        off: i % 2 ? 0.12 : -0.12,
        src: 'special',
        sp: 13,
        acc: 26,
        dmg: 66,
        r: 0.5,
        size: 0.7,
        boom: R,
        life: 1.1,
        home: 2.5,
        kb: 12,
        om: 1,
        pc: 1.2,
        lit: 1,
      });
      yield* w(p, 0.12);
    }
    yield* w(p, 0.16);
  },

  cast(p, om) {
    const c = p.slotCol.cast || C.ember;
    const t = p.aimPoint(5);
    audio.play('heavy', { v: 0.6, p: 1.1 });
    fx.bolt(p.x, 1.2, p.z, t.x, 0.8, t.z, c, 0.22, 0.5, 3);
    steam(t.x, t.z, 8);
    const pop = (z, d, R, o) => {
      fx.boom(z.x, z.z, R, c, om ? 1.3 : 0.7);
      steam(z.x, z.z, 12, 1.5);
      fx.shards(z.x, z.z, 8, { r: 1, h: 0.9, w: 0.26, c: [0.5, 0.26, 0.12], d: 0.6, lean: 0.9 });
      audio.play('boom', { x: z.x, z: z.z, v: 0.7 });
      hitCircle(z.x, z.z, R, d, 'cast', { heavy: true, kb: 14, pc: 1.2, stag: 0.5, ...o });
    };
    const z = lamp(p, {
      ...t,
      r: 2.7,
      dmg: 15,
      every: 0.65,
      dur: 4,
      kb: 7,
      hold: false,
      c,

      tick: (z) => {
        audio.play('heavy', { x: z.x, z: z.z, v: 0.3, p: 1.5 });
        steam(z.x, z.z, 4);
        z.beat = 1;
      },

      end: (z) => {
        if (!om) pop(z, 38, z.r);
      },

      draw: (z, k, a, c, R) => {
        z.beat = Math.max(0, (z.beat || 0) - G.dt * 5);
        const q = 0.55 + z.beat * 0.25 + k * 0.2;
        fx.rune(z.x, z.z, R, c, a * 0.7, 1, 2);
        fx.orb(z.x, 0.8, z.z, q * 1.3, c, 1.4 * a);
        fx.glow(z.x, 0.8, z.z, 1.6 + z.beat, c, 0.6 * a);
        for (let i = 0; i < 3; i++) fx.ring(z.x, z.z, 0.5 + i * 0.16, C.gold, 0.6 * a, 0.12);
        fx.lamp(z.x, 1.2, z.z, c, R * 2, (1.1 + z.beat) * a);
      },
    });
    if (om) {
      hazard({
        own: 0,
        hide: true,
        x: t.x,
        z: t.z,
        r: 3.5,
        delay: 0.42,

        draw: (h, k) => {
          fx.circ(h.x, h.z, 3.5, c, 0.9, k);
          fx.glow(h.x, 0.9, h.z, 1.5 + k * 3, c, k);
        },

        fn: (h) => {
          pop(h, 120, 3.5 * (1 + p.st.castR), { om: 1, pc: 2 });
          fx.shake(0.6);
          z.kill = true;
        },
      });
      if (p.hot <= 0) {
        p.tr = p.trMax;
        over(p);
      }
    }
  },

  dash: {
    style: 'Kick',
    t: 0.11,
    v: 34,
    inv: 0.2,
    cd: 0.28,
    n: 1,

    start(p) {
      const c = p.slotCol.dash || C.ember;
      const k = T(p).has('kick') ? 1.6 : 1;
      fx.wave(p.x, p.z, 2, c, 0.22);
      fx.burst({ n: 12, x: p.x, z: p.z, y: 0.3, c, sp: 9, up: 3, life: 0.3, size: 0.28 });
      steam(p.x, p.z, 4, 0.8);
      audio.play('boom', { v: 0.3, p: 1.6 });
      hitCircle(p.x, p.z, 1.9, 16 * k, 'dash', { kb: 7, pc: 0.6 });
    },

    during(p) {
      fx.burst({
        n: 2,
        x: p.x,
        z: p.z,
        y: 0.3,
        ang: p.dashA + Math.PI,
        spread: 0.3,
        sp: 7,
        up: 1,
        c: C.ember,
        kind: 0,
        size: 0.24,
        life: 0.3,
      });
    },
  },

  *dashAttack(p) {
    p.lunge(13);
    pose(p, duo([0.6, 0.2, -2.2, 0], [-1.6, 0.1, 0, 0], 0.8, 0.5), 60);
    yield* w(p, 0.02);
    const a = p.yaw;
    const x = p.x + Math.sin(a) * 1.5;
    const z = p.z + Math.cos(a) * 1.5;
    const c = col(p, 'attack');
    fx.wave(x, z, 2.4, c, 0.25);
    fx.bolt(p.x, 1.1, p.z, x + Math.sin(a) * 2, 1.1, z + Math.cos(a) * 2, c, 0.2, 1, 3);
    fx.burst({ n: 14, x, z, y: 1.1, ang: a, spread: 0.5, sp: 15, up: 2, c, life: 0.3 });
    audio.play('heavy', { v: 0.7, p: 1.4 });
    hitCircle(x, z, 1.8, 40, 'attack', { heavy: true, kb: 18, pc: 1.2, stag: 0.4 });
    yield* w(p, 0.19);
  },

  novas: {
    melt: {
      name: 'Meltdown',
      icon: 'cinder',
      chips: [
        ['clock', '6 s', 'overheated'],
        ['might', '34', 'blast on every hit'],
      ],
      d: 'For 6 s you stay overheated and every blow explodes for 34 damage.',

      *run(p) {
        audio.play('nova', { v: 0.8, p: 0.9 });
        fx.climax(p.x, p.z, 1);
        fx.boom(p.x, p.z, 5, C.ember, 1.2);
        steam(p.x, p.z, 20, 1.8);
        hitCircle(p.x, p.z, 5, 70, 'nova', { heavy: true, kb: 14 });
        p.melt = 6;
        pose(p, duo([-0.6, 1.4], [-0.6, -1.4], 0, -0.35));
        yield* w(p, 0.25);
      },
    },
    hammer: {
      name: 'Falling Hammer',
      icon: 'temper',
      chips: [
        ['might', '300', 'damage'],
        ['weight', '', 'Leap where you aim'],
      ],
      d: 'Leap out of reach and come down where you aim for 300 damage. Foes nearby are stunned for 1 s.',

      *run(p) {
        const t = p.aimPoint(10);
        const x0 = p.x;
        const z0 = p.z;
        p.yaw = p.aim;
        p.inv = 1.4;
        audio.play('nova', { v: 0.6, p: 1.2 });
        steam(p.x, p.z, 14, 1.5);
        fx.boom(p.x, p.z, 2.4, C.ember, 0.6);
        pose(p, duo([-2.9, 0.2, -0.6, 0], [-2.9, -0.2, -0.6, 0], 0, -0.4), 40);
        let k = 0;
        while (k < 0.62) {
          k += G.dt;
          const q = Math.min(1, k / 0.62);
          p.x = lerp(x0, t.x, q);
          p.z = lerp(z0, t.z, q);
          p.lift = Math.sin(Math.min(1, q * 1.02) * Math.PI) * 6;
          fx.circ(t.x, t.z, 4.8, C.ember, 0.8, q);
          if (q > 0.7) pose(p, low(duo([-0.7, 0.1, 0, 0], [-0.7, -0.1, 0, 0], 0, 0.8)), 60);
          yield;
        }
        p.lift = 0;
        p.inv = Math.max(p.inv, 0.5);
        fx.shake(1);
        fx.climax(p.x, p.z, 1);
        fx.punch(3);
        hitstop(0.1);
        G.slow = 0.3;
        G.slowT = 0.25;
        fx.boom(p.x, p.z, 4.8, C.ember, 1.3);
        fx.shards(p.x, p.z, 14, { r: 3, h: 1.7, w: 0.42, c: [0.34, 0.2, 0.14], d: 1, lean: 0.7 });
        audio.play('slam', { v: 1 });
        audio.play('boom', { v: 0.9, p: 0.8 });
        eachIn(p.x, p.z, 4.8, (e) => stun(e, 1));
        hitCircle(p.x, p.z, 4.8, 300, 'nova', { heavy: true, kb: 16, stag: 1 });
        yield* w(p, 0.3);
      },
    },
  },
  callings: {
    reaver: {
      name: 'The Reaver',
      icon: 'attack',
      scene: 'ember',
      c: 0xff5a4a,
      line: 'Never stop. Stopping is how the others died.',
      steps: {
        r0: {
          icon: 'teeth',
          name: "Reaver's Hunger",
          d: 'Your Blaze lasts <b>60%</b> longer, and each kill in it adds <b>1%</b> damage, up to 30%.',

          st: (s) => {
            s.blazeHold = 0.6;
            s.blazeDmg = 0.01;
          },
        },
        r1: {
          icon: 'dash',
          name: 'Red Harvest',
          d: 'A kill readies your Dash and makes you <b>25%</b> faster for 2 s.',

          kill: () => {
            const p = G.player;
            p.dashCd = 0;
            p.dashN = 0;
            p.rushT = 2;
          },
        },
        r2: {
          icon: 'skull',
          name: 'Headsman',
          d: 'Foes below 35% life take <b>+50%</b> damage.',
          st: (s) => {
            s.vsLow = 0.5;
          },
        },
        r3: {
          icon: 'slash',
          name: 'Echo Strike',
          d: 'Every <b>5th</b> hit lands again for 70% of its damage.',

          hit: (e, d) => {
            const p = G.player;
            p.echoN = (p.echoN || 0) + 1;
            if (p.echoN >= 5) {
              p.echoN = 0;
              later(0.11, () => {
                if (alive(e)) {
                  damageEnemy(e, d * 0.7, 'burst', { c: C.enemy2 });
                  fx.px('crit', e.x, 0.6, e.z, C.enemy2, 0.034);
                }
              });
            }
          },
        },
        r4: {
          icon: 'eye',
          name: 'Twin Hunger',
          d: '<b>+10%</b> critical chance. Critical hits deal <b>+30%</b> more.',

          st: (s) => {
            s.crit += 0.1;
            s.critDmg += 0.3;
          },
        },
        rc: {
          cap: 1,
          icon: 'ember',
          name: 'Wildfire',
          d: 'Every foe you kill explodes for <b>60</b> damage, plus 2 for each kill in your Blaze.',

          kill: (e) => {
            const x = e.x;
            const z = e.z;
            const v = 60 + 2 * Math.min(50, G.run?.streak || 0);
            later(0.09, () => {
              fx.boom(x, z, 2.7, C.ember, 0.6);
              audio.play('boom', { x, z, v: 0.45, p: 1.2 });
              hitCircle(x, z, 2.7, v, 'burst', { c: C.ember });
            });
          },
        },
      },
    },
    engine: {
      name: 'The Engine',
      icon: 'cinder',
      scene: 'forge',
      c: 0xffa04a,
      line: 'It is not anger. It is pressure. I can measure it.',
      steps: {
        en0: {
          icon: 'cinder',
          name: "Engineer's Oath",
          d: 'While overheated, take <b>25%</b> less damage and each hit restores <b>0.5</b> life.',
          tick: (p) => {
            if (p.hot > 0) p.ward = Math.max(p.ward, 0.1);
          },
          hit: () => {
            if (G.player.hot > 0) heal(0.5, true);
          },
        },
        en1: {
          icon: 'haste',
          name: 'High Gear',
          d: 'Overheat lasts <b>1.5 s</b> longer. Attack speed <b>+8%</b>.',

          st: (s) => {
            s.f_long = (s.f_long || 0) + 1.5;
            s.atkSpeed += 0.08;
          },
        },
        en2: {
          icon: 'toughness',
          name: 'Boiler Plate',
          d: '<b>+25</b> max life. <b>+6%</b> Defense.',

          st: (s) => {
            s.maxHp += 25;
            s.armor += 0.06;
          },
        },
        en3: {
          icon: 'cast',
          name: 'Pressure Cooker',
          d: 'Pressure Boiler beats <b>40%</b> faster and deals <b>+25%</b> damage.',

          st: (s) => {
            s.castRate += 0.4;
            s.cast += 0.25;
          },
        },
        enc: {
          cap: 1,
          icon: 'nova',
          name: 'Perpetual Motion',
          d: 'A kill while overheated adds <b>1 s</b> of Overheat. You deal <b>+20%</b> damage until it ends.',

          kill: () => {
            const p = G.player;
            if (p.hot > 0) p.hot = Math.min(6, p.hot + 1);
          },

          tick: (p) => {
            p.addB = p.hot > 0 ? 0.2 : 0;
          },
        },
      },
    },
  },
};
