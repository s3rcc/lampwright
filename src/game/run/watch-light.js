// How the lamp of a Vigil and the dark round it look and sound. The rules are in watch.js.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { TAU, clamp, rgb } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { C } from '../combat/colors.js';
import { FULL } from './vigil-light.js';

const FLAME = 3.8; // how high the lantern hangs
const NIGHT = rgb(0x8a6ae0);
const ALARM = rgb(0xff6a3a);
const LOW = 0.3; // from this share of the oil on the edge of the light is a warning

/** how dark a place is before the lamp burns, during each watch, and after it; gloom: for eyes that have left the light */
export const DARK = { before: 0.35, watch: [0.82, 0.88, 0.94], after: 0.2, gloom: 0.7 };

/** the dark closes in when the lamp is lit, and draws back when the watch is over */
export function darken(L, r) {
  const [x, z] = G.arena.spots.lamp;
  const over = L.lit && !G.bosses && r.cleared;
  const full = DARK.watch[clamp(r.watch, 1, DARK.watch.length) - 1];
  G.darkT = !L.lit ? DARK.before : over ? DARK.after : full;
  fx.haven(x, z, L.lit ? L.reach : -99);
}

export function drawLamp(x, z, L) {
  if (!L) return;
  if (!L.lit) {
    const beat = 0.5 + Math.sin(G.time * 4) * 0.5;
    fx.ring(x, z, 1.7 + beat * 0.25, C.gold, 0.9, 0.12);
    fx.shaft(x, 0, z, 0.7, 6, C.gold, 0.5 + beat * 0.4);
    return;
  }
  const k = L.oil / FULL;
  const low = k < LOW;
  // a starved flame is smaller, redder and restless
  const flicker = 0.9 + Math.sin(G.time * 11) * 0.05 + Math.sin(G.time * (low ? 23 : 7.3)) * (low ? 0.16 : 0.05);
  const c = low ? ALARM : C.gold;
  fx.glow(x, FLAME, z, 1.4 + k * 1.2, c, flicker);
  fx.orb(x, FLAME, z, 0.3 + k * 0.16, c, 1);
  fx.pool(x, z, L.reach * 0.8, C.gold, 0.3 * flicker);
  fx.lamp(x, FLAME, z, C.gold, L.reach + 2, 1.05 * flicker);
  fx.ring(x, z, L.reach, c, (low ? 0.75 : 0.4) * flicker, 0.06);
  // the dark gnaws at the edge
  if (Math.random() < 0.6) {
    const a = Math.random() * TAU;
    const X = x + Math.sin(a) * L.reach;
    const Z = z + Math.cos(a) * L.reach;
    if (G.arena.sdf(X, Z) < 0) fx.mote(X, 0.1, Z, low ? ALARM : NIGHT, 0.09, 1.1, 1.1);
  }
}

export function showLit(x, z) {
  audio.play('fire', { x, z, v: 1, p: 0.9 });
  audio.play('battle', { v: 0.8 });
  fx.wave(x, z, 12, C.gold, 0.9, 0.2, 1.6);
  fx.light(x, 3, z, C.gold, 16, 0.9, 5);
}

/** the colour of the number over the hero */
export function showBite(p) {
  audio.play('hex', { x: p.x, z: p.z, v: 0.35, p: 0.6 });
  return NIGHT;
}

export function showFlare(x, z) {
  audio.play('nova', { v: 0.8 });
  fx.wave(x, z, 20, C.gold, 1.2, 0.2, 2);
  fx.light(x, 4, z, C.gold, 24, 1.4, 6);
  fx.shake(0.4);
}
