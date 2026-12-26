// What a scene sounds like: the people in it, close by. Boots, cloth, a wick, a hinge, water, hands.
// Nothing of a fight is heard here, no blow and no fanfare: a scene is quiet, and the music carries it.
import { audio } from '../../core/audio.js';
import { clamp } from '../../core/utils.js';

/** everything a scene may play (tools/audio/effects.py). gear: the chain of the lift */
export const FOLEY = [
  'tread',
  'cloth',
  'coat',
  'settle',
  'pouch',
  'kindle',
  'snuff',
  'hinge',
  'lap',
  'clapping',
  'gear',
];

export const say = (n, v = 0.8, p = 1) => audio.play(n, { v, p });

const BODY = ['armL', 'armR', 'torso', 'hips']; // what the coat hangs on
const BRISK = 4.5; // radians a second: slower than this makes no sound
const HARD = 26; // as loud as it gets
const APART = 0.3; // seconds between two rustles of one hero
const CROWD = 0.6; // how loud everybody but the hero of this screen is

/** a boot, as heavy as the hero's own step (models/player.js). Whoever floats has only a hem, or water */
export function tread({ v, p = 1, snd = 'tread' }, me) {
  const near = me ? 1 : CROWD;
  if (v) say(snd, (0.5 + v * 0.5) * near, 1 + (p - 1) * 0.5);
  else say('cloth', 0.6 * near, 0.85);
}

/** the cloth on one body: heard as soon as the arms or the back move briskly, as loud as they are fast */
export class Cloth {
  constructor(rig) {
    this.bones = BODY.map((n) => rig.bones[rig.ix[n]]).filter(Boolean);
    this.was = null;
    this.rest = APART; // the first pose is taken without a sound
  }

  tick(dt, me) {
    const now = this.bones.flatMap((b) => b.r);
    const moved = this.was ? Math.max(...now.map((a, i) => Math.abs(a - this.was[i]))) : 0;
    this.was = now;
    this.rest -= dt;
    if (this.rest > 0 || dt <= 0 || moved / dt < BRISK) return;
    this.rest = APART;
    say('cloth', clamp(moved / dt / HARD, 0.35, 1) * (me ? 1 : CROWD));
  }
}
