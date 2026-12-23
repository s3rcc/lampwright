// Picking a run up where it was left. Every chamber, landing and floor writes a checkpoint as its door is taken:
// the run, the hero, the way they were set out, and the seed the place is about to be built from.
// Coming back builds the same place with the same foes and gifts, at its beginning.
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { Player } from './player.js';
import { HEROES, STEP, mine } from './heroes.js';
import { BOONS } from './boons.js';
import { SPARK } from './growth.js';
import { irand, seedRandom } from '../core/utils.js';

let again = 0; // the seed of a place being walked back into
const V = 1;
const copy = (o) => JSON.parse(JSON.stringify(o));
/** made again when the place is built */
const BUILT = new Set(['doors', 'plan', 'omenD', 'reward', 'type', 'state', 'jars', 'booms', 'mk']);
/** kind of place -> how to walk into it (run.js and rush.js fill this in) */
export const ENTER = {};

/** the endless climb has no last floor, and JSON has no word for that */
const top = (r) => {
  if (r.rush && r.rush.n === null) r.rush.n = Infinity;
  return r;
};

export function checkpoint(place, d = null) {
  const s = G.save;
  const p = G.player;
  const r = {};
  const seed = again || irand(1, 2 ** 31);
  again = 0;
  for (const k in G.run) if (!BUILT.has(k)) r[k] = G.run[k];
  const own = mine(p.hid);
  s.run = copy({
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
      sparks: p.sparks,
      steps: p.steps,
      path: p.path,
      tmp: [...p.tmp],
      bonusHp: p.bonusHp,
      bonusLumen: p.bonusLumen,
      wicks: p.wicks,
      baseWicks: p.baseWicks,
    },
  });
  seedRandom(seed);
  store();
  G.ui?.saved();
}

/** Ash and Starshards found since the checkpoint are found again on the way back, so they do not count twice */
export const found = (k, v) => {
  const q = G.save.run;
  if (q && G.mode === 'run') q.got[k] += v;
};

export function settle() {
  const s = G.save;
  const q = s.run;
  if (!q?.got) return;
  for (const k of ['ash', 'shards']) {
    s[k] = Math.max(0, s[k] - (q.got[k] || 0));
    q.got[k] = 0;
  }
  store();
}

export const forget = () => {
  G.save.run = null;
};

/** a run this version can still read */
export const waiting = () => {
  const q = G.save.run;
  return q && q.v === V && ENTER[q.place] && HEROES[q.set?.hero] && q.run && q.me ? q : null;
};

/** puts run and hero back as they were; returns the way into the place, or null */
export function revive() {
  const q0 = waiting();
  if (!q0) return null;
  settle();
  const s = G.save;
  const q = copy(s.run);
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
  G.run = q.run;
  G.runStats = q.stats;
  G.player?.rig.free();
  const p = (G.player = new Player(c.hero));
  Object.assign(p, {
    boons: m.boons.filter((b) => BOONS[b.id]),
    sparks: m.sparks.filter((k) => SPARK[k.id]),
    steps: m.steps.filter((k) => STEP[k]),
    path: p.hero.callings[m.path] ? m.path : null,
    tmp: new Set(m.tmp),
    bonusHp: m.bonusHp,
    bonusLumen: m.bonusLumen,
    wicks: m.wicks,
    baseWicks: m.baseWicks,
    nova: m.nova,
  });
  p.recalc();
  p.hp = Math.min(m.hp, p.maxHp);
  p.lumen = Math.min(m.lumen, p.maxLumen);
  return () => {
    again = q.seed;
    ENTER[q.place](q.d);
  };
}
