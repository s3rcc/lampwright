// The arms that hung on the One-Armed Saint. Far stronger than a hero's own weapon, and each of them breaks: `most` is
// how many blows are in it, `costs` how many of them an Attack and a Special take.
// Their moves are written like a hero's (heroes/<id>.js), and count as the hero's Attack and Special for every gift.
import { G, later } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { TAU, angOf, rgb } from '../../core/utils.js';
import { FLOW } from '../../render/flow.js';
import { fx } from '../../render/fx.js';
import { damageEnemy, hitCircle, hitLine } from '../combat/blows.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachIn, gap, nearest } from '../combat/space.js';
import { status } from '../combat/status.js';
import { DEEP, cord, flash, hands, puffs } from '../heroes/forms/ink.js';
import { bolt, both, chain, draw, face, front, pose, stun, swing, w } from '../kit.js';
import { tr } from '../../lang/index.js';

const S = Math.sin;
const K = Math.cos;
const EARTH = [0.4, 0.34, 0.32];
const BRASS_DEEP = [0.22, 0.1, 0.02];

/** foes further down have more life, so what is hung on the Saint down there strikes harder. realm: 0 to 2 */
export const might = (realm = G.run?.realm) => 1 + (realm || 0) * 0.35;

/** a weapon has a colour of its own, until a gift gives the Attack or the Special another */
export const tint = (p, src) => p.slotCol[src] || p.spare.def.c;

const ahead = (p, d) => ({ x: p.x + S(p.yaw) * d, z: p.z + K(p.yaw) * d });

// ------------------------------------------------------------ the Noon Lance
const beam = (p, L, wide, dmg, src, c, d) => {
  const a = ahead(p, 1.6);
  const b = ahead(p, L);
  fx.flare(FLOW.light, a.x, 1.15, a.z, b.x, 1.1, b.z, wide, c, DEEP.gate, d);
  return hitLine(p.x, p.z, p.yaw, L, wide, dmg * might(), src, { heavy: true, kb: 7, pc: 1.2, snd: 'hitH' });
};

const lance = {
  range: 8.5,

  *attack(p, n) {
    face(p);
    pose(p, both(-0.55, -0.7, 0.3, 0.05), 28);
    yield* w(p, 0.17);
    p.lunge(5);
    pose(p, both(0.35, -1.5, 0.15, 0.4), 52);
    const c = tint(p, 'attack');
    const L = 9.5 * (1 + p.st.reach);
    const at = ahead(p, 1.4);
    audio.play('beam', { v: 0.6, p: 1.15 + (n % 3) * 0.06 });
    audio.play('swing2', { v: 0.5, p: 0.8 });
    fx.art('lance', at.x, 1.1, at.z, c, 5, p.yaw, DEEP.gate);
    beam(p, L, 0.75, 105, 'attack', c, 0.3);
    flash(at.x, at.z, c, 3);
    fx.shake(0.18);
    yield* w(p, 0.25);
  },

  /** it stands still at noon, and whoever holds the lance turns */
  *special(p) {
    face(p);
    pose(p, both(0, -1.45, 0.1, 0.3), 40);
    yield* w(p, 0.14);
    const c = tint(p, 'special');
    audio.play('beam', { v: 0.9, p: 0.8 });
    let t = 0;
    let next = 0;
    while (t < 0.95) {
      t += G.dt;
      next -= G.dt;
      p.yaw = p.aim;
      p.free = 0.5;
      const a = ahead(p, 1.7);
      const b = ahead(p, 11);
      fx.ray(FLOW.light, a.x, 1.15, a.z, b.x, 1.1, b.z, 0.95, c, DEEP.gate, Math.min(1, t * 9, (0.95 - t) * 7));
      fx.lamp(b.x, 1.5, b.z, c, 7, 2);
      if (next <= 0) {
        next = 0.12;
        fx.shake(0.12);
        hitLine(p.x, p.z, p.yaw, 11, 1.1, 36 * might(), 'special', { soft: true, kb: 3, pc: 0.4, stag: 0.25 });
      }
      yield;
    }
    yield* w(p, 0.12);
  },
};

