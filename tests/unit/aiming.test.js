// Which foe aim assist turns to.
import { describe, expect, it } from 'vitest';
import { assisted, SPREAD } from '../../src/game/combat/aiming.js';

const NORTH = 0; // toward +z
const SOUTH = Math.PI;
const foe = (x, z, more) => ({ x, z, r: 0.5, ...more });
const from = (aim) => ({ x: 0, z: 0, aim });
const touch = { range: 9, spread: SPREAD.touch };

describe('aim assist', () => {
  it('finds a foe behind a hero who runs away only on touch', () => {
    const behind = foe(0, -4);
    expect(assisted(from(NORTH), [behind], touch).foe).toBe(behind);
    expect(Math.abs(assisted(from(NORTH), [behind], touch).aim)).toBeCloseTo(SOUTH);
    for (const spread of [SPREAD.pad, SPREAD.mouse]) {
      expect(assisted(from(NORTH), [behind], { range: 9, spread })).toBeNull();
    }
  });

  it('prefers the foe the stick points at to a closer one behind', () => {
    const ahead = foe(0, 7);
    expect(assisted(from(NORTH), [foe(0, -2), ahead], touch).foe).toBe(ahead);
  });

  it('stays on its foe when the thumb trembles, and leaves it when the thumb means it', () => {
    const left = foe(-3, 3);
    const right = foe(3, 3);
    const o = { ...touch, held: left };
    expect(assisted(from(0.05), [left, right], touch).foe).toBe(right);
    expect(assisted(from(0.05), [left, right], o).foe).toBe(left);
    expect(assisted(from(0.6), [left, right], o).foe).toBe(right);
  });

  it('leaves out the dead, the ghosts and those out of reach', () => {
    expect(
      assisted(from(NORTH), [foe(0, 2, { dead: true }), foe(0, 3, { ghost: true }), foe(0, 12)], touch),
    ).toBeNull();
  });

  it('leaves out what is only there to stand behind', () => {
    const boss = foe(0, 7);
    const stone = foe(0, 2, { def: { cover: true } });
    expect(assisted(from(NORTH), [stone, boss], touch).foe).toBe(boss);
    expect(assisted(from(NORTH), [stone], touch)).toBeNull();
  });

  it('turns to the limb of a giant that is in reach', () => {
    const giant = foe(0, 20, { limbs: [foe(4, 0)] });
    expect(assisted(from(NORTH), [giant], touch)).toEqual({ foe: giant, aim: Math.PI / 2 });
  });
});
