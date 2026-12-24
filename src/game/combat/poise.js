// What a blow may do to a foe's plans. A foe that is staggered, stunned or frozen forgets its attack (isHeld in
// foes/update.js), so this decides how much of a fight belongs to the foes.
/** @typedef {import('../types.js').Foe} Foe */

/** more than one hero could hold a boss or a guardian for good, one after the other. So in co-op nobody can */
export const isUnbowed = (def, heads) => heads > 1 && !!(def.boss || def.mini);

/** may a hero stun it at all? What a boss does to itself, like running into a wall, is another matter */
export const canStun = (foe) => !foe.boss && !foe.unbowed;

/** it has just been staggered, or its own blow is about to land */
export const stands = (foe) => foe.steady > 0 || !!foe.firm;

/** Attacks are free, so they are not enough against a foe that stands. Everything with a limit is: Special, Cast, Nova, Ω */
export const isSkill = (src, om) => src !== 'attack' || !!om;

/** does this blow stagger it? */
export const canShake = (foe, skill) => canStun(foe) && (skill || !stands(foe));

/** it is its turn, or it is winding up: from here until its blow has landed an Attack does not stop it. Not on Easy */
export const brace = (foe) => {
  foe.firm = foe.poise > 0;
};

/** @param {Foe} foe */
export function stun(foe, seconds) {
  if (canStun(foe)) foe.stun = Math.max(foe.stun || 0, seconds);
}

/** @param {Foe} foe */
export function shake(foe, seconds, skill = true) {
  if (canShake(foe, skill)) foe.stagger = Math.max(foe.stagger || 0, seconds);
}
