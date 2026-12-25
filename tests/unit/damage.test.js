// The rules of a blow, asked directly: no fight, no browser.
import { expect, test } from 'vitest';
import {
  PROC,
  bonusOf,
  critChance,
  critFactor,
  fromBehind,
  heroGuards,
  strengthOf,
  weakened,
  withstand,
  woundOf,
} from '../../src/game/combat/damage.js';
import '../../src/game/content.js';
import { S0 } from '../../src/game/player.js';

const foe = (o) => ({ hp: 50, maxHp: 100, armor: 0, shield: 0, stun: 0, freeze: 0, yaw: Math.PI, x: 0, z: 0, ...o });
const hero = (o) => ({ hp: 50, maxHp: 100, trAdd: 0, addB: 0, critB: 0, yaw: 0, x: 0, z: 0, st: S0(), ...o });

/** an ordinary blow from the front, by a hero without any upgrade */
function blow({ foe: f, hero: h, st, src = 'attack', ...rest } = {}) {
  const who = hero(h);
  Object.assign(who.st, { all: 0, crit: 0, critDmg: 0, backstab: 0, ...st });
  const b = {
    foe: foe(f),
    hero: who,
    st: who.st,
    src,
    proc: PROC.has(src),
    o: {},
    run: null,
    ang: 0,
    away: 4,
    ...rest,
  };
  return { ...b, backstab: fromBehind(b) };
}

test('a plain blow does what it says', () => {
  expect(strengthOf(blow(), 40)).toBe(40);
});

test('bonuses are added up, factors multiply', () => {
  const b = blow({ st: { all: 0.2, attack: 0.3 }, foe: { mark: 1, vuln: 1 } });
  expect(bonusOf(b)).toBeCloseTo(0.5);
  expect(strengthOf(b, 100)).toBeCloseTo(100 * 1.5 * 1.2 * 1.3);
});

test('a bonus against burning foes counts only while they burn, and not for second effects', () => {
  const st = { vsBurn: 0.5 };
  expect(bonusOf(blow({ st }))).toBe(0);
  expect(bonusOf(blow({ st, foe: { burn: 3 } }))).toBe(0.5);
  expect(bonusOf(blow({ st, foe: { burn: 3 }, src: 'dot' }))).toBe(0);
});

test('a blow in the back is stronger, except against a boss', () => {
  expect(strengthOf(blow({ foe: { yaw: 0 } }), 100)).toBeCloseTo(120);
  expect(strengthOf(blow({ foe: { yaw: 0, boss: true } }), 100)).toBe(100);
});

test('certain criticals are certain', () => {
  expect(critChance(blow({ st: { crit: 0.1 } }))).toBeCloseTo(0.1);
  expect(critChance(blow({ hero: { sure: 1 } }))).toBeGreaterThanOrEqual(1);
  expect(critChance(blow({ src: 'zone', hero: { sure: 1 } }))).toBe(0);
  expect(critFactor(blow())).toBe(2.5);
});

test('armour takes the blow first, and the foe loses only what is left', () => {
  const b = blow({ foe: { armor: 30 } });
  expect(withstand(b, 20)).toMatchObject({ damage: 20, life: 0, armorBroke: false, set: { armor: 10 } });
  expect(withstand(b, 50)).toMatchObject({ damage: 50, life: 20, armorBroke: true, set: { armor: 0, stun: 0.8 } });
  expect(b.foe.armor).toBe(30); // asking changes nothing
});

test('a guard holds from the front until it has had enough', () => {
  expect(withstand(blow({ foe: { guard: true } }), 100)).toMatchObject({ damage: 15, blocked: true, set: { gb: 100 } });
  expect(withstand(blow({ foe: { guard: true, gb: 100 } }), 100)).toMatchObject({
    guardBroke: true,
    set: { stun: 1.5 },
  });
  expect(withstand(blow({ foe: { guard: true, yaw: 0 } }), 100).blocked).toBe(false);
});

test('a shield takes nine tenths and loses a layer', () => {
  expect(withstand(blow({ foe: { shield: 1 } }), 100)).toMatchObject({ damage: 10, shieldBroke: true });
});

test('a hero always loses at least one life, and armour stops at 60%', () => {
  expect(woundOf(0.1, hero())).toBe(1);
  const tough = hero();
  tough.st.armor = 5;
  expect(woundOf(100, tough)).toBe(40);
  expect(woundOf(100, hero({ aff: { marked: {} } }))).toBe(125);
  const brittle = hero();
  brittle.st.frail = 0.25;
  expect(woundOf(100, brittle)).toBe(125);
});

test('dazzled foes hit softer, and a raised guard holds only what comes from the front', () => {
  expect(weakened(100, { dazzle: 1 }, S0())).toBe(65);
  expect(heroGuards(hero({ guard: 1 }), { x: 0, z: 2 }, false)).toBe(true);
  expect(heroGuards(hero({ guard: 1 }), { x: 0, z: -2 }, false)).toBe(false);
});
