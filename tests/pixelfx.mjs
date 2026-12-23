// PixelFX layer: one sheet of all 15 effects, then the same seeded fight with the layer on and off.
export default async (p) => {
  await p.wait(600);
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
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        G = g.G;
      g.seed(3);
      g.room(2, 2, 'combat');
      G.run.state = 'x';
      for (let i = 0; i < 40; i++) g.sim(1 / 60);
      G.enemies.forEach((e) => {
        e.dead = true;
        e.deadT = 9;
      });
      for (let i = 0; i < 30; i++) g.sim(1 / 60);
      const pl = G.player;
      const c = document.createElement('canvas');
      c.width = 1920;
      c.height = 1080;
      const x = c.getContext('2d');
      x.font = '20px sans-serif';
      const L = [
        ['hit', 1, 0.42, 0.16],
        ['crit', 1, 0.76, 0.23],
        ['block', 1, 0.8, 0.3],
        ['boom', 1, 0.42, 0.12],
        ['plasma', 1, 0.88, 0.3],
        ['dark', 0.69, 0.38, 1],
        ['shatter', 0.5, 0.91, 1],
        ['snow', 0.5, 0.91, 1],
        ['zap', 1, 0.88, 0.3],
        ['strike', 1, 0.88, 0.3],
        ['poof', 0.75, 0.5, 1],
        ['heal', 0.42, 1, 0.63],
        ['smite', 1, 0.78, 0.35],
        ['spark', 1, 0.65, 0.78],
        ['splash', 0.18, 0.6, 1],
      ];
      let k = 0;
      for (const [n, r, gg, b] of L) {
        g.fx.clear();
        g.fx.px(n, pl.x - 1, 0.1, pl.z - 1, [r * r, gg * gg, b * b], 0.042);
        for (let i = 0; i < 9; i++) g.sim(1 / 60);
        g.R.render(1 / 60);
        const cv = document.querySelector('#c'),
          q = g.R.toScreen(pl.x - 1, 1.4, pl.z - 1);
        x.drawImage(cv, q.x - 240, q.y - 135 - 40, 480, 270, (k % 4) * 480, (k >> 2) * 270, 480, 270);
        x.fillStyle = '#fff';
        x.fillText(n, (k % 4) * 480 + 10, (k >> 2) * 270 + 24);
        k++;
        for (let i = 0; i < 110; i++) g.sim(1 / 60);
      }
      c.id = 'strip';
      c.style = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99';
      document.body.append(c);
    `,
  );
  await p.wait(80);
  await p.shot('px-all');
  await p.eval(`document.querySelector('#strip').remove()`);
  for (const on of [true, false]) {
    for (const [n, r, w, bo] of [
      ['fight', 0, 'maren', 'ember'],
      ['frost', 1, 'bram', 'frost'],
    ]) {
      await p.eval(
        `
          const g = __THREE_GAME_TEST_HOOKS__,
            G = g.G;
          G.settings.pixelfx = ${on};
          g.seed(9);
          g.room(${r}, 3, 'combat');
          G.run.state = 'x';
          const pl = G.player;
          pl.setHero('${w}');
          pl.recalc();
          for (let i = 0; i < 40; i++) g.sim(1 / 60);
          G.enemies.forEach((e) => {
            e.dead = true;
            e.deadT = 9;
          });
          for (let i = 0; i < 30; i++) g.sim(1 / 60);
          for (let i = 0; i < 6; i++)
            g.spawnFoe(${r} ? 'duelist' : 'husk', pl.x - 1.6 + (i % 3) * 1.1, pl.z - 1.8 - (i > 2 ? 1.3 : 0), {
              quick: true,
              hpm: i % 2 ? 0.4 : 3,
            });
          g.input.touch = true;
          for (let i = 0; i < 78; i++) {
            pl.inv = 9;
            pl.aim = Math.atan2(-1, -1.6);
            if (i > 34 && i % 9 === 0) g.input.down('attack');
            if (i % 9 === 5) g.input.up('attack');
            g.sim(1 / 60);
          }
          g.R.render(1 / 60);
        `,
      );
      await p.wait(60);
      await p.shot(`px-${n}-${on ? 'on' : 'off'}`);
    }
  }
  return 'ok';
};
