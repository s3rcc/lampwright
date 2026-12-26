// News from one part of the game for whoever wants it. The teller does not know who listens, so neither has to import
// the other. Everything is called at once, in the order it was signed up.
//   foeKilled(foe, src, angle)   a foe has fallen
//   playerHurt(hero, foe)        the hero of this screen lost life; foe may be missing
//   playerDied()                 and has no wick left
//   fightWon()                   the last foe of a chamber has fallen, or its boss; in co-op everybody hears it
//   hullBroken(part)             a part of the Last Ferry has given way: 0 port, 1 starboard, 2 the keel
//   runEnded(stats)              a run is over and written down
//   accountTold()                a friend has told what they did in the run that has just ended
//   errandDone(errand)           somebody on the isle can be told
const listeners = {};

/** returns a function that signs off again */
export function on(event, handler) {
  (listeners[event] ||= []).push(handler);
  return () => {
    listeners[event] = listeners[event].filter((h) => h !== handler);
  };
}

export function emit(event, ...args) {
  for (const handler of listeners[event] || []) handler(...args);
}
