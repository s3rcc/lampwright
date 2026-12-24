// Who of the two waits at the end of a hall. No chance in it: the same save always gives the same answer, so nothing
// drawn at random afterwards moves.
import { REALM_ORDER } from '../../constants/rooms.js';
import { BOSSES } from '../bosses.js';

/**
 * somebody new as long as there is one, then turn about
 * @param {string[]} pair ids of the bosses of a hall
 * @param {Object<string, number>} met the ones this player has stood before
 * @param {string} [last] the one who waited there last time
 */
export const whoseTurn = (pair, met, last) => pair.find((id) => !met[id]) || pair.find((id) => id !== last) || pair[0];

/** one for each realm, from the halls a run will end them in */
export const chooseLairs = (themes, { met = {}, lastBoss = {} }) =>
  themes.map((halls) => whoseTurn(BOSSES[halls[1]], met, lastBoss[halls[1]]));

/** who waits in this realm. A run saved before there were two, or an older host, knows only the first */
export const lairOf = (run) => {
  const pair = BOSSES[run.themes[run.realm][1]];
  const id = run.lairs?.[run.realm];
  return pair.includes(id) ? id : pair[0];
};

/** remember them, so that the other one is next */
export const noteLair = (run, save) => {
  const hall = run.themes[run.realm][1];
  (save.lastHall ||= {})[REALM_ORDER[run.realm]] = hall;
  (save.lastBoss ||= {})[hall] = lairOf(run);
};
