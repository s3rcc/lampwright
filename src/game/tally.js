// How the hero of this screen is doing in the run: what the cards of a shared run show, and what friends are told.
import { G } from '../core/state.js';
import { AFF } from './afflict.js';

const AILS = Object.keys(AFF);

/** afflictions as one number, a bit for each */
export const packAils = (aff) => AILS.reduce((bits, id, i) => (aff?.[id] ? bits | (1 << i) : bits), 0);

/** and back: their ids */
export const ailsOf = (bits) => AILS.filter((_, i) => bits & (1 << i));

/** name -> the number now. A new entry is sent to friends by itself (NUMBERS in net/coop/friend.js) */
export const TALLY = {
  kills: () => G.runStats?.kills || 0,
  downs: () => G.run?.downs || 0,
  assists: () => G.run?.assists || 0,
  dealt: () => Math.round(G.runStats?.dmg || 0),
  streak: () => G.run?.streak || 0,
  ails: () => packAils(G.player?.aff),
};
