// The Lamphouse island from several places.  SPOTS="x,z;x,z" or default list
export default async (p) => {
  for (let i = 0; i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0)); i++) {
    await p.wait(300);
  }
  await p.wait(500);
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        G = g.G;
      while (g.ui.busy) g.ui.close(true);
      G.mode = 'hub';
      g.R.zoomT = 1;
      for (const k of ['wherry', 'hobb', 'selka', 'pip', 'elder']) ((G.save.folk ||= {})[k] ||= { n: 1 }).met = 1;
      g.hub();
    `,
  );
  await p.wait(2600);
  const S = (process.env.SPOTS || '1.5,3').split(';');
  const out = {};
  for (const [i, s] of S.entries()) {
    const [x, z, zoom] = s.split(',').map(Number);
    out[s] = await p.eval(
      `
        const g = __THREE_GAME_TEST_HOOKS__,
          G = g.G,
          q = G.player;
        q.x = ${x};
        q.z = ${z};
        q.gy = q.vy = G.arena.hAt(${x}, ${z});
        if (${zoom || 0}) g.R.zoomT = ${zoom || 1};
        g.R.camera(0.016, true);
        return g.G.calls;
      `,
    );
    await p.wait(+process.env.W || 1500);
    await p.shot(`${process.env.NAME || 'isle'}-${i}`);
  }
  out.d = await p.eval(`return __THREE_GAME_DIAGNOSTICS__.state`);
  return out;
};
