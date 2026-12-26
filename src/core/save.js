// The save: one plain object in G.save, written as text by a "keeper".
// Today the keeper is this browser. A server needs only another object with the same three functions (read
// may be async)
// and one line, useKeeper(server), before loadSave. Every write carries rev and at, so two copies can be compared.
import { G } from './state.js';
const KEY = 'lampwright.save.v1';

const browser = {
  read: (slot) => localStorage.getItem(slot),
  write: (slot, text) => localStorage.setItem(slot, text),
  remove: (slot) => localStorage.removeItem(slot),
};

let keeper = browser;

export const useKeeper = (k) => {
  keeper = k;
};

/** set when a write did not go through; the game says so once */
export const saving = { lost: false, onLost: null, onStore: null };

const lost = () => {
  if (saving.lost) return;
  saving.lost = true;
  saving.onLost?.();
};

const fresh = () => ({
  rev: 0,
  at: 0,
  ash: 0,
  shards: 0,
  hero: 'maren',
  awake: ['maren', 'sorrel'],
  heroes: {},
  cards: ['hearth'],
  equipped: ['hearth'],
  capacity: 10,
  relic: null,
  vows: {},
  difficulty: 'med',
  clears: {},
  reach: {},
  times: {},
  foes: {},
  deeds: {},
  crowns: 0,
  flawless: 0,
  bestStreak: 0,
  runs: 0,
  wins: 0,
  bestDepth: 0,
  bestTime: 0,
  kills: 0,
  seen: {},
  bossKills: {},
  met: {},
  quests: { on: {}, done: {} },
  rush: { runs: 0, best: {}, clears: {}, times: {} },
  vigil: { runs: 0, best: {}, clears: {}, times: {} }, // each by difficulty
  voyage: { runs: 0, best: {}, clears: {}, times: {}, whole: 0 }, // whole: with nothing of the hull lost
  run: null, // a descent or climb still under way (game/checkpoint.js)
  settings: {
    master: 0.8,
    music: 0.6,
    sfx: 0.8,
    voice: 0.8,
    quality: 'auto',
    effects: 'high', // how solid the effects of a fight are: high, medium, low or minimal (render/fx.js)
    shake: 1,
    scenes: true, // a run begins and ends with one (game/scenes)
    reduced: false,
    pixelfx: true,
    art: 'print', // which pack of pictures the menus use: print or forged (ui/parts.js)
    numbers: true,
    holdOmega: true,
    aimAssist: true,
    pads: 0.5,
    wheel: [], // ids on the emote wheel, empty while nothing was changed (game/emotes.js)
    layout: {}, // touch buttons that were moved: wide or tall -> button -> x, y, size, show (ui/controls.js)
    fps: false,
    folds: {}, // which panels over the game are folded: id -> true or false, nothing where nobody chose
  },
});

/** the settings of a new save */
export const defaults = () => fresh().settings;

const kind = (v) => (Array.isArray(v) ? 'list' : v === null ? 'none' : typeof v);

/**
 * text to save, or null when it is not one. Fields of the wrong kind fall back to a new save's, and names
 * cannot carry markup
 */
function read(text, upgrade) {
  let s;
  try {
    s = JSON.parse(text || 'null', (k, v) => (typeof v === 'string' ? v.replace(/[<>&"'`]/g, '') : v));
  } catch {
    return null;
  }
  if (kind(s) !== 'object') return null;
  const d = fresh();
  const set = d.settings;
  try {
    s = upgrade(s);
  } catch {
    return null;
  }
  for (const k in d) {
    if (k in s && k !== 'settings' && (d[k] === null || kind(s[k]) === kind(d[k]))) d[k] = s[k];
  }
  for (const k in s) if (!(k in d)) d[k] = s[k];
  if (kind(s.settings) === 'object') {
    for (const k in set) if (kind(s.settings[k]) === kind(set[k])) set[k] = s.settings[k];
  }
  return d;
}

const hold = (d) => {
  G.save = d;
  G.settings = d.settings;
};

let up = (s) => s;

/** upgrade: how to read a save from before the heroes (set by the game, so the core stays free of it) */
export async function loadSave(upgrade = up) {
  up = upgrade;
  let d = null;
  try {
    const t = await keeper.read(KEY);
    d = read(t, up);
    if (d) {
      await keeper.write(KEY + '.bak', t);
    } else {
      d = read(await keeper.read(KEY + '.bak'), up);
    }
  } catch {
    lost();
  } // the last good copy is kept beside it, in case one is cut short
  hold(d || fresh());
}

export function store() {
  const s = G.save;
  s.rev = (s.rev || 0) + 1;
  s.at = Date.now();
  try {
    keeper.write(KEY, JSON.stringify(s))?.catch?.(lost);
  } catch {
    lost();
  }
  saving.onStore?.();
}

export function wipe() {
  const set = G.save.settings;
  hold(Object.assign(fresh(), { settings: set }));
  try {
    keeper.remove(KEY + '.bak')?.catch?.(() => {});
  } catch {
    /* nothing was kept */
  }
  store();
}

/** the whole save as text for a file, and back again. Bringing one in keeps the current save as the spare copy */
export const pack = () => JSON.stringify(G.save);

export function unpack(text) {
  const d = read(text, up);
  if (!d || !('runs' in JSON.parse(text))) return false;
  try {
    keeper.write(KEY + '.bak', pack())?.catch?.(() => {});
  } catch {
    /* no spare copy, then */
  }
  hold(d);
  store();
  return true;
}
