// The way to a friend whose network allows no direct line: the pass from the server, and what the game does with it.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
vi.mock('../../src/net/cloud.js', () => ({ client: async () => ({ functions: { invoke } }) }));

const HOUR = 3600;
const CLOUDFLARE = [
  { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.cloudflare.com:443'] },
  {
    urls: [
      'turn:turn.cloudflare.com:3478?transport=udp',
      'turn:turn.cloudflare.com:3478?transport=tcp',
      'turns:turn.cloudflare.com:5349?transport=tcp',
      'turn:turn.cloudflare.com:443?transport=udp',
      'turn:turn.cloudflare.com:80?transport=tcp',
      'turns:turn.cloudflare.com:443?transport=tcp',
    ],
    username: 'u',
    credential: 'c',
  },
];
const TWO = {
  urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turns:turn.cloudflare.com:443?transport=tcp'],
  username: 'u',
  credential: 'c',
};

describe('the game', () => {
  let relay;
  beforeEach(async () => {
    vi.resetModules();
    vi.useFakeTimers();
    invoke.mockReset();
    relay = await import('../../src/net/relay.js');
  });

  it('takes the quickest way to the relay and the one that passes nearly everywhere', () => {
    expect(relay.pickRelay(CLOUDFLARE)).toEqual([TWO]);
    expect(relay.pickRelay([{ urls: 'turn:one.example', username: 'u', credential: 'c' }])[0].urls).toEqual([
      'turn:one.example',
    ]);
  });

  it('finds no relay in an answer without one', () => {
    for (const odd of [
      undefined,
      null,
      {},
      [],
      [CLOUDFLARE[0]],
      [{ urls: ['https://x'], username: 'u', credential: 'c' }],
    ])
      expect(relay.pickRelay(odd)).toEqual([]);
  });

  it('keeps a pass while it is good for a while, then gets a new one', async () => {
    invoke.mockResolvedValue({ data: { iceServers: CLOUDFLARE, lasts: 12 * HOUR } });
    expect((await relay.routes())[1]).toEqual(TWO);
    vi.advanceTimersByTime(5 * HOUR * 1000);
    await relay.routes();
    expect(invoke).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2 * HOUR * 1000);
    await relay.routes();
    expect(invoke).toHaveBeenCalledTimes(2);
  });

  it('opens rooms without a relay when the server has none', async () => {
    invoke.mockResolvedValue({ data: null, error: new Error('404') });
    const ways = await relay.routes();
    expect(ways).toHaveLength(1);
    expect(ways[0].urls[0]).toMatch(/^stun:/);
  });

  it('does not wait long for the server, and uses a late answer the next time', async () => {
    let reply;
    invoke.mockReturnValue(new Promise((yes) => (reply = yes)));
    const first = relay.routes();
    await vi.advanceTimersByTimeAsync(4000);
    expect(await first).toHaveLength(1);
    reply({ data: { iceServers: CLOUDFLARE, lasts: 12 * HOUR } });
    await vi.advanceTimersByTimeAsync(0);
    expect(await relay.routes()).toHaveLength(2);
    expect(invoke).toHaveBeenCalledTimes(1);
  });
});

describe('the server', () => {
  let answer;
  let asked;
  let secrets;
  beforeEach(async () => {
    vi.resetModules();
    vi.useRealTimers();
    asked = [];
    secrets = { SUPABASE_URL: 'https://p.example', TURN_KEY_ID: 'id', TURN_KEY_API_TOKEN: 'hidden' };
    vi.stubGlobal('Deno', { env: { get: (k) => secrets[k] }, serve: (fn) => (answer = fn) });
    vi.stubGlobal('fetch', async (url, o) => {
      asked.push(url);
      if (url.includes('/auth/'))
        return new Response('{}', { status: o.headers.Authorization === 'Bearer me' ? 200 : 401 });
      expect(o.headers.Authorization).toBe('Bearer hidden');
      return Response.json({ iceServers: CLOUDFLARE }, { status: 201 });
    });
    await import('../../supabase/functions/relay/index.js');
  });
  const ask = (token, method = 'POST') =>
    answer(new Request('https://p.example/functions/v1/relay', { method, headers: { Authorization: token } }));

  it('gives a player a pass, and never the key', async () => {
    const r = await ask('Bearer me');
    const text = await r.text();
    expect(r.status).toBe(200);
    expect(JSON.parse(text)).toEqual({ iceServers: CLOUDFLARE, lasts: 12 * HOUR });
    expect(text).not.toContain('hidden');
  });

  it('gives nobody else one, and does not trouble the relay for them', async () => {
    expect((await ask('Bearer stranger')).status).toBe(401);
    expect((await ask('Bearer me', 'GET')).status).toBe(405);
    expect(asked.some((url) => url.includes('cloudflare'))).toBe(false);
  });

  it('says so when no key is set, and lets a page ask first', async () => {
    expect((await ask('', 'OPTIONS')).status).toBe(204);
    delete secrets.TURN_KEY_API_TOKEN;
    expect((await ask('Bearer me')).status).toBe(503);
  });
});
