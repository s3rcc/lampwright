import { G } from '../core/state.js';
import { fx } from '../render/fx.js';
import { audio } from '../core/audio.js';
import { rnd, rgb, chance, hypot, angOf, rand, shuffle, weighted, pick, TAU } from '../core/utils.js';
import { C, status, damageEnemy, eachIn, hitCircle, zone, heal, nearest, shoot, alive, hazard } from './combat.js';

export const STARS = {
  ember: {
    name: 'Pyrrha',
    title: 'the Ember Star',
    hex: 0xff6a20,
    lines: [
      'Cold down here. I hate it. Take this and make it warm.',
      'You burn slowly, little wick. I like that. Slow things burn longest.',
      'I fell first, you know. I was always the impatient one.',
      'Ashes are only proof that something mattered.',
      'Bring the King my regards. Bring them hot.',
    ],
    first:
      'A light! A real one. Come closer, Lampwright. I am Pyrrha, and I have been smouldering at the bottom of this wood for a hundred years. Let me set something on fire. Please.',
  },
  tide: {
    name: 'Thalos',
    title: 'the Tide Star',
    hex: 0x2f9bff,
    lines: [
      'He took my ocean and made it a throne. Break it.',
      'Water does not hurry, and still it arrives.',
      'Push, and keep pushing. That is all a wave is.',
      'I taught the King to swim. I am sorry about that.',
      'Steady. You have the feet of a sailor and the sense of a gull.',
    ],
    first:
      'Peace. I am Thalos. Orrhal was mine to teach once, before he learned that a tide can also hold things under. I would like to help you correct him.',
  },
  storm: {
    name: 'Voltane',
    title: 'the Storm Star',
    hex: 0xffe14a,
    lines: [
      'Ha! Again! Louder this time!',
      'Never strikes twice? Who told you that? I strike as often as I like.',
      'They are standing very close together. How thoughtful of them.',
      'Do not think. Thinking is slow. Be quick, then think.',
      'I counted your last fight in heartbeats. Too many! Go faster!',
    ],
    first:
      'YOU! With the lamp! Do you know how DULL it is down here? No sky, no towers, not one tall tree! I am Voltane, and you are the most interesting thing to happen since I fell!',
  },
  frost: {
    name: 'Nivara',
    title: 'the Frost Star',
    hex: 0x7fe8ff,
    lines: [
      'Hold still, I tell them. In the end they all do.',
      'You are bleeding. It is an inefficient way to travel.',
      'There is no malice in winter. It simply closes the door.',
      'Take the time you need. I will take it from them.',
      'Quiet suits you better than you think.',
    ],
    first:
      'So. A Lampwright, and breathing. I am Nivara. I do not give speeches. I give people time, mostly by taking it from others. Here.',
  },
  moth: {
    name: 'Morwen',
    title: 'the Moth Star',
    hex: 0xb060ff,
    lines: [
      'Shh. They are already dead. We are only waiting for them to notice.',
      'I love your lantern. Forgive me if I stare.',
      'Every light has something circling it. Tonight it is me.',
      'A promise is a slow kind of knife.',
      'He dreams, you know. The King. I have seen it. He dreams of morning.',
    ],
    first:
      'Oh... oh, it is warm. Forgive me, I followed your light a long way down. I am Morwen. I keep small dooms, the kind that arrive a moment late. Would you carry some?',
  },
  thorn: {
    name: 'Briar',
    title: 'the Thorn Star',
    hex: 0x7ce04a,
    lines: [
      'One good cut. The rest is showing off.',
      'Upwind. Always upwind. Honestly.',
      'Everything has a soft place. Look for it.',
      'I do not hate them. I am just better at this.',
      'You hesitated back there. Do not do it again.',
    ],
    first:
      'You walk like a cart of pans. No matter. I am Briar. I hunt. The King has something of ours, and I never lose a trail. Aim where I tell you.',
  },
  dawn: {
    name: 'Aurelin',
    title: 'the Dawn Star',
    hex: 0xffa6c8,
    lines: [
      'You came back! I told the others you would.',
      'Rest is not the same as giving up. Breathe.',
      'When the Sun rises I will tell it your name first.',
      'Even here there is a little pink at the edge of things. Do you see it?',
      'Be gentle with yourself. Not with them, though.',
    ],
    first:
      'There you are! I am Aurelin. I used to go just ahead of the Sun and tell everyone it was coming. I would so like to have that job again. Shall we?',
  },
};

