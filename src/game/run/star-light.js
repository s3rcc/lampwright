// How the star at the end of the Last Ferry's road looks and sounds. The rules are in laststand.js.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { TAU, rgb } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { FLOW } from '../../render/flow.js';
import { C } from '../combat/colors.js';
import { TURNS } from './ferry-sums.js';
import { tr } from '../../lang/index.js';

const SHELL = rgb(0x8a7ae0);
const DEEP = rgb(0x2a1a50);

/** brighter with every turn; the ram strikes sparks from it */
export function drawStar({ x, z, r }, S, run) {
  const k = Math.min(1, (S.turn + S.done) / TURNS.length);
  const beat = 0.85 + Math.sin(G.time * (2 + k * 5)) * 0.15;
  fx.glow(x, 1.8, z, (2.4 + k * 3.2) * beat, C.gold, 0.35 + k * 0.6);
  fx.lamp(x, 2.4, z, C.gold, 8 + k * 9, (0.6 + k) * beat);
  fx.ambient(x, z, r + 2 + k * 5, C.gold, 0.25 + k * 0.4);
  const working = run.ferry?.going === 'there' && S.turn < TURNS.length;
  if (working && Math.random() < 0.35) {
    fx.burst({ n: 3, x: x + 2.2, z: z + 2.2, y: 1, c: C.gold, sp: 5, up: 4, grav: 10, life: 0.5 });
  }
  if (Math.random() < 0.1 + k * 0.3) {
    const a = Math.random() * TAU;
    fx.mote(x + Math.sin(a) * r, 1 + Math.random() * 2, z + Math.cos(a) * r, C.gold, 0.1, 1.6, 1.2);
  }
}

export function showTurn({ x, z }, turn) {
  audio.play('shatter', { x, z, v: 0.9, p: 0.8 });
  fx.shake(0.4);
  fx.burst({ n: 26, x, z, y: 1.8, rad: 2.4, c: SHELL, sp: 7, up: 6, grav: 12, life: 0.9, size: 0.2 });
  if (turn < TURNS.length) G.ui.roomTag(tr(`voyage.turn.${turn}`));
}

/** from the shell to whoever it is after; k: how close it is to closing */
export function showChain(from, o, k) {
  fx.circ(o.x, o.z, o.r, C.enemy, 0.95, k);
  fx.ray(FLOW.light, from.x, 1.6, from.z, o.x, 0.4, o.z, 0.08 + k * 0.1, SHELL, DEEP, 1);
  if (k < 1) return;
  audio.play('slam', { x: o.x, z: o.z, v: 0.7, p: 1.2 });
  fx.wave(o.x, o.z, o.r + 1, SHELL, 0.4);
  fx.shards(o.x, o.z, 8, { r: o.r * 0.7, h: 1.1, w: 0.22, c: SHELL, d: 0.7, lean: 0.4 });
}

export function showFree({ x, z }) {
  audio.play('nova', { v: 0.9 });
  audio.play('win', { v: 0.5 });
  fx.climax(x, z, 1);
  fx.shake(0.8);
  for (const [r, d] of [
    [12, 0.8],
    [22, 1.3],
    [34, 1.9],
  ]) {
    fx.wave(x, z, r, C.gold, d, 0.2, 2);
  }
  fx.light(x, 4, z, C.gold, 30, 2, 8);
}
