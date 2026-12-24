// A small stand-in for Supabase, to look at accounts and boards without a real project. Everything is forgotten when it
// stops.   node tests/standin.mjs [ms each answer takes]   then open http://localhost:5301/?debug
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { randomUUID } from 'node:crypto';

const PORT = 5301;
const SLOW = +(process.argv[2] || 60);
process.env.VITE_SUPABASE_URL = `http://localhost:${PORT}`;
process.env.VITE_SUPABASE_KEY = 'stand-in';
process.env.VITE_SIGN_IN = process.env.VITE_SIGN_IN || 'name,guest,google,discord';
const { build } = await import('vite');
const dir = mkdtempSync(join(tmpdir(), 'lamp-standin-'));
await build({ build: { outDir: dir, emptyOutDir: true }, logLevel: 'error' });

const users = new Map(); // id -> { id, email, password, name, guest, save, rev }
const scores = [];
let stale = 0; // tokens made before this moment are refused
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = (u) =>
  `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: u.id, exp: (Date.now() / 1000 + 3600) | 0, made: Date.now(), role: 'authenticated' })}.c2ln`;
const shown = (u) => ({
  id: u.id,
  aud: 'authenticated',
  role: 'authenticated',
  email: u.email || '',
  is_anonymous: u.guest,
  app_metadata: { providers: u.guest ? [] : ['email'] },
  user_metadata: {},
  identities: [],
  created_at: new Date().toISOString(),
});
const session = (u) => ({
  access_token: token(u),
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: (Date.now() / 1000 + 3600) | 0,
  refresh_token: u.id,
  user: shown(u),
});
const who = (q) => {
  try {
    const t = JSON.parse(Buffer.from(q.headers.authorization.split('.')[1], 'base64url'));
    return t.made > stale ? users.get(t.sub) : null;
  } catch {
    return null;
  }
};
const make = (o) => {
  const u = { id: randomUUID(), rev: 0, save: null, ...o };
  u.name = 'Lamp ' + u.id.slice(0, 5).toUpperCase();
  users.set(u.id, u);
  return u;
};

const no = (code, msg) => [code, { code, msg, message: msg, error_description: msg }];
const AUTH = {
  signup: (b) => {
    if (!b.email) return [200, session(make({ guest: true }))];
    if ([...users.values()].some((u) => u.email === b.email)) return no(422, 'User already registered');
    return [200, session(make({ email: b.email, password: b.password, guest: false }))];
  },
  token: (b, q, url) => {
    const u = url.searchParams.get('grant_type') === 'refresh_token' ? users.get(b.refresh_token) : null;
    const v = u || [...users.values()].find((x) => x.email && x.email === b.email && x.password === b.password);
    return v ? [200, session(v)] : no(400, 'Invalid login credentials');
  },
  user: (b, q) => {
    const u = who(q);
    if (!u) return no(401, 'no user');
    if (b?.email && [...users.values()].some((x) => x !== u && x.email === b.email)) {
      return no(422, 'User already registered');
    }
    if (b?.email) Object.assign(u, { email: b.email, guest: false });
    if (b?.password) u.password = b.password;
    return [200, shown(u)];
  },
  logout: () => [204, null],
};
const RPC = {
  hello: (b, u) => ({ name: u.name }),
  set_name: (b, u) => {
    if (b.p_name.trim().length < 2) return { ok: false, why: 'bad' };
    u.name = b.p_name.trim();
    return { ok: true, name: u.name };
  },
  load_save: (b, u) => u.save && { data: u.save, rev: u.rev, at: u.at },
  put_save: (b, u) => {
    if (!b.p_force && u.rev !== b.p_base) return { ok: false, why: 'newer' };
    Object.assign(u, { save: b.p_data, rev: u.rev + 1, at: new Date().toISOString() });
    return { ok: true, rev: u.rev };
  },
  put_score: (b, u) => {
    scores.push({ board: b.p_board, coop: b.p_coop, value: b.p_value, hero: b.p_hero, id: u.id });
    return true;
  },
  top_scores: (b, u) => ({
    top: scores
      .filter((s) => s.board === b.p_board && s.coop === b.p_coop)
      .map((s) => ({ name: users.get(s.id)?.name, value: s.value, hero: s.hero, me: s.id === u.id })),
    mine: null,
  }),
  delete_me: (b, u) => users.delete(u.id),
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer(async (q, r) => {
  const url = new URL(q.url, 'http://localhost');
  const say = (code, o) => {
    r.writeHead(code, { 'content-type': 'application/json' });
    r.end(o === null && code === 204 ? '' : JSON.stringify(o));
  };
  let body = '';
  for await (const c of q) body += c;
  // for tests: /test/down makes every answer to this browser fail, /test/up ends that. /test/age is for a server that
  // counts seconds. /test/stale: every sign-in so far has run out, as for a device whose clock is slow. /test/forget:
  // nobody has an account any more
  if (url.pathname.startsWith('/test/')) {
    const what = url.pathname.slice(6);
    if (what === 'up' || what === 'down') r.setHeader('set-cookie', `down=${+(what === 'down')}; path=/`);
    if (what === 'stale') stale = Date.now();
    if (what === 'forget') users.clear();
    say(200, {});
    return;
  }
  const api = /^\/(auth\/v1|rest\/v1\/rpc)\/(\w+)/.exec(url.pathname);
  if (api) {
    await wait(SLOW);
    if (/down=1/.test(q.headers.cookie)) {
      r.destroy();
      return;
    }
    const b = body ? JSON.parse(body) : null;
    if (api[1] === 'auth/v1') {
      say(...(AUTH[api[2]]?.(b, q, url) || no(404, 'no such way')));
      return;
    }
    const u = who(q);
    if (u) say(200, RPC[api[2]](b, u) ?? null);
    else say(401, { message: 'no user' });
    return;
  }
  const f = join(dir, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
  if (!f.startsWith(dir) || !existsSync(f)) {
    r.writeHead(404).end();
    return;
  }
  r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream' });
  r.end(readFileSync(f));
});
server.on('upgrade', (q, s) => s.on('error', () => {})); // rooms: rings and rings, nobody answers
server.listen(PORT, '127.0.0.1', () => console.log(`stand-in at http://localhost:${PORT}/?debug`));
const end = () => {
  rmSync(dir, { recursive: true, force: true });
  process.exit(0);
};
process.on('SIGINT', end);
process.on('SIGTERM', end);
