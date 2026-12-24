// A sign-in the server no longer takes, although the browser believes in it: a device whose clock is slow sends one that
// ran out long ago. Nobody may be locked out of the Online window by it. Start `node tests/standin.mjs` first, then
// node tests/cdp.mjs tests/stale.mjs --url http://localhost:5301/?debug
export default async (p) => {
  if ((await p.eval('return location.port')) !== '5301') {
    throw new Error('this test makes accounts: run it against tests/standin.mjs, never a real server');
  }
  const H =
    'const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;u.guard=0;const $=(s)=>document.querySelector(s);const T=(s)=>$(s)?.textContent;';
  const e = (s) => p.eval(H + s);
  const until = async (s, n = 60) => {
    for (let i = 0; i < n; i++) {
      if (await e(`return !!(${s})`).catch(() => 0)) return true;
      await p.wait(100);
    }
    return false;
  };
  const server = (what) => p.eval(`await fetch('/test/${what}')`);
  const again = async () => {
    await p.send('Page.reload');
    await p.wait(500);
    await p.ready();
    await e("u.online('me')");
  };
  const guest = async () => {
    await e("$('.net [data-a=guest]')?.click()");
    return until("$('.net [name=name]')");
  };
  const out = {};
  const bad = [];
  const check = (what, ok, more) => {
    out[what] = ok ? 'ok' : `BAD ${JSON.stringify(more ?? '')}`;
    if (!ok) bad.push(what);
  };
  const seen = () => e("return T('.net .body')?.slice(0, 160)");

  await server('up');
  await e("u.online('me')");
  check('a guest comes in', await guest());
  const name = await e("return $('.net [name=name]').value");

  await server('stale');
  await again();
  check('an old sign-in is renewed', await until(`$('.net [name=name]')?.value==='${name}'`), await seen());

  if (!bad.length) {
    await server('stale');
    await e("$('.net [name=name]').value='Mira'; $('.net form[data-form=name] [data-a=send]').click()");
    check('also in the middle of an evening', await until("T('.net .idchip b')==='Mira'"), await seen());
  }

  await server('down');
  await again();
  check('no server is said', await until("$('.net [data-a=retry]')"), await seen());
  await p.shot('s-down');
  await server('up');
  await e("$('.net [data-a=retry]').click()");
  check('trying again helps', await until("$('.net [name=name]')"), await seen());

  await server('down');
  await again();
  await until("$('.net [data-a=retry]')");
  await e("$('.net [data-a=drop]')?.click()");
  await p.wait(200);
  await p.shot('s-sure');
  check('signing out is asked twice', await e("return !!$('.net [data-a=drop]') && !$('.net [data-a=guest]')"));
  await e("$('.net [data-a=drop]')?.click()");
  check('and works without a server', await until("$('.net [data-a=guest]')"), await seen());
  await server('up');
  check('then somebody new can come in', await guest(), await seen());

  // the sign-in went away in another tab while the server was silent
  await server('down');
  await again();
  await until("$('.net [data-a=retry]')");
  await server('up');
  await e("for (const k of Object.keys(localStorage)) if (k.startsWith('sb-')) localStorage.removeItem(k)");
  await e("$('.net [data-a=retry]').click()");
  check('a sign-in that is gone does not lock the door', await until("$('.net [data-a=guest]')"), await seen());

  if (await guest()) {
    await server('forget');
    await again();
    check('nor does an account that is gone', await until("$('.net [data-a=guest]')"), await seen());
  }
  out.bad = bad;
  return out;
};
