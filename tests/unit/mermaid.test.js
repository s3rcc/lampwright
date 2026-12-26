// Ligeia's tail and her trait, asked directly: no fight, no browser.
import { beforeEach, describe, expect, it } from 'vitest';
import '../../src/game/content.js';
import { G } from '../../src/core/state.js';
import { HEROES } from '../../src/game/heroes.js';
import { held } from '../../src/game/heroes/ligeia.js';
import { curl } from '../../src/models/swim.js';

describe('the tail', () => {
  const ends = (high, m, t) => {
    const l = [0.43, 0.4, 0.3];
    let y = high;
    return curl(high, m, t).map((a, i) => (y -= Math.cos(a) * l[i]));
  };

  it('never goes through the floor, however low she sits and however fast she swims', () => {
    for (const high of [0.35, 0.5, 0.7, 0.92, 1.1]) {
      for (const m of [0, 0.5, 1]) {
        for (let t = 0; t < 4; t += 0.05) {
          for (const y of ends(high, m, t)) expect(y, `${high} ${m} ${t.toFixed(2)}`).toBeGreaterThan(-0.08);
        }
      }
    }
  });

  it('bends the way a tail does: every joint further than the one before', () => {
    for (let t = 0; t < 4; t += 0.1) {
      const [a, b, c] = curl(0.92, 1, t);
      expect(b).toBeGreaterThan(a);
      expect(c).toBeGreaterThan(b);
    }
  });
});

describe('the Refrain', () => {
  let p;
  beforeEach(() => {
    p = { x: 0, z: 0, tr: 0, trMax: 3, st: { traitR: 0 }, hero: HEROES.ligeia, tmp: new Set(), dead: true };
    G.enemies = [{ x: 2, z: 0, r: 0.5, hp: 10 }];
  });

  it('holds a note for every different kind of move, not for the same one twice', () => {
    held(p, 'special');
    held(p, 'special');
    expect(p.sung).toEqual(['special']);
    held(p, 'cast');
    expect(p.tr).toBe(2);
  });

  it('lets them all go with the third', () => {
    for (const k of ['special', 'attack', 'cast']) held(p, k);
    expect(p.tr).toBe(0);
    expect(p.sung).toEqual([]);
  });

  it('is not played to an empty room', () => {
    G.enemies = [];
    held(p, 'special');
    expect(p.tr).toBe(0);
  });
});
