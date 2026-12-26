// What the Necromancer's thralls decide, asked directly: no fight, no browser.
import { expect, test } from 'vitest';
import '../../src/game/content.js';
import { S0 } from '../../src/game/player.js';
import { THRALL } from '../../src/game/thralls/registry.js';
import {
  LEASH,
  capOf,
  counted,
  fedOnce,
  leapAt,
  lowest,
  paceOfThrall,
  placeOf,
  quarryOf,
  rankOf,
  strengthOfThrall,
  waxOf,
} from '../../src/game/thralls/rules.js';
import { THRALLS } from '../../src/models/thralls.js';

const foe = (x, z, o) => ({ x, z, r: 0.5, hp: 10, ...o });
const here = { x: 0, z: 0, yaw: 0 };

test('every kind has a model with a candle, and no more bones than anybody may have', () => {
  for (const kind of Object.keys(THRALL)) {
    expect(THRALLS[kind], kind).toBeTruthy();
    expect(THRALLS[kind].bones.candle, kind).toBeTruthy();
    expect(Object.keys(THRALLS[kind].bones).length, kind).toBeLessThanOrEqual(24);
  }
});

test('a thrall goes for the closest foe', () => {
  const [far, near] = [foe(6, 0), foe(3, 0)];
  expect(quarryOf(here, here, [far, near])).toBe(near);
  expect(quarryOf(here, here, [])).toBe(null);
});

test('the foe its hero points out comes first, as long as it stands and is near', () => {
  const near = foe(2, 0);
  expect(quarryOf(here, here, [near], foe(8, 0)).x).toBe(8);
  expect(quarryOf(here, here, [near], foe(8, 0, { dead: true }))).toBe(near);
  expect(quarryOf(here, here, [near], foe(LEASH + 5, 0))).toBe(near);
});

test('it leaves alone who is still appearing, dead, or too far from the hero', () => {
  expect(quarryOf(here, here, [foe(2, 0, { ghost: true }), foe(3, 0, { dead: true }), foe(LEASH + 2, 0)])).toBe(null);
});

test('without a foe they walk behind the hero, each in a place of its own', () => {
  const places = [0, 1, 2].map((i) => placeOf(i, 3, here));
  for (const q of places) expect(q.z).toBeLessThan(0);
  expect(new Set(places.map((q) => q.x.toFixed(2))).size).toBe(3);
});

test('upgrades raise the number of ordinary kinds; one of a kind stays one', () => {
  const st = { ...S0(), f_more: 1 };
  expect(capOf(THRALL.walker, S0())).toBe(4);
  expect(capOf(THRALL.walker, st)).toBe(5);
  expect(capOf(THRALL.warden, st)).toBe(1);
});

test('extra thralls and falling ones take nobody the place', () => {
  const up = { phase: 'go' };
  expect(counted([up, { phase: 'go', extra: true }, { phase: 'fall' }])).toEqual([up]);
});

test('the lowest candle is found, and upgrades make candles longer', () => {
  expect(lowest([{ wax: 5 }, { wax: 2 }, { wax: 9 }]).wax).toBe(2);
  expect(lowest([])).toBe(null);
  expect(waxOf(THRALL.walker, { f_wax: 0.5 })).toBeCloseTo(THRALL.walker.wax * 1.5);
});

test('only a kind that grows is fed, and not without end', () => {
  const warden = { def: THRALL.warden, fed: 0 };
  for (let i = 0; i < 9; i++) warden.fed = fedOnce(warden);
  expect(warden.fed).toBe(3);
  expect(strengthOfThrall(warden)).toBeCloseTo(THRALL.warden.dmg * 1.75);
  expect(fedOnce({ def: THRALL.walker, fed: 0 })).toBe(0);
});

test('one that hurries is faster', () => {
  expect(paceOfThrall({ swiftTime: 0 }, S0())).toBe(1);
  expect(paceOfThrall({ swiftTime: 1 }, { f_brisk: 0.5 })).toBeCloseTo(2.4);
});

test('a leap starts and ends on the floor', () => {
  const leap = { x0: 0, z0: 0, x: 4, z: 2, high: 2 };
  expect(leapAt(leap, 0)).toEqual({ x: 0, z: 0, y: 0 });
  expect(leapAt(leap, 0.5).y).toBeCloseTo(2);
  const end = leapAt(leap, 1.4);
  expect(end.x).toBe(4);
  expect(end.y).toBeCloseTo(0);
});

test('wild, they strike harder and hurry, and it does not add to other haste', () => {
  const t = { def: THRALL.walker, fed: 0, wildTime: 0, swiftTime: 0 };
  const wild = { ...t, wildTime: 1 };
  expect(strengthOfThrall(wild)).toBeCloseTo(strengthOfThrall(t) * 1.5);
  expect(paceOfThrall(wild, S0())).toBeCloseTo(1.6);
  expect(paceOfThrall({ ...wild, swiftTime: 1 }, S0())).toBeCloseTo(1.6);
});

test('who answers one call together gets up side by side', () => {
  expect(rankOf(0, 1, { x: 2, z: 3 }, 1)).toEqual({ x: 2, z: 3 });
  const [a, b] = [0, 1].map((i) => rankOf(i, 2, { x: 0, z: 0 }, 0));
  expect(a.x).toBeCloseTo(-b.x);
  expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1);
});
