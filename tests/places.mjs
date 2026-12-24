// The lights of places (gate, gift, tower, great lamp, ping) and the blasts on the floor, each with the ring of
// the area it hits, to see that both lie on the ground. TAG names the shots.
export default async (p) => {
  const T = process.env.TAG || 'now';
  const run = (s) => p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G; ${s}`);
  const quiet = `document.querySelector('#ui').style.display = 'none';`;
  const see = async (n) => {
    await run(`${quiet} g.R.render(1 / 60); g.ui.tick();`);
    await p.wait(60);
    await p.shot(`place-${T}-${n}`);
  };
  await run(`while (g.ui.busy) g.ui.close(true); g.hub();`);
  await p.wait(1200);
  await run(`while (g.ui.busy) g.ui.close(true); g.hold(true); for (let i = 0; i < 60; i++) g.sim(1 / 60);`);
  await see('hub');
  await run(`G.player.x = -1.5; G.player.z = -1.5; for (let i = 0; i < 90; i++) g.sim(1 / 60);`);
  await see('hubgate');
  await run(`G.player.x = -31; G.player.z = 23.5; for (let i = 0; i < 90; i++) g.sim(1 / 60);`);
  await see('spire');
  await run(`g.start(); for (let i = 0; i < 60; i++) g.sim(1 / 60);`);
  // a chamber with its gift taken: the gates stand open
  await run(`g.seed(4); g.room(0, 2, 'combat'); for (let i = 0; i < 40; i++) g.sim(1 / 60);
    let n = 0;
    while (!G.interactables.some((i) => i.gift) && n++ < 1800) { g.sim(1 / 60); for (const e of G.enemies) if (!e.dead && n % 20 === 0) g.hit(e, 1e6, 'attack', {}); G.run.owed.length = 0; }
    for (let i = 0; i < 70; i++) g.sim(1 / 60);
    const c = G.interactables.find((i) => i.gift); G.player.x = c.x + 2; G.player.z = c.z + 1.5; for (let i = 0; i < 40; i++) g.sim(1 / 60);`);
  await see('gift');
  await run(`const { openDoors } = await import('/src/game/run/doors.js'); openDoors(); for (let i = 0; i < 30; i++) g.sim(1 / 60);
    const d = G.run.doors[0].d; G.player.x = d.x - d.nx * 4; G.player.z = d.z - d.nz * 4; for (let i = 0; i < 70; i++) g.sim(1 / 60);`);
  await see('gate');
  // blasts of 2.5 paces, a quarter of a second in
  const L = [
    ['boom', 1, 0.42, 0.12],
    ['plasma', 0.6, 0.5, 1],
    ['dark', 0.69, 0.38, 1],
    ['snow', 0.5, 0.91, 1],
    ['splash', 0.18, 0.6, 1],
    ['smite', 1, 0.78, 0.35],
    ['shatter', 0.5, 0.91, 1],
    ['strike', 1, 0.88, 0.3],
    ['poof', 0.75, 0.5, 1],
  ];
  await run(`g.seed(3); g.room(2, 2, 'combat'); G.run.state = 'x'; for (let i = 0; i < 40; i++) g.sim(1 / 60);
    G.enemies.forEach((e) => { e.dead = true; e.deadT = 9; }); for (let i = 0; i < 30; i++) g.sim(1 / 60);
    const pl = G.player, c = document.createElement('canvas'), W = 420, N = ${L.length};
    c.width = W * N; c.height = 330 * 3; const x = c.getContext('2d'); x.font = '22px sans-serif'; x.fillStyle = '#fff';
    const L = ${JSON.stringify(L)};
    for (let k = 0; k < N; k++) {
      const [n, a, b, d] = L[k], C = [a * a, b * b, d * d];
      let t = 0;
      g.fx.clear();
      g.fx.px(n, pl.x - 1, 0.1, pl.z - 1, C, g.fx.fit(n, 2.5));
      [6, 14, 26].forEach((to, r) => {
        while (t < to) { g.sim(1 / 60); t++; if (t === to) break; }
        g.fx.ring(pl.x - 1, pl.z - 1, 2.5, [1, 1, 1], 0.5, 0.05);
        g.sim(1e-4); g.fx.ring(pl.x - 1, pl.z - 1, 2.5, [1, 1, 1], 0.5, 0.05); g.R.render(1e-4);
        const cv = document.querySelector('#c'), q = g.R.toScreen(pl.x - 1, 0, pl.z - 1);
        const s = cv.width / innerWidth;
        x.drawImage(cv, (q.x - 190) * s, (q.y - 185) * s, 380 * s, 300 * s, k * W, r * 330, W, 330);
      });
      x.fillText(n, k * W + 10, 26);
      for (let i = 0; i < 110; i++) g.sim(1 / 60);
    }
    c.id = 'strip'; c.style = 'position:fixed;left:0;top:0;width:100vw;z-index:9999;background:#000'; document.body.append(c);`);
  await p.wait(80);
  await p.shot(`place-${T}-blasts`);
  return 'ok';
};
