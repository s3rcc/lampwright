// Boss entrances frame by frame, and of harrowRelit how it gets up again: TH=chapel,reef N=frames STEP=seconds node tests/cdp.mjs tests/intro.mjs
// --size 960x540 --url "http://localhost:5199/?debug"
import { BOSS_ROOMS, enterBoss } from './bossrooms.mjs';

export default async (p) => {
  const out = {};
  const N = +process.env.N || 12;
  const ST = +process.env.STEP || 0.6;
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
    await p.eval(
      `
        const g = __THREE_GAME_TEST_HOOKS__;
        g.seed(3);
        ${enterBoss(th).replace('g.risen()', 'g.fell()')}
        for (let i = 0; i < 400 && !g.G.cine; i++) g.sim(1 / 60);
        g.G.player.god = true;
      `,
    );
    const sh = async (n) => {
      const r = await p.eval(
        `
          const g = __THREE_GAME_TEST_HOOKS__,
            G = g.G;
          const e = G.bosses?.[0];
          g.R.scale = 1;
          g.R.targets();
          g.R.render(1 / 60);
          return {
            cine: !!G.cine,
            t: +(G.cine?.t || 0).toFixed(2),
            pn: e?.pn,
            x: +e?.x.toFixed(1),
            z: +e?.z.toFixed(1),
            hop: +(e?.hop || 0).toFixed(1),
            sink: +(e?.sink || 0).toFixed(1),
            draws: g.R.gl?.info?.render?.calls,
          };
        `,
      );
      await p.eval('document.querySelectorAll("#fx .card:not(.foe),.bark").forEach(e=>e.style.visibility="hidden")');
      await p.wait(60);
      await p.shot(`intro-${th}-${n}`);
      return r;
    };
    out[th] = [];
    for (let i = 0; i < N; i++) {
      const r = await sh(i);
      out[th].push(`${r.t}:${r.pn}@${r.x},${r.z}^${r.hop}v${r.sink}`);
      if (!r.cine) break;
      await p.eval(`const g=__THREE_GAME_TEST_HOOKS__; for(let i=0;i<${Math.round(ST * 60)};i++)g.sim(1/60)`);
    }
  }
  return out;
};
