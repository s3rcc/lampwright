import { beforeEach, describe, expect, it, vi } from 'vitest';
import { G } from '../../src/core/state.js';
import { MILE, PER_WICK, applyGrowth, gainWick, need, wickGain } from '../../src/game/growth.js';
import { fx } from '../../src/render/fx.js';
import { spendOwed } from '../../src/game/run/owed.js';

const hero = () => ({ x: 0, z: 0, hp: 50, maxHp: 100, steps: [], recalc() {} });

describe('a Wick', () => {
  beforeEach(() => {
    G.player = hero();
    G.runStats = {};
    G.run = { lvl: 1, xp: 0, owed: [], carry: [] };
    G.ui = { levelUp() {} };
    for (const seen of ['wave', 'px', 'burst', 'punch']) vi.spyOn(fx, seen).mockReturnValue(undefined);
  });

  it('adds nothing at first, and then the same every time', () => {
    expect(wickGain(1)).toEqual({ damage: 0, life: 0 });
    expect(wickGain(2)).toEqual(PER_WICK);
    expect(wickGain(16).life).toBe(15 * PER_WICK.life);
    expect(wickGain(16).damage).toBeCloseTo(15 * PER_WICK.damage);
  });

  it('counts by its number alone, so a saved run needs nothing more', () => {
    G.run.lvl = 9;
    const st = { all: 0.1, maxHp: 5 };
    applyGrowth(G.player, st);
    expect(st.all).toBeCloseTo(0.1 + 8 * PER_WICK.damage);
    expect(st.maxHp).toBe(5 + 8 * PER_WICK.life);
  });

  it('and nothing at all outside of a run', () => {
    G.run = null;
    const st = { all: 0, maxHp: 0 };
    applyGrowth(G.player, st);
    expect(st).toEqual({ all: 0, maxHp: 0 });
  });

  it('leaves a choice only where a Calling teaches something', () => {
    for (let i = 1; i < 20; i++) gainWick();
    expect(G.run.lvl).toBe(20);
    expect(G.run.owed).toEqual([3, 6, 9, 12, 15]);
    expect(G.run.owed).toEqual(Object.keys(MILE).map(Number));
  });

  it('that is not owed anything opens no window', () => {
    let done = 0;
    spendOwed(() => done++);
    expect(done).toBe(1);
  });

  it('takes longer to earn each time', () => {
    for (let l = 1; l < 20; l++) expect(need(l + 1)).toBeGreaterThan(need(l));
  });
});
