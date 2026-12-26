// Playing together, seen from the game's side. This file knows nothing about networks: it holds how the game grows
// with the number of heroes, and the list of questions the game asks about them.
import { G } from '../core/state.js';
import { clamp } from '../core/utils.js';

/**
 * How fights grow, by heroes in the run. These multiply the numbers of the chosen difficulty (rules.js).
 * hp: life and armour of ordinary foes. boss: the same for bosses and guardians, who are always outnumbered.
 * count: foes in a wave. cap: more of one rank allowed in a wave. crown: chance of a Crowned foe.
 * haste: how much faster foes act. dmg: how hard they hit. atk: how many may attack at once.
 */
export const PARTY = [
  { hp: 1, boss: 1, count: 1, cap: 0, crown: 1, haste: 0, dmg: 1, atk: 0 },
  { hp: 1.35, boss: 2, count: 1.4, cap: 1, crown: 1.3, haste: 0.05, dmg: 1.1, atk: 2 },
  { hp: 1.65, boss: 3.1, count: 1.75, cap: 2, crown: 1.6, haste: 0.09, dmg: 1.2, atk: 4 },
  { hp: 1.95, boss: 4.3, count: 2.05, cap: 3, crown: 1.9, haste: 0.13, dmg: 1.3, atk: 6 },
];
/** foes in one wave, however many heroes: more than this is noise, and too much for a slow computer */
export const CROWD = 18;

/** the row for the heroes in this run */
export const party = () => PARTY[clamp(G.net.heads, 1, PARTY.length) - 1];

const nothing = () => {};

/**
 * Everything the game asks of co-op. This is the answer for one player; src/net/coop gives the other one.
 * A new question gets its solo answer here first, so the game never has to ask whether anybody else is there.
 */
export const SOLO = {
  on: false, // in a room with friends
  live: false, // in a run with them
  shared: false, // time belongs to everybody: no pause, no slow motion
  guest: false, // in a run somebody else hosts: their machine plays the foes
  heads: 1, // heroes in the run
  heroes: null, // every hero foes may go for; null when there is only this one

  /** asked before a run starts. false: this player does not start runs here */
  start: () => true,
  /** a place is about to be built from this seed */
  room: nothing,
  /** has everybody arrived? No fight begins before */
  ready: () => true,
  /** a door was chosen. true: somebody else decides when it opens */
  vote: () => false,
  /** the player gave the run up */
  quit: nothing,
  /** the hero has fallen. true: it is not over yet */
  down: () => false,

  spawned: nothing, // (foe)
  fell: nothing, // (foe, what killed it)
  falls: nothing, // (boss): it is down, and will get up again (run/relight.js)
  rises: nothing, // (the old body, the new one)
  smashed: nothing, // (breakable, angle)
  /** whom a foe goes for */
  target: () => null,
  /** the friends of this run as a scene shows them: { hid, hero, aspect, col, name, x, z, yaw, dead } and their TALLY */
  crew: () => [],
  /** what the others of the run that has just ended did in it, as account() in tally.js tells it, with id and name */
  accounts: () => [],
  /** the hero closest to a point */
  near: () => null,
  /** foes on a guest's screen, once a frame */
  foes: nothing,
  /** a blow or an affliction for a friend's hero */
  hurt: () => false,
  afflict: () => false,

  // foes that hold a hero (foes/seize.js)
  seized: nothing, // (foe, hero): the host's word that it has them
  released: nothing, // (foe)
  freeing: nothing, // (foe): a guest has struck it

  // the lamps of Two Roads (run/two-roads.js)
  lamp: nothing, // (which, 'clear' | 'lit'): the host's word on it
  /** a lamp is used. true: the host has been asked to light it */
  light: () => false,

  // the lamp of a Vigil (run/watch.js)
  oil: nothing, // (how much, wave): the host's word on it
  guardian: nothing, // (foe): it has come

  // the Last Ferry (run/ferry.js)
  ferry: nothing, // (everything about it): the host's word
  /** something is to be done on board: what, and with which seep. true: the host has been asked */
  deck: () => false,
  mends: nothing, // (whether): this player is at work on the hull
  /** the run is lost for everybody, though heroes still stand. false: there is nobody to tell */
  over: () => false,

  // what stands before the One-Armed Saint (saint/floor.js)
  laid: nothing, // (thing): something of this player's stands there
  took: nothing, // (thing, id of the friend who has it now, or null)
  wants: nothing, // (thing): this player would like what belongs to a friend

  emoji: nothing, // (id): this player shows one over their head
};

G.net = SOLO;
