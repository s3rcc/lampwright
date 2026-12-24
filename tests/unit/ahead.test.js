import { beforeEach, describe, expect, it, vi } from 'vitest';

/** a fresh line for every test: it is one for the whole game */
const fresh = async () => {
  vi.resetModules();
  const { G } = await import('../../src/core/state.js');
  return { G, ...(await import('../../src/core/ahead.js')) };
};
const settle = () => new Promise((r) => setTimeout(r, 0));

describe('fetching ahead', () => {
  let m;
  let begun;
  let ends;
  const job = (name) => () => {
    begun.push(name);
    return new Promise((ok, no) => (ends[name] = { ok, no }));
  };
  beforeEach(async () => {
    vi.unstubAllGlobals();
    m = await fresh();
    begun = [];
    ends = {};
  });

  it('leaves the line alone until the game can be played', async () => {
    m.fetchAhead(m.SOON, job('a'));
    await settle();
    expect(begun).toEqual([]);
    m.openAhead();
    await settle();
    expect(begun).toEqual(['a']);
  });

  it('takes what is needed soonest first, and the rest one by one after it', async () => {
    m.fetchAhead(m.SOMEDAY, job('far'));
    m.fetchAhead(m.SOMEDAY, job('farther'));
    m.fetchAhead(m.SOON, job('near'));
    m.openAhead();
    await settle();
    expect(begun).toEqual(['near']);
    ends.near.ok();
    await settle();
    expect(begun).toEqual(['near', 'far']);
  });

  it('goes on when one of them fails', async () => {
    m.fetchAhead(m.SOMEDAY, job('lost'));
    m.fetchAhead(m.SOMEDAY, job('next'));
    m.fetchAhead(m.SOMEDAY, () => {
      throw new Error('at once');
    });
    m.fetchAhead(m.SOMEDAY, job('last'));
    m.openAhead();
    await settle();
    ends.lost.no(new Error('no line'));
    await settle();
    ends.next.ok();
    await settle();
    expect(begun).toEqual(['lost', 'next', 'last']);
  });

  it('spares a dear or slow line, and one that friends are using', async () => {
    expect(m.thrifty(undefined)).toBe(false);
    expect(m.thrifty({ effectiveType: '4g' })).toBe(false);
    expect(m.thrifty({ saveData: true })).toBe(true);
    expect(m.thrifty({ type: 'cellular', effectiveType: '4g' })).toBe(true);
    expect(m.thrifty({ effectiveType: '3g' })).toBe(true);
    m.G.net = { on: true };
    m.fetchAhead(m.SOMEDAY, job('far'));
    m.fetchAhead(m.SOON, job('near'));
    m.openAhead();
    await settle();
    ends.near.ok();
    await settle();
    expect(begun).toEqual(['near']);
  });
});
