import { tr } from '../lang/index.js';
// Permanent progression: constellation cards, relics, vows. ic names a forged icon in src/assets/icons.
export const CARDS = {
  hearth: {
    ic: 'hearth',
    name: tr('meta.cards.hearth.name'),
    cost: 1,
    ash: 0,
    d: tr('meta.cards.hearth.d'),
    st: (s) => {
      s.maxHp += 15;
    },
  },
  wick: {
    ic: 'wick',
    name: tr('meta.cards.wick.name'),
    cost: 4,
    ash: 30,
    d: tr('meta.cards.wick.d'),
    wick: 1,
  },
  vial: {
    ic: 'vial',
    name: tr('meta.cards.vial.name'),
    cost: 1,
    ash: 20,
    d: tr('meta.cards.vial.d'),

    st: (s) => {
      s.maxLumen += 20;
      s.lumRegen += 1;
    },
  },
  runner: {
    ic: 'runner',
    name: tr('meta.cards.runner.name'),
    cost: 2,
    ash: 30,
    d: tr('meta.cards.runner.d'),
    st: (s) => {
      s.speed += 0.08;
    },
  },
  twins: {
    ic: 'twins',
    name: tr('meta.cards.twins.name'),
    cost: 4,
    ash: 70,
    d: tr('meta.cards.twins.d'),
    st: (s) => {
      s.dashes += 1;
    },
  },
  blade: {
    ic: 'blade',
    name: tr('meta.cards.blade.name'),
    cost: 2,
    ash: 40,
    d: tr('meta.cards.blade.d'),

    st: (s) => {
      s.attack += 0.1;
      s.special += 0.1;
    },
  },
  lantern: {
    ic: 'lantern',
    name: tr('meta.cards.lantern.name'),
    cost: 2,
    ash: 40,
    d: tr('meta.cards.lantern.d'),

    st: (s) => {
      s.cast += 0.4;
      s.castR += 0.2;
    },
  },
  omega: {
    ic: 'door',
    name: tr('meta.cards.omega.name'),
    cost: 3,
    ash: 55,
    d: tr('meta.cards.omega.d'),

    st: (s) => {
      s.omega += 0.2;
      s.omCost -= 0.1;
    },
  },
  purse: {
    ic: 'purse',
    name: tr('meta.cards.purse.name'),
    cost: 1,
    ash: 25,
    d: tr('meta.cards.purse.d'),
    gold: 80,
    st: (s) => {
      s.gold += 0.15;
    },
  },
  thief: {
    ic: 'thief',
    name: tr('meta.cards.thief.name'),
    cost: 2,
    ash: 45,
    d: tr('meta.cards.thief.d'),

    st: (s) => {
      s.crit += 0.05;
      s.backstab += 0.2;
    },
  },
  well: {
    ic: 'well',
    name: tr('meta.cards.well.name'),
    cost: 2,
    ash: 45,
    d: tr('meta.cards.well.d'),
    st: (s) => {
      s.roomHeal += 2;
    },
  },
  crown: {
    ic: 'crown',
    name: tr('meta.cards.crown.name'),
    cost: 3,
    ash: 60,
    d: tr('meta.cards.crown.d'),
    st: (s) => {
      s.luck += 0.12;
    },
  },
  dice: {
    ic: 'dice',
    name: tr('meta.cards.dice.name'),
    cost: 2,
    ash: 50,
    d: tr('meta.cards.dice.d'),
    st: (s) => {
      s.rerolls += 2;
    },
  },
  eclipse: {
    ic: 'eclipse',
    name: tr('meta.cards.eclipse.name'),
    cost: 3,
    ash: 60,
    d: tr('meta.cards.eclipse.d'),

    st: (s) => {
      s.novaGain += 0.3;
      s.nova += 0.25;
    },
  },
};

export const RELICS = {
  t_ember: {
    ic: 'cinder',
    name: tr('meta.relics.t_ember.name'),
    star: 'ember',
    d: tr('meta.relics.t_ember.d'),
  },
  t_tide: { ic: 'shell', name: tr('meta.relics.t_tide.name'), star: 'tide', d: tr('meta.relics.t_tide.d') },
  t_storm: {
    ic: 'spark',
    name: tr('meta.relics.t_storm.name'),
    star: 'storm',
    d: tr('meta.relics.t_storm.d'),
  },
  t_frost: {
    ic: 'flake',
    name: tr('meta.relics.t_frost.name'),
    star: 'frost',
    d: tr('meta.relics.t_frost.d'),
  },
  t_moth: { ic: 'wing', name: tr('meta.relics.t_moth.name'), star: 'moth', d: tr('meta.relics.t_moth.d') },
  t_thorn: { ic: 'barb', name: tr('meta.relics.t_thorn.name'), star: 'thorn', d: tr('meta.relics.t_thorn.d') },
  t_dawn: {
    ic: 'ribbon',
    name: tr('meta.relics.t_dawn.name'),
    star: 'dawn',
    d: tr('meta.relics.t_dawn.d'),
  },
  tooth: {
    ic: 'tooth',
    name: tr('meta.relics.tooth.name'),
    d: tr('meta.relics.tooth.d'),
    st: (s) => {
      s.maxHp += 30;
    },
  },
  glass: {
    ic: 'glass',
    name: tr('meta.relics.glass.name'),
    d: tr('meta.relics.glass.d'),

    st: (s) => {
      s.all += 0.15;
      s.armor -= 0.15;
    },
  },
  barrier: {
    ic: 'bell',
    name: tr('meta.relics.barrier.name'),
    d: tr('meta.relics.barrier.d'),
    st: (s) => {
      s.roomBarrier += 1;
    },
  },
};

export const VOWS = {
  life: { ic: 'weight', name: tr('meta.vows.life.name'), max: 3, d: (n) => tr('meta.vows.life.d', { n: n * 15 }) },
  pain: { ic: 'teeth', name: tr('meta.vows.pain.name'), max: 3, d: (n) => tr('meta.vows.pain.d', { n: n * 20 }) },
  haste: { ic: 'haste', name: tr('meta.vows.haste.name'), max: 2, d: (n) => tr('meta.vows.haste.d', { n: n * 12 }) },
  crowd: { ic: 'crowd', name: tr('meta.vows.crowd.name'), max: 2, d: (n) => tr('meta.vows.crowd.d', { n: n * 20 }) },
  elite: { ic: 'crowns', name: tr('meta.vows.elite.name'), max: 2, d: (n) => tr('meta.vows.elite.d', { n: n * 60 }) },
  thirst: {
    ic: 'thirst',
    name: tr('meta.vows.thirst.name'),
    max: 2,
    d: (n) => tr('meta.vows.thirst.d', { n: n * 25 }),
  },
  choice: { ic: 'silence', name: tr('meta.vows.choice.name'), max: 1, d: () => tr('meta.vows.choice.d') },
  boss: { ic: 'throne', name: tr('meta.vows.boss.name'), max: 1, d: () => tr('meta.vows.boss.d') },
};

export const heat = (v) => Object.values(v || {}).reduce((a, b) => a + b, 0);
