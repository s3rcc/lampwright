// The course of a place: enter -> fight -> clear, or enter -> quiet. What happens in a fight is up to its type.
// 'down' and 'won' only wait: bossfight.js and the modes have already planned what comes next.
import { G, later } from '../../core/state.js';
import { audio, music } from '../../core/audio.js';
import { emit } from '../../core/events.js';
import { ROOM_STATE } from '../../constants/rooms.js';
import { cure } from '../afflict.js';
import { heal } from '../combat/blows.js';
import { grade, tickGrowth } from '../growth.js';
import { addAsh } from '../purse.js';
import { placeGift, safeSpot } from '../rewards/gifts.js';
import { openDoors } from './doors.js';
import { spendOwed } from './owed.js';
import { ROOM_TYPES } from './room-types.js';

const ARRIVED = 0.75; // seconds until a place begins
const FIRST_LOOK = 0.9; // and until a fight can be won

/** every frame of a place in this state */
const ROOM_STATES = {
  [ROOM_STATE.ENTER](r) {
    const type = ROOM_TYPES[r.type];
    if (r.t <= ARRIVED || G.swap || G.cine || !type) return;
    // the host's room decides when a fight begins; a quiet room has nothing to decide
    if (type.quiet ? G.net.guest || G.net.ready() : !G.net.guest && G.net.ready()) type.begin(r);
  },

  [ROOM_STATE.FIGHT](r) {
    const type = ROOM_TYPES[r.type];
    if (r.t <= FIRST_LOOK || G.net.guest || !type) return;
    const live = G.enemies.reduce((n, e) => n + (e.dead ? 0 : 1), 0);
    if (type.fight(r, live)) (type.won || clearRoom)();
  },
};

export function updateRun(dt) {
  const r = G.run;
  if (!r) return;
  if ((!G.player.dead || G.net.on) && r.state !== ROOM_STATE.WON) G.runStats.time += dt;
  r.t += dt;
  if (r.state === ROOM_STATE.FIGHT && !G.cutscene) r.fightT += dt;
  tickGrowth(dt);
  ROOM_TYPES[r.type]?.tick?.(r, dt);
  ROOM_STATES[r.state]?.(r);
  G.dark += ((G.darkT || 0) - G.dark) * Math.min(1, dt * 1.5);
}

export function clearRoom() {
  const r = G.run;
  const p = G.player;
  r.state = ROOM_STATE.CLEAR;
  r.cleared = true;
  for (const q of G.proj) if (q.own) q.life = 0;
  G.haz.length = 0;
  G.zones = G.zones.filter((z) => !z.own);
  G.slow = 0.3;
  G.slowT = 0.45;
  audio.play('clear', { v: 0.7 });
  music.target = 0.25;
  G.bosses = null;
  p.nova = Math.min(100, p.nova + 4);
  if (p.st.roomHeal) heal(p.st.roomHeal);
  addAsh(1 + r.realm);
  cure();
  emit('fightWon');
  grade();
  ROOM_TYPES[r.type].pay?.(r);
  if (r.done) return; // that was the last fight: the mode has planned what comes now
  const q = (r.due = r.reward);
  later(r.owed.length || r.carry.length ? 1 : 0.65, () =>
    spendOwed(() => {
      const c = safeSpot();
      placeGift(c.x, c.z, q, () => {
        openDoors();
      });
    }),
  );
}
