// Where the touch buttons stand, as it is kept in a save.
import { beforeAll, describe, expect, it, vi } from 'vitest';

let anchored, changed, chosen, SIZE;
beforeAll(async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {} }));
  ({ anchored, changed, chosen, SIZE } = await import('../../src/ui/controls.js'));
});

const NONE = { x: null, y: null, size: null, show: null };

describe('the layout of the touch buttons', () => {
  it('counts a place from the nearer side, so that it fits a phone of another size', () => {
    expect(anchored(50, 844)).toBe(50);
    expect(anchored(800, 844)).toBe(-44);
    expect(anchored(844, 844)).toBe(-1); // 0 would be the other side
  });

  it('keeps the first look of whatever nobody changed', () => {
    for (const layout of [undefined, {}, { wide: {} }, { tall: { dash: { x: 9 } } }]) {
      expect(chosen(layout, 'wide', 'dash')).toEqual(NONE);
    }
  });

  it('believes no nonsense from a save', () => {
    expect(chosen({ wide: { dash: { x: 'left', y: null, size: 99, show: -3 } } }, 'wide', 'dash')).toEqual({
      ...NONE,
      size: SIZE.most,
      show: 0,
    });
    expect(chosen({ wide: 7 }, 'wide', 'dash')).toEqual(NONE);
  });

  it('changes one button and nothing else', () => {
    const before = { tall: { nova: { x: 5 } }, wide: { dash: { x: 1, size: 1.2 }, cast: { x: 2 } } };
    const after = changed(before, 'wide', 'dash', { x: -40 });
    expect(after).toEqual({ tall: { nova: { x: 5 } }, wide: { dash: { x: -40, size: 1.2 }, cast: { x: 2 } } });
    expect(before.wide.dash.x).toBe(1);
  });
});
