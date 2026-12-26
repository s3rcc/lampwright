// Who plays the foes and who is shown them. In their own house every player plays their own.
import { beforeEach, expect, test, vi } from 'vitest';
import { G } from '../../src/core/state.js';
import { guesting, here, hosting, session } from '../../src/net/coop/session.js';
import { link } from '../../src/net/link.js';

vi.mock('../../src/net/link.js', () => ({ link: { on: true, isHost: false } }));

beforeEach(() => {
  Object.assign(session, { live: true, serial: 3, waiting: false });
  Object.assign(link, { on: true, isHost: false });
  G.mode = 'run';
});

test('in a shared run one is the host and the others are guests', () => {
  expect([guesting(), hosting()]).toEqual([true, false]);
  link.isHost = true;
  expect([guesting(), hosting()]).toEqual([false, true]);
});

test('whoever is back in their house is neither, even while the run is not over for the others', () => {
  G.mode = 'hub';
  expect([guesting(), hosting(), here()]).toEqual([false, false, 0]);
  link.isHost = true;
  expect([guesting(), hosting(), here()]).toEqual([false, false, 0]);
});

test('nobody is a guest before the first place stands', () => {
  session.serial = 0;
  expect(guesting()).toBe(false);
});

test('a friend who has not loaded the new page cannot come along to what is new', async () => {
  const { knows } = await import('../../src/net/coop/knows.js');
  expect(['run', 'climb', 'vigil'].map((kind) => knows({}, kind))).toEqual([true, true, false]);
  expect(knows({ ways: ['run', 'climb', 'vigil'] }, 'vigil')).toBe(true);
});
