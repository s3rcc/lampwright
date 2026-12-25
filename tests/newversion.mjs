// A newer game on the server: the page loads it by itself where nobody loses anything, never in a run or with friends,
// and does not go round in circles. The server's answer is made up here, so any version of the game will do.
//   node tests/cdp.mjs tests/newversion.mjs --url http://localhost:5199/?debug --size 390x844 --mobile --iphone
export default async (p) => {
  const e = (s) =>
    p.eval(
      `const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;u.guard=0;const $=(s)=>document.querySelector(s);const seen=(s)=>!!$(s)?.offsetWidth;${s}`,
    );
  const out = {};
  const check = (what, ok, more) => (out[what] = ok ? 'ok' : `BAD ${JSON.stringify(more ?? '')}`);
  const NEWER = '<script type="module" src="./assets/index-other.js"></script>';

  // in every page from now on: count it, and let the test speak for the server. _far: minutes the clock is ahead
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `{
      const keep = sessionStorage, real = fetch, now = Date.now;
      keep.t_loads = +(keep.t_loads || 0) + 1;
      window._asked = 0;
      window.fetch = (a, o) => {
        if (o?.cache !== 'reload') return real(a, o);
        _asked++;
        const say = keep.t_say;
        return say ? Promise.resolve(new Response(say)) : Promise.reject(new TypeError('no line'));
      };
      Date.now = () => now() + 6e4 * (keep.t_far || 0);
    }`,
  });
  const say = (html) => e(`sessionStorage.t_say = ${JSON.stringify(html)}`);
  const loads = () => e('return +sessionStorage.t_loads');
  const settled = async () => {
    await p.wait(700);
    await p.ready();
    await p.wait(300);
  };
  /** the player comes back to the page after so many minutes. true: it has loaded again */
  const wake = async (minutes = 11) => {
    const before = await loads();
    await e(`sessionStorage.t_far = +(sessionStorage.t_far || 0) + ${minutes};
      document.dispatchEvent(new Event('visibilitychange'))`);
    await settled();
    return (await loads()) > before;
  };
  const isle = () => e("while (u.busy) u.close(true); G.mode = 'hub'");

  await say('');
  await p.send('Page.reload');
  await settled();
  check('no button on the title', !(await e("return seen('.titlem [data-a=renew]')")));
  check('without a line nothing happens', !(await wake()) && (await e('return _asked')) > 0);
  await say('<html><form></form></html>');
  check('a sign-in page is not a newer game', !(await wake()));

  await say(NEWER);
  const asked = await e('return _asked');
  await wake(0);
  check('it does not ask at every blink', (await e('return _asked')) === asked);
  check('on the title it loads by itself', await wake());
  check('but not again and again', !(await wake(1)) && !(await wake(1)));
  check('later it tries once more', await wake());

  // the server says so already while the game starts, and always
  const first = await loads();
  await e('sessionStorage.t_far = +sessionStorage.t_far + 11');
  await p.send('Page.reload');
  await settled();
  await settled();
  check('a start with an old page loads once more, and only once', (await loads()) === first + 2, [
    first,
    await loads(),
  ]);

  await e('u.settings()');
  check('a window over the title is left alone', !(await wake()));
  await e("$('.sets [data-a=renew]').closest('.set').scrollIntoView({ block: 'center' })");
  await p.wait(400);
  check('the settings can load it by hand', await e("return seen('.sets [data-a=renew]')"));
  await p.shot('version-settings');

  await isle();
  await e('u.pause()');
  await p.wait(300);
  check('no button in the pause', !(await e("return seen('#modals [data-a=renew]')")));
  check('an open window on the isle is left alone', !(await wake()));
  await isle();
  await e(`window._on = Object.getOwnPropertyDescriptor(G.net, 'on');
    Object.defineProperty(G.net, 'on', { value: true, configurable: true, writable: true })`);
  check('a night with friends is left alone', !(await wake()));
  await e("if (_on) Object.defineProperty(G.net, 'on', _on); else delete G.net.on");
  await e('G.save.ash = 4321');
  check('on the isle it loads as the player comes back', await wake());
  check('and the save is whole', (await e('return G.save.ash')) === 4321);

  await e("while (u.busy) u.close(true); g.start('med')");
  await p.wait(1500);
  await e('while (u.busy) u.close(true)');
  check('a run is left alone', !(await wake()) && (await e('return G.mode')) === 'run');
  await e('u.settings()');
  await p.wait(300);
  await e("$('.sets [data-a=renew]').click()");
  check('by hand it asks first in a run', await e("return !!$('.sets [data-a=renew]').dataset.sure"));
  await say('');
  await e("$('.sets [data-a=renew]').click()");
  await p.wait(400);
  check(
    'without a line the page stays',
    await e("const b = $('.sets [data-a=renew]'); return !b.disabled && /connection/.test(b.textContent)"),
  );

  // out to the title with the run kept: now is the time
  await say(NEWER);
  const before = await loads();
  await e(
    "sessionStorage.t_far = +sessionStorage.t_far + 11; while (u.busy) u.close(true); u.pause(); $('#modals [data-a=leave]').click()",
  );
  await p.wait(1500);
  await settled();
  check('back on the title it loads', (await loads()) === before + 1, [before, await loads()]);
  check('and the run is waiting there', await e("return seen('.titlem [data-a=back]')"));
  await p.shot('version-title');
  return out;
};
