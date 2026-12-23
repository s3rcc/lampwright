// Every boss, every attack, every phase it is allowed in. TH=themes SHOT=1 (one frame per move at AT seconds) ONLY=move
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
  for (const th of (process.env.TH || Object.keys(BOSS_ROOMS).join(',')).split(',')) {
    const list = await p.eval(
      `
        const g = __THREE_GAME_TEST_HOOKS__,
          G = g.G;
        g.seed(3);
        g.room(${BOSS_ROOMS[th]}, 8, 'boss', undefined, { theme: '${th}' });
        for (let i = 0; i < 1200 && (!G.bosses || G.cine); i++) g.sim(1 / 60);
        G.player.god = true;
        return { cine: !!G.cine, l: G.bosses.flatMap((e, b) => e.def.moves.map((m) => [b, m.n, m.p || 1])) };
      `,
    );
    const R = (out[th] = { cine: list.cine });
    for (const [b, n, ph] of list.l) {
      if (process.env.ONLY && process.env.ONLY !== n) continue;
      const go = (from, to) =>
        p.eval(
          `
            const g = __THREE_GAME_TEST_HOOKS__,
              G = g.G,
              pl = G.player,
              e = G.bosses[${b}];
            if (!e || e.dead) return 'dead';
            if (${from} === 0) {
              for (const o of G.bosses) {
                o.hp = o.maxHp;
                o.phase = ${Math.max(ph, process.env.PH || 1)};
              }
              e.gen = null;
              G.haz.length = 0;
              G.zones && (G.zones.length = 0);
              G.force = '${n}';
              pl.x = 3;
              pl.z = 4;
              g.T = { h: 0, far: 0, nan: 0, ms: 0, max: 0, cast: 0 };
            }
            const T = g.T,
              H = pl.hurt;
            for (let i = ${from}; i < ${to}; i++) {
              const a = i * 0.02;
              pl.x += (Math.sin(a) * 6 + 1 - pl.x) * 0.04;
              pl.z += (Math.cos(a * 0.8) * 6 + 2 - pl.z) * 0.04;
              pl.hp = pl.maxHp;
              const t = performance.now();
              g.sim(1 / 60);
              const d = performance.now() - t;
              T.ms += d;
              if (d > T.max) T.max = d;
              if (e.pn) T.cast++;
              T.haz = Math.max(T.haz || 0, G.haz.length);
              if (!Number.isFinite(e.x + e.z + (e.hop || 0))) T.nan++;
              T.far = Math.max(T.far, Math.hypot(e.x, e.z));
            }
            G.force = '${n}';
            return T;
          `,
        );
      const at = Math.round((+process.env.AT || 1.6) * 60);
      let r;
      if (process.env.SHOT) {
        await go(0, at);
        await p.eval(`const g=__THREE_GAME_TEST_HOOKS__; g.R.scale=1; g.R.targets(); g.R.render(1/60);`);
        await p.eval('document.querySelectorAll(".bark,.card").forEach(e=>e.style.display="none")');
        await p.wait(50);
        await p.shot(`move-${th}-${n}${b || ''}`);
        r = await go(at, at + 60);
      } else {
        r = await go(0, 540);
      }
      R[n + (b ? b : '')] =
        r === 'dead'
          ? r
          : `cast ${r.cast} haz ${r.haz} far ${r.far.toFixed(0)} max ${r.max.toFixed(1)}ms avg ${(r.ms / 540).toFixed(2)}${r.nan ? ' NAN' : ''}`;
    }
  }
  return out;
};
