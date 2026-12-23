import { G } from './state.js';
const KEY = 'lampwright.save.v1';
const fresh = () => ({
  ash: 0, shards: 0,
  hero: 'maren', awake: ['maren', 'sorrel'], heroes: {},
  cards: ['hearth'], equipped: ['hearth'], capacity: 10,
  relic: null, vows: {},
  difficulty: 'med', clears: {}, reach: {}, times: {}, foes: {}, deeds: {}, crowns: 0, flawless: 0, bestStreak: 0,
  runs: 0, wins: 0, bestDepth: 0, bestTime: 0, kills: 0, seen: {}, bossKills: {}, met: {}, quests: { on: {}, done: {} }, rush: { runs: 0, best: {}, clears: {}, times: {} },
  settings: { master: 0.8, music: 0.6, sfx: 0.8, quality: 'auto', shake: 1, reduced: false, pixelfx: true, numbers: true, holdOmega: true, aimAssist: true, pads: 0.5, fps: false },
});
/** upgrade: how to read a save from before the six heroes (set by the game, so the core stays free of it) */
export function loadSave(upgrade = (s) => s) {
  const d = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) { Object.assign(d, upgrade(s)); d.settings = Object.assign(fresh().settings, s.settings); }
  } catch { /* corrupted or unavailable storage: start fresh */ }
  G.save = d; G.settings = d.settings;
}
export function store() { try { localStorage.setItem(KEY, JSON.stringify(G.save)); } catch { /* private mode */ } }
export function wipe() { const s = G.save.settings; G.save = fresh(); G.save.settings = s; G.settings = s; store(); }