// ------------------------------------------------------------ the Passing Bell
const maul = {
  range: 3.2,

  *attack(p, n) {
    face(p);
    pose(p, n % 2 ? both(1.1, -1.6, 1.3, 0.05) : both(-0.35, -2.9, 0.9, -0.2), 20);
    yield* w(p, 0.24);
    p.lunge(8);
    pose(p, both(0.1, -0.85, 1.25, 0.75), 52);
    yield* w(p, 0.05);
    const c = tint(p, 'attack');
    const { x, z } = ahead(p, 2.1);
    const r = 3 * (1 + p.st.reach);
    audio.play('slam', { v: 0.8, p: 0.9 });
    audio.play('bell', { v: 0.55, p: n % 2 ? 1.1 : 0.9 });
    fx.art('quake', x, 0, z, EARTH, r, p.yaw, BRASS_DEEP);
    fx.art('toll', x, 0.1, z, c, r + 0.8, 0, BRASS_DEEP);
    flash(x, z, c, 4);
    fx.shake(0.4);
    hitCircle(x, z, r, 135 * might(), 'attack', { heavy: true, kb: 15, pc: 1.5, stag: 0.7 });
    yield* w(p, 0.3);
  },

  /** rung for the dead; the living stand still for it too */
  *special(p) {
    pose(p, both(0, -2.7, 0.4, -0.25), 26);
    yield* w(p, 0.22);
    pose(p, both(0, -0.7, 1.2, 0.5), 50);
    const c = tint(p, 'special');
    const { x, z } = p;
    audio.play('bell', { v: 1, p: 0.6 });
    audio.play('slam', { v: 0.7, p: 0.7 });
    fx.shake(0.6);
    for (let i = 0; i < 3; i++) {
      later(i * 0.16, () => {
        fx.ripple(FLOW.shock, x, z, 0.8, 7.4, 0.55, c, BRASS_DEEP, 0.5);
        fx.art('toll', x, 0.1 + i * 0.2, z, c, 3.4 + i * 1.6, 0, BRASS_DEEP);
      });
    }
    hitCircle(x, z, 7, 95 * might(), 'special', { heavy: true, kb: 10, pc: 1.5 });
    eachIn(x, z, 7, (e) => stun(e, 2.2));
    yield* w(p, 0.34);
  },
};

// ------------------------------------------------------------ the Storm Distaff
const spindle = {
  range: 6.5,

  *attack(p, n) {
    face(p);
    pose(p, both(n % 2 ? 0.5 : -0.5, -1.9, 0.6, 0), 30);
    yield* w(p, 0.13);
    pose(p, both(n % 2 ? -0.3 : 0.3, -1.35, 0.5, 0.3), 50);
    const c = tint(p, 'attack');
    const { x, z } = ahead(p, 2);
    fx.art('volt', x, 0.6, z, c, 1.7, p.yaw, DEEP.storm);
    flash(x, z, c, 3);
    audio.play('zap', { v: 0.6, p: 0.9 });
    const found = chain(p, x, z, 7, 74 * might(), { range: 6.5, deep: DEEP.storm, c, pc: 0.5, kb: 4 });
    if (!found) {
      const far = ahead(p, 6);
      fx.bolt(x, 1.2, z, far.x, 0.4, far.z, c, 0.2, 0.5);
    }
    yield* w(p, 0.24);
  },

  /** a cloud is let off the reel, and it stays where it is put */
  *special(p) {
    face(p);
    pose(p, both(0.2, -2.9, 0.2, -0.2), 26);
    yield* w(p, 0.2);
    pose(p, both(0, -1.3, 0.6, 0.35), 46);
    const c = tint(p, 'special');
    const o = p.aimPoint(9);
    const r = 3.8 * (1 + p.st.reach);
    audio.play('zap', { v: 0.8, p: 0.6 });
    zone({
      x: o.x,
      z: o.z,
      r,
      own: 0,
      dur: 3.4,
      every: 0.38,

      draw: (q, k, a) => {
        fx.show('storm', q.x, 0.1, q.z, c, r, 0, q.t, a, DEEP.storm);
        fx.pool(q.x, q.z, r * 1.2, c, 0.4 * a);
      },

      tick: (q) => {
        const e = nearest(q.x, q.z, r);
        const x = e?.x ?? q.x;
        const z = e?.z ?? q.z;
        fx.bolt(x, 6, z, x, 0.3, z, c, 0.2, 0.6);
        audio.play('zap', { x, z, v: 0.35, gap: 0.05 });
        hitCircle(q.x, q.z, r, 40 * might(), 'special', { soft: true, kb: 0, pc: 0.4, stag: 0.3 });
      },
    });
    yield* w(p, 0.22);
  },
};

