// Two bosses for every hall: each of them complete, and nobody waiting twice before the other has had a turn.
import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import '../../src/game/content.js';
import { BOSSES, CALLS, RELIT, bossInfo, hallOf, parts } from '../../src/game/bosses.js';
import { INTRO, VIEW } from '../../src/game/bosses/intro.js';
import { DEF } from '../../src/game/foes/registry.js';
import { chooseLairs, lairOf, noteLair, whoseTurn } from '../../src/game/run/lairs.js';
import { isRestless } from '../../src/game/run/restless.js';
import { ALL } from '../../src/game/run/spire.js';
import { LAST, TAUNT } from '../../src/game/run/bossfight.js';
import { FOES } from '../../src/models/foes.js';
import { THEMES } from '../../src/world/themes.js';

const HALLS = Object.keys(BOSSES);

test('every hall of the three realms has two bosses, and nobody has two halls', () => {
  expect(HALLS.sort()).toEqual(['wood', 'brass', 'abyss'].flatMap((realm) => Object.keys(THEMES[realm])).sort());
  for (const pair of Object.values(BOSSES)) expect(pair).toHaveLength(2);
  expect(new Set(ALL).size).toBe(18);
  for (const id of ALL) expect(BOSSES[hallOf(id)]).toContain(id);
});

test.each(Object.values(BOSSES).flat())('%s is complete', (id) => {
  const info = bossInfo(id);
  expect(info.name).toBeTruthy();
  expect(info.title).toBeTruthy();
  expect(INTRO[id]).toBeTypeOf('function');
  expect(VIEW[id]).toHaveLength(2);
  expect(LAST[id]).toBeTruthy();
  expect(TAUNT[parts(id)[0]]).toBeTruthy(); // of twins the first one speaks
  for (const part of parts(id)) {
    const def = DEF[part];
    expect(FOES[def.model || part]).toBeDefined();
    expect(def.moves.length).toBeGreaterThan(4);
    expect(new Set(def.moves.map((m) => m.n)).size).toBe(def.moves.length);
    expect(def.moves.some((m) => !m.p)).toBe(true); // something to do from the start
    for (const pack of ['', 'print/']) {
      expect(existsSync(`src/assets/${pack}portraits/bosses/${part}.webp`), `${pack}${part}`).toBe(true);
    }
  }
  for (const foe of CALLS[id] || []) expect(DEF[foe]).toBeDefined();
});

test.each(Object.entries(RELIT))('%s gets up again as %s, complete and harder', (first, id) => {
  const def = DEF[id];
  const old = parts(first).map((part) => DEF[part]); // of twins both are what it was
  expect(ALL).toContain(first);
  expect(ALL).not.toContain(id); // nobody meets it by itself
  expect(def.name).toBeTruthy();
  expect(def.title).toBeTruthy();
  for (const o of old) expect(def.title).not.toBe(o.title);
  expect(def.line).toBeTruthy();
  for (const o of old) expect(def.dmg).toBeGreaterThan(o.dmg);
  expect(VIEW[id]).toHaveLength(2);
  expect(LAST[id]).toBeTruthy();
  expect(FOES[id]).toBeDefined();
  expect(FOES[id]).not.toBe(FOES[first]);
  const known = old.flatMap((o) => o.moves.map((m) => m.n));
  expect(def.moves.filter((m) => !known.includes(m.n)).length).toBeGreaterThan(3);
  expect(new Set(def.moves.map((m) => m.n)).size).toBe(def.moves.length);
  for (const pack of ['', 'print/']) {
    expect(existsSync(`src/assets/${pack}portraits/bosses/${id}.webp`), `${pack}${id}`).toBe(true);
  }
});

test('only who has been beaten before is Restless, and as often as the night says', () => {
  const o = { beaten: { harrow: 1, rootmother: 3 }, odds: 1, seed: 7 };
  expect(isRestless('harrow', o)).toBe(true);
  expect(isRestless('halvard', o)).toBe(false); // never beaten
  expect(isRestless('rootmother', o)).toBe(false); // no second form: stays down for good
  expect(isRestless('harrow', { ...o, odds: 0 })).toBe(false);
  const nights = Array.from({ length: 4000 }, (_, seed) => isRestless('harrow', { ...o, odds: 0.25, seed }));
  const share = nights.filter(Boolean).length / nights.length;
  expect(share).toBeGreaterThan(0.21);
  expect(share).toBeLessThan(0.29);
});

test('somebody new waits as long as there is one, then they take turns', () => {
  const pair = ['vesper', 'ewald'];
  expect(whoseTurn(pair, {})).toBe('vesper');
  expect(whoseTurn(pair, { vesper: 1 }, 'vesper')).toBe('ewald');
  expect(whoseTurn(pair, { vesper: 1 })).toBe('ewald'); // a save from before there were two
  expect(whoseTurn(pair, { ewald: 1 }, 'ewald')).toBe('vesper');
  expect(whoseTurn(pair, { vesper: 1, ewald: 1 }, 'ewald')).toBe('vesper');
  expect(whoseTurn(pair, { vesper: 1, ewald: 1 }, 'vesper')).toBe('ewald');
});

test('a run knows who waits, and the save remembers it', () => {
  const themes = [
    ['briar', 'chapel', 'hollow'],
    ['archive', 'tombs', 'foundry'],
    ['reef', 'trench', 'wreck'],
  ];
  const save = { met: { vesper: 1 } };
  const run = { realm: 0, themes, lairs: chooseLairs(themes, save) };
  expect(run.lairs).toEqual(['ewald', 'ossuar', 'orrhal']);
  expect(lairOf(run)).toBe('ewald');
  noteLair(run, save);
  expect(save).toMatchObject({ lastHall: { wood: 'chapel' }, lastBoss: { chapel: 'ewald' } });
});

test('a run saved before there were two, or one that names a stranger, gets the first', () => {
  const themes = [['briar', 'chapel']];
  expect(lairOf({ realm: 0, themes })).toBe('vesper');
  expect(lairOf({ realm: 0, themes, lairs: ['orrhal'] })).toBe('vesper');
});
