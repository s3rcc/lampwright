// A newer game on the server: the button that loads it, on the title, in the pause and in the settings. The server's
// answer is made up here, so any version of the game will do.
//   node tests/cdp.mjs tests/newversion.mjs --url http://localhost:5199/?debug --size 390x844 --mobile --iphone
export default async (p) => {
  const e = (s) =>
    p.eval(
      `const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;u.guard=0;const $=(s)=>document.querySelector(s);const seen=(s)=>!!$(s)?.offsetWidth;${s}`,
    );
  const out = {};
  const check = (what, ok, more) => (out[what] = ok ? 'ok' : `BAD ${JSON.stringify(more ?? '')}`);
  const B = '#modals [data-a=renew]';
  const wake = async () => {
    await e("document.dispatchEvent(new Event('visibilitychange'))");
    await p.wait(500);
  };
  await p.wait(800);
  await e('if (!$(".titlem")) u.title()');
  check('no button while the version is the newest', !(await e(`return seen('${B}')`)));

  // no line, a sign-in page of a hotel, then a newer game
  await e(`
    window._real = fetch; window._say = null; window._asked = 0;
    window.fetch = (a, o) => {
      if (o?.cache !== 'reload') return _real(a, o);
      _asked++;
      return _say === null ? Promise.reject(new TypeError('no line')) : Promise.resolve(new Response(_say));
    };
    const now = Date.now; window._skip = 60e3; Date.now = () => now() + _skip`);
  await wake();
  check('without a line nothing happens', !(await e(`return seen('${B}')`)) && (await e('return _asked')) === 1);
  await e("_say = '<html><form></form></html>'");
  await wake();
  check('a sign-in page is not a newer game', !(await e(`return seen('${B}')`)) && (await e('return _asked')) === 2);
  await e(`_say = '<script type="module" src="./assets/index-other.js"></script>'`);
  await wake();
  check('it does not ask at every blink', (await e('return _asked')) === 2);
  await e('_skip += 60e3');
  await wake();
  check('waking shows the button on the title', await e(`return seen('${B}')`));
  await p.shot('version-title');

  await e("u.settings(); $('.sets [data-a=renew]').closest('.set').scrollIntoView({ block: 'center' })");
  await p.wait(400);
  check('the settings have it', await e("return seen('.sets [data-a=renew].on')"));
  await p.shot('version-settings');
  await e("u.close(true); u.close(true); G.mode = 'hub'; u.pause()");
  await p.wait(400);
  check('the pause has it', await e(`return seen('${B}')`));

  await e("u.close(true); g.start('med')");
  await p.wait(1500);
  await e('while (u.busy) u.close(true); u.pause()');
  await p.wait(400);
  const kept = await e('return !!G.save.run');
  check('a run that is kept may load again', kept && (await e(`return seen('${B}')`)), kept);
  await e(`$('${B}').click()`);
  check('but it asks first', await e(`return !!$('${B}').dataset.sure`));
  // the panel beside the menu lies over the end of the buttons on a phone held sideways
  const room = await e(`
    const b = $('${B}'), r = document.createRange(), side = $('.cols .body').getBoundingClientRect();
    r.selectNodeContents(b);
    const text = r.getBoundingClientRect(), box = b.getBoundingClientRect();
    const end = side.top < box.bottom && side.left > box.left ? Math.min(box.right, side.left) : box.right;
    return Math.round(Math.min(text.left - box.left, end - text.right))`);
  check('and the question fits', room >= 4, room);
  const last = await e(`
    const l = [...document.querySelectorAll('.menu .btn')].at(-1);
    l.scrollIntoView({ block: 'nearest' });
    const r = l.getBoundingClientRect(), at = document.elementFromPoint(r.left + 40, r.top + r.height / 2);
    const ok = r.bottom <= innerHeight && l.contains(at);
    $('.menu').scrollTop = 0;
    return ok`);
  check('the last line of the menu can still be reached', last);
  await p.shot('version-run');
  await e(`_say = null; $('${B}').click()`);
  await p.wait(400);
  check(
    'without a line the page stays',
    await e(`return !$('${B}').disabled && /connection/.test($('${B}').textContent)`),
  );
  await e(
    "u.close(true); const on = Object.getOwnPropertyDescriptor(G.net, 'on'); window._on = on; Object.defineProperty(G.net, 'on', { value: true, configurable: true, writable: true }); u.pause()",
  );
  await p.wait(300);
  check('a night with friends is left alone', !(await e(`return seen('${B}')`)));
  await e(
    "u.close(true); if (_on) Object.defineProperty(G.net, 'on', _on); else delete G.net.on; u.pause(); window._old = 1; _say = '<html></html>'",
  );
  await e(`$('${B}').click(); $('${B}').click()`);
  await p.wait(1000);
  await p.ready();
  await p.wait(800);
  check('the page has loaded again', (await e('return window._old')) === undefined);
  check('the run is waiting on the title', await e("return seen('.titlem [data-a=back]')"));
  return out;
};
