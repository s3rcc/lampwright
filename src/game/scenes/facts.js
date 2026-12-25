// What is known about a run when a scene is chosen, and what each hero of a shared one is praised for.
import { G } from '../../core/state.js';
import { REALM_ORDER } from '../../constants/rooms.js';

const CLOSE = 0.2; // of a hero's life: less than that and it was close

/** more: what the moment itself knows, such as { from: 'won' } on the way home */
export function gatherFacts(more = {}) {
  const r = G.run;
  const st = G.runStats || {};
  const p = G.player;
  const crew = more.crew || [];
  return {
    heads: 1 + crew.length,
    hero: p.hid,
    spire: !!r?.rush,
    length: r?.rush?.id || null,
    floor: r?.floor || 0,
    realm: r ? REALM_ORDER[r.realm] : null,
    room: r?.room || 0,
    boss: !!G.bosses?.some((e) => !e.dead),
    diff: r?.diff || G.save.difficulty,
    restless: !!r?.restless,
    unhurt: !!r && !(st.taken > 0),
    close: p.hp <= p.maxHp * CLOSE,
    wins: G.save.wins,
    runs: G.save.runs,
    crew,
    ...more,
  };
}

/** what somebody can be praised for, best first: the number that counts, and how much of it is worth a word */
const PRAISE = [
  ['dealt', 1],
  ['kills', 1],
  ['assists', 1],
  ['streak', 5],
];

/**
 * One word of praise for each hero, never the same twice while there are others.
 * heroes: [{ name, dealt, kills, assists, streak, downs }] -> [{ what, n }] in the same order
 */
export function praise(heroes) {
  const out = heroes.map(() => null);
  const best = (value, least) => {
    let at = -1;
    heroes.forEach((h, i) => {
      if (out[i] || value(h) < least) return;
      const d = at < 0 ? 1 : value(h) - value(heroes[at]);
      // two friends are told the same, whoever stands first on their screen
      if (d > 0 || (d === 0 && h.name < heroes[at].name)) at = i;
    });
    return at;
  };
  for (const [what, least] of PRAISE) {
    const i = best((h) => h[what] || 0, least);
    if (i >= 0) out[i] = { what, n: heroes[i][what] };
  }
  return out.map((a, i) => a || (heroes[i].downs ? { what: 'downs', n: heroes[i].downs } : { what: 'stood', n: 0 }));
}
