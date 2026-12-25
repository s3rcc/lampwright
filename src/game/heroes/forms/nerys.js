// Nerys's other two pikes. The Whaler's Iron goes in deep and comes back with something on it; the Moon Gaff never
// stops turning, and the water turns with it.
import { G, later } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { TAU } from '../../../core/utils.js';
import { C } from '../../combat/colors.js';
import { hitCircle, damageEnemy } from '../../combat/blows.js';
import { zone } from '../../combat/hazards.js';
import { shake } from '../../combat/poise.js';
import { alive, gap } from '../../combat/space.js';
import { T, w, ready, col, face, swing, bolt, pose, both, low, gain, draw, stun } from '../../kit.js';
import { breaks, hooked, roll, thrust } from '../nerys.js';
import { DEEP, cord, flash, fling, shot } from './ink.js';

const S = Math.sin;
const K = Math.cos;
const { sea: SEA, ice: ICE, rust: RUST } = DEEP;
const WATER = [0.1, 0.4, 0.95];
/** water is blue, whatever the pike is made of, until a gift colours it */
const wet = (p, slot) => p.slotCol[slot] || WATER;
const HEMP = [0.55, 0.42, 0.24];
const TAR = [0.13, 0.07, 0.03];
const PALE = [0.55, 0.72, 1];

/** water thrown up where something went in */
const splash = (x, z, c, k = 1) => {
  fx.art('gush', x, 0, z, c, 0.75 * k, 0, SEA);
  fx.art('toll', x, 0, z, c, 1.7 * k, 0, SEA);
};

/** a wave with a face and a crown of foam. o: as roll() takes it */
const wave = (x, z, o) =>
  roll(x, z, {
    ...o,

    draw: (q, t) => {
      const a = Math.min(1, t * 8) * Math.min(1, (1 - t) * 5);
      // it is long, not tall: more of them side by side rather than one bigger
      const n = Math.max(1, Math.round(o.half / 1.5));
      const w = o.half / n;
      for (let i = 0; i < n; i++) {
        const l = (i * 2 - n + 1) * w;
        fx.show('crest', q.x + K(o.a) * l, 0, q.z - S(o.a) * l, o.c, w * 1.18, o.a, q.t + i * 0.17, a, SEA, i & 1);
      }
      fx.lamp(q.x, 1.4, q.z, o.c, 5, a);
    },
  });
const THROWN = (r) => {
  r.set('torso', 0.45, 0.55, 0);
  r.set('armR', -1.5, 0, 0.2);
  r.set('foreR', 0);
  r.set('wR', 1.5, 0, 0);
  r.sc('wR', 0.01);
  r.set('armL', 0.5, 0, 0.5);
  r.set('legL', -0.7);
  r.set('shinL', 0.6);
  r.set('legR', 0.6);
};

/** with Breakers, the end of a combo sends a low wave out */
const foam = (p) => {
  if (!T(p).has('foam')) return;
  wave(p.x + S(p.yaw), p.z + K(p.yaw), {
    a: p.yaw,
    half: 1.7,
    L: 6.5,
    v: 17,
    dmg: 46,
    kb: 7,
    c: wet(p, 'attack'),
    p: 1.2,
  });
};

/** the last and largest wave of a Spring Tide, for those who go Right Through */
const breaksOn = (p, c) =>
  wave(p.x + S(p.yaw), p.z + K(p.yaw), { a: p.yaw, half: 3.4, L: 9, v: 20, dmg: 60, src: 'attack', om: 1, c });

const cable = (p, q) => cord('rope', p, q, HEMP, TAR);
const line = (x, z, X, Z) => cord('rope', { x, z }, { x: X, z: Z }, HEMP, TAR);
/** the iron itself, and the rope behind it */
const iron = (p, size) => shot('iron', size, { deep: RUST, also: (q) => cable(p, q) });

