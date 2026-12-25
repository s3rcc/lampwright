import { globSync, readFileSync } from 'node:fs';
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

  it('shows the scenes until a player turns them off, in a save from before them too', async () => {
    await loadSave(migrate);
    expect(G.settings.scenes).toBe(true);
    disk[KEY] = JSON.stringify({ runs: 3, settings: { master: 0.5 } });
    await loadSave(migrate);
    expect(G.settings).toMatchObject({ master: 0.5, scenes: true });
    G.settings.scenes = false;
    store();
    await loadSave(migrate);
    expect(G.settings.scenes).toBe(false);
  });

  it('knows every setting the game asks for: one it does not know is off for everybody and never kept', async () => {
    await loadSave(migrate);
    const asked = new Set();
    for (const f of globSync('src/**/*.js')) {
      const text = readFileSync(f, 'utf8');
      for (const m of text.matchAll(/\bG\.settings\.(\w+)/g)) asked.add(m[1]);
      if (/screens.settings\.js$/.test(f)) for (const m of text.matchAll(/\b(?:tg|sl)\(\s*'(\w+)'/g)) asked.add(m[1]);
    }
    expect(asked.size).toBeGreaterThan(10);
    expect([...asked].filter((k) => !(k in G.settings))).toEqual([]);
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
