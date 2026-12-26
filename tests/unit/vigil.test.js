import { describe, expect, it } from 'vitest';
import { REALM_ORDER } from '../../src/constants/rooms.js';
import '../../src/game/content.js';
import { DIFF } from '../../src/game/rules.js';
import { noteNight } from '../../src/game/run/vigil.js';
import {
  BITE,
  BURN,
  FULL,
  GRACE,
  REACH,
  WAVE,
  bitesBetween,
  burnt,
  fed,
  oilIn,
  quartersLost,
  reachOf,
  strayedFor,
} from '../../src/game/run/vigil-light.js';
import { isDue, planWatch } from '../../src/game/run/watch.js';
import { worth } from '../../src/game/run/waves.js';
import { THEMES } from '../../src/world/themes.js';

describe('the lamp', () => {
  it('shines as far as it has oil, and never goes out', () => {
    expect(reachOf(FULL)).toBe(REACH[1]);
    expect(reachOf(0)).toBe(REACH[0]);
    expect(reachOf(50)).toBeGreaterThan(reachOf(49));
    expect(burnt(0.1, 1, 1, 60)).toBe(0);
  });

  it('drinks more in every watch and on harder nights', () => {
    const left = BURN.map((_, i) => burnt(FULL, i + 1, 1, 10));
    expect(left[0]).toBeGreaterThan(left[1]);
    expect(left[1]).toBeGreaterThan(left[2]);
    const nights = ['easy', 'med', 'hard', 'hell'].map((id) => DIFF[id].burn);
    expect(nights).toEqual([...nights].sort((a, b) => a - b));
  });

  it('holds no more than it can', () => expect(fed(90, 40)).toBe(FULL));
});

describe('the oil of a wave', () => {
  it('is the same however many foes share it, and a crowned one has more', () => {
    const wave = [{ id: 'hound', elite: true }, { id: 'hound' }, { id: 'hound' }];
    const all = wave.reduce((n, f) => n + worth(f), 0);
    const shares = wave.map((f) => oilIn(worth(f), all));
    expect(shares.reduce((a, b) => a + b)).toBeCloseTo(WAVE);
    expect(shares[0]).toBeGreaterThan(shares[1]);
  });

  it('comes from a guardian a quarter at a time', () => {
    expect([1000, 751, 750, 500, 249, 0].map((hp) => quartersLost(hp, 1000))).toEqual([0, 0, 1, 2, 3, 4]);
  });
});

describe('somebody in the dark', () => {
  const stay = (seconds, fps) => {
    let t = 0;
    let bites = 0;
    for (let i = 0; i < seconds * fps; i++) {
      const next = strayedFor(t, true, 1 / fps);
      bites += bitesBetween(t, next);
      t = next;
    }
    return bites;
  };

  it('has a moment before it bites', () => {
    expect(stay(GRACE - 0.1, 60)).toBe(0);
    expect(stay(GRACE + 0.1, 60)).toBe(1);
  });

  it('is bitten as often however fast the display is', () => {
    const life = (stay(GRACE + 10.1, 30) - 1) * BITE.life;
    expect(stay(GRACE + 10.1, 30)).toBe(stay(GRACE + 10.1, 144));
    expect(life / 10).toBeCloseTo(4);
  });

  it('catches their breath in the light', () => {
    expect(strayedFor(30, false, 0.1)).toBeLessThan(GRACE);
    expect(strayedFor(0.1, false, 1)).toBe(0);
  });
});

describe('a watch', () => {
  it('has five waves in every realm, for one hero and for four', () => {
    for (const realm of REALM_ORDER) {
      const [theme] = Object.keys(THEMES[realm]);
      for (const heads of [1, 4]) {
        for (let i = 0; i < 20; i++) {
          expect(planWatch({ realm, theme, vows: {}, diff: 'med', heads })).toHaveLength(5);
        }
      }
    }
  });

  it('sends the next wave when few are left, or when the last one takes too long', () => {
    expect(isDue(2, 6, 1)).toBe(true);
    expect(isDue(3, 6, 1)).toBe(false);
    expect(isDue(3, 6, 31)).toBe(true);
  });

  it('never lets more in than the place can hold', () => expect(isDue(14, 6, 60)).toBe(false));
});

describe('the book of nights', () => {
  const book = () => ({ runs: 0, best: {}, clears: {}, times: {} });

  it('keeps the shortest night that saw the morning', () => {
    const b = book();
    expect(noteNight(b, { night: 'med', kept: 3, won: true, time: 700 })).toBe(true);
    expect(noteNight(b, { night: 'med', kept: 3, won: true, time: 800 })).toBe(false);
    expect(b).toMatchObject({ clears: { med: 2 }, times: { med: 700 }, best: { med: 3 } });
  });

  it('remembers how far a lost one came', () => {
    const b = book();
    noteNight(b, { night: 'hard', kept: 2, won: false, time: 300 });
    noteNight(b, { night: 'hard', kept: 1, won: false, time: 100 });
    expect(b).toMatchObject({ best: { hard: 2 }, times: {}, clears: {} });
  });
});
