// Fetching things before anybody needs them. One line for all of it: what is needed soonest goes first, a few at a time,
// and nothing at all until the game can be played, because then the line belongs to what the start waits for.
// What is needed right now does not queue here; whoever needs it fetches it.
import { G } from './state.js';

/** soon: the first minute (sounds, menus). next: likely after that. someday: the rest of the game, while the line is idle */
export const SOON = 0;
export const NEXT = 1;
export const SOMEDAY = 2;

const LANES = [6, 3, 1]; // how many may be on their way when one of that kind sets off
const LOOK = 4000; // ms until it looks again whether friends still need the line

const queue = [[], [], []];
let going = 0;
let open = false;
let timer = 0;

/** a line the player pays for by the megabyte, or a slow one: then only what is needed soon is fetched */
export function thrifty(line = globalThis.navigator?.connection) {
  return !!line && (!!line.saveData || line.type === 'cellular' || /2g|3g/.test(line.effectiveType || ''));
}

function advance() {
  clearTimeout(timer);
  while (open) {
    const when = queue.findIndex((l) => l.length);
    if (when < 0 || going >= LANES[when]) return;
    if (when === SOMEDAY) {
      if (thrifty()) return;
      if (G.net?.on) {
        timer = setTimeout(advance, LOOK); // playing together comes first
        return;
      }
    }
    going++;
    Promise.resolve()
      .then(queue[when].shift())
      .catch(() => {}) // whoever needs it later asks again
      .finally(() => {
        going--;
        advance();
      });
  }
}

/** get: starts the fetching and returns a promise that ends with it */
export function fetchAhead(when, get) {
  queue[when].push(get);
  advance();
}

/** the game can be played: the line is free */
export function openAhead() {
  open = true;
  advance();
}
