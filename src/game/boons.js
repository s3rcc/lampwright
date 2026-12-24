import { G } from '../core/state.js';
import { fx } from '../render/fx.js';
import { audio } from '../core/audio.js';
import { rnd, rgb, chance, hypot, angOf, rand, shuffle, weighted, pick, TAU } from '../core/utils.js';
import { C } from './combat/colors.js';
import { status } from './combat/status.js';
import { damageEnemy, hitCircle, heal } from './combat/blows.js';
import { eachIn, nearest, alive } from './combat/space.js';
import { zone, hazard } from './combat/hazards.js';
import { shoot } from './combat/projectiles.js';
import { tr } from '../lang/index.js';

export const STARS = {
  ember: {
    name: tr('boons.stars.ember.name'),
    title: 'the Ember Star',
    hex: 0xff6a20,
    lines: [
      tr('boons.stars.ember.lines.0'),
      tr('boons.stars.ember.lines.1'),
      tr('boons.stars.ember.lines.2'),
      tr('boons.stars.ember.lines.3'),
      tr('boons.stars.ember.lines.4'),
    ],
    first: tr('boons.stars.ember.first'),
  },
  tide: {
    name: tr('boons.stars.tide.name'),
    title: 'the Tide Star',
    hex: 0x2f9bff,
    lines: [
      tr('boons.stars.tide.lines.0'),
      tr('boons.stars.tide.lines.1'),
      tr('boons.stars.tide.lines.2'),
      tr('boons.stars.tide.lines.3'),
      tr('boons.stars.tide.lines.4'),
    ],
    first: tr('boons.stars.tide.first'),
  },
  storm: {
    name: tr('boons.stars.storm.name'),
    title: 'the Storm Star',
    hex: 0xffe14a,
    lines: [
      tr('boons.stars.storm.lines.0'),
      tr('boons.stars.storm.lines.1'),
      tr('boons.stars.storm.lines.2'),
      tr('boons.stars.storm.lines.3'),
      tr('boons.stars.storm.lines.4'),
    ],
    first: tr('boons.stars.storm.first'),
  },
  frost: {
    name: tr('boons.stars.frost.name'),
    title: 'the Frost Star',
    hex: 0x7fe8ff,
    lines: [
      tr('boons.stars.frost.lines.0'),
      tr('boons.stars.frost.lines.1'),
      tr('boons.stars.frost.lines.2'),
      tr('boons.stars.frost.lines.3'),
      tr('boons.stars.frost.lines.4'),
    ],
    first: tr('boons.stars.frost.first'),
  },
  moth: {
    name: tr('boons.stars.moth.name'),
    title: 'the Moth Star',
    hex: 0xb060ff,
    lines: [
      tr('boons.stars.moth.lines.0'),
      tr('boons.stars.moth.lines.1'),
      tr('boons.stars.moth.lines.2'),
      tr('boons.stars.moth.lines.3'),
      tr('boons.stars.moth.lines.4'),
    ],
    first: tr('boons.stars.moth.first'),
  },
  thorn: {
    name: tr('boons.stars.thorn.name'),
    title: 'the Thorn Star',
    hex: 0x7ce04a,
    lines: [
      tr('boons.stars.thorn.lines.0'),
      tr('boons.stars.thorn.lines.1'),
      tr('boons.stars.thorn.lines.2'),
      tr('boons.stars.thorn.lines.3'),
      tr('boons.stars.thorn.lines.4'),
    ],
    first: tr('boons.stars.thorn.first'),
  },
  dawn: {
    name: tr('boons.stars.dawn.name'),
    title: 'the Dawn Star',
    hex: 0xffa6c8,
    lines: [
      tr('boons.stars.dawn.lines.0'),
      tr('boons.stars.dawn.lines.1'),
      tr('boons.stars.dawn.lines.2'),
      tr('boons.stars.dawn.lines.3'),
      tr('boons.stars.dawn.lines.4'),
    ],
    first: tr('boons.stars.dawn.first'),
  },
};

for (const k in STARS) {
  STARS[k].id = k;
  STARS[k].col = rgb(STARS[k].hex);
}

export const RAR = [
  tr('boons.rar.0'),
  tr('boons.rar.1'),
  tr('boons.rar.2'),
  tr('boons.rar.3'),
  tr('boons.rar.4'),
  tr('boons.rar.5'),
];
export const RM = [1, 1.35, 1.75, 2.3, 1, 1];
export const SLOTS = {
  attack: tr('boons.slots.attack'),
  special: tr('boons.slots.special'),
  cast: tr('boons.slots.cast'),
  dash: tr('boons.slots.dash'),
  lumen: tr('boons.slots.lumen'),
};

