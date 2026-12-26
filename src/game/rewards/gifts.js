// Gifts: the chest one lies in, taking it, and what happens to those left behind.
import { G, later } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { hypot } from '../../core/utils.js';
import { addChest, loseChest, openChest, OPENING } from '../chests.js';
import { addInteractable, removeInteractable } from '../interactables.js';
import { dropGold } from '../setpieces.js';
import { tr } from '../../lang/index.js';
import { REWARDS, rewardColor, rewardIcon, rewardLine, rewardName, starOf } from './registry.js';

/** somewhere open, near the middle of the room but close to the hero */
export const safeSpot = () => {
  const a = G.arena;
  const p = G.player;
  let b = null;
  let bs = 1e9;
  for (const k of a.cells) {
    const x = a.X(k);
    const z = a.Z(k);
    const d = hypot(x - p.x, z - p.z);
    const s = hypot(x - a.cx, z - a.cz) * 0.6 + d;
    if (d > 2.4 && s < bs && a.free(x, z, 1.7) && !a.vents.some((v) => hypot(v.x - x, v.z - z) < 2.6)) {
      bs = s;
      b = { x, z };
    }
  }
  return b || a.randomPoint(1.2);
};

/** a gift, in its chest */
export function placeGift(x, z, rw, then, o = {}) {
  const r = G.run;
  if (r.due === rw) r.due = null;
  const c = rewardColor(rw);
  const ic = rewardIcon(rw);
  const box = addChest(x, z, c, ic, (rw.bonus || 0) >= 0.5);
  audio.play('boon', { v: 0.45 });
  if (rw.kind === 'boon') G.ui.near(starOf(rw).id);
  const it = {
    x,
    z,
    r: 2.4,
    label: rewardName(rw),
    sub: rewardLine(rw),
    c,
    box,
    mark: ic,
    own: 1,
    gift: rw,
    set: o.set, // gifts of one set: only one of them may be taken
  };
  it.draw = () => {
    box.near = G.interact === it;
  };
  it.act = () => {
    removeInteractable(it);
    openChest(box);
    r.taking = rw; // it is theirs from now on, whatever happens while the lid swings
    later(OPENING, () => {
      if (G.run !== r || r.taking !== rw) return;
      giveReward(
        rw,
        () => {
          G.player.recalc();
          then?.();
        },
        o,
      );
    });
  };
  return addInteractable(it);
}

/**
 * gifts of which only one may be taken; the chests of the others are lost with it
 * @param {[number, number][]} spots
 * @param {object[]} rewards as many
 * @param {string} set its name
 */
export function placeChoice(spots, rewards, set) {
  const its = [];
  const lose = () => {
    for (const o of its) {
      if (G.interactables.includes(o)) {
        loseChest(o.box);
        removeInteractable(o);
      }
    }
  };
  spots.forEach(([x, z], i) => its.push(placeGift(x, z, rewards[i], lose, { set })));
  for (const it of its) it.sub = tr('rush.landing.takeOneOfThe', { sub: it.sub });
}

/** the gifts nobody has opened here; of those that belong together only the first */
function unopened() {
  const sets = new Set();
  const left = [];
  for (const it of G.interactables) {
    if (it.gift && !sets.has(it.set)) left.push(it.gift);
    if (it.set) sets.add(it.set);
    it.gift = null;
  }
  return left;
}

/** whatever is still waiting to be taken here goes along to the next place. May be asked twice: nothing counts double */
export function keepGifts() {
  const r = G.run;
  if (!r) return;
  r.carry.push(...[r.taking, r.due, ...unopened()].filter(Boolean));
  r.taking = r.due = null;
}

/** a fight begins where gifts still stand: they are out of the way, and opened when it is won */
export function packGifts() {
  const its = G.interactables.filter((it) => it.gift);
  G.run.carry.push(...unopened());
  for (const it of its) {
    loseChest(it.box);
    removeInteractable(it);
  }
}

/** hands a reward over, whatever it is. o.bonus: better odds on top of its own */
export function giveReward(rw, done, o = {}) {
  const p = G.player;
  const r = G.run;
  r.taking = rw;
  if (rw.bonus && rw.kind !== 'boon') dropGold(p.x, p.z, 60);
  REWARDS[rw.kind].give({ p, r, reward: rw, bonus: o.bonus }, () => {
    r.taking = null;
    done();
  });
}
