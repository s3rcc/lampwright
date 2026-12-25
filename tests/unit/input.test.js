// How long a button has been down: it decides between a tap and a hold.
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

let input;
beforeAll(async () => {
  vi.stubGlobal('navigator', { getGamepads: () => [] });
  ({ input } = await import('../../src/core/input.js'));
});
beforeEach(() => input.clear());

describe('how long a button has been down', () => {
  it('counts only while it is down', () => {
    expect(input.heldFor('attack')).toBe(0);
    input.down('attack');
    input.update(0.1);
    input.update(0.1);
    expect(input.heldFor('attack')).toBeCloseTo(0.2);
    expect(input.heldFor('special')).toBe(0);
    input.up('attack');
    expect(input.heldFor('attack')).toBe(0);
  });

  it('starts again with every press, not with a key that repeats', () => {
    input.down('attack');
    input.update(0.1);
    input.down('attack');
    input.update(0.1);
    expect(input.heldFor('attack')).toBeCloseTo(0.2);
    input.up('attack');
    input.down('attack');
    expect(input.heldFor('attack')).toBe(0);
  });
});
