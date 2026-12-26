// The foes of an ordinary chamber, wave after wave. Who they are is decided by plan() in rules.js.
import { G, later } from '../../core/state.js';
import { chance } from '../../core/utils.js';
import { REALM_ORDER } from '../../constants/rooms.js';
import { DEF } from '../foes/registry.js';
import { spawnFoe } from '../foes/spawn.js';
import { plan } from '../rules.js';

export function planWaves() {
  const r = G.run;
  r.plan = plan({
    realm: REALM_ORDER[r.realm],
    theme: G.arena.opt.theme,
    room: r.room,
    depth: r.depth,
    type: r.type,
    vows: G.save.vows,
    diff: r.diff,
    heads: G.net.heads,
    omen: r.omenD,
  });
  r.waves = r.plan.length;
}

const CROWN = 1.8; // a crowned foe counts for this many

/** how much of a wave this one is */
export const worth = (f) => (DEF[f.id].cost || 0) * (f.elite ? CROWN : 1);

/** they like to stand on high ground */
export const PERCH = [
  'bombard',
  'scalder',
  'sootpriest',
  'priest',
  'harpooner',
  'frostlancer',
  'eelcaster',
  'moth',
  'mireling',
];

export function spawnWave() {
  const r = G.run;
  spawnGroup(r.plan[r.wave++], (o) => {
    const q = G.arena.randomPoint(1.1, G.player, 4.5);
    return PERCH.includes(o.id) && chance(0.6) ? G.arena.randomPoint(1, G.player, 5, 'high') : q;
  });
}

/** one foe after another. place(o): where it appears; then(foe): it has */
export function spawnGroup(group, place, then) {
  const r = G.run;
  group.forEach((o, i) => {
    r.pend++;
    later(i * 0.09, () => {
      r.pend--;
      const at = place(o);
      const foe = spawnFoe(o.id, at.x, at.z, { elite: o.elite });
      then?.(foe);
    });
  });
}
