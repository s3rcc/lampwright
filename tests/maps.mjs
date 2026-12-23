// Captures of generated chambers: node tests/maps.mjs via cdp.mjs. MAPS='[["wood","chapel","court",42]]' to
// choose; ZOOM to pull back.
const ALL = [
  ['wood', 'chapel', 'court', 1],
  ['wood', 'hollow', 'isles', 2],
  ['wood', 'briar', 'terrace', 3],
  ['brass', 'tombs', 'split', 4],
  ['brass', 'foundry', 'ring', 5],
  ['brass', 'archive', 'dais', 6],
  ['abyss', 'reef', 'crescent', 7],
  ['abyss', 'wreck', 'causeway', 8],
  ['abyss', 'trench', 'hill', 9],
];

export default async (p) => {
  const out = [];
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__;
      while (g.ui.busy) g.ui.close(true);
      g.G.mode = 'hub';
      g.hold(true);
      ${process.env.HUD ? '' : "document.querySelector('#ui').style.display='none';"}
      g.start();
      for (let i = 0; i < 60; i++) g.sim(1 / 60);
    `,
  );
  for (const [realm, theme, pattern, seed] of process.env.MAPS ? JSON.parse(process.env.MAPS) : ALL) {
    const R = ['wood', 'brass', 'abyss'].indexOf(realm);
    out.push(
      await p.eval(
        `
          const g = __THREE_GAME_TEST_HOOKS__,
            G = g.G;
          g.seed(${seed});
          const t0 = performance.now();
          g.room(${R}, ${process.env.ROOM || 3}, 'combat', undefined, { theme: '${theme}', pattern: '${pattern}' });
          const ms = performance.now() - t0;
          G.player.god = true;
          const N = ${process.env.FIGHT ? 150 : 40};
          for (let i = 0; i < N; i++) g.sim(1 / 60);
          const Z = ${process.env.ZOOM || 1.75};
          g.R.zoomT = g.R.zoom = Z;
          if (Z > 1.3) G.camTarget = { x: G.arena.cx, z: G.arena.cz, w: 1 };
          for (let i = 0; i < 4; i++) {
            g.R.zoom = Z;
            g.sim(1 / 60);
          }
          g.R.camera(0, true);
          g.sim(1 / 600);
          g.R.render(1 / 60);
          g.R.zoomT = 1;
          return {
            theme: '${theme}',
            pat: G.arena.pattern,
            ms: Math.round(ms),
            calls: g.R.r.info.render.calls,
            tris: g.R.r.info.render.triangles,
            foes: G.enemies.length,
          };
        `,
      ),
    );
    await p.wait(120);
    await p.shot(`map-${theme}-${pattern}${process.env.TAG || ''}`);
  }
  return out;
};
