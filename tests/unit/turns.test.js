// What becomes of a hall, and of its music, when its boss gets up a second time.
import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import '../../src/game/content.js';
import lib from '../../src/audio/library.json';
import { music } from '../../src/core/audio.js';
import { RELIT } from '../../src/game/bosses.js';
import { DEF } from '../../src/game/foes/registry.js';
import { PROPS } from '../../src/models/props.js';
import { recast } from '../../src/models/recast.js';
import { TURNS } from '../../src/world/turns.js';

test.each(Object.values(RELIT))('%s changes the hall and the music', (id) => {
  expect(TURNS[DEF[id].hall]).toBeDefined();
  expect(music.names).toContain(id);
});

test('music for second forms ships with both of its layers', () => {
  const songs = Object.entries(lib.songs).filter(([name]) => name.startsWith('relit_'));
  expect(songs).toHaveLength(3);
  for (const [, song] of songs) {
    expect(song.files).toHaveLength(2);
    for (const file of song.files) expect(existsSync(`public/audio/${file}.mp3`), file).toBe(true);
  }
});

test.each(Object.entries(TURNS))(
  '%s paints things that exist, and leaves them standing where they are',
  (name, turn) => {
    const { else: rest, ...known } = turn.cast;
    expect(rest).toBeTypeOf('function');
    for (const id of [...Object.keys(known), ...Object.keys(turn.more || {})]) {
      expect(PROPS[id], id).toBeTypeOf('function');
      const base = PROPS[id]();
      const model = recast(`test ${name} ${id}`, base, known[id] || rest, turn.more?.[id]);
      const n = base.attributes.position.array.length;
      expect(model.attributes.position.array.slice(0, n)).toEqual(base.attributes.position.array);
      expect(Object.keys(model.attributes).sort()).toEqual(Object.keys(base.attributes).sort());
      expect(model.attributes.vcol.array.every(Number.isFinite)).toBe(true);
      expect(Math.max(...model.index.array)).toBeLessThan(model.attributes.position.count);
    }
  },
);
