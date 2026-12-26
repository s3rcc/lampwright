// How the hero of this screen is doing in the run: what the cards of a shared run show, and what friends are told.
import { G } from '../core/state.js';
import { AFF } from './afflict.js';
import { BOONS } from './boons.js';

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

// ------------------------------------------------------------ what one hero did, once the run is over
/**
 * name -> the number at the end. Friends are told each of them once (net/coop/account.js); a screen that shows one is
 * src/ui/pages/end.js
 */
export const ACCOUNT = {
  time: (st) => Math.floor((st.won && st.end) || st.time),
  rooms: (st) => st.rooms || 0,
  kills: (st) => st.kills || 0,
  dealt: (st) => Math.round(st.dmg || 0),
  taken: (st) => Math.round(st.taken || 0),
  lvl: (st) => st.lvl || 1,
  streak: (st) => st.streak || 0,
  flawless: (st) => st.flawless || 0,
  gold: (st) => st.gold || 0,
  downs: () => G.run?.downs || 0,
  assists: () => G.run?.assists || 0,
};

/** the hero of this screen: who they were, their numbers, and the Kindling in each of their five powers */
export function account(st) {
  const p = G.player;
  const a = { hid: p.hid, asp: p.aspect.id, boons: p.boons.map((b) => b.id).filter((id) => BOONS[id]?.slot) };
  for (const k in ACCOUNT) a[k] = ACCOUNT[k](st);
  return a;
}