// ------------------------------------------------------------ the Drowned Anchor
const anchor = {
  range: 7,

  /** out on its chain, and home again with whoever it has caught */
  *attack(p) {
    face(p);
    pose(p, both(-1.1, -1.6, 0.8, 0), 24);
    yield* w(p, 0.18);
    const c = tint(p, 'attack');
    p.lunge(4);
    audio.play('swing2', { v: 0.6, p: 0.6 });
    const thrown = both(0.5, -1.45, 0.3, 0.35);
    pose(
      p,
      (r) => {
        thrown(r);
        r.sc('wR', 0.05);
      },
      46,
    );
    const q = bolt(p, {
      c,
      sp: 27,
      dmg: 88 * might(),
      r: 1.1,
      size: 0.9,
      style: 'none',
      pierce: 99,
      life: 1.3,
      ret: 0.3,
      acc: -20,
      kb: 0,
      pc: 0.9,
      soft: false,

      draw: (o) => {
        cord('chain', p, o, c, DEEP.sea, 1);
        fx.show('iron', o.x, o.y, o.z, c, 1.9, o.t > 0.3 ? o.ang + Math.PI : o.ang, o.t, 1, DEEP.sea);
      },

      onHit: (e) => {
        fx.art('blow', e.x, 1, e.z, c, 1.8, p.yaw, DEEP.sea);
      },
    });
    let t = 0;
    while (t < 1.2 && G.proj.includes(q)) {
      t += G.dt;
      if (q.t > 0.3) draw(q.x, q.z, 2.4, 95 * G.dt);
      yield;
    }
    audio.play('block', { v: 0.5, p: 0.6 });
    yield* w(p, 0.1);
  },

  /** round and round, the way a tide takes things */
  *special(p) {
    const c = tint(p, 'special');
    pose(p, both(0.2, -1.5, 0.35, 0.1), 40);
    yield* w(p, 0.12);
    const r = 4.1 * (1 + p.st.reach);
    let t = 0;
    let next = 0;
    while (t < 1.05) {
      t += G.dt;
      next -= G.dt;
      p.spin += G.dt * 17;
      p.free = 0.6;
      draw(p.x, p.z, 6.5, 26 * G.dt);
      if (next <= 0) {
        next = 0.19;
        audio.play('swing1', { v: 0.5, p: 0.6 });
        fx.art('tideround', p.x, 0.9, p.z, c, r, p.spin, DEEP.sea, 0, 0, p);
        hitCircle(p.x, p.z, r, 42 * might(), 'special', { kb: 0, pc: 0.5, soft: true, stag: 0.3 });
      }
      yield;
    }
    p.spin = 0;
    audio.play('slam', { v: 0.8 });
    fx.art('quake', p.x, 0, p.z, EARTH, r, 0, DEEP.sea);
    fx.shake(0.45);
    hitCircle(p.x, p.z, r, 90 * might(), 'special', { heavy: true, kb: 17, pc: 1 });
    yield* w(p, 0.2);
  },
};

// ------------------------------------------------------------ Midwinter
const cold = (x, z, r, n) => eachIn(x, z, r, (e) => status.chill(e, n));

