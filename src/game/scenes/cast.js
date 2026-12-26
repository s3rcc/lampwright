// The heroes of a scene are doubles. The real ones stay where they are, unseen, so that a scene can put its people
// anywhere and nothing in the run, or on a friend's machine, notices.
import { G } from '../../core/state.js';
import { angDiff, clamp, damp, hypot } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { Rig } from '../../render/rig.js';
import { FOLK } from '../../models/folk.js';
import { EMOTE_CLIPS } from '../../models/emotes.js';
import { heroRig, posePlayer, MOTION } from '../../models/player.js';
import { EMOTES } from '../emotes.js';
import { C } from '../combat/colors.js';
import { CAST, known } from '../folk.js';
import { Cloth, tread } from './foley.js';

const TURN = 7.5; // how fast they turn to where they look
const STEP = { t: 0.27, v: 0.45 }; // boots, for whoever has no sound of their own
const STRIDE = 12; // the pace at which a run cycle is at full swing
const RUN = 6.2; // metres a second. Slower than this they walk, foot by foot (models/acting/feet.js)
const PICK_UP = 9; // how fast they get going, and
const BRAKE = 7; // how fast they stop, in metres a second, every second
const CREEP = 0.3; // the last bit is walked at this pace
const OFF = 0.3; // higher than this above the floor there is nothing under the feet

/** the hero of this screen, as a scene wants to know them */
export const self = () => {
  const p = G.player;
  return { me: true, hid: p.hid, hero: p.hero, aspect: p.aspect, col: p.col, name: null, x: p.x, z: p.z, yaw: p.yaw };
};

export class Double {
  constructor(who) {
    this.who = who;
    this.hid = who.hid;
    this.hero = who.hero;
    this.rig = heroRig(who.hid, who.aspect);
    this.animT = who.me ? 0 : who.name.length; // not everybody breathes in time
    this.moveAmt = this.speedNow = this.dashT = this.deadT = 0;
    this.dead = this.sprint = false;
    this.emote = this.spare = this.way = null;
    this.x = this.z = 0;
    this.h = 0; // above the ground
    this.deck = false; // on something that carries them (kit.js, aboard)
    this.yaw = this.face = Math.PI / 4;
    this.spin = 0; // how fast they are turning
    this.pace = 0;
    this.heading = [0, 1];
    this.pitch = this.roll = 0;
    this.look = null; // { x, z, y }, or somebody: where their eyes are
    this.spot = null; // { x, z, y }: what their hands are about (models/moves.js)
    this.veil = 0; // 1: not to be seen
    this.lamp = 1; // how bright their lantern is
    this.glow = 1;
    this.beat = this.trod = 0;
    this.acts = { clip: null, t: 0, speed: 1 }; // what they perform (models/player.js)
    this.cut = true;
    this.cloth = new Cloth(this.rig);
  }

  /** stand here, looking that way. The picture has changed: nothing of the last one is left in the body */
  put(x, z, yaw = this.face) {
    this.x = x;
    this.z = z;
    this.yaw = this.face = yaw;
    this.way = this.body = null;
    this.spin = this.pace = 0;
    this.cut = true;
    return this;
  }

  /** walk there. speed in metres a second; more than 6 is a run. In a new picture they are already on their way */
  walk(x, z, speed = 4) {
    this.way = { x, z, speed };
    if (this.cut) this.pace = speed;
    if (this.emote) this.rest();
    return this;
  }

  /** nothing carries them on: a scene moves them itself */
  halt() {
    this.way = null;
    this.pace = 0;
    return this;
  }

  /** performs one of models/moves.js. o.at: from this second on; before 0 they wait. o.speed: 1 is as it is written */
  play(clip, { at = 0, speed = 1 } = {}) {
    this.emote = null;
    Object.assign(this.acts, { clip, t: at, speed });
    return this;
  }

  /** back to themselves */
  rest() {
    return this.play(null);
  }

  act(id, o) {
    this.play((id && EMOTE_CLIPS[id]) || null, o);
    this.emote = id && EMOTES[id] ? { id, t: this.acts.t } : null;
    return this;
  }

  fall() {
    this.dead = true;
    this.deadT = 0;
    return this.halt().rest();
  }

  /** they get going, and slow down before they are there */
  step(dt) {
    const w = this.way;
    let left = Infinity;
    let want = 0;
    if (w) {
      const dx = w.x - this.x;
      const dz = w.z - this.z;
      left = hypot(dx, dz);
      if (left > 0.001) this.heading = [dx / left, dz / left];
      if (left > 0.05) this.face = Math.atan2(dx, dz);
      want = Math.min(w.speed, CREEP + Math.sqrt(2 * BRAKE * left));
    }
    this.pace += clamp(want - this.pace, -(w ? BRAKE * 1.6 : BRAKE * 2) * dt, PICK_UP * dt);
    const go = this.pace * dt;
    if (w && left <= go) {
      this.x = w.x;
      this.z = w.z;
      this.way = null;
      this.pace = Math.min(this.pace, CREEP);
      return;
    }
    this.x += this.heading[0] * go;
    this.z += this.heading[1] * go;
  }

  turn(dt) {
    const swing = this.emote && EMOTES[this.emote.id].turn;
    if (swing) {
      this.yaw = this.face += swing * Math.min(1, this.emote.t / 0.5) * dt;
      return;
    }
    this.spin += (TURN * TURN * angDiff(this.yaw, this.face) - 2 * TURN * this.spin) * dt;
    this.yaw += this.spin * dt;
  }

