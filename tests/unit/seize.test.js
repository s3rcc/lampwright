import { describe, expect, it } from 'vitest';
import { HOLD, frees, heldFor, helpersOf, mayTake } from '../../src/game/foes/seize.js';

const hero = (o) => ({ dead: false, captor: null, inv: 0, ...o });
const now = 100;

describe('being seized', () => {
  it('needs somebody who can help', () => {
    const me = hero();
    const friend = hero();
    expect(mayTake({}, me, now, [me])).toBe(false);
    expect(mayTake({}, me, now, [me, friend])).toBe(true);
    expect(mayTake({}, me, now, [me, hero({ dead: true })])).toBe(false);
    expect(mayTake({}, me, now, [me, hero({ captor: {} })])).toBe(false);
    expect(helpersOf(me, [me, friend, hero({ dead: true })])).toEqual([friend]);
  });

  it('can be dashed through, and does not happen twice in a row', () => {
    const friend = hero();
    for (const o of [{ inv: 0.2 }, { sparedUntil: now + 1 }, { captor: {} }, { dead: true }]) {
      const me = hero(o);
      expect(mayTake({}, me, now, [me, friend]), JSON.stringify(o)).toBe(false);
    }
  });

  it('takes one hero at a time, and rests afterwards', () => {
    const me = hero();
    const heroes = [me, hero()];
    expect(mayTake({ captive: heroes[1] }, me, now, heroes)).toBe(false);
    expect(mayTake({ restUntil: now + 1 }, me, now, heroes)).toBe(false);
    expect(mayTake({ restUntil: now - 1 }, me, now, heroes)).toBe(true);
  });

  it("ends with a friend's own blow, not with a fire that still burns", () => {
    const me = hero();
    const friend = hero();
    const foe = { captive: me };
    expect(frees(foe, friend, 'attack')).toBe(true);
    expect(frees(foe, friend, 'dot')).toBe(false);
    expect(frees(foe, friend, 'thrall')).toBe(false);
    expect(frees(foe, friend, undefined)).toBe(false);
    expect(frees(foe, me, 'attack')).toBe(false);
    expect(frees({ captive: null }, friend, 'attack')).toBe(false);
  });

  it('tells how much of the hold is over', () => {
    expect(heldFor({ holdUntil: now + HOLD }, now)).toBe(0);
    expect(heldFor({ holdUntil: now + HOLD / 2 }, now)).toBeCloseTo(0.5);
    expect(heldFor({ holdUntil: now - 1 }, now)).toBe(1);
  });
});
