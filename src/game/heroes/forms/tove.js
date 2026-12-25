// Tove's other two pairs. Titan Knuckle hits the floor as often as the foe; Sparkplugs will not stop twitching.
import { G } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { TAU, rand, hypot } from '../../../core/utils.js';
import { hitCircle } from '../../combat/blows.js';
import { eachIn } from '../../combat/space.js';
import { zone } from '../../combat/hazards.js';
import { T, w, ready, col, face, swing, bolt, pose, duo, low, stab, chain, front, stun } from '../../kit.js';
import { DEEP, flash, fling, puffs, shot } from './ink.js';

const S = Math.sin;
const K = Math.cos;
const { rust: RUST, storm: STORM } = DEEP;
const EARTH = [0.42, 0.33, 0.27];
const UNDER = [0.11, 0.06, 0.05];

const shock = (p) => {
  if (T(p).has('wavep')) {
    bolt(p, {
      sp: 20,
      dmg: 9,
      r: 0.6,
      size: 0.5,
      style: 'none',
      life: 0.28,
      pierce: 3,
      pc: 0.25,
      draw: shot('fist', 0.75, { deep: RUST }),
    });
  }
};

/** a fist as big as a door, for as long as it takes to land */
const blow = (p, L, reach, k = 1) => {
  const c = col(p, 'attack');
  const a = p.yaw;
  const x = p.x + S(a) * reach;
  const z = p.z + K(a) * reach;
  const side = L ? -0.25 : 0.25;
  fx.art('blow', p.x + K(a) * side, 1.15, p.z - S(a) * side, c, 2.5 * k, a, RUST, L);
  flash(x, z, c, 1.8 * k, 0.2);
  return [x, z, c];
};

const slam = (x, z, R, c, k = 1) => {
  fx.art('quake', x, 0, z, EARTH, R * 1.08, R * 3, UNDER);
  fx.art('rubble', x, 0, z, EARTH, R * 0.62, 0, UNDER, k > 1);
  fx.art('star', x, 0.5, z, c, R * 0.55, 0, RUST);
  flash(x, z, c, R);
  audio.play('slam', { x, z, v: 0.9, p: 1.1 });
  fx.shake(0.45 * k);
};