const P = (v) => Math.round(v * 100) + '%';
const I = (v) => String(Math.round(v));
const F = (v) => (Math.round(v * 10) / 10).toString();
export const BOONS = {};

const add = (star, id, name, slot, base, d, fx_, extra) => {
  BOONS[id] = { id, star, name, slot, base, d, ...fx_, ...extra };
};

const on = (slot, f) => (v) => ({
  hit: (e, dmg, src, o) => {
    if (src === slot) f(e, v * (o.pc ?? 1), dmg, o);
  },
});

const st = (f) => (v) => ({ st: (s) => f(s, v) });
const leg = { leg: true };

// ------------------------------------------------------------ PYRRHA, Scorch
add('ember', 'em_a', tr('boons.em_a.name'), 'attack', 16, (v) => tr('boons.em_a.d', { v: I(v) }), {
  on: on('attack', (e, v) => status.burn(e, v)),
});
add('ember', 'em_s', tr('boons.em_s.name'), 'special', 34, (v) => tr('boons.em_s.d', { v: I(v) }), {
  on: on('special', (e, v) => status.burn(e, v)),
});
add('ember', 'em_c', tr('boons.em_c.name'), 'cast', 20, (v) => tr('boons.em_c.d', { v: I(v) }), {
  on: on('cast', (e, v) => status.burn(e, v)),
});
add('ember', 'em_d', tr('boons.em_d.name'), 'dash', 11, (v) => tr('boons.em_d.d', { v: I(v) }), {
  on: (v) => ({
    dash: (p) => {
      for (let i = 0; i < 4; i++) {
        zone({
          x: p.x + Math.sin(p.dashA) * i * 1.2,
          z: p.z + Math.cos(p.dashA) * i * 1.2,
          r: 1,
          dur: 2,
          every: 0.35,
          own: 0,
          dmg: v,
          c: C.ember,
        });
      }
    },
  }),
});
add('ember', 'em_l', tr('boons.em_l.name'), 'lumen', 3, (v) => tr('boons.em_l.d', { v: F(v) }), {
  on: (v) => ({
    tick: (p, dt) => {
      if (G.enemies.some((e) => !e.dead && e.burn > 0)) p.gainLumen(v * dt);
    },
  }),
});
add('ember', 'em_1', tr('boons.em_1.name'), null, 0.4, (v) => tr('boons.em_1.d', { v: P(v) }), {
  on: st((s, v) => {
    s.burnRate += v;
  }),
});
add('ember', 'em_2', tr('boons.em_2.name'), null, 50, (v) => tr('boons.em_2.d', { v: I(v) }), {
  on: (v) => ({
    kill: (e) => {
      if (e.burn > 0) {
        fx.boom(e.x, e.z, 2.8, C.ember, 0.7);
        audio.play('boom', { x: e.x, z: e.z, v: 0.5 });
        hitCircle(e.x, e.z, 2.8, v, 'burst', { c: C.ember });
      }
    },
  }),
});
add('ember', 'em_3', tr('boons.em_3.name'), null, 0.18, (v) => tr('boons.em_3.d', { v: P(v) }), {
  on: st((s, v) => {
    s.vsBurn += v;
  }),
});
add('ember', 'em_4', tr('boons.em_4.name'), null, 0.14, (v) => tr('boons.em_4.d', { v: P(v) }), {
  on: st((s, v) => {
    s.burnWeak += v;
  }),
});
add(
  'ember',
  'em_5',
  tr('boons.em_5.name'),
  null,
  0.25,
  (v) => tr('boons.em_5.d', { v: P(v) }),
  {
    on: st((s, v) => {
      s.burnCap = 1;
      s.burnPow += 0.5;
      s.dotCrit += v;
    }),
  },
  leg,
);
// ------------------------------------------------------------ THALOS, Surge
add('tide', 'ti_a', tr('boons.ti_a.name'), 'attack', 12, (v) => tr('boons.ti_a.d', { v: I(v) }), {
  on: on('attack', (e, v, d, o) =>
    (o.pc ?? 1) > 0.3 || chance(0.5) ? status.surge(e, v, angOf(e.x - G.player.x, e.z - G.player.z)) : 0,
  ),
});
add('tide', 'ti_s', tr('boons.ti_s.name'), 'special', 26, (v) => tr('boons.ti_s.d', { v: I(v) }), {
  on: on('special', (e, v, d, o) =>
    (o.pc ?? 1) > 0.5 || chance(0.5) ? status.surge(e, v, angOf(e.x - G.player.x, e.z - G.player.z)) : 0,
  ),
});
add('tide', 'ti_c', tr('boons.ti_c.name'), 'cast', 0.35, (v) => tr('boons.ti_c.d', { v: P(v) }), {
  on: (v) => ({
    st: (s) => {
      s.cast += v;
    },

    hit: (e, d, src) => {
      const l = G.player.lantern;
      if (src === 'cast' && l && !e.boss) {
        const a = angOf(l.x - e.x, l.z - e.z);
        const k = 7 / (e.def?.mass || 1);
        e.kx += Math.sin(a) * k;
        e.kz += Math.cos(a) * k;
      }
    },
  }),
});
add('tide', 'ti_d', tr('boons.ti_d.name'), 'dash', 20, (v) => tr('boons.ti_d.d', { v: I(v) }), {
  on: (v) => ({
    dash: (p) => {
      fx.wave(p.x, p.z, 3, C.tide, 0.35, 0.3);
      audio.play('water', { v: 0.5 });
      eachIn(p.x, p.z, 2.8, (e) => {
        damageEnemy(e, v, 'surge', { c: C.tide });
        if (!e.boss) {
          const a = angOf(e.x - p.x, e.z - p.z);
          const k = 11 / (e.def?.mass || 1);
          e.kx += Math.sin(a) * k;
          e.kz += Math.cos(a) * k;
          e.kbHit = 0.3;
        }
      });
    },
  }),
});
add('tide', 'ti_l', tr('boons.ti_l.name'), 'lumen', 25, (v) => tr('boons.ti_l.d', { v: I(v) }), {
  on: (v) => ({
    tick: (p, dt) => {
      p.floodT = (p.floodT || 0) - dt;
      if (p.lumen < p.maxLumen * 0.25 && p.floodT <= 0) {
        p.floodT = 9;
        p.gainLumen(v);
        fx.wave(p.x, p.z, 2, C.tide, 0.4);
        audio.play('water', { v: 0.4 });
      }
    },
  }),
});
add('tide', 'ti_1', tr('boons.ti_1.name'), null, 0.35, (v) => tr('boons.ti_1.d', { v: P(v) }), {
  on: st((s, v) => {
    s.surgePow += v;
    s.surgeR += v * 2;
  }),
});
add('tide', 'ti_2', tr('boons.ti_2.name'), null, 45, (v) => tr('boons.ti_2.d', { v: I(v) }), {
  on: st((s, v) => {
    s.wallSlam += v;
  }),
});
add('tide', 'ti_3', tr('boons.ti_3.name'), null, 0.12, (v) => tr('boons.ti_3.d', { v: P(v) }), {
  on: st((s, v) => {
    s.speed += v;
    s.kb += 0.25;
  }),
});
add('tide', 'ti_4', tr('boons.ti_4.name'), null, 0.3, (v) => tr('boons.ti_4.d', { v: P(v) }), {
  on: st((s, v) => {
    s.vsArmor += v;
  }),
});
add(
  'tide',
  'ti_5',
  tr('boons.ti_5.name'),
  null,
  60,
  (v) => tr('boons.ti_5.d', { v: I(v) }),
  {
    on: (v) => ({
      tick: (p, dt) => {
        p.seaT = (p.seaT || 2) - dt;
        if (p.seaT <= 0 && G.enemies.some(alive)) {
          p.seaT = 4;
          fx.wave(p.x, p.z, 8, C.tide, 0.7, 0.16, 1.4);
          audio.play('water', { v: 0.8 });
          hitCircle(p.x, p.z, 7.5, v, 'surge', { c: C.tide });
        }
      },
    }),
  },
  leg,
);
// ------------------------------------------------------------ VOLTANE, Arc
add('storm', 'st_a', tr('boons.st_a.name'), 'attack', 13, (v) => tr('boons.st_a.d', { v: I(v) }), {
  on: on(
    'attack',
    (e, v, d, o) =>
      chance(Math.min(1, 0.35 + (o.pc ?? 1) * 0.5)) &&
      status.arc(e, v / Math.min(1, 0.35 + (o.pc ?? 1) * 0.5), 3, G.player),
  ),
});
add('storm', 'st_s', tr('boons.st_s.name'), 'special', 25, (v) => tr('boons.st_s.d', { v: I(v) }), {
  on: on(
    'special',
    (e, v, d, o) =>
      chance(Math.min(1, 0.35 + (o.pc ?? 1) * 0.5)) && status.arc(e, v / Math.min(1, 0.35 + (o.pc ?? 1) * 0.5), 3),
  ),
});
add('storm', 'st_c', tr('boons.st_c.name'), 'cast', 24, (v) => tr('boons.st_c.d', { v: I(v) }), {
  on: (v) => ({
    castTick: (z) => {
      const e = nearest(z.x, z.z, z.r);
      if (e) status.arc(e, v, 1);
    },
  }),
});
add('storm', 'st_d', tr('boons.st_d.name'), 'dash', 26, (v) => tr('boons.st_d.d', { v: I(v) }), {
  on: (v) => ({
    dash: (p) => {
      const e = nearest(p.x, p.z, 5.5);
      if (e) status.arc(e, v, 2, p);
    },
  }),
});
add('storm', 'st_l', tr('boons.st_l.name'), 'lumen', 1.5, (v) => tr('boons.st_l.d', { v: F(v) }), {
  on: (v) => ({
    arc: () => G.player.gainLumen(v),
    hit: (e, d, s, o) => {
      if (!G.player.hasArc) G.player.gainLumen(v * 0.5 * (o.pc ?? 1));
    },
  }),
});
add('storm', 'st_1', tr('boons.st_1.name'), null, 2, (v) => tr('boons.st_1.d', { v: I(v) }), {
  on: st((s, v) => {
    s.arcN += Math.round(v);
  }),
});
add('storm', 'st_2', tr('boons.st_2.name'), null, 0.3, (v) => tr('boons.st_2.d', { v: P(v) }), {
  on: st((s, v) => {
    s.arcPow += v;
  }),
});
add('storm', 'st_3', tr('boons.st_3.name'), null, 0.1, (v) => tr('boons.st_3.d', { v: P(v) }), {
  on: st((s, v) => {
    s.atkSpeed += v;
  }),
});
add('storm', 'st_4', tr('boons.st_4.name'), null, 0.3, (v) => tr('boons.st_4.d', { v: P(v) }), {
  on: st((s, v) => {
    s.novaGain += v;
  }),
});
add(
  'storm',
  'st_5',
  tr('boons.st_5.name'),
  null,
  38,
  (v) => tr('boons.st_5.d', { v: I(v) }),
  {
    on: (v) => ({
      tick: (p, dt) => {
        p.eyeT = (p.eyeT || 0) - dt;
        if (p.eyeT <= 0) {
          p.eyeT = 0.8;
          const l = G.enemies.filter((e) => alive(e) && !e.ghost);
          if (l.length) status.arc(pick(l), v, 1);
        }
      },
    }),
  },
  leg,
);
// ------------------------------------------------------------ NIVARA, Chill
add('frost', 'fr_a', tr('boons.fr_a.name'), 'attack', 0.2, (v) => tr('boons.fr_a.d', { v: P(v) }), {
  on: (v) => ({
    st: (s) => {
      s.attack += v;
    },
    hit: (e, d, src, o) => {
      if (src === 'attack') status.chill(e, Math.max(0.5, o.pc ?? 1));
    },
  }),
});
add('frost', 'fr_s', tr('boons.fr_s.name'), 'special', 0.25, (v) => tr('boons.fr_s.d', { v: P(v) }), {
  on: (v) => ({
    st: (s) => {
      s.special += v;
    },
    hit: (e, d, src, o) => {
      if (src === 'special') status.chill(e, Math.max(0.5, o.pc ?? 1));
    },
  }),
});
add('frost', 'fr_c', tr('boons.fr_c.name'), 'cast', 0.4, (v) => tr('boons.fr_c.d', { v: P(v) }), {
  on: (v) => ({
    st: (s) => {
      s.cast += v;
    },
    hit: (e, d, src) => {
      if (src === 'cast') status.chill(e, 1);
    },
  }),
});
add('frost', 'fr_d', tr('boons.fr_d.name'), 'dash', 22, (v) => tr('boons.fr_d.d', { v: I(v) }), {
  on: (v) => ({
    dash: (p) => {
      fx.wave(p.x, p.z, 2.8, C.frost, 0.3, 0.25);
      audio.play('ice', { v: 0.4 });
      eachIn(p.x, p.z, 2.6, (e) => {
        damageEnemy(e, v, 'burst', { c: C.frost });
        status.chill(e, 2);
      });
    },
  }),
});
add('frost', 'fr_l', tr('boons.fr_l.name'), 'lumen', 2.6, (v) => tr('boons.fr_l.d', { v: F(v) }), {
  on: (v) => ({ tick: (p, dt) => p.gainLumen(v * dt * (p.moveAmt < 0.1 ? 2 : 1)) }),
});
add('frost', 'fr_1', tr('boons.fr_1.name'), null, 0.18, (v) => tr('boons.fr_1.d', { v: P(v) }), {
  on: st((s, v) => {
    s.vsChill += v;
  }),
});
add('frost', 'fr_2', tr('boons.fr_2.name'), null, 60, (v) => tr('boons.fr_2.d', { v: I(v) }), {
  on: st((s, v) => {
    s.shatter += v;
  }),
});
add('frost', 'fr_3', tr('boons.fr_3.name'), null, 0.7, (v) => tr('boons.fr_3.d', { v: F(v) }), {
  on: st((s, v) => {
    s.freezeDur += v;
    s.freezeEarly += 1;
  }),
});
add('frost', 'fr_4', tr('boons.fr_4.name'), null, 0.09, (v) => tr('boons.fr_4.d', { v: P(v) }), {
  on: st((s, v) => {
    s.armor += v;
  }),
});
add(
  'frost',
  'fr_5',
  tr('boons.fr_5.name'),
  null,
  110,
  (v) => tr('boons.fr_5.d', { v: I(v) }),
  {
    on: (v) => ({
      freeze: (e) => {
        fx.wave(e.x, e.z, 4, C.frost, 0.5, 0.25, 1.5);
        audio.play('shatter', { x: e.x, z: e.z });
        eachIn(e.x, e.z, 4, (q) => {
          if (q !== e) {
            damageEnemy(q, v, 'burst', { c: C.frost });
            status.chill(q, 2);
          }
        });
      },
    }),
  },
  leg,
);
// ------------------------------------------------------------ MORWEN, Hex
add('moth', 'mo_a', tr('boons.mo_a.name'), 'attack', 38, (v) => tr('boons.mo_a.d', { v: I(v) }), {
  on: (v) => ({
    hit: (e, d, src) => {
      if (src === 'attack') status.hex(e, v);
    },
  }),
});
add('moth', 'mo_s', tr('boons.mo_s.name'), 'special', 70, (v) => tr('boons.mo_s.d', { v: I(v) }), {
  on: (v) => ({
    hit: (e, d, src) => {
      if (src === 'special') status.hex(e, v);
    },
  }),
});
add('moth', 'mo_c', tr('boons.mo_c.name'), 'cast', 34, (v) => tr('boons.mo_c.d', { v: I(v) }), {
  on: (v) => ({
    hit: (e, d, src) => {
      if (src === 'cast') status.hex(e, v);
    },
  }),
});
add('moth', 'mo_d', tr('boons.mo_d.name'), 'dash', 42, (v) => tr('boons.mo_d.d', { v: I(v) }), {
  on: (v) => ({
    dash: (p) => {
      fx.wave(p.x, p.z, 3.2, C.moth, 0.35, 0.2);
      eachIn(p.x, p.z, 3, (e) => status.hex(e, v));
    },
  }),
});
add('moth', 'mo_l', tr('boons.mo_l.name'), 'lumen', 6, (v) => tr('boons.mo_l.d', { v: I(v) }), {
  on: (v) => ({
    st: (s) => {
      s.omCost -= 0.1;
    },
    kill: () => G.player.gainLumen(v),
  }),
});
add('moth', 'mo_1', tr('boons.mo_1.name'), null, 0.3, (v) => tr('boons.mo_1.d', { v: P(v) }), {
  on: st((s, v) => {
    s.hexPow += v;
  }),
});
add('moth', 'mo_2', tr('boons.mo_2.name'), null, 0.9, (v) => tr('boons.mo_2.d', { v: F(1.8 + v) }), {
  on: st((s, v) => {
    s.hexR += v;
  }),
});
add('moth', 'mo_3', tr('boons.mo_3.name'), null, 0.35, (v) => tr('boons.mo_3.d', { v: P(v) }), {
  on: st((s, v) => {
    s.hexStack += v;
  }),
});
add('moth', 'mo_4', tr('boons.mo_4.name'), null, 0.16, (v) => tr('boons.mo_4.d', { v: P(v) }), {
  on: st((s, v) => {
    s.omega += v;
  }),
});
add(
  'moth',
  'mo_5',
  tr('boons.mo_5.name'),
  null,
  0.5,
  (v) => tr('boons.mo_5.d', { v: F(v) }),
  {
    on: (v) => ({
      st: (s) => {
        s.hexFast += v;
      },
      hit: (e) => {
        if (!e.boss && e.hp > 0 && e.hp < e.maxHp * 0.12) damageEnemy(e, e.hp + 50, 'hex', { c: C.moth });
      },
    }),
  },
  leg,
);
// ------------------------------------------------------------ BRIAR, Crit
add('thorn', 'th_a', tr('boons.th_a.name'), 'attack', 0.12, (v) => tr('boons.th_a.d', { v: P(v) }), {
  on: st((s, v) => {
    s.crit_attack += v;
  }),
});
add('thorn', 'th_s', tr('boons.th_s.name'), 'special', 0.14, (v) => tr('boons.th_s.d', { v: P(v) }), {
  on: st((s, v) => {
    s.crit_special += v;
  }),
});
add('thorn', 'th_c', tr('boons.th_c.name'), 'cast', 0.18, (v) => tr('boons.th_c.d', { v: P(v) }), {
  on: (v) => ({
    st: (s) => {
      s.crit_cast += v;
    },
    hit: (e, d, src) => {
      if (src === 'cast') status.mark(e, 3);
    },
  }),
});
add('thorn', 'th_d', tr('boons.th_d.name'), 'dash', 0.35, (v) => tr('boons.th_d.d', { v: P(v) }), {
  on: st((s, v) => {
    s.afterDash += v;
  }),
});
add('thorn', 'th_l', tr('boons.th_l.name'), 'lumen', 4, (v) => tr('boons.th_l.d', { v: F(v) }), {
  on: (v) => ({ crit: () => G.player.gainLumen(v) }),
});
add('thorn', 'th_1', tr('boons.th_1.name'), null, 0.06, (v) => tr('boons.th_1.d', { v: P(v) }), {
  on: st((s, v) => {
    s.crit += v;
  }),
});
add('thorn', 'th_2', tr('boons.th_2.name'), null, 0.4, (v) => tr('boons.th_2.d', { v: P(v) }), {
  on: st((s, v) => {
    s.critDmg += v * 2.5;
  }),
});
add('thorn', 'th_3', tr('boons.th_3.name'), null, 0.4, (v) => tr('boons.th_3.d', { v: P(v) }), {
  on: st((s, v) => {
    s.vsFull += v;
    s.backstab += 0.2;
  }),
});
add('thorn', 'th_4', tr('boons.th_4.name'), null, 0.12, (v) => tr('boons.th_4.d', { v: P(v) }), {
  on: (v) => ({
    st: (s) => {
      s.markCrit += v;
    },
    crit: (e) => status.mark(e, 4),
  }),
});
add(
  'thorn',
  'th_5',
  tr('boons.th_5.name'),
  null,
  55,
  (v) => tr('boons.th_5.d', { v: I(v) }),
  {
    on: (v) => ({
      crit: (e) => {
        const p = G.player;
        if (G.time - (p.huntT || 0) < 0.1) return;
        p.huntT = G.time;
        shoot({
          x: p.x,
          z: p.z,
          ang: rand(TAU),
          sp: 14,
          acc: 20,
          home: 9,
          dmg: v,
          src: 'burst',
          c: C.thorn,
          style: 'blade',
          size: 0.5,
          life: 1.6,
          wall: false,
        });
      },
    }),
  },
  leg,
);
// ------------------------------------------------------------ AURELIN, Dazzle
add('dawn', 'da_a', tr('boons.da_a.name'), 'attack', 0.3, (v) => tr('boons.da_a.d', { v: P(v) }), {
  on: (v) => ({
    st: (s) => {
      s.attack += v;
    },
    hit: (e, d, src) => {
      if (src === 'attack') status.dazzle(e, 2.5);
    },
  }),
});
add('dawn', 'da_s', tr('boons.da_s.name'), 'special', 0.38, (v) => tr('boons.da_s.d', { v: P(v) }), {
  on: (v) => ({
    st: (s) => {
      s.special += v;
    },
    hit: (e, d, src) => {
      if (src === 'special') status.dazzle(e, 2.5);
    },
  }),
});
add('dawn', 'da_c', tr('boons.da_c.name'), 'cast', 0.5, (v) => tr('boons.da_c.d', { v: F(v) }), {
  on: (v) => ({
    hit: (e, d, src) => {
      if (src === 'cast') status.dazzle(e, 2);
    },

    tick: (p, dt) => {
      const l = p.lantern;
      if (l && G.enemies.some(alive) && hypot(p.x - l.x, p.z - l.z) < l.r) heal(v * dt, true);
    },
  }),
});
add('dawn', 'da_d', tr('boons.da_d.name'), 'dash', 28, (v) => tr('boons.da_d.d', { v: I(v) }), {
  on: (v) => ({
    dash: (p) => {
      fx.wave(p.x, p.z, 2.8, C.dawn, 0.35, 0.25);
      eachIn(p.x, p.z, 2.6, (e) => {
        damageEnemy(e, v, 'burst', { c: C.dawn });
        status.dazzle(e, 3);
      });
    },
  }),
});
add('dawn', 'da_l', tr('boons.da_l.name'), 'lumen', 22, (v) => tr('boons.da_l.d', { v: I(v) }), {
  on: st((s, v) => {
    s.maxLumen += v;
    s.fullStart = 1;
  }),
});
add('dawn', 'da_1', tr('boons.da_1.name'), null, 3, (v) => tr('boons.da_1.d', { v: I(v) }), {
  on: st((s, v) => {
    s.roomHeal += Math.round(v);
  }),
});
add('dawn', 'da_2', tr('boons.da_2.name'), null, 0.16, (v) => tr('boons.da_2.d', { v: P(v) }), {
  on: st((s, v) => {
    s.vsDazzle += v;
  }),
});
add('dawn', 'da_3', tr('boons.da_3.name'), null, 0.18, (v) => tr('boons.da_3.d', { v: P(v) }), {
  on: st((s, v) => {
    s.highHp += v;
  }),
});
add('dawn', 'da_4', tr('boons.da_4.name'), null, 40, (v) => tr('boons.da_4.d', { v: I(v) }), {
  on: (v) => ({
    hurt: () => {
      const p = G.player;
      fx.boom(p.x, p.z, 3.4, C.dawn, 0.7);
      hitCircle(p.x, p.z, 3.4, v, 'burst', { c: C.dawn });
      eachIn(p.x, p.z, 3.4, (e) => status.dazzle(e, 4));
    },
  }),
});
add(
  'dawn',
  'da_5',
  tr('boons.da_5.name'),
  null,
  1,
  () => 'Gain a Second Wick now, and a barrier that blocks <b>1</b> hit each chamber.',
  {
    on: st((s) => {
      s.roomBarrier += 1;
    }),
    gain: (p) => {
      p.wicks++;
    },
  },
  leg,
);

