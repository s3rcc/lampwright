// The foes of an ordinary chamber, wave after wave. Who they are is decided by plan() in rules.js.
import { G, later } from '../../core/state.js';
import { chance } from '../../core/utils.js';
import { REALM_ORDER } from '../../constants/rooms.js';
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

/** they like to stand on high ground */
const PERCH = [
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
  const g = r.plan[r.wave++];
  g.forEach((o, i) => {
    r.pend++;
    later(i * 0.09, () => {
      r.pend--;
      const q = G.arena.randomPoint(1.1, G.player, 4.5);
      const h = PERCH.includes(o.id) && chance(0.6) ? G.arena.randomPoint(1, G.player, 5, 'high') : q;
      spawnFoe(o.id, h.x, h.z, { elite: o.elite });
    });
  });
}
