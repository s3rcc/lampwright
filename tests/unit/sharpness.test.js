import { describe, expect, it } from 'vitest';
import { firstScale, pace, restart, sharpest, softest } from '../../src/render/sharpness.js';

const MEDIUM = { max: 1, px: 2560 * 1440 };
const HIGH = { max: 1.5, px: 3840 * 2160 };
const LOW = { max: 0.75, px: 1280 * 720 };

const machine = (scale = 1) => {
  const s = { ms: 16, scale, ceil: 1, most: 1, least: 0.62 };
  restart(s);
  return s;
};

/** plays for some seconds; cost(scale, frame) is what a frame takes in ms. Returns the lowest scale on the way */
const play = (s, seconds, cost) => {
  let low = s.scale;
  for (let t = 0, i = 0; t < seconds * 1000; i++) {
    const ms = cost(s.scale, i);
    t += ms;
    pace(s, ms);
    low = Math.min(low, s.scale);
  }
  return low;
};

describe('how sharp a tier may be', () => {
  it('uses every pixel of usual screens, scaled by the system or not', () => {
    for (const [w, h, dpr] of [
      [1920, 1080, 1],
      [1536, 864, 1.25],
      [1280, 720, 1.5],
      [1706, 960, 1.5],
      [412, 915, 2.625],
      [390, 844, 3],
    ]) {
      expect(sharpest(MEDIUM, w, h, dpr)).toBe(dpr);
      expect(sharpest(HIGH, w, h, dpr)).toBe(dpr);
    }
    expect(sharpest(HIGH, 1920, 1080, 2)).toBe(2);
  });

  it('keeps to its number of pixels on a larger screen, but never under its own scale', () => {
    expect(sharpest(MEDIUM, 1920, 1080, 2)).toBeCloseTo(4 / 3);
    expect(sharpest(MEDIUM, 3840, 2160, 1)).toBe(1);
    expect(sharpest(LOW, 1920, 1080, 1)).toBe(0.75);
  });

  it('starts a strong GPU in full, a weak one lower, and either with what it managed last time', () => {
    expect(firstScale(HIGH, 1536, 864, 1.25, false)).toBe(1.25);
    expect(firstScale(MEDIUM, 1920, 1080, 1, true)).toBeCloseTo(0.8);
    expect(firstScale(MEDIUM, 1920, 1080, 1, true, 1440 * 810)).toBeCloseTo(0.75);
    expect(firstScale(MEDIUM, 390, 844, 3, true, 1)).toBe(softest(390, 844, 3));
    expect(softest(390, 844, 3)).toBeGreaterThan(1);
  });
});

describe('keeping the frame rate', () => {
  it('leaves a smooth game alone', () => {
    expect(play(machine(), 120, () => 16.7)).toBe(1);
  });

  it('does not take a hitch for a slow machine', () => {
    expect(play(machine(), 120, (_, i) => (i % 180 < 2 ? 90 : 16.7))).toBe(1);
  });

  it('draws fewer pixels when that is what costs the time, and stays there', () => {
    const s = machine();
    play(s, 60, (k) => Math.max(16.7, 30 * k * k));
    expect(s.scale).toBeLessThan(0.8);
    expect(s.scale).toBeGreaterThanOrEqual(0.62);
  });

  it('climbs back when the machine has time again', () => {
    const s = machine(0.62);
    play(s, 90, () => 16.7);
    expect(s.scale).toBe(1);
  });

  it.each([20, 33.3])('gives the pixels back when the display itself shows a frame every %d ms', (ms) => {
    for (const from of [1, 0.8, 0.62]) {
      const s = machine(from);
      play(s, 90, () => ms);
      expect(s.scale).toBeGreaterThan(0.95);
    }
  });
});
