// The Lampwright and Mastery pages with real states: owned, asleep, bought, learned.  node tests/cdp.mjs
// tests/heropages.mjs --size 1280x720 [--mobile]
export default async (p) => {
  const res = {};
  const tag = process.env.TAG || 'hp';
  for (
    let i = 0;
    i < 50 &&
    !(await p
      .eval(`return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena && !document.querySelector('#load')`)
      .catch(() => 0));
    i++
  ) {
    await p.wait(300);
  }
  const bad = (n) =>
    p
      .eval(
        `
          const m = document.querySelector('#modals .modal:last-child .panel'),
            q = m.getBoundingClientRect(),
            pg = m.querySelector('.pg');
          const l = [...m.querySelectorAll('button')]
            .filter((b) => {
              const r = b.getBoundingClientRect();
              return r.width > 0 && (r.height < 34 || r.right > innerWidth + 1 || r.left < -1);
            })
            .map((b) => b.className + b.textContent.slice(0, 20));
          const over = [...m.querySelectorAll('.mv,.nd,.fcard,.cast6 button,.sheet,.detail')]
            .filter((e) => !e.closest('.run, .runy') && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 3))
            .map((e) => e.className + ':' + e.scrollHeight + '>' + e.clientHeight);
          const R = (e) => e.getBoundingClientRect(),
            T = [...m.querySelectorAll('.nd,.mast > .detail,.cast6 button,.stand,.sheet')];
          for (let i = 0; i < T.length; i++) {
            const a = R(T[i]);
            if (a.width && a.width < 60) over.push('thin ' + T[i].className);
            if (getComputedStyle(T[i]).position !== 'sticky')
              for (let j = i + 1; j < T.length; j++) {
                const b = R(T[j]);
                if (
                  getComputedStyle(T[j]).position !== 'sticky' &&
                  a.left < b.right - 2 &&
                  b.left < a.right - 2 &&
                  a.top < b.bottom - 2 &&
                  b.top < a.bottom - 2
                )
                  over.push('on top: ' + T[i].textContent.slice(0, 14) + ' / ' + T[j].textContent.slice(0, 14));
              }
          }
          const imgs = [...m.querySelectorAll('img')].filter((i) => !i.getAttribute('src')).length;
          return {
            box: [q.x, q.y, q.right, q.bottom].map(Math.round).join(),
            scroll: pg.scrollHeight - pg.clientHeight,
            bad: l,
            over,
            imgs,
          };
        `,
      )
      .then((o) => {
        res[n] = JSON.stringify(o);
      });
  const tap = async (s) => {
    await p.eval(
      `
        const b = document.querySelector('#modals .modal:last-child ${s}');
        if (!b) throw new Error('no ${s.replace(/"/g, '')}');
        b.click();
      `,
    );
    await p.wait(350);
  };
  const shot = async (n) => {
    await bad(n);
    await p.shot(`${tag}-${n}`);
  };
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__;
      while (g.ui.busy) g.ui.close(true);
      g.ui.guard = 0;
      const s = g.G.save;
      s.ash = 500;
      s.shards = 9;
      document.querySelector('[data-a=go]')?.click();
    `,
  );
  await p.wait(900);
  await p.eval(`const g=__THREE_GAME_TEST_HOOKS__; g.ui.guard=0; g.ui.armoury()`);
  await p.wait(900);
  await shot('1-maren');
  await tap('[data-v=bram]');
  await shot('2-bram-asleep');
  await tap('[data-a=buy]');
  await shot('3-bram-awake');
  await tap('[data-a=see][data-v=attack]');
  await tap('.fcard[data-v=bulwark]');
  await shot('4-bram-aspect');
  res.now = await p.eval(
    `
      const { G } = __THREE_GAME_TEST_HOOKS__;
      return [G.save.hero, G.player.hid, G.player.aspect.id, G.player.maxHp, G.save.ash, G.save.shards].join();
    `,
  );
  await p.eval(`__THREE_GAME_TEST_HOOKS__.ui.close(true); __THREE_GAME_TEST_HOOKS__.ui.novas()`);
  await p.wait(700);
  await shot('5-mastery');
  for (const n of ['c1', 'c2', 'c3', 'b1']) {
    await tap(`[data-v=${n}]`);
    await tap('[data-a=learn]');
  }
  await shot('6-learned');
  await tap('[data-a=nova]:not(.on)');
  await shot('7-nova');
  await tap('[data-v=below]');
  await shot('8-below');
  res.learned = await p.eval(
    `
      const { G } = __THREE_GAME_TEST_HOOKS__;
      return [JSON.stringify(G.save.heroes.bram), G.player.novaDef.id, G.save.ash].join(' ');
    `,
  );
  await p.eval(`const g=__THREE_GAME_TEST_HOOKS__; g.ui.close(true); g.ui.descend(()=>{})`);
  await p.wait(600);
  await p.shot(`${tag}-9-night`);
  return res;
};
