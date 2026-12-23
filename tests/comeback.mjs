// Lost lines over the real server, each player in a browser of their own: the host's page is loaded again, a friend's is
// closed and opened, the host goes on alone. Uses two guest accounts and deletes them.  node tests/comeback.mjs [url]
import { browser, check, erase, finish, url, wait } from './browsers.mjs';

const at = (n) => `net.live && net.here===${n} && !G.swap && !net.comeback && !G.paused`;
let P = [];
try {
  P = await Promise.all([browser(0), browser(1)]);
  const [host, guest] = P;
  const both = async (what, e, ms) => check(what, (await Promise.all(P.map((p) => p.until(e, ms)))).every(Boolean));
  for (const p of P) {
    await p.click('[data-a=net]');
    await p.click('[data-a=guest]');
  }
  await both('two guests are signed in', "document.querySelector('[data-a=create]:not([disabled])')");
  await host.click('[data-a=create]');
  await host.until("net.on && G.mode==='hub' && !G.swap");
  const code = await host.eval("u.online('room'); return document.querySelector('.code b').textContent");
  await host.eval('u.close(true)');
  await guest.eval(`document.querySelector('[name=code]').value='${code}'`);
  await guest.click('[data-form=join] [data-a=send]');
  await both('they meet', "net.friends.size===1 && G.mode==='hub' && !G.swap && [...net.friends.values()][0].seen");
  await host.eval("g.start('med')");
  await both('and go down', at(1));
  for (const p of P) await p.eval('G.player.bonusHp += 37; G.player.recalc()');
  await host.eval("g.room(0,6,'shop')");
  await both('to the second place', at(2));

  let t0 = Date.now();
  await host.send('Page.reload');
  check('the host reloads: the friend holds the run', await guest.until('net.comeback?.held && G.paused', 9000));
  await both('both go on from the last gate', at(1), 40000);
  console.log('     after', Math.round((Date.now() - t0) / 1000), 's');
  await both('with the heroes they had', "G.player.bonusHp===37 && G.run.type==='shop'", 2000);

  t0 = Date.now();
  await guest.send('Page.navigate', { url: 'about:blank' });
  check(
    'a friend closes the page: the host plays on',
    await host.until('net.friends.size===0 && net.live && !G.paused', 12000),
  );
  await guest.send('Page.navigate', { url });
  check(
    'opened again, it finds the room by itself',
    await guest.until("net.on && net.comeback?.kind==='queue'", 25000),
  );
  console.log('     after', Math.round((Date.now() - t0) / 1000), 's');
  await wait(300);
  await guest.shot('t-queue');
  await host.eval("g.room(0,7,'shop')");
  check('and comes in at the next gate', await guest.until(at(2), 15000));

  await guest.send('Page.navigate', { url: 'about:blank' });
  await host.send('Page.reload');
  check(
    'the host waits',
    await host.until("net?.comeback?.kind==='wait' && document.querySelector('.modal [data-a=yes]')", 25000),
  );
  await wait(1200);
  await host.shot('t-wait');
  await host.click('.modal [data-a=yes]');
  check('and can go on alone', await host.until(at(1) + ' && net.heads===1', 9000));
  await guest.send('Page.navigate', { url });
  await guest.until("net?.comeback?.kind==='queue'", 25000);
  await host.eval("u.online('room')");
  await host.click('.modal [data-a=leave]');
  check('leaving on purpose: nobody waits', await guest.until('!net.on && !net.comeback', 9000));
} catch (e) {
  check('nothing went wrong', false, e.stack);
}
await Promise.all(P.map(erase));
await finish();
