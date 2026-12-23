// Errands: what the people of the Lamphouse ask for. Each person has a short chain; finishing it earns a gift
// that lasts.
// The rest of the game only calls track(event, data). Everything an errand needs to know is in this file.
import { G, later } from '../core/state.js';
import { store } from '../core/save.js';
import { audio } from '../core/audio.js';

const realmOf = { wood: 1, brass: 2, abyss: 3 };

/**
 * who asks, ask: how they put it, done: what they say after, n: how many, on: {event: (data) => how much it
 * counts}, pay: {ash, shard}, need: only once this is true
 */
export const QUESTS = {
  rounds: {
    who: 'quill',
    name: 'The Evening Round',
    goal: 'Light the five house lamps',
    where: 'All over the isle',
    n: 5,
    isle: 1,
    ask: 'Five lamps on this isle and nobody has lit them since the Sun went out. Walk the house for me. You ought to know where things are.',
    done: 'All five. I could read my own handwriting for the first time in years. It was a disappointment.',
    pay: { ash: 25 },
    on: { lamp: () => 1 },
  },
  names: {
    who: 'quill',
    name: 'Names for the Ledger',
    goal: 'Fell 10 different kinds of foe',
    where: 'Anywhere below',
    n: 10,
    ask: 'Half these pages say “something with teeth”. That will not do. Ten kinds, please, and pay attention to the elbows.',
    done: 'Oh, these are good. This one has your bootprint on it.',
    pay: { ash: 40, shard: 1 },
    on: { kind: () => 1 },
  },
  blank: {
    who: 'quill',
    name: 'The Blank Page',
    goal: 'Bring the Sun home',
    where: 'The bottom of the sea',
    n: 1,
    ask: 'The last page is still blank. I left room for one word. You know which.',
    done: 'I wrote it. I had to sit down afterwards. Look, the ink is still wet.',
    pay: { ash: 120, shard: 3 },
    on: { win: () => 1 },
  },
  edge: {
    who: 'hobb',
    name: 'A Proper Edge',
    goal: 'Learn 3 Techniques',
    where: 'On any descent',
    n: 3,
    ask: 'You bring that thing back blunt every time. Let the heat at it. Three Techniques, then we will talk.',
    done: 'There. Hear it? It hums. That is a tool that likes its work.',
    pay: { ash: 30 },
    on: { temper: () => 1 },
  },
  scrap: {
    who: 'hobb',
    name: 'Crown Scrap',
    goal: 'Fell 6 Crowned foes',
    where: 'Doors marked with a crown',
    n: 6,
    ask: 'Those crowned things down there. Lovely metal in a crown. Bring me six and do not mind the dents.',
    done: 'Six crowns and not one king worth the gold. Same as ever.',
    pay: { ash: 45, shard: 1 },
    on: { crown: () => 1 },
  },
  furnace: {
    who: 'hobb',
    name: 'Old Fires',
    goal: 'Defeat a boss of the Brass Necropolis',
    where: 'Brass Necropolis, last chamber',
    n: 1,
    ask: 'I learned my trade in the Necropolis. Good fires. Bad masters. Go and tell one of them I quit.',
    done: 'What did they say? Nothing? Ha! That is the best thing they ever said.',
    pay: { ash: 60, shard: 2 },
    on: { boss: (d) => d.realm === 'brass' },
  },
  seven: {
    who: 'selka',
    name: 'Seven Went Out',
    goal: 'Take a Kindling from each of the seven stars',
    where: 'On any descents',
    n: 7,
    ask: 'Seven stars fell and I have only ever spoken to four. Would you introduce yourself to all of them? Take a Kindling from each. They like to be asked.',
    done: 'All seven, in one lamp! Hold it up. Higher. Oh, there is the old sky.',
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
    name: 'Bad Weather',
    goal: 'Clear 4 chambers under an Omen',
    where: 'Doors with an Omen over them',
    n: 4,
    ask: 'Omens are only weather that has been told it is important. Stand in four of them and tell me what it was like.',
    done: 'Wet, you say. And hateful. Yes, that agrees with my instruments.',
    pay: { ash: 50, shard: 1 },
    on: { room: (d) => !!d.omen },
  },
  jars: {
    who: 'pip',
    name: 'Break Something',
    goal: 'Break 25 jars',
    where: 'Anywhere below',
    n: 25,
    ask: 'I am in a JAR. Do you know how that makes me feel about JARS? Break twenty-five. Do it loudly.',
    done: 'Yes. YES. I heard every one. Not this one though. This one is home.',
    pay: { ash: 25 },
    on: { jar: () => 1 },
  },
  bright: {
    who: 'pip',
    name: 'Brighter Than That',
    goal: 'Reach a Blaze of 20',
    where: 'Kill after kill, without pause',
    n: 20,
    best: 1,
    ask: 'Call that a flame? My GRANDMOTHER was brighter than that and she was a leaf. Get a Blaze of twenty.',
    done: 'Fine. It was warm. I may have cried. Moths do not cry. Shut up.',
    pay: { ash: 40, shard: 1 },
    on: { blaze: (d) => d.n },
  },
  unhurt: {
    who: 'elder',
    name: 'Do Not Sit Down',
    goal: 'Clear 5 chambers without being hurt',
    where: 'Anywhere below',
    n: 5,
    ask: 'I was good, you know. Then I got tired and called it careful. Five chambers without a scratch. Show me it can still be done.',
    done: 'You move the way I meant to. Good. Keep that.',
    pay: { ash: 45 },
    on: { room: (d) => !d.hurt },
  },
  small: {
    who: 'elder',
    name: 'A Small Vow',
    goal: 'Defeat a boss with a Vow sworn',
    where: 'Swear one at the altar first',
    n: 1,
    ask: 'Swear something small at the altar. Then keep it in front of something large. That is all a vow is.',
    done: 'You kept it. I heard. The altar rings very quietly when somebody does.',
    pay: { ash: 60, shard: 2 },
    on: { boss: (d) => d.heat > 0 },
  },
  cargo: {
    who: 'wherry',
    name: 'Lost Overboard',
    goal: 'Find 3 crates washed up on the isle',
    where: 'Look near the pier, the garden and the smithy',
    n: 3,
    isle: 1,
    ask: 'Three crates went over in the last swell. They will have come ashore. Things do, here.',
    done: 'Mm. All three. Biscuits, rope, and I do not open the other one.',
    pay: { ash: 20 },
    on: { crate: () => 1 },
  },
  fare: {
    who: 'wherry',
    name: 'Fair Passage',
    goal: 'Spend 400 Glints with a trader',
    where: 'The Ferry Stall, or the Spire',
    n: 400,
    ask: 'A boat floats on water and trade. I have the water. Spend four hundred. Anything. The hat is not for sale.',
    done: 'Good custom. I shall remember your weight.',
    pay: { ash: 50, shard: 1 },
    on: { spend: (d) => d.v },
  },
  straw: {
    who: 'tamsin',
    name: 'Straw First',
    goal: 'Deal 800 damage to the straw partners',
    where: 'The Yard, right here',
    n: 800,
    isle: 1,
    ask: 'You hold that like a soup ladle. The straw does not mind. Eight hundred, and mean it.',
    done: 'Better. You stopped apologising to it about halfway through.',
    pay: { ash: 20 },
    on: { straw: (d) => d.v },
  },
  arms: {
    who: 'tamsin',
    name: 'More Than One Way',
    goal: 'Clear 3 chambers with each of 2 Lampwrights',
    where: 'Change over at the Armoury',
    n: 6,
    ask: 'One pair of hands is a habit. Two is a trade. Three chambers as one of you, three as another, and you will see what I mean.',
    done: 'There it is. You looked at the room first and your hands second.',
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
    name: 'The Fourth Door',
    goal: 'Defeat 3 guardians',
    where: 'Fourth chamber, the door marked Guardian',
    n: 3,
    ask: 'There is always a big one behind the fourth door. I held a door once. Go through three of theirs.',
    done: 'Three. I only ever managed the one, and I had a wall behind me.',
    pay: { ash: 60, shard: 2 },
    on: { guardian: () => 1 },
  },
  thorns: {
    who: 'fen',
    name: 'Cuttings',
    goal: 'Fell 30 foes of the Sunken Wood',
    where: 'The Sunken Wood',
    n: 30,
    bed: 0,
    ask: "Everything in that Wood was somebody's garden once. Knock thirty of them down for me and bring back what falls off. It will root. Things want to.",
    done: 'Look at the bed by the bench. Go on. Those are lamps, my dear, and they grew.',
    pay: { ash: 30 },
    on: { kill: (d) => d.realm === 'wood' },
  },
  spores: {
    who: 'fen',
    name: 'The Right Sort of Rot',
    goal: 'Fell 12 Sporecaps, Hazecaps or Thornlings',
    where: 'The Sunken Wood',
    n: 12,
    bed: 1,
    ask: 'The second bed wants spores. Twelve of the ones with the hats. Or the prickly ones, they are not fussy about company.',
    done: 'Oh, it stinks beautifully. Give it a night. There, you see, it did not need a night.',
    pay: { ash: 40, shard: 1 },
    on: { kill: (d) => ['sporecap', 'hazecap', 'thornling'].includes(d.id) },
  },
  water: {
    who: 'fen',
    name: 'Water From the Bottom',
    goal: 'Reach the Tidal Abyss',
    where: 'Third realm of the Descent',
    n: 1,
    bed: 2,
    ask: 'Rain is what they really want, and we have not had any since the sky went. Go down until it is wet and bring me a bootful.',
    done: 'Salt, dark, and a little bit drowned. Perfect. Mind where you step now, it is all coming up.',
    pay: { ash: 70, shard: 2 },
    on: { realm: (d) => realmOf[d.id] === 3 },
  },
  first: {
    who: 'cresset',
    name: 'The First Stair',
    goal: 'Clear one floor of the Ninefold Spire',
    where: 'Through the door behind me',
    n: 1,
    ask: 'Everybody you have ever beaten left a shadow. The shadows climb. Go up one floor and see who is waiting.',
    done: 'One floor. Most people stop to ask what the smell is.',
    pay: { ash: 30 },
    on: { floor: () => 1 },
  },
  half: {
    who: 'cresset',
    name: 'No Landing at Five',
    goal: 'Clear 5 floors in one climb',
    where: 'The Ninefold Spire',
    n: 5,
    best: 1,
    ask: 'I have carried this fire to the fifth floor. My knees would not go further. Yours are younger. Five, without coming down.',
    done: 'Then you saw the window on the fifth. It is the only one that looks up.',
    pay: { ash: 60, shard: 2 },
    on: { floor: (d) => d.n },
  },
  nine: {
    who: 'cresset',
    name: 'Ninefold',
    goal: 'Clear all nine floors in one climb',
    where: 'The Ninefold Spire',
    n: 9,
    best: 1,
    ask: 'Nine floors. Nine of them. At the top there is a hole in the sky the size of the Sun. I should like to know if it is cold.',
    done: 'Warm. You are sure? … Thank you. I shall keep the door a little longer, then.',
    pay: { ash: 150, shard: 5 },
    on: { floor: (d) => d.n },
  },
};

