// Ligeia's other two instruments. The Fog Conch blows waves over the floor; the Catgut Fiddle lies under her chin, and
// every stroke of the bow sends a note.
import { G, later } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { angOf, TAU } from '../../../core/utils.js';
import { hitCircle, damageEnemy } from '../../combat/blows.js';
import { shoot } from '../../combat/projectiles.js';
import { alive, gap, eachIn } from '../../combat/space.js';
import { status } from '../../combat/status.js';
import { T, w, col, face, pose, draw, stun } from '../../kit.js';
import { bowed } from '../../../models/fiddler.js';
import { held, plash, slap, step, wet } from '../ligeia.js';
import { DEEP, breaker, cord, flash, shot } from './ink.js';

const S = Math.sin;
const K = Math.cos;
const { lagoon: LAGOON, blood: BLOOD, plum: PLUM } = DEEP;
const GUT = [1, 0.8, 0.62];

// ------------------------------------------------------------ the conch
/** both hands at the shell. k: how much of the breath is already out */
const blowing = (k) => (r) => {
  r.set('torso', -0.24 + k * 0.52, 0, 0);
  r.set('head', -0.1 + k * 0.1, 0, 0);
  r.set('armR', -1.25 - k * 0.15, 0, 0.5);
  r.set('foreR', -1.45 + k * 0.2);
  r.set('armL', -1.3 - k * 0.15, 0, -0.35);
  r.set('foreL', -1.3 + k * 0.25);
};

/** what comes out of it: a breath of fog, and a wave that opens like the sound does. o: half, L, high, and as front() */
const blast = (p, o) => {
  const a = p.yaw;
  const c = col(p, o.src);
  const x = p.x + S(a) * 0.6;
  const z = p.z + K(a) * 0.6;
  fx.art('breath', x, 0.9, z, c, 2.3, a, LAGOON);
  fx.light(p.x + S(a) * 2, 1.4, p.z + K(a) * 2, c, 5, 0.2, 2);
  audio.play('horn', { v: o.loud ?? 0.5, p: o.p || 1 });
  const L = o.L * (1 + p.st.reach);
  breaker(x, z, { v: 17, spread: 1.6, c: wet(p, o.src), ...o, a, L });
};

