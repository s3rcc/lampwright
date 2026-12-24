// Shared by the tests that need two players: browsers of their own, checks, and the account page.
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const url = process.argv[2] || 'http://localhost:5199/?debug';
const exe = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(existsSync);
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
export const check = (what, ok, more = '') => {
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'BAD ', what, typeof more === 'string' ? more : JSON.stringify(more));
};
const browsers = [];

/** first: a script that runs in the page before the game does */
export async function browser(n, first = '') {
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
    send,
    async shot(name) {
      const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      writeFileSync(`artifacts/shots/${name}.jpg`, Buffer.from(result.data, 'base64'));
    },
    close: () => fetch(`http://127.0.0.1:${port}/json/close/${t.id}`),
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
  if (first) await send('Page.addScriptToEvaluateOnNewDocument', { source: first });
  await send('Page.navigate', { url });
  if (!(await p.until('window.__THREE_GAME_DIAGNOSTICS__?.state.frame > 5', 25000))) throw new Error('no start');
  return p;
}

setTimeout(() => {
  console.log('test ran out of time');
  process.exitCode = 2;
  end();
}, 100e3).unref();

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

/** say how it went and close the browsers */
export async function finish() {
  console.log(bad ? `${bad} BAD` : 'all good');
  await end();
}

/** fills in and sends the form that is open */
export const send = (p, fields) =>
  p.eval(`const f = document.querySelector('.net form');
    for (const [k, v] of Object.entries(${JSON.stringify(fields)})) f.querySelector('[name=' + k + ']').value = v;
    f.querySelector('[data-a=send]').click()`);

/** the account page shows this name */
export const isIn = (p, name) => p.until(`document.querySelector('.net [name=name]')?.value === '${name}'`);

export async function register(p, login, password) {
  await p.eval("u.online('me')");
  await p.until("document.querySelector('.net [data-v=up]')");
  await p.click('.net [data-v=up]');
  await wait(300);
  await send(p, { login, password });
}

/** deletes the account through its own page, so no test leaves one behind */
export async function erase(p) {
  await p.eval('net.quit?.(); u.close(true)').catch(() => 0);
  await wait(800);
  await p.eval("u.online('me')").catch(() => 0);
  await p.until("document.querySelector('.net [data-a=erase]')", 5000);
  for (let i = 0; i < 2; i++) {
    await p.click('.net [data-a=erase]').catch(() => 0);
    await wait(400);
  }
  check('the test account is deleted again', await p.until("document.querySelector('.net [name=login]')", 8000));
}
