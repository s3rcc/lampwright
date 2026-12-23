// The gift at the end of a chamber: lands, waits, opens, is taken; plus the ring and the arrow under the hero.
export default async (p) => {
  const run = (s) => p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input; ${s}`);
  const out = {};
  const see = async (n) => {
    await run(`g.R.render(1 / 60); g.ui.tick();`);
    await p.shot('chest-' + n);
  };
  await run(`while (g.ui.busy) g.ui.close(true); G.mode = 'hub'; g.hold(true); g.start(); for (let i = 0; i < 60; i++) g.sim(1 / 60);
    g.seed(${process.env.SEED || 4}); g.room(${process.env.REALM || 0}, 2, 'combat'); for (let i = 0; i < 40; i++) g.sim(1 / 60);
`);
  out.cleared = await run(`
    let n = 0;
    while (!G.interactables.some((i) => i.gift) && n < 1800) { g.sim(1 / 60); n++; for (const e of G.enemies) if (!e.dead && n % 20 === 0) g.hit(e, 1e6, 'attack', {}); G.run.owed.length = 0; if (g.ui.busy) return 'menu ' + n; }
    return [n, G.run.state, G.interactables.map((i) => i.label).join()];`);
  await run(
    `for (let i = 0; i < 9; i++) g.sim(1 / 60); document.querySelectorAll('.big, .banner, .title, .toast').forEach((e) => (e.style.opacity = 0));`,
  );
  await see('1-falls');
  await run(`for (let i = 0; i < 60; i++) g.sim(1 / 60);`);
  await see('2-waits');
  out.near = await run(`const it = G.interactables.find((i) => i.gift); const pl = G.player;
    pl.x = it.x + 1; pl.z = it.z + 1; for (let i = 0; i < 30; i++) g.sim(1 / 60);
    return [Math.hypot(pl.x - it.x, pl.z - it.z).toFixed(2), G.interact === it];`);
  await see('3-near');
  out.opened =
    await run(`I.down('interact'); g.sim(1 / 60); I.up('interact'); const r = [G.interact?.label || 'none', !!G.run.taking, g.ui.busy];
    for (let i = 0; i < 9; i++) g.sim(1 / 60); return r;`);
  await see('4-opens');
  out.choice = await run(`for (let i = 0; i < 30; i++) g.sim(1 / 60); return g.ui.busy;`);
  await p.wait(500);
  await see('5-choice');
  out.taken = await run(`document.querySelector('#modals .modal:last-child button')?.click(); return 1;`);
  await p.wait(700);
  out.after = await run(
    `for (let i = 0; i < 90; i++) g.sim(1 / 60); return [g.ui.busy, G.run.taking, G.run.state, G.interactables.length];`,
  );
  await see('6-after');
  return out;
};