const scythe = {
  range: 3.9,

  *attack(p, n) {
    face(p);
    const side = n % 2 ? -1 : 1;
    pose(p, both(-1.3 * side, -1.3, 0.5, 0.1), 24);
    yield* w(p, 0.19);
    p.lunge(7);
    pose(p, both(1.3 * side, -1.2, 0.5, 0.3), 48);
    const c = tint(p, 'attack');
    swing(p, {
      c,
      dmg: 98 * might(),
      arc: 3.7,
      r: 4.3,
      dir: side,
      kb: 9,
      heavy: true,
      pc: 1.3,
      snd: 'heavy',
      hs: 'hitH',
      v: 0.7,
      art: 'reap',
      deep: DEEP.ice,
    });
    const at = ahead(p, 2);
    audio.play('ice', { v: 0.35, p: 1.2 });
    fx.art('frost', at.x, 0, at.z, c, 2.2, 0, DEEP.ice);
    cold(at.x, at.z, 3.4, 4);
    yield* w(p, 0.26);
  },

  /** three rings of ice, each further out */
  *special(p) {
    pose(p, both(0, -2.8, 0.5, -0.2), 26);
    yield* w(p, 0.2);
    pose(p, both(0, -0.8, 1.2, 0.6), 50);
    const c = tint(p, 'special');
    const { x, z } = p;
    fx.shake(0.4);
    for (const [i, r] of [2.3, 4.2, 6].entries()) {
      later(i * 0.13, () => {
        audio.play('ice', { x, z, v: 0.7, p: 1.1 - i * 0.12 });
        fx.wave(x, z, r + 0.8, c, 0.3);
        for (let k = 0; k < 5 + i * 3; k++) {
          const a = (k / (5 + i * 3)) * TAU + i * 0.4;
          fx.art('icespike', x + S(a) * (r - 0.6), 0, z + K(a) * (r - 0.6), c, 1.3, 0, DEEP.ice, k % 2);
        }
        hitCircle(x, z, r, 46 * might(), 'special', { heavy: true, kb: 5, pc: 0.8, stag: 0.4 });
        cold(x, z, r, 8);
      });
    }
    yield* w(p, 0.36);
  },
};

// ------------------------------------------------------------ the Undertaker
const shell = (x, z, delay, dmg, r, src, c, from) =>
  hazard({
    x,
    z,
    r,
    delay,
    own: 0,
    c,
    draw: (o, k) => {
      const h = 7 * k * (1 - k) * 2 + 0.6;
      const at = from.x + (x - from.x) * k;
      const to = from.z + (z - from.z) * k;
      fx.show('cask', at, h, to, c, 0.6, 0, o.t, 1, DEEP.gate);
      fx.lamp(at, h, to, c, 5, 1.4);
    },
    fn: () => {
      fx.boom(x, z, r, c, 0.8);
      fx.scorch(x, z, r * 0.7);
      fx.shake(0.28);
      audio.play('boom', { x, z, v: 0.6, p: 0.9 });
      hitCircle(x, z, r, dmg, src, { heavy: true, kb: 13, pc: 1.2, stag: 0.5 });
    },
  });

const mortar = {
  range: 9,

  *attack(p) {
    face(p);
    const aimed = both(0.1, -1.35, -0.15, 0.1, 0.1);
    pose(p, aimed, 34);
    yield* w(p, 0.17);
    const c = tint(p, 'attack');
    const at = ahead(p, 1.5);
    p.lunge(-8);
    p.rig.squash(0.86);
    fx.art('shove', at.x, 0.9, at.z, c, 2.6, p.yaw, DEEP.gate);
    flash(at.x, at.z, c, 4);
    fx.shake(0.3);
    audio.play('boom', { v: 0.45, p: 1.5 });
    bolt(p, {
      c,
      sp: 21,
      dmg: 128 * might(),
      r: 0.55,
      boom: 3 * (1 + p.st.reach),
      life: 0.75,
      kb: 13,
      pc: 1.4,
      size: 0.5,
      style: 'none',
      lit: 1,
      draw: (q) => fx.show('cask', q.x, q.y, q.z, c, 0.7, 0, q.t, 1, DEEP.gate),
    });
    yield* w(p, 0.36);
  },

  /** everything it was ever loaded with */
  *special(p) {
    face(p);
    pose(p, both(0, -2.2, -0.2, -0.25), 30);
    yield* w(p, 0.18);
    const c = tint(p, 'special');
    const o = p.aimPoint(10);
    const from = ahead(p, 1);
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * TAU;
      const d = i ? 2.7 : 0;
      audio.play('boom', { v: 0.3, p: 1.7 });
      p.rig.squash(0.9);
      shell(o.x + S(a) * d, o.z + K(a) * d, 0.5 + i * 0.02, 78 * might(), 2.4, 'special', c, from);
      yield* w(p, 0.06);
    }
    yield* w(p, 0.16);
  },
};

