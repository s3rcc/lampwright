// The words the game uses for places and what happens in them. They are written into saves and sent to friends, so a
// value may never change; the name in front of it may.

/** what kind of place it is. What each does: game/run/room-types.js */
export const ROOM_TYPE = Object.freeze({
  COMBAT: 'combat',
  ELITE: 'elite',
  GUARDIAN: 'mini',
  BOSS: 'boss',
  SHOP: 'shop',
  EVENT: 'event',
  REST: 'rest', // a landing of the Spire
  ROADS: 'roads', // two roads into one fight, for two heroes or more
  FORTUNE: 'fortune', // the One-Armed Saint, halfway through a realm
  VIGIL: 'vigil', // one lamp in the dark, kept alight through wave after wave
  VOYAGE: 'voyage', // a stretch of drowned road, and a ferry to see to its end
  STAR: 'star', // where the ferry is going
  REALM: 'realm', // only on doors: the way into the next realm
});

/** how far a place has come. What happens in each: game/run/room-states.js */
export const ROOM_STATE = Object.freeze({
  ENTER: 'enter',
  FIGHT: 'fight',
  CLEAR: 'clear',
  QUIET: 'quiet', // nothing to fight here
  DOWN: 'down', // a boss has fallen
  WON: 'won',
});

/** what a vote to begin is called among the votes for doors, which are counted from 0 (net/coop/gates.js). It is sent */
export const READY = 7;

/** the realms of a descent, from the top */
export const REALM_ORDER = Object.freeze(['wood', 'brass', 'abyss']);
export const ROOMS_PER_REALM = 8;
