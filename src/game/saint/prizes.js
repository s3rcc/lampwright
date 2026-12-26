// What falls out of the One-Armed Saint, as things in the room: it drops from the hem, bounces, and then stands there
// until somebody takes it, or comes to the hero by itself. The models are in models/prizes.js.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { lerp, rgb } from '../../core/utils.js';
import { ENGINES, heroRig } from '../../models/player.js';
import { COINS, DOOM_FORMS, armsPrize, coinsPrize, heartPrize } from '../../models/prizes.js';
import { fx } from '../../render/fx.js';
import { Rig } from '../../render/rig.js';
import { addShell } from '../spare/shells.js';
import { isWorn } from '../spare/spares.js';
import { DOOMS } from './dooms.js';

const GOLD = [1, 0.78, 0.3];
const ROSE = [1, 0.42, 0.48];
const STEAM = [0.5, 0.48, 0.46];
// how arms are shown: leaning back, so that the camera, which looks down, sees all of them. They are built along +z
const LEAN = -0.95;
const AWAY = Math.PI * 1.25; // up the screen
// and what has a face turns it up to the camera
const FACE = -0.65;
const TOWARDS = Math.PI * 0.25;
const S = Math.sin;
const K = Math.cos;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** where a thing is that falls from one place to another and bounces once. k: 0 to 1 until it touches the floor, 1 to
 *  1.5 for the bounce. high: what it is thrown up by, rest: how high its middle lies on the floor */
export function thrown(from, to, k, high, rest = 0.3) {
  const f = clamp01(k);
  const b = clamp01((k - 1) * 2);
  return {
    x: lerp(from.x, to.x, f),
    z: lerp(from.z, to.z, f),
    y: k < 1 ? lerp(from.y, rest, f * f) + high * 4 * f * (1 - f) : rest + high * 0.9 * 4 * b * (1 - b),
  };
}

/** a thing on the floor of this room, y from the floor */
function put(rig, { x, y, z }) {
  rig.x = x;
  rig.z = z;
  rig.y = y;
}

const land = (x, z, v, p) => {
  audio.play('slam', { x, z, v, p });
  fx.burst({ n: 6, x, z, y: 0.15, c: STEAM, kind: 2, size: 0.5, sp: 2.6, up: 0.6, life: 0.5, a: 0.4 });
};

// ------------------------------------------------------------ what stands there until it is taken
const FALL = 0.55; // seconds until it touches the floor
const RISE = 0.45;
const HOVER = 1.55;

/** one of the arms: down in an arc, turning over, a bounce, and up again to be looked at from all sides */
function armsStand(def, from, to, base) {
  const rig = Rig.get('prize_' + def.id, armsPrize(def.id));
  Object.assign(rig, { base, rate: 60, scale: 1.35 });
  let hit = 0;
  return {
    rig,
    draw(t, dt, near) {
      const k = t / FALL;
      const up = clamp01((k - 1.5) * (FALL / RISE));
      const ease = up * up * (3 - 2 * up);
      const at = thrown(from, to, k, 1.6);
      put(rig, { ...at, y: lerp(at.y, HOVER + S(t * 2) * 0.07, ease) });
      rig.pitch = k < 1 ? (1 - k) * -9 : LEAN * ease;
      rig.yaw = lerp(from.yaw + 0.9, AWAY + S(t * 0.7) * 0.3, ease);
      rig.roll = S(t * 1.2) * 0.8 * ease;
      rig.u.uGlow.value = near ? 0.9 : 0.6;
      if (hit === 0 && k >= 1) {
        hit = 1;
        rig.squash(0.8);
        audio.play('block', { x: to.x, z: to.z, v: 0.7, p: 0.8 });
        land(to.x, to.z, 0.45, 1.3);
        fx.shake(0.2);
      }
      if (hit === 1 && k >= 1.5) {
        hit = 2;
        audio.play('block', { x: to.x, z: to.z, v: 0.35, p: 1.1 });
        audio.play('ready', { x: to.x, z: to.z, v: 0.3, p: 1.3 });
      }
      rig.update(dt);
    },
  };
}

const SMALL = 0.78; // an engine would hide the Saint
const HIGH = 13;
const DOWN = 0.5;

