// How long the thing in the second hand lasts, as the display tells it: it runs down in a fight, stands still outside of
// one, warns near the end, is gone when it is put away, and covers nothing else.
//   node tests/cdp.mjs tests/gauge.mjs --size 1280x720 --url "http://localhost:5199/?debug"      (and with --mobile --size 844x390, 390x844)
export default async (p) => {
  const T = process.env.TAG || 'now';
  const run = (s) =>
    p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input, P = G.player, $ = (q) => document.querySelector(q);
      const step = (n = 1) => { for (let i = 0; i < n; i++) g.sim(1 / 60); g.R.render(1 / 60); g.ui.tick(); };
      const tap = (k) => { I.down(k); step(); I.up(k); }; ${s}`);
  const out = { bad: [] };
  const check = (what, ok, more) => {
    if (!ok) out.bad.push(`${what} ${JSON.stringify(more ?? '')}`);
  };
  const reads = () =>
    run(`const e = $('.gauge'), full = (q) => parseFloat(e.querySelector(q).style.strokeDasharray); return { hidden: e.hidden, n: e.querySelector('strong').textContent,
      ring: full('.lasts'), rests: e.classList.contains('rests'), low: e.classList.contains('low'), hull: full('.hulls') };`);
  /** signs come in larger than they stay: nothing is measured before they have come to rest */
  const settled = async () => {
    for (let i = 0; i < 60; i++) {
      const moving = await p.eval(`return document.getAnimations().some((a) => a.playState === 'running' &&
        a.effect.getTiming().iterations !== Infinity && a.effect.target.closest('.affs, .gauge, .boss'))`);
      if (!moving) return;
      await p.wait(100);
    }
    check('the signs come to rest', false);
  };
  /** what else lies under it, and whether its words fit */
  const clear = async (what) => {
    await p.wait(120);
    await settled();
    const hit = await run(`const box = (e) => e.getBoundingClientRect(), a = box($('.gauge'));
      const over = [...document.querySelectorAll('.boss .bb, .vitals .bars > *, .vitals .nova, .abil > span, .acts button, .affs > span, .prompt, .tr, .tl > *, .blaze')]
        .filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true })).filter((e) => { const b = box(e); return b.width && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top; })
        .map((e) => e.className || e.dataset.k || e.dataset.t);
      if (a.width > 90 || a.height > 100) over.push('more than it should');
      if (a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight) over.push('the edge');
      return over;`);
    check('covers nothing: ' + what, !hit.length, hit);
    await p.shot(`gauge-${T}-${what}`);
  };

  await run(
    `while (g.ui.busy) g.ui.close(true); G.mode = 'hub'; g.hold(true); G.save.runs = 9; G.settings.scenes = false; g.start(); step(60);`,
  );
  if (p.mobile) await run(`dispatchEvent(new Event('touchstart'))`);
  await run(`while (g.ui.busy) g.ui.close(true); g.seed(3); g.room(0, 2, 'combat'); step(30); P.god = true;
    g.giveSpare(P, 'pilgrim'); step(2);`);
  check('nothing while it is put away', (await reads()).hidden);

  // an engine: seconds, and only in a fight
  await run(`G.run.state = 'fight'; G.run.pend = 1; tap('swap'); step(60);`);
  const most = await run(`return P.spare.def.most`);
  const a = await reads();
  await run(`step(180)`);
  const b = await reads();
  const secs = (t) => t.split(':').reduce((m, s) => m * 60 + +s, 0);
  check(
    'a clock that runs',
    !a.hidden && !a.rests && secs(a.n) <= most && secs(a.n) - secs(b.n) === 3 && b.ring < a.ring,
    [a, b],
  );
  check('its hull', a.hull === 100, a.hull);
  await clear('engine');
  await run(`P.spare.left = 4; P.spare.hull = 60; step(6)`);
  const last = await reads();
  check('it warns, and the hull is nearly gone', last.low && last.hull < 25, last);
  await clear('low');
  await run(`P.spare.left = 40; G.run.state = 'quiet'; step(6)`);
  const c = await reads();
  await run(`step(120)`);
  const d = await reads();
  check('it stands still where nobody fights', c.rests && d.rests && c.n === d.n, [c, d]);
  await clear('paused');

  // an arm: one notch for each blow
  await run(`P.stop(); g.giveSpare(P, 'censer'); step(40); G.run.state = 'fight'; tap('swap'); step(40);`);
  const e = await reads();
  await run(`tap('attack'); step(70);`);
  const f = await reads();
  check('a blow is one less', parseInt(e.n) - parseInt(f.n) === 1, [e, f]);
  await clear('arm');
  await run(`tap('swap'); step(30);`);
  check('gone when it is put away', (await reads()).hidden);

  // with a boss, dooms and an affliction all at once
  await run(`g.room(0, 12, 'boss'); for (let i = 0; i < 40 && !(G.bosses && !G.cine && i > 5); i++) { step(20); if (G.cine) tap('attack'); } step(60);
    G.run.dooms = [{ id: 'lead', left: 3 }, { id: 'rust', left: 2 }]; P.god = true; g.giveSpare(P, 'stylite'); step(2); tap('swap'); step(90);`);
  await clear('boss');
  out.seen = { a, f };
  if (out.bad.length) throw new Error(out.bad.join('\n'));
  return out;
};
