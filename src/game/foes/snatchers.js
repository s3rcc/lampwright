// One foe for each realm that seizes a hero until a friend strikes it (seize.js). They only come for several heroes:
// `heads` in their definition, read by plan() in rules.js. Each parts a hero from the others in its own way: it pulls
// from afar, it runs off with them, it drops on them.
import { fx } from '../../render/fx.js';
import { eachHero } from '../combat/space.js';
import { rand, rgb, hypot } from '../../core/utils.js';
import { tr } from '../../lang/index.js';
import { RED, snd, token, done, strike, rush } from './attacks.js';
import { aimAt, approach, dist, move, steer, strafe, turn, wait } from './steering.js';
import { go, wob } from './poses.js';
import { D } from './ordinary.js';
import { carry, grab, squeeze } from './seize.js';

const VINE = rgb(0x8fc25a);

// ================================================================ SUNKEN WOOD
D('bindweed', {
  rank: 2,
  heads: 2,
  from: 2,
  name: tr('foes.bindweed.name'),
  note: tr('foes.bindweed.note'),
  realm: 'wood',
  hp: 150,
  dmg: 12,
  sp: 2.6,
  h: 2.3,
  r: 0.55,
  mass: 1.6,
  cost: 2,
  soul: 0xffd8ea,
  grip: 1.15,

  pose: (r, e) => {
    const sway = Math.sin(e.t * 1.8);
    r.zero();
    r.set('stalk', 0.1 + e.moveAmt * 0.2, 0, sway * 0.08);
    r.set('neck', 0.12, 0, -sway * 0.12);
    r.set('head', 0.1, sway * 0.15, 0);
    r.set('armL', 0, -0.5 + sway * 0.1, -0.35);
    r.set('armR', 0, 0.5 + sway * 0.1, 0.35);
    r.set('foreL', 0, -0.5, 0.5);
    r.set('foreR', 0, 0.5, -0.5);
    if (e.stagger > 0 || e.stun > 0) {
      r.set('stalk', -0.45);
      r.set('head', -0.5);
    } else if (e.pn === 'wind') {
      r.set('stalk', -0.4);
      r.set('neck', -0.2);
      r.set('armL', 0, 0.9, 0.7);
      r.set('armR', 0, -0.9, -0.7);
    } else if (e.pn === 'hit') {
      r.set('stalk', 0.3);
      r.set('neck', 0.1);
      r.set('head', 0.1);
      r.set('armL', 0, -1.45, 0);
      r.set('armR', 0, 1.45, 0);
      r.set('foreL', 0, -0.05, 0);
      r.set('foreR', 0, 0.05, 0);
    } else if (e.pn === 'grip') {
      const pulse = Math.sin(e.t * 6) * 0.06;
      r.set('stalk', 0.15);
      r.set('neck', 0.45);
      r.set('head', 0.3);
      r.set('armL', 0, -0.75 + pulse, 0);
      r.set('armR', 0, 0.75 - pulse, 0);
      r.set('foreL', 0, -1 + pulse, 0);
      r.set('foreR', 0, 1 - pulse, 0);
    }
  },

  *ai(e) {
    if (e.captive) return yield* carry(e, 'grip');
    yield* strafe(e, rand(0.6, 1.3), 5, 8);
    yield* token(e, 5, 8);
    snd(e, 'charge', 0.4, 0.8);
    yield* strike(e, {
      shape: 'line',
      len: 9.5,
      w: 0.6,
      t: 0.95,
      track: 0.7,
      tr: 5,
      rec: 0.15,
      snd: 'throw',
      touch: grab(e, 0.8),
      fn: (s) => {
        const [x, z] = [Math.sin(s.ang), Math.cos(s.ang)];
        fx.beam(s.x, 1, s.z, s.x + x * s.len, 0.8, s.z + z * s.len, 0.12, VINE, 1.2);
        fx.burst({ n: 12, x: s.x + x * s.len, z: s.z + z * s.len, y: 0.6, c: VINE, sp: 5, up: 3 });
      },
    });
    if (e.captive) return yield* carry(e, 'grip');
    yield* wait(e, 0.9);
    done(e);
    yield* strafe(e, rand(0.8, 1.5), 5, 8);
  },

  tick: (e) => {
    squeeze(e);
    const hero = e.captive;
    // the vine that reels them in; once they are close, the arms are enough
    if (hero && dist(e, hero) > 1.7) fx.beam(e.x, 1.1, e.z, hero.x, 1, hero.z, 0.1, VINE, 1);
  },
});

