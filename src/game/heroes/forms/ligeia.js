// Ligeia's other two instruments. The Fog Conch has breath enough for a whole coast; the Catgut Fiddle is played with a
// bow that cuts.
import { G, later } from '../../../core/state.js';
import { fx } from '../../../render/fx.js';
import { audio } from '../../../core/audio.js';
import { hypot, angOf, TAU } from '../../../core/utils.js';
import { hitArc, hitCircle, damageEnemy } from '../../combat/blows.js';
import { shoot } from '../../combat/projectiles.js';
import { alive, gap, eachIn } from '../../combat/space.js';
import { status } from '../../combat/status.js';
import { T, w, col, face, swing, stab, pose, draw, stun } from '../../kit.js';
import { held, plash, slap, step, wet } from '../ligeia.js';
import { DEEP, cord, flash, shot, surf } from './ink.js';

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

/** what comes out of it: a cone of sound and salt water. o: arc, L, dmg, src, om, kb, heavy, v, p, pc */
const blast = (p, o) => {
  const a = p.yaw;
  const L = o.L * (1 + p.st.reach);
  const c = col(p, o.src);
  fx.art('breath', p.x + S(a) * 0.5, 0.7, p.z + K(a) * 0.5, c, L, a, LAGOON);
  fx.art('strain', p.x + S(a) * L * 0.3, 0.9, p.z + K(a) * L * 0.3, c, L * 0.72, a, LAGOON);
  fx.light(p.x + S(a) * 2, 1.4, p.z + K(a) * 2, c, 5, 0.2, 2);
  audio.play('horn', { v: o.v ?? 0.5, p: o.p || 1 });
  return hitArc(p.x, p.z, a, o.arc, L, o.dmg, o.src, {
    om: o.om,
    kb: o.kb,
    heavy: o.heavy,
    pc: o.pc ?? 1,
    stag: o.stag,
  });
};

