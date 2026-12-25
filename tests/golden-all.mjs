// The whole recording at once, each part in its own browser: npm run test:golden
// Needs the dev server on port 5199. RECORD=1 writes it again.
import { spawn } from 'node:child_process';

const url = process.argv[2] || 'http://localhost:5199/?debug';

const play = (part) =>
  new Promise((done) => {
    let text = '';
    const args = ['tests/cdp.mjs', 'tests/golden.mjs', '--size', '1280x720', '--max', '200', '--url', url];
    const p = spawn(process.execPath, args, { env: { ...process.env, PART: part } });
    for (const s of [p.stdout, p.stderr]) s.on('data', (d) => (text += d));
    p.on('close', (code) => {
      const ok = !code && /"(same|recorded)"/.test(text) && text.includes('page problems: none');
      console.log(ok ? `ok   ${part}` : `BAD  ${part} (exit code ${code})\n${text}`);
      done(ok);
    });
  });

const all = await Promise.all(['rooms', 'modes', 'heroes', 'foes'].map(play));
process.exit(all.every(Boolean) ? 0 : 1);
