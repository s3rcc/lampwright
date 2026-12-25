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
import { SPARES, after, fresh, isUsedUp, isWorn } from './spares.js';
import { might } from './votives.js';

const AGAIN = 0.35; // seconds until it can be changed once more
const CLEAR = 1.1; // seconds of safety for whoever is thrown out of a wreck

/** what is in their hands instead of their own weapon, or null */
export const drawn = (p) => (p.spare?.out ? p.spare.def : null);

/** nothing is used up where nobody fights: a swing at a jar is free */
const fighting = () => G.run?.state === ROOM_STATE.FIGHT;

/** the model that goes with what they hold. It takes the pose over, so the change is one movement */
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
  was.free();
  p.rig = rig;
  p.r = drawn(p)?.r || p.ownR;
}

/** gives them one, in place of what they had. Its model is built now, not in the middle of a fight */
export function giveSpare(p, id) {
  if (p.spare?.out) p.stop();
  stow(p);
  p.spare = fresh(SPARES[id]);
  heroRig(p.hid, p.aspect, id).free();
  emit('spareTaken', p.spare);
}

export function stow(p) {
  if (!p.spare?.out) return;
  p.spare.out = false;
  dress(p);
}

/** the button: out, or away */
export function swap(p) {
  if (!p.spare || p.captor || p.dashT > 0 || p.actKind === 'nova' || p.swapT > 0) return;
  p.swapT = AGAIN;
  p.stop();
  p.combo = 0;
  p.spare.out = !p.spare.out;
  dress(p);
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
  if (spare.def.burns) {
    if (fighting()) spare.left = after(spare.left, dt);
    showSmoke(p, spare, dt);
  }
  if (isUsedUp(spare) && (isWorn(spare.def) || !p.act)) breakSpare(p);
}

function breakSpare(p) {
  const { def } = p.spare;
  p.stop();
  stow(p);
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
  p.inv = Math.max(p.inv, dot ? 0.3 : 0.2);
  showHull(p, dmg);
  return true;
}
