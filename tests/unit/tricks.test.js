import { describe, expect, it } from 'vitest';
import { tricky } from '../../src/game/foes/attacks.js';
import '../../src/game/foes/ordinary.js';
import '../../src/game/foes/tricksters.js';
import { DEF } from '../../src/game/foes/registry.js';
import { DIFF, sharp } from '../../src/game/rules.js';
import { rnd, seedRandom } from '../../src/core/utils.js';

describe('foes use their tricks', () => {
  it.each([
    ['easy', 1, false],
    ['easy', 4, false],
    ['med', 1, false],
    ['med', 2, true],
    ['hard', 1, true],
    ['hell', 1, true],
  ])('on %s with %i: %s', (night, heads, known) => expect(sharp(DIFF[night], heads)).toBe(known));

  it('two kinds in every realm', () => {
    const realms = Object.values(DEF)
      .filter((d) => d.trick)
      .map((d) => d.realm);
    expect(realms.sort()).toEqual(['abyss', 'abyss', 'brass', 'brass', 'wood', 'wood']);
  });

  it('about every second time', () => {
    seedRandom(3);
    const n = Array.from({ length: 400 }, () => tricky({ sharp: true })).filter(Boolean).length;
    expect(n).toBeGreaterThan(160);
    expect(n).toBeLessThan(240);
  });

  it('and one that knows none leaves the random numbers alone', () => {
    seedRandom(3);
    const next = rnd();
    seedRandom(3);
    expect(tricky({ sharp: false })).toBe(false);
    expect(rnd()).toBe(next);
  });
});