const conch = {
  rate: [4, 3, 3, 4],
  combo: 3,
  range: 7.5,

  /** short, short, long */
  *attack(p, n) {
    face(p);
    const long = n === 2;
    pose(p, blowing(0), 28);
    yield* w(p, long ? 0.17 : 0.11);
    face(p);
    pose(p, blowing(1), 46);
    p.lunge(long ? -3 : -1);
    if (long) {
      blast(p, {
        half: 1.9,
        high: 1.45,
        L: 11,
        dmg: 64,
        src: 'attack',
        kb: 14,
        pc: 1.5,
        loud: 0.6,
        p: 0.75,
        stag: 0.4,
      });
      if (T(p).has('grace')) {
        later(0.16, () => p.dead || blast(p, { half: 1.6, high: 1, L: 11, dmg: 44, src: 'attack', kb: 6, loud: 0.3 }));
      }
      yield* w(p, 0.29);
      return;
    }
    blast(p, { half: 1.25, high: 0.95, L: 9, dmg: 37, src: 'attack', kb: 5, p: n ? 1.12 : 1 });
    yield* w(p, 0.2);
  },

  /** a bubble with a very low note in it. It wants to be heard by somebody */
  *special(p) {
    face(p);
    pose(p, blowing(-0.2), 26);
    yield* w(p, 0.15);
    face(p);
    pose(p, blowing(1.1), 40);
    const c = col(p, 'special');
    const burst = (q) => {
      fx.art('pop', q.x, 1.1, q.z, c, 1.9, 0, LAGOON);
      fx.art('refrain', q.x, 0.1, q.z, c, 2.8, 0, LAGOON);
      flash(q.x, q.z, c, 2.6);
      audio.play('horn', { x: q.x, z: q.z, v: 0.5, p: 0.6 });
      audio.play('water', { x: q.x, z: q.z, v: 0.4, p: 1.3 });
      hitCircle(q.x, q.z, 2.7, q.small ? 30 : 60, 'special', { heavy: true, kb: 3, pc: 1.2 });
      eachIn(q.x, q.z, 2.7, (e) => stun(e, 0.7));
    };
    const blow = (off, small) => {
      const q = shoot({
        x: p.x + S(p.yaw) * 0.9,
        z: p.z + K(p.yaw) * 0.9,
        ang: p.yaw + off,
        sp: 17,
        acc: -8,
        home: 2.5,
        life: 0.8,
        dmg: 0,
        r: 0.85,
        src: 'special',
        style: 'none',
        kb: 0,
        pc: 0,
        c,
        lit: true,
        draw: shot('bubble', small ? 0.6 : 0.85, { deep: LAGOON }),
        onEnd: burst,
      });
      q.small = small;
    };
    audio.play('horn', { v: 0.45, p: 0.8 });
    blow(0, false);
    if (T(p).has('canon')) later(0.16, () => p.dead || blow(0.3, true));
    yield* w(p, 0.24);
  },

  /** for as long as there is breath. The ships could hear it at the other end of the bay */
  *omAttack(p) {
    const lure = T(p).has('lure');
    const n = lure ? 11 : 8;
    p.free = 0.55;
    for (let i = 0; i < n; i++) {
      face(p);
      pose(p, blowing(0.8 + (i % 2) * 0.3), 40);
      blast(p, {
        half: 1.5,
        high: i % 2 ? 0.75 : 1,
        L: 10,
        v: 19,
        dmg: 40,
        src: 'attack',
        om: 1,
        kb: lure ? -6 : 3,
        pc: 0.6,
        loud: 0.4,
        p: 0.62,
        stag: 0.25,
      });
      fx.shake(0.12);
      yield* w(p, 0.15);
    }
    p.free = 0;
    face(p);
    pose(p, blowing(1.3), 50);
    blast(p, {
      half: 2.4,
      high: 1.9,
      L: 13,
      dmg: 88,
      src: 'attack',
      om: 1,
      kb: 17,
      pc: 1.6,
      loud: 0.7,
      p: 0.5,
      stag: 0.5,
    });
    fx.shake(0.4);
    yield* w(p, 0.26);
  },

  /** the sea answers, from three sides at once */
  *omSpecial(p) {
    face(p);
    pose(p, blowing(0), 26);
    yield* w(p, 0.1);
    pose(p, blowing(1.2), 40);
    const k = T(p).has('ninth') ? 1.4 : 1;
    const t = p.aimPoint(9.5);
    const c = wet(p, 'special');
    audio.play('horn', { v: 0.7, p: 0.55 });
    audio.play('water', { x: t.x, z: t.z, v: 0.9, p: 0.7 });
    fx.shake(0.35);
    const FAR = 5.6;
    for (let i = 0; i < 3; i++) {
      const a = p.yaw + (i / 3) * TAU;
      breaker(t.x - S(a) * FAR, t.z - K(a) * FAR, {
        a,
        half: 2.5 * k,
        high: 1.5 * k,
        L: FAR,
        v: 11,
        dmg: 62 * k,
        src: 'special',
        om: 1,
        kb: 5,
        c,
      });
    }
    later(FAR / 11, () => {
      plash(t.x, t.z, c, 2.4 * k);
      audio.play('water', { x: t.x, z: t.z, v: 0.9, p: 0.9 });
      fx.shake(0.5);
      hitCircle(t.x, t.z, 3.2 * k, 74 * k, 'special', { om: 1, heavy: true, kb: 9, pc: 1.6, stag: 0.6 });
    });
    yield* w(p, 0.34);
  },

  *dashAttack(p) {
    yield* slap(p, 60, 3.5);
  },
};

