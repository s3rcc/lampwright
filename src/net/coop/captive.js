// A hero in a foe's grip (src/game/foes/seize.js). The host says who is taken and who is free again; a guest tells it
// when they have struck a foe that holds a friend. Everybody sees whom to help, and for how long it will last.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { C } from '../../game/combat/colors.js';
import { showSeized, showFreed } from '../../game/combat/feedback.js';
import { take, drop, release, heldFor, REEL } from '../../game/foes/seize.js';
import { link } from '../link.js';
import { session, on } from './session.js';
import { hear, tellAll, tellHost } from './messages.js';
import { foeBy } from './foes.js';

let held = new Map(); // foe -> hero, as far as this screen has shown it

const forget = () => {
  held = new Map();
  G.player.captor = null;
  for (const f of session.friends.values()) f.captor = null;
};
on('run', forget);
on('place', forget);

/** the host's word to everybody */
export const seized = (foe, hero) => tellAll('seize', { u: foe.uid, who: hero.remote ? hero.id : link.me });
export const released = (foe) => tellAll('loose', { u: foe.uid });

/** a guest has struck a foe that holds somebody else */
export const freeing = (foe) => tellHost('free', { u: foe.uid });

hear('seize', { from: 'host' }, (m) => {
  const foe = foeBy(m.u);
  const mine = m.who === link.me;
  const hero = mine ? G.player : session.friends.get(m.who);
  if (!foe || foe.dead || !hero) return;
  // on their own screen they had already dashed out of the way
  if (mine && (hero.dead || hero.inv > 0)) return void tellHost('slip', { u: foe.uid });
  take(foe, hero);
});

hear('loose', { from: 'host' }, (m) => {
  const foe = foeBy(m.u);
  if (foe) drop(foe);
});

hear('free', { from: 'guest' }, (m, f) => {
  const foe = foeBy(m.u);
  if (foe?.captive && foe.captive !== f) release(foe, REEL);
});

hear('slip', { from: 'guest' }, (m, f) => {
  const foe = foeBy(m.u);
  if (foe?.captive === f) release(foe);
});

/** once a frame, outside of what friends are shown: every screen draws this for itself */
export function show() {
  for (const [foe, hero] of held) {
    if (foe.captive === hero) continue;
    held.delete(foe);
    showFreed(hero);
  }
  for (const foe of G.enemies) {
    const hero = foe.captive;
    if (!hero || foe.dead) continue;
    if (!held.has(foe)) {
      held.set(foe, hero);
      showSeized(foe, hero);
    }
    if (hero !== G.player) beacon(foe, hero);
  }
}

/** strike here: gold as everything that helps, and a light that can be seen over a crowd */
function beacon(foe, hero) {
  const beat = 0.5 + Math.sin(G.real * 8) * 0.5;
  fx.ring(foe.x, foe.z, foe.r + 0.5 + beat * 0.3, C.gold, 1.1, 0.16);
  fx.shaft(foe.x, 0, foe.z, 0.9, 6, hero.col, 1.4);
}

/** what the interface tells the one who is held, or the friends who are not */
export function plea() {
  if (!session.live || G.mode !== 'run') return null;
  const p = G.player;
  const foe = p.captor || G.enemies.find((e) => e.captive && !e.dead);
  if (!foe || p.dead) return null;
  return { held: true, mine: foe === p.captor, name: foe.captive?.name, foe: foe.def.name, done: 1 - heldFor(foe) };
}
