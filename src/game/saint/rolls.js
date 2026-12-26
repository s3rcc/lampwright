// What the One-Armed Saint pays, in plain sums: no drawing, no dice of its own. Whoever pulls brings the numbers, 0 to 1.
import { SPARES, isWorn } from '../spare/spares.js';
import { DOOMS } from './dooms.js';

/** what one pull can bring, by weight. `arms` is any weapon of the second hand, `engine` one of the war machines, and
 *  `doom` something nobody wants */
export const PAYS = { arms: 24, engine: 8, gold: 16, heart: 14, none: 18, doom: 20 };

export const SURE = 4; // so many pulls without arms, and the next one brings some
export const FIRST = 40; // Glints for the second pull, before the markup of the realm. The first is free
export const GROWTH = 1.4;

/** the drums show it once when nothing is won, and three times for a doom */
const DUD = 'skull';
/** every picture on a drum */
export const FACES = [...Object.values(SPARES).map((s) => s.icon), 'gold', 'heart', DUD];

/** in Glints, before the markup */
export const priceOf = (pulls) => (pulls ? Math.round(FIRST * GROWTH ** (pulls - 1)) : 0);

/** the weights after so many pulls in a row that brought no arms: the longer it lasts, the better it gets */
export function odds(dry) {
  if (dry >= SURE) return { arms: PAYS.arms, engine: PAYS.engine };
  const better = 1 + dry * 0.6;
  return { ...PAYS, arms: PAYS.arms * better, engine: PAYS.engine * better };
}

/** picks by weight: at is 0 to 1 */
export function draw(weights, at) {
  const l = Object.entries(weights);
  let left = at * l.reduce((a, [, w]) => a + w, 0);
  for (const [id, w] of l) {
    left -= w;
    if (left < 0) return id;
  }
  return l[l.length - 1][0];
}

const one = (l, at) => l[Math.min(l.length - 1, Math.floor(at * l.length))];

/**
 * one pull
 * @param {number} dry pulls in a row that brought no arms
 * @param {(string|undefined)[]} held what the hero already has: the Saint does not give the same again, while it has others
 * @param {number[]} dice three numbers, 0 to 1
 * @returns {{ pay: string, id: string | null, doom?: string, faces: string[] }} what is won, which arms or which doom,
 *   and what the drums show
 */
export function pull(dry, held, [a, b, c]) {
  const pay = draw(odds(dry), a);
  if (pay === 'none') {
    // two of a kind and a skull: it was close
    const near = one(FACES.slice(0, -1), b);
    const faces = [near, near];
    faces.splice(Math.min(2, Math.floor(c * 3)), 0, DUD);
    return { pay, id: null, faces };
  }
  if (pay === 'doom') return { pay, id: null, doom: one(Object.keys(DOOMS), b), faces: [DUD, DUD, DUD] };
  const worn = pay === 'engine';
  const kind = Object.values(SPARES).filter((s) => isWorn(s) === worn);
  const others = kind.filter((s) => !held.includes(s.id));
  const id = worn || pay === 'arms' ? one(others.length ? others : kind, b).id : null;
  const face = id ? SPARES[id].icon : pay;
  return { pay, id, faces: [face, face, face] };
}

/** pulls without arms, after this one */
export const dryAfter = (dry, won) => (won.id ? 0 : dry + 1);
