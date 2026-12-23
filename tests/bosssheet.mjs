// One picture per boss: a row for each attack, six moments of it, taken just after something struck.
// TH=chapel,tombs [ONLY=toll,rose] [PH=2] [BIG=1] node tests/cdp.mjs tests/bosssheet.mjs --size 1280x720
import { writeFileSync } from 'node:fs';
import { BOSS_ROOMS } from './bossrooms.mjs';

export default async (p) => {
  await p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__;
    while (g.ui.busy) g.ui.close(true);
    g.G.mode = 'hub';
    g.hold(true);
    document.querySelector('#ui').style.display = 'none';
    g.start();
    for (let i = 0; i < 60; i++) g.sim(1 / 60);
  `);
  for (const th of (process.env.TH || 'chapel').split(',')) {
    const r = await p.eval(`
      const g = __THREE_GAME_TEST_HOOKS__, G = g.G, fx = g.fx;
      const only = ${JSON.stringify(process.env.ONLY?.split(',') || null)};
      const N = ${process.env.BIG ? 3 : 6}, W = 2040 / N, H = Math.round((W * 9) / 16);
      g.seed(3);
      g.room(${BOSS_ROOMS[th]}, 8, 'boss', undefined, { theme: '${th}' });
      for (let i = 0; i < 1200 && (!G.bosses || G.cine); i++) g.sim(1 / 60);
      const pl = G.player;
      pl.god = true;
      const L = G.bosses.flatMap((e, b) => e.def.moves.map((m) => [b, m])).filter(([, m]) => !only || only.includes(m.n));
      const c = document.createElement('canvas');
      c.width = W * N; c.height = H * L.length;
      const x = c.getContext('2d');
      x.font = 'bold 15px sans-serif';
      let blow = -99, t = 0;
      const real = {};
      for (const n of ['boom', 'slash', 'art', 'shards', 'bolt', 'wave', 'row', 'ripple', 'flare']) {
        real[n] = fx[n];
        fx[n] = function (...a) { if (blow < t - 14) blow = t; return real[n].apply(this, a); };
      }
      L.forEach(([b, m], row) => {
        for (let i = 0; i < 40; i++) g.sim(1 / 60);
        const e = G.bosses[b];
        for (const o of G.bosses) { o.hp = o.maxHp; o.phase = Math.max(m.p || 1, ${process.env.PH || 2}); o.shift = null; }
        if (e.tok) { e.tok = false; }
        for (const o of G.enemies) if (!o.boss) o.hp = 0;
        for (const o of G.bosses) { o.gen = null; o.pn = null; o.hop = 0; o.fadeV = 0; o.ghost = false; o.free = !!o.def.free; o.spinA = 0; }
        G.haz.length = 0;
        if (G.zones) G.zones.length = 0;
        G.force = m.n;
        pl.x = 3; pl.z = 4;
        t = 0; blow = -99;
        let k = 0, last = 0;
        for (; k < N && t < 520; t++) {
          const a = t * 0.02;
          pl.x += (Math.sin(a) * 5 + 1 - pl.x) * 0.04;
          pl.z += (Math.cos(a * 0.8) * 5 + 2 - pl.z) * 0.04;
          pl.hp = pl.maxHp;
          g.sim(1 / 60);
          if ((t - blow === 5 && t - last > 11) || t - last > 46) {
            g.R.render(1 / 60);
            const v = document.querySelector('#c');
            x.drawImage(v, v.width * 0.06, v.height * 0.06, v.width * 0.88, v.height * 0.88, k * W, row * H, W, H);
            last = t;
            k++;
          }
        }
        x.fillStyle = '#000';
        x.fillRect(0, row * H, 90, 20);
        x.fillStyle = '#ffd98a';
        x.fillText(m.n, 5, row * H + 15);
      });
      G.force = null;
      Object.assign(fx, real);
      return c.toDataURL('image/jpeg', 0.84).split(',')[1];
    `);
    writeFileSync(`artifacts/shots/boss-${th}${process.env.NAME || ''}.jpg`, Buffer.from(r, 'base64'));
  }
  return 'ok';
};
