// Runs the production build in the installed Edge or Chrome over the DevTools protocol. No dependencies.
// node tests/cdp.mjs <scenario> [--url http://localhost:5198/?debug] [--size 1920x1080] [--mobile] [--iphone] [--headed]
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const arg = (n, d) => {
  const i = process.argv.indexOf('--' + n);
  return i < 0
    ? d
    : process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined
      ? true
      : process.argv[i + 1];
};

const [W, H] = arg('size', '1920x1080').split('x').map(Number);
const url = arg('url', 'http://localhost:5198/?debug');
const mobile = !!arg('mobile', false);
const out = 'artifacts/shots' + (mobile ? (H > W ? '/portrait' : '/mobile') : '');
mkdirSync(out, { recursive: true });

const exe = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(existsSync);

const dir = mkdtempSync(join(tmpdir(), 'lamp-'));
const port = 9400 + (process.pid % 4999);

const proc = spawn(
  exe,
  [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${dir}`,
    ...(arg('headed', false) ? [] : ['--headless=new']),
    '--no-first-run',
    '--disable-extensions',
    '--disable-sync',
    '--disable-features=msImplicitSignin',
    '--mute-audio',
    '--hide-scrollbars',
    '--force-high-performance-gpu',
    `--window-size=${W},${H}`,
    'about:blank',
  ].filter((a) => arg('dgpu', false) || !a.includes('high-performance')),
  { stdio: 'ignore' },
);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let list;

for (let i = 0; i < 60; i++) {
  try {
    list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    if (list.some((t) => t.type === 'page')) break;
  } catch {}
  await wait(150);
}

const ws = new WebSocket(list.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map();
const problems = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id) {
    pend.get(d.id)?.(d);
    pend.delete(d.id);
  } else if (d.method === 'Runtime.exceptionThrown') {
    problems.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  } else if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) {
    problems.push(
      d.params.type +
        ' ' +
        d.params.args
          .map((a) => a.value || a.description)
          .join(' ')
          .slice(0, 400),
    );
  } else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') {
    problems.push('log ' + d.params.entry.text + ' ' + (d.params.entry.url || ''));
  }
};

const send = (method, params = {}) =>
  new Promise((r) => {
    const n = ++id;
    pend.set(n, r);
    ws.send(JSON.stringify({ id: n, method, params }));
  });

// tests about other things do not sit through the scenes a run begins and ends with. SCENES=1 leaves them on
const scenes = process.env.SCENES
  ? ''
  : 'const g = window.__THREE_GAME_TEST_HOOKS__; if (g) g.G.settings.scenes = false;';

const page = {
  W,
  H,
  mobile,
  wait,
  problems,
  send,

  async eval(e) {
    const r = await send('Runtime.evaluate', {
      expression: `(async()=>{${e}})()`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.result?.exceptionDetails) {
      throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    }
    return r.result?.result?.value;
  },

  async shot(name) {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.result.data, 'base64'));
  },

  async key(code, down) {
    await send('Input.dispatchKeyEvent', {
      type: down ? 'keyDown' : 'keyUp',
      code,
      key: code.replace('Key', '').toLowerCase(),
    });
  },

  async mouse(type, x, y, button = 'left') {
    await send('Input.dispatchMouseEvent', { type, x, y, button, clickCount: 1 });
  },
  async touch(type, pts) {
    await send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  },

  async goto(u) {
    await send('Page.navigate', { url: u });
    await page.ready();
  },

  async ready() {
    // a dev server that is asked by several browsers at once needs a while
    for (let i = 0; i < 400; i++) {
      await wait(150);
      try {
        if (await page.eval('return window.__THREE_GAME_DIAGNOSTICS__?.state.frame > 5')) {
          await page.eval(scenes);
          return;
        }
      } catch {}
    }
    throw new Error('game did not start: ' + problems.join('\n'));
  },
};

// a browser must never outlive its test: close it when time is up, even if the page hangs
setTimeout(
  () => {
    console.log('test ran out of time');
    ws.send(JSON.stringify({ id: 1e9, method: 'Browser.close' }));
    spawn('taskkill', ['/PID', String(proc.pid), '/T', '/F'])
      .on('close', () => setTimeout(() => process.exit(2), 800))
      .on('error', () => {
        proc.kill();
        process.exit(2);
      });
  },
  +arg('max', 600) * 1000,
).unref();
let code = 0;

try {
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: W,
    height: H,
    deviceScaleFactor: mobile ? 2 : 1,
    mobile,
  });
  if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  // Safari's name, and no full screen for pages, as on an iPhone. It is still Chrome that draws
  if (arg('iphone', false)) {
    await send('Emulation.setUserAgentOverride', {
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
    });
    await send('Page.addScriptToEvaluateOnNewDocument', {
      source: "Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false })",
    });
  }
  await page.goto(url);
  const res = await (await import(pathToFileURL(process.argv[2]).href)).default(page);
  console.log(JSON.stringify(res, null, 1));
} catch (e) {
  console.log('FAILED', e.stack);
  code = 1;
}

console.log('page problems:', problems.length ? problems.join('\n') : 'none');
// a browser that closes quickly never answers
await Promise.race([send('Browser.close'), wait(1500)]);
await wait(400);
proc.kill();

try {
  rmSync(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 });
} catch {}

process.exit(code);
