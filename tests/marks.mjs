// The ring and arrow under the hero and the two mouse cursors, on every kind of floor.
export default async (p) => {
  const run = (s) => p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G; ${s}`);
  const put = (
    img,
    x,
    y,
    hx,
    hy,
  ) => `{ const i = new Image(); i.src = '/src/assets/ui/${img}.png'; i.className = 'fakecur';
    i.style.cssText = 'position:fixed;z-index:9999;left:${x - hx}px;top:${y - hy}px'; document.body.append(i); }`;
  await run(`while (g.ui.busy) g.ui.close(true); g.hub();`);
  await p.wait(1500);
  await run(`while (g.ui.busy) g.ui.close(true); g.hold(true); G.player.x += 2.5; G.player.z += 2.5; for (let i = 0; i < 90; i++) g.sim(1 / 60); g.R.render(1 / 60);
    ${put('aim', 760, 240, 24, 24)} ${put('cursor', 520, 260, 5, 5)}`);
  await p.wait(300);
  await p.shot('mark-hub');
  await run(`g.start(); for (let i = 0; i < 40; i++) g.sim(1 / 60);`);
  for (const r of [0, 1, 2]) {
    await run(
      `g.seed(7); g.room(${r}, 2, 'combat'); for (let i = 0; i < 240; i++) g.sim(1 / 60); document.querySelectorAll('.fakecur').forEach((e) => (e.style.display = 'none')); g.R.render(1 / 60);`,
    );
    await p.shot('mark-' + r);
  }
  return run(`return { tris: g.R.r.info.render.triangles };`);
};
