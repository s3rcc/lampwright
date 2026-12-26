// The sums of the second hand, and of the One-Armed Saint who fills it.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VOTIVE_FORMS } from '../../src/models/votives.js';
import { SPARES, after, countOf, fresh, isUsedUp, isWorn, kept, shareOf, toKeep } from '../../src/game/spare/spares.js';
import { ENGINES } from '../../src/models/player.js';
import { DOOMS } from '../../src/game/saint/dooms.js';
import { waitFor } from '../../src/game/saint/floor.js';
import { FACES, FIRST, SURE, draw, dryAfter, odds, priceOf, pull } from '../../src/game/saint/rolls.js';

const { lance, pilgrim } = SPARES;

describe('what fits into the second hand', () => {
  it('has a model, a picture and both of its moves', () => {
    for (const s of Object.values(SPARES)) {
      if (isWorn(s)) expect(ENGINES[s.id]).toBeTruthy();
      else expect(VOTIVE_FORMS).toContain(s.id);
      expect(existsSync(`src/assets/icons/${s.icon}.webp`), s.icon).toBe(true);
      expect(typeof s.moves.attack).toBe('function');
      expect(typeof s.moves.special).toBe('function');
      expect(s.most).toBeGreaterThan(s.costs.special);
    }
  });

  it('is used up by blows, and what is worn also when its hull is gone', () => {
    const spare = fresh(lance);
    expect(isUsedUp(spare)).toBe(false);
    spare.left = after(1, lance.costs.special);
    expect(spare.left).toBe(0);
    expect(isUsedUp(spare)).toBe(true);
    expect(isUsedUp({ ...fresh(pilgrim), hull: 0 })).toBe(true);
    expect(shareOf({ ...fresh(lance), left: lance.most / 2 })).toBe(0.5);
  });

  it('says what is left as a clock if it burns, and else in blows', () => {
    expect(['75', '60', '59.2', '9', '0.1', '0'].map((left) => countOf({ ...fresh(pilgrim), left: +left }))).toEqual([
      '1:15',
      '1:00',
      '1:00',
      '0:09',
      '0:01',
      '0:00',
    ]);
    expect(countOf({ ...fresh(lance), left: 7 })).toBe('7');
  });

  it('comes back from a save as it was', () => {
    const spare = { ...fresh(pilgrim), left: 12.5, hull: 40, out: true };
    expect(kept(JSON.parse(JSON.stringify(toKeep(spare))))).toEqual({ ...spare, out: false });
    expect(toKeep(null)).toBe(null);
  });

  it('believes no nonsense from a save', () => {
    for (const saved of [
      undefined,
      null,
      {},
      { id: 'toString' },
      { id: 'lance', left: 0 },
      { id: 'lance', left: -5 },
    ]) {
      expect(kept(saved)).toBe(null);
    }
    expect(kept({ id: 'lance', left: 1e9 }).left).toBe(lance.most);
    expect(kept({ id: 'pilgrim', left: 'x' }).left).toBe(pilgrim.most);
  });
});

describe('the One-Armed Saint', () => {
  it('asks for nothing at first, and then for more every time', () => {
    expect(priceOf(0)).toBe(0);
    expect(priceOf(1)).toBe(FIRST);
    for (let i = 1; i < 12; i++) expect(priceOf(i + 1)).toBeGreaterThan(priceOf(i));
  });

  it('picks by weight, also at both ends', () => {
    const w = { a: 1, b: 3 };
    expect([0, 0.24, 0.26, 0.999, 1].map((at) => draw(w, at))).toEqual(['a', 'a', 'b', 'b', 'b']);
  });

  it('gets better with every pull that brings no arms, and then brings some for sure', () => {
    const share = (dry) => {
      const w = odds(dry);
      return (w.arms + w.engine) / Object.values(w).reduce((a, b) => a + b, 0);
    };
    for (let dry = 0; dry < SURE; dry++) expect(share(dry + 1)).toBeGreaterThan(share(dry));
    expect(share(SURE)).toBe(1);
    expect(dryAfter(2, { id: null })).toBe(3);
    expect(dryAfter(2, { id: 'lance' })).toBe(0);
  });

  it('still gives an engine to whoever has every one of them', () => {
    const engines = Object.values(SPARES).filter(isWorn);
    const all = engines.map((s) => s.id);
    const won = Array.from({ length: 50 }, (_, i) => pull(SURE, all, [i / 50, 0.5, 0.5]));
    expect(won.some((w) => w.pay === 'engine')).toBe(true);
    for (const w of won) if (w.pay === 'engine') expect(all).toContain(w.id);
  });

  it('keeps what falls for its owner alone, for five seconds', () => {
    const friend = { name: 'Ada' };
    expect(waitFor({ who: null, t: 0 })).toBe(0);
    expect(waitFor({ who: friend, t: 1 })).toBe(4);
    expect(waitFor({ who: friend, t: 5 })).toBe(0);
    expect(waitFor({ who: friend, t: 60 })).toBe(0);
  });

  it('shows on the drums what it pays, and never what the hero already carries', () => {
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 0.999];
    const seen = new Set();
    const dooms = new Set();
    const engines = new Set();
    for (const held of [[undefined], ['lance'], ['pilgrim', 'maul', 'wheel'], [undefined, 'stylite']])
      for (const dry of [0, SURE])
        for (const a of Array.from({ length: 50 }, (_, i) => i / 50))
          for (const b of steps)
            for (const c of steps) {
              const won = pull(dry, held, [a, b, c]);
              seen.add(won.pay);
              expect(won.faces.every((f) => FACES.includes(f))).toBe(true);
              expect(new Set(won.faces).size).toBe(won.pay === 'none' ? 2 : 1);
              expect(['arms', 'engine'].includes(won.pay)).toBe(!!won.id);
              expect(won.pay === 'doom').toBe(!!won.doom);
              if (won.doom) dooms.add(won.doom);
              if (won.id) {
                expect(held).not.toContain(won.id);
                expect(isWorn(SPARES[won.id])).toBe(won.pay === 'engine');
                if (won.pay === 'engine') engines.add(won.id);
                expect(won.faces[0]).toBe(SPARES[won.id].icon);
              }
            }
    expect([...seen].sort()).toEqual(['arms', 'doom', 'engine', 'gold', 'heart', 'none']);
    expect(dooms.size).toBe(Object.keys(DOOMS).length);
    expect([...engines].sort()).toEqual(['pilgrim', 'stylite']);
  });
});