// ================================================================ BRASS NECROPOLIS
D('gaoler', {
  rank: 2,
  heads: 2,
  from: 2,
  name: tr('foes.gaoler.name'),
  note: tr('foes.gaoler.note'),
  realm: 'brass',
  hp: 180,
  dmg: 13,
  sp: 3,
  h: 2.7,
  r: 0.75,
  mass: 2.2,
  cost: 2.2,
  soul: 0xffb060,
  grip: 0,

  pose: (r, e) => {
    const w = e.walk * 1.5;
    const m = e.moveAmt;
    const step = Math.sin(w) * 0.6 * m;
    const open = { wind: 1.9, run: 2.3 }[e.pn] ?? (e.pn === 'grip' ? 0 : 0.15 + Math.sin(e.t * 2) * 0.05);
    r.zero();
    r.pos('body', 0, Math.abs(Math.sin(w)) * 0.09 * m, 0);
    r.set('body', e.pn === 'wind' ? -0.22 : e.pn === 'run' ? 0.2 : 0, 0, Math.sin(w) * 0.07 * m);
    r.set('lFL', step);
    r.set('lBR', step);
    r.set('lFR', -step);
    r.set('lBL', -step);
    r.set('doorL', 0, open, 0);
    r.set('doorR', 0, -open, 0);
    r.set('roof', e.pn === 'wind' ? -0.15 : 0, 0, Math.sin(e.t * 2.4) * 0.03);
    if (e.stagger > 0 || e.stun > 0) {
      r.set('body', -0.3, 0, 0.12);
      r.set('doorL', 0, 1.4, 0);
      r.set('doorR', 0, -1.4, 0);
    }
  },

  *ai(e) {
    if (e.captive) return yield* carry(e, 'grip', 2.1);
    yield* approach(e, 6, 3);
    yield* token(e, 4, 7);
    snd(e, 'gear', 0.6, 0.8);
    yield* rush(e, { t: 0.85, len: 9, v: 15, w: 0.9, run: 'run', rec: 0.2, touch: grab(e, 1) });
    if (e.captive) return yield* carry(e, 'grip', 2.1);
    yield* wait(e, 0.9);
    done(e);
    yield* strafe(e, rand(0.8, 1.5), 4, 7);
  },

  tick: squeeze,
});

// ================================================================ TIDAL ABYSS
const BELL = 1.7; // metres its shadow reaches

D('swallower', {
  rank: 2,
  heads: 2,
  from: 2,
  fly: true,
  name: tr('foes.swallower.name'),
  note: tr('foes.swallower.note'),
  realm: 'abyss',
  hp: 165,
  dmg: 13,
  sp: 3.2,
  h: 2.6,
  r: 0.75,
  mass: 1.5,
  cost: 2.1,
  soul: 0x6affd0,
  grip: 0,

  pose: (r, e) => {
    const f = Math.sin(e.t * 2.4);
    const holds = e.pn === 'grip';
    r.zero();
    r.pos('body', 0, f * 0.1 - (holds ? 0.25 : 0), 0);
    r.set('body', holds ? 0 : 0.12 * e.moveAmt, 0, 0);
    r.sc('body', holds ? 1 + Math.sin(e.t * 7) * 0.05 : e.pn === 'wind' ? 1.15 : 1);
    r.set('lure', Math.sin(e.t * 1.7) * 0.15, 0, f * 0.12);
    wob(r, ['a1', 'a2', 'a3', 'a4'], e.t, holds ? 0.12 : 0.3, 2.4);
    if (e.stagger > 0 || e.stun > 0) r.set('body', -0.5);
  },

  *ai(e) {
    if (e.captive) return yield* carry(e, 'grip', 1.8);
    yield* approach(e, 4, 3);
    yield* token(e, 3.5, 6);
    go(e, 'wind');
    snd(e, 'water', 0.5, 0.7);
    // it hangs over them, then stays where it is for the last moment: that is when to dash
    yield* wait(e, 1.05, (k) => {
      e.hop = Math.sin(Math.min(1, k * 1.6) * 1.57) * 1.7;
      if (k < 0.68) {
        turn(e, 6);
        if (dist(e) > 0.3) move(e, steer(e, aimAt(e)), e.def.sp * 1.9);
      }
      fx.circ(e.x, e.z, BELL, RED, 0.95, k);
    });
    e.hop = 0;
    go(e, 'hit', 40);
    e.rig.squash(0.65, 0.3);
    snd(e, 'slam', 0.6, 0.9);
    fx.boom(e.x, e.z, BELL, rgb(e.def.soul), 0.5);
    const touch = grab(e, 1);
    eachHero((hero) => hypot(hero.x - e.x, hero.z - e.z) < BELL + hero.r * 0.6 && touch(hero));
    if (e.captive) return yield* carry(e, 'grip', 1.8);
    yield* wait(e, 1);
    done(e);
    yield* strafe(e, rand(0.8, 1.6), 4, 7);
  },

  tick: squeeze,
});
