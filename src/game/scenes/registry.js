// Every scene a run can begin and end with, by id. Which one is shown is decided in choose.js, how it runs in play.js.

/** the moments that have scenes. facts.js says what is known at each */
export const MOMENT = Object.freeze({
  PROLOGUE: 'prologue', // the first time the game is played
  LEAVE: 'leave', // off the isle, down the gate or up the Spire
  START: 'start', // the first chamber of a descent, or the hall at the foot of the Spire
  REALM: 'realm', // the first chamber of the next realm
  RESUME: 'resume', // back into a run that was put aside
  WON: 'won', // the last boss is down, below or on the roof
  LOST: 'lost', // the light is out for good
  HOME: 'home', // back on the isle after a run
});

/** @type {Record<string, SceneDef>} */
export const SCENES = {};

/**
 * @typedef {object} SceneDef
 * @property {string[]} at the moments it can be shown at
 * @property {boolean} [party] for two heroes or more; without it, for one
 * @property {(f: object) => number} [weight] how likely it is with these facts; 0 is never. 1 without it
 * @property {(f: object) => boolean} [must] when true, it goes before all scenes that are not
 * @property {(f: object, heroes: import('./cast.js').Double[]) => Generator} play heroes[0] is the one of this screen
 */
export function scene(id, def) {
  if (SCENES[id]) throw new Error(`two scenes are called ${id}`);
  SCENES[id] = def;
}
