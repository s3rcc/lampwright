// What one frame costs, the same fight each time: every step timed apart (rules, drawing until the card is done), with
// what was new in the slowest ones. TH: hall, N: frames.
const REALM = { chapel: 0, hollow: 0, briar: 0, tombs: 1, foundry: 1, archive: 1, reef: 2, wreck: 2, trench: 2 };
export default async (p) => {
  const th = process.env.TH || 'foundry';
  return p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__, G = g.G, R = g.R, gl = R.r.getContext(), px = new Uint8Array(4);
    while (g.ui.busy) g.ui.close(true);
    G.mode = 'hub';
    g.hold(true);
    g.start();
    for (let i = 0; i < 60; i++) g.sim(1 / 60);
    g.seed(5);
    g.room(${REALM[th]}, 8, 'boss', undefined, { theme: '${th}' });
    for (let i = 0; i < 1200 && (!G.bosses || G.cine); i++) g.sim(1 / 60);
    G.player.god = true;
    const F = [];
    const t00 = performance.now();
    for (let i = 0; i < ${+process.env.N || 700} && performance.now() - t00 < 38000; i++) {
      const b = R.r.info.programs.length, x = R.r.info.memory.textures, q = R.r.info.memory.geometries;
      const t0 = performance.now();
      g.sim(1 / 30);
      const t1 = performance.now();
      R.render(1 / 30);
      const t2 = performance.now();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const t3 = performance.now();
      F.push([i, t1 - t0, t2 - t1, t3 - t2, R.r.info.programs.length - b, R.r.info.memory.textures - x, R.r.info.memory.geometries - q]);
    }
    const pc = (k, z) => +F.map((f) => f[k]).sort((a, b) => a - b)[(F.length * z) | 0].toFixed(1);
    const sum = (f) => f[1] + f[2] + f[3];
    g.hold(false);
    return JSON.stringify({
      frames: F.length,
      rules: [pc(1, 0.5), pc(1, 0.95)],
      submit: [pc(2, 0.5), pc(2, 0.95)],
      card: [pc(3, 0.5), pc(3, 0.95)],
      slowest: [...F].sort((a, b) => sum(b) - sum(a)).slice(0, 6).map((f) => f.map((v) => +v.toFixed(0)).join(' ')),
    });
  `);
};
