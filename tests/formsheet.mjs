// One picture per Aspect: rows are combo, Special, both Ω moves and the strike out of a dash, six moments of each.
// BIG=1: three moments, twice as large.
// LIST=maren.moon,bram.red node tests/cdp.mjs tests/formsheet.mjs --size 1280x720
import { writeFileSync } from 'node:fs';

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
  for (const it of (process.env.LIST || 'maren.moon').split(',')) {
    const [id, form] = it.split('.');
    const r = await p.eval(`
      const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input;
      const c = document.createElement('canvas');
      const N = ${process.env.BIG ? 3 : 6}, W = 1980 / N, H = N === 3 ? 540 : 270;
      c.width = W * N; c.height = H * 5;
      const x = c.getContext('2d');
      const m = g.mine('${id}');
      m.aspects = g.HEROES['${id}'].aspects.map((a) => a.id);
      m.aspect = '${form}';
      const ROWS = [
        ['attack', 0, 96, 1],
        ['special', 3, 60],
        ['attack', 75, 90],
        ['special', 104, 110],
        ['dash', 3, 26],
      ];
      ROWS.forEach(([act, up, T, taps], row) => {
        g.seed(2);
        g.room(${process.env.REALM || 0}, 2, 'combat');
        G.run.state = 'x';
        const pl = G.player;
        pl.setHero('${id}');
        pl.recalc();
        pl.lumen = 99;
        I.clear();
        I.touch = true;
        for (let i = 0; i < 50; i++) g.sim(1 / 60);
        for (let i = 0; i < 4; i++) g.spawnFoe('husk', pl.x - 2.6 + i * 0.9 - (act === 'dash' ? 3 : 0), pl.z - 1.2 - i * 0.6 - (act === 'dash' ? 3 : 0), { quick: true, hpm: 80 });
        for (let i = 0; i < 40; i++) { g.sim(1 / 60); G.enemies.forEach((e) => (e.stun = 9)); }
        let k = 0;
        let seen = 0;
        const late = act === 'dash' ? Math.max(3, Math.round(pl.hero.dash.t * 60) - 5) : 0;
        for (let i = 0; k < N && i < 420; i++) {
          if (taps) i % 3 ? I.up(act) : I.down(act);
          else if (i === 0) I.down(act);
          else if (i === up) I.up(act);
          if (late && i === late) I.down('attack');
          if (late && i === late + 4) I.up('attack');
          const n0 = pl.actKind;
          g.sim(1 / 60);
          const go = late ? i >= late + 4 : up > 9 ? i >= up : i >= 3;
          if (go) seen++;
          if (go && seen >= ((k + 0.5) * T) / N) {
            g.R.render(1 / 60);
            const q = g.R.toScreen(pl.x, 1, pl.z);
            const cv = document.querySelector('#c');
            const z = cv.width / innerWidth;
            x.drawImage(cv, (q.x - 260) * z, (q.y - 225) * z, 520 * z, 425 * z, k * W, row * H, W, H);
            k++;
          }
        }
        I.clear();
      });
      return c.toDataURL('image/jpeg', 0.85).split(',')[1];
    `);
    writeFileSync(`artifacts/shots/form-${id}-${form}.jpg`, Buffer.from(r, 'base64'));
  }
  return 'ok';
};
