// Errands: what the people of the Lamphouse ask for. Each person has a short chain; finishing it earns a gift
// that lasts.
// The rest of the game only calls track(event, data). Everything an errand needs to know is in this file.
import { G, later } from '../core/state.js';
import { store } from '../core/save.js';
import { audio } from '../core/audio.js';
import { tr } from '../lang/index.js';

const realmOf = { wood: 1, brass: 2, abyss: 3 };

/**
 * who asks, ask: how they put it, done: what they say after, n: how many, on: {event: (data) => how much it
 * counts}, pay: {ash, shard}, need: only once this is true
 */
export const QUESTS = {
  rounds: {
    who: 'quill',
    name: tr('quests.rounds.name'),
    goal: tr('quests.rounds.goal'),
    where: tr('quests.rounds.where'),
    n: 5,
    isle: 1,
    ask: tr('quests.rounds.ask'),
    done: tr('quests.rounds.done'),
    pay: { ash: 25 },
    on: { lamp: () => 1 },
  },
  names: {
    who: 'quill',
    name: tr('quests.names.name'),
    goal: tr('quests.names.goal'),
    where: tr('quests.names.where'),
    n: 10,
    ask: tr('quests.names.ask'),
    done: tr('quests.names.done'),
    pay: { ash: 40, shard: 1 },
    on: { kind: () => 1 },
  },
  blank: {
    who: 'quill',
    name: tr('quests.blank.name'),
    goal: tr('quests.blank.goal'),
    where: tr('quests.blank.where'),
    n: 1,
    ask: tr('quests.blank.ask'),
    done: tr('quests.blank.done'),
    pay: { ash: 120, shard: 3 },
    on: { win: () => 1 },
  },
  edge: {
    who: 'hobb',
    name: tr('quests.edge.name'),
    goal: tr('quests.edge.goal'),
    where: tr('quests.edge.where'),
    n: 3,
    ask: tr('quests.edge.ask'),
    done: tr('quests.edge.done'),
    pay: { ash: 30 },
    on: { temper: () => 1 },
  },
  scrap: {
    who: 'hobb',
    name: tr('quests.scrap.name'),
    goal: tr('quests.scrap.goal'),
    where: tr('quests.scrap.where'),
    n: 6,
    ask: tr('quests.scrap.ask'),
    done: tr('quests.scrap.done'),
    pay: { ash: 45, shard: 1 },
    on: { crown: () => 1 },
  },
  furnace: {
    who: 'hobb',
    name: tr('quests.furnace.name'),
    goal: tr('quests.furnace.goal'),
    where: tr('quests.furnace.where'),
    n: 1,
    ask: tr('quests.furnace.ask'),
    done: tr('quests.furnace.done'),
    pay: { ash: 60, shard: 2 },
    on: { boss: (d) => d.realm === 'brass' },
  },
  seven: {
    who: 'selka',
    name: tr('quests.seven.name'),
    goal: tr('quests.seven.goal'),
    where: tr('quests.seven.where'),
    n: 7,
    ask: tr('quests.seven.ask'),
    done: tr('quests.seven.done'),
    pay: { ash: 40, shard: 1 },
    on: {
      star: (d, q) => {
        const s = (q.set ||= []);
        if (s.includes(d.id)) return 0;
        s.push(d.id);
        return 1;
      },
    },
  },
  omens: {
    who: 'selka',
    name: tr('quests.omens.name'),
    goal: tr('quests.omens.goal'),
    where: tr('quests.omens.where'),
    n: 4,
    ask: tr('quests.omens.ask'),
    done: tr('quests.omens.done'),
    pay: { ash: 50, shard: 1 },
    on: { room: (d) => !!d.omen },
  },
  jars: {
    who: 'pip',
    name: tr('quests.jars.name'),
    goal: tr('quests.jars.goal'),
    where: tr('quests.jars.where'),
    n: 25,
    ask: tr('quests.jars.ask'),
    done: tr('quests.jars.done'),
    pay: { ash: 25 },
    on: { jar: () => 1 },
  },
  bright: {
    who: 'pip',
    name: tr('quests.bright.name'),
    goal: tr('quests.bright.goal'),
    where: tr('quests.bright.where'),
    n: 20,
    best: 1,
    ask: tr('quests.bright.ask'),
    done: tr('quests.bright.done'),
    pay: { ash: 40, shard: 1 },
    on: { blaze: (d) => d.n },
  },
  unhurt: {
    who: 'elder',
    name: tr('quests.unhurt.name'),
    goal: tr('quests.unhurt.goal'),
    where: tr('quests.unhurt.where'),
    n: 5,
    ask: tr('quests.unhurt.ask'),
    done: tr('quests.unhurt.done'),
    pay: { ash: 45 },
    on: { room: (d) => !d.hurt },
  },
  small: {
    who: 'elder',
    name: tr('quests.small.name'),
    goal: tr('quests.small.goal'),
    where: tr('quests.small.where'),
    n: 1,
    ask: tr('quests.small.ask'),
    done: tr('quests.small.done'),
    pay: { ash: 60, shard: 2 },
    on: { boss: (d) => d.heat > 0 },
  },
  cargo: {
    who: 'wherry',
    name: tr('quests.cargo.name'),
    goal: tr('quests.cargo.goal'),
    where: tr('quests.cargo.where'),
    n: 3,
    isle: 1,
    ask: tr('quests.cargo.ask'),
    done: tr('quests.cargo.done'),
    pay: { ash: 20 },
    on: { crate: () => 1 },
  },
  fare: {
    who: 'wherry',
    name: tr('quests.fare.name'),
    goal: tr('quests.fare.goal'),
    where: tr('quests.fare.where'),
    n: 400,
    ask: tr('quests.fare.ask'),
    done: tr('quests.fare.done'),
    pay: { ash: 50, shard: 1 },
    on: { spend: (d) => d.v },
  },
  straw: {
    who: 'tamsin',
    name: tr('quests.straw.name'),
    goal: tr('quests.straw.goal'),
    where: tr('quests.straw.where'),
    n: 800,
    isle: 1,
    ask: tr('quests.straw.ask'),
    done: tr('quests.straw.done'),
    pay: { ash: 20 },
    on: { straw: (d) => d.v },
  },
  arms: {
    who: 'tamsin',
    name: tr('quests.arms.name'),
    goal: tr('quests.arms.goal'),
    where: tr('quests.arms.where'),
    n: 6,
    ask: tr('quests.arms.ask'),
    done: tr('quests.arms.done'),
    pay: { ash: 50, shard: 1 },
    on: {
      room: (d, q) => {
        const s = (q.set ||= {});
        if ((s[d.hero] || 0) >= 3 || (!s[d.hero] && Object.keys(s).length >= 2)) return 0;
        s[d.hero] = (s[d.hero] || 0) + 1;
        return 1;
      },
    },
  },
  guard: {
    who: 'tamsin',
    name: tr('quests.guard.name'),
    goal: tr('quests.guard.goal'),
    where: tr('quests.guard.where'),
    n: 3,
    ask: tr('quests.guard.ask'),
    done: tr('quests.guard.done'),
    pay: { ash: 60, shard: 2 },
    on: { guardian: () => 1 },
  },
  thorns: {
    who: 'fen',
    name: tr('quests.thorns.name'),
    goal: tr('quests.thorns.goal'),
    where: tr('quests.thorns.where'),
    n: 30,
    bed: 0,
    ask: tr('quests.thorns.ask'),
    done: tr('quests.thorns.done'),
    pay: { ash: 30 },
    on: { kill: (d) => d.realm === 'wood' },
  },
  spores: {
    who: 'fen',
    name: tr('quests.spores.name'),
    goal: tr('quests.spores.goal'),
    where: tr('quests.spores.where'),
    n: 12,
    bed: 1,
    ask: tr('quests.spores.ask'),
    done: tr('quests.spores.done'),
    pay: { ash: 40, shard: 1 },
    on: { kill: (d) => ['sporecap', 'hazecap', 'thornling'].includes(d.id) },
  },
  water: {
    who: 'fen',
    name: tr('quests.water.name'),
    goal: tr('quests.water.goal'),
    where: tr('quests.water.where'),
    n: 1,
    bed: 2,
    ask: tr('quests.water.ask'),
    done: tr('quests.water.done'),
    pay: { ash: 70, shard: 2 },
    on: { realm: (d) => realmOf[d.id] === 3 },
  },
  first: {
    who: 'cresset',
    name: tr('quests.first.name'),
    goal: tr('quests.first.goal'),
    where: tr('quests.first.where'),
    n: 1,
    ask: tr('quests.first.ask'),
    done: tr('quests.first.done'),
    pay: { ash: 30 },
    on: { floor: () => 1 },
  },
  half: {
    who: 'cresset',
    name: tr('quests.half.name'),
    goal: tr('quests.half.goal'),
    where: tr('quests.half.where'),
    n: 5,
    best: 1,
    ask: tr('quests.half.ask'),
    done: tr('quests.half.done'),
    pay: { ash: 60, shard: 2 },
    on: { floor: (d) => d.n },
  },
  nine: {
    who: 'cresset',
    name: tr('quests.nine.name'),
    goal: tr('quests.nine.goal'),
    where: tr('quests.nine.where'),
    n: 9,
    best: 1,
    ask: tr('quests.nine.ask'),
    done: tr('quests.nine.done'),
    pay: { ash: 150, shard: 5 },
    on: { floor: (d) => d.n },
  },
};