const whaler = {
  rate: [5, 2, 5, 2],
  combo: 2,
  range: 4.7,

  /** in, and out again. It hurts more on the way out */
  *attack(p, n) {
    face(p);
    if (p.tr >= p.trMax) {
      yield* ready(p);
      breaks(p);
    }
    if (!n) {
      pose(p, both(-1.3, -0.75, 0.9, -0.12), 30);
      yield* w(p, 0.16);
      face(p);
      pose(p, low(both(-0.3, -1.6, 1.62, 0.5, 0.2), 0.14), 64);
      p.lunge(10);
      thrust(p, { len: 4.7, dmg: 54, heavy: true, kb: 3, p: 1, pc: 1.3, art: 'lance', deep: RUST });
      yield* w(p, 0.2);
      return;
    }
    pose(p, low(both(-0.3, -1.6, 1.62, 0.5, 0.2), 0.14), 40);
    yield* w(p, 0.09);
    pose(p, both(-1.5, -1.1, 1.2, -0.25), 48);
    p.lunge(-6);
    const c = col(p, 'attack');
    audio.play('heavy', { v: 0.7, p: 1.1 });
    swing(p, {
      dmg: 60,
      arc: 1.5,
      r: 4.7,
      r0: 1.4,
      dir: -1,
      kb: -15,
      heavy: true,
      pc: 1.4,
      v: 0,
      art: 'reap',
      deep: RUST,
    });
    // the barbs, torn back toward her
    fx.art('jab', p.x + S(p.yaw) * 4.4, 1.1, p.z + K(p.yaw) * 4.4, c, 3.6, p.yaw + Math.PI, RUST);
    foam(p);
    yield* w(p, 0.3);
  },

  /** it stays in. Then she leans back */
  *special(p) {
    face(p);
    pose(p, both(-1.2, -2.3, 1.4, -0.2), 32);
    yield* w(p, 0.17);
    face(p);
    pose(p, THROWN, 54);
    audio.play('throw', { v: 0.9, p: 0.75 });
    const c = col(p, 'special');
    const stuck = [];
    for (const off of T(p).has('barbs') ? [0, -0.2, 0.2] : [0]) {
      bolt(p, {
        off,
        src: 'special',
        sp: 38,
        dmg: off ? 20 : 44,
        r: 0.42,
        size: off ? 0.45 : 0.75,
        style: 'none',
        life: 0.29 * (1 + p.st.reach),
        pierce: off ? 0 : 3,
        kb: 0,
        pc: off ? 0.4 : 1,
        soft: false,
        snd: 'hitH',
        draw: iron(p, off ? 0.75 : 1.15),
        onHit: off ? null : (e) => stuck.push(e),
      });
    }
    let k = 0;
    while (k < 0.34) {
      k += G.dt * p.aspd;
      for (const e of stuck) {
        if (!alive(e)) continue;
        cable(p, e);
        shake(e, 0.15);
      }
      yield;
    }
    pose(p, this.haul, 50);
    const l = stuck.filter(alive);
    if (l.length) {
      audio.play('heavy', { v: 0.8, p: 0.9 });
      fx.shake(0.3);
    }
    for (const e of l) {
      damageEnemy(e, 26, 'special', { heavy: true, kb: 0, pc: 0.4 });
      if (alive(e)) hooked(p, e, c, line);
    }
    yield* w(p, 0.18);
  },

  /** something very large comes up for air */
  *omAttack(p) {
    face(p);
    const m = T(p).has('through') ? 1.4 : 1;
    const c = col(p, 'attack');
    const t = p.aimPoint(7);
    const x = (t.x - p.x) / 0.34;
    const z = (t.z - p.z) / 0.34;
    pose(p, both(0, -2.9, 0.6, -0.3), 40);
    splash(p.x, p.z, wet(p, 'attack'), 1.3);
    audio.play('water', { v: 0.8, p: 0.7 });
    p.inv = Math.max(p.inv, 0.5);
    let k = 0;
    while (k < 0.34) {
      k += G.dt;
      const q = Math.min(1, k / 0.34);
      p.leap = S(q * Math.PI) * 2.6;
      p.kx = x;
      p.kz = z;
      fx.circ(t.x, t.z, 3.3, c, 0.7, q);
      fx.burst({ n: 2, x: p.x, z: p.z, y: 1 + p.leap, c, sp: 2, up: 1, grav: 12, life: 0.5, size: 0.14 });
      yield;
    }
    p.leap = 0;
    p.kx = p.kz = 0;
    pose(p, low(both(0, -0.9, 1.4, 0.75), 0.24), 60);
    fx.art('gush', p.x, 0, p.z, wet(p, 'attack'), 2.1, 0, SEA);
    fx.art('toll', p.x, 0, p.z, wet(p, 'attack'), 3.7, 0, SEA);
    for (let i = 0; i < 5; i++) {
      const a = p.yaw + (i / 5) * TAU + 0.6;
      fx.art('gush', p.x + S(a) * 2.2, 0, p.z + K(a) * 2.2, wet(p, 'attack'), 0.8, 0, SEA, i & 1, 0.55);
    }
    flash(p.x, p.z, c, 3.3);
    audio.play('slam', { v: 1, p: 0.8 });
    fx.shake(0.6);
    fx.punch(1.6);
    hitCircle(p.x, p.z, 3.3, 122 * m, 'attack', { om: 1, heavy: true, kb: 13, pc: 2.2, stag: 0.5 });
    if (m > 1) wave(p.x, p.z, { a: p.yaw, half: 2.4, L: 6, v: 19, dmg: 60, om: 1, c: wet(p, 'attack') });
    yield* w(p, 0.3);
  },

  /** every iron on the boat */
  *omSpecial(p) {
    face(p);
    pose(p, THROWN, 54);
    const c = col(p, 'special');
    const n = 5;
    const got = new Set();
    audio.play('beam', { v: 0.3, p: 1.2 });
    fx.shake(0.35);
    for (let i = 0; i < n; i++) {
      audio.play('throw', { v: 0.6, p: 0.75 + i * 0.05, gap: 0.01 });
      bolt(p, {
        off: (i - (n - 1) / 2) * 0.2,
        src: 'special',
        sp: 40,
        dmg: 38,
        r: 0.5,
        size: 0.7,
        style: 'none',
        life: 0.3,
        pierce: 99,
        kb: 2,
        om: 1,
        pc: 0.8,
        soft: false,
        snd: 'hitH',
        draw: iron(p, 1.05),
        onHit: (e) => got.add(e),
      });
      yield* w(p, 0.035);
    }
    yield* w(p, 0.2);
    pose(p, this.haul, 44);
    // the big ones she would have to fly to: that is one place at a time
    let flown = false;
    for (const e of got) {
      if (!alive(e)) continue;
      damageEnemy(e, 42, 'special', { om: 1, heavy: true, kb: 0, pc: 0.5 });
      if (!alive(e) || (e.boss && flown)) continue;
      flown ||= !!e.boss;
      hooked(p, e, c, line);
    }
    audio.play('heavy', { v: 0.8, p: 1.1 });
    fx.shake(0.4);
    yield* w(p, 0.3);
  },

  *dashAttack(p) {
    p.lunge(8);
    pose(p, both(0, -2.8, 0.7, -0.2), 54);
    yield* w(p, 0.07);
    pose(p, low(both(0, -1.0, 1.4, 0.7), 0.2), 58);
    const c = col(p, 'attack');
    const x = p.x + S(p.yaw) * 2.8;
    const z = p.z + K(p.yaw) * 2.8;
    fling('lance', p.x, 2.4, p.z, x, 0.2, z, c, RUST);
    splash(x, z, wet(p, 'attack'), 1.25);
    audio.play('slam', { v: 0.6, p: 1.2 });
    hitCircle(x, z, 2, 48, 'attack', { heavy: true, kb: 9, pc: 1.2 });
    yield* w(p, 0.24);
  },
};

