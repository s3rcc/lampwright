// One account plays a few chambers, leaves, earns something and closes the page at once. A second browser signs in and
// must find it all, and go on with the run. Deletes the account.  node tests/progress.mjs [url]
import { readFileSync } from 'node:fs';
import { browser, check, erase, finish, isIn, register, send, wait } from './browsers.mjs';

const progress = `const s = G.save, r = s.run;
  return { runs: s.runs, kills: s.kills, ash: s.ash, shards: s.shards,
    run: r && { room: r.run.room, gold: r.run.gold, lvl: r.run.lvl, hero: r.set.hero, boons: r.me.boons.map((b) => b.id + ':' + b.rar), seed: r.seed } }`;
const bot = JSON.stringify(readFileSync(new URL('./bot.js', import.meta.url), 'utf8'));

let last = null; // the browser that holds the account
try {
  const [one, two] = await Promise.all([browser(0), browser(1)]);
  const login = 'test_' + Date.now().toString(36);
  const password = crypto.randomUUID();
  await register(one, login, password);
  last = one;
  check('an account registers', await isIn(one, login));
  await wait(400);
  await one.eval('u.close(true)');

  const played = await one.eval(`
    const b = await import(URL.createObjectURL(new Blob([${bot}], { type: 'text/javascript' })));
    const r = await b.play({ god: true, stopRoom: 3, budgetMs: 15000 });
    return { minutes: +(r.simSeconds / 60).toFixed(1), errors: r.errors }`);
  check('it plays a run', !played.errors.length, played);
  await wait(500);
  await one.eval('u.close(true); g.leaveRun()');
  const t0 = Date.now();
  await one.until("G.mode !== 'run'", 6000);
  await one.eval("u.online('me')");
  const saved = await one.until("document.querySelector('.net').textContent.includes('Your progress is saved')", 30000);
  check('it is saved soon after leaving', saved, Math.round((Date.now() - t0) / 1000) + ' s');

  // the server takes one save in 8 seconds; after that, a change and the page closed straight away
  await wait(9500);
  await one.eval('G.save.ash += 7');
  const left = await one.eval(progress);
  await one.close();
  last = two;
  check('there is something to find again', left.runs > 0 && left.kills > 0 && !!left.run, left);

  await wait(1500);
  await two.eval("u.online('me')");
  await two.until("document.querySelector('.net [name=login]')");
  await send(two, { login, password });
  check('it signs in on a second browser', await isIn(two, login));
  await two.until('G.save.runs > 0', 8000);
  const found = await two.eval(progress);
  check('all of it is there', JSON.stringify(found) === JSON.stringify(left), found);
  await two.until("!G.swap && G.mode !== 'run'", 6000);
  await two.eval('u.close(true); g.resumeRun()');
  // a save is made at the door, so coming back leads into the chamber behind it
  const on = await two.until(`G.mode === 'run' && !G.swap && G.run.room === ${left.run?.room + 1}`);
  check('and the run goes on', on && (await two.eval('return G.player.boons.length')) === left.run.boons.length);
} catch (e) {
  check('nothing went wrong', false, e.stack);
}
if (last) await erase(last);
await finish();
