// Tunable rules: foe ranks, difficulty, chamber omens, and the planner that turns them into waves.
import { G } from '../core/state.js';
import { chance, pick, shuffle, weighted } from '../core/utils.js';
import { DEF } from './foes/registry.js';
import { THEMES } from '../world/themes.js';
import { PARTY, CROWD } from './party.js';
import { RARITY, RARITY_COLORS } from '../constants/rarity.js';
import { REALM_ORDER, ROOM_TYPE } from '../constants/rooms.js';
import { tr } from '../lang/index.js';

/**
 * Rank decides how often a foe appears, how many may share a wave, and what it is worth. Crowned is any foe
 * wearing a crown.
 */
/** share: measured by tests/ranks.mjs over 600 Medium chambers; run it again after changing weights */
export const RANK = [
  null,
  {
    name: tr('rules.rank.1.name'),
    c: 0xcfc0b0,
    cap: 8,
    share: 56,
    from: 1,
    coin: [1, 2],
    xp: 2,
    d: tr('rules.rank.1.d'),
  },
  {
    name: tr('rules.rank.2.name'),
    c: RARITY_COLORS[RARITY.RARE],
    cap: 4,
    share: 29,
    from: 1,
    coin: [3, 5],
    xp: 5,
    d: tr('rules.rank.2.d'),
  },
  {
    name: tr('rules.rank.3.name'),
    c: RARITY_COLORS[RARITY.EPIC],
    cap: 2,
    share: 9,
    from: 3,
    coin: [8, 11],
    xp: 12,
    d: tr('rules.rank.3.d'),
  },
  {
    name: tr('rules.rank.4.name'),
    c: RARITY_COLORS[RARITY.LEGENDARY],
    cap: 1,
    share: 6,
    from: 3,
    coin: [14, 18],
    xp: 15,
    d: tr('rules.rank.4.d'),
  },
];

export const rankOf = (e) => (e.elite ? 4 : e.def.rank || 1);

/** relative spawn weight of ranks 1-3 at a depth of 1-24 */
export function rankWeights(depth, room, D = DIFF.med) {
  return [
    0,
    Math.max(34, 64 - depth * 1.1),
    depth === 1 ? 0 : 24 + depth * 0.8,
    room < RANK[3].from && depth < 9 ? 0 : (4 + depth * 0.6) * D.rare,
  ];
}

export const crownChance = (depth, D, vow = 0) =>
  depth < (D.rare > 1.5 ? 2 : 3) ? 0 : (0.025 + depth * 0.005) * D.rare * (1 + vow * 0.6);

/**
 * tricks: from how many heroes on foes use the trick some of them have (trick in FoeDef).
 * poise: seconds a foe keeps its feet after it was staggered. 0: any blow stops what it is about to do
 */
/**
 * restless: how often a boss that has been beaten before gets up again (run/restless.js)
 * burn: how fast the lamp of a Vigil drinks its oil (run/vigil-light.js)
 */
export const DIFF = {
  easy: {
    name: tr('rules.diff.easy.name'),
    sub: tr('rules.diff.easy.sub'),
    c: 0x7fe0a0,
    hp: 0.75,
    dmg: 0.65,
    count: 0.8,
    haste: 0,
    aff: 0.6,
    atk: -1,
    rare: 0.6,
    tricks: Infinity,
    poise: 0,
    ash: 0.8,
    gold: 1,
    restless: 0,
    burn: 0.9,
  },
  med: {
    name: tr('rules.diff.med.name'),
    sub: tr('rules.diff.med.sub'),
    c: 0xffc65a,
    hp: 1,
    dmg: 1,
    count: 1,
    haste: 0,
    aff: 1,
    atk: 1,
    rare: 1,
    tricks: 2,
    poise: 2,
    ash: 1,
    gold: 1,
    restless: 0.25,
    burn: 1,
  },
  hard: {
    name: tr('rules.diff.hard.name'),
    sub: tr('rules.diff.hard.sub'),
    c: 0xff8a4a,
    hp: 1.25,
    dmg: 1.3,
    count: 1.2,
    haste: 0.08,
    aff: 1.2,
    atk: 2,
    rare: 1.5,
    tricks: 1,
    poise: 2,
    ash: 1.35,
    gold: 1.15,
    restless: 0.45,
    burn: 1.05,
  },
  hell: {
    name: tr('rules.diff.hell.name'),
    sub: tr('rules.diff.hell.sub'),
    c: 0xff3a50,
    hp: 1.55,
    dmg: 1.7,
    count: 1.4,
    haste: 0.15,
    aff: 1.4,
    atk: 3,
    rare: 2.2,
    tricks: 1,
    poise: 2,
    ash: 1.8,
    gold: 1.3,
    restless: 0.7,
    burn: 1.1,
  },
};

export const diff = () => DIFF[G.run?.diff] || DIFF.med;

/** do foes know their tricks in this run? */
export const sharp = (night = diff(), heads = G.net.heads) => heads >= night.tricks;

