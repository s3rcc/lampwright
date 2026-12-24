import { beforeEach, describe, expect, it } from 'vitest';
import { G } from '../../src/core/state.js';
import { loadSave, pack, store, unpack, useKeeper } from '../../src/core/save.js';
import { migrate } from '../../src/game/heroes.js';

const KEY = 'lampwright.save.v1';
let disk;

beforeEach(() => {
  disk = {};
  useKeeper({
    read: (k) => disk[k] ?? null,
    write: (k, t) => void (disk[k] = t),
    remove: (k) => void delete disk[k],
  });
});

describe('the save', () => {
  it('starts fresh, and comes back as it was stored', async () => {
    await loadSave(migrate);
    expect(G.save.ash).toBe(0);
    G.save.ash = 77;
    store();
    await loadSave(migrate);
    expect(G.save.ash).toBe(77);
  });

  it('falls back to the spare copy when it is damaged', async () => {
    await loadSave(migrate);
    G.save.ash = 5;
    store();
    await loadSave(migrate); // a good save was opened: now there is a spare
    disk[KEY] = disk[KEY].slice(0, 40);
    await loadSave(migrate);
    expect(G.save.ash).toBe(5);
  });

  it('refuses a file that is no save, and keeps the one it has', async () => {
    await loadSave(migrate);
    G.save.ash = 9;
    expect(unpack('{"hello":1}')).toBe(false);
    expect(unpack('nonsense')).toBe(false);
    expect(G.save.ash).toBe(9);
    expect(unpack(pack())).toBe(true);
  });

  it('turns weapons of an old save into heroes', async () => {
    disk[KEY] = JSON.stringify({
      runs: 3,
      weapon: 'cleaver',
      unlockedWeapons: ['staff', 'cleaver'],
      unlockedForms: ['cleaver_red'],
    });
    await loadSave(migrate);
    expect(G.save.hero).toBe('bram');
    expect(G.save.awake).toContain('bram');
    expect(G.save.heroes.bram.aspects).toContain('red');
  });
});
