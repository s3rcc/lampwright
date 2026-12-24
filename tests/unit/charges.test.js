// How many Specials there are and when they come back.
import { describe, expect, it } from 'vitest';
import { CHARGES, full, refilled, spent } from '../../src/game/combat/charges.js';
import { HEROES } from '../../src/game/heroes.js';

const later = (c, seconds, of = CHARGES) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) c = refilled(c, of, 1 / 60);
  return c;
};

describe('the charges of a Special', () => {
  it('come back one after the other', () => {
    let c = spent(spent(full(CHARGES), CHARGES), CHARGES);
    expect(c.left).toBe(0);
    c = later(c, CHARGES.cd - 0.1);
    expect(c.left).toBe(0);
    c = later(c, 0.2);
    expect(c.left).toBe(1);
    c = later(c, CHARGES.cd - 0.3);
    expect(c.left).toBe(1);
    expect(later(c, 0.4).left).toBe(2);
  });

  it('never grow over their number, however long the rest', () => {
    expect(later(full(CHARGES), 60)).toEqual({ left: CHARGES.n, wait: 0 });
    expect(later(spent(full(CHARGES), CHARGES), 60)).toEqual({ left: CHARGES.n, wait: 0 });
  });

  it('do not make the next one wait again when another is used', () => {
    const half = later(spent(full(CHARGES), CHARGES), 1);
    expect(spent(half, CHARGES).wait).toBeCloseTo(CHARGES.cd - 1);
  });
});

it('gives more of them only to the turning blade and the volley, not to their other forms', () => {
  const more = Object.values(HEROES).flatMap((h) =>
    h.aspects.filter((a) => (a.moves.charges || CHARGES) !== CHARGES).map((a) => `${h.id}.${a.id}`),
  );
  expect(more.sort()).toEqual(['bram.base', 'ilse.base']);
});
