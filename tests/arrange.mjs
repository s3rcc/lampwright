// Arranging the touch buttons with a finger: move, size and opacity of one, all at once, back to the first look, and
// what is kept. Afterwards the buttons are pressed where they stand now.
//   node tests/cdp.mjs tests/arrange.mjs --mobile --size 844x390 --url "http://localhost:5199/?debug"
export default async (p) => {
  const T = process.env.TAG || 'now';
  const run = (s) =>
    p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, u = g.ui, $ = (q) => document.querySelector(q);
      const at = (id) => { const e = $(id === 'stick' ? '.acts .stick' : '.acts [data-t=' + id + ']'), r = e.getBoundingClientRect(), s = getComputedStyle(e);
        return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2), d: Math.round(r.width), solid: +s.getPropertyValue('--pads') }; };
      const slide = (k, v) => { const e = $('.arrange [data-k=' + k + ']'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
      const press = (a) => $('.arrange [data-a=' + a + ']').click(); ${s}`);
  const out = { bad: [] };
  const check = (what, ok, more) => {
    if (!ok) out.bad.push(`${what} ${JSON.stringify(more ?? '')}`);
  };
  const near = (a, b) => Math.abs(a.x - b.x) <= 2 && Math.abs(a.y - b.y) <= 2;
  const drag = async (from, to) => {
    await p.touch('touchStart', [{ x: from.x, y: from.y }]);
    for (const k of [0.3, 0.7, 1]) {
      await p.touch('touchMove', [{ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }]);
    }
    await p.touch('touchEnd', []);
    await p.wait(60);
  };

  await run(`while (u.busy) u.close(true); dispatchEvent(new Event('touchstart'));
    g.start(); for (let i = 0; i < 60; i++) g.sim(1 / 60); g.seed(4); g.room(0, 3, 'combat'); for (let i = 0; i < 90; i++) g.sim(1 / 60);
    g.hold(true); G.settings.layout = {}; G.settings.pads = 0.5; u.guard = 0; u.tick();`);
  const wide = await run('return innerWidth > innerHeight');
  const first = await run(`return { dash: at('dash'), attack: at('attack'), stick: at('stick') }`);
  await run(`u.settings(); $('.sets [data-a=arrange]').scrollIntoView({ block: 'center' });`);
  await p.wait(300);
  await p.shot(`arrange-${T}-settings`);
  await run(`$('.sets [data-a=arrange]').click()`);
  await p.wait(300);
  await p.shot(`arrange-${T}-open`);
  check(
    'every button can be seen',
    await run(
      `return [...document.querySelectorAll('.acts button, .acts .stick')].every((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))`,
    ),
  );

  // one button: place, size, opacity
  const goal = wide ? { x: 600, y: 330 } : { x: 200, y: 640 };
  await drag(first.dash, goal);
  await run(`slide('size', 1.5); slide('show', 1);`);
  await p.shot(`arrange-${T}-dash`);
  let l = await run(`return { dash: at('dash'), attack: at('attack') }`);
  check('it goes where the finger goes', near(l.dash, goal), l);
  check('it grows', l.dash.d === 78, l);
  check('it is solid', l.dash.solid === 1, l);
  check('the others stay', JSON.stringify(l.attack) === JSON.stringify(first.attack), [l, first]);

  // no way off the screen, and the board makes room for a button at the top
  await drag(goal, { x: 5, y: 5 });
  l = await run(
    `return { dash: at('dash'), low: $('.arrange').classList.contains('low'), board: $('.arrange .panel').getBoundingClientRect().top }`,
  );
  check('it stays on the screen', l.dash.x >= 38 && l.dash.y >= 38, l);
  check('the board makes room', l.low && l.board > 60, l);
  await p.shot(`arrange-${T}-top`);
  await drag(l.dash, goal);

  // the stick on the other side takes its half of the screen along
  const side = { x: await run('return innerWidth - 90'), y: first.stick.y };
  await run(`press('reset')`); // the dash, which was picked
  check('one goes back by itself', near(await run(`return at('dash')`), first.dash));
  await drag(first.dash, goal);
  await drag(first.attack, { x: 100, y: first.stick.y - 90 });
  await drag(first.stick, side);
  check('the stick moves', near(await run(`return at('stick')`), side));

  await run(`press('close')`);
  await p.wait(300);
  l = await run(
    `const s = JSON.parse(localStorage.getItem('lampwright.save.v1') || '{}').settings; return { kept: s?.layout, here: G.settings.layout, over: document.body.classList.contains('arranging'), open: u.busy }`,
  );
  check(
    'it is kept',
    JSON.stringify(l.kept) === JSON.stringify(l.here) && Object.keys(l.here[wide ? 'wide' : 'tall']).length === 3,
    l,
  );
  check('and the settings are back', !l.over && l.open, l);

  // in the game: the buttons answer at their new places
  await run(`u.close(true); u.tick();`);
  await p.wait(250);
  const dash = await run(`return at('dash')`);
  await p.touch('touchStart', [{ x: dash.x, y: dash.y }]);
  check('dash answers', await run('return !!g.input.held.dash'));
  await p.touch('touchEnd', []);
  await p.touch('touchStart', [{ x: side.x - 60, y: side.y - 40 }]);
  await p.touch('touchMove', [{ x: side.x - 20, y: side.y - 40 }]);
  check('the stick answers on its new side', await run('return g.input.tx > 0.8'), await run('return g.input.tx'));
  await p.shot(`arrange-${T}-play`);
  await p.touch('touchEnd', []);
  await p.wait(60);
  check('and goes back to rest', near(await run(`return at('stick')`), side), await run(`return at('stick')`));

  // all at once, and all back after a second press
  await run(`u.arrange(); slide('size', 0.7); slide('show', 0.2); u.tick();`);
  l = await run(`return { dash: at('dash').d, attack: at('attack').d, pads: G.settings.pads }`);
  check('all of them shrink', l.dash === 36 && l.attack === 50 && l.pads === 0.2, l);
  await run(`press('reset')`);
  check('it asks first', (await run(`return at('attack').d`)) === 50);
  await run(`press('reset')`);
  l = await run(`return { dash: at('dash'), attack: at('attack'), stick: at('stick') }`);
  check('everything is as at first', JSON.stringify(l) === JSON.stringify(first), [l, first]);
  await run(`u.close(true)`);
  return out;
};
