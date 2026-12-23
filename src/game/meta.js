// Permanent progression: constellation cards, relics, vows. ic names a forged icon in src/assets/icons.
export const CARDS = {
  hearth: {
    ic: 'hearth',
    name: 'The Hearth',
    cost: 1,
    ash: 0,
    d: '+15 max life.',
    st: (s) => {
      s.maxHp += 15;
    },
  },
  wick: {
    ic: 'wick',
    name: 'The Second Wick',
    cost: 4,
    ash: 30,
    d: 'Revive once per run with 50% life.',
    wick: 1,
  },
  vial: {
    ic: 'vial',
    name: 'The Vial',
    cost: 1,
    ash: 20,
    d: '+20 max Lumen and +1 Lumen per second.',

    st: (s) => {
      s.maxLumen += 20;
      s.lumRegen += 1;
    },
  },
  runner: {
    ic: 'runner',
    name: 'The Runner',
    cost: 2,
    ash: 30,
    d: 'Move 8% faster.',
    st: (s) => {
      s.speed += 0.08;
    },
  },
  twins: {
    ic: 'twins',
    name: 'The Twins',
    cost: 4,
    ash: 70,
    d: '+1 Dash.',
    st: (s) => {
      s.dashes += 1;
    },
  },
  blade: {
    ic: 'blade',
    name: 'The Blade',
    cost: 2,
    ash: 40,
    d: '+10% Attack and Special damage.',

    st: (s) => {
      s.attack += 0.1;
      s.special += 0.1;
    },
  },
  lantern: {
    ic: 'lantern',
    name: 'The Lantern',
    cost: 2,
    ash: 40,
    d: '+40% Cast damage and +20% Cast radius.',

    st: (s) => {
      s.cast += 0.4;
      s.castR += 0.2;
    },
  },
  omega: {
    ic: 'door',
    name: 'The Closed Door',
    cost: 3,
    ash: 55,
    d: '+20% Ω damage. Ω moves cost 10% less.',

    st: (s) => {
      s.omega += 0.2;
      s.omCost -= 0.1;
    },
  },
  purse: {
    ic: 'purse',
    name: 'The Purse',
    cost: 1,
    ash: 25,
    d: 'Start with 80 Glints. Earn 15% more.',
    gold: 80,
    st: (s) => {
      s.gold += 0.15;
    },
  },
  thief: {
    ic: 'thief',
    name: 'The Thief',
    cost: 2,
    ash: 45,
    d: '+5% critical chance and +20% backstab damage.',

    st: (s) => {
      s.crit += 0.05;
      s.backstab += 0.2;
    },
  },
  well: {
    ic: 'well',
    name: 'The Well',
    cost: 2,
    ash: 45,
    d: 'Heal 2 life after each chamber.',
    st: (s) => {
      s.roomHeal += 2;
    },
  },
  crown: {
    ic: 'crown',
    name: 'The Crown',
    cost: 3,
    ash: 60,
    d: 'Kindlings are 12% more likely to be Rare or better.',
    st: (s) => {
      s.luck += 0.12;
    },
  },
  dice: {
    ic: 'dice',
    name: 'The Dice',
    cost: 2,
    ash: 50,
    d: 'Reroll offered Kindlings twice per run.',
    st: (s) => {
      s.rerolls += 2;
    },
  },
  eclipse: {
    ic: 'eclipse',
    name: 'The Eclipse',
    cost: 3,
    ash: 60,
    d: 'Nova charges 30% faster. +25% Nova damage.',

    st: (s) => {
      s.novaGain += 0.3;
      s.nova += 0.25;
    },
  },
};

export const RELICS = {
  t_ember: {
    ic: 'cinder',
    name: "Pyrrha's Cinder",
    star: 'ember',
    d: 'Your first Kindling comes from Pyrrha.',
  },
  t_tide: { ic: 'shell', name: "Thalos' Shell", star: 'tide', d: 'Your first Kindling comes from Thalos.' },
  t_storm: {
    ic: 'spark',
    name: "Voltane's Spark",
    star: 'storm',
    d: 'Your first Kindling comes from Voltane.',
  },
  t_frost: {
    ic: 'flake',
    name: "Nivara's Flake",
    star: 'frost',
    d: 'Your first Kindling comes from Nivara.',
  },
  t_moth: { ic: 'wing', name: "Morwen's Wing", star: 'moth', d: 'Your first Kindling comes from Morwen.' },
  t_thorn: { ic: 'barb', name: "Briar's Barb", star: 'thorn', d: 'Your first Kindling comes from Briar.' },
  t_dawn: {
    ic: 'ribbon',
    name: "Aurelin's Ribbon",
    star: 'dawn',
    d: 'Your first Kindling comes from Aurelin.',
  },
  tooth: {
    ic: 'tooth',
    name: "Hesk's Tooth",
    d: '+30 max life.',
    st: (s) => {
      s.maxHp += 30;
    },
  },
  glass: {
    ic: 'glass',
    name: 'Clockglass',
    d: '+15% damage. Take 15% more damage.',

    st: (s) => {
      s.all += 0.15;
      s.armor -= 0.15;
    },
  },
  barrier: {
    ic: 'bell',
    name: 'Bell Clapper',
    d: 'Block 1 hit in each chamber.',
    st: (s) => {
      s.roomBarrier += 1;
    },
  },
};

export const VOWS = {
  life: { ic: 'weight', name: 'Vow of Weight', max: 3, d: (n) => `Foes have +${n * 15}% life.` },
  pain: { ic: 'teeth', name: 'Vow of Teeth', max: 3, d: (n) => `Foes deal +${n * 20}% damage.` },
  haste: { ic: 'haste', name: 'Vow of Haste', max: 2, d: (n) => `Foes act ${n * 12}% faster.` },
  crowd: { ic: 'crowd', name: 'Vow of Company', max: 2, d: (n) => `Chambers hold ${n * 20}% more foes.` },
  elite: { ic: 'crowns', name: 'Vow of Crowns', max: 2, d: (n) => `Elites are ${n * 60}% more common.` },
  thirst: { ic: 'thirst', name: 'Vow of Thirst', max: 2, d: (n) => `Healing is ${n * 25}% weaker.` },
  choice: { ic: 'silence', name: 'Vow of Silence', max: 1, d: () => 'Stars offer 1 fewer Kindling.' },
  boss: { ic: 'throne', name: 'Vow of Kings', max: 1, d: () => 'Bosses start in their second phase.' },
};

export const heat = (v) => Object.values(v || {}).reduce((a, b) => a + b, 0);
