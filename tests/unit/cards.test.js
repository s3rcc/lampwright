// The cards of a shared run: what is told about a hero, and which effect a card shows for it.
import { expect, test } from 'vitest';
import '../../src/game/content.js';
import { AFF } from '../../src/game/afflict.js';
import { TALLY, ailsOf, packAils } from '../../src/game/tally.js';
import { compact } from '../../src/lang/index.js';
import { layersOf, toneOf } from '../../src/ui/online/card-fx.js';

const well = { dead: false, raised: 0, ails: [], heat: 0 };
const paints = (now) => layersOf({ ...well, ...now }).map((l) => l.paint);

test('afflictions arrive as they were sent', () => {
  expect(ailsOf(packAils({}))).toEqual([]);
  expect(ailsOf(packAils({ scald: { t: 1 }, bleed: { t: 2 } }))).toEqual(['scald', 'bleed']);
  expect(ailsOf(packAils(AFF))).toEqual(Object.keys(AFF));
});

test('outside a run there is nothing to tell, and that is a number too', () => {
  for (const k in TALLY) expect(TALLY[k](), k).toBe(0);
});

test('a hero who is well has a plain card', () => {
  expect(paints({})).toEqual([]);
});

test('every affliction shows, fire, cold and blood in their own way', () => {
  for (const id of Object.keys(AFF)) expect(paints({ ails: [id] }), id).toHaveLength(1);
  expect(paints({ ails: ['scald', 'chill', 'bleed'] })).toEqual(['fire', 'frost', 'blood']);
});

test('a combo burns under what hurts, and higher with every step', () => {
  expect(paints({ heat: 2, ails: ['scald'] })).toEqual(['combo', 'fire']);
  expect(layersOf({ ...well, heat: 4 })[0].k).toBeGreaterThan(layersOf({ ...well, heat: 1 })[0].k);
});

test('whoever is down shows only that, and how far they have been raised', () => {
  expect(paints({ dead: true, heat: 3, ails: ['scald'] })).toEqual(['ash']);
  expect(paints({ dead: true, raised: 0.5 })).toEqual(['ash', 'dawn']);
});

test('light goes from nothing over the colour to white', () => {
  const red = [255, 0, 0];
  expect(toneOf(0, red)).toBe(null);
  const [, dim] = toneOf(0.5, red, 1, 1);
  const [, hot] = toneOf(1.1, red, 1, 1);
  expect(dim).toBe(0);
  expect(hot).toBeGreaterThan(200);
});

test('large numbers are written short', () => {
  expect(compact(950)).toBe('950');
  expect(compact(12340)).toBe('12.3k');
});
