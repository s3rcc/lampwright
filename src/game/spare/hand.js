// The second hand of a hero: one thing more than their own weapon, taken from the One-Armed Saint. One button brings it
// out and puts it away; while it is out it has the Attack and the Special, and what is worn has the Dash as well.
// Cast and Nova stay the hero's own.
import { G } from '../../core/state.js';
import { emit } from '../../core/events.js';
import { input } from '../../core/input.js';
import { ROOM_STATE } from '../../constants/rooms.js';
import { heroRig } from '../../models/player.js';
import { LOOK } from '../combat/aiming.js';
import { hitCircle } from '../combat/blows.js';
import { showDrawn, showHull, showSmoke, showSpent, showWreck } from '../combat/feedback.js';
import { climbInto, leaveHull, leaveWreck, tickDon } from './engines.js';
import { SPARES, after, fresh, isUsedUp, isWorn, kept, toKeep } from './spares.js';
import { might } from './votives.js';

const AGAIN = 0.35; // seconds until it can be changed once more
const CLEAR = 1.1; // seconds of safety for whoever is thrown out of a wreck
const JOLT = 0.25; // seconds that a blow on the hull is felt

/** what is in their hands instead of their own weapon, or null */
export const drawn = (p) => (p.spare?.out ? p.spare.def : null);

/** nothing is used up where nobody fights: a swing at a jar is free */
export const fighting = () => G.run?.state === ROOM_STATE.FIGHT;

/** the model that goes with what they hold. It takes the pose over, so the change is one movement. Returns the one
 *  they had until now, for whoever still wants to show it */
function dress(p) {
  const was = p.rig;
  const rig = heroRig(p.hid, p.aspect, drawn(p)?.id);
  rig.bones.forEach((b, i) => {
    const old = was.bones[i];
    if (!old) return; // the feet of an engine
    b.r = [...old.r];
    b.pc = [...old.pc];
  });
  rig.base = was.base;
  p.rig = rig;
  p.r = drawn(p)?.r || p.ownR;
  return was;
}

/** gives them one, in place of what they had. used: how much of it is left, if it is not new. Its model is built now,
 *  not in the middle of a fight */
export function giveSpare(p, id, used) {
  if (p.spare?.out) p.stop();
  stow(p);
  p.spare = kept(toKeep(used)) || fresh(SPARES[id]);
  heroRig(p.hid, p.aspect, id).free();
  emit('spareTaken', p.spare);
}

/** away with it. leave(rig, id): what becomes of an engine nobody is in any more */
export function stow(p, leave = leaveHull) {
  if (!p.spare?.out) return;
  const { id, def } = p.spare;
  p.spare.out = false;
  const was = dress(p);
  if (isWorn(def)) leave(was, id);
  else was.free();
}

function takeOut(p) {
  p.spare.out = true;
  const was = dress(p);
  if (isWorn(p.spare.def)) climbInto(p, was);
  else was.free();
}

/** out of the hatch and forwards, so that the hull behind them has room to fold up */
function jumpOff(p) {
  p.hop = 0.28;
  p.lunge(17);
}

/** the button: out, or away */
export function swap(p) {
  if (!p.spare || p.captor || p.dashT > 0 || p.actKind === 'nova' || p.swapT > 0) return;
  p.swapT = AGAIN;
  p.stop();
  p.combo = 0;
  if (p.spare.out) {
    stow(p);
    if (isWorn(p.spare.def)) jumpOff(p);
  } else {
    takeOut(p);
  }
  showDrawn(p, p.spare);
}

function* blow(p, def, kind, quick) {
  const n = quick ? 0 : p.combo++;
  p.comboT = 0.75;
  p.assist(p.look);
  if (fighting()) p.spare.left = after(p.spare.left, def.costs[kind]);
  yield* def.moves[quick ? 'dashAttack' : kind](p, n);
  p.used(kind);
  if (input.held[kind] && !isUsedUp(p.spare)) input.pressed[kind] = 0.1;
}

/** Attack or Special with what is out. True if one of them has begun */
export function useSpare(p) {
  const def = drawn(p);
  const kind = def && ['attack', 'special'].find((k) => input.take(k));
  if (!kind) return false;
  const quick = kind === 'attack' && p.dashWin > 0 && !!def.moves.dashAttack;
  p.start(blow(p, def, kind, quick), kind, kind === 'attack' ? def.moves.range + 1.6 : LOOK.special);
  return true;
}

/** every frame: fuel burns, and what is used up is gone as soon as its last blow is over */
export function tickSpare(p, dt) {
  if (p.swapT > 0) p.swapT -= dt;
  const spare = p.spare;
  if (!spare?.out) return;
  if (spare.land > 0) spare.land -= dt;
  if (spare.jolt > 0) spare.jolt -= dt;
  if (isWorn(spare.def)) tickDon(p, dt);
  if (spare.def.burns && spare.don >= 1) {
    if (fighting()) spare.left = after(spare.left, dt);
    showSmoke(p, spare, dt);
  }
  if (isUsedUp(spare) && (isWorn(spare.def) || !p.act)) breakSpare(p);
}

function breakSpare(p) {
  const { def } = p.spare;
  p.stop();
  stow(p, leaveWreck);
  p.spare = null;
  p.swapT = AGAIN;
  if (def.blast) {
    p.inv = Math.max(p.inv, CLEAR);
    p.hop = 0.28;
    showWreck(p, def);
    hitCircle(p.x, p.z, def.blast.r, def.blast.dmg * might(), 'special', { heavy: true, kb: 20, pc: 0, stag: 0.8 });
  } else {
    showSpent(p, def);
  }
  emit('spareGone', def);
}

/** a hull between a hero and a blow. True if it took it; the last blow it takes whole */
export function soak(p, dmg, dot) {
  const spare = p.spare;
  if (!isWorn(drawn(p)) || spare.hull <= 0) return false;
  spare.hull = after(spare.hull, dmg);
  spare.jolt = JOLT;
  p.inv = Math.max(p.inv, dot ? 0.3 : 0.2);
  showHull(p, dmg);
  return true;
}
