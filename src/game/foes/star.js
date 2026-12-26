// What the star sends against the ferry that wants to free it (run/laststand.js). They are foes only in that they can be
// struck: they do not walk, do not think of heroes, and give nothing. The models are in models/voyage.js.
import { fx } from '../../render/fx.js';
import { FLOW } from '../../render/flow.js';
import { hypot, angOf, rgb, TAU } from '../../core/utils.js';
import { C } from '../combat/colors.js';
import { hurtHero, killEnemy } from '../combat/blows.js';
import { eachHero } from '../combat/space.js';
import { berth, hurtHull } from '../run/ferry.js';
import { RED, dmgOf, snd } from './attacks.js';
import { DEF } from './registry.js';
import { tr } from '../../lang/index.js';

const HEAVY = { cost: 0, sp: 0, fixed: true, free: true, fly: true, mass: 99, soul: 0xffd880 };
const DEEP = rgb(0x7a1030);

const GATHER = 8; // seconds a stone hangs in the air
const FLIGHT = 17; // metres a second
const SMASH = 2.4;
const LOAD = 1.6; // seconds before a spire begins to burn
const BURN = 0.5; // and between two of its bites

const toFerry = (e) => ({ far: hypot(berth().x - e.x, berth().z - e.z), ang: angOf(berth().x - e.x, berth().z - e.z) });

DEF.starstone = {
  ...HEAVY,
  name: tr('voyage.foes.starstone'),
  hp: 62,
  dmg: 18,
  r: 0.75,
  h: 1.5,

  init(e) {
    e.unstop = true;
  },

  pose(r, e) {
    r.set('body', e.t * 1.1, e.t * 1.7, 0);
  },

  tick(e) {
    e.hop = 1.1 + Math.sin(e.t * 2) * 0.15;
  },

  *ai(e) {
    for (let k = 0; k < GATHER; k += e.dt) {
      const { far, ang } = toFerry(e);
      fx.line(e.x, e.z, ang, far, 0.3 + (k / GATHER) * 0.5, RED, 0.7, k / GATHER);
      fx.glow(e.x, 1.7, e.z, 0.9 + (k / GATHER) * 0.8, C.gold, 0.7);
      yield;
    }
    snd(e, 'dash', 0.8, 0.7);
    const { far, ang } = toFerry(e);
    for (let d = 0; d < far - 1.2; d += FLIGHT * e.dt) {
      e.x += Math.sin(ang) * FLIGHT * e.dt;
      e.z += Math.cos(ang) * FLIGHT * e.dt;
      fx.burst({ n: 1, x: e.x, z: e.z, y: 1.4, c: C.gold, sp: 1, up: 1, life: 0.4 });
      yield;
    }
    fx.boom(e.x, e.z, SMASH, RED, 0.9);
    fx.shake(0.4);
    snd(e, 'boom', 0.8, 0.8);
    hurtHull(dmgOf(e));
    eachHero((hero) => !hero.planks && hypot(hero.x - e.x, hero.z - e.z) < SMASH && hurtHero(hero, dmgOf(e), e));
    killEnemy(e, 'star');
  },
};

DEF.starspire = {
  ...HEAVY,
  name: tr('voyage.foes.starspire'),
  hp: 110,
  dmg: 3,
  r: 0.7,
  h: 3,

  init(e) {
    e.unstop = true;
    e.yaw = Math.abs(e.x * 7 + e.z * 3) % TAU;
  },

  pose(r, e) {
    r.set('body', 0, 0, e.flash * 0.12);
  },

  /** a beam that only planks feel, until the spire is struck down */
  *ai(e) {
    for (let k = 0; k < LOAD; k += e.dt) {
      const { far, ang } = toFerry(e);
      fx.line(e.x, e.z, ang, far, 0.35, RED, 0.8, k / LOAD);
      fx.glow(e.x, 3, e.z, 0.6 + (k / LOAD) * 1.2, RED, 1);
      yield;
    }
    let due = 0;
    for (;;) {
      const at = berth();
      fx.ray(FLOW.light, e.x, 3, e.z, at.x, 0.9, at.z, 0.32, RED, DEEP, 1);
      due -= e.dt;
      if (due <= 0) {
        due = BURN;
        hurtHull(dmgOf(e));
        snd(e, 'beam', 0.18, 1.4);
        fx.burst({ n: 3, x: at.x, z: at.z, y: 0.8, c: RED, sp: 3, up: 3, life: 0.4 });
      }
      yield;
    }
  },
};
