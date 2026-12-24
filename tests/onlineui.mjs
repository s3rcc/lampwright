// What the Online panel shows while it works, when something goes wrong and when it is closed to a player. Start
// `node tests/standin.mjs 700` first, then  node tests/cdp.mjs tests/onlineui.mjs --url http://localhost:5301/?debug
export default async (p) => {
  if ((await p.eval('return location.port')) !== '5301') {
    throw new Error('this test makes accounts and scores: run it against tests/standin.mjs, never a real server');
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
  const put = (o) => e(`for (const [k,v] of Object.entries(${JSON.stringify(o)})) $('.net [name='+k+']').value=v;`);
  const out = {};
  const bad = [];
  const check = (what, ok, more) => {
    out[what] = ok ? 'ok' : `BAD ${JSON.stringify(more ?? '')}`;
    if (!ok) bad.push(what);
  };
  const m = p.mobile ? 'm-' : '';
  const shot = (n) => p.shot(`o-${m}${n}`);
  /** nothing may stick out of the panel or be too small to press */
  const tidy = async (n) => {
    const l = await e(`
      const m = $('#modals .modal:last-child'), P = (m.querySelector('.panel') || m).getBoundingClientRect(), l = [];
      if (P.left < -1 || P.right > innerWidth + 1 || P.bottom > innerHeight + 1) l.push('panel');
      const b = m.querySelector('.body'); if (b && b.scrollWidth > b.clientWidth + 1) l.push('body wide');
      for (const q of m.querySelectorAll('button,input:not([type=range])')) { const r = q.getBoundingClientRect();
        if (r.width && (r.left < P.left - 1 || r.right > P.right + 1 || r.height < 32)) l.push(q.textContent.trim() || q.name); }
      return l`);
    check(`${n} fits`, !l.length, l);
  };
  const login = `t_${Date.now()}`.slice(-14);
  const password = 'longenough1';
  await p.eval("await fetch('/test/up')");

  await p.wait(700);
  await shot('title');
  check('title says who you are', (await e("return T('.idchip')")).includes('Sign in'));
  await e("$('[data-a=net]').click()");
  await p.wait(300);
  await shot('door');
  await tidy('door');

  // the wrong password: the button works, the panel stays the same, the trouble is said beside it
  await put({ login, password });
  await e("window.P=$('.net'); window.I=$('.net [name=login]'); $('.net [data-a=send]').click()");
  await p.wait(250);
  const w = await e(
    "const b=$('.net [data-a=send]'); return [b.disabled, b.getAttribute('aria-busy'), b.textContent, $('.net [data-a=guest]').disabled, $('.net')===window.P]",
  );
  check('the button says it is working', w[0] && w[1] === 'true' && w[2] === 'Signing in' && w[3] && w[4], w);
  await shot('working');
  check('wrong password is said', await until("T('.net .note2.bad')?.includes('do not match')"));
  check(
    'and can be seen',
    await e(
      "const n=$('.net .note2').getBoundingClientRect(), b=$('.net .body').getBoundingClientRect(); return n.top >= b.top && n.bottom <= b.bottom",
    ),
  );
  const kept = await e("return [$('.net')===window.P, $('.net [name=login]')===window.I, window.I.value]");
  check('nothing was made anew', kept[0] && kept[1] && kept[2] === login, kept);
  await shot('wrong');

  // no server
  await p.eval("await fetch('/test/down')");
  await e("$('.net [data-a=guest]').click()");
  check(
    'a lost server is said',
    await until("/offline|did not/.test(T('.net .note2.bad')||'')"),
    await e("return T('.net .note2')"),
  );
  await p.eval("await fetch('/test/up')");

  await e("$('.net [data-v=up]').click()");
  await p.wait(100);
  await put({ login, password });
  await shot('register');
  await tidy('register');
  await e("$('.net [data-a=send]').click()");
  check('registered, and on to the rooms', await until("$('.net [data-a=create]')"));
  check(
    'the name is on the chip',
    await until(`T('.net .idchip b')==='${login}'`),
    await e("return T('.net .idchip')"),
  );
  await until("T('.net .idchip small')==='Progress saved'");
  await shot('rooms');
  await tidy('rooms');

  // a code that is none, then a room that cannot be reached
  await put({ code: 'ab1' });
  await e("$('[data-form=join] [data-a=send]').click()");
  check('a bad code is said', await until("T('[data-form=join] .note2.bad')?.includes('six letters')"));
  await put({ code: 'abcdef' });
  await e("$('[data-form=join] [data-a=send]').click()");
  await p.wait(300);
  await shot('joining');
  check(
    'joining can be stopped',
    await e(
      "return T('[data-form=join] [data-a=send]')==='Joining' && !!$('[data-a=cancel]') && $('[data-a=create]').disabled",
    ),
  );
  await e("$('[data-a=cancel]').click()");
  check('and is', await until("!$('[data-a=create]').disabled && !$('.net .note2')"));

  await e("$('[data-a=tab][data-v=board]').click()");
  await until("T('.net .lead')?.includes('Nobody')");
  await shot('board');
  await tidy('board');
  await e("$('[data-a=tab][data-v=me]').click()");
  await p.wait(200);
  await shot('me');
  await tidy('me');

  // in the middle of a run
  await e('u.close(true); g.start()');
  await until("G.mode==='run' && !G.swap && G.save.run", 80);
  await e('u.pause()');
  await p.wait(300);
  await shot('pause');
  await e("$('[data-a=net]:not(.ibtn)').click()");
  await p.wait(300);
  await shot('in-run');
  await tidy('in-run');
  const r = await e(
    "return [$('[data-a=create]').disabled, $('[data-form=join] [data-a=send]').disabled, T('.net .notice b'), !!$('[data-a=away]')]",
  );
  check('a run closes the rooms and says why', r[0] && r[1] && /run/.test(r[2]) && r[3], r);
  await e("$('[data-a=away]').click()");
  check(
    'save and leave opens them',
    await until("G.mode==='title' && $('.net [data-a=create]') && !$('.net [data-a=create]').disabled", 80),
  );
  await p.wait(500);
  await shot('left-run');
  check('the run waits', await e('return !!G.save.run'));
  await e('u.close()');
  await p.wait(300);
  await shot('title-in');

  // the upgrade choices, dealt again: the window stays, the cards are new
  await e('u.close(true); u.settings()');
  await p.wait(300);
  await shot('settings');
  await tidy('settings');
  const t = await e(
    "const a=$('#modals .modal:last-child .panel'); const b=$('[data-a=t]'); b.click(); return a===$('#modals .modal:last-child .panel') && b===$('[data-a=t]') && a.getAnimations().length",
  );
  check('a switch does not reopen the window', t === 0 || t === false ? t === 0 : false, t);
  out.bad = bad;
  return out;
};
