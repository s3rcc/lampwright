// People, errands, the board and the door of the Spire: every screen opened, every errand taken and handed in.
export default async (p) => {
  for (let i = 0; i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0)); i++) {
    await p.wait(300);
  }
  await p.wait(500);
  const H = 'const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;';
  const out = {};
  await p.eval(
    `
      ${H}
      while (u.busy) u.close(true);
      G.mode = 'hub';
      for (const k of ['wherry', 'hobb', 'selka', 'pip', 'elder']) ((G.save.folk ||= {})[k] ||= { n: 1 }).met = 1;
      g.hub();
    `,
  );
  await p.wait(1500);
  const M = process.env.PART || 'a';
  if (M === 'a') {
    out.folk = await p.eval(`${H} return G.folk.map(n=>n.id).join()`);
    await p.eval(`${H} u.folk(G.folk.find(n=>n.id==='tamsin'))`);
    await p.wait(700);
    await p.shot('h-new');
    await p.eval(`${H} document.querySelector('[data-a=yes]').click()`);
    await p.wait(300);
    await p.eval(`${H} g.quests.track('straw',{v:500}); u.close(true)`);
    await p.wait(500);
    out.track = await p.eval(`return document.querySelector('.track').innerText`);
    await p.eval(`${H} g.quests.track('straw',{v:500}); u.folk(G.folk.find(n=>n.id==='tamsin'))`);
    await p.wait(600);
    await p.shot('h-ready');
    out.gifts = await p.eval(
      `
        ${H}
        const Q = g.quests.QUESTS,
          o = [];
        const b4 = G.player.maxHp;
        for (const k in Q) {
          g.quests.accept(k);
          G.save.quests.on[k].n = Q[k].n;
          o.push(!!g.quests.handIn(k));
        }
        return o.filter(Boolean).length + ' gifts, life ' + b4 + ' to ' + G.player.maxHp;
      `,
    );
    await p.eval(
      `
        ${H}
        u.close(true);
        G.save.quests.done = { rounds: 1, edge: 1 };
        G.save.quests.on = { names: { n: 4 }, scrap: { n: 6 } };
        u.errands();
      `,
    );
    await p.wait(700);
    await p.shot('h-board');
  }
  if (M === 'c') {
    await p.eval(`${H} u.folk(G.folk.find(n=>n.id==='fen'))`);
    await p.wait(700);
    await p.shot('h-fen');
    await p.eval(`${H} u.close(true); u.errands()`);
    await p.wait(700);
    await p.shot('h-board');
    await p.eval(`${H} u.close(true); u.climb(()=>{})`);
    await p.wait(700);
    await p.shot('h-spire');
    out.end = await p.eval(
      `
        const i = document.querySelector('.gatep .in'),
          b = document.querySelector('.gatep .btn.big').getBoundingClientRect();
        return {
          scroll: i.scrollHeight - i.clientHeight,
          goIn: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)],
          screen: [innerWidth, innerHeight],
        };
      `,
    );
    await p.eval(
      `
        ${H}
        u.close(true);
        G.runStats = { time: 933, dmg: 22310, taken: 210, lvl: 6, flawless: 1, ash: 94, shards: 6 };
        u.climbEnd(
          {
            ...G.runStats,
            won: false,
            climb: 'full',
            floor: 6,
            of: 9,
            down: 5,
            by: 'Vharok',
            order: ['vesper', 'groth', 'hesk', 'twins', 'ossuar', 'vharok'],
          },
          () => {},
        );
      `,
    );
    await p.wait(700);
    await p.shot('h-over');
  }
  if (M === 'b') {
    await p.eval(
      `
        ${H}
        G.save.rush = { runs: 3, best: { short: 3, full: 5 }, clears: { short: 1 }, times: { short_med: 512 } };
        G.save.met = { vesper: 1, groth: 1, hesk: 1, twins: 1 };
        u.climb(() => {});
      `,
    );
    for (
      let i = 0;
      i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0));
      i++
    ) {
      await p.wait(300);
    }
    await p.wait(500);
    await p.shot('h-spire');
    await p.eval(
      `
        ${H}
        u.close(true);
        G.runStats = { time: 933, dmg: 22310, taken: 210, lvl: 6, flawless: 1, ash: 94, shards: 6 };
        u.climbEnd(
          {
            ...G.runStats,
            won: false,
            climb: 'full',
            floor: 6,
            of: 9,
            down: 5,
            by: 'Vharok',
            order: ['vesper', 'groth', 'hesk', 'twins', 'ossuar', 'vharok'],
          },
          () => {},
        );
      `,
    );
    await p.wait(700);
    await p.shot('h-over');
    await p.eval(
      `${H} u.close(true); G.save.quests.done={thorns:1,spores:1,water:1}; G.runStats=null; g.goTo('garden')`,
    );
    await p.wait(700);
    await p.eval(`__THREE_GAME_TEST_HOOKS__.G.rebloom()`);
    await p.wait(2600);
    await p.shot('h-bloom');
    await p.eval(`__THREE_GAME_TEST_HOOKS__.G.settings.x=1; const g=__THREE_GAME_TEST_HOOKS__; g.goTo('harbour')`);
    await p.wait(2600);
    await p.shot('h-harbour');
  }
  return out;
};