// ------------------------------------------------------------ the Broken Wheel
const FLAME = [0.34, 0.05, 0.01];

/** a wheel of fire that has got loose: from one foe to the next, and never twice in a row at the same.
 *  o: x, z, ang, dmg, src, hops, c, r (how far it looks for the next) */
const roll = (o) => {
  let { ang, hops } = o;
  let last = null;
  zone({
    x: o.x,
    z: o.z,
    r: 0.1,
    own: 0,
    dur: 2.8,
    every: 99,
    tick: () => {},

    move: (q, dt) => {
      const next = nearest(q.x, q.z, last ? o.r : 4, last && new Set([last]));
      if (next) ang = angOf(next.x - q.x, next.z - q.z);
      else if (last) q.dur = Math.min(q.dur, q.t + 0.22); // nobody left to roll to
      q.x += S(ang) * 16 * dt;
      q.z += K(ang) * 16 * dt;
      if (!G.arena.free(q.x, q.z, 0.2)) q.kill = true;
      if (!next || gap(next, q.x, q.z) > 0.6) return;
      last = next;
      fx.art('blaze', next.x, 0, next.z, o.c, 1.1, 0, FLAME, hops % 2, 0.5);
      flash(next.x, next.z, o.c, 2.6);
      audio.play('hitH', { x: next.x, z: next.z, v: 0.4, p: 1.1 + hops * 0.05 });
      damageEnemy(next, o.dmg, o.src, { heavy: true, kb: 7, pc: 1, stag: 0.35, ox: q.x - S(ang), oz: q.z - K(ang) });
      status.burn(next, 30 * might());
      if (--hops <= 0) q.kill = true;
    },

    draw: (q, k, a) => {
      fx.show('cog', q.x, 0.75, q.z, o.c, 1.05, 0, q.t * 2.4, a, FLAME);
      fx.show('disc', q.x, 0.1, q.z, o.c, 1.2, q.t * 9, q.t, a * 0.7, FLAME);
      fx.lamp(q.x, 0.9, q.z, o.c, 6, 1.4 * a);
      if (Math.random() < 0.6)
        fx.burst({ n: 1, x: q.x, z: q.z, y: 0.3, c: o.c, sp: 1, up: 2.5, grav: -1, life: 0.45, size: 0.13 });
    },

    end: (q) => fx.wave(q.x, q.z, 1.4, o.c, 0.25),
  });
};