/** an engine comes from much further up, and kneels where it has landed */
function engineStand(def, from, to, base, { falls, wearer }) {
  const rig = heroRig(wearer.hid, wearer.aspect, def.id);
  Object.assign(rig, { base, rate: 30, yaw: from.yaw, scale: SMALL });
  let hit = !falls; // somebody has only climbed out of it: it stands there already
  return {
    rig,
    draw(t, dt, near) {
      const k = falls ? clamp01(t / DOWN) : 1;
      ENGINES[def.id].wait(rig, t);
      put(rig, { ...to, y: HIGH * (1 - k * k) });
      rig.u.uGlow.value = 0.55 + clamp01(t - 0.8) * (near ? 0.7 : 0.3);
      if (k < 1) fx.circ(to.x, to.z, 1.7, rgb(def.c), 0.8, k);
      if (k >= 1 && !hit) {
        hit = true;
        rig.squash(0.68, 0.4);
        land(to.x, to.z, 1, 0.6);
        audio.play('boom', { x: to.x, z: to.z, v: 0.4, p: 0.8 });
        audio.play('gear', { x: to.x, z: to.z, v: 0.6, p: 0.7 });
        fx.art('quake', to.x, 0, to.z, STEAM, 2.8, 0);
        fx.art('rubble', to.x, 0, to.z, STEAM, 1.7, 0);
        fx.scorch(to.x, to.z, 1.5);
        fx.shake(0.55);
      }
      if (hit && Math.random() < dt * 5)
        fx.burst({
          n: 1,
          x: to.x,
          z: to.z,
          y: 2,
          rad: 0.6,
          c: STEAM,
          kind: 2,
          size: 0.6,
          sp: 0.4,
          up: 1.4,
          life: 1.1,
          a: 0.3,
        });
      rig.update(dt);
    },
  };
}

/**
 * def: its entry in SPARES; from, to: the hem and the floor { x, y, z, yaw }; o: falls (out of the Saint, or only put
 * down), wearer (whose engine it is: hid, aspect). draw(t, dt, near) every frame
 */
export const standing = (def, from, to, base, o) => (isWorn(def) ? engineStand : armsStand)(def, from, to, base, o);

/** what stood there sinks back into the dark it came from */
export function sink({ rig }) {
  const { y } = rig;
  addShell(rig, 0.6, (r, k) => {
    r.y = y - k * k * 1.6;
    r.u.uDiss.value = k;
  });
}

// ------------------------------------------------------------ what comes to the hero by itself
/** everything on its way now. Each: rig, run (the one it belongs to), step(dt) until it says true, give() */
const coming = [];

const send = (rig, step, give) => coming.push({ rig, run: G.run, step, give });

/** from where it is to the chest of the hero, faster and faster; k: 0 to 1 */
const homing = (at, p, k) => {
  const q = k * k;
  return { x: lerp(at.x, p.x, q), y: lerp(at.y, 1.2, q) + S(k * Math.PI) * 0.5, z: lerp(at.z, p.z, q) };
};

const FLY = 0.38;

/** coins all over the floor, and then one after the other into the purse */
export function sendCoins(from, base, give) {
  const rig = Rig.get('prize_coins', coinsPrize);
  Object.assign(rig, { base, rate: 200 });
  put(rig, { x: from.x, y: 0, z: from.z });
  const coins = Array.from({ length: COINS }, (_, i) => {
    const a = from.yaw + (Math.random() - 0.5) * 2.4;
    const d = 0.9 + Math.random() * 2;
    const to = { x: from.x + S(a) * d, z: from.z + K(a) * d };
    return { i, to, high: 1 + Math.random() * 1.6, spin: 8 + Math.random() * 8, late: i * 0.035, rang: false };
  });
  let t = 0;
  send(
    rig,
    (dt) => {
      t += dt;
      const p = G.player;
      for (const c of coins) {
        const u = Math.max(0, t - c.late);
        const k = u / 0.5;
        const fly = clamp01((u - 0.95) / FLY);
        let at = thrown(from, c.to, k, c.high, 0.08);
        if (fly) at = homing(at, p, fly);
        rig.pos('c' + c.i, at.x - from.x, at.y, at.z - from.z);
        rig.set('c' + c.i, k < 1.5 || fly ? u * c.spin : 0, 0, k < 1.5 ? u * 5 : 0);
        rig.sc('c' + c.i, fly >= 1 ? 0.001 : 1);
        if (k >= 1 && !c.rang) {
          c.rang = true;
          if (c.i % 3 === 0) audio.play('coin', { x: c.to.x, z: c.to.z, v: 0.3, p: 1.1 + (c.i % 4) * 0.1 });
        }
      }
      rig.update(dt);
      fx.lamp(from.x, 1, from.z, GOLD, 5, 0.7);
      return t > COINS * 0.035 + 0.95 + FLY;
    },
    give,
  );
}

