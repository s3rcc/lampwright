import { afterEach, describe, expect, it } from 'vitest';
import { G } from '../../src/core/state.js';
import { fx } from '../../src/render/fx.js';

const at = (effects, kind) => {
  G.settings = { effects };
  fx.thin(kind);
  return fx.veil;
};

afterEach(() => {
  fx.thin();
});

describe('Effect quality', () => {
  it('changes nothing on High, or when an old save knows no such setting', () => {
    for (const q of ['high', undefined, 'odd']) for (const k of ['brief', 'lasting', 'light']) expect(at(q, k)).toBe(1);
  });

  it('thins what flashes by more than what stays, and each level more than the one above', () => {
    for (const k of ['brief', 'lasting']) {
      expect(at('medium', k)).toBeLessThan(1);
      expect(at('low', k)).toBeLessThan(at('medium', k));
      expect(at('minimal', k)).toBeLessThan(at('low', k));
      expect(at('minimal', k)).toBeGreaterThan(0);
    }
    expect(at('low', 'brief')).toBeLessThan(at('low', 'lasting'));
  });

  it('never thins what nobody asked it to: warnings and the attacks of foes', () => {
    at('minimal', 'brief');
    expect(at('minimal')).toBe(1);
  });

  it('leaves out what is only light on the lowest level alone', () => {
    expect(at('low', 'light')).toBe(1);
    expect(at('minimal', 'light')).toBe(0);
  });
});
