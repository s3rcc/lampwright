import { describe, expect, it } from 'vitest';
import {
  ANSWERS,
  CREW,
  FILL,
  HULL,
  LEGS,
  SIGNS,
  SOUND,
  SPEED,
  TURNS,
  choices,
  comesNow,
  drawChart,
  halfOf,
  isLost,
  mended,
  paceOf,
  partAt,
  poured,
  rammed,
  refitted,
  sizeOf,
  struck,
} from '../../src/game/run/ferry-sums.js';

describe('the size of a stretch', () => {
  it('grows with every hero', () => {
    const sizes = [1, 2, 3, 4].map((n) => sizeOf(1, n));
    for (const k of ['long', 'bank', 'coves', 'seeps']) {
      for (let i = 1; i < sizes.length; i++) expect(sizes[i][k], k).toBeGreaterThan(sizes[i - 1][k]);
    }
    expect(sizeOf(1, 9)).toEqual(sizeOf(1, 4));
    expect(sizeOf(1, 0)).toEqual(sizeOf(1, 1));
  });

  it('is longest in the last one, where many stop twice', () => {
    expect(sizeOf(LEGS, 1).long).toBeGreaterThan(sizeOf(1, 1).long);
    expect([1, 2, 3, 4].map((n) => sizeOf(LEGS, n).stops)).toEqual([1, 1, 2, 2]);
    expect(sizeOf(1, 4).stops).toBe(1);
  });

  it('always has more seeps than casks', () => {
    CREW.forEach((c, i) => expect(sizeOf(1, i + 1).seeps).toBeGreaterThan(c.casks));
    expect(sizeOf(1, 1, SIGNS.shoals).seeps).toBe(sizeOf(1, 1).seeps + 2);
    expect(sizeOf(1, 1, SIGNS.hoards).coves).toBe(sizeOf(1, 1).coves + 2);
  });
});

describe('the chart', () => {
  const kinds = ['a', 'b', 'c'];
  const haunts = { a: [['wood', 1], ['wood', 2]], b: [['brass', 1], ['brass', 2]], c: [['abyss', 1], ['abyss', 2]], pit: [['wood', 3]] }; // prettier-ignore
  let n = 0;
  const chart = drawChart(
    { kinds, pit: 'pit', haunts },
    (l) => l,
    () => ++n,
  );
  it('offers the two other kinds for the second stretch and all three for the last', () => {
    expect(chart.legs.map((l) => l.map((c) => c.theme))).toEqual([['a'], ['b', 'c'], ['a', 'b', 'c']]);
    expect(chart.star.theme).toBe('pit');
    const all = [...chart.legs.flat(), chart.star];
    expect(new Set(all.map((c) => c.seed)).size).toBe(all.length);
  });

  it('never leads through the same kind of place twice running, whatever is chosen', () => {
    for (const first of choices(chart.legs[1], 'a')) {
      const next = choices(chart.legs[2], first[0].theme);
      expect(next).toHaveLength(2);
      for (const [c, i] of next) {
        expect(c.theme).not.toBe(first[0].theme);
        expect(chart.legs[2][i]).toBe(c);
      }
    }
  });

  it('gives a kind of place other foes the second time', () => {
    for (const c of chart.legs[2]) {
      const before = chart.legs.slice(0, 2).flat().find((q) => q.theme === c.theme); // prettier-ignore
      expect(c.foes).not.toEqual(before.foes);
    }
  });

  it('names signs that exist, and begins on still water', () => {
    expect(chart.legs[0][0].sign).toBe('still');
    for (const c of chart.legs.flat()) expect(SIGNS[c.sign]).toBeDefined();
    for (const l of chart.legs) expect(new Set(l.map((c) => c.sign)).size).toBe(l.length);
  });

  it('gives the star two different answers', () => {
    expect(new Set(chart.star.answers).size).toBe(2);
    for (const a of chart.star.answers) expect(ANSWERS).toContain(a);
  });
});

