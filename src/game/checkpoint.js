// Picking a run up where it was left. Every chamber, landing and floor writes a checkpoint as its door is taken:
// the run, the hero, the way they were set out, and the seed the place is about to be built from.
// Coming back builds the same place with the same foes and gifts, at its beginning.
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { Player } from './player.js';
import { HEROES, STEP, mine } from './heroes.js';
import { BOONS } from './boons.js';
import { MILE } from './growth.js';
import { keptDooms } from './saint/dooms.js';
import { kept, toKeep } from './spare/spares.js';
import { irand, seedRandom } from '../core/utils.js';

let again = 0; // the seed of a place being walked back into
const V = 1;
const copy = (o) => JSON.parse(JSON.stringify(o));
/** made again when the place is built */
const BUILT = new Set([
  'doors',
  'plan',
  'omenD',
  'reward',
  'type',
  'state',
  'roads',
  'court',
  'lamp',
  'ferry',
  'star',
  'jars',
  'booms',
  'mk',
  'due',
  'taking',
]);
/** kind of place -> how to walk into it (filled in by the modes, in run/) */
export const ENTER = {};

/** the endless climb has no last floor, and JSON has no word for that */
const top = (r) => {
  if (r.rush && r.rush.n === null) r.rush.n = Infinity;
  return r;
};

/** build the next place from a friend's seed */
export const seedFrom = (n) => {
  again = n;
};

export function checkpoint(place, d = null) {
  const seed = again || irand(1, 2 ** 31);
  again = 0;
  if (G.net.on) {
    // a night with friends is not picked up again later; the run waiting from before stays where it is
    G.net.room(place, d, seed);
    seedRandom(seed);
    store();
    return;
  }
  G.save.run = record(place, d, seed);
  seedRandom(seed);
  store();
  G.ui?.saved();
}

/** the run and the hero as they stand at the door of a place */
export function record(place, d, seed) {
  const s = G.save;
  const p = G.player;
  const r = {};
  for (const k in G.run) if (!BUILT.has(k)) r[k] = G.run[k];
  const own = mine(p.hid);
  return copy({
    v: V,
    place,
    d,
    seed,
    at: Date.now(),
    run: r,
    stats: G.runStats,
    got: { ash: 0, shards: 0 },
    set: {
      hero: p.hid,
      aspect: own.aspect,
      nova: own.nova,
      vows: s.vows,
      equipped: s.equipped,
      relic: s.relic,
      difficulty: s.difficulty,
    },
    me: {
      hp: p.hp,
      lumen: p.lumen,
      nova: p.nova,
      boons: p.boons,
      sparks: [], // Wicks were choices once. An older game that opens this save still looks for the list
      steps: p.steps,
      path: p.path,
      tmp: [...p.tmp],
      bonusHp: p.bonusHp,
      bonusLumen: p.bonusLumen,
      wicks: p.wicks,
      baseWicks: p.baseWicks,
      spare: toKeep(p.spare),
    },
  });
}

/** in a night with friends, also when the line to them is gone: the run waiting from before is not its business */
const together = () => G.net.on || (G.mode === 'run' && G.runStats?.coop);

/** Ash and Starshards found since the checkpoint are found again on the way back, so they do not count twice */
export const found = (k, v) => {
  const q = G.save.run;
  if (q && G.mode === 'run' && !together()) q.got[k] += v;
};

export function settle() {
  const s = G.save;
  const q = s.run;
  if (!q?.got || together()) return;
  for (const k of ['ash', 'shards']) {
    s[k] = Math.max(0, s[k] - (q.got[k] || 0));
    q.got[k] = 0;
  }
  store();
}

export const forget = () => {
  if (!together()) G.save.run = null;
};

/** a run this version can still read */
export const waiting = (q = G.save.run) =>
  q && q.v === V && ENTER[q.place] && HEROES[q.set?.hero] && q.run && q.me ? q : null;

/** puts run and hero back as they were; returns the way into the place, or null */
export function revive() {
  if (!waiting()) return null;
  settle();
  const q = restore(G.save.run);
  return () => {
    again = q.seed;
    ENTER[q.place](q.d);
  };
}

/** run and hero as record() wrote them down */
export function restore(from) {
  const s = G.save;
  const q = copy(from);
  const c = q.set;
  const m = q.me;
  q.run.rush && top(q.run);
  Object.assign(s, {
    hero: c.hero,
    vows: c.vows,
    equipped: c.equipped,
    relic: c.relic,
    difficulty: c.difficulty,
  });
  Object.assign(mine(c.hero), { aspect: c.aspect, nova: c.nova });
  G.mode = 'run';
  G.hubFight = false;
  G.run = { carry: [], ...q.run }; // a run saved before gifts could be carried has no such list
  G.run.dooms = keptDooms(q.run.dooms);
  G.run.owed = G.run.owed.filter((l) => MILE[l]); // saved when every Wick was a choice
  G.runStats = q.stats;
  G.player?.rig.free();
  const p = (G.player = new Player(c.hero));
  Object.assign(p, {
    boons: m.boons.filter((b) => BOONS[b.id]),
    steps: m.steps.filter((k) => STEP[k]),
    path: p.hero.callings[m.path] ? m.path : null,
    tmp: new Set(m.tmp),
    bonusHp: m.bonusHp,
    bonusLumen: m.bonusLumen,
    wicks: m.wicks,
    baseWicks: m.baseWicks,
    nova: m.nova,
    spare: kept(m.spare), // folded away; a run saved before there was a second hand has none
  });
  p.recalc();
  p.hp = Math.min(m.hp, p.maxHp);
  p.lumen = Math.min(m.lumen, p.maxLumen);
  return q;
}
