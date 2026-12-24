import { describe, expect, it } from 'vitest';
import '../../src/game/foes/ordinary.js';
import { HUNT, shareOut, wakes } from '../../src/game/run/two-roads.js';
import { Field, within } from '../../src/world/field.js';
import { generate } from '../../src/world/mapgen.js';

const foe = (cost, name = cost) => ({ cost, name });
const value = (f) => f.cost;
const sum = (l) => l.reduce((n, f) => n + f.cost, 0);

describe('a wave shared out over two roads', () => {
  it('loses nobody and adds nobody', () => {
    const wave = [5, 1, 3, 3, 2, 8, 1].map((c, i) => foe(c, i));
    const [a, b] = shareOut(wave, value);
    expect([...a, ...b].map((f) => f.name).sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('is about as hard on both', () => {
    const [a, b] = shareOut([5, 1, 3, 3, 2, 8, 1].map(foe), value);
    expect(Math.abs(sum(a) - sum(b))).toBeLessThanOrEqual(1);
  });

  it('leaves the wave as it was', () => {
    const wave = [foe(1), foe(4), foe(2)];
    shareOut(wave, value);
    expect(wave.map(value)).toEqual([1, 4, 2]);
  });

  it('counts a crowned foe for more than its cost', () => {
    const [a, b] = shareOut([
      { id: 'hound', elite: true },
      { id: 'hound', elite: false },
      { id: 'hound', elite: false },
    ]);
    expect([a.length, b.length]).toEqual([1, 2]);
  });
});

describe('the foes of a road', () => {
  it('wait while nobody has walked any road', () => expect(wakes(false, null, 99)).toBe(false));
  it('come when somebody walks it', () => expect(wakes(true, null, 0)).toBe(true));
  it('come looking when only the other road is walked', () => {
    expect(wakes(false, 3, 3 + HUNT - 1)).toBe(false);
    expect(wakes(false, 3, 3 + HUNT + 1)).toBe(true);
  });
});

describe('where they appear', () => {
  const p = generate({ realm: 'wood', theme: 'chapel', kind: 'roads', seed: 5, doors: 2, level: 5 });

  it('is on their own road and away from every hero', () => {
    expect(p).toBeInstanceOf(Field);
    for (const { areas, lamp } of p.roads) {
      for (let i = 0; i < 50; i++) {
        const at = p.pointIn(areas, 1, [lamp, p.entry], 5);
        expect(within(areas, at.x, at.z)).toBe(true);
        for (const h of [lamp, p.entry]) expect(Math.hypot(at.x - h.x, at.z - h.z)).toBeGreaterThan(5);
      }
    }
  });

  it('is somewhere on it even if no spot is far enough', () => {
    const { areas, lamp } = p.roads[0];
    const at = p.pointIn(areas, 1, [lamp], 500);
    expect(within(areas, at.x, at.z)).toBe(true);
  });
});
