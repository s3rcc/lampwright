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

/**
 * Whoever is home before the others is out of the run at once: the straw partners in the house are this player's own.
 * Taken for the host's, they would wait for word of where they stand, stand nowhere, and turn the picture black.
 */
const below = () => session.live && G.mode === 'run';

export const hosting = () => below() && link.isHost;

/** not before the first place stands: until then nothing of the host's is here */
export const guesting = () => below() && link.on && !link.isHost && session.serial > 0;

/** where this player is: 0 the house, 1.. a place of the run, -1 nowhere friends could follow */
export const here = () =>
  G.mode === 'hub' ? 0 : G.mode === 'run' && session.live && !session.waiting ? session.serial : -1;

/** friends standing in the same place as this player */
export const beside = () => [...session.friends.values()].filter((f) => f.seen);

/**
 * the friends of this run for a scene. No two machines build a place in the same moment, and all have to see the same
 * people in it: so friends count who are a place behind or have just arrived, and at the first place all in the room.
 * When the run is over, it is whoever was last seen here
 */
const coming = (f) => session.live && (session.serial === 1 || f.place >= session.serial - 1);

export const crew = () =>
  [...session.friends.values()]
    .filter((f) => f.hero && (f.seen || coming(f)))
    .map((f) => ({ ...f, name: f.name, aspect: f.asp }));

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
