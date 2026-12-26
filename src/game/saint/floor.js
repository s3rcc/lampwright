// What stands before the Saint until somebody takes it. Nothing goes away because something else falls: everybody may
// have five things there, and only the sixth sends the oldest back into the dark. Whoever takes one with a full hand
// puts down what they had.
// Friends see each other's things, and may take them after five seconds. Whoever a thing belongs to has the last word
// on it: a friend's game asks, and theirs hands it over, so that no thing ends up in two hands.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { hypot, rgb } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { addInteractable, removeInteractable } from '../interactables.js';
import { giveSpare } from '../spare/hand.js';
import { isWorn, kept, toKeep } from '../spare/spares.js';
import { tr } from '../../lang/index.js';
import { beacon, sink, standing } from './prizes.js';

export const MOST = 5; // things of one player
export const FREE = 5; // seconds that a thing is only for whoever it belongs to
const LATE = 1; // a clock on another machine may be ahead by so much
const AGAIN = 1; // seconds until a friend is asked once more

/** oldest first. who: the friend it belongs to, null for this player's own; key: its number among theirs */
let things = [];
let keys = 0;

const of = (id) => things.filter((q) => (q.who?.id ?? null) === id);
const find = (id, key) => of(id).find((q) => q.key === key);

/** ids of what this player has standing here */
export const ownIds = () => of(null).map((q) => q.id);

/** where something comes from that is only put down: out of somebody's hands */
export const held = ({ x, z }, yaw) => ({ x, y: 1.2, z, yaw });

/** how much floor it needs, as a radius */
export const widthOf = (def) => (isWorn(def) ? 1.35 : 0.85);

/** nothing else stands so near that the two could not be told apart */
export const isClear = (x, z, def) => things.every((q) => hypot(q.x - x, q.z - z) >= widthOf(def) + widthOf(q.def));

/** seconds until this player may take it */
export const waitFor = (q) => (q.who ? Math.max(0, FREE - q.t) : 0);

export function clearFloor() {
  for (const q of things) q.model.rig.free();
  things = [];
}

const amount = ({ def, left, hull }) =>
  isWorn(def)
    ? tr('spare.fuel', { n: Math.ceil(left), hull: Math.ceil(hull) })
    : tr('spare.blows', { n: Math.ceil(left) });

/** what the prompt says about it */
function about(q) {
  const wait = Math.ceil(waitFor(q));
  if (wait) return tr('saint.theirs', { name: q.who.name, n: wait });
  const had = G.player.spare?.def;
  return [
    q.who && tr('saint.left', { name: q.who.name }),
    `${q.def.d}. ${amount(q.spare)}`,
    had && tr('saint.instead', { name: had.name }),
  ]
    .filter(Boolean)
    .join('. ');
}

/**
 * o: key, who, spare, from (where it comes from: { x, y, z, yaw }), x, z, falls (out of the Saint; else it was put down)
 */
function put(o) {
  const { x, z, from, spare, who, falls } = o;
  const { def } = spare;
  const c = rgb(def.c);
  const base = G.arena.hAt(x, z);
  const model = standing(def, from, { x, z }, base, { falls, wearer: who || G.player });
  const q = {
    ...o,
    id: def.id,
    def,
    model,
    t: 0,
    asked: 0,
    r: isWorn(def) ? 2.3 : 1.9,
    label: def.name,
    get sub() {
      return about(q);
    },
    mark: who ? '' : def.icon, // nobody needs an arrow to what is not theirs
    own: 1,

    draw(dt) {
      q.t += dt;
      const near = G.interact === q;
      model.draw(q.t, dt, near);
      beacon(x, z, c, { near, big: isWorn(def), mine: !who, t: q.t });
    },

    act: () => take(q),
  };
  things.push(q);
  return addInteractable(q);
}

function remove(q) {
  removeInteractable(q);
  things = things.filter((o) => o !== q);
}

/** back into the dark it came from */
function lose(q) {
  remove(q);
  sink(q.model);
}

function lift(q) {
  remove(q);
  q.model.rig.free();
  const c = rgb(q.def.c);
  fx.wave(q.x, q.z, 3, c, 0.4);
  fx.burst({ n: 16, x: q.x, z: q.z, y: 1.2, c, sp: 4, up: 5, grav: 8, life: 0.6, size: 0.14 });
}

/** the sixth thing of somebody is one too many */
const makeRoom = (id) => {
  for (const q of of(id).slice(0, Math.max(0, of(id).length - MOST + 1))) lose(q);
};

// ------------------------------------------------------------ this player's own
/** something of theirs comes to stand at x, z */
export function lay(spare, from, x, z, falls = true) {
  makeRoom(null);
  const q = put({ key: ++keys, who: null, spare, from, x, z, falls });
  G.net.laid(q);
  return q;
}

/** no floor is left for another one: the oldest goes, and says where it stood */
export function giveWay() {
  const [q] = of(null);
  if (!q) return null;
  lose(q);
  G.net.took(q, null);
  return q;
}

function take(q) {
  if (waitFor(q)) {
    audio.play('uiNo');
  } else if (!q.who) {
    G.net.took(q, null);
    hold(q);
  } else if (q.t >= q.asked) {
    q.asked = q.t + AGAIN;
    G.net.wants(q);
  }
}

/** into the second hand with it, and what was in there takes its place on the floor */
function hold(q) {
  const p = G.player;
  const had = kept(toKeep(p.spare));
  lift(q);
  giveSpare(p, q.id, q.spare);
  audio.play('boon', { v: 0.6 });
  G.ui.toast(q.label, tr('saint.taken'));
  if (had) lay(had, held(p, p.aim || 0), q.x, q.z, false);
}

/** a friend asks for something of this player's. What they get, or null if they may not have it */
export function handOver(key, name) {
  const q = find(null, key);
  if (!q || q.t < FREE - LATE) return null;
  lift(q);
  G.ui.toast(q.label, tr('saint.gone', { name }));
  return q;
}

// ------------------------------------------------------------ what belongs to friends
/** who: { id, name, hid, aspect } */
export function layTheirs(who, key, spare, from, x, z, falls) {
  if (find(who.id, key)) return;
  makeRoom(who.id);
  put({ key, who, spare, from, x, z, falls });
}

/** something of a friend is gone. mine: into this player's hand */
export function theirsGone(id, key, mine) {
  const q = find(id, key);
  if (!q) return;
  if (mine) hold(q);
  else lift(q);
}

/** they have left, and what was theirs goes with them */
export function forgetTheirs(id) {
  for (const q of of(id)) lose(q);
}
