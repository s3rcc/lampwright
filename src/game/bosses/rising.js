// The moment a Restless boss gets up again, in five breaths: it falls, it is quiet, something lights inside it, the old
// body goes, and what was in it stands up. Alone it is a scene with its own camera that can be skipped; among friends
// it plays where it is, and everybody may walk about in it.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { rgb, rand, TAU } from '../../core/utils.js';
import { bossInfo } from '../bosses.js';
import { DEF } from '../foes/registry.js';
import { deep, stuff } from './ink.js';
import { VIEW } from './intro.js';
import { D, begin, cut, drift, hold, scream, snd } from './stage.js';

const LATE = 3; // seconds a guest waits for the host's word that somebody new is there

/**
 * @param {import('../types.js').Foe} e the one that has just fallen
 * @param {{id: string, swap: () => void, after: () => void}} o id: who gets up; swap: put the new body in the place of
 *   the old one (showRisen tells the scene); after: the fight goes on
 */
export function playRising(e, { id, swap, after }) {
  const quiet = G.net.on;
  const o = { id, bosses: [e], info: bossInfo(id), view: VIEW[id], home: [[e.x, e.z]], swap, after, quiet };
  const scene = begin({ ...o, dt: 0, to: null, out: 0 });
  G.camTarget = null;
  if (quiet) {
    G.rising = scene;
  } else {
    G.cine = scene;
    G.cutscene = 99;
    G.ui.bars(true);
  }
  scene.leave = () => scene.bosses[0] === e && swap();
  scene.gen = rising(e, rgb(DEF[id].soul));
}

/** the scene goes on with this body */
export function showRisen(e) {
  if (!D) return;
  D.bosses = [e];
  D.home = [[e.x, e.z]];
}

function* rising(old, c) {
  const dark = deep(c);
  const [y, d] = D.view;
  const { hop = 0, sink = 0 } = old;
  cut(old.x, y * 0.55, old.z, d * 0.72, 0.24);
  drift({ d: d * 0.62, y: y * 0.4 }, 2.6);
  old.pn = 'kneel';
  old.rig.rate = 5;
  snd('slam', 0.8, 0.6);
  fx.shake(0.5);
  yield* hold(1.3, (k) => {
    old.hop = hop * Math.max(0, 1 - k * 4);
    old.sink = sink * Math.max(0, 1 - k * 4);
  });
  snd('charge', 0.9, 0.5);
  yield* hold(1.2, (k) => {
    const h = old.h * 0.45;
    old.vein = k;
    fx.glow(old.x, h, old.z, 0.6 + k * 2.2, c, 0.5 + k);
    fx.lamp(old.x, h, old.z, c, 4 + k * 12, 0.5 + k * 3);
    fx.show('closing', old.x, 0.6, old.z, c, 7 - k * 2, 0, (k * 3 * 0.34) % 0.34, 1, dark);
    DEF[D.id].calls?.(old, k);
    fx.shake(k * 0.25);
  });
  D.swap();
  for (let late = 0; D.bosses[0] === old && late < LATE; late += D.dt) yield;
  const e = D.bosses[0];
  stir(e, c, dark);
  cut(e.x, y * 0.6, e.z, d * 0.8, 0.12);
  drift({ y: y * 0.85, d: d * 0.95 }, 1);
  e.pn = 'rise';
  e.rig.rate = 7;
  yield* hold(1, (k) => {
    fx.lamp(e.x, e.h * 0.5, e.z, c, 16, 3 - k);
    e.def.wake?.(e, k);
  });
  yield* scream(e, c, { t: 1.3 });
}

/** the old body bursts */
function stir(e, c, dark) {
  snd('nova', 0.8, 0.8);
  fx.climax(e.x, e.z, 1);
  fx.shake(1);
  fx.ripple(stuff(c).flow, e.x, e.z, 1, 13, 0.8, c, dark, 0.9);
  fx.art('quake', e.x, 0, e.z, c, 5, rand(TAU), dark);
  fx.light(e.x, 3, e.z, c, 16, 0.8, 5);
}
