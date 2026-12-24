// The kinds of thralls: the dead who get up again for the Necromancer. A new kind is one more entry, its model is in
// src/models/thralls.js.
import { C } from '../combat/colors.js';
import { tr } from '../../lang/index.js';

/**
 * What makes one kind different from another.
 * @typedef {object} ThrallKind
 * @property {string} name
 * @property {number} cap how many of them may stand at once
 * @property {number} wax seconds their candle burns
 * @property {number} dmg one blow
 * @property {number} sp walking speed
 * @property {number} r
 * @property {number} reach from skin to skin
 * @property {number} wind seconds from lifting the arm to the blow
 * @property {number} rest seconds until the next one
 * @property {number} [wide] radius of the blow, if it hits more than the one it is meant for
 * @property {number} [stun] seconds
 * @property {boolean} [grows] one of a kind: calling another feeds this one
 * @property {boolean} [stays] does not go out when the others are told to
 * @property {number} burst damage when it goes out all at once
 * @property {number} size
 * @property {number[]} c its light
 */

/** @type {Record<string, ThrallKind>} */
export const THRALL = {
  walker: {
    name: tr('heroes.thralls.walker'),
    cap: 3,
    wax: 18,
    dmg: 15,
    sp: 6.4,
    r: 0.38,
    reach: 1,
    wind: 0.34,
    rest: 0.62,
    burst: 66,
    size: 0.9,
    c: C.wake,
  },
  hound: {
    name: tr('heroes.thralls.hound'),
    cap: 4,
    wax: 12,
    dmg: 9,
    sp: 9.4,
    r: 0.36,
    reach: 0.8,
    wind: 0.16,
    rest: 0.4,
    burst: 44,
    size: 0.95,
    c: C.bone,
  },
  warden: {
    name: tr('heroes.thralls.warden'),
    cap: 1,
    wax: 26,
    dmg: 42,
    sp: 5.2,
    r: 0.7,
    reach: 1.3,
    wind: 0.62,
    rest: 0.75,
    wide: 2.3,
    grows: true,
    burst: 130,
    size: 1.25,
    c: C.tallow,
  },
  king: {
    name: tr('heroes.thralls.king'),
    cap: 1,
    wax: 10,
    dmg: 72,
    sp: 5.8,
    r: 1.05,
    reach: 1.7,
    wind: 0.6,
    rest: 0.55,
    wide: 3.4,
    stun: 0.7,
    stays: true,
    burst: 120,
    size: 1.85,
    c: C.wake,
  },
};