/** what each person gives you for good when their chain is done */
export const THANKS = {
  quill: { ic: 'ledger', d: tr('quests.thanks.quill.d') },
  hobb: {
    ic: 'temper',
    d: '+5% damage.',
    st: (s) => {
      s.all += 0.05;
    },
  },
  selka: {
    ic: 'dice',
    d: tr('quests.thanks.selka.d'),
    st: (s) => {
      s.rerolls += 1;
    },
  },
  pip: {
    ic: 'nova',
    d: tr('quests.thanks.pip.d'),
    st: (s) => {
      s.novaGain += 0.12;
    },
  },
  elder: {
    ic: 'heart',
    d: tr('quests.thanks.elder.d'),
    st: (s) => {
      s.maxHp += 20;
    },
  },
  wherry: { ic: 'gold', d: tr('quests.thanks.wherry.d') },
  tamsin: {
    ic: 'speed',
    d: tr('quests.thanks.tamsin.d'),
    st: (s) => {
      s.speed += 0.05;
    },
  },
  fen: {
    ic: 'well',
    d: tr('quests.thanks.fen.d'),
    st: (s) => {
      s.roomHeal += 2;
    },
  },
  cresset: {
    ic: 'boss',
    d: tr('quests.thanks.cresset.d'),
    st: (s) => {
      s.crit += 0.08;
    },
  },
};

