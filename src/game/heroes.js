// The seven Lampwrights. One hero, one weapon: each has its own numbers, trait, moves, Novas, Aspects,
// Techniques, Callings and Mastery.
// heroes/<id>.js holds everything about one of them; this file knows which are awake, what they have learned,
// and how to read an old save.
import { G } from '../core/state.js';
import maren from './heroes/maren.js';
import sorrel from './heroes/sorrel.js';
import bram from './heroes/bram.js';
import ilse from './heroes/ilse.js';
import odo from './heroes/odo.js';
import tove from './heroes/tove.js';
import nerys from './heroes/nerys.js';

export const HEROES = { maren, sorrel, bram, ilse, odo, tove, nerys };
/** every calling and every step of one, by id */
export const CALLINGS = {};
export const STEP = {};
export const NOVAS = {};

for (const id in HEROES) {
  const h = HEROES[id];
  h.id = id;
  for (const k in h.novas) {
    h.novas[k].id = k;
    NOVAS[k] = h.novas[k];
  }
  for (const b of h.mastery) for (const n of b.nodes) n.icon ||= b.icon;
  for (const c in h.callings) {
    CALLINGS[c] = { ...h.callings[c], id: c, hero: id };
    for (const q in h.callings[c].steps) STEP[q] = { ...h.callings[c].steps[q], id: q, path: c };
  }
}

/** lessons any Lampwright can pick up from another's Calling */
export const LESSONS = ['k1', 'k4', 'r1', 'r2', 'r4', 's2', 's4'];

// ------------------------------------------------------------ what this save knows about a hero
export const mine = (id, s = G.save) =>
  ((s.heroes ||= {})[id] ||= {
    aspect: 'base',
    aspects: [],
    learned: [],
    nova: null,
    runs: 0,
    wins: 0,
    best: 0,
  });

export const awake = (id, s = G.save) => s.awake.includes(id);
export const heroOf = (s = G.save) => HEROES[s.hero] || HEROES.maren;

export const aspectOf = (id, s = G.save) => {
  const h = HEROES[id];
  const a = mine(id, s).aspect;
  return h.aspects.find((q) => q.id === a) || h.aspects[0];
};

export const ownsAspect = (id, a, s = G.save) => a === 'base' || mine(id, s).aspects.includes(a);

/** the second Nova is the end of the third Mastery branch */
export const novasOf = (id, s = G.save) => {
  const l = Object.keys(HEROES[id].novas);
  return mine(id, s).learned.includes('c3') ? l : l.slice(0, 1);
};

export const novaOf = (id, s = G.save) => {
  const l = novasOf(id, s);
  const n = mine(id, s).nova;
  return HEROES[id].novas[l.includes(n) ? n : l[0]];
};

/** nodes of a branch are learned in order. 'have' | 'next' | 'far' */
export const nodeState = (id, n, s = G.save) => {
  const L = mine(id, s).learned;
  const i = +n.id[1];
  return L.includes(n.id) ? 'have' : i === 1 || L.includes(n.id[0] + (i - 1)) ? 'next' : 'far';
};

export const NODES = 12;

// ----------------------------------------------- old saves: six weapons in one pair of hands become six pairs of hands
const FROM = {
  staff: 'maren',
  daggers: 'sorrel',
  cleaver: 'bram',
  bow: 'ilse',
  censers: 'odo',
  fists: 'tove',
};

export function migrate(s) {
  if (!s.unlockedWeapons) return s;
  s.awake = ['maren', 'sorrel'];
  s.heroes ||= {};
  for (const w of s.unlockedWeapons) if (FROM[w] && !s.awake.includes(FROM[w])) s.awake.push(FROM[w]);
  for (const k of s.unlockedForms || []) {
    const [w, f] = k.split('_');
    const id = FROM[w];
    if (id && !mine(id, s).aspects.includes(f)) mine(id, s).aspects.push(f);
  }
  for (const w in s.forms || {}) {
    if (FROM[w] && ownsAspect(FROM[w], s.forms[w], s)) mine(FROM[w], s).aspect = s.forms[w];
  }
  // all four old Novas used to be free: whoever carries one now keeps it
  if (s.runs) {
    for (const [id, n] of [
      ['maren', 'lance'],
      ['sorrel', 'still'],
    ]) {
      mine(id, s).learned = ['c1', 'c2', 'c3'];
      if (s.nova === n) mine(id, s).nova = n;
    }
  }
  const arms = s.quests?.on?.arms;
  if (arms?.set) arms.set = Object.fromEntries(Object.entries(arms.set).map(([w, n]) => [FROM[w] || w, n]));
  s.hero = FROM[s.weapon] || 'maren';
  for (const k of ['weapon', 'forms', 'unlockedWeapons', 'unlockedForms', 'nova']) delete s[k];
  return s;
}
