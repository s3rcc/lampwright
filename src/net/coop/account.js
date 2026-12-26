// What everybody did in the run that has just ended. Each tells the others once, and it is kept until the next shared run,
// so it can still be read when they have gone home or left the room.
import { G } from '../../core/state.js';
import { emit, on as onNews } from '../../core/events.js';
import { BOONS } from '../../game/boons.js';
import { HEROES } from '../../game/heroes.js';
import { ACCOUNT, TALLY, account } from '../../game/tally.js';
import { link } from '../link.js';
import { hear, list, num, own, tellAll } from './messages.js';
import { on, session } from './session.js';

const MOST = 1e9; // of anything that is counted
const POWERS = 5;

const told = new Map(); // player id -> account

export const accounts = () => [...told.values()];

/** what a friend's browser wrote, as far as it can be believed. A number that is missing stays missing */
export function readAccount(m) {
  const h = own(HEROES, m.hid) ? HEROES[m.hid] : HEROES.maren;
  const a = {
    hid: h.id,
    asp: (h.aspects.find((q) => q.id === m.asp) || h.aspects[0]).id,
    boons: list(m.boons, POWERS).filter((id) => own(BOONS, id) && BOONS[id].slot),
  };
  for (const k in ACCOUNT) if (Number.isFinite(m[k])) a[k] = Math.floor(num(m[k], 0, MOST));
  return a;
}

/** a friend who has not told yet, or whose game does not know how to: what their card showed last */
const fromCard = (f) => ({
  ...Object.fromEntries(Object.keys(TALLY).map((k) => [k, f[k]])),
  hid: f.hid,
  asp: f.asp?.id,
  boons: [],
});

const keep = (f, a) => told.set(f.id, { ...a, id: f.id, name: f.name });

on('run', () => told.clear());

onNews('runEnded', (st) => {
  if (!st.coop || !link.on) return;
  for (const f of session.friends.values()) if (f.hero && f.place !== 0 && !told.has(f.id)) keep(f, fromCard(f));
  tellAll('account', account(st));
});

hear('account', { when: 'always' }, (m, f) => {
  if (!G.runStats?.coop) return; // this player has no part in that run
  keep(f, readAccount(m));
  emit('accountTold');
});
