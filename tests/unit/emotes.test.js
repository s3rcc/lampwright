// Emotes and emoji: what a save may hold, and that every one of them can be shown.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { G } from '../../src/core/state.js';
import { audio } from '../../src/core/audio.js';
import { emit } from '../../src/core/events.js';
import { sector } from '../../src/core/utils.js';
import { EMOTE_CLIPS } from '../../src/models/emotes.js';
import {
  EMOJI,
  EMOTES,
  WHEEL,
  express,
  placed,
  showEmoji,
  signOf,
  startEmote,
  updateEmote,
  wheelOf,
} from '../../src/game/emotes.js';

const hero = (more) => ({ act: null, dashT: 0, dead: false, captor: null, locked: 0, yaw: 0, x: 0, z: 0, ...more });

beforeEach(() => {
  vi.spyOn(audio, 'play').mockImplementation(() => {});
  G.net = { emoji: vi.fn() };
  G.real = 10;
  G.cutscene = null;
});

describe('the set', () => {
  it('has nine emotes and nine emoji, and no id twice', () => {
    expect(Object.keys(EMOTES)).toHaveLength(9);
    expect(Object.keys(EMOJI)).toHaveLength(9);
    expect(new Set([...Object.keys(EMOTES), ...Object.keys(EMOJI)]).size).toBe(18);
  });

  it('has a pose for every emote and a flat picture of each, the same in both packs', () => {
    const assets = join(import.meta.dirname, '../../src/assets');
    expect(Object.keys(EMOTE_CLIPS).sort()).toEqual(Object.keys(EMOTES).sort());
    for (const { icon } of [...Object.values(EMOTES), ...Object.values(EMOJI)]) {
      expect(existsSync(join(assets, 'icons', `${icon}.webp`)), icon).toBe(true);
      expect(existsSync(join(assets, 'print/icons', `${icon}.webp`)), `${icon} is not cut in wood`).toBe(false);
    }
  });
});

describe('the wheel', () => {
  it('is the first one until something was chosen', () => {
    for (const saved of [undefined, null, [], 'wave']) expect(wheelOf(saved)).toEqual(WHEEL);
    expect(WHEEL.every(signOf)).toBe(true);
  });

  it('believes no nonsense from a save, and nothing twice', () => {
    expect(wheelOf(['bow', 'bow', 'toString', 7, null, 'cool'])).toEqual([
      'bow',
      null,
      null,
      null,
      null,
      'cool',
      null,
      null,
    ]);
  });

  it('puts one in a place, changes two that are there, and empties a place', () => {
    const before = ['wave', 'grin', null];
    expect(placed(before, 0, 'bow')).toEqual(['bow', 'grin', null]);
    expect(placed(before, 0, 'grin')).toEqual(['grin', 'wave', null]);
    expect(placed(before, 2, 'wave')).toEqual([null, 'grin', 'wave']);
    expect(placed(before, 1, null)).toEqual(['wave', null, null]);
    expect(before).toEqual(['wave', 'grin', null]);
  });

  it('knows where a hand points', () => {
    const at = (x, y) => sector(x, y, 8);
    expect([at(0, -1), at(1, -1), at(1, 0), at(0, 1), at(-1, 0), at(-1, -1), at(-0.1, -1)]).toEqual([
      0, 1, 2, 4, 6, 7, 0,
    ]);
  });
});

describe('acting it out', () => {
  it('ends when its time is over, and a dance goes on', () => {
    const p = hero();
    expect(startEmote(p, 'wave')).toBe(true);
    updateEmote(p, 1, false);
    expect(p.emote.id).toBe('wave');
    updateEmote(p, 5, false);
    expect(p.emote).toBe(null);
    startEmote(p, 'jig');
    updateEmote(p, 60, false);
    expect(p.emote.id).toBe('jig');
  });

  it('gives way to everything a hero does or suffers', () => {
    for (const more of [{ act: {} }, { dashT: 0.1 }, { captor: {} }, { dead: true }]) {
      const p = hero();
      startEmote(p, 'sit');
      Object.assign(p, more);
      updateEmote(p, 0.01, false);
      expect(p.emote, Object.keys(more)[0]).toBe(null);
      expect(startEmote(p, 'sit')).toBe(false);
    }
    const p = hero();
    startEmote(p, 'sit');
    updateEmote(p, 0.01, true);
    expect(p.emote).toBe(null);
    startEmote(p, 'sit');
    emit('playerHurt', p, null);
    expect(p.emote).toBe(null);
  });
});

describe('a picture over the head', () => {
  it('is told to friends, but not too often', () => {
    const p = hero();
    expect(express(p, 'love')).toBe(true);
    expect(p.emoji).toEqual({ id: 'love', at: 10 });
    expect(express(p, 'rage')).toBe(false);
    expect(G.net.emoji.mock.calls).toEqual([['love']]);
    G.real = 10.6;
    expect(express(p, 'rage')).toBe(true);
  });

  it('takes nothing unknown from a friend', () => {
    const f = hero();
    for (const id of ['wave', 'constructor', undefined, {}, 3]) expect(showEmoji(f, id)).toBe(false);
    expect(f.emoji).toBeUndefined();
  });
});
