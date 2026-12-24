// The straw on the isle: it only counts what it is hit for.
import { G } from '../../core/state.js';
import { FOES } from '../../models/foes.js';
import { PROPS } from '../../models/props.js';
import { DEF } from './registry.js';
import { tr } from '../../lang/index.js';

FOES.dummy = { bones: { body: [null, 0, 0, 0] }, outline: 0.035, geo: () => PROPS.dummy() };
DEF.dummy = {
  name: tr('run.name'),
  hp: 9999,
  dmg: 0,
  sp: 0,
  fixed: true,
  mass: 9,
  r: 0.5,
  h: 1.8,
  cost: 0,
  soul: 0xffc070,
  pose: (r, e) => {
    r.set('body', e.stagger > 0 ? -0.25 : e.flash * -0.4, 0, Math.sin(e.t * 1.2) * 0.02);
  },

  tick: (e) => {
    if (G.time - (e.lastHit || 0) > 1.5) e.hp = e.maxHp;
    e.hp = Math.max(e.hp, 500);
  },
};
