// What the One-Armed Saint lays on those it does not like: how long it lasts, and what it does to a hero's numbers.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOOM_FORMS } from '../../src/models/prizes.js';
import { S0 } from '../../src/game/player.js';
import { DOOMS, keptDooms, laid, outlived } from '../../src/game/saint/dooms.js';

describe('a doom', () => {
  it('has a model, a picture and something it does', () => {
    expect(Object.keys(DOOM_FORMS)).toEqual(Object.keys(DOOMS));
    for (const [id, doom] of Object.entries(DOOMS)) {
      expect(existsSync(`src/assets/icons/${doom.icon}.webp`), doom.icon).toBe(true);
      expect(!!doom.st, id).toBe(doom.fights > 0);
      expect(!!(doom.st || doom.life || doom.gold), id).toBe(true);
    }
  });

  it('that lasts makes one number worse, and no other', () => {
    for (const [id, doom] of Object.entries(DOOMS)) {
      if (!doom.st) continue;
      const before = S0();
      const after = S0();
      doom.st(after);
      const changed = Object.keys(before).filter((k) => before[k] !== after[k]);
      expect(changed, id).toHaveLength(1);
      const [k] = changed;
      expect(k === 'frail' ? after[k] > before[k] : after[k] < before[k], id).toBe(true);
    }
  });

  it('starts over when it strikes again, and comes on top of others', () => {
    const l = laid(laid([], 'lead'), 'glass');
    expect(l.map((d) => d.id)).toEqual(['lead', 'glass']);
    const later = outlived(l);
    expect(later.every((d) => d.left === DOOMS[d.id].fights - 1)).toBe(true);
    expect(laid(later, 'lead').find((d) => d.id === 'lead').left).toBe(DOOMS.lead.fights);
    expect(laid(later, 'lead')).toHaveLength(2);
    expect(l[0].left).toBe(DOOMS.lead.fights); // asking changes nothing
  });

  it('that strikes only once leaves nothing behind', () => {
    expect(laid([], 'blood')).toEqual([]);
    expect(laid([], 'purse')).toEqual([]);
  });

  it('is gone after so many won fights', () => {
    let l = laid([], 'candle');
    for (let i = 1; i < DOOMS.candle.fights; i++) l = outlived(l);
    expect(l).toEqual([{ id: 'candle', left: 1 }]);
    expect(outlived(l)).toEqual([]);
  });

  it('comes back from a save, without what this version does not know', () => {
    const l = laid([], 'rust');
    expect(keptDooms(JSON.parse(JSON.stringify(l)))).toEqual(l);
    expect(keptDooms(undefined)).toEqual([]);
    expect(keptDooms([null, { id: 'toString', left: 2 }, { id: 'blood', left: 1 }, { id: 'rust', left: 0 }])).toEqual(
      [],
    );
  });
});
