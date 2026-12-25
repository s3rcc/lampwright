// The second form of a Restless boss: who catches the last blow, and what happens to the fight until somebody else
// stands there. The scene itself is in bosses/rising.js. In co-op the host does all of this, and guests watch.
import { G, later } from '../../core/state.js';
import { music } from '../../core/audio.js';
import { RELIT } from '../bosses.js';
import { playRising, showRisen } from '../bosses/rising.js';
import { heal } from '../combat/blows.js';
import { clearCombat } from '../combat/hazards.js';
import { DEF } from '../foes/registry.js';
import { spawnFoe } from '../foes/spawn.js';
import { bossOf } from '../modes.js';

const BREATH = 0.25; // share of the missing life every hero gets back
const FOREVER = 1e9;

/** does this boss stand in the hall in its second form? */
export const isRisen = (e) => Object.values(RELIT).includes(e?.id);

/** the last blow against them is not the last. Of a pair the first one falls as always, and the other does not */
export function keepFromDying(bosses) {
  let fallen = false;
  const notYet = (e) => {
    if (bosses.some((o) => o !== e && !o.dead)) return false;
    e.hp = 1;
    if (fallen) return true;
    fallen = true;
    holdStill(e);
    // not in the middle of the blow: whoever struck it may still be going through the shots of this moment
    // If the hero fell with it, the run is over and nobody is left to see it get up
    later(0, () => (G.net.on || !G.player.dead) && relight(e));
    return true;
  };
  for (const e of bosses) e.onLethal = () => notYet(e);
}

/** it stands where it is, does nothing and cannot be hurt */
function holdStill(e) {
  e.inv = FOREVER;
  e.gen = (function* () {
    for (;;) yield;
  })();
}

function letGo(e) {
  Object.assign(e, { free: !!e.def.free, ghost: false, path: null, stun: 0, freeze: 0, burn: 0, hexT: 0 });
  Object.assign(e, { spinA: 0, fadeV: 0, shift: null, tok: false, kx: 0, kz: 0 });
}

function relight(e) {
  for (const o of G.enemies) if (o !== e && !o.dead) Object.assign(o, { dead: true, deadT: 0 });
  letGo(e);
  G.net.falls(e);
  let risen = null;
  fallDown(e, {
    swap() {
      risen = spawnFoe(RELIT[bossOf(G.run)], e.x, e.z);
      risen.yaw = e.yaw;
      holdStill(risen);
      G.net.rises(e, risen);
      takeOver(e, risen);
    },
    after() {
      Object.assign(risen, { gen: null, pn: null, inv: 0.5 });
    },
  });
}

/** everything goes quiet, and the scene begins. For the host, and for a guest who has been told */
export function fallDown(e, { swap = () => {}, after = () => {} } = {}) {
  clearCombat();
  music.stop();
  const id = RELIT[bossOf(G.run)];
  G.arena.prepare(DEF[id].hall);
  playRising(e, {
    id,
    swap,
    after() {
      after();
      later(0.4, () => G.ui.bark(DEF[id].name, DEF[id].line));
    },
  });
}

/** somebody else stands there now, and the hall turns into what suits them */
export function takeOver(old, risen) {
  Object.assign(old, { dead: true, deadT: 0.7 });
  G.bosses = [risen];
  G.save.met[risen.id] = 1;
  showRisen(risen);
  G.arena.turn(risen.def.hall);
  music.set(risen.id);
  music.target = 1;
  const p = G.player;
  heal((p.maxHp - p.hp) * BREATH);
}
