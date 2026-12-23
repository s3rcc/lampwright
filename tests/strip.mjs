// Motion strips: 8 frames of one move, cropped around the hero.  LIST=maren:attack,ilse:special node
// tests/cdp.mjs tests/strip.mjs --size 1280x720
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
  for (const it of (process.env.LIST || 'maren:attack').split(',')) {
    const [w, act, hold = 0, every = 4, from = 3] = it.split(':');
    await p.eval(
      `
        const g = __THREE_GAME_TEST_HOOKS__,
          G = g.G;
        g.seed(2);
        g.room(${process.env.REALM || 0}, 2, 'combat');
        G.run.state = 'x';
        const pl = G.player;
        pl.setHero('${w}');
        pl.recalc();
        pl.nova = 100;
        pl.lumen = 99;
        for (let i = 0; i < 50; i++) g.sim(1 / 60);
        g.input.touch = true;
        const a = pl.x - 3,
          b = pl.z - 3;
        for (let i = 0; i < 3; i++)
          g.spawnFoe('husk', pl.x - 3.2 + i * 1.3, pl.z - 1.2 - i * 0.6, { quick: true, hpm: 50 });
        for (let i = 0; i < 40; i++) {
          g.sim(1 / 60);
          G.enemies.forEach((e) => {
            e.stun = 9;
          });
        }
        pl.aim = pl.yaw = Math.atan2(-1.9, -1.8);
        const c = document.createElement('canvas');
        c.width = 1920;
        c.height = 720;
        const x = c.getContext('2d');
        let k = 0;
        g.input.down('${act}');
        for (let i = 0; k < 8 && i < 300; i++) {
          if (i === Math.max(2, ${hold} * 60)) g.input.up('${act}');
          g.sim(1 / 60);
          if (i >= ${hold} * 60 * 0.0 + ${from} + ${hold} * 60 * (${hold} ? 1 : 0) - (${hold} ? 12 : 0) && i % ${every} === 0) {
            g.R.render(1 / 60);
            const cv = document.querySelector('#c'),
              q = g.R.toScreen(pl.x, 1, pl.z);
            const W = 480,
              H = 360;
            x.drawImage(cv, q.x - W / 2 - 20, q.y - H / 2 - 10, W, H, (k % 4) * 480, (k >> 2) * 360, 480, 360);
            k++;
          }
        }
        g.input.up('${act}');
        document.querySelector('#strip')?.remove();
        c.id = 'strip';
        c.style = 'position:fixed;left:0;top:0;width:1280px;height:480px;z-index:99';
        document.body.append(c);
      `,
    );
    await p.wait(60);
    const n = `strip-${w}-${act}${+hold ? '-omega' : ''}`;
    const r = await p.eval(`return document.querySelector('#strip').toDataURL('image/jpeg',.85).split(',')[1]`);
    (await import('node:fs')).writeFileSync('artifacts/shots/' + n + '.jpg', Buffer.from(r, 'base64'));
  }
  return 'ok';
};
