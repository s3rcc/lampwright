// Boss close-ups for model review.  L=hesk,vesper node tests/cdp.mjs tests/boss.mjs --size 1500x1000 --url
// "http://localhost:5199/?debug"   P=pose name, V=front|side|back|play
export default async (p) => {
  const out = {};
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
  for (const id of (process.env.L || 'hesk').split(',')) {
    for (const v of (process.env.V || 'front').split(',')) {
      out[id + v] = await p.eval(
        `
          const g = __THREE_GAME_TEST_HOOKS__,
            G = g.G;
          g.seed(3);
          g.room(${process.env.R || 0}, 8, 'boss', undefined, { theme: '${process.env.TH || ''}' || undefined });
          G.run.state = 'x';
          G.run.type = 'x';
          const pl = G.player;
          for (let i = 0; i < 30; i++) g.sim(1 / 60);
          G.cutscene = 0;
          G.cine = null;
          G.bosses = null;
          G.enemies.forEach((e) => {
            e.dead = true;
            e.deadT = 9;
          });
          g.sim(1 / 60);
          pl.x = 9;
          pl.z = 1;
          pl.god = true;
          const t0 = performance.now();
          const e = g.spawnFoe('${id}', 0, 0, {});
          const ms = performance.now() - t0;
          e.def = {
            ...e.def,
            ai: function* () {
              while (1) yield;
            },
            init: null,
          };
          e.gen = null;
          const V = { front: 0.785, side: -0.6, back: 3.6, play: 0.785 }['${v}'];
          for (let i = 0; i < 90; i++) {
            e.yaw = 0.785;
            e.pn = ${process.env.P ? `'${process.env.P}'` : 'null'};
            g.sim(1 / 60);
          }
          G.shot = ${v === 'play' ? 'null' : `{x:0,y:e.h*.42,z:0,d:${process.env.D || '7+e.h*2.4'},pitch:${process.env.PITCH || 0.3},yaw:V,w:1}`};
          g.sim(1 / 60);
          g.R.scale = 1;
          g.R.targets();
          g.R.render(1 / 60);
          return {
            build: Math.round(ms),
            tris: Math.round(e.rig.main.geometry.index.count / 3),
            bones: e.rig.names.length,
          };
        `,
      );
      await p.wait(120);
      await p.shot(`boss-${id}-${v}`);
    }
  }
  return out;
};
