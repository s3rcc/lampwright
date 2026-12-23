// Cost of walking into each boss hall, one at a time in a warm browser: room build, first frames, worst later step
import { BOSS_ROOMS } from './bossrooms.mjs';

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
  for (const th in BOSS_ROOMS) {
    out[th] = await p.eval(
      `
        const g = __THREE_GAME_TEST_HOOKS__,
          G = g.G;
        g.seed(3);
        const a = performance.now();
        g.room(${BOSS_ROOMS[th]}, 8, 'boss', undefined, { theme: '${th}' });
        const b = performance.now();
        const big = [];
        let first = 0;
        G.player.god = true;
        for (let i = 0; i < 1500; i++) {
          const t = performance.now();
          g.sim(1 / 60);
          const t1 = performance.now();
          if (i % 6 === 0 || i < 4) g.R.render(1 / 60);
          const d = performance.now() - t;
          if (!G.cine && G.bosses && !first) first = i;
          if (d > 14)
            big.push(
              i + (i % 6 === 0 || i < 4 ? 'r' : '') + ':' + (t1 - t).toFixed(0) + '+' + (d - (t1 - t)).toFixed(0),
            );
        }
        return {
          roomMs: Math.round(b - a),
          fightFrom: first,
          slowFrames: big.join(' ').slice(0, 300),
          programs: g.R.r.info.programs.length,
          geo: g.R.r.info.memory.geometries,
        };
      `,
    );
  }
  return out;
};
