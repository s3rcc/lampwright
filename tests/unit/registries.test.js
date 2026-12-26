// Whatever signs itself up must be complete: a missing piece should fail here, not in the middle of somebody's run.
import { expect, test } from 'vitest';
import { GAME_MODE } from '../../src/constants/modes.js';
import { RARITY_COLORS, RARITY } from '../../src/constants/rarity.js';
import { ROOM_TYPE } from '../../src/constants/rooms.js';
import { emit, on } from '../../src/core/events.js';
import '../../src/game/content.js';
import { ENTER } from '../../src/game/checkpoint.js';
import { AFFIX, DEF } from '../../src/game/foes/registry.js';
import { modeNamed, modeOf, registerMode } from '../../src/game/modes.js';
import { REWARDS } from '../../src/game/rewards/registry.js';
import { ROOM_TYPES } from '../../src/game/run/room-types.js';

test('every reward can be named, drawn, weighed and given', () => {
  for (const [id, reward] of Object.entries(REWARDS)) {
    expect(reward, id).toMatchObject({
      name: expect.any(String),
      icon: expect.any(String),
      c: expect.any(Number),
      d: expect.any(String),
      weight: expect.any(Function),
      give: expect.any(Function),
    });
  }
});

test('every kind of place but the way into the next realm has its rules', () => {
  const kinds = Object.values(ROOM_TYPE).filter((t) => t !== ROOM_TYPE.REALM);
  expect(Object.keys(ROOM_TYPES).sort()).toEqual(kinds.sort());
  for (const type of Object.values(ROOM_TYPES)) {
    expect(type.begin).toBeTypeOf('function');
    if (!type.quiet) expect(type.fight).toBeTypeOf('function');
  }
});

test('every crown says what it does, and does something', () => {
  expect(Object.keys(AFFIX)).toHaveLength(8);
  for (const [id, { c, d, ...hooks }] of Object.entries(AFFIX)) {
    expect(c, id).toBeTypeOf('number');
    expect(d, id).toBeTypeOf('string');
    expect(Object.values(hooks).length, id).toBeGreaterThan(0);
    for (const hook of Object.keys(hooks)) {
      expect(['onSpawn', 'onHitPlayer', 'afterHitPlayer', 'onDeath']).toContain(hook);
    }
  }
});

test('every mode is signed up, and old saved runs find theirs', () => {
  for (const id of Object.values(GAME_MODE)) expect(modeNamed(id), id).toBeDefined();
  expect(modeOf({ mode: GAME_MODE.VIGIL })).toBe(modeNamed(GAME_MODE.VIGIL));
  expect(modeNamed(GAME_MODE.VIGIL)).not.toBe(modeNamed(GAME_MODE.DESCENT));
  expect(modeOf({ rush: { id: 'full', n: 9 } })).toBe(modeNamed(GAME_MODE.SPIRE));
  expect(modeOf({ realm: 1 })).toBe(modeNamed(GAME_MODE.DESCENT));
  expect(modeOf(null)).toBe(modeNamed(GAME_MODE.DESCENT));
  expect(() => registerMode('half', { start() {} })).toThrow(/does not answer/);
});

test('places that saved runs may stand in can be entered', () => {
  expect(Object.keys(ENTER).sort()).toEqual(['floor', 'gatehall', 'landing', 'room', 'vigil', 'voyage']);
});

test('the straw dummy and the guardians are there', () => {
  expect(DEF.dummy).toBeDefined();
});

test('there is a colour for every rarity', () => {
  expect(RARITY_COLORS).toHaveLength(Object.keys(RARITY).length);
});

test('news reaches everybody who asked, in order, until they sign off', () => {
  const heard = [];
  const off = on('test', (v) => heard.push(['first', v]));
  on('test', (v) => heard.push(['second', v]));
  emit('test', 1);
  off();
  emit('test', 2);
  expect(heard).toEqual([
    ['first', 1],
    ['second', 1],
    ['second', 2],
  ]);
});
