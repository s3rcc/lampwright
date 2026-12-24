// What a blow may do to a foe's plans.
import { describe, expect, it } from 'vitest';
import { canShake, canStun, isSkill, isUnbowed, shake, stun } from '../../src/game/combat/poise.js';
import { DIFF } from '../../src/game/rules.js';

const foe = (o) => ({ stagger: 0, stun: 0, steady: 0, firm: false, ...o });

describe('staggering', () => {
  it('works with any blow on a foe that is not ready for it', () => {
    expect(canShake(foe(), false)).toBe(true);
  });

  it('takes more than an Attack when it has just been staggered or is about to strike', () => {
    for (const o of [{ steady: 1 }, { firm: true }]) {
      expect(canShake(foe(o), false)).toBe(false);
      expect(canShake(foe(o), true)).toBe(true);
    }
  });

  it('counts everything with a limit as more than an Attack, and so its Ω form', () => {
    expect(isSkill('attack')).toBe(false);
    expect(isSkill('attack', true)).toBe(true);
    for (const src of ['special', 'cast', 'dash', 'nova']) expect(isSkill(src)).toBe(true);
  });

  it('never makes a longer one shorter', () => {
    const e = foe({ stagger: 1 });
    shake(e, 0.2);
    expect(e.stagger).toBe(1);
  });
});

describe('bosses and guardians', () => {
  it('nobody holds either of them in co-op', () => {
    expect(isUnbowed({ boss: true }, 2)).toBe(true);
    expect(isUnbowed({ mini: true }, 4)).toBe(true);
    expect(isUnbowed({}, 4)).toBe(false);
    const e = foe({ mini: true, unbowed: true });
    stun(e, 2);
    shake(e, 2);
    expect([e.stun, e.stagger]).toEqual([0, 0]);
  });

  it('a guardian can still be stunned by one hero alone, a boss cannot', () => {
    expect(isUnbowed({ mini: true }, 1)).toBe(false);
    expect(canStun(foe({ mini: true }))).toBe(true);
    expect(canStun(foe({ boss: true }))).toBe(false);
  });
});

it('leaves Easy as it was', () => {
  expect(DIFF.easy.poise).toBe(0);
  for (const id of ['med', 'hard', 'hell']) expect(DIFF[id].poise).toBeGreaterThan(0);
});
