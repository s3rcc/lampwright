// The Last Ferry. PART=look: the quay, the road, a landing, with pictures. PART=run: a whole voyage with foes dropped
// quickly. PART=star: the last stand alone. PART=sink: the hull gives way. PART=back: a voyage that was left goes on.
// PART=tour: pictures along a whole stretch, to look at a place. THEME=caverns, SEED=3 and LEG=2 choose the map.
const PART = process.env.PART || 'run';
const THEME = process.env.THEME; // of the Undercroft: caverns, catacombs or cells
const H = 'const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;';

const TAKE = `
  const b = document.querySelector(
    '.modal:last-child [data-a=t]:not(:disabled), .modal:last-child [data-a=b]:not(:disabled), .modal:last-child [data-a=ok]',
  );
  b?.click();
`;

export default async (p) => {
  for (let i = 0; i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0)); i++) {
    await p.wait(300);
  }
  await p.wait(500);
  const out = { wrong: [] };
  const need = (ok, what) => ok || out.wrong.push(what);
  const run = (js) => p.eval(`${H} ${js}`);
  await run(`
    while (u.busy) u.close(true);
    G.mode = 'hub';
    g.R.zoomT = 1;
    g.seed(${+process.env.SEED || 7});
    g.voyage({ level: '${process.env.LEVEL || 'med'}' });
  `);
  await p.wait(1900);
  if (THEME) {
    await run(`
      Object.assign(G.run.chart.legs[0][0], { theme: '${THEME}', seed: ${+process.env.SEED || 7} });
      G.run.leg = 0;
      g.modes.enter({ type: 'voyage', pick: 0 });
      g.R.fade = g.R.fadeT = 0;
    `);
    await p.wait(400);
  }
  const now = () =>
    run(`
      const r = G.run, F = r?.ferry, q = G.player, d = G.arena.deck;
      return r && { type: r.type, state: r.state, leg: r.leg, depth: r.depth, going: F?.going, s: F && +F.s.toFixed(1),
        pace: F && +F.pace.toFixed(2), stop: F?.stop, wave: r.wave, hull: r.hull?.map((v) => +v.toFixed(2)),
        star: r.star && { turn: r.star.turn, done: +r.star.done.toFixed(2) },
        casks: F?.casks.map((c) => c.at), hp: Math.round(q.hp), far: d && +Math.hypot(d.x - q.x, d.z - q.z).toFixed(1),
        foes: G.enemies.filter((e) => !e.dead).length, boards: G.enemies.filter((e) => !e.dead && e.boards).length,
        fell: !!G.arena.fell, chests: G.interactables.filter((i) => i.gift).length, carry: r.carry.length,
        doors: r.doors.map((x) => x.t.type), open: r.doors.filter((x) => x.open).length };
    `);
  const go = (n) => run(`g.advance(${n})`);
  const use = (mark) =>
    run(`
      const it = G.interactables.find((i) => i.mark === '${mark}' && i.r > 0), q = G.player;
      if (!it) return false;
      q.x = it.x; q.z = it.z; q.gy = G.arena.hAt(q.x, q.z);
      it.act();
      return true;
    `);

  /** what somebody on foot would do: stay on board, fetch oil, drop foes */
  const step = (kill) =>
    run(`
      const F = G.run.ferry, q = G.player, d = G.arena.deck;
      q.god = true;
      if (${kill}) for (const e of G.enemies) if (!e.dead && e.spawnT <= 0) g.hit(e, 99999, {});
      const it = (mark) => G.interactables.find((i) => i.mark === mark && i.r > 0);
      const to = (o) => { q.x = o.x; q.z = o.z; q.gy = G.arena.hAt(q.x, q.z); };
      if (F.going === 'moored') { const bell = it('anchor'); if (bell) { to(bell); bell.act(); } } // there from the first frame on
      else if (F.going === 'dry') {
        // a cask fills only while somebody stays beside it
        const low = F.casks.find((c) => c.at === 'seep' && c.full < 1);
        const o = it('tide') || it('anchor');
        if (low) to(G.arena.river.stops.flatMap((q) => q.seeps)[low.seep]);
        else if (o) { to(o); o.act(); }
      }
      g.advance(30);
    `);

  await go(60); // what can be used is known from the first frame on
  if (PART === 'tour') {
    const name = (n) => `u-${THEME || 'any'}${process.env.SEED || ''}-${n}`;
    const long = await run('return G.arena.river.path.length');
    const see = async (n, js) => {
      await run(`
        const q = G.player, V = G.arena.river; q.god = true; G.run.plan = [[]];
        for (const e of G.enemies) if (!e.dead) g.hit(e, 99999, {});
        ${js}
        q.gy = G.arena.hAt(q.x, q.z);
      `);
      await go(0.9);
      await p.wait(1200);
      await p.shot(name(n));
    };
    const at = (s, d) => `const c = V.path[${Math.round(s)}]; G.run.ferry.s = ${Math.round(s)}; q.x = c.x - Math.cos(c.a) * ${d}; q.z = c.z + Math.sin(c.a) * ${d};`; // prettier-ignore
    await see('0', '');
    for (const [i, k] of [0.24, 0.46, 0.8].entries()) await see(i + 1, at(long * k, i % 2 ? -4 : 4));
    await see('vault', 'const w = V.coves[0]; q.x = w.x + 1.6; q.z = w.z + 1.6;');
    out.load = await run(
      'return { triangles: g.R.r.info.render.triangles, calls: g.R.r.info.render.calls, fell: !!G.arena.fell }',
    );
    return out;
  }

  if (PART === 'look') {
    const before = await now();
    out.before = before;
    need(before.type === 'voyage' && before.state === 'quiet' && before.going === 'moored', 'the ferry waits');
    need(before.chests === 3, 'three gifts');
    need(!before.fell, 'the ground was made');
    await p.shot('y-quay');
    await run(`G.player.god = true;`);
    await use('anchor');
    await go(4);
    const begun = await now();
    need(begun.state === 'fight' && begun.going === 'sail', 'the bell begins it');
    need(begun.carry === 3, 'gifts nobody took are kept');
    await go(240);
    const on = await now();
    out.on = on;
    need(on.s > before.s + 3, 'it moves');
    need(on.far < 3.5, 'and takes its hero along');
    await p.shot('y-sail');
    await go(400);
    await p.shot('y-board');
    out.later = await now();
    for (let i = 0; i < 160 && (await now()).going !== 'dry'; i++) await step(true);
    const dry = await now();
    out.dry = dry;
    need(dry.going === 'dry', 'it runs dry at the landing');
    await go(30);
    await p.shot('y-landing');
    await use('anchor');
    await go(2);
    await use('tide');
    await go(60);
    await p.shot('y-filling');
    out.fill = await now();
    need(out.fill.casks.includes('seep'), 'a cask is filling');
    // from above
    await run(`g.R.zoomT = 2.6; g.R.zoom = 2.6;`);
    await go(5);
    await p.shot('y-above');
  }

  if (PART === 'run' || PART === 'star') {
    const pages = [];
    if (PART === 'star') {
      await run(`G.run.leg = 3; g.modes.enter({ type: 'star' }); g.R.fade = g.R.fadeT = 0;`);
      await go(40);
      await p.shot('y-star0');
    }
    const t0 = Date.now();
    let shots = 0;
    for (let i = 0; i < 900 && Date.now() - t0 < 150e3; i++) {
      const q = await now();
      if (!q || q.state === 'won') break;
      const page = `${q.type}${q.leg}`;
      if (pages[pages.length - 1]?.page !== page) pages.push({ page, ...q });
      if (await run('return u.busy')) {
        await run(TAKE);
        await p.wait(60);
        continue;
      }
      if (!q.open && (q.state === 'quiet' || q.state === 'fight')) {
        if (q.going) await step(q.state === 'fight');
        else await go(20);
        if (q.type === 'star' && q.star && shots <= q.star.turn && q.star.done > 0.3) {
          shots = q.star.turn + 1;
          await go(20);
          await p.shot(`y-star${shots}`);
        }
        continue;
      }
      if (q.open) {
        await run(`
          const d = G.run.doors.find((x) => x.open), q = G.player;
          q.x = d.d.x; q.z = d.d.z; q.gy = G.arena.hAt(q.x, q.z);
          const it = G.interactables.filter((i) => i.r > 0 && !i.gift).sort((a, b) => Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z))[0];
          it?.act();
        `);
        await p.wait(900);
        continue;
      }
      await run(
        `const c = G.interactables.find((i) => i.gift); if (c) { G.player.x = c.x; G.player.z = c.z; c.act(); }`,
      );
      await go(20);
    }
    out.pages = pages.map((q) => `${q.page} hull ${q.hull} doors ${q.doors} fell ${q.fell}`);
    out.end = await now();
    need(out.end?.state === 'won', 'the star comes home');
    await p.wait(6000);
    await p.shot('y-end');
    out.text = await run(`return document.querySelector('.modal')?.innerText.slice(0, 400)`);
    out.save = await run('return G.save.voyage');
  }

  if (PART === 'sink') {
    await use('anchor');
    await go(10);
    await run(`G.player.god = true; G.run.hull = [0, 0, 0.0001]; `);
    await run(`G.run.hull = [0, 0, 0]; g.advance(3)`);
    await p.wait(4500);
    await p.shot('y-sunk');
    out.text = await run(`return document.querySelector('.modal')?.innerText.slice(0, 400)`);
    need(/ferry/i.test(out.text || ''), 'the end is told');
  }

  if (PART === 'back') {
    await use('anchor');
    await go(200);
    const q = await now();
    await run(`g.leaveRun()`);
    await p.wait(1500);
    out.waiting = await run('return G.save.run && { place: G.save.run.place, d: G.save.run.d, chart: !!G.save.run.run.chart, ferry: G.save.run.run.ferry ?? null }'); // prettier-ignore
    need(out.waiting?.place === 'voyage' && out.waiting.chart && !out.waiting.ferry, 'the voyage waits');
    await p.reload?.();
    out.q = q;
  }
  return out;
};
