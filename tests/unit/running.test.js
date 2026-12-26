// A text that is too long for its place shows all of itself, and never leaves its place.
import { expect, test } from 'vitest';
import { ranTo, turnedTo } from '../../src/ui/running.js';

const PACE = { speed: 20, rest: 2 };

test('it rests, runs to its end, rests there and comes back', () => {
  expect(ranTo(1, 100, PACE)).toBe(0);
  expect(ranTo(4, 100, PACE)).toBe(40);
  expect(ranTo(8, 100, PACE)).toBe(100);
  expect(ranTo(10, 100, PACE)).toBe(80);
  expect(ranTo(14, 100, PACE)).toBe(0);
});

test('it is never past its beginning or its end', () => {
  for (let s = 0; s < 60; s += 0.13) {
    expect(ranTo(s, 73, PACE)).toBeGreaterThanOrEqual(0);
    expect(ranTo(s, 73, PACE)).toBeLessThanOrEqual(73);
  }
});

test('with reduced motion it turns over, and every part of it is seen', () => {
  const seen = new Set();
  for (let s = 0; s < 60; s += 0.5) seen.add(turnedTo(s, 250, 100));
  expect([...seen].sort((a, b) => a - b)).toEqual([0, 100, 200, 250]);
});
