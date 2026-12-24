import { beforeEach, describe, expect, it } from 'vitest';
import '../../src/game/foes/ordinary.js';
import '../../src/game/foes/tricksters.js';
import '../../src/game/foes/snatchers.js';
import { DEF } from '../../src/game/foes/registry.js';
import { CROWD } from '../../src/game/party.js';
import { DIFF, OMEN, plan } from '../../src/game/rules.js';
import { seedRandom } from '../../src/core/utils.js';

const chamber = { realm: 'wood', theme: 'chapel', room: 5, depth: 5, type: 'combat', diff: 'med' };

describe('waves of a chamber', () => {
  beforeEach(() => seedRandom(1));

  it('are the same for the same seed', () => {
    const a = plan(chamber);
    seedRandom(1);
    expect(plan(chamber)).toEqual(a);
  });

  it('hold only foes of their realm, never too many', () => {
    for (const diff in DIFF)
      for (const heads of [1, 2, 3, 4])
        for (const wave of plan({ ...chamber, diff, heads })) {
          expect(wave.length).toBeGreaterThan(0);
          expect(wave.length).toBeLessThanOrEqual(CROWD + 1); // the magpie comes on top
          for (const f of wave) if (f.id !== 'magpie') expect(DEF[f.id].realm).toBe('wood');
        }
  });

  it('hold foes for several heroes only when there are several, and are no larger for it', () => {
    const snatchers = (heads, more) => {
      let n = 0;
      for (let s = 1; s < 60; s++) {
        seedRandom(s);
        const waves = plan({ ...chamber, heads, ...more });
        const each = waves.map((w) => w.filter((f) => DEF[f.id].heads).length);
        expect(Math.max(...each)).toBeLessThanOrEqual(1);
        n += each.reduce((a, b) => a + b);
      }
      return n;
    };
    expect(snatchers(1)).toBe(0);
    expect(snatchers(2)).toBeGreaterThan(20);
    expect(snatchers(4)).toBeGreaterThan(snatchers(2));
    expect(snatchers(2, { room: 1, depth: 1 })).toBe(0);
  });

  it('of an elite chamber always hold a crowned foe', () => {
    for (let s = 1; s < 30; s++) {
      seedRandom(s);
      expect(
        plan({ ...chamber, type: 'elite' })
          .flat()
          .some((f) => f.elite),
      ).toBe(true);
    }
  });

  it('work under every omen', () => {
    for (const k in OMEN) expect(plan({ ...chamber, omen: OMEN[k] }).flat().length, k).toBeGreaterThan(0);
  });
});