const wheel = {
  range: 7.5,

  *attack(p, n) {
    face(p);
    const side = n % 2 ? -1 : 1;
    pose(p, both(-1.2 * side, -1.5, 0.6, 0.05), 24);
    yield* w(p, 0.17);
    p.lunge(5);
    pose(p, both(0.9 * side, -1.25, 0.6, 0.35), 50);
    const c = tint(p, 'attack');
    swing(p, {
      c,
      dmg: 58 * might(),
      arc: 2.6,
      r: 3.2,
      dir: side,
      kb: 6,
      heavy: true,
      pc: 0.8,
      art: 'reap',
      deep: FLAME,
    });
    audio.play('fire', { v: 0.5, p: 1.1 });
    const at = ahead(p, 1.3);
    roll({ ...at, ang: p.yaw, dmg: 66 * might(), src: 'attack', hops: 4, c, r: 7 * (1 + p.st.reach) });
    yield* w(p, 0.27);
  },

  /** three of them round whoever let them go */
  *special(p) {
    pose(p, both(0, -2.8, 0.4, -0.25), 26);
    yield* w(p, 0.2);
    pose(p, both(0, -0.9, 1.1, 0.5), 50);
    const c = tint(p, 'special');
    const r = 2.9 * (1 + p.st.reach);
    const place = (q, i) => {
      const a = q.t * 5.2 + (i / 3) * TAU;
      const d = r * Math.min(1, q.t * 3);
      return { x: q.x + S(a) * d, z: q.z + K(a) * d };
    };
    audio.play('fire', { v: 0.8, p: 0.7 });
    fx.shake(0.3);
    fx.wave(p.x, p.z, r + 1, c, 0.4);
    zone({
      x: p.x,
      z: p.z,
      r: r + 1,
      own: 0,
      dur: 3.6,
      every: 0.2,

      move: (q) => {
        q.x = p.x;
        q.z = p.z;
        if (p.dead) q.kill = true;
      },

      draw: (q, k, a) => {
        for (let i = 0; i < 3; i++) {
          const o = place(q, i);
          fx.show('cog', o.x, 0.8, o.z, c, 1.15, 0, q.t * 2 + i * 0.13, a, FLAME);
          fx.lamp(o.x, 0.9, o.z, c, 5, a);
        }
        fx.show('gale', q.x, 0.08, q.z, c, r + 0.4, 0, q.t, a * 0.55, FLAME);
      },

      tick: (q) => {
        for (let i = 0; i < 3; i++) {
          const o = place(q, i);
          hitCircle(o.x, o.z, 1.35, 34 * might(), 'special', { kb: 5, pc: 0.4, soft: true, stag: 0.2 });
          eachIn(o.x, o.z, 1.35, (e) => status.burn(e, 10 * might()));
        }
      },
    });
    yield* w(p, 0.28);
  },
};

// ------------------------------------------------------------ the Little Organ
const NOTES = [1, 1.25, 1.5, 1.88, 2.25];

/** from the hip, like the other gun. k: how much of the last note is still in it */
const played = (k) => both(0.1, -1.3 + k * 0.25, -0.15, 0.1 - k * 0.2, 0.1);

const organ = {
  range: 9,

  /** five notes, one pipe each */
  *attack(p) {
    face(p);
    pose(p, played(0), 34);
    yield* w(p, 0.14);
    const c = tint(p, 'attack');
    p.lunge(-4);
    pose(p, played(1), 50);
    p.free = 0.4;
    for (let i = 0; i < 5; i++) {
      const off = (i - 2) * 0.13;
      const at = ahead(p, 1.5);
      audio.play('bell', { v: 0.3, p: NOTES[i] });
      fx.art('shove', at.x, 1, at.z, c, 1.4, p.yaw + off, DEEP.plum);
      bolt(p, {
        c,
        off,
        sp: 25,
        dmg: 40 * might(),
        r: 0.5,
        size: 0.4,
        style: 'none',
        pierce: 2,
        life: 0.42 * (1 + p.st.reach),
        kb: 5,
        pc: 0.5,
        lit: 1,
        draw: (q) => fx.show('shard', q.x, 1.1, q.z, c, 1.5, q.ang, q.t, 1, DEEP.plum),
      });
      yield* w(p, 0.035);
    }
    yield* w(p, 0.2);
  },

  /** a chord that can be seen coming: three walls of it, one behind the other */
  *special(p) {
    face(p);
    pose(p, both(0, -1.7, -0.3, -0.25, 0.1), 28);
    audio.play('charge', { v: 0.4, p: 1.2 });
    yield* w(p, 0.24);
    const c = tint(p, 'special');
    const half = 2.7 * (1 + p.st.reach);
    for (let i = 0; i < 3; i++) {
      pose(p, played(1), 60);
      p.rig.squash(0.88);
      p.lunge(-5);
      const at = ahead(p, 1.4);
      audio.play('bell', { v: 0.8, p: [0.5, 0.63, 0.75][i] });
      audio.play('beam', { v: 0.35, p: 0.6 + i * 0.1 });
      fx.shake(0.25);
      flash(at.x, at.z, c, 4);
      front(at.x, at.z, {
        a: p.yaw,
        half,
        L: 11,
        v: 15,
        dmg: 78 * might(),
        kb: 9,
        draw: (q, k, a) => {
          fx.show('crest', q.x, 0.9, q.z, c, half, p.yaw, q.t, a, DEEP.plum);
          fx.lamp(q.x, 1.2, q.z, c, 7, 1.2 * a);
        },
      });
      yield* w(p, 0.17);
    }
    yield* w(p, 0.18);
  },
};

