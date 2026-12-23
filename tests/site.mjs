// The published site through its own pages: two players register, one is refused a taken name and a wrong password,
// and they meet by code and play. Deletes both accounts.  node tests/site.mjs https://s3rcc.github.io/lampwright/?debug
import { browser, check, erase, finish, isIn, register, send, wait } from './browsers.mjs';

let P = [];
try {
  P = await Promise.all([browser(0), browser(1)]);
  const [host, guest] = P;
  const word = crypto.randomUUID();
  const names = [0, 1].map((n) => `test${n}_${Date.now().toString(36)}`);
  const note = "document.querySelector('.note2')?.textContent";
  check(
    'the online part is there',
    (await Promise.all(P.map((p) => p.until("document.querySelector('[data-a=net]')")))).every(Boolean),
  );
  await register(host, names[0], word);
  check('registers by username', await isIn(host, names[0]));
  await register(guest, names[0], word);
  check('a taken name is refused', await guest.until(note + "?.includes('taken')"));
  await send(guest, { login: names[1], password: word });
  check('the friend registers', await isIn(guest, names[1]));
  await wait(500);
  await guest.click('.net [data-a=out]');
  check('signs out', await guest.until("document.querySelector('.net [name=login]')"));
  await wait(600);
  await send(guest, { login: names[1], password: 'something else' });
  check('a wrong password is refused', await guest.until(note + "?.includes('do not match')"));
  await send(guest, { login: names[1], password: word });
  check('signs in again', await isIn(guest, names[1]));
  await host.eval("u.online('board')");
  check(
    'the leaderboard answers',
    await host.until(
      "document.querySelector('.net') && !/Reading the board|could not be read/.test(document.querySelector('.net').textContent)",
    ),
  );
  for (const p of P) await p.eval("u.online('room')");
  await wait(400);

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
  check('nothing went wrong', false, e.stack);
}
await Promise.all(P.map(erase));
await finish();