describe('the pace', () => {
  it('falls with every foe, but never to nothing', () => {
    const at = (foes) => paceOf({ foes, company: true });
    expect(at(0)).toBe(SPEED);
    expect(at(3)).toBeLessThan(at(2));
    expect(at(99)).toBeCloseTo(SPEED * 0.35);
  });
  it('needs company and deep water', () => {
    expect(paceOf({ foes: 0, company: false })).toBeLessThan(SPEED);
    expect(paceOf({ foes: 0, company: true, sign: SIGNS.shoals })).toBeCloseTo(SPEED * 0.75);
  });
});

describe('the hull', () => {
  it('breaks part by part, and a blow stops at the part it breaks', () => {
    expect(partAt(SOUND)).toBe(0);
    const one = struck(SOUND, HULL * 5, 1);
    expect(one).toEqual([0, 1, 1]);
    expect(struck(one, HULL / 2, 1)).toEqual([0, 0.5, 1]);
    expect(isLost(struck([0, 0, 0.1], HULL, 1))).toBe(true);
    expect(isLost(one)).toBe(false);
  });
  it('holds more with more heroes', () => {
    expect(struck(SOUND, 20, 4)[0]).toBeGreaterThan(struck(SOUND, 20, 1)[0]);
  });
  it('is mended by hand, twice as fast by two, but not what is broken', () => {
    const [, a] = mended([0, 0.5, 1], 1, 1);
    const [, b] = mended([0, 0.5, 1], 2, 1);
    expect(b - 0.5).toBeCloseTo((a - 0.5) * 2);
    expect(mended([0, 0.5, 1], 4, 100)).toEqual([0, 1, 1]);
  });
  it('gets one part back at a lock', () => {
    expect(refitted([0, 0, 0.2])).toEqual([0, 1, 1]);
    expect(refitted([0, 0.3, 1])).toEqual([1, 1, 1]);
    expect(refitted([0.4, 1, 1])).toEqual([1, 1, 1]);
  });
});

describe('oil and waves', () => {
  it('runs only while somebody is there', () => {
    expect(poured(0, 9)).toBe(0);
    expect(poured(1, FILL)).toBeCloseTo(1);
    expect(poured(3, 1)).toBeGreaterThan(poured(1, 1));
  });
  it('sends the next group when few are left, or when it has waited long enough', () => {
    const o = { more: 5, crowd: 18 };
    expect(comesNow({ ...o, left: 2, waited: 5 })).toBe(true);
    expect(comesNow({ ...o, left: 2, waited: 1 })).toBe(false);
    expect(comesNow({ ...o, left: 8, waited: 10 })).toBe(false);
    expect(comesNow({ ...o, left: 8, waited: 20 })).toBe(true);
    expect(comesNow({ ...o, left: 14, waited: 20 })).toBe(false);
    expect(comesNow({ ...o, left: 2, waited: 5, slow: 2 })).toBe(false);
  });
  it('never halves a group to nobody', () => {
    expect(halfOf([1])).toEqual([1]);
    expect(halfOf([1, 2, 3, 4])).toEqual([1, 3]);
  });
});

describe('the ram', () => {
  it('goes from turn to turn until the star is free, slower with foes about', () => {
    expect(rammed(0, 0, 0, 1).done).toBeGreaterThan(rammed(0, 0, 4, 1).done);
    expect(rammed(0, 0.99, 0, 1)).toEqual({ turn: 1, done: 0 });
    expect(rammed(TURNS.length - 1, 0.99, 0, 5)).toEqual({ turn: TURNS.length, done: 0 });
    expect(rammed(TURNS.length, 0, 0, 1)).toEqual({ turn: TURNS.length, done: 1 });
  });
  it('is answered twice', () => expect(TURNS.filter((t) => t.answer !== undefined)).toHaveLength(2));
});