const moon = {
  rate: [3, 4, 4, 4],
  combo: 5,
  range: 3.6,

  /** turn, turn, turn, all the way round, and out. The pike never comes to rest */
  *attack(p, n) {
    face(p);
    if (p.tr >= p.trMax) {
      yield* ready(p);
      breaks(p);
    }
    if (n < 3) {
      const s = n % 2 ? 1 : -1;
      pose(p, both(-1.2 * s, -1.35, 1.3, 0.06), 30);
      yield* w(p, 0.06);
      p.lunge(4);
      pose(p, both(1.3 * s, -1.45, 1.5, 0.22), 38);
      swing(p, {
        dmg: 27,
        arc: 2.5,
        r: 3.8,
        r0: 1.3,
        dir: s,
        kb: 3,
        pc: 0.8,
        art: 'tide',
        c: wet(p, 'attack'),
        deep: SEA,
        p: 1.15 + n * 0.05,
      });
      yield* w(p, 0.13);
      return;
    }
    if (n === 3) {
      pose(p, both(0.4, -1.5, 1.5, 0.1), 40);
      swing(p, {
        dmg: 34,
        arc: TAU,
        r: 3.9,
        r0: 1.5,
        dir: 1,
        kb: 5,
        pc: 1,
        snd: 'swing2',
        p: 0.95,
        art: 'tideround',
        c: wet(p, 'attack'),
        deep: SEA,
      });
      let k = 0;
      while (k < 0.24) {
        k += G.dt * p.aspd;
        p.spin = Math.min(1, k / 0.24) * TAU;
        yield;
      }
      p.spin = 0;
      return;
    }
    pose(p, both(-1.1, -0.8, 0.95, -0.08), 44);
    yield* w(p, 0.09);
    face(p);
    pose(p, low(both(-0.4, -1.6, 1.62, 0.45, 0.2), 0.12), 64);
    p.lunge(8);
    thrust(p, { len: 4.6, dmg: 46, heavy: true, kb: 9, p: 1.15, pc: 1.1, art: 'lance', c: PALE, deep: SEA });
    foam(p);
    yield* w(p, 0.24);
  },

  /** once around on the end of the rope, and everything comes in with it */
  *special(p) {
    face(p);
    const c = wet(p, 'special');
    const n = T(p).has('barbs') ? 3 : 1;
    pose(p, both(0.2, -1.9, 1.5, 0), 40);
    yield* ready(p);
    audio.play('throw', { v: 0.7, p: 1 });
    p.free = 0.5;
    let fed = false;
    zone({
      x: p.x,
      z: p.z,
      r: 4,
      own: 0,
      dur: 0.42,
      every: 99,
      tick: () => {},

      move: (z, dt) => {
        z.x = p.x;
        z.z = p.z;
        z.seen ||= new Map();
        z.a ??= p.yaw - 0.4;
        z.a += (dt * (TAU + 0.6)) / 0.42;
        for (let i = 0; i < n; i++) {
          const R = (i ? 2.6 : 4) * (1 + p.st.reach);
          const a = z.a + (i ? i * 2.1 : 0);
          for (const e of G.enemies) {
            if (!alive(e) || e.ghost || z.seen.get(e) >= n || gap(e, p.x, p.z) > R + 0.6) continue;
            const q = Math.atan2(e.x - p.x, e.z - p.z);
            const d = Math.atan2(S(q - a), K(q - a));
            if (Math.abs(d) > 0.45 || (z.seen.get(e) || 0) > i) continue;
            z.seen.set(e, i + 1);
            damageEnemy(e, i ? 26 : 54, 'special', { heavy: !i, kb: 0, pc: i ? 0.4 : 1.2 });
            if (!fed) gain(p, 2);
            fed = true;
            draw(p.x, p.z, R + 1.5, 6);
            p.chillHit(e, 1);
            if (T(p).has('gaff') && !i) {
              stun(e, 1);
              if (alive(e)) damageEnemy(e, 40, 'special', { kb: 0, pc: 0.3 });
            }
          }
        }
      },

      draw: (z) => {
        for (let i = 0; i < n; i++) {
          const R = (i ? 2.6 : 4) * (1 + p.st.reach);
          const a = (z.a || p.yaw) + (i ? i * 2.1 : 0);
          const q = { x: p.x + S(a) * R, z: p.z + K(a) * R };
          cable(p, q);
          fx.show('sickle', q.x, 1, q.z, c, 1.25, a + Math.PI / 2 - z.t * 22, z.t, 1, SEA);
          if (!z.drawn) fx.art('tideround', p.x, 0.8, p.z, c, R + 0.5, a, SEA, 1, 0.5, p);
        }
        z.drawn = true;
      },
    });
    let k = 0;
    while (k < 0.42) {
      k += G.dt;
      p.spin = Math.min(1, k / 0.42) * TAU;
      yield;
    }
    p.spin = 0;
    p.free = 0;
    yield* w(p, 0.08);
  },

  /** three waves, and each is taller than the one before */
  *omAttack(p) {
    const m = T(p).has('through') ? 1.4 : 1;
    const c = wet(p, 'attack');
    for (let i = 0; i < 3; i++) {
      const s = i % 2 ? 1 : -1;
      face(p);
      pose(p, both(-1.3 * s, -1.3, 1.3, 0.05), 50);
      yield* w(p, 0.05);
      pose(p, both(1.4 * s, -1.45, 1.5, 0.25), 50);
      p.lunge(-3);
      audio.play('water', { v: 0.6 + i * 0.1, p: 1.2 - i * 0.12 });
      wave(p.x + S(p.yaw) * 0.6, p.z + K(p.yaw) * 0.6, {
        a: p.yaw,
        half: 1.5 + i * 0.7,
        L: 7 + i,
        v: 20,
        dmg: (36 + i * 10) * m,
        src: 'attack',
        kb: 5,
        om: 1,
        c,
        p: 1.1,
        seen: (e) => p.chillHit(e, 1 + i),
      });
      yield* w(p, 0.15);
    }
    if (m > 1) {
      later(0.1, () => {
        if (!p.dead) breaksOn(p, c);
      });
    }
    yield* w(p, 0.14);
  },

  /** the moon has fallen in, and she is pulling it out */
  *omSpecial(p) {
    face(p);
    pose(p, both(0, -2.9, 0.5, -0.2), 34);
    const t = p.aimPoint(9);
    const c = wet(p, 'special');
    const R = 4;
    audio.play('water', { x: t.x, z: t.z, v: 0.9, p: 0.6 });
    zone({
      x: t.x,
      z: t.z,
      r: R,
      own: 0,
      dur: 1.5,
      every: 0.2,

      draw: (z, k, a) => {
        draw(z.x, z.z, R + 1, 34 * G.dt);
        fx.show('whirl', z.x, 0, z.z, c, R, 0, z.t, a, SEA);
        // the moon, coming up out of it
        fx.show('orb', z.x, 0.3 + k * 1.7, z.z, PALE, 0.7 + k * 0.5, 0, z.t, a, DEEP.moon);
        fx.lamp(z.x, 1.5, z.z, c, R * 2, 1.4 * a);
      },

      tick: (z) => {
        hitCircle(z.x, z.z, R, 9, 'special', { om: 1, soft: true, kb: 0, pc: 0.25, stag: 0.1 });
      },

      end: (z) => {
        fx.art('frost', z.x, 0, z.z, C.frost, R * 1.1, 0.4, ICE);
        fx.shards(z.x, z.z, 7, { r: R * 0.45, h: 1.8, w: 0.3, c: C.frost, d: 0.8, lean: 0.5 });
        flash(z.x, z.z, C.frost, R);
        audio.play('ice', { x: z.x, z: z.z, v: 0.9, p: 0.8 });
        fx.shake(0.5);
        for (const e of G.enemies) if (alive(e) && gap(e, z.x, z.z) < R) p.chillHit(e, 4);
        hitCircle(z.x, z.z, R, 82, 'special', { om: 1, heavy: true, kb: 7, pc: 1.6 });
        gain(p, 2);
      },
    });
    yield* w(p, 0.34);
  },

  *dashAttack(p) {
    p.lunge(8);
    pose(p, both(-1.4, -1.3, 1.3, 0.1), 54);
    yield* w(p, 0.03);
    pose(p, both(1.4, -1.45, 1.5, 0.25), 50);
    swing(p, {
      dmg: 38,
      arc: 3.3,
      r: 4.1,
      r0: 1.3,
      dir: 1,
      kb: 6,
      heavy: true,
      pc: 1.1,
      snd: 'swing2',
      art: 'tideround',
      c: wet(p, 'attack'),
      deep: SEA,
    });
    splash(p.x + S(p.yaw) * 3, p.z + K(p.yaw) * 3, wet(p, 'attack'), 0.8);
    for (const e of G.enemies) if (alive(e) && gap(e, p.x, p.z) < 4) p.chillHit(e, 1);
    yield* w(p, 0.22);
  },
};

export default { whaler, moon };
