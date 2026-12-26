// A finger that slips a little still presses; one that moves a list does not.
import { expect, test } from 'vitest';
import { pressed, sliderAt } from '../../src/ui/finger.js';

const box = { x: 40, y: 200 };

test('a finger may roll on the button it came down on', () => {
  expect(pressed({ x: 60, y: 220 }, { x: 60, y: 220 }, box, box)).toBe(true);
  expect(pressed({ x: 60, y: 220 }, { x: 78, y: 226 }, box, box)).toBe(true);
});

test('a swipe is no press', () => {
  expect(pressed({ x: 60, y: 220 }, { x: 60, y: 260 }, box, box)).toBe(false);
});

test('a finger that has moved the list presses nothing', () => {
  expect(pressed({ x: 60, y: 220 }, { x: 60, y: 206 }, box, { x: 40, y: 188 })).toBe(false);
});

test('a slider can be pressed anywhere, and keeps to its steps and its ends', () => {
  const range = { min: 0, max: 1, step: 0.05 };
  const at = (x) => sliderAt(x, { x: 100, width: 220 }, 20, range);
  expect(at(90)).toBe(0);
  expect(at(210)).toBeCloseTo(0.5);
  expect(at(251)).toBeCloseTo(0.7);
  expect(at(400)).toBe(1);
});
