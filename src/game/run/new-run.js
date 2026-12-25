// A run at its first step, whatever the mode.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { shuffle } from '../../core/utils.js';
import { REALM_ORDER } from '../../constants/rooms.js';
import { THEMES } from '../../world/themes.js';
import { forget } from '../checkpoint.js';
import { mine } from '../heroes.js';
import { CARDS, RELICS } from '../meta.js';
import { Player } from '../player.js';
import { thanked } from '../quests.js';
import { DIFF } from '../rules.js';
import { chooseLairs } from './lairs.js';

/**
 * a fresh hero with nothing but their own weapon and what the house has taught them
 * @returns {import('../types.js').Run}
 */
export function newRun(level) {
  if (DIFF[level]) G.save.difficulty = level;
  const s = G.save;
  const v = s.vows;
  s.runs++;
  forget();
  store();
  G.mode = 'run';
  G.hubFight = false;
  const old = G.player;
  old?.rig.free();
  G.run = null; // the last run's Wicks are not this hero's
  const p = (G.player = new Player(s.hero));
  mine(s.hero).runs++;
  p.wicks = p.baseWicks = s.equipped.includes('wick') ? 1 : 0;
  G.runStats = {
    dmg: 0,
    kills: 0,
    taken: 0,
    gold: 0,
    ash: 0,
    shards: 0,
    time: 0,
    rooms: 0,
    lvl: 1,
    streak: 0,
    multi: 0,
    flawless: 0,
  };
  G.run = {
    diff: DIFF[s.difficulty] ? s.difficulty : 'med',
    lvl: 1,
    xp: 0,
    owed: [], // Wicks whose choice is still to be made: those in MILE, growth.js
    due: null, // the gift this place owes, until its chest has landed
    taking: null, // the gift being chosen from right now
    carry: [], // gifts left behind when the others went on; they are opened after the next fight
    dooms: [], // what the One-Armed Saint has laid on this hero
    streak: 0,
    streakT: 0,
    downs: 0,
    assists: 0,
    realm: 0,
    room: 0,
    gold: s.equipped.reduce((a, c) => a + (CARDS[c].gold || 0), 0) + (thanked('wherry') ? 60 : 0),
    hpScale: 1,
    foeDmg: 1,
    haste: (v.haste || 0) * 0.12,
    dmgScale: 0,
    healScale: 1 - (v.thirst || 0) * 0.25,
    roomHurt: false,
    rerolls: p.st.rerolls,
    vowBoss: !!v.boss,
    tempers: 0,
    used: [],
    themes: REALM_ORDER.map((k) => {
      const l = shuffle(Object.keys(THEMES[k]));
      if (l[1] === s.lastHall?.[k]) [l[1], l[2]] = [l[2], l[1]];
      return l;
    }),
    restless: false,
    first: s.relic && RELICS[s.relic]?.star,
  };
  G.run.lairs = chooseLairs(G.run.themes, s);
  if (p.st.fullStart) p.lumen = p.maxLumen;
  return G.run;
}