// ------------------------------------------------------------ DUOS
const duo = (a, b, id, name, base, d, f) => {
  BOONS[id] = { id, star: a, star2: b, name, slot: null, base, d, ...f, duo: true };
};

duo('ember', 'tide', 'd_steam', tr('boons.ember.name'), 0.8, (v) => tr('boons.ember.d', { v: P(v) }), {
  on: st((s, v) => {
    s.steam += v;
  }),
});
duo('ember', 'storm', 'd_wild', tr('boons.ember.name2'), 14, (v) => tr('boons.ember.d2', { v: I(v) }), {
  on: (v) => ({ arc: (e) => status.burn(e, v) }),
});
duo('ember', 'moth', 'd_pyre', tr('boons.ember.name3'), 0.7, (v) => tr('boons.ember.d3', { v: P(v) }), {
  on: st((s, v) => {
    s.pyre += v;
  }),
});
duo('frost', 'storm', 'd_super', tr('boons.frost.name'), 0.6, (v) => tr('boons.frost.d', { v: P(v) }), {
  on: st((s, v) => {
    s.arcChill += v;
    s.arcN += 2;
  }),
});
duo('frost', 'thorn', 'd_glass', tr('boons.frost.name2'), 0.12, (v) => tr('boons.frost.d2', { v: P(v) }), {
  on: st((s, v) => {
    s.chillCrit += v;
    s.freezeCrit = 1;
  }),
});
duo('moth', 'thorn', 'd_mark', tr('boons.moth.name'), 0.25, (v) => tr('boons.moth.d', { v: P(v) }), {
  on: st((s, v) => {
    s.hexCrit += v;
  }),
});
duo('tide', 'moth', 'd_under', tr('boons.tide.name'), 26, (v) => tr('boons.tide.d', { v: I(v) }), {
  on: st((s, v) => {
    s.undertow = v;
  }),
});
duo('dawn', 'storm', 'd_day', tr('boons.dawn.name'), 45, (v) => tr('boons.dawn.d', { v: I(v) }), {
  on: (v) => ({
    tick: (p, dt) => {
      p.dayT = (p.dayT || 0) - dt;
      if (p.dayT <= 0) {
        const l = G.enemies.filter((e) => alive(e) && e.dazzle > 0);
        if (l.length) {
          p.dayT = 1;
          status.arc(pick(l), v, 1);
        }
      }
    },
  }),
});
duo('dawn', 'frost', 'd_white', tr('boons.dawn.name2'), 2, (v) => tr('boons.dawn.d2', { v: F(v) }), {
  on: (v) => ({
    freeze: () => {
      const r = G.run;
      if (r && (r.wm || 0) < 10) {
        r.wm = (r.wm || 0) + v;
        heal(v);
      }
    },
  }),
});

