// Going on together. Everybody walks to the door they want; the party moves when all have chosen. A door can be
// changed or let go again. When most are ready a countdown starts, slower while somebody is still choosing a gift.
// Whoever has not taken their gift by then keeps it for later (keepGifts in rewards/gifts.js).
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { fx } from '../../render/fx.js';
import { C } from '../../game/combat/colors.js';
import { READY, ROOM_STATE } from '../../constants/rooms.js';
import { keepGifts } from '../../game/rewards/gifts.js';
import { goThrough } from '../../game/run/doors.js';
import { ROOM_TYPES } from '../../game/run/room-types.js';
import { link } from '../link.js';
import { session, hosting, on } from './session.js';
import { hear, tellAll, tellHost, num, list } from './messages.js';
import { tr } from '../../lang/index.js';

const WAIT = 30; // seconds the last ones get once at least half are ready
const PATIENT = 1 / 3; // speed of the countdown while one of them has a gift or a menu open
const SETTLE = 0.6; // everybody has chosen: a breath, so the last vote is seen
const OPEN = [ROOM_STATE.CLEAR, ROOM_STATE.QUIET, ROOM_STATE.DOWN]; // states of a place in which it may be left

/** what the interface shows: who chose which door, how many there are, and the seconds left (null: no hurry) */
export const gate = { votes: new Map(), of: 0, left: null };

let left = WAIT;
let calm = 0;
let told = '';

function reset() {
  gate.votes = new Map();
  gate.of = 0;
  gate.left = null;
  left = WAIT;
  calm = 0;
}

on('place', () => {
  reset();
  told = '';
});
on('gone', (f) => gate.votes.delete(f.id));

/** what begins here when everybody is ready, and its words (start in game/run/room-types.js) */
const toStart = () => ROOM_TYPES[G.run.type].start;

const cast = (id, door) => {
  if (door < 0) gate.votes.delete(id);
  else gate.votes.set(id, door);
};

/** the player used a door. Using the same one again takes the choice back */
export function vote(door) {
  if (!session.live || (link.isHost && !session.party.size)) return false; // nobody to wait for
  if (door < 0) return true;
  const back = gate.votes.get(link.me) === door;
  if (back) G.ui.toast(tr('coop.vote.notYet'), tr('coop.vote.youAreNoLonger'));
  else G.ui.toast(tr('coop.vote.ready'), door === READY ? toStart().vote() : tr('coop.vote.theGateOpensWhen'));
  audio.play(back ? 'uiNo' : 'ready', { v: 0.6 });
  cast(link.me, back ? -1 : door);
  if (!link.isHost) tellHost('vote', { i: back ? -1 : door });
  return true;
}

hear('vote', { from: 'guest' }, (m, f) => {
  if (Number.isInteger(m.i) && m.i < 8 && session.party.has(f.id)) cast(f.id, m.i);
});

hear('votes', { from: 'host' }, (m) => {
  gate.votes = new Map(list(m.v, 4).filter((q) => Array.isArray(q) && Number.isInteger(q[1])));
  gate.of = num(m.n, 1, 4, 1);
  gate.left = Number.isFinite(m.l) ? num(m.l, 0, 99) : null;
});

/** most votes win; the host's breaks a tie */
function favourite() {
  const n = new Map();
  for (const [id, door] of gate.votes) n.set(door, (n.get(door) || 0) + (id === link.me ? 1.5 : 1));
  return [...n].sort((a, b) => b[1] - a[1])[0][0];
}

function share() {
  const key = JSON.stringify([[...gate.votes], gate.of, gate.left]);
  if (key === told) return;
  told = key;
  tellAll('votes', { v: [...gate.votes], n: gate.of, l: gate.left });
}

/** the host counts */
export function count(dt) {
  if (!hosting() || !session.party.size || G.swap || !OPEN.includes(G.run.state)) return;
  const who = [link.me, ...session.party];
  const late = who.filter((id) => !gate.votes.has(id));
  const ready = who.length - late.length;
  gate.of = who.length;
  if (!late.length) {
    calm += dt;
  } else {
    calm = 0;
    if (ready && ready >= who.length / 2) {
      const busy = late.some((id) => (id === link.me ? G.ui.busy : session.friends.get(id)?.busy));
      left -= dt * (busy ? PATIENT : 1);
    } else {
      left = WAIT;
    }
  }
  gate.left = late.length && left < WAIT ? Math.max(0, Math.ceil(left)) : null;
  share();
  if (calm < SETTLE && left > 0) return;
  const door = favourite();
  if (door === READY) {
    reset();
    share();
    toStart().go();
    return;
  }
  const q = G.run.doors?.[door];
  if (!q) return;
  keepGifts();
  G.ui.close(true);
  G.player.locked = 1;
  goThrough(q);
}

/** the lamp of a Vigil or the bell of a ferry as if it were a door, seen from the camera */
function lampAt() {
  const [x, z] = G.arena.spots?.lamp || [];
  return Number.isFinite(x) ? { x: x + 1, z: z + 1, nx: Math.SQRT1_2, nz: Math.SQRT1_2 } : null;
}

/** a light over the door for everybody who has chosen it */
export function drawVotes() {
  const at = {};
  for (const [id, door] of gate.votes) {
    const d = door === READY ? lampAt() : G.run?.doors?.[door]?.d;
    if (!d) continue;
    const c = id === link.me ? G.player.col : session.friends.get(id)?.col || C.gold;
    const n = (at[door] = (at[door] || 0) + 1);
    const side = (n - 1) * 0.7 - 1.05;
    const x = d.x - d.nx * 0.4 - d.nz * side;
    const z = d.z - d.nz * 0.4 + d.nx * side;
    fx.orb(x, 2.3 + Math.sin(G.real * 3 + n) * 0.08, z, 0.3, c, 1);
    fx.glow(x, 2.3, z, 0.9, c, 0.7);
  }
}