const titan = {
  rate: [5, 2, 2, 4],
  combo: 3,
  range: 2.6,

  /** haymaker, haymaker, floor */
  *attack(p, n) {
    face(p);
    if (n < 2) {
      const L = n;
      pose(
        p,
        L ? duo([0.9, 0.7, -1.6, 0], [-1.0, 0, -1.4, 0], 1) : duo([-1.0, 0, -1.4, 0], [0.9, -0.7, -1.6, 0], -1),
        26,
      );
      yield* w(p, 0.13);
      p.lunge(9);
      pose(
        p,
        L
          ? duo([-1.6, -0.4, -0.2, 0], [0, 0, -1.8, 0], -1.1, 0.35)
          : duo([0, 0, -1.8, 0], [-1.6, 0.4, -0.2, 0], 1.1, 0.35),
        52,
      );
      const [x, z] = blow(p, L, 1.6, 1.2);
      audio.play('heavy', { v: 0.6, p: 1.25 });
      hitCircle(x, z, 1.8 * (1 + p.st.reach), n ? 45 : 41, 'attack', {
        heavy: true,
        kb: 9,
        pc: 1.1,
        stag: 0.35,
        snd: 'punch',
      });
      shock(p);
      yield* w(p, 0.2);
      return;
    }
    pose(p, duo([-3, 0.2, -0.3, 0], [-3, -0.2, -0.3, 0], 0, -0.3), 26);
    p.hop = 0.28;
    yield* w(p, 0.2);
    p.lunge(7);
    pose(p, low(duo([-0.8, 0, 0, 0], [-0.8, 0, 0, 0], 0, 0.8), 0.24), 56);
    yield* w(p, 0.03);
    const x = p.x + S(p.yaw) * 1.5;
    const z = p.z + K(p.yaw) * 1.5;
    slam(x, z, 2.6, col(p, 'attack'));
    eachIn(x, z, 2.6, (e) => stun(e, 0.5));
    hitCircle(x, z, 2.6, 76 * (p.st.f_hay ? 2 : 1), 'attack', { heavy: true, kb: 9, pc: 1.7, stag: 0.4 });
    shock(p);
    yield* w(p, 0.3);
  },

  /** up, and then very much down */
  *special(p) {
    const twice = T(p).has('double');
    face(p);
    const t = p.aimPoint(4.6);
    pose(p, duo([-2.8, 0.2, -0.4, 0], [-2.8, -0.2, -0.4, 0], 0, -0.2), 40);
    yield* ready(p);
    p.hop = 0.28;
    p.inv = Math.max(p.inv, 0.18);
    const d = hypot(t.x - p.x, t.z - p.z);
    const s = (t.x - p.x) / 0.24;
    const k = (t.z - p.z) / 0.24;
    audio.play('dash', { v: 0.5, p: 0.8 });
    let q = 0;
    while (q < 0.24) {
      q += G.dt;
      if (d > 0.6) {
        p.kx = s;
        p.kz = k;
      }
      yield;
    }
    p.kx = p.kz = 0;
    pose(p, low(duo([-0.7, 0, 0, 0], [-0.7, 0, 0, 0], 0, 0.85), 0.26), 60);
    for (let i = 0; i < (twice ? 2 : 1); i++) {
      if (i) yield* w(p, 0.16);
      const R = 2.3 + i * 0.9;
      slam(p.x, p.z, R, col(p, 'special'));
      eachIn(p.x, p.z, R, (e) => stun(e, 0.9));
      hitCircle(p.x, p.z, R, 76, 'special', { heavy: true, kb: 8, pc: 1.3, stag: 0.5 });
    }
    yield* w(p, 0.24);
  },

  /** the anvil chorus, walking forward */
  *omAttack(p) {
    const n = T(p).has('more') ? 9 : 5;
    p.free = 0.3;
    for (let i = 0; i < n; i++) {
      const E = i === n - 1;
      const L = i % 2;
      p.yaw = p.aim;
      pose(
        p,
        L ? duo([-2.7, 0, -0.4, 0], [0, 0, -1.8, 0], 0.4, -0.1) : duo([0, 0, -1.8, 0], [-2.7, 0, -0.4, 0], -0.4, -0.1),
        44,
      );
      yield* w(p, E ? 0.12 : 0.06);
      p.lunge(9);
      pose(
        p,
        L ? duo([-0.9, -0.1, 0, 0], [0, 0, -1.8, 0], -0.5, 0.6) : duo([0, 0, -1.8, 0], [-0.9, 0.1, 0, 0], 0.5, 0.6),
        62,
      );
      const x = p.x + S(p.yaw) * 1.8;
      const z = p.z + K(p.yaw) * 1.8;
      const R = E ? 3.3 : 2.1;
      slam(x, z, R, col(p, 'attack'), E ? 1.2 : 0.6);
      hitCircle(x, z, R, E ? 84 : 38, 'attack', { om: 1, heavy: true, kb: E ? 16 : 2, pc: E ? 1.7 : 0.8, stag: 0.4 });
      if (E) eachIn(x, z, R, (e) => stun(e, 1));
      yield* w(p, 0.12);
    }
    p.free = 0;
    yield* w(p, 0.14);
  },

  /** both of them, clasped, and let go */
  *omSpecial(p) {
    face(p);
    pose(p, duo([0.5, 0.2, -2.2, 0], [0.5, -0.2, -2.2, 0], 0, -0.1), 34);
    yield* w(p, 0.1);
    pose(p, duo([-1.6, -0.2, 0, 0], [-1.6, 0.2, 0, 0], 0, 0.5), 54);
    const c = col(p, 'special');
    const big = T(p).has('rocketb');
    const R = big ? 4.4 : 3.3;
    p.lunge(-10);
    fx.shake(0.45);
    audio.play('boom', { v: 0.6, p: 0.7 });
    for (const off of big ? [-0.3, 0.3] : [0]) {
      bolt(p, {
        off,
        src: 'special',
        sp: 11,
        acc: 8,
        dmg: big ? 34 : 46,
        r: 1.1,
        size: 1.15,
        style: 'none',
        pierce: 99,
        life: 0.85,
        kb: 9,
        om: 1,
        pc: 0.9,
        soft: false,
        lit: 1,

        draw: (q, dt) => {
          fx.show('fist', q.x, 1.25, q.z, c, 2.5, q.ang, q.t, 1, RUST);
          q.owe = (q.owe || 0) + dt;
          if (q.owe < 0.07) return;
          q.owe = 0;
          puffs(q.x - S(q.ang), q.z - K(q.ang), 0.5, 1, EARTH, UNDER, 0.75);
        },

        onEnd: (q) => {
          slam(q.x, q.z, R, c, 1.4);
          hitCircle(q.x, q.z, R, big ? 74 : 100, 'special', { om: 1, heavy: true, kb: 14, pc: 1.7 });
        },
      });
    }
    yield* w(p, 0.34);
  },

  *dashAttack(p) {
    p.lunge(14);
    pose(p, low(duo([0.4, 0.4, -1.8, 0], [-1.2, 0.5, -2, 0], 1.1, 0.5), 0.16), 60);
    yield* w(p, 0.05);
    const [x, z] = blow(p, 1, 1.5, 1.4);
    fx.shake(0.35);
    audio.play('heavy', { v: 0.8, p: 1 });
    eachIn(x, z, 2, (e) => stun(e, 0.7));
    hitCircle(x, z, 2, 50, 'attack', { heavy: true, kb: 20, pc: 1.3, stag: 0.5 });
    yield* w(p, 0.26);
  },
};

