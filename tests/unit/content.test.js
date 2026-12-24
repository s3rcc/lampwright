// Content is data, so its mistakes can be found without playing: a missing number, an unknown name, a broken link.
import { describe, expect, it } from 'vitest';
import '../../src/game/foes/ordinary.js';
import '../../src/game/foes/tricksters.js';
import '../../src/game/foes/snatchers.js';
import { DEF } from '../../src/game/foes/registry.js';
import { HEROES } from '../../src/game/heroes.js';
import { BOONS, STARS } from '../../src/game/boons.js';
import { THEMES } from '../../src/world/themes.js';
import { FOES } from '../../src/models/foes.js';
import '../../src/models/foes2.js';
import '../../src/models/snatchers.js';

const foes = Object.entries(DEF).filter(([, d]) => d.rank);

describe('foes', () => {
  it.each(foes)('%s can be spawned', (id, d) => {
    for (const k of ['hp', 'dmg', 'sp', 'r', 'h', 'cost', 'mass']) expect(d[k], k).toBeTypeOf('number');
    expect(d.name).toBeTypeOf('string');
    expect(FOES[d.model || id], 'model').toBeDefined();
  });

  it('every realm has one that seizes a hero, and none of them comes for a hero alone', () => {
    const snatchers = foes.filter(([, d]) => d.grip !== undefined);
    expect(snatchers.map(([, d]) => d.realm).sort()).toEqual(['abyss', 'brass', 'wood']);
    for (const [id, d] of snatchers) expect(d.heads, id).toBeGreaterThan(1);
  });

  it('themes only favour foes that exist', () => {
    for (const realm in THEMES)
      for (const theme in THEMES[realm])
        for (const id in THEMES[realm][theme].foes || {}) expect(DEF[id], `${theme}: ${id}`).toBeDefined();
  });
});

describe('heroes', () => {
  it.each(Object.entries(HEROES))('%s has everything the game asks for', (id, h) => {
    expect(h.id).toBe(id);
    expect(h.aspects.map((a) => a.id)).toContain('base');
    expect(Object.keys(h.novas)).toHaveLength(2);
    expect(h.techs).toHaveLength(8);
    for (const slot of ['attack', 'special', 'cast', 'dash', 'omA', 'omS', 'omC'])
      expect(h.sk[slot], slot).toBeDefined();
  });
});

describe('blessings', () => {
  it('each belongs to a star that exists', () => {
    for (const b of Object.values(BOONS)) expect(STARS[b.star], b.id).toBeDefined();
  });
});
