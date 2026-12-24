// The ways to play. A mode is one object, registered under its name; the rest of the game asks the mode of the run
// under way and never which one it is. A new mode is a new file beside run/descent.js and run/spire.js, one line in
// content.js, and its name in constants/modes.js.
import { G } from '../core/state.js';
import { GAME_MODE } from '../constants/modes.js';

/**
 * What a mode has to answer:
 *   start(options)       begin a run, from the isle
 *   setUp(run, options)  what the mode writes into a fresh run; also called for a friend who joins one
 *   enter(door)          walk through a door that does not say itself where it leads
 *   bossOf(run)          id of the boss waiting in this place
 *   realmOf(run)         the realm a fallen boss counts for, or null
 *   onBossMet(run)       a boss has shown itself
 *   payForBoss(run)      what everybody gets the moment a boss falls
 *   afterBoss(run)       where it goes from there: a gift and a door, or the end
 *   lose(run)            the last light is out
 *   home                 where on the isle its runs end: the word enterHub() takes
 */
const NEEDS = ['start', 'setUp', 'enter', 'bossOf', 'realmOf', 'onBossMet', 'payForBoss', 'afterBoss', 'lose'];
const MODES = new Map();

export function registerMode(id, mode) {
  const missing = NEEDS.filter((k) => typeof mode[k] !== 'function');
  if (missing.length) throw new Error(`mode ${id} does not answer: ${missing.join(', ')}`);
  MODES.set(id, mode);
}

export const modeNamed = (id) => MODES.get(id) || MODES.get(GAME_MODE.DESCENT);

/** a new mode writes its name into run.mode; the first two are told apart by run.rush, as in every saved run */
export const modeOf = (run) => modeNamed(run?.mode || (run?.rush ? GAME_MODE.SPIRE : GAME_MODE.DESCENT));
export const currentMode = () => modeOf(G.run);
export const startMode = (id, options = {}) => modeNamed(id).start(options);
export const bossOf = (run) => modeOf(run).bossOf(run);