// ------------------------------------------------------------ the fiddle
/** the bow drawn across the strings in t seconds, from one end to the other. lean: how far she goes with it */
const stroke = (p, from, to, t, lean = 0.1) => {
  const start = p.animT;
  pose(
    p,
    (r) => {
      const q = Math.min(1, Math.max(0, (p.animT - start) / t));
      const k = from + (to - from) * q * q * (3 - 2 * q);
      r.set('torso', lean, -0.12 - k * 0.2, -k * 0.05);
      r.set('head', 0.14, 0.42 + k * 0.1, 0.24);
      bowed(r, k);
    },
    46,
  );
};

/** what comes off the strings: a note with the five lines it was written on. o: off, side, dmg, big, pierce, life, om,
 *  src, home, kb, pc */
const send = (p, o) => {
  const a = p.yaw + (o.off || 0);
  const c = col(p, o.src || 'attack');
  const big = o.big;
  return shoot({
    x: p.x + S(p.yaw) * 0.7 + K(p.yaw) * (o.side || 0),
    z: p.z + K(p.yaw) * 0.7 - S(p.yaw) * (o.side || 0),
    y: 1.35,
    ang: a,
    sp: big ? 25 : 27,
    home: o.home ?? 5,
    life: (o.life || 0.4) * (1 + p.st.reach),
    dmg: o.dmg,
    r: big ? 0.65 : 0.45,
    pierce: o.pierce || 0,
    src: o.src || 'attack',
    om: o.om,
    style: 'none',
    kb: o.kb ?? 2,
    pc: o.pc ?? 0.6,
    c,
    lit: big,
    draw: shot(big ? 'chord' : 'note', big ? 0.62 : 0.44, {
      deep: BLOOD,
      also: (q) => fx.show('stave', q.x, q.y, q.z, q.c, big ? 1.7 : 1.15, q.ang, q.t, 0.9, PLUM),
    }),
  });
};
const sound = (i, v = 0.5) => audio.play('fiddle', { v, p: i });

