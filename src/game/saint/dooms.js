// What the One-Armed Saint gives those it does not like, in plain sums. An entry has
//   name, d, icon, c, and one or more of
//   st(s)    what it does to the hero's numbers for as long as it lasts, which is `fights` won fights
//   life     the share of their life that is gone at once, and gold: the share of their Glints
import { tr } from '../../lang/index.js';

const doom = (id, icon, c, o) => ({ name: tr(`saint.doom.${id}.name`), d: tr(`saint.doom.${id}.d`), icon, c, ...o });

/** ids go into saves: they never change. The Saint draws by number, so a new one goes at the end */
export const DOOMS = {
  blood: doom('blood', 'drop', 0xff4a5a, { life: 0.35 }),
  lead: doom('lead', 'weight', 0xa8b0c8, { fights: 3, st: (s) => (s.speed -= 0.2) }),
  rust: doom('rust', 'blade', 0xe0805a, { fights: 3, st: (s) => (s.all -= 0.2) }),
  glass: doom('glass', 'glass', 0xc8a8ff, { fights: 3, st: (s) => (s.frail += 0.25) }),
  purse: doom('purse', 'purse', 0xffc65a, { gold: 1 / 3 }),
  candle: doom('candle', 'wick', 0xe0b0ff, { fights: 4, st: (s) => (s.maxHp -= 25) }),
};

/**
 * the dooms on a hero once this one has struck: the same again only starts over, others come on top
 * @param {{ id: string, left: number }[]} dooms
 */
export function laid(dooms, id) {
  const { fights } = DOOMS[id];
  return fights ? [...dooms.filter((d) => d.id !== id), { id, left: fights }] : dooms;
}

/** and once another fight is won */
export const outlived = (dooms) => dooms.map((d) => ({ ...d, left: d.left - 1 })).filter((d) => d.left > 0);

/** from a save; what this version does not know is dropped */
export const keptDooms = (saved) =>
  (Array.isArray(saved) ? saved : []).filter((d) => d?.left > 0 && Object.hasOwn(DOOMS, d.id) && DOOMS[d.id].fights);
