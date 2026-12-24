// The room's channel after a change of network, with the real library on a make-believe socket.
import { createClient } from '@supabase/supabase-js';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

let reachable;
/** answers what a room needs; one opened without a network, or cut off later, just stays silent */
class Socket {
  static all = [];
  readyState = 0;
  constructor() {
    Socket.all.push(this);
    this.dead = !reachable;
    setTimeout(() => {
      if (this.dead || this.readyState) return;
      this.readyState = 1;
      this.onopen?.({});
    }, 10);
  }
  send(text) {
    if (this.dead) return;
    const [join, ref, topic] = JSON.parse(text);
    const reply = [join, ref, topic, 'phx_reply', { status: 'ok', response: {} }];
    setTimeout(() => this.dead || this.onmessage?.({ data: JSON.stringify(reply) }), 10);
  }
  close() {
    this.readyState = this.dead ? 2 : 3; // a dead one never hears that it was closed
    if (!this.dead) setTimeout(() => this.onclose?.({ code: 1000 }), 0);
  }
}

const sb = createClient('https://p.example', 'key', {
  realtime: { transport: Socket },
  auth: { persistSession: false },
});
const awake = vi.hoisted(() => vi.fn(async () => {}));
vi.mock('../../src/net/cloud.js', () => ({ client: async () => sb, cloud: {}, awake }));
vi.mock('../../src/net/relay.js', () => ({ routes: async () => [] }));

const cut = () => Socket.all.forEach((s) => (s.dead = true));
/** how a try ends: true, or the reason */
const attempt = async (open) => {
  let end = null;
  open.then(
    () => (end = true),
    (e) => (end = e.code || e.message),
  );
  for (let i = 0; i < 200 && end === null; i++) await vi.advanceTimersByTimeAsync(100);
  return end;
};

let link;
beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('location', { search: '' });
  reachable = true;
  link = await import('../../src/net/link.js');
});
afterEach(() => vi.useRealTimers());

it('opens the same room again after the network has changed', async () => {
  expect(await attempt(link.create('Mira', 'ABCDEF'))).toBe(true);
  cut();
  reachable = false;
  expect(await attempt(link.create('Mira', 'ABCDEF'))).toBe('serverSilent');
  reachable = true;
  expect(await attempt(link.create('Mira', 'ABCDEF'))).toBe(true);
});

it('makes sure of the sign-in before it asks for a room', async () => {
  awake.mockRejectedValueOnce(Object.assign(new Error('run out'), { code: 'signedOut' }));
  const lines = Socket.all.length;
  expect(await attempt(link.join('ABCDEF', 'Mira'))).toBe('signedOut');
  expect(Socket.all.length).toBe(lines);
});

it('does not lose a try to a line that died without a word', async () => {
  expect(await attempt(link.create('Mira', 'GHJKLM'))).toBe(true);
  cut();
  expect(await attempt(link.create('Mira', 'GHJKLM'))).toBe(true);
});