const Q = () => {
  const q = (G.save.quests ||= {});
  q.on ||= {};
  q.done ||= {};
  return q;
};

export const chain = (who) => Object.keys(QUESTS).filter((k) => QUESTS[k].who === who);

/** 'new' offered, 'on' running, 'ready' to hand in, 'done' */
export const stateOf = (id) => {
  const q = Q();
  return q.done[id] ? 'done' : q.on[id] ? (q.on[id].n >= QUESTS[id].n ? 'ready' : 'on') : 'new';
};

/** what this person has for you now: the first errand in their chain that is not finished */
export const current = (who) => {
  const id = chain(who).find((k) => stateOf(k) !== 'done');
  return id ? { id, state: stateOf(id), ...QUESTS[id], have: Math.min(QUESTS[id].n, Q().on[id]?.n || 0) } : null;
};

export const thanked = (who) => chain(who).every((k) => stateOf(k) === 'done');
export const active = () => Object.keys(Q().on).filter((k) => QUESTS[k] && !Q().done[k]);
export const have = (id) => Math.min(QUESTS[id].n, Q().on[id]?.n || 0);
export const running = (id) => stateOf(id) === 'on';
export const doneCount = () => Object.keys(Q().done).length;

/** what the house itself remembers: which beds are in bloom */
export const bloom = () => {
  const o = {};
  for (const k in QUESTS) if (QUESTS[k].bed !== undefined && Q().done[k]) o['bed' + QUESTS[k].bed] = 1;
  return o;
};

export const thanksStats = (s) => {
  for (const w in THANKS) if (THANKS[w].st && thanked(w)) THANKS[w].st(s);
};

export function accept(id) {
  Q().on[id] = { n: 0 };
  if (id === 'names') Q().on[id].n = Math.min(QUESTS[id].n, Object.keys(G.save.foes || {}).length);
  store();
  audio.play('ready', { v: 0.6 });
}

export function handIn(id) {
  const q = Q();
  const d = QUESTS[id];
  if (stateOf(id) !== 'ready') return null;
  q.done[id] = 1;
  delete q.on[id];
  G.save.ash += d.pay.ash || 0;
  G.save.shards += d.pay.shard || 0;
  store();
  audio.play('boon', { v: 0.7 });
  if (thanked(d.who)) {
    G.player.recalc();
    if (!G.run) G.player.hp = G.player.maxHp;
    return THANKS[d.who];
  }
  return null;
}

/** the one door into this file for the rest of the game */
export function track(ev, d = {}) {
  const q = Q();
  let any = 0;
  for (const id of Object.keys(q.on)) {
    const D = QUESTS[id];
    const f = D?.on[ev];
    if (!f) continue;
    const o = q.on[id];
    if (o.n >= D.n) continue;
    const v = +f(d, o) || 0;
    if (!v) continue;
    o.n = D.best ? Math.max(o.n, v) : o.n + v;
    any = 1;
    if (o.n >= D.n) {
      o.n = D.n;
      later(0.4, () => {
        G.ui?.toast(
          tr('quests.track.errandDone', { name: D.name }),
          tr('quests.track.goAndSee', { castName: G.castName?.(D.who) || 'them' }),
        );
        audio.play('clear', { v: 0.4, p: 1.3 });
      });
    }
  }
  if (any && ev !== 'straw') store();
  return any;
}

G.track = track;
