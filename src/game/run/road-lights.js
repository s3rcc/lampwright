// How the lamps and gates of Two Roads look and sound.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { rgb } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { C } from '../combat/colors.js';

const FLAME = 2.4; // how high the lantern hangs
const BARS = 1.5; // metres between the bars of light in a gate

/** dark, waiting to be lit, or alight */
export function drawLamp({ x, z }, road) {
  if (!road?.clear) return;
  const beat = 0.5 + Math.sin(G.time * 4) * 0.5;
  if (!road.lit) {
    fx.ring(x, z, 1.5 + beat * 0.25, C.gold, 0.9, 0.12);
    fx.shaft(x, 0, z, 0.6, 5, C.gold, 0.5 + beat * 0.4);
    return;
  }
  const flicker = 0.9 + Math.sin(G.time * 11) * 0.05 + Math.sin(G.time * 7.3) * 0.05;
  fx.glow(x, FLAME, z, 1.5, C.gold, flicker);
  fx.orb(x, FLAME, z, 0.26, C.gold, 1);
  fx.pool(x, z, 6, C.gold, 0.55 * flicker);
  fx.lamp(x, FLAME, z, C.gold, 10, 1.5 * flicker);
  fx.shaft(x, 0, z, 0.9, 8, C.gold, 0.7);
}

/** bars of light across a road */
export function drawGate({ x, z, hx, hz }) {
  const c = rgb(G.arena.realm.orn);
  const half = Math.max(hx, hz);
  const n = Math.round((half * 2) / BARS);
  for (let i = 0; i <= n; i++) {
    const at = (i / n - 0.5) * 2 * (half - 0.4);
    const px = x + (hx > hz ? at : 0);
    const pz = z + (hx > hz ? 0 : at);
    if (G.arena.sdf(px, pz) > 0) continue;
    fx.shaft(px, 0, pz, 0.62, 3.4, c, 1.1 + Math.sin(G.time * 1.6 + i) * 0.2);
  }
  fx.line(x - (hx > hz ? half : 0), z - (hx > hz ? 0 : half), hx > hz ? Math.PI / 2 : 0, half * 2, 0.35, c, 0.7, 1);
}

export function showLampLit({ x, z }) {
  audio.play('fire', { x, z, v: 0.9, p: 1.1 });
  fx.wave(x, z, 5, C.gold, 0.6);
  fx.burst({ n: 26, x, z, y: FLAME, c: C.gold, sp: 5, up: 5, life: 0.8 });
  fx.light(x, 2, z, C.gold, 12, 0.7, 4);
}

export function showGateFall({ x, z }) {
  const c = rgb(G.arena.realm.orn);
  audio.play('door', { x, z, v: 0.9 });
  fx.wave(x, z, 6, c, 0.7);
  fx.burst({ n: 30, x, z, y: 1.4, rad: 3, c, sp: 5, up: 4, life: 0.8 });
}