// ------------------------------------------------------------ ownership and offers
export const boonValue = (b) => {
  const d = BOONS[b.id];
  return d.base * RM[b.rar] * (1 + 0.28 * (b.lvl - 1) * (b.lvl > 4 ? 0.85 : 1));
};

export const boonText = (b) => BOONS[b.id].d(boonValue(b));

export function rollRarity(bonus = 0) {
  const L = (G.player.st.luck || 0) + bonus;
  const r = rnd();
  return r < 0.03 + L * 0.35 ? 2 : r < 0.24 + L ? 1 : 0;
}

export function offers(star, n = 3, bonus = 0) {
  const p = G.player;
  const own = p.boons;
  const has = (id) => own.some((b) => b.id === id);
  const out = [];
  const slotted = (s) => own.find((b) => BOONS[b.id].slot === s);
  const count = (s) => own.filter((b) => BOONS[b.id].star === s || BOONS[b.id].star2 === s).length;
  const pool = Object.values(BOONS).filter(
    (d) =>
      !has(d.id) &&
      (d.duo
        ? (d.star === star || d.star2 === star) &&
          count(d.star) >= 1 &&
          count(d.star2) >= 1 &&
          count(d.star) + count(d.star2) >= 3
        : d.star === star && (!d.leg || count(star) >= 3)),
  );
  const wt = (d) =>
    d.duo
      ? 5
      : d.leg
        ? 3.5
        : d.slot
          ? slotted(d.slot)
            ? 0.45
            : d.slot === 'attack' || d.slot === 'special'
              ? 5
              : 3.4
          : dependsOk(d, own)
            ? 1.9
            : 0.25;
  while (out.length < n && pool.length) {
    const d = weighted(pool, wt);
    pool.splice(pool.indexOf(d), 1);
    if (d.slot && out.some((o) => BOONS[o.id].slot === d.slot)) {
      if (pool.length > n) continue;
    }
    const sw = d.slot && slotted(d.slot);
    out.push({
      id: d.id,
      rar: d.duo ? 5 : d.leg ? 4 : Math.min(3, Math.max(rollRarity(bonus), sw ? Math.min(3, sw.rar + 1) : 0)),
      lvl: sw ? sw.lvl : 1,
      swap: sw?.id,
    });
  }
  return shuffle(out);
}

const NEED = {
  em_1: 'em',
  em_2: 'em',
  em_3: 'em',
  em_4: 'em',
  ti_1: 'ti',
  fr_1: 'fr',
  fr_2: 'fr',
  fr_3: 'fr',
  st_1: 'st',
  st_2: 'st',
  mo_1: 'mo',
  mo_2: 'mo',
  mo_3: 'mo',
  da_2: 'da',
};

const dependsOk = (d, own) =>
  !NEED[d.id] || own.some((b) => b.id.startsWith(NEED[d.id]) && ['a', 's', 'c', 'd'].includes(b.id[3]));

export function gainBoon(b) {
  const p = G.player;
  if (b.swap) p.boons = p.boons.filter((q) => q.id !== b.swap);
  const nb = { id: b.id, rar: b.rar, lvl: b.lvl || 1 };
  p.boons.push(nb);
  BOONS[b.id].gain?.(p);
  p.recalc();
  return nb;
}

export { hazard };