// ------------------------------------------------------------ the Green Censer
/** smoke that stays: who stands in it chokes, sees little, and falls over a moment later */
const smoulder = (p, o) =>
  zone({
    x: o.x,
    z: o.z,
    r: o.r,
    own: 0,
    dur: o.dur,
    every: 0.4,

    draw: (q, k, a) => {
      fx.show('pit', q.x, 0.05, q.z, o.c, o.r, 0, q.t, a * 0.8, DEEP.venom);
      fx.pool(q.x, q.z, o.r * 1.2, o.c, 0.3 * a);
      if (Math.random() < o.r * 0.02) puffs(q.x, q.z, o.r, 1, o.c, DEEP.venom, 1 + o.r * 0.14);
    },

    tick: (q) => {
      hitCircle(q.x, q.z, o.r, o.dmg * might(), o.src, { soft: true, kb: 0, pc: 0.3, stag: 0.15 });
      eachIn(q.x, q.z, o.r, (e) => {
        status.dazzle(e, 1);
        status.hex(e, o.dmg * 0.6 * might());
      });
    },
  });

const censer = {
  range: 3.8,

  *attack(p, n) {
    face(p);
    const side = n % 2 ? -1 : 1;
    pose(p, both(-1.4 * side, -1.45, 0.5, 0.05), 24);
    yield* w(p, 0.18);
    p.lunge(6);
    pose(p, both(1.4 * side, -1.3, 0.5, 0.25), 46);
    const c = tint(p, 'attack');
    swing(p, {
      c,
      dmg: 84 * might(),
      arc: 3.9,
      r: 4.1,
      dir: side,
      kb: 8,
      heavy: true,
      pc: 1,
      snd: 'swing2',
      v: 0.6,
      p: 0.7,
      art: 'reap',
      deep: DEEP.venom,
    });
    audio.play('gear', { v: 0.3, p: 1.5 });
    const at = ahead(p, 2.3);
    puffs(at.x, at.z, 1.8, 3, c, DEEP.venom, 1);
    smoulder(p, { ...at, r: 1.9, dur: 1.9, dmg: 18, src: 'attack', c });
    yield* w(p, 0.25);
  },

  /** the lid comes off */
  *special(p) {
    face(p);
    pose(p, both(0.3, -2.8, 0.3, -0.2), 26);
    yield* w(p, 0.22);
    pose(p, both(0, -1.2, 0.8, 0.4), 48);
    const c = tint(p, 'special');
    const o = p.aimPoint(9);
    const r = 4 * (1 + p.st.reach);
    audio.play('fire', { x: o.x, z: o.z, v: 0.6, p: 0.6 });
    audio.play('boom', { x: o.x, z: o.z, v: 0.4, p: 1.3 });
    fx.wave(o.x, o.z, r + 0.5, c, 0.4);
    puffs(o.x, o.z, r, 7, c, DEEP.venom, 1.5);
    hitCircle(o.x, o.z, r, 70 * might(), 'special', { heavy: true, kb: 3, pc: 1, stag: 0.5 });
    smoulder(p, { ...o, r, dur: 4.4, dmg: 30, src: 'special', c });
    yield* w(p, 0.26);
  },
};

// ------------------------------------------------------------ the Black Gospel
const GRAVE = [0.07, 0.05, 0.03];

