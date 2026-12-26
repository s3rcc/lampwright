// Being seized: some foes take hold of one hero, who can do nothing until a friend strikes that foe. Only for several
// heroes: whoever stands alone is hurt instead. The host decides who is taken and who is freed (seize, release); take
// and drop do what was decided, on every machine.
import { G } from '../../core/state.js';
import { angOf, angTo, hypot } from '../../core/utils.js';
import { hurtHero } from '../combat/blows.js';
import { PROC } from '../combat/damage.js';
import { dmgOf, done } from './attacks.js';
import { move, steer } from './steering.js';
import { go } from './poses.js';

/** seconds until it lets go by itself */
export const HOLD = 7;
const SQUEEZE = { every: 1, m: 0.35 }; // seconds between, and the share of its blow each one is worth
const REST = 6; // seconds until the same foe may take somebody again
const SPARE = 8; // seconds in which the same hero is not taken again
const SAFE = 1; // seconds of safety after being freed
export const REEL = 1.2; // seconds it reels after a friend has struck it
const DRAG = 15; // metres a second towards its grip
const LATE = 2; // seconds after which a guest no longer waits for the host's word

/** heroes who could free this one */
export const helpersOf = (hero, heroes = G.net.heroes || []) =>
  heroes.filter((h) => h !== hero && !h.dead && !h.captor);

/** somebody must be left who can help, and nobody is taken twice in a row */
export const mayTake = (foe, hero, now, heroes) =>
  !hero.planks &&
  !foe.captive &&
  !(foe.restUntil > now) &&
  !hero.dead &&
  !hero.captor &&
  !(hero.inv > 0) &&
  !(hero.sparedUntil > now) &&
  helpersOf(hero, heroes).length > 0;

/** how much of the hold is over, 0 to 1 */
export const heldFor = (foe, now = G.time) => Math.min(1, Math.max(0, 1 - (foe.holdUntil - now) / HOLD));

/** only a friend's own blow frees somebody: not a fire that still burns, nor the dead who follow a hero */
export const frees = (foe, striker, src) => !!foe.captive && foe.captive !== striker && !!src && !PROC.has(src);

function struck(foe, src) {
  if (!frees(foe, G.player, src)) return;
  if (G.net.guest) G.net.freeing(foe);
  else release(foe, REEL);
}

/** it has hold of this hero from now on */
export function take(foe, hero) {
  foe.captive = hero;
  foe.holdUntil = G.time + HOLD;
  foe.squeezeAt = G.time + SQUEEZE.every;
  foe.onDamage = struck;
  foe.onDeath = () => (G.net.guest ? drop(foe) : release(foe));
  hero.captor = foe;
  if (hero.remote) return;
  hero.stop();
  hero.dashT = 0;
}

export function drop(foe) {
  const hero = foe.captive;
  if (!hero) return;
  foe.captive = null;
  foe.restUntil = G.time + REST;
  hero.captor = null;
  hero.sparedUntil = G.time + SPARE;
  if (!hero.remote) hero.inv = Math.max(hero.inv, SAFE);
}

/** true if it has them now */
export function seize(foe, hero) {
  if (!mayTake(foe, hero, G.time)) return false;
  take(foe, hero);
  G.net.seized(foe, hero);
  return true;
}

export function release(foe, reel = 0) {
  if (!foe.captive) return;
  drop(foe);
  foe.stagger = Math.max(foe.stagger, reel);
  G.net.released(foe);
}

/** the touch of an attack that seizes (strike and rush in attacks.js). Whoever cannot be taken is hurt */
export const grab = (foe, m) => (hero) => seize(foe, hero) || hurtHero(hero, dmgOf(foe, m), foe);

/** every frame, also while the foe is stunned: is it still worth holding on? */
export function squeeze(foe) {
  const hero = foe.captive;
  if (!hero) return;
  if (hero.dead || G.time > foe.holdUntil || !G.net.heroes?.includes(hero) || !helpersOf(hero).length) {
    release(foe);
  } else if (G.time > foe.squeezeAt) {
    foe.squeezeAt += SQUEEZE.every;
    hurtHero(hero, dmgOf(foe, SQUEEZE.m), foe, { dot: true });
  }
}

/** what it does with somebody in its grip: away from whoever could help, at this speed */
export function* carry(foe, pose, speed = 0) {
  done(foe); // others may attack meanwhile
  go(foe, pose);
  while (foe.captive) {
    const helper = helpersOf(foe.captive).sort((a, b) => away(foe, a) - away(foe, b))[0];
    if (helper && speed) {
      const flee = angOf(foe.x - helper.x, foe.z - helper.z);
      foe.yaw = angTo(foe.yaw, flee, 3 * foe.dt);
      move(foe, steer(foe, flee), speed);
    }
    yield;
  }
  go(foe, null);
}

const away = (a, b) => hypot(a.x - b.x, a.z - b.z);

/** the hero of this screen in a foe's grip, once a frame */
export function struggle(hero, dt) {
  const foe = hero.captor;
  if (foe.dead || !G.enemies.includes(foe) || G.time > foe.holdUntil + LATE) {
    drop(foe);
    return;
  }
  hero.locked = Math.max(hero.locked, 0.1);
  hero.vx = hero.vz = hero.kx = hero.kz = 0;
  hero.pull = null;
  const reach = foe.def.grip * foe.scale;
  const dx = foe.x + Math.sin(foe.yaw) * reach - hero.x;
  const dz = foe.z + Math.cos(foe.yaw) * reach - hero.z;
  const way = hypot(dx, dz);
  const step = Math.min(1, (DRAG * dt) / Math.max(way, 1e-3));
  hero.x += dx * step;
  hero.z += dz * step;
}
