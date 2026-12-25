// Getting into an engine of war and out of it again: it builds itself up round the hero, piece by piece, and leaves an
// empty hull behind that folds up, or falls apart if it has burst.
import { audio } from '../../core/audio.js';
import { LOCKS } from '../../models/engine.js';
import { ENGINES, climbIn } from '../../models/player.js';
import { hitCircle } from '../combat/blows.js';
import { showClosing, showDressed, showLock } from '../combat/feedback.js';
import { addShell } from './shells.js';
import { might } from './votives.js';

const DON = 0.85; // seconds until it stands
const FOLD = 1;
const WRECK = 1.15;
const STAMP = { r: 3.2, dmg: 60 };

/** the last part of something that vanishes, 0 to 1 */
const going = (k, from) => Math.max(0, (k - from) / (1 - from));

/** p has just got the engine's body; body: the rig that was theirs until now */
export function climbInto(p, body) {
  p.spare.don = 0;
  p.locked = Math.max(p.locked, DON);
  const y = body.y;
  addShell(body, DON * 0.45, (r, k) => {
    climbIn(r, k);
    r.y = y + 1.1 * Math.min(1, k * 1.6);
    r.u.uDiss.value = going(k, 0.55);
  });
  for (const b of p.rig.bones) {
    b.r.fill(0);
    b.pc.fill(0);
    b.s = 0;
  }
  showClosing(p, p.spare.def);
}

/** while it closes round them nothing can touch them, and they can do nothing */
export function tickDon(p, dt) {
  const { spare } = p;
  if (!(spare.don < 1)) return;
  const was = spare.don;
  const k = (spare.don = Math.min(1, was + dt / DON));
  p.inv = Math.max(p.inv, 0.2);
  p.pose = (r) => ENGINES[spare.id].don(r, k);
  p.poseRate = 75;
  LOCKS.forEach((at, i) => {
    if (was < at && k >= at) showLock(p, spare.def, i);
  });
  if (k < 1) return;
  p.pose = null;
  showDressed(p, spare.def);
  hitCircle(p.x, p.z, STAMP.r, STAMP.dmg * might(), 'special', { heavy: true, kb: 14, pc: 1, stag: 0.4 });
}

/** what stays where somebody has climbed out */
export function leaveHull(rig, id) {
  audio.play('gear', { x: rig.x, z: rig.z, v: 0.6, p: 0.7 });
  addShell(rig, FOLD, (r, k) => {
    ENGINES[id].fold(r, k);
    r.u.uGlow.value = 1 - k;
    r.u.uDiss.value = going(k, 0.8);
  });
}

/** what stays when it has burst */
export function leaveWreck(rig, id) {
  addShell(rig, WRECK, (r, k) => {
    ENGINES[id].wreck(r, k);
    r.u.uGlow.value = 1 - k;
    r.u.uDiss.value = going(k, 0.6);
  });
}
