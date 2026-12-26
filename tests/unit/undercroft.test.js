import { describe, expect, it } from 'vitest';
import { SIGNS, sizeOf } from '../../src/game/run/ferry-sums.js';
import { DEF } from '../../src/game/foes/registry.js';
import '../../src/game/content.js';
import { PROPS } from '../../src/models/props.js';
import { rng } from '../../src/core/utils.js';
import { UP, besides, isStraight, squared, winding } from '../../src/world/river.js';
import { raiseWalls, torchlight } from '../../src/world/rock.js';
import { generate } from '../../src/world/mapgen.js';
import { THEMES } from '../../src/world/themes.js';

const KINDS = ['caverns', 'catacombs', 'cells'];
const planOf = (theme, seed, size = sizeOf(1, 1)) =>
  generate({ realm: 'under', theme, kind: 'river', seed, doors: 2, level: 6, size });
const dice = (seed) => {
  const r = rng(seed);
  return { R: (a, b) => a + r() * (b - a), has: (k) => r() < k };
};

describe('the course', () => {
  it('goes on for a metre a point and bends no more than the ferry can', () => {
    for (const path of [winding(dice(3), 80), squared(dice(3), 80, [20, 50])]) {
      expect(path).toHaveLength(81);
      for (let i = 1; i < path.length; i++) {
        expect(Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z)).toBeCloseTo(1);
        expect(Math.abs(path[i].a - path[i - 1].a)).toBeLessThan(0.131);
      }
    }
  });
  it('that was dug runs along the grid between its corners, and always on', () => {
    const path = squared(dice(5), 80, [20, 50]);
    for (const s of [0, 10, 35, 70]) expect(isStraight(path[s]), s).toBe(true);
    expect(isStraight(path[20])).toBe(false);
    for (const q of path) expect(Math.cos(q.a - UP)).toBeGreaterThan(0.7);
  });
});

describe('the Undercroft', () => {
  it('is another map for every seed, and the same for the same one', () => {
    for (const theme of KINDS) {
      const [a, again, b] = [planOf(theme, 11), planOf(theme, 11), planOf(theme, 12)];
      expect(again.obs.length).toBe(a.obs.length);
      expect(again.river.path).toEqual(a.river.path);
      expect(b.river.path).not.toEqual(a.river.path);
    }
  });
  it('is larger for more heroes', () => {
    for (const theme of KINDS) {
      const floor = (heads) => [21, 22, 23].reduce((n, s) => n + planOf(theme, s, sizeOf(2, heads)).cells.length, 0);
      expect(floor(4)).toBeGreaterThan(floor(1) * 1.4);
    }
  });
  it('has fewer torches where it is gloomy', () => {
    const lit = (sign) => planOf('cells', 31, { ...sizeOf(1, 1), dim: sizeOf(1, 1, sign).dim }).torches.length;
    expect(lit(SIGNS.gloom)).toBeLessThan(lit(SIGNS.still) / 2);
  });
  it('lets no shot through its rock', () => {
    const p = planOf('cells', 41);
    const e = p.edge.find((q) => q.back > 0.6);
    expect(p.rock).toBe(true);
    expect(p.shotStop(e.x + e.nx, e.z + e.nz, 0.1, 0)).toBe(true);
  });
  it('knows its props and its foes', () => {
    for (const [name, t] of Object.entries(THEMES.under)) {
      const all = [...t.tall, ...t.low, ...t.small, ...t.wall, ...t.col, t.jar, t.mark];
      for (const id of all) expect(PROPS[id], `${name}: ${id}`).toBeDefined();
      for (const [realm, theme] of t.haunts) {
        expect(THEMES[realm][theme], `${name}: ${realm} ${theme}`).toBeDefined();
        expect(Object.values(DEF).some((d) => d.realm === realm && d.rank)).toBe(true);
      }
    }
  });
});

describe('the walls', () => {
  const look = { cliff: [0x505050, 0], stone: [0x606060, 0], fog: 0, lamp: 0xffa040 };
  it('never hide a floor behind them', () => {
    for (const theme of KINDS) {
      const p = planOf(theme, 51);
      const { position } = raiseWalls(p, look, theme !== 'caverns');
      let hidden = 0;
      for (let i = 0; i < position.length; i += 3) {
        const [x, y, z] = position.slice(i, i + 3);
        if (y < 1.6) continue;
        // the ground that this corner covers, seen from the camera
        const d = (y / 1.31) * Math.SQRT1_2;
        if (p.sdf(x - d, z - d) < -1) hidden++;
      }
      expect(hidden / (position.length / 3), theme).toBeLessThan(0.02);
    }
  });
  it('are brightest at a torch', () => {
    const torches = [{ x: 0, z: 0, nx: 0, nz: -1 }];
    expect(torchlight(torches, 0, 1)).toBeGreaterThan(torchlight(torches, 0, 4));
    expect(torchlight(torches, 0, 20)).toBe(0);
  });
  it('leave the water free', () => {
    const p = planOf('caverns', 61);
    for (const e of p.edge) expect(besides(p.river.path, e.x, e.z).d).toBeGreaterThan(2.9);
  });
});
