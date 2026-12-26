// What everybody has standing before the One-Armed Saint (src/game/saint/floor.js). Each player says what is put down
// there and what is gone. A friend who wants something asks whoever it belongs to, and nobody else decides it.
import { forgetTheirs, handOver, theirsGone } from '../../game/saint/floor.js';
import { friendLays } from '../../game/saint/saint.js';
import { kept } from '../../game/spare/spares.js';
import { link } from '../link.js';
import { session, on } from './session.js';
import { hear, num, tell, tellAll } from './messages.js';

const FAR = 99; // metres: no place is as wide
const KEYS = 1e6;
const round = (v) => +v.toFixed(2);

/** something of this player's stands there now */
export function laid(q) {
  const { id, left, hull } = q.spare;
  tellAll('laid', { k: q.key, i: id, l: round(left), h: round(hull), x: round(q.x), z: round(q.z), f: +q.falls });
}

/** and is gone. to: the friend who has it now, or null */
export const took = (q, to) => tellAll('took', { k: q.key, to });

export function wants(q) {
  const f = session.friends.get(q.who.id);
  if (f) tell(f, 'want', { k: q.key });
}

const key = (m) => num(m.k, 0, KEYS, -1);

hear('laid', {}, (m, f) => {
  const spare = kept({ id: m.i, left: m.l, hull: m.h });
  if (!spare || !f.hero) return;
  const who = { id: f.id, name: f.name, hid: f.hid, aspect: f.asp };
  friendLays(who, key(m), spare, num(m.x, -FAR, FAR), num(m.z, -FAR, FAR), !!m.f);
});

hear('took', {}, (m, f) => theirsGone(f.id, key(m), m.to === link.me));

hear('want', {}, (m, f) => {
  const q = !f.dead && handOver(key(m), f.name);
  if (q) took(q, f.id);
});

on('gone', (f) => forgetTheirs(f.id));
