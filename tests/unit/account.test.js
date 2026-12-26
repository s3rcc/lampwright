// What is told about a hero when a run is over: honest about oneself, careful with what others send.
import { beforeEach, expect, test, vi } from 'vitest';
import { emit } from '../../src/core/events.js';
import { G } from '../../src/core/state.js';
import { BOONS } from '../../src/game/boons.js';
import '../../src/game/content.js';
import { ACCOUNT, account } from '../../src/game/tally.js';
import { accounts, readAccount } from '../../src/net/coop/account.js';
import { link } from '../../src/net/link.js';
import { receive } from '../../src/net/coop/messages.js';
import { emit as tell, session } from '../../src/net/coop/session.js';
import { LINES, topOf } from '../../src/ui/pages/end.js';

vi.mock('../../src/net/link.js', () => ({ link: { on: false, isHost: true, peers: new Map() }, all() {}, send() {} }));

const gift = Object.keys(BOONS).find((id) => BOONS[id].slot);
const friend = { id: 'f', name: 'Oswin', hid: 'bram', hero: {}, asp: { id: 'base' }, place: 4, kills: 7, dealt: 90 };

beforeEach(() => {
  G.player = { hid: 'maren', aspect: { id: 'base' }, boons: [{ id: gift }] };
  G.run = { downs: 2, assists: 5 };
  G.runStats = { coop: true, dmg: 10.6, kills: 3, taken: 4.4, time: 61.9 };
  session.friends.clear();
  tell('run');
});

test('an account is whole numbers, and every one of them has a line on the page', () => {
  const a = account(G.runStats);
  expect(a).toMatchObject({
    hid: 'maren',
    asp: 'base',
    boons: [gift],
    dealt: 11,
    kills: 3,
    taken: 4,
    time: 61,
    downs: 2,
  });
  for (const k in ACCOUNT) {
    expect(Number.isInteger(a[k]), k).toBe(true);
    expect(LINES[k], k).toBeTruthy();
  }
});

test('it reads back as it was sent', () => {
  const a = account(G.runStats);
  expect(readAccount(JSON.parse(JSON.stringify(a)))).toEqual(a);
});

test('nonsense from another browser does no harm', () => {
  const a = readAccount({ hid: '__proto__', asp: '<b>', boons: ['toString', 3, gift, 'x', 'y', gift], kills: -4, dealt: 'many', taken: 1e99 }); // prettier-ignore
  expect(a).toEqual({ hid: 'maren', asp: 'base', boons: [gift], kills: 0, taken: 1e9 });
});

test('a friend who has not told yet is known from their card, and then by their own word', () => {
  session.friends.set('f', friend);
  session.friends.set('h', { ...friend, id: 'h', place: 0 }); // has been home all the time
  link.on = true;
  emit('runEnded', G.runStats);
  expect(accounts()).toMatchObject([{ id: 'f', name: 'Oswin', kills: 7, dealt: 90 }]);
  receive({ id: 'f' }, { t: 'account', ...account(G.runStats), kills: 8 });
  expect(accounts()).toMatchObject([{ id: 'f', kills: 8, taken: 4 }]);
  tell('run');
  expect(accounts()).toEqual([]);
  link.on = false;
});

test('the crown goes to whoever has the most, and to nobody when all are alike', () => {
  const l = [
    { id: 1, kills: 4, taken: 9 },
    { id: 2, kills: 6 },
    { id: 3, kills: 6 },
  ];
  expect(topOf('kills', l)).toEqual([2, 3]);
  expect(topOf('taken', l)).toEqual([]);
  expect(topOf('kills', l.slice(1))).toEqual([]);
  expect(topOf('kills', l.slice(0, 1))).toEqual([]);
});
