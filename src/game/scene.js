// The stage: clearing one place away, building the next, and the dark moment in between.
import { pfx } from '../render/pixelfx.js';
import { art } from '../render/art.js';
import { flow } from '../render/flow.js';
import { roller } from '../render/roller.js';
import { prow } from '../render/prow.js';
import { choir } from '../render/choir.js';
import { fx } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { Rig } from '../render/rig.js';
import { G, later, every } from '../core/state.js';
import { audio } from '../core/audio.js';
import { Arena } from '../world/arena.js';
import { FOES } from '../models/foes.js';
import { clearCombat } from './combat/hazards.js';
import { clearWard } from './combat/ward.js';
import { DEF } from './foes/registry.js';
import { clearFoes } from './foes/spawn.js';
import { clearThralls } from './thralls/thralls.js';
import { clearFolk } from './folk.js';
import { clearChests } from './chests.js';
import { clearSaint } from './saint/saint.js';
import { clearScene } from './scenes/play.js';
import { clearShells } from './spare/shells.js';
import { clearSet } from './setpieces.js';

export function setArena(opt) {
  clearScene();
  G.arena?.dispose();
  clearCombat();
  clearWard();
  clearFoes();
  clearThralls();
  clearFolk();
  clearChests();
  clearSaint();
  clearShells();
  clearSet();
  fx.clear();
  pfx.clear();
  art.clear();
  flow.clear();
  roller.clear();
  prow.clear();
  choir.clear();
  every.length = 0;
  G.interactables.length = 0;
  G.interact = null;
  G.bosses = null;
  G.cutscene = 0;
  G.camTarget = G.cine = G.rising = G.shot = null;
  G.dark = G.darkT = 0;
  G.foeTime = 1;
  G.arena = new Arena(opt);
  return G.arena;
}

export function placeHero(p, x, z) {
  p.x = x;
  p.z = z;
  p.gy = p.vy = fx.H(x, z);
  p.fv = 0;
  p.vx = p.vz = p.kx = p.kz = 0;
  p.stop();
  p.lantern = p.riteZ = p.wreckZ = p.orbitZ = null;
  p.lift = 0;
  p.dashT = 0;
  p.pull = null;
  p.aim = p.yaw = Math.PI * 1.25;
  R.camera(0.016, true);
}

/** iris out, swap the scene, iris in */
export function transition(f) {
  if (G.swap?.f) return;
  G.swap = { t: 0, f };
  R.fadeT = 1;
  R.fadeRate = 3.4;
  audio.play(G.cine ? 'hinge' : 'door', { v: 0.7 }); // from one scene to the next nobody slams a door
}

export function tickSwap(dt) {
  const s = G.swap;
  if (!s) return;
  s.t += dt;
  if (s.f && s.t > 0.36) {
    const f = s.f;
    s.f = null;
    f();
    R.fade = 1;
  } else if (!s.f && s.t > 0.42) {
    R.fadeT = 0;
    R.fadeRate = 2.2;
    G.swap = null;
  }
}

/** build and upload the models this chamber will need while the iris is still shut, so no wave starts with a hitch */
export function warmFoes(ids) {
  const p = G.player;
  const l = [...new Set(ids)].map((id) => {
    const d = DEF[id];
    const k = d?.model || id;
    if (!FOES[k]) return null;
    const q = Rig.get(k, FOES[k]);
    q.x = p.x;
    q.z = p.z;
    q.base = p.gy || 0;
    q.update(0.001);
    return q;
  });
  later(0.06, () => {
    for (const q of l) q?.free();
  });
}