  /** every boot is heard when it comes down */
  tread(dt) {
    if (this.pace < 0.4 || (this.h > OFF && !this.deck)) return;
    const own = MOTION[this.hid].step || STEP;
    if (this.sprint || this.body?.floats) {
      this.beat += dt * (0.5 + this.pace / STRIDE);
      if (this.beat < own.t) return;
      this.beat = 0;
    } else {
      const { beat = 0 } = this.body?.feet || {};
      const same = beat === this.trod;
      this.trod = beat;
      if (same) return;
    }
    tread(own, this.who.me);
  }

  tick(dt) {
    const r = this.rig;
    const { acts } = this;
    this.animT += dt;
    if (this.dead) this.deadT += dt;
    acts.t += dt * acts.speed;
    if (this.emote) this.emote.t = acts.t;
    this.step(dt);
    this.turn(dt);
    this.speedNow = this.pace;
    this.sprint = this.pace > RUN;
    this.moveAmt = damp(this.moveAmt, this.sprint ? 1 : 0, 9, dt);
    acts.run = this.moveAmt > 0.15;
    acts.going = this.pace > 0.25;
    acts.deck = this.deck;
    acts.aloft = acts.run || (this.h > OFF && !this.deck);
    acts.down = this.dead;
    posePlayer(r, this, dt);
    this.tread(dt);
    this.cut = false;
    r.x = this.x;
    r.z = this.z;
    r.base = fx.H(this.x, this.z);
    r.y = this.h + (this.dead ? 0 : this.float || 0);
    r.yaw = this.yaw;
    r.pitch = this.pitch;
    r.roll = this.roll;
    r.scale = this.who.hero.size;
    r.u.uDiss.value = this.veil;
    r.u.uGlow.value = this.glow;
    r.update(dt);
    if (this.veil < 0.5) this.cloth.tick(dt, this.who.me);
    this.shine();
  }

  /** the lantern, at the belt or in the hand, and its light on the floor */
  shine() {
    const k = this.lamp * (1 - this.veil);
    if (k < 0.02) return;
    const l = this.body?.lantern || { x: 0, y: 0.9, z: 0 };
    const [s, c] = [Math.sin(this.yaw) * this.hero.size, Math.cos(this.yaw) * this.hero.size];
    const [x, z] = [this.x + l.x * c + l.z * s, this.z - l.x * s + l.z * c];
    const y = this.h + l.y * this.hero.size;
    const f = k * (0.9 + 0.1 * Math.sin(G.time * 9 + this.animT) * Math.sin(G.time * 5.3));
    fx.glow(x, y, z, 0.5 * f, C.gold, 0.7 * k);
    if (this.h < 3) fx.ambient(this.x, this.z, 3.4 * f, C.gold, 0.2 * k);
    fx.lamp(x, y + 1, z, C.gold, 7 * k, 0.8 * f);
  }

  free() {
    const r = this.rig;
    r.u.uDiss.value = 0;
    r.u.uGlow.value = 1;
    r.free();
  }
}

const HOP = { time: 0.6, off: 0.22, down: 0.74, high: 0.22 };

/** somebody who lives on the isle, for a scene there. The real one stays at home */
export class Guest {
  constructor(id) {
    this.id = id;
    this.c = CAST[id];
    this.rig = Rig.get('folk_' + id, FOLK[id]);
    // what their pose reads (models/folk.js)
    Object.assign(this, { t: this.c.p * 7, near: 1, look: 0, nod: 0, shake: 0, talk: 0, cheer: 0 });
    this.x = this.z = this.h = 0;
    this.yaw = 0;
    this.hop = false; // up and down for joy
    this.leap = (this.t % 1) * 0.5; // where they are in it: nobody jumps in time with anybody
  }

  put(x, z, yaw) {
    Object.assign(this, { x, z, yaw });
    return this;
  }

  tick(dt) {
    this.t += dt;
    for (const k of ['nod', 'shake', 'talk', 'cheer']) this[k] = Math.max(0, this[k] - dt);
    const r = this.rig;
    r.scale = this.c.s;
    r.u.uGlow.value = 0.45;
    const y = this.jump(dt);
    Object.assign(r, { x: this.x, z: this.z, y: this.h + y, yaw: this.yaw, base: fx.H(this.x, this.z), rate: 14 });
    r.zero();
    FOLK[this.id].pose(r, this);
    r.update(dt);
    fx.pool(this.x, this.z, 2.2, C.gold, 0.14);
  }

  /** a dip, off the floor, and the knees take it: how high they are. Now and then they get their breath back */
  jump(dt) {
    if (!this.hop && !this.leap) return 0;
    const was = this.leap;
    this.leap += dt / HOP.time;
    if (this.leap >= 1) this.leap = this.hop ? (Math.sin(this.t * 1.7) > 0.72 ? -0.5 : 0.001) : 0;
    const k = (this.leap - HOP.off) / (HOP.down - HOP.off);
    const passed = (at) => was < at && this.leap >= at;
    if (passed(0.02)) this.rig.squash(0.9, HOP.off * HOP.time);
    if (passed(HOP.off)) this.rig.squash(1.09);
    if (passed(HOP.down)) this.rig.squash(0.86);
    return k > 0 && k < 1 ? 4 * k * (1 - k) * (HOP.high + 0.08 * Math.sin(this.t * 2.3)) : 0;
  }

  free() {
    this.rig.free();
  }
}

/** ids of everybody this player has met, Wherry first. n: at most so many */
export const neighbours = (n) =>
  Object.keys(CAST)
    .filter((id) => known(id))
    .slice(0, n);