const conch = {
  rate: [5, 2, 3, 4],
  combo: 3,
  range: 4,

  /** short, short, long */
  *attack(p, n) {
    face(p);
    const long = n === 2;
    pose(p, blowing(0), 28);
    yield* w(p, long ? 0.17 : 0.11);
    face(p);
    pose(p, blowing(1), 46);
    p.lunge(long ? -3 : 2);
    if (long) {
      blast(p, { arc: 1.9, L: 5.4, dmg: 64, src: 'attack', heavy: true, kb: 14, pc: 1.5, v: 0.6, p: 0.75, stag: 0.4 });
      if (T(p).has('grace')) {
        const at = [p.x + S(p.yaw) * 0.6, p.z + K(p.yaw) * 0.6];
        surf(...at, { a: p.yaw, half: 1.7, L: 7, v: 17, dmg: 44, src: 'attack', kb: 6, c: wet(p, 'attack') });
      }
      yield* w(p, 0.29);
      return;
    }
    blast(p, { arc: 1.6, L: 4.6, dmg: 37, src: 'attack', heavy: true, kb: 6, p: n ? 1.12 : 1 });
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
        sp: 13,
        acc: -7,
        home: 2,
        life: 0.75,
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
        arc: 1.75,
        L: 6.2,
        dmg: 40,
        src: 'attack',
        om: 1,
        kb: lure ? -6 : 3,
        pc: 0.6,
        v: 0.4,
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
      arc: 1.9,
      L: 6.6,
      dmg: 88,
      src: 'attack',
      om: 1,
      heavy: true,
      kb: 17,
      pc: 1.6,
      v: 0.7,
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
    const t = p.aimPoint(8);
    const c = wet(p, 'special');
    audio.play('horn', { v: 0.7, p: 0.55 });
    audio.play('water', { x: t.x, z: t.z, v: 0.9, p: 0.7 });
    fx.shake(0.35);
    const FAR = 5.6;
    for (let i = 0; i < 3; i++) {
      const a = p.yaw + (i / 3) * TAU;
      surf(t.x - S(a) * FAR, t.z - K(a) * FAR, {
        a,
        half: 2.5 * k,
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
/** the fiddle at her chin, the bow somewhere on its way across. k: -1 all the way in, 1 all the way out */
const bowing =
  (k, lean = 0.1) =>
  (r) => {
    r.set('torso', lean, -0.15 - k * 0.55, 0);
    r.set('head', 0.05, 0.3 + k * 0.3, 0.12);
    r.set('armL', -1.25, 0, 0.35);
    r.set('foreL', -0.95);
    r.set('armR', -1.35, 0, 0.35 - k * 0.95);
    r.set('foreR', -0.85 + k * 0.6);
    r.set('wR', 1.5, 0, 0);
  };

/** the bow drawn right through somebody. o: s (which way), dmg, r, om, src */
const saw = (p, o) =>
  swing(p, {
    dmg: o.dmg,
    arc: o.arc || 2.3,
    r: o.r || 3.1,
    dir: o.s,
    kb: 2,
    pc: o.pc ?? 0.6,
    art: 'cut',
    deep: BLOOD,
    om: o.om,
    src: o.src,
    y: 0.9 + (o.s > 0 ? 0.25 : 0),
    snd: 'fiddle',
    v: 0.5,
    p: o.p || 1,
    stag: o.stag,
  });

const fiddle = {
  rate: [3, 5, 2, 2],
  combo: 5,
  range: 2.8,

  /** four strokes, up and down, and the last one through the heart */
  *attack(p, n) {
    face(p);
    if (n < 4) {
      const s = n % 2 ? 1 : -1;
      pose(p, bowing(-s), 42);
      yield* w(p, 0.05);
      p.lunge(4);
      pose(p, bowing(s, 0.2), 52);
      saw(p, { s, dmg: 21, p: step(n) });
      yield* w(p, 0.095);
      return;
    }
    pose(p, bowing(1.1, -0.05), 36);
    yield* w(p, 0.08);
    face(p);
    pose(p, bowing(-0.9, 0.35), 60);
    p.lunge(9);
    stab(p, {
      len: 3.9,
      wide: 0.8,
      dmg: 48,
      heavy: true,
      kb: 7,
      pc: 1.2,
      art: 'lance',
      deep: BLOOD,
      snd: 'fiddle',
      p: 1.5,
    });
    if (T(p).has('grace')) {
      for (const s of [-1, 1]) saw(p, { s, dmg: 20, r: 3.4 });
    }
    yield* w(p, 0.2);
  },

  /** five strings let go at once. They were wound very tight */
  *special(p) {
    face(p);
    pose(p, bowing(-0.6, 0), 40);
    yield* w(p, 0.08);
    face(p);
    pose(p, bowing(0.9, 0.2), 50);
    p.lunge(-5);
    const c = col(p, 'special');
    const go = (dmg) => {
      audio.play('pizz', { v: 0.65 });
      for (let i = -2; i <= 2; i++) {
        shoot({
          x: p.x + S(p.yaw) * 0.8,
          z: p.z + K(p.yaw) * 0.8,
          ang: p.yaw + i * 0.13,
          sp: 30,
          life: 0.24 * (1 + p.st.reach),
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
    const n = T(p).has('lure') ? 14 : 10;
    p.free = 0.8;
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      face(p);
      pose(p, bowing(s, 0.22), 70);
      p.lunge(2.5);
      saw(p, { s, dmg: 31, r: 3.4, arc: 2.6, om: 1, pc: 0.45, p: step(i) * (1 + i * 0.02), stag: 0.25 });
      if (T(p).has('lure')) draw(p.x, p.z, 5, 5);
      yield* w(p, 0.075);
    }
    p.free = 0;
    pose(p, bowing(1.1, -0.1), 50);
    yield* w(p, 0.08);
    face(p);
    pose(p, bowing(-0.9, 0.4), 64);
    p.lunge(14);
    stab(p, {
      len: 5,
      wide: 1,
      dmg: 96,
      om: 1,
      heavy: true,
      kb: 10,
      pc: 1.6,
      art: 'lance',
      deep: BLOOD,
      snd: 'fiddle',
      p: 1.6,
    });
    fx.shake(0.3);
    yield* w(p, 0.2);
  },

  /** a string to everybody in the room, and then she plays on them */
  *omSpecial(p) {
    const big = T(p).has('ninth');
    const R = big ? 10 : 7.5;
    const c = col(p, 'special');
    face(p);
    pose(p, bowing(-1, 0), 40);
    audio.play('pizz', { v: 0.6, p: 0.7 });
    const tied = G.enemies
      .filter((e) => alive(e) && !e.ghost && gap(e, p.x, p.z) < R)
      .sort((a, b) => gap(a, p.x, p.z) - gap(b, p.x, p.z))
      .slice(0, big ? 12 : 8);
    for (let i = 0; i < 4; i++) {
      const s = i % 2 ? 1 : -1;
      pose(p, bowing(s, 0.12), 46);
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
    pose(p, bowing(1.3, 0.3), 60);
    audio.play('pizz', { v: 0.8, p: 0.55 });
    fx.shake(0.35);
    for (const e of tied) {
      if (!alive(e)) continue;
      fx.art('pop', e.x, 1.1, e.z, c, 1.2, 0, BLOOD);
      damageEnemy(e, big ? 100 : 78, 'special', { om: 1, heavy: true, kb: 0, pc: 1.2, stag: 0.5 });
      status.dazzle(e, 1.5);
      if (!alive(e) || e.boss || e.def?.fixed) continue;
      const d = Math.min(15, hypot(p.x - e.x, p.z - e.z) * 4) / Math.sqrt(e.def?.mass || 1);
      const a = angOf(p.x - e.x, p.z - e.z);
      e.kx += S(a) * d;
      e.kz += K(a) * d;
    }
    yield* w(p, 0.24);
  },

  *dashAttack(p) {
    held(p, 'tail');
    face(p);
    pose(p, bowing(1.1, 0), 60);
    yield* w(p, 0.03);
    pose(p, bowing(-0.9, 0.4), 64);
    p.lunge(13);
    stab(p, {
      len: 4.4,
      wide: 0.9,
      dmg: 50,
      heavy: true,
      kb: 6,
      pc: 1.2,
      art: 'lance',
      deep: BLOOD,
      snd: 'fiddle',
      p: 1.3,
    });
    plash(p.x + S(p.yaw) * 3, p.z + K(p.yaw) * 3, wet(p, 'attack'), 0.8);
    yield* w(p, 0.2);
  },
};

export default { conch, fiddle };
