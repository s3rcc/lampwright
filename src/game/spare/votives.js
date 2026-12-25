// The arms that hung on the One-Armed Saint. Far stronger than a hero's own weapon, and each of them breaks: `most` is
// how many blows are in it, `costs` how many of them an Attack and a Special take.
// Their moves are written like a hero's (heroes/<id>.js), and count as the hero's Attack and Special for every gift.
import { G, later } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { TAU, rgb } from '../../core/utils.js';
import { FLOW } from '../../render/flow.js';
import { fx } from '../../render/fx.js';
import { hitCircle, hitLine } from '../combat/blows.js';
import { hazard, zone } from '../combat/hazards.js';
import { eachIn, nearest } from '../combat/space.js';
import { status } from '../combat/status.js';
import { DEEP, cord, flash } from '../heroes/forms/ink.js';
import { bolt, both, chain, draw, face, pose, stun, swing, w } from '../kit.js';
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
  votive('lance', 'noon', 0xffd66a, 16, lance),
  votive('maul', 'passing', 0xffa850, 14, maul),
  votive('spindle', 'distaff', 0xffe14a, 18, spindle),
  votive('anchor', 'anchor', 0x5fc8ff, 14, anchor),
  votive('scythe', 'winter', 0x9aecff, 16, scythe),
  votive('mortar', 'mortar', 0xff8a3a, 12, mortar),
];
