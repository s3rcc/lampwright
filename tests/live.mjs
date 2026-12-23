// The real server: two guests, each in a browser of their own, meet in a room and play. Uses the project in .env.
// Makes two guest accounts, turns one into a named one, and deletes them again.  node tests/live.mjs [url]
import { browser, check, finish } from './browsers.mjs';

const lib = 'const c = g.account; const sb = await c.client();';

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
  check('nothing went wrong', false, e.stack);
}
for (const p of P) {
  const gone = await p
    .eval(`${lib} const r = await c.deleteMe(); return r.ok && !c.cloud.user`)
    .catch((e) => e.message);
  check('the guest account is deleted again', gone === true, String(gone));
}
await finish();
