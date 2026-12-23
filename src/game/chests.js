// Gifts come in a chest: it lands, waits with its lock shining, and is thrown open. It stays where it stood.
import { G } from '../core/state.js';
import { fx } from '../render/fx.js';
import { Rig } from '../render/rig.js';
import { audio } from '../core/audio.js';
import { CHEST } from '../models/chest.js';
import { rand, chance } from '../core/utils.js';
import { emblem } from '../ui/icons.js';

const FACING = Math.PI / 4; // the lock looks at the camera
const FALL = 0.32;
/** from the hand on the lid to the gift: long enough to see it open, short enough not to wait for it */
export const OPENING = 0.42;
let all = [];

export function clearChests() {
  for (const q of all) q.rig.free();
  all = [];
}

/** c: the colour of what is inside. fine: a better gift, in a bigger chest */
export function addChest(x, z, c, icon, fine) {
  const rig = Rig.get('chest', CHEST);
  const a = G.arena;
  const s = fine ? 1.24 : 1;
  rig.scale = s;
  rig.x = x;
  rig.z = z;
  rig.yaw = FACING;
  rig.base = a.hAt(x, z);
  rig.zero();
  for (const b of rig.names) rig.snap(b);
  a.obs.push({ x, z, r: 0.72 * s, y: rig.base, h: 1.2 });
  const q = { x, z, c, icon, s, rig, t: 0, down: false, open: 0, gone: 0, near: false };
  all.push(q);
  return q;
}

export function openChest(q) {
  q.open = 0.001;
  const { x, z, c, rig, s } = q;
  rig.rate = 26;
  rig.set('lid', -1.95);
  rig.squash(0.72, 0.4);
  audio.play('block', { x, z, v: 0.5, p: 0.7 });
  audio.play('boon', { x, z, v: 0.4 });
  fx.shake(0.15);
  fx.wave(x, z, 2.8, c, 0.35);
  fx.light(x, 1.6, z, c, 9, 0.6, 5);
  fx.burst({ n: 16, x, z, y: 0.8 * s, c, sp: 4, up: 7, grav: 12, life: 0.7, size: 0.16 });
  fx.burst({ n: 8, x, z, y: 0.8 * s, c: [1, 0.8, 0.35], sp: 3, up: 8, grav: 14, life: 0.8, size: 0.12 });
}

/** nobody will have this one any more */
export function loseChest(q) {
  q.gone ||= 0.001;
}

export function tickChests(dt) {
  for (const q of all) {
    const { rig, x, z, c, s } = q;
    q.t += dt;
    const k = Math.min(1, q.t / FALL);
    rig.y = 4.5 * (1 - k * k);
    if (k === 1 && !q.down) {
      q.down = true;
      rig.squash(0.7, 0.35);
      audio.play('slam', { x, z, v: 0.35, p: 1.5 });
      fx.wave(x, z, 2.6, c, 0.4);
      fx.burst({
        n: 10,
        x,
        z,
        y: 0.15,
        rad: 0.7,
        c: [0.3, 0.25, 0.22],
        kind: 2,
        size: 0.6,
        sp: 3,
        up: 1,
        life: 0.6,
        a: 0.5,
      });
    }
    rig.u.uGlow.value = q.near ? 1.6 : 1;
    if (q.gone) {
      q.gone = Math.min(1, q.gone + dt * 2);
      rig.u.uDiss.value = q.gone;
      if (q.gone >= 1) rig.show(false);
    }
    rig.update(dt);
    if (!q.down || q.gone) continue;
    if (q.open) {
      // light pours out, then dies down
      q.open += dt;
      const a = Math.max(0, 1 - q.open / 1.6);
      if (a > 0) {
        fx.shaft(x, 0.5 * s, z, 1.7 * s, 8, c, 1.6 * a);
        fx.glow(x, 0.9 * s, z, 2.4 * s, c, a);
        emblem(x, 1.5 + Math.min(1, q.open * 3.2) * 1.1, z, 1.1, q.icon, c, a);
      }
      fx.pool(x, z, 2.6, c, 0.15 + 0.5 * a);
      continue;
    }
    const w = 0.75 + Math.sin(q.t * 3) * 0.25;
    const f = Math.SQRT1_2;
    fx.pool(x, z, 3.4, c, q.near ? 0.7 : 0.45);
    fx.shaft(x, 0.7 * s, z, 1.1 * s, 6, c, q.near ? 1 : 0.8);
    // the lock, and light under the lid
    fx.glow(x + f * 0.62 * s, 0.66 * s, z + f * 0.62 * s, 0.7 * s, c, w);
    fx.lamp(x, 1.6, z, c, 7, 1.4);
    emblem(x, 2.05 * s + Math.sin(q.t * 2.2) * 0.08, z, (q.near ? 0.9 : 0.76) * s, q.icon, c);
    // a small hop now and then: something in there wants out
    if (q.t > 1.6 && q.t % 2.4 < dt) rig.squash(1.16, 0.3);
    if (chance(0.2)) fx.mote(x + rand(-0.8, 0.8), 0.4, z + rand(-0.8, 0.8), c, 0.06, 1.2, 1.6);
  }
}
