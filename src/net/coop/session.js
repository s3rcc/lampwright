// What the co-op modules share: who is here, and how far the shared run has come.
import { G } from '../../core/state.js';
import { link } from '../link.js';

export const session = {
  friends: new Map(), // player id -> Friend
  live: false, // a shared run is under way
  serial: 0, // counts the places of this run; every message about a place carries it
  waiting: false, // the next place has been called but does not stand yet
  heads: 1, // heroes this run is balanced for
  party: new Set(), // ids of the friends who are in this run (host)
};

export const hosting = () => session.live && link.isHost;

/** not before the first place stands: until then the straw partners in the house are this player's own */
export const guesting = () => session.live && link.on && !link.isHost && session.serial > 0;

/** where this player is: 0 the house, 1.. a place of the run, -1 nowhere friends could follow */
export const here = () =>
  G.mode === 'hub' ? 0 : G.mode === 'run' && session.live && !session.waiting ? session.serial : -1;

/** friends standing in the same place as this player */
export const beside = () => [...session.friends.values()].filter((f) => f.seen);

// ------------------------------------------------------------ what every module may want to know
const lists = { run: [], place: [], came: [], gone: [], lone: [] };

/**
 * run: a shared run begins. place: a place of it is about to stand. came, gone: a friend has
 * joined or left the room (friend). lone: the host has fallen while everybody else had lost the line.
 * A module keeps its own state and clears it here, so nobody else has to know what it holds.
 */
export const on = (event, fn) => lists[event].push(fn);

export const emit = (event, v) => {
  for (const fn of lists[event]) fn(v);
};
