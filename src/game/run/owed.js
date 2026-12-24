// Everything a hero may still choose: gifts carried along, and what a Calling teaches at some Wicks.
import { G, later } from '../../core/state.js';
import { CALLINGS } from '../heroes.js';
import { MILE, check, learn, offer } from '../growth.js';
import { giveReward } from '../rewards/gifts.js';

/** opens every choice the hero is owed, one after another */
export function spendOwed(then) {
  const r = G.run;
  const p = G.player;
  // first what was left behind when the others went on
  if (r.carry.length && !p.dead) {
    giveReward(r.carry.shift(), () => {
      p.recalc();
      later(0.12, () => spendOwed(then));
    });
    return;
  }
  const l = r.owed[0];
  if (!l || p.dead) {
    then();
    return;
  }
  const next = () => {
    r.owed.shift();
    p.recalc();
    check();
    later(0.12, () => spendOwed(then));
  };
  const m = MILE[l];
  if (m === 'path' && !p.path) {
    G.ui.paths(l, p.hero, (k) => {
      p.path = k;
      learn(Object.keys(CALLINGS[k].steps)[0]);
      next();
    });
    return;
  }
  const list = m && p.path ? offer(p, m) : [];
  if (!list.length) {
    next();
    return;
  }
  G.ui.steps(l, p.path, list, (k) => {
    learn(k);
    next();
  });
}
