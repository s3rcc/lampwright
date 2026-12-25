// The heroes of a scene are doubles. The real ones stay where they are, unseen, so that a scene can put its people
// anywhere and nothing in the run, or on a friend's machine, notices.
import { G } from '../../core/state.js';
import { angDiff, damp, hypot } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { Rig } from '../../render/rig.js';
import { FOLK } from '../../models/folk.js';
import { heroRig, posePlayer, MOTION } from '../../models/player.js';
import { EMOTES } from '../emotes.js';
import { C } from '../combat/colors.js';
import { CAST, known } from '../folk.js';
import { Cloth, tread } from './foley.js';

const TURN = 9; // how fast they turn to where they look
const STEP = { t: 0.27, v: 0.45 }; // boots, for whoever has no sound of their own
const STRIDE = 12; // the pace at which a run cycle is at full swing

/** the hero of this screen, as a scene wants to know them */
export const self = () => {
  const p = G.player;
  return { me: true, hid: p.hid, hero: p.hero, aspect: p.aspect, col: p.col, name: null, x: p.x, z: p.z, yaw: p.yaw };
};

export class Double {
  constructor(who) {
    this.who = who;
    this.hid = who.hid;
    this.rig = heroRig(who.hid, who.aspect);
    this.animT = who.me ? 0 : who.name.length; // not everybody breathes in time
    this.moveAmt = this.speedNow = this.dashT = this.deadT = 0;
    this.dead = this.sprint = false;
    this.pose = this.emote = this.spare = this.way = null;
    this.x = this.z = 0;
    this.h = 0; // above the ground
    this.yaw = this.face = Math.PI / 4;
    this.pitch = this.roll = 0;
    this.veil = 0; // 1: not to be seen
    this.lamp = 1; // how bright their lantern is
    this.glow = 1;
    this.beat = 0;
    this.cloth = new Cloth(this.rig);
  }

  /** stand here, looking that way */
  put(x, z, yaw = this.face) {
    this.x = x;
    this.z = z;
    this.yaw = this.face = yaw;
    this.way = null;
    return this;
  }

  /** walk there. speed in metres a second; more than 7 is a sprint */
  walk(x, z, speed = 4) {
    this.way = { x, z, speed };
    this.emote = null;
    return this;
  }

  act(id) {
    this.emote = id && EMOTES[id] ? { id, t: 0 } : null;
    return this;
  }

  fall() {
    this.dead = true;
    this.deadT = 0;
    this.way = this.pose = this.emote = null;
    return this;
  }

  step(dt) {
    const w = this.way;
    if (!w) return;
    const dx = w.x - this.x;
    const dz = w.z - this.z;
    const l = hypot(dx, dz);
    const go = w.speed * dt;
    this.face = Math.atan2(dx, dz);
    if (l <= go) {
      this.x = w.x;
      this.z = w.z;
      this.way = null;
      return;
    }
    this.x += (dx / l) * go;
    this.z += (dz / l) * go;
    const own = MOTION[this.hid].step || STEP;
    this.beat += dt * (0.5 + w.speed / STRIDE);
    if (this.beat < own.t || this.h > 0.1) return;
    this.beat = 0;
    tread(own, this.who.me);
  }

  tick(dt) {
    const r = this.rig;
    this.animT += dt;
    if (this.dead) this.deadT += dt;
    if (this.emote) this.emote.t += dt;
    this.step(dt);
    this.sprint = (this.way?.speed || 0) > 7;
    this.speedNow = this.way?.speed || 0;
    this.moveAmt = damp(this.moveAmt, Math.min(1, this.speedNow / 5), 12, dt);
    this.yaw += angDiff(this.yaw, this.face) * (1 - Math.exp(-TURN * dt));
    posePlayer(r, this, dt);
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

  /** the lantern at their belt, and its light on the floor */
  shine() {
    const k = this.lamp * (1 - this.veil);
    if (k < 0.02) return;
    const f = k * (0.9 + 0.1 * Math.sin(G.time * 9 + this.animT) * Math.sin(G.time * 5.3));
    fx.glow(this.x, this.h + 0.9, this.z, 0.5 * f, C.gold, 0.7 * k);
    if (this.h < 3) fx.ambient(this.x, this.z, 3.4 * f, C.gold, 0.2 * k);
    fx.lamp(this.x, 1.9 + this.h, this.z, C.gold, 7 * k, 0.8 * f);
  }

  free() {
    const r = this.rig;
    r.u.uDiss.value = 0;
    r.u.uGlow.value = 1;
    r.free();
  }
}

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
    const y = this.hop ? Math.abs(Math.sin(this.t * 6.5)) * 0.22 : 0;
    Object.assign(r, { x: this.x, z: this.z, y: this.h + y, yaw: this.yaw, base: fx.H(this.x, this.z), rate: 14 });
    r.zero();
    FOLK[this.id].pose(r, this);
    r.update(dt);
    fx.pool(this.x, this.z, 2.2, C.gold, 0.14);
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