const gospel = {
  range: 9,

  /** three pages, and each knows for whom it is */
  *attack(p, n) {
    face(p);
    pose(p, both(n % 2 ? 0.4 : -0.4, -1.9, 0.3, -0.05), 28);
    yield* w(p, 0.15);
    pose(p, both(n % 2 ? -0.2 : 0.2, -1.4, 0.3, 0.25), 50);
    const c = tint(p, 'attack');
    const at = ahead(p, 1.4);
    audio.play('deal', { v: 0.7, p: 1 + (n % 3) * 0.08 });
    audio.play('hex', { v: 0.25, p: 1.6 });
    flash(at.x, at.z, c, 2.6);
    for (let i = -1; i <= 1; i++) {
      bolt(p, {
        c,
        off: i * 0.42,
        sp: 15,
        dmg: 60 * might(),
        r: 0.55,
        size: 0.4,
        style: 'none',
        home: 7,
        life: 1.1 * (1 + p.st.reach),
        kb: 5,
        pc: 0.8,
        lit: 1,
        draw: (q) => {
          fx.show('wisp', q.x, 1.1, q.z, c, 0.72, q.ang, q.t, 0.75, GRAVE);
          fx.show(
            'page',
            q.x,
            0.9 + S(q.t * 9 + i) * 0.12,
            q.z,
            c,
            0.62,
            0,
            (q.t * 1.6 + i * 0.3 + 0.3) % 0.9,
            1,
            GRAVE,
          );
        },
        onHit: (e) => status.mark(e, 3),
      });
    }
    yield* w(p, 0.24);
  },

  /** the names of six are read out, and the ground knows them */
  *special(p) {
    face(p);
    pose(p, both(0, -2.5, 0.2, -0.3), 24);
    audio.play('deal', { v: 0.8, p: 0.7 });
    audio.play('hex', { v: 0.6, p: 0.8 });
    const c = tint(p, 'special');
    fx.rune(p.x, p.z, 2.4, c, 0.9, 1, 2);
    yield* w(p, 0.28);
    pose(p, both(0, -1, 0.9, 0.45), 50);
    const read = new Set();
    for (let i = 0; i < 6; i++) {
      const foe = nearest(p.x, p.z, 11 * (1 + p.st.reach), read);
      if (!foe) break;
      read.add(foe);
      later(i * 0.07, () => foe.dead || bury(foe.x, foe.z, c, i, foe));
    }
    if (!read.size) {
      const o = ahead(p, 3);
      bury(o.x, o.z, c, 0);
    }
    yield* w(p, 0.36);
  },
};

/** a stone out of the floor for the one who was named, and hands round it that hold whoever stands there */
function bury(x, z, c, i, named) {
  audio.play('slam', { x, z, v: 0.45, p: 1 + i * 0.05 });
  audio.play('bell', { x, z, v: 0.3, p: 0.6, gap: 0.05 });
  fx.art('tomb', x, 0, z, c, 2, 0, GRAVE, i % 2);
  hands(x, z, 1.7, c, GRAVE);
  fx.shaft(x, 0.1, z, 1.2, 6, c, 0.9);
  fx.shake(0.16);
  hitCircle(x, z, 1.7, 26 * might(), 'special', { soft: true, kb: 0, pc: 0.4 });
  if (named) damageEnemy(named, 165 * might(), 'special', { heavy: true, kb: 0, pc: 1.6 });
  eachIn(x, z, 1.7, (e) => {
    stun(e, 1.6);
    status.mark(e, 5);
  });
}

// ------------------------------------------------------------ what they are
const votive = (id, icon, c, most, moves) => ({
  id,
  icon,
  c: rgb(c),
  most,
  costs: { attack: 1, special: 3 },
  moves,
  name: tr(`spare.${id}.name`),
  d: tr(`spare.${id}.d`),
});

export const VOTIVES = [
  votive('lance', 'noon', 0xffd66a, 28, lance),
  votive('maul', 'passing', 0xffa850, 24, maul),
  votive('spindle', 'distaff', 0xffe14a, 32, spindle),
  votive('anchor', 'anchor', 0x5fc8ff, 24, anchor),
  votive('scythe', 'winter', 0x9aecff, 28, scythe),
  votive('mortar', 'mortar', 0xff8a3a, 21, mortar),
  votive('wheel', 'wheel', 0xff7a22, 28, wheel),
  votive('organ', 'organ', 0xb98aff, 24, organ),
  votive('censer', 'censer', 0x9ae06a, 28, censer),
  votive('gospel', 'gospel', 0xf0dca0, 32, gospel),
];