for (const k in STARS) {
  STARS[k].id = k;
  STARS[k].col = rgb(STARS[k].hex);
}

export const RAR = ['Common', 'Rare', 'Epic', 'Heroic', 'Legendary', 'Duo'];
export const RCOL = ['#d8d4cc', '#5fb4ff', '#c07aff', '#ff6a5a', '#ffb03a', '#a4f06a'];
export const RM = [1, 1.35, 1.75, 2.3, 1, 1];
export const SLOTS = { attack: 'Attack', special: 'Special', cast: 'Cast', dash: 'Dash', lumen: 'Lumen' };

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
add('ember', 'em_a', 'Ember Edge', 'attack', 16, (v) => `Your Attack inflicts <b>${I(v)}</b> Scorch.`, {
  on: on('attack', (e, v) => status.burn(e, v)),
});
add('ember', 'em_s', 'Ember Flourish', 'special', 24, (v) => `Your Special inflicts <b>${I(v)}</b> Scorch.`, {
  on: on('special', (e, v) => status.burn(e, v)),
});
add('ember', 'em_c', 'Ember Ring', 'cast', 20, (v) => `Your Cast inflicts <b>${I(v)}</b> Scorch with each pulse.`, {
  on: on('cast', (e, v) => status.burn(e, v)),
});
add(
  'ember',
  'em_d',
  'Cinder Step',
  'dash',
  11,
  (v) => `Your Dash leaves a trail of fire that deals <b>${I(v)}</b> damage per tick.`,
  {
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
  },
);
add(
  'ember',
  'em_l',
  'Banked Coals',
  'lumen',
  3,
  (v) => `While any foe is Scorched, restore <b>${F(v)}</b> Lumen per second.`,
  {
    on: (v) => ({
      tick: (p, dt) => {
        if (G.enemies.some((e) => !e.dead && e.burn > 0)) p.gainLumen(v * dt);
      },
    }),
  },
);
add('ember', 'em_1', 'Bellows Breath', null, 0.4, (v) => `Scorch burns <b>${P(v)}</b> faster.`, {
  on: st((s, v) => {
    s.burnRate += v;
  }),
});
add(
  'ember',
  'em_2',
  'Backdraft',
  null,
  50,
  (v) => `Scorched foes explode when slain, dealing <b>${I(v)}</b> damage nearby.`,
  {
    on: (v) => ({
      kill: (e) => {
        if (e.burn > 0) {
          fx.boom(e.x, e.z, 2.8, C.ember, 0.7);
          audio.play('boom', { x: e.x, z: e.z, v: 0.5 });
          hitCircle(e.x, e.z, 2.8, v, 'burst', { c: C.ember });
        }
      },
    }),
  },
);
add('ember', 'em_3', 'Hot Blood', null, 0.18, (v) => `Deal <b>+${P(v)}</b> damage to Scorched foes.`, {
  on: st((s, v) => {
    s.vsBurn += v;
  }),
});
add('ember', 'em_4', 'Smoulder', null, 0.14, (v) => `Scorched foes deal <b>${P(v)}</b> less damage to you.`, {
  on: st((s, v) => {
    s.burnWeak += v;
  }),
});
add(
  'ember',
  'em_5',
  'Undying Fire',
  null,
  0.25,
  (v) => `Scorch has no limit, inflicts +50%, and has a <b>${P(v)}</b> chance to be critical.`,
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
add(
  'tide',
  'ti_a',
  'Breaker Edge',
  'attack',
  12,
  (v) => `Your Attack makes a Surge for <b>${I(v)}</b> area damage and knocks foes away.`,
  {
    on: on('attack', (e, v, d, o) =>
      (o.pc ?? 1) > 0.3 || chance(0.5) ? status.surge(e, v, angOf(e.x - G.player.x, e.z - G.player.z)) : 0,
    ),
  },
);
add(
  'tide',
  'ti_s',
  'Breaker Flourish',
  'special',
  18,
  (v) => `Your Special makes a Surge for <b>${I(v)}</b> area damage.`,
  {
    on: on('special', (e, v, d, o) =>
      (o.pc ?? 1) > 0.5 || chance(0.5) ? status.surge(e, v, angOf(e.x - G.player.x, e.z - G.player.z)) : 0,
    ),
  },
);
add(
  'tide',
  'ti_c',
  'Rip Current',
  'cast',
  0.35,
  (v) => `Your Cast deals <b>+${P(v)}</b> damage and drags foes to its centre.`,
  {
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
  },
);
add(
  'tide',
  'ti_d',
  'Riptide Step',
  'dash',
  20,
  (v) => `Your Dash bursts at its start for <b>${I(v)}</b> damage and pushes foes back.`,
  {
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
  },
);
add(
  'tide',
  'ti_l',
  'Flood Tide',
  'lumen',
  25,
  (v) => `When Lumen runs low, a wave restores <b>${I(v)}</b>. Recharges in 9 s.`,
  {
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
  },
);
add('tide', 'ti_1', 'High Water', null, 0.35, (v) => `Surge damage and radius <b>+${P(v)}</b>.`, {
  on: st((s, v) => {
    s.surgePow += v;
    s.surgeR += v * 2;
  }),
});
add(
  'tide',
  'ti_2',
  'Hard Shore',
  null,
  45,
  (v) => `Foes knocked into walls take <b>${I(v)}</b> damage and are stunned.`,
  {
    on: st((s, v) => {
      s.wallSlam += v;
    }),
  },
);
add(
  'tide',
  'ti_3',
  "Undertaker's Pull",
  null,
  0.12,
  (v) => `Move <b>${P(v)}</b> faster and knock foes back 25% further.`,
  {
    on: st((s, v) => {
      s.speed += v;
      s.kb += 0.25;
    }),
  },
);
add('tide', 'ti_4', 'Salt the Wound', null, 0.3, (v) => `Deal <b>+${P(v)}</b> damage to armour.`, {
  on: st((s, v) => {
    s.vsArmor += v;
  }),
});
add(
  'tide',
  'ti_5',
  'The Whole Sea',
  null,
  60,
  (v) => `Every 4 s in combat, a wave rolls from you for <b>${I(v)}</b> damage.`,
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
add(
  'storm',
  'st_a',
  'Storm Edge',
  'attack',
  13,
  (v) => `Your Attack arcs lightning to 3 foes for <b>${I(v)}</b> damage each.`,
  {
    on: on(
      'attack',
      (e, v, d, o) =>
        chance(Math.min(1, 0.35 + (o.pc ?? 1) * 0.5)) &&
        status.arc(e, v / Math.min(1, 0.35 + (o.pc ?? 1) * 0.5), 3, G.player),
    ),
  },
);
add(
  'storm',
  'st_s',
  'Storm Flourish',
  'special',
  17,
  (v) => `Your Special arcs lightning to 3 foes for <b>${I(v)}</b> damage each.`,
  {
    on: on(
      'special',
      (e, v, d, o) =>
        chance(Math.min(1, 0.35 + (o.pc ?? 1) * 0.5)) && status.arc(e, v / Math.min(1, 0.35 + (o.pc ?? 1) * 0.5), 3),
    ),
  },
);
add(
  'storm',
  'st_c',
  'Thunderhead',
  'cast',
  24,
  (v) => `A bolt strikes a foe in your Cast every pulse for <b>${I(v)}</b> damage.`,
  {
    on: (v) => ({
      castTick: (z) => {
        const e = nearest(z.x, z.z, z.r);
        if (e) status.arc(e, v, 1);
      },
    }),
  },
);
add(
  'storm',
  'st_d',
  'Flash Step',
  'dash',
  26,
  (v) => `Your Dash strikes nearby foes with lightning for <b>${I(v)}</b> damage.`,
  {
    on: (v) => ({
      dash: (p) => {
        const e = nearest(p.x, p.z, 5.5);
        if (e) status.arc(e, v, 2, p);
      },
    }),
  },
);
add(
  'storm',
  'st_l',
  'Static Charge',
  'lumen',
  1.5,
  (v) => `Each time your lightning hits a foe, restore <b>${F(v)}</b> Lumen.`,
  {
    on: (v) => ({
      arc: () => G.player.gainLumen(v),
      hit: (e, d, s, o) => {
        if (!G.player.hasArc) G.player.gainLumen(v * 0.5 * (o.pc ?? 1));
      },
    }),
  },
);
add('storm', 'st_1', 'Forked Path', null, 2, (v) => `Lightning jumps to <b>${I(v)}</b> more foes.`, {
  on: st((s, v) => {
    s.arcN += Math.round(v);
  }),
});
add('storm', 'st_2', 'High Voltage', null, 0.3, (v) => `Lightning damage <b>+${P(v)}</b>.`, {
  on: st((s, v) => {
    s.arcPow += v;
  }),
});
add('storm', 'st_3', 'Quicksilver', null, 0.1, (v) => `Attack speed <b>+${P(v)}</b>.`, {
  on: st((s, v) => {
    s.atkSpeed += v;
  }),
});
add('storm', 'st_4', 'Overload', null, 0.3, (v) => `Nova charges <b>${P(v)}</b> faster.`, {
  on: st((s, v) => {
    s.novaGain += v;
  }),
});
add(
  'storm',
  'st_5',
  'Eye of the Storm',
  null,
  38,
  (v) => `In combat, a random foe is struck every 0.8 s for <b>${I(v)}</b> damage.`,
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
add('frost', 'fr_a', 'Rime Edge', 'attack', 0.2, (v) => `Your Attack deals <b>+${P(v)}</b> damage and Chills.`, {
  on: (v) => ({
    st: (s) => {
      s.attack += v;
    },
    hit: (e, d, src, o) => {
      if (src === 'attack') status.chill(e, Math.max(0.5, o.pc ?? 1));
    },
  }),
});
add('frost', 'fr_s', 'Rime Flourish', 'special', 0.25, (v) => `Your Special deals <b>+${P(v)}</b> damage and Chills.`, {
  on: (v) => ({
    st: (s) => {
      s.special += v;
    },
    hit: (e, d, src, o) => {
      if (src === 'special') status.chill(e, Math.max(0.5, o.pc ?? 1));
    },
  }),
});
add(
  'frost',
  'fr_c',
  'Winter Garden',
  'cast',
  0.4,
  (v) => `Your Cast deals <b>+${P(v)}</b> damage and Chills with each pulse.`,
  {
    on: (v) => ({
      st: (s) => {
        s.cast += v;
      },
      hit: (e, d, src) => {
        if (src === 'cast') status.chill(e, 1);
      },
    }),
  },
);
add(
  'frost',
  'fr_d',
  'Glacial Step',
  'dash',
  22,
  (v) => `Your Dash bursts with frost for <b>${I(v)}</b> damage and Chills twice.`,
  {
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
  },
);
add(
  'frost',
  'fr_l',
  'Meltwater',
  'lumen',
  2.6,
  (v) => `Restore <b>${F(v)}</b> more Lumen per second, doubled while standing still.`,
  { on: (v) => ({ tick: (p, dt) => p.gainLumen(v * dt * (p.moveAmt < 0.1 ? 2 : 1)) }) },
);
add('frost', 'fr_1', 'Brittle', null, 0.18, (v) => `Deal <b>+${P(v)}</b> damage to Chilled foes.`, {
  on: st((s, v) => {
    s.vsChill += v;
  }),
});
add('frost', 'fr_2', 'Shatterpoint', null, 60, (v) => `Freezing a foe deals <b>${I(v)}</b> more damage.`, {
  on: st((s, v) => {
    s.shatter += v;
  }),
});
add('frost', 'fr_3', 'Deep Winter', null, 0.7, (v) => `Freeze lasts <b>${F(v)}</b> s longer and needs 1 less stack.`, {
  on: st((s, v) => {
    s.freezeDur += v;
    s.freezeEarly += 1;
  }),
});
add('frost', 'fr_4', 'Ice Skin', null, 0.09, (v) => `<b>+${P(v)}</b> Defense.`, {
  on: st((s, v) => {
    s.armor += v;
  }),
});
add(
  'frost',
  'fr_5',
  'Absolute Zero',
  null,
  110,
  (v) => `Freezing a foe bursts for <b>${I(v)}</b> area damage and Chills all it hits.`,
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
add(
  'moth',
  'mo_a',
  'Dusk Edge',
  'attack',
  38,
  (v) => `Your Attack inflicts Hex, which bursts after 1 s for <b>${I(v)}</b> damage.`,
  {
    on: (v) => ({
      hit: (e, d, src) => {
        if (src === 'attack') status.hex(e, v);
      },
    }),
  },
);
add('moth', 'mo_s', 'Dusk Flourish', 'special', 48, (v) => `Your Special inflicts Hex for <b>${I(v)}</b> damage.`, {
  on: (v) => ({
    hit: (e, d, src) => {
      if (src === 'special') status.hex(e, v);
    },
  }),
});
add('moth', 'mo_c', 'Moth Garden', 'cast', 34, (v) => `Your Cast inflicts Hex for <b>${I(v)}</b> damage.`, {
  on: (v) => ({
    hit: (e, d, src) => {
      if (src === 'cast') status.hex(e, v);
    },
  }),
});
add(
  'moth',
  'mo_d',
  'Veil Step',
  'dash',
  42,
  (v) => `Your Dash inflicts Hex on nearby foes for <b>${I(v)}</b> damage.`,
  {
    on: (v) => ({
      dash: (p) => {
        fx.wave(p.x, p.z, 3.2, C.moth, 0.35, 0.2);
        eachIn(p.x, p.z, 3, (e) => status.hex(e, v));
      },
    }),
  },
);
add(
  'moth',
  'mo_l',
  'Drawn to Flame',
  'lumen',
  6,
  (v) => `Slain foes release <b>${I(v)}</b> Lumen. Ω moves cost 10% less.`,
  {
    on: (v) => ({
      st: (s) => {
        s.omCost -= 0.1;
      },
      kill: () => G.player.gainLumen(v),
    }),
  },
);
add('moth', 'mo_1', 'Deep Regret', null, 0.3, (v) => `Hex damage <b>+${P(v)}</b>.`, {
  on: st((s, v) => {
    s.hexPow += v;
  }),
});
add(
  'moth',
  'mo_2',
  'Spreading Wings',
  null,
  0.9,
  (v) => `Hex bursts also hit every foe within <b>${F(1.8 + v)}</b> m for half damage.`,
  {
    on: st((s, v) => {
      s.hexR += v;
    }),
  },
);
add('moth', 'mo_3', 'Compounding', null, 0.35, (v) => `Hitting a Hexed foe again adds <b>${P(v)}</b> to its Hex.`, {
  on: st((s, v) => {
    s.hexStack += v;
  }),
});
add('moth', 'mo_4', 'Night Eyes', null, 0.16, (v) => `Ω moves deal <b>+${P(v)}</b> damage.`, {
  on: st((s, v) => {
    s.omega += v;
  }),
});
add(
  'moth',
  'mo_5',
  'Last Lullaby',
  null,
  0.5,
  (v) => `Hex arrives <b>${F(v)}</b> s sooner. Foes below 12% life are taken at once.`,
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
add('thorn', 'th_a', 'Thorn Edge', 'attack', 0.12, (v) => `Your Attack has <b>+${P(v)}</b> critical chance.`, {
  on: st((s, v) => {
    s.crit_attack += v;
  }),
});
add('thorn', 'th_s', 'Thorn Flourish', 'special', 0.14, (v) => `Your Special has <b>+${P(v)}</b> critical chance.`, {
  on: st((s, v) => {
    s.crit_special += v;
  }),
});
add(
  'thorn',
  'th_c',
  'Snare',
  'cast',
  0.18,
  (v) => `Your Cast has <b>+${P(v)}</b> critical chance and Marks foes, so they take +20% damage.`,
  {
    on: (v) => ({
      st: (s) => {
        s.crit_cast += v;
      },
      hit: (e, d, src) => {
        if (src === 'cast') status.mark(e, 3);
      },
    }),
  },
);
add('thorn', 'th_d', 'Stalking Step', 'dash', 0.35, (v) => `For 1 s after a Dash, deal <b>+${P(v)}</b> damage.`, {
  on: st((s, v) => {
    s.afterDash += v;
  }),
});
add('thorn', 'th_l', 'Clean Kill', 'lumen', 4, (v) => `Critical hits restore <b>${F(v)}</b> Lumen.`, {
  on: (v) => ({ crit: () => G.player.gainLumen(v) }),
});
add('thorn', 'th_1', "Killer's Eye", null, 0.06, (v) => `<b>+${P(v)}</b> critical chance to everything.`, {
  on: st((s, v) => {
    s.crit += v;
  }),
});
add('thorn', 'th_2', 'Deep Cuts', null, 0.4, (v) => `Critical hits deal <b>+${P(v)}</b> damage.`, {
  on: st((s, v) => {
    s.critDmg += v * 2.5;
  }),
});
add(
  'thorn',
  'th_3',
  'Ambush',
  null,
  0.4,
  (v) => `Deal <b>+${P(v)}</b> damage to foes at full life, and +20% backstab.`,
  {
    on: st((s, v) => {
      s.vsFull += v;
      s.backstab += 0.2;
    }),
  },
);
add(
  'thorn',
  'th_4',
  'Marked Prey',
  null,
  0.12,
  (v) => `Critical hits Mark foes. Marked foes are <b>${P(v)}</b> more likely to be crit.`,
  {
    on: (v) => ({
      st: (s) => {
        s.markCrit += v;
      },
      crit: (e) => status.mark(e, 4),
    }),
  },
);
add(
  'thorn',
  'th_5',
  'The Wild Hunt',
  null,
  55,
  (v) => `Critical hits loose a hunting thorn for <b>${I(v)}</b> damage.`,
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
add(
  'dawn',
  'da_a',
  'Dawn Edge',
  'attack',
  0.3,
  (v) => `Your Attack deals <b>+${P(v)}</b> damage and Dazzles, so foes deal 35% less.`,
  {
    on: (v) => ({
      st: (s) => {
        s.attack += v;
      },
      hit: (e, d, src) => {
        if (src === 'attack') status.dazzle(e, 2.5);
      },
    }),
  },
);
add('dawn', 'da_s', 'Dawn Flourish', 'special', 0.38, (v) => `Your Special deals <b>+${P(v)}</b> damage and Dazzles.`, {
  on: (v) => ({
    st: (s) => {
      s.special += v;
    },
    hit: (e, d, src) => {
      if (src === 'special') status.dazzle(e, 2.5);
    },
  }),
});
add(
  'dawn',
  'da_c',
  'Sanctuary',
  'cast',
  0.5,
  (v) => `Your Cast Dazzles foes. Standing inside it heals <b>${F(v)}</b> life per second.`,
  {
    on: (v) => ({
      hit: (e, d, src) => {
        if (src === 'cast') status.dazzle(e, 2);
      },

      tick: (p, dt) => {
        const l = p.lantern;
        if (l && G.enemies.some(alive) && hypot(p.x - l.x, p.z - l.z) < l.r) heal(v * dt, true);
      },
    }),
  },
);
add('dawn', 'da_d', 'Morning Step', 'dash', 28, (v) => `Your Dash flares for <b>${I(v)}</b> damage and Dazzles foes.`, {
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
add('dawn', 'da_l', 'First Light', 'lumen', 22, (v) => `<b>+${I(v)}</b> max Lumen, and start each chamber full.`, {
  on: st((s, v) => {
    s.maxLumen += v;
    s.fullStart = 1;
  }),
});
add('dawn', 'da_1', 'Kind Hours', null, 3, (v) => `Heal <b>${I(v)}</b> life after each chamber.`, {
  on: st((s, v) => {
    s.roomHeal += Math.round(v);
  }),
});
add('dawn', 'da_2', 'Blinding', null, 0.16, (v) => `Deal <b>+${P(v)}</b> damage to Dazzled foes.`, {
  on: st((s, v) => {
    s.vsDazzle += v;
  }),
});
add('dawn', 'da_3', 'Full Heart', null, 0.18, (v) => `Deal <b>+${P(v)}</b> damage while above 80% life.`, {
  on: st((s, v) => {
    s.highHp += v;
  }),
});
add('dawn', 'da_4', 'Halo', null, 40, (v) => `When hit, flare for <b>${I(v)}</b> damage and Dazzle nearby foes.`, {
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
  'Everdawn',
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

duo('ember', 'tide', 'd_steam', 'Scalding Steam', 0.8, (v) => `Surge deals <b>+${P(v)}</b> damage to Scorched foes.`, {
  on: st((s, v) => {
    s.steam += v;
  }),
});
duo('ember', 'storm', 'd_wild', 'Wildfire', 14, (v) => `Your lightning also inflicts <b>${I(v)}</b> Scorch.`, {
  on: (v) => ({ arc: (e) => status.burn(e, v) }),
});
duo(
  'ember',
  'moth',
  'd_pyre',
  'Funeral Pyre',
  0.7,
  (v) => `Hex bursts inflict <b>${P(v)}</b> of their damage again as Scorch.`,
  {
    on: st((s, v) => {
      s.pyre += v;
    }),
  },
);
duo(
  'frost',
  'storm',
  'd_super',
  'Superconductor',
  0.6,
  (v) => `Lightning deals <b>+${P(v)}</b> damage to Chilled foes and jumps to 2 more.`,
  {
    on: st((s, v) => {
      s.arcChill += v;
      s.arcN += 2;
    }),
  },
);
duo(
  'frost',
  'thorn',
  'd_glass',
  'Glass Thorns',
  0.12,
  (v) => `<b>+${P(v)}</b> critical chance against Chilled foes. Frozen foes are always crit.`,
  {
    on: st((s, v) => {
      s.chillCrit += v;
      s.freezeCrit = 1;
    }),
  },
);
duo('moth', 'thorn', 'd_mark', 'Written in Red', 0.25, (v) => `Hex has a <b>${P(v)}</b> chance to be critical.`, {
  on: st((s, v) => {
    s.hexCrit += v;
  }),
});
duo(
  'tide',
  'moth',
  'd_under',
  'Undertow',
  26,
  (v) => `Surge pulls foes in instead of away, and Hexes them for <b>${I(v)}</b>.`,
  {
    on: st((s, v) => {
      s.undertow = v;
    }),
  },
);
duo(
  'dawn',
  'storm',
  'd_day',
  'Daybreak Thunder',
  45,
  (v) => `Lightning strikes a Dazzled foe every second for <b>${I(v)}</b> damage.`,
  {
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
  },
);
duo(
  'dawn',
  'frost',
  'd_white',
  'White Morning',
  2,
  (v) => `Freezing a foe heals <b>${F(v)}</b> life, up to 10 per chamber.`,
  {
    on: (v) => ({
      freeze: () => {
        const r = G.run;
        if (r && (r.wm || 0) < 10) {
          r.wm = (r.wm || 0) + v;
          heal(v);
        }
      },
    }),
  },
);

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
  const stars = new Set(own.map((b) => BOONS[b.id].star));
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