const spark = {
  rate: [2, 5, 2, 3],
  combo: 7,
  range: 1.9,

  /** six in the time it takes to say so, then the kick. Every second one jumps to somebody else */
  *attack(p, n) {
    face(p);
    const c = col(p, 'attack');
    if (n < 6) {
      const L = n % 2;
      p.free = 0.5;
      p.lunge(3.5);
      pose(
        p,
        L
          ? duo([-1.6, -0.1, 0, 0], [-0.4, 0, -1.8, 0], -0.6, 0.3)
          : duo([-0.4, 0, -1.8, 0], [-1.6, 0.1, 0, 0], 0.6, 0.3),
        80,
      );
      yield* w(p, 0.02);
      const a = p.yaw;
      const x = p.x + S(a) * 1.5;
      const z = p.z + K(a) * 1.5;
      const side = L ? -0.3 : 0.3;
      fx.art('jab', p.x + S(a) * 0.4 + K(a) * side, 1.1, p.z + K(a) * 0.4 - S(a) * side, c, 2.3, a, STORM, L, 0.17);
      fx.px('zap', x + S(a) * 0.4, 1.1, z + K(a) * 0.4, c, 0.022);
      audio.play('swing2', { v: 0.3, p: 1.45 + n * 0.04 });
      const hit = hitCircle(x, z, 1.4 * (1 + p.st.reach), 11, 'attack', {
        pc: 0.45,
        kb: 1,
        snd: 'punch',
        stag: 0.14,
        soft: true,
      });
      if (hit && L) chain(p, x, z, 2, 7, { range: 4, deep: STORM });
      if (L) shock(p);
      yield* w(p, 0.075);
      return;
    }
    pose(p, duo([-0.9, 1.1, -0.4, 0], [-0.9, -1.1, -0.4, 0], 0, 0), 60);
    yield* w(p, 0.05);
    p.lunge(5);
    p.twirl = 0.26;
    swing(p, {
      dmg: 34 * (p.st.f_hay ? 2 : 1),
      arc: TAU,
      r: 2.6,
      r0: 0.5,
      kb: 11,
      heavy: true,
      pc: 1.1,
      p: 1.2,
      snd: 'swing2',
      art: 'spin',
      deep: STORM,
    });
    fx.art('volt', p.x, 0, p.z, c, 2.5, p.yaw, STORM);
    chain(p, p.x, p.z, 3, 10, { range: 4.5, deep: STORM });
    yield* w(p, 0.24);
  },

  /** through, not around */
  *special(p) {
    yield* ready(p);
    for (let i = 0; i < (T(p).has('double') ? 2 : 1); i++) {
      face(p);
      const x0 = p.x;
      const z0 = p.z;
      const c = col(p, 'special');
      p.inv = Math.max(p.inv, 0.18);
      pose(p, duo([-1.6, 0, 0, 0], [0.7, 0, -1, 0], -0.6, 0.6), 70);
      audio.play('dash', { v: 0.5, p: 1.5 });
      let d = 0;
      while (d < 4.2) {
        d += 0.7;
        p.x += S(p.yaw) * 0.7;
        p.z += K(p.yaw) * 0.7;
        G.arena.collide(p, p.r);
      }
      p.kx = p.kz = 0;
      const back = hypot(p.x - x0, p.z - z0);
      p.ghost(x0, z0);
      for (let j = 0; j < 2; j++) fling('arc', x0, 0.7 + j * 0.7, z0, p.x, 1.1, p.z, c, STORM);
      stab(p, {
        src: 'special',
        len: 1.4,
        back,
        wide: 1.1,
        dmg: 62,
        heavy: true,
        kb: 4,
        pc: 1.2,
        p: 1.4,
        stag: 0.4,
        art: 'jab',
        deep: STORM,
      });
      audio.play('zap', { v: 0.6 });
      yield* w(p, 0.2);
    }
    yield* w(p, 0.06);
  },

  /** she keeps her fists, and gets weather as well */
  *omAttack(p) {
    const D = T(p).has('more') ? 6 : 3;
    const c = col(p, 'attack');
    pose(p, duo([-1.6, -0.6, -1.2, 0], [-1.6, 0.6, -1.2, 0], 0, 0.1), 50);
    audio.play('zap', { v: 0.9, p: 0.7 });
    fx.art('volt', p.x, 0, p.z, c, 2.8, 0, STORM);
    flash(p.x, p.z, c, 2.4);
    if (p.orbitZ) p.orbitZ.kill = true;
    p.orbitZ = zone({
      x: p.x,
      z: p.z,
      r: 4.4,
      own: 0,
      dur: D,
      every: 0.22,

      move: (z) => {
        z.x = p.x;
        z.z = p.z;
      },

      draw: (z, k, a) => {
        fx.show('storm', p.x, 0, p.z, c, 4.4, 0, z.t, a, STORM);
        fx.lamp(p.x, 1.5, p.z, c, 7, (1 + S(z.t * 45) * 0.4) * a);
        if (rand() < 9 * G.dt) {
          const q = rand(TAU);
          fling('arc', p.x, 1.2, p.z, p.x + S(q) * 1.6, rand(0.2, 2), p.z + K(q) * 1.6, c, STORM);
        }
      },

      tick: () => chain(p, p.x, p.z, 3, 16, { om: 1, range: 4.4, pc: 0.4, deep: STORM }),
    });
    yield* w(p, 0.16);
  },

  /** a fist to the left, a fist to the right, and a wire between them */
  *omSpecial(p) {
    face(p);
    pose(p, duo([-1.5, 1.2, 0, 0], [-1.5, -1.2, 0, 0], 0, 0.3), 54);
    const c = col(p, 'special');
    const big = T(p).has('rocketb');
    const half = big ? 4 : 2.8;
    const a = p.yaw;
    audio.play('bolt', { v: 0.8, p: 0.6 });
    audio.play('zap', { v: 0.7, p: 0.8 });
    fx.shake(0.3);

    const wire = (z) => {
      const wide = Math.min(1, 0.35 + z.t * 5) * half;
      const x1 = z.x + K(a) * wide;
      const z1 = z.z - S(a) * wide;
      const x2 = z.x - K(a) * wide;
      const z2 = z.z + S(a) * wide;
      for (const [x, y] of [
        [x1, z1],
        [x2, z2],
      ]) {
        fx.show('ball', x, 1.1, y, c, 0.6, 0, z.t, 1, STORM);
        fx.lamp(x, 1.2, y, c, 4, 1.2);
      }
      // only the young half of the lightning, over and over
      for (const j of [0, 1]) {
        fx.show(
          'arc',
          x1,
          1.1,
          z1,
          c,
          wide * 2,
          Math.atan2(x2 - x1, z2 - z1),
          (z.t * (1 + j * 0.4) + j * 0.05) % 0.13,
          1,
          STORM,
          j,
        );
      }
    };

    const go = (x, z, dir, dmg, end) =>
      front(x, z, { a: dir, half, L: 8.5, v: 17, dmg, om: 1, kb: 6, draw: wire, end });
    // out, and back the way it came
    go(p.x + S(a) * 0.8, p.z + K(a) * 0.8, a, big ? 82 : 66, (z) => {
      fx.art('volt', z.x, 0, z.z, c, big ? 3.2 : 2.1, a, STORM);
      hitCircle(z.x, z.z, big ? 3 : 1.8, 20, 'special', { om: 1, pc: 0.4 });
      go(z.x, z.z, a + Math.PI, big ? 68 : 52);
    });
    yield* w(p, 0.3);
  },

  *dashAttack(p) {
    p.lunge(9);
    pose(p, duo([-1.5, 1.2, 0, 0], [-1.5, -1.2, 0, 0], 0, 0.2), 60);
    yield* w(p, 0.02);
    const c = col(p, 'attack');
    fx.art('volt', p.x, 0, p.z, c, 2.7, p.yaw, STORM);
    fx.px('strike', p.x, 0.05, p.z, c, 0.03);
    p.twirl = 0.26;
    hitCircle(p.x, p.z, 2.4, 28, 'attack', { kb: 7, pc: 0.9 });
    chain(p, p.x, p.z, 3, 13, { range: 5, deep: STORM });
    yield* w(p, 0.18);
  },
};

export default { titan, spark };