/** a votive heart: down, up again, beating, and home */
export function sendHeart(from, to, base, give) {
  const rig = Rig.get('prize_heart', heartPrize);
  Object.assign(rig, { base, rate: 60 });
  let t = 0;
  let hit = false;
  send(
    rig,
    (dt) => {
      t += dt;
      const k = t / 0.5;
      const up = clamp01((k - 1.4) * 1.6);
      const fly = clamp01((t - 1.25) / FLY);
      let at = thrown(from, to, k, 1.5, 0.6);
      at.y = lerp(at.y, 1.5, up);
      if (fly) at = homing(at, G.player, fly);
      put(rig, at);
      rig.pitch = k < 1 ? (1 - k) * -7 : FACE * up;
      rig.yaw = lerp(from.yaw, TOWARDS, up);
      rig.scale = 1.4 * (1 - fly * 0.6) * (1 + Math.max(0, S(t * 11)) * 0.12 * up);
      rig.u.uGlow.value = 0.35 + up * 0.15;
      if (k >= 1 && !hit) {
        hit = true;
        rig.squash(0.7);
        audio.play('bell', { x: to.x, z: to.z, v: 0.5, p: 1.5 });
        land(to.x, to.z, 0.25, 1.5);
      }
      rig.update(dt);
      fx.glow(at.x, at.y, at.z, 1.5, ROSE, 0.2 + up * 0.12);
      fx.lamp(at.x, at.y, at.z, ROSE, 5, 0.5);
      return fly >= 1;
    },
    give,
  );
}

/** a doom lands like a stone, shows itself to whoever it is for, and goes through them */
export function sendDoom(id, from, to, base, give) {
  const rig = Rig.get('prize_doom_' + id, DOOM_FORMS[id]);
  const c = rgb(DOOMS[id].c);
  Object.assign(rig, { base, rate: 60, scale: 1.6 });
  const ROSE_AT = 0.75; // when it begins to rise
  const GO = 1.45;
  let t = 0;
  let step = 0;
  send(
    rig,
    (dt) => {
      t += dt;
      const p = G.player;
      const k = t / 0.45;
      const up = clamp01((t - ROSE_AT) / 0.4);
      const fly = clamp01((t - GO) / 0.26);
      let at = thrown(from, to, Math.min(k, 1.35), 1.1, 0.55);
      const shake = up * (1 - fly) * 0.05;
      at.x += S(t * 71) * shake;
      at.z += K(t * 63) * shake;
      at.y = lerp(at.y, 2.3, up * up * (3 - 2 * up));
      if (fly) at = homing(at, p, fly);
      put(rig, at);
      rig.pitch = k < 1 ? (1 - k) * -5 : FACE * up + fly * 1.6;
      rig.yaw = lerp(from.yaw, TOWARDS, up);
      rig.u.uGlow.value = 0.45 + up * 0.5;
      if (step === 0 && k >= 1) {
        step = 1;
        rig.squash(0.72);
        land(to.x, to.z, 0.8, 0.7);
        fx.shake(0.3);
      }
      if (step === 1 && up > 0) {
        step = 2;
        audio.play('charge', { x: to.x, z: to.z, v: 0.5, p: 0.6 });
      }
      if (step === 2 && fly > 0) {
        step = 3;
        audio.play('swing2', { x: to.x, z: to.z, v: 0.7, p: 0.6 });
      }
      if (up > 0) fx.rune(to.x, to.z, 1.5 * up, c, 0.8, 1, 5);
      if (up > 0 && Math.random() < 0.5) fx.mote(at.x + Math.random() - 0.5, at.y - 0.4, at.z, c, 0.1, 0.6, 1.4);
      fx.lamp(at.x, at.y, at.z, c, 6, 0.2 + up * 0.6);
      rig.update(dt);
      return fly >= 1;
    },
    give,
  );
}

const arrive = (q) => {
  q.rig.free();
  if (G.run === q.run && !G.player.dead) q.give();
};

export function tickPrizes(dt) {
  for (let i = coming.length - 1; i >= 0; i--) {
    if (!coming[i].step(dt)) continue;
    arrive(...coming.splice(i, 1));
  }
}

/** the room is left behind: what was still on its way is theirs all the same */
export function clearPrizes() {
  for (const q of coming.splice(0)) arrive(q);
}

const YOURS = [0.04, 0.85, 0.16];

/**
 * the light round something that waits to be taken. o: near, big, t, and mine: it glows softly over a green circle.
 * What belongs to a friend has no circle, only enough light to be seen
 */
export function beacon(x, z, c, { near, big, mine, t }) {
  const r = big ? 1.9 : 1.15;
  if (!mine) {
    fx.lamp(x, 1.6, z, c, big ? 8 : 6, 0.7);
    fx.pool(x, z, r * 2, c, near ? 0.3 : 0.14);
    return;
  }
  const breath = 0.5 + S(t * 2.4) * 0.5;
  fx.lamp(x, 1.6, z, YOURS, big ? 7 : 5, 0.5);
  fx.ring(x, z, r, YOURS, near ? 1.3 : 1, 0.12);
  fx.pool(x, z, r * 2.2, YOURS, (near ? 0.4 : 0.22) + breath * 0.1);
  fx.glow(x, big ? 1.7 : HOVER, z, big ? 3 : 1.8, YOURS, 0.13 + breath * 0.1 + (near ? 0.08 : 0));
}
