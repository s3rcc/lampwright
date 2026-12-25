import { describe, expect, it } from 'vitest';
import { chooseScene, fitting, rollOf } from '../../src/game/scenes/choose.js';
import { praise } from '../../src/game/scenes/facts.js';
import { sidestep } from '../../src/game/scenes/sightline.js';
import { Cloth, FOLEY } from '../../src/game/scenes/foley.js';
import { audio } from '../../src/core/audio.js';
import library from '../../src/audio/library.json';

const alone = { heads: 1 };
const SCENES = {
  a: { at: ['start'] },
  b: { at: ['start', 'realm'], weight: () => 3 },
  c: { at: ['start'], weight: (f) => (f.spire ? 1 : 0) },
  d: { at: ['won'], must: (f) => f.first },
  e: { at: ['won'] },
  f: { at: ['start'], party: true },
};
const ids = (moment, facts) => fitting(SCENES, moment, facts).map((s) => s.id);

describe('which scene is shown', () => {
  it('fits the moment, the place and who is there', () => {
    expect(ids('start', alone)).toEqual(['a', 'b']);
    expect(ids('start', { heads: 1, spire: true })).toEqual(['a', 'b', 'c']);
    expect(ids('start', { heads: 3 })).toEqual(['f']);
    expect(ids('home', alone)).toEqual([]);
  });

  it('is the one that has to be', () => {
    expect(ids('won', { heads: 1, first: true })).toEqual(['d']);
    expect(ids('won', alone)).toEqual(['d', 'e']);
  });

  it('comes by weight', () => {
    const at = (roll) => chooseScene(SCENES, 'start', alone, [], roll);
    expect([0, 0.24, 0.26, 0.99].map(at)).toEqual(['a', 'a', 'b', 'b']);
  });

  it('is not one of the last while there are others', () => {
    for (const roll of [0, 0.5, 0.99]) {
      expect(chooseScene(SCENES, 'start', alone, ['a'], roll)).toBe('b');
      expect(chooseScene(SCENES, 'start', alone, ['a', 'b'], roll)).toBe('a');
      expect(chooseScene(SCENES, 'realm', alone, ['b'], roll)).toBe('b');
    }
    expect(chooseScene(SCENES, 'home', alone, [], 0.5)).toBe(null);
  });

  it('is the same on every machine of a shared run, and another in the next', () => {
    expect(rollOf(42, 'won')).toBe(rollOf(42, 'won'));
    const rolls = Array.from({ length: 200 }, (_, i) => rollOf(i * 7919, 'won'));
    expect(rolls.every((r) => r >= 0 && r < 1)).toBe(true);
    for (const q of [0, 0.25, 0.5, 0.75]) {
      expect(rolls.filter((r) => r >= q && r < q + 0.25).length).toBeGreaterThan(25);
    }
  });
});

describe('praise', () => {
  const ada = { name: 'Ada', dealt: 900, kills: 10, assists: 4, streak: 8, downs: 0 };
  const ben = { name: 'Ben', dealt: 400, kills: 30, assists: 9, streak: 20, downs: 2 };

  it('is another word for everybody, and true', () => {
    expect(praise([ada, ben])).toEqual([
      { what: 'dealt', n: 900 },
      { what: 'kills', n: 30 },
    ]);
  });

  it('does not depend on who stands first', () => {
    const same = { ...ada, name: 'Cleo' };
    expect(praise([ada, same])).toEqual(praise([same, ada]).toReversed());
  });

  it('finds something for somebody who has done nothing yet', () => {
    const [, , c, d] = praise([ada, ben, { name: 'C' }, { name: 'D', downs: 3 }]);
    expect(c).toEqual({ what: 'stood', n: 0 });
    expect(d).toEqual({ what: 'downs', n: 3 });
  });
});

describe('the camera of a scene', () => {
  const floor = { hAt: () => 0, obD: (o, x, z) => Math.hypot(o.x - x, o.z - z) - o.r };
  const shot = { x: 0, y: 1, z: 0, d: 8, pitch: 0.1, yaw: 0 };
  const hero = { x: 0, z: 0, h: 0 };

  it('stays where it was meant to be if nothing is in the way', () => {
    expect(sidestep(shot, [hero], floor, [])).toBe(0);
    expect(sidestep(shot, [hero], floor, [{ x: 0, z: -3, r: 1, h: 3 }])).toBe(0);
    expect(sidestep(shot, [hero], floor, [{ x: 0, z: 4, r: 1, h: 0.3 }])).toBe(0);
  });

  it('goes round what hides the hero, by the shorter way', () => {
    const yaw = sidestep(shot, [hero], floor, [{ x: -0.3, z: 4, r: 0.8, h: 3 }]);
    expect(yaw).toBeGreaterThan(0);
    expect(yaw).toBeLessThan(0.7);
  });

  it('keeps the one it is about rather than those beside them', () => {
    const friend = { x: 2, z: 0, h: 0 };
    const wall = [-1.1, -0.85, -0.6, -0.4, -0.2, 0.2, 0.4, 0.6, 0.85, 1.1].map((t) => ({
      x: Math.sin(t) * 3,
      z: Math.cos(t) * 3,
      r: 0.25,
      h: 3,
    }));
    expect(sidestep(shot, [hero, friend], floor, wall)).toBe(0);
  });

  it('does not glide past something that hides the hero', () => {
    const post = [{ x: Math.sin(0.4) * 4, z: Math.cos(0.4) * 4, r: 0.4, h: 3 }];
    const goal = { ...shot, yaw: 0.8 };
    expect(sidestep(goal, [hero], floor, post)).toBe(0.8);
    expect(sidestep(goal, [hero], floor, post, shot)).toBeLessThan(0.3);
  });

  it('sees over everything from high above', () => {
    expect(sidestep({ ...shot, pitch: 0.8 }, [hero], floor, [{ x: 0, z: 4, r: 1, h: 3 }])).toBe(0);
  });
});

describe('what a scene sounds like', () => {
  it('uses only sounds there are', () => {
    expect(FOLEY.filter((n) => !library.fx[n])).toEqual([]);
  });

  it('hears cloth when an arm moves briskly, and not when it hangs', () => {
    const arm = { r: [0, 0, 0] };
    const cloth = new Cloth({ ix: { armL: 0 }, bones: [arm] });
    const heard = [];
    const play = audio.play;
    audio.play = (n) => heard.push(n);
    for (let i = 0; i < 60; i++) cloth.tick(1 / 60, true);
    expect(heard).toEqual([]);
    for (let i = 0; i < 6; i++) {
      arm.r[0] -= 0.3;
      cloth.tick(1 / 60, true);
    }
    audio.play = play;
    expect(heard).toEqual(['cloth']);
  });
});