/** what each person gives you for good when their chain is done */
export const THANKS = {
  quill: { ic: 'ledger', d: 'You gain 10% more Wick experience.' },
  hobb: {
    ic: 'temper',
    d: '+5% damage.',
    st: (s) => {
      s.all += 0.05;
    },
  },
  selka: {
    ic: 'dice',
    d: '+1 reroll on every run.',
    st: (s) => {
      s.rerolls += 1;
    },
  },
  pip: {
    ic: 'nova',
    d: 'Nova charges 12% faster.',
    st: (s) => {
      s.novaGain += 0.12;
    },
  },
  elder: {
    ic: 'heart',
    d: '+20 max life.',
    st: (s) => {
      s.maxHp += 20;
    },
  },
  wherry: { ic: 'gold', d: 'Start every run with 60 Glints.' },
  tamsin: {
    ic: 'speed',
    d: 'Move 5% faster.',
    st: (s) => {
      s.speed += 0.05;
    },
  },
  fen: {
    ic: 'well',
    d: 'Heal 2 life after each chamber.',
    st: (s) => {
      s.roomHeal += 2;
    },
  },
  cresset: {
    ic: 'boss',
    d: '+8% critical chance.',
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
        G.ui?.toast(`Errand done: ${D.name}`, `Go and see ${G.castName?.(D.who) || 'them'}`);
        audio.play('clear', { v: 0.4, p: 1.3 });
      });
    }
  }
  if (any && ev !== 'straw') store();
  return any;
}

G.track = track;