/** A door may carry an omen: the next chamber is harder in one way and pays for it. */
export const OMEN = {
  eclipse: {
    name: tr('rules.omen.eclipse.name'),
    icon: 'gloom',
    c: 0x9a7ad8,
    d: tr('rules.omen.eclipse.d'),
    dark: 0.8,
    gold: 1.5,
    bonus: 0.35,
  },
  swarm: {
    name: tr('rules.omen.swarm.name'),
    icon: 'skull',
    c: 0xb8f060,
    d: tr('rules.omen.swarm.d'),
    count: 1.5,
    stray: 1,
    xp: 1.6,
  },
  gilded: {
    name: tr('rules.omen.gilded.name'),
    icon: 'gold',
    c: 0xffd060,
    d: tr('rules.omen.gilded.d'),
    haste: 0.15,
    gold: 2,
  },
  blood: {
    name: tr('rules.omen.blood.name'),
    icon: 'heart',
    c: 0xff4a5a,
    d: tr('rules.omen.blood.d'),
    dmg: 1.35,
    bonus: 0.6,
    gold: 1.25,
  },
  hunt: {
    name: tr('rules.omen.hunt.name'),
    icon: 'elite',
    c: 0xffb03a,
    d: tr('rules.omen.hunt.d'),
    crown: 1,
    magpie: 1,
  },
  brittle: {
    name: tr('rules.omen.brittle.name'),
    icon: 'shard',
    c: 0x8affe0,
    d: tr('rules.omen.brittle.d'),
    dmg: 1.5,
    mine: 0.5,
    xp: 1.3,
  },
};

/** Which foes a chamber may use: a few per rank, leaning toward the ones its theme favours. */
export function cast(realm, theme, room, depth) {
  const bias = THEMES[realm][theme].foes || {};
  const all = Object.keys(DEF).filter((k) => DEF[k].realm === realm && DEF[k].rank && !DEF[k].heads);
  const out = [null, [], [], []];
  for (const [rank, n] of [
    [1, room > 4 ? 3 : 2],
    [2, room > 2 ? 3 : 2],
    [3, room > 5 ? 2 : 1],
  ]) {
    const l = all.filter((k) => DEF[k].rank === rank && (DEF[k].from || 1) <= (depth > 8 ? 9 : room));
    while (out[rank].length < n && l.length) {
      const k = weighted(l, (q) => bias[q] || 0.8);
      out[rank].push(k);
      l.splice(l.indexOf(k), 1);
    }
  }
  return out;
}

/** Waves of {id, elite}. Budget buys foes by cost; rank weights choose, rank caps hold the line. */
export function plan(o) {
  const { realm, theme, room, depth, type, vows = {}, omen } = o;
  const D = DIFF[o.diff] || DIFF.med;
  const P = PARTY[(o.heads || 1) - 1];
  const C = cast(realm, theme, room, depth);
  const R = REALM_ORDER.indexOf(realm);
  const W = rankWeights(depth, room, D);
  const waves = depth === 1 ? 2 : room > 3 ? 3 : 2;
  const out = [];
  if (omen?.stray) {
    W[1] *= 3;
  }
  const budget = (4.6 + R * 1.1 + room * 0.75) * (1 + (vows.crowd || 0) * 0.2) * D.count * (omen?.count || 1) * P.count;
  const max = Math.min(CROWD, Math.round(9 * Math.min(1.35, D.count * (omen?.count || 1)) * P.count));
  const extra = (D.count > 1.3 ? 1 : 0) + P.cap;
  for (let i = 0; i < waves; i++) {
    const g = [];
    const n = [0, 0, 0, 0, 0];
    let b = budget * (0.75 + i * 0.2);
    let fixed = 0;
    let guard = 0;
    while (b > 0.5 && g.length < max && guard++ < 60) {
      const ranks = [1, 2, 3].filter(
        (k) =>
          W[k] &&
          n[k] < RANK[k].cap + extra + (omen?.stray && k === 1 ? 3 : 0) &&
          C[k].some((id) => DEF[id].cost <= b + 0.4 && !(DEF[id].fixed && fixed > 1)),
      );
      if (!ranks.length) break;
      const k = weighted(ranks, (q) => W[q]);
      const id = pick(C[k].filter((q) => DEF[q].cost <= b + 0.4 && !(DEF[q].fixed && fixed > 1)));
      n[k]++;
      if (DEF[id].fixed) fixed++;
      b -= DEF[id].cost;
      let el = false;
      if (!n[4] && DEF[id].cost >= 1 && chance(crownChance(depth, D, vows.elite) * P.crown)) {
        el = true;
        n[4]++;
        b -= DEF[id].cost * 0.8;
      }
      g.push({ id, elite: el });
    }
    if (type === ROOM_TYPE.ELITE || (omen?.crown && i === waves - 1)) {
      const need = type === ROOM_TYPE.ELITE ? (i ? 2 : 1) : 1;
      for (const q of shuffle(g.filter((e) => !e.elite && DEF[e.id].cost >= 1))) {
        if (g.filter((e) => e.elite).length >= need) break;
        q.elite = true;
      }
    }
    if (!i && (omen?.magpie || (depth > 1 && type === ROOM_TYPE.COMBAT && chance(0.09)))) {
      g.push({ id: 'magpie', elite: false });
    }
    out.push(g);
  }
  sendSnatchers(out, o);
  return out;
}

const SNATCH = 0.75; // how likely one is in a wave that may have one

/** Foes for several heroes only. Each takes the place of another foe, so that a wave is no larger for it */
function sendSnatchers(waves, { realm, room, depth, heads = 1 }) {
  const ids = Object.keys(DEF).filter((k) => {
    const d = DEF[k];
    return d.realm === realm && d.heads <= heads && (d.from || 1) <= (depth > 8 ? 9 : room);
  });
  if (!ids.length) return;
  for (const wave of waves.slice(heads > 2 ? -2 : -1)) {
    const place = [2, 1]
      .map((rank) => wave.findLastIndex((f) => !f.elite && DEF[f.id].rank === rank))
      .find((i) => i >= 0);
    if (place !== undefined && chance(SNATCH)) wave[place] = { id: pick(ids), elite: false };
  }
}
