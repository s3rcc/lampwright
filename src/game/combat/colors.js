// The colours of the game world, as numbers for drawing.
import { fx } from '../../render/fx.js';
import { rgb } from '../../core/utils.js';

export const C = {
  white: rgb(0xfff2dc),
  crit: rgb(0xffc23a),
  enemy: rgb(0xff2c4c),
  enemy2: rgb(0xff6a8a),
  ember: rgb(0xff6a20),
  tide: rgb(0x2f9bff),
  storm: rgb(0xffe14a),
  frost: rgb(0x7fe8ff),
  moth: rgb(0xb060ff),
  thorn: rgb(0x7ce04a),
  dawn: rgb(0xffa6c8),
  gold: rgb(0xffc65a),
  heal: rgb(0x6affa0),
  ally: rgb(0x5fdc6e), // the bar of whoever is on your side; --ally in ui/style.css is the same
  dark: rgb(0x1a1020),
  grey: rgb(0x9aa0b0),
  armor: rgb(0xffd060),
  wake: rgb(0xc6f25a), // the candles of the Necromancer's thralls, by kind
  bone: rgb(0xe8c46c),
  tallow: rgb(0xffb878),
};

/** which blast goes with which colour */
for (const [k, v] of [
  ['frost', 'snow'],
  ['moth', 'dark'],
  ['tide', 'splash'],
  ['storm', 'plasma'],
  ['dawn', 'plasma'],
  ['gold', 'smite'],
]) {
  fx.booms.set(C[k], v);
}