const fiddle = {
  rate: [3, 5, 4, 2],
  combo: 5,
  range: 7.5,

  /** four quick notes, one to each stroke of the bow, and one that goes through everybody */
  *attack(p, n) {
    face(p);
    if (n < 4) {
      const s = n % 2 ? 1 : -1;
      stroke(p, -s, s, 0.13);
      yield* w(p, 0.06);
      face(p);
      sound(step(n));
      send(p, { dmg: 21, side: s * 0.12, off: s * 0.07 });
      yield* w(p, 0.085);
      return;
    }
    stroke(p, 1, -1, 0.09, -0.05);
    yield* w(p, 0.09);
    face(p);
    stroke(p, -1, 1, 0.2, 0.26);
    yield* w(p, 0.04);
    p.lunge(-2);
    sound(1.5, 0.6);
    send(p, { dmg: 48, big: true, pierce: 3, home: 2, kb: 7, pc: 1.2 });
    if (T(p).has('grace')) for (const s of [-1, 1]) send(p, { dmg: 20, off: s * 0.22, side: s * 0.2 });
    yield* w(p, 0.18);
  },

  /** five strings let go at once. They were wound very tight */
  *special(p) {
    face(p);
    stroke(p, 0, -0.9, 0.08, -0.04);
    yield* w(p, 0.08);
    face(p);
    stroke(p, -0.9, -0.2, 0.06, 0.2);
    p.lunge(-5);
    const c = col(p, 'special');
    const go = (dmg) => {
      audio.play('pizz', { v: 0.65 });
      for (let i = -2; i <= 2; i++) {
        shoot({
          x: p.x + S(p.yaw) * 0.8,
          z: p.z + K(p.yaw) * 0.8,
          ang: p.yaw + i * 0.1,
          sp: 30,
          life: 0.32 * (1 + p.st.reach),
          dmg,
          r: 0.4,
          pierce: 1,
          src: 'special',
          style: 'none',
          kb: 3,
          pc: 0.35,
          c,
          draw: shot('shard', 0.62, { deep: PLUM }),
        });
      }
    };
    go(19);
    if (T(p).has('canon')) later(0.15, () => p.dead || go(9.5));
    yield* w(p, 0.17);
  },

  /** faster, and faster than that */
  *omAttack(p) {
    const lure = T(p).has('lure');
    const n = lure ? 14 : 10;
    p.free = 0.8;
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      face(p);
      stroke(p, -s, s, 0.075, 0.2);
      sound(step(i) * (1 + i * 0.02), 0.45);
      send(p, { dmg: 31, off: s * (0.05 + (i % 3) * 0.06), side: s * 0.2, pierce: 1, om: 1, pc: 0.45, home: 7 });
      if (lure) draw(p.x + S(p.yaw) * 5, p.z + K(p.yaw) * 5, 5, 6);
      yield* w(p, 0.085);
    }
    p.free = 0;
    stroke(p, 1, -1, 0.08, -0.1);
    yield* w(p, 0.08);
    face(p);
    stroke(p, -1, 1, 0.22, 0.32);
    p.lunge(-4);
    sound(1.6, 0.7);
    audio.play('pizz', { v: 0.5, p: 0.7 });
    for (const i of [-1, 0, 1]) {
      send(p, { dmg: i ? 48 : 96, off: i * 0.16, big: true, pierce: 5, om: 1, home: 1.5, kb: 10, pc: i ? 0.8 : 1.6 });
    }
    fx.shake(0.3);
    yield* w(p, 0.24);
  },

  /** a string to everybody in the room, and then she plays on them */
  *omSpecial(p) {
    const big = T(p).has('ninth');
    const R = big ? 12 : 9;
    const c = col(p, 'special');
    face(p);
    stroke(p, 0, -1, 0.1, 0);
    audio.play('pizz', { v: 0.6, p: 0.7 });
    const tied = G.enemies
      .filter((e) => alive(e) && !e.ghost && gap(e, p.x, p.z) < R)
      .sort((a, b) => gap(a, p.x, p.z) - gap(b, p.x, p.z))
      .slice(0, big ? 12 : 8);
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1;
      stroke(p, s, -s, 0.15, 0.12);
      audio.play('fiddle', { v: 0.6, p: step(i) * 0.75 });
      for (const e of tied) {
        if (!alive(e)) continue;
        e.snare = Math.max(e.snare || 0, 0.3);
        fx.art('claw', e.x, 1, e.z, c, 0.9, angOf(e.x - p.x, e.z - p.z), BLOOD);
        damageEnemy(e, big ? 40 : 31, 'special', { om: 1, soft: true, kb: 0, pc: 0.4, stag: 0.35 });
      }
      let k = 0;
      while (k < 0.15) {
        k += G.dt * p.aspd;
        for (const e of tied) if (alive(e)) cord('string', p, e, GUT, BLOOD);
        yield;
      }
    }
    // and all of them let go
    stroke(p, 1, -1, 0.12, 0.3);
    audio.play('pizz', { v: 0.8, p: 0.55 });
    fx.shake(0.35);
    for (const e of tied) {
      if (!alive(e)) continue;
      fx.art('pop', e.x, 1.1, e.z, c, 1.2, 0, BLOOD);
      damageEnemy(e, big ? 100 : 78, 'special', { om: 1, heavy: true, kb: 9, pc: 1.2, stag: 0.5 });
      status.dazzle(e, 1.5);
    }
    yield* w(p, 0.24);
  },

  /** still wet, and already playing: three at once */
  *dashAttack(p) {
    held(p, 'tail');
    face(p);
    stroke(p, 1, -1, 0.16, 0.24);
    yield* w(p, 0.05);
    face(p);
    sound(1.3, 0.6);
    for (const i of [-1, 0, 1]) send(p, { dmg: i ? 25 : 50, off: i * 0.18, big: !i, pierce: i ? 0 : 2, kb: i ? 2 : 6 });
    plash(p.x, p.z, wet(p, 'attack'), 0.6);
    yield* w(p, 0.2);
  },
};

export default { conch, fiddle };
