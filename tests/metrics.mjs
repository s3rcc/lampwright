// Image metrics from the threejs-game-skills visual scorecard, measured on live fight frames.
export default async (p) => {
  const out = {};
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__;
      while (g.ui.busy) g.ui.close(true);
      g.G.mode = 'hub';
      g.hold(true);
      g.start();
      for (let i = 0; i < 60; i++) g.sim(1 / 60);
    `,
  );
  for (const [n, r, room, t, fr] of [
    ['wood', 0, 6, 'elite', 200],
    ['brass', 1, 6, 'combat', 200],
    ['abyss', 2, 6, 'elite', 200],
    ['hesk', 0, 8, 'boss', 330],
    ['twins', 1, 8, 'boss', 380],
    ['orrhal', 2, 8, 'boss', 380],
  ]) {
    out[n] = await p.eval(
      `
        const g = __THREE_GAME_TEST_HOOKS__,
          G = g.G;
        g.seed(9);
        g.room(${r}, ${room}, '${t}');
        for (let i = 0; i < ${fr}; i++) {
          const q = G.player;
          q.inv = 0.2;
          g.input.touch = true;
          const e = G.enemies.find((v) => !v.dead);
          if (e && i > ${fr} - 90) {
            const d = Math.hypot(e.x - q.x, e.z - q.z);
            if (d > 2 + e.r) {
              q.x += ((e.x - q.x) / d) * 0.14;
              q.z += ((e.z - q.z) / d) * 0.14;
            }
            q.aim = Math.atan2(e.x - q.x, e.z - q.z);
            if (i % 8 === 0) g.input.down('attack');
            if (i % 8 === 4) g.input.up('attack');
          }
          g.sim(1 / 60);
          g.ui.tick();
        }
        g.R.render(1 / 60);
        const c = document.createElement('canvas');
        c.width = 480;
        c.height = 270;
        const x = c.getContext('2d');
        x.drawImage(document.querySelector('#c'), 0, 0, 480, 270);
        const d = x.getImageData(0, 0, 480, 270).data,
          h = new Map(),
          L = new Float32Array(480 * 270);
        for (let i = 0; i < L.length; i++) {
          const a = d[i * 4],
            b = d[i * 4 + 1],
            e = d[i * 4 + 2];
          const k = ((a >> 5) << 6) | ((b >> 5) << 3) | (e >> 5);
          h.set(k, (h.get(k) || 0) + 1);
          L[i] = 0.2126 * a + 0.7152 * b + 0.0722 * e;
        }
        let H = 0,
          mx = 0;
        for (const v of h.values()) {
          const q = v / L.length;
          H -= q * Math.log2(q);
          mx = Math.max(mx, q);
        }
        let ed = 0;
        for (let y = 1; y < 269; y++)
          for (let i = 1; i < 479; i++) {
            const o = y * 480 + i,
              gx = L[o + 1] - L[o - 1],
              gy = L[o + 480] - L[o - 480];
            if (Math.hypot(gx, gy) > 40) ed++;
          }
        const s = [...L].sort((a, b) => a - b);
        return {
          colorEntropy: +H.toFixed(2),
          dominantColorShare: +mx.toFixed(2),
          edgeDensity: +(ed / L.length).toFixed(3),
          contrast: +(s[(s.length * 0.95) | 0] - s[(s.length * 0.05) | 0]).toFixed(0),
        };
      `,
    );
    await p.wait(120);
    await p.shot('final-' + n);
  }
  return out;
};
