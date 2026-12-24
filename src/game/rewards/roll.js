// Which reward a door or a stall promises.
import { G } from '../../core/state.js';
import { weighted } from '../../core/utils.js';
import { STARS, BOONS } from '../boons.js';
import { REWARDS } from './registry.js';

/** taken: what the other doors promise already. Only blessings may repeat, and then from another star */
export function rollReward(taken) {
  const p = G.player;
  const weight = Object.fromEntries(Object.entries(REWARDS).map(([k, reward]) => [k, reward.weight(p, G.run)]));
  const k = weighted(
    Object.keys(weight).filter((q) => weight[q] && (q === 'boon' || !taken.some((t) => t.kind === q))),
    (q) => weight[q],
  );
  if (k !== 'boon') return { kind: k };
  const own = [...new Set(p.boons.map((b) => BOONS[b.id].star))];
  const pool = Object.keys(STARS).filter((s) => !taken.some((t) => t.star === s));
  return {
    kind: 'boon',
    star: weighted(pool, (s) => (own.includes(s) ? (own.length > 3 ? 4 : 2) : own.length > 3 ? 0.7 : 1.4)),
  };
}

export const rollBoonStar = (taken) => {
  let q;
  do q = rollReward(taken);
  while (q.kind !== 'boon');
  return q.star;
};
