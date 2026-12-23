// The real server: two guests, each in a browser of their own, meet in a room and play. Uses the project in .env.
// Makes two guest accounts, turns one into a named one, and deletes them again.  node tests/live.mjs [url]
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2] || 'http://localhost:5199/?debug';
const exe = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(existsSync);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const check = (what, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'BAD ', what, typeof more === 'string' ? more : JSON.stringify(more));
};
const browsers = [];

async function browser(n) {
  const dir = mkdtempSync(join(tmpdir(), 'lamp-'));
  const port = 9400 + ((process.pid + n * 7) % 4999);
  const proc = spawn(
    exe,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${dir}`,
      '--headless=new',
      '--no-first-run',
      '--disable-extensions',
      '--disable-sync',
      '--mute-audio',
      '--window-size=1280,720',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  browsers.push({ proc, dir });
  let t;
  for (let i = 0; i < 60 && !t; i++) {
    t = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })
      .then((r) => r.json())
      .catch(() => wait(150));
  }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pend = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    pend.get(d.id)?.(d);
    pend.delete(d.id);
  };
  const send = (method, params = {}) =>
    new Promise((r) => {
      pend.set(++id, r);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const p = {
    async eval(e) {
      const { result } = await send('Runtime.evaluate', {
        expression: `(async()=>{const g=window.__THREE_GAME_TEST_HOOKS__,G=g?.G,net=g?.net,u=g?.ui;${e}})()`,
        awaitPromise: true,
        returnByValue: true,
      });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
      return result.result.value;
    },
    async until(e, ms = 15000) {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        if (await p.eval(`return !!(${e})`).catch(() => 0)) return true;
        await wait(150);
      }
      return false;
    },
    click: (s) => p.eval(`u.guard=0; document.querySelector(${JSON.stringify(s)}).click()`),
  };
  await send('Page.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Page.navigate', { url });
  if (!(await p.until('window.__THREE_GAME_DIAGNOSTICS__?.state.frame > 5', 25000))) throw new Error('no start');
  return p;
}

const lib = "const c = await import('/src/net/cloud.js'); const sb = await c.client();";
setTimeout(() => {
  console.log('test ran out of time');
  process.exitCode = 2;
  end();
}, 80e3).unref();

async function end() {
  for (const { proc } of browsers) {
    await new Promise((r) =>
      spawn('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' }).on('close', r),
    );
  }
  await wait(500);
  for (const { dir } of browsers) {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 });
    } catch {}
  }
  process.exit(process.exitCode || (bad ? 1 : 0));
}

let P = [];
try {
  P = await Promise.all([browser(0), browser(1)]);
  const [host, guest] = P;
  for (const p of P) {
    await p.click('[data-a=net]');
    await p.click('[data-a=guest]');
  }
  const inside = await Promise.all(P.map((p) => p.until("document.querySelector('[data-a=create]:not([disabled])')")));
  check('two guests are signed in', inside.every(Boolean));
  const seen = await Promise.all(
    P.map((p) =>
      p.eval(`${lib}
        const own = c.cloud.user;
        const read = await sb.from('saves').select('*');
        const caller = await sb.rpc('caller');
        const score = await sb.rpc('put_score', { p_board: 'run_med', p_coop: false, p_value: 5, p_hero: 'maren' });
        const big = await sb.rpc('put_save', { p_base: 0, p_data: { x: 'y'.repeat(70000) } });
        const t0 = performance.now(); await sb.rpc('load_save'); const ms = Math.round(performance.now() - t0);
        const mine = await sb.rpc('load_save');
        return { name: own?.name, table: read.error?.code, caller: caller.error?.code, score: score.data, big: big.data, ms, saved: !!mine.data?.data };`),
    ),
  );
  console.log(JSON.stringify(seen));
  check(
    'tables stay closed to players',
    seen.every((s) => s.table === '42501' && s.caller === '42501'),
  );
  check(
    'an impossible score is refused',
    seen.every((s) => s.score?.ok === false),
  );
  check(
    'a huge save is refused',
    seen.every((s) => s.big?.ok === false),
  );
  check(
    'the save is on the server',
    seen.every((s) => s.saved),
  );
  check(
    'the server answers quickly',
    seen.every((s) => s.ms < 600),
    seen.map((s) => s.ms + ' ms'),
  );
  const open = await host.eval(`${lib}
    const join = (name, config) => new Promise((r) => { const q = sb.channel(name, { config }); const t = setTimeout(() => r('silence'), 6000);
      q.subscribe((s) => { if (s !== 'CLOSED') { clearTimeout(t); sb.removeChannel(q); r(s); } }); });
    return [await join('room:ABCDEF', {}), await join('anything', { private: true })];`);
  check(
    'public and odd channels are refused',
    open.every((s) => s !== 'SUBSCRIBED'),
    open,
  );

  // a guest takes a username, signs out and comes back in by it; nobody else can have it
  const name = 'test_' + Date.now().toString(36);
  const word = crypto.randomUUID();
  const up = await guest.eval(`${lib}
    const id = c.cloud.user.id;
    const r = await c.signUp('${name.toUpperCase()}', '${word}');
    const who = { ...c.cloud.user };
    await c.signOut();
    const wrong = await c.signIn('${name}', 'something else');
    const back = await c.signIn('${name}', '${word}');
    return { r, same: c.cloud.user?.id === id, guest: who.guest, login: who.login, name: who.name, wrong, back };`);
  check('a guest becomes a named account', up.r.in && up.guest === false && up.login === name, up);
  check('and signs in again by username', up.back.in && up.same && !up.wrong.ok);
  const taken = await host.eval(`${lib} return await c.signUp('${name}', '${word}')`);
  check('the name is taken for others', !taken.ok, taken);
  await guest.eval("u.online('room')");

  await host.click('[data-a=create]');
  check('a room opens', await host.until("net.on && G.mode==='hub' && !G.swap"));
  const code = await host.eval("u.online('room'); return document.querySelector('.code b').textContent");
  await host.eval('u.close(true)');
  await guest.eval(`document.querySelector('[name=code]').value='${code}'`);
  await guest.click('[data-form=join] [data-a=send]');
  const both = "net.friends.size===1 && G.mode==='hub' && !G.swap && [...net.friends.values()][0].seen";
  check('they meet by code', (await Promise.all(P.map((p) => p.until(both)))).every(Boolean));
  await host.eval("g.start('med')");
  const run = "G.mode==='run' && net.serial===1 && !G.swap && net.here===1";
  check('and go down together', (await Promise.all(P.map((p) => p.until(run)))).every(Boolean));
} catch (e) {
  bad++;
  console.log('FAILED', e.stack);
}
for (const p of P) {
  const gone = await p
    .eval(`${lib} const r = await c.deleteMe(); return r.ok && !c.cloud.user`)
    .catch((e) => e.message);
  check('the guest account is deleted again', gone === true, String(gone));
}
console.log(bad ? `${bad} BAD` : 'all good');
await end();
