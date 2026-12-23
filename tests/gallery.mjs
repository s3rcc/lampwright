// Model close-ups: six foes per realm, minibosses, bosses, hero with each weapon.
export default async (p) => {
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__;
      while (g.ui.busy) g.ui.close(true);
      g.G.mode = 'hub';
      g.hold(true);
      document.querySelector('#ui').style.display = 'none';
      g.start();
      for (let i = 0; i < 60; i++) g.sim(1 / 60);
    `,
  );
  const L = {
    wood: [0, ['husk', 'thornling', 'sporecap', 'wisp', 'brute', 'moth']],
    brass: [1, ['cogwheel', 'sentinel', 'bombard', 'hound', 'duelist', 'priest']],
    abyss: [2, ['jelly', 'eelcaster', 'harpooner', 'crab', 'knight', 'watcher']],
    minis: [0, ['rootmother', 'colossus', 'maw']],
    bosses: [2, ['hesk', 'cinder', 'rime', 'orrhal']],
  };
  for (const [n, [r, l]] of Object.entries(L)) {
    const big = l.length < 5;
    await p.eval(
      `
        const g = __THREE_GAME_TEST_HOOKS__,
          G = g.G;
        g.seed(3);
        g.room(${r}, 8, 'boss');
        G.run.state = 'x';
        G.run.type = 'x';
        const pl = G.player;
        for (let i = 0; i < 30; i++) g.sim(1 / 60);
        G.cutscene = 0;
        pl.x = 0;
        pl.z = ${big ? 7 : 4.2};
        pl.yaw = pl.aim = 0.785;
        G.enemies.forEach((e) => {
          e.dead = true;
          e.deadT = 9;
        });
        g.sim(1 / 60);
        const l = ${JSON.stringify(l)};
        const S = ${big ? 5.2 : 2.7};
        l.forEach((id, i) => {
          const o = (i - (l.length - 1) / 2) * S;
          const e = g.spawnFoe(id, o * 0.707, -o * 0.707, { quick: true });
          e.stun = 0;
          e.def = {
            ...e.def,
            ai: function* () {
              while (1) yield;
            },
          };
          e.gen = null;
        });
        g.R.zoomT = ${big ? 0.74 : 0.5};
        G.camTarget = { x: 0, z: 0, w: 1 };
        for (let i = 0; i < 70; i++) {
          g.sim(1 / 60);
          G.enemies.forEach((e) => {
            e.yaw = 0.785;
            e.pn = null;
          });
        }
        g.R.zoomT = ${big ? 0.74 : 0.5};
        g.R.zoom = g.R.zoomT;
        g.R.camera(0, true);
        g.sim(1 / 60);
        g.R.render(1 / 60);
      `,
    );
    await p.wait(150);
    await p.shot('gallery-' + n);
  }
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        G = g.G;
      g.R.zoomT = 0.24;
      G.camTarget = { x: G.player.x, z: G.player.z, w: 1 };
      G.enemies.forEach((e) => {
        e.dead = true;
        e.deadT = 9;
      });
      for (let i = 0; i < 60; i++) {
        G.player.yaw = 0.785;
        g.sim(1 / 60);
      }
      g.R.render(1 / 60);
    `,
  );
  await p.wait(150);
  await p.shot('gallery-hero');
  return 'ok';
};
