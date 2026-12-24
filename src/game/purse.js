// What is found on the way: Glints for this run, Ash and Starshards for good.
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { fx } from '../render/fx.js';
import { audio } from '../core/audio.js';
import { C } from './combat/colors.js';
import { heat } from './meta.js';
import { diff } from './rules.js';
import { found } from './checkpoint.js';

export const addGold = (v) => {
  v = Math.round(v * (1 + G.player.st.gold));
  G.run.gold += v;
  G.runStats.gold += v;
  const p = G.player;
  fx.number(p.x, 2.4, p.z, 0, C.gold, 0.9, '+' + v);
  audio.play('coin', { v: 0.6 });
};

export const addAsh = (v) => {
  v = Math.round(v * (1 + heat(G.save.vows) * 0.1) * diff().ash);
  G.save.ash += v;
  G.runStats.ash += v;
  found('ash', v);
  store();
};

export const addShard = (v) => {
  G.save.shards += v;
  G.runStats.shards += v;
  found('shards', v);
  store();
};
