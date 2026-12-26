// Every move of every Lampwright on one sheet each: rows are moves, columns are moments.  HEROES=maren,tove
// ACTS=idle,run,attack node tests/cdp.mjs tests/heroes.mjs --size 1280x720
import { writeFileSync } from 'node:fs';
const N = 9;
const HOLD = { oattack: ['attack', 1.5], ospecial: ['special', 1.5], ocast: ['cast', 0.85] };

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
  for (const id of (process.env.HEROES || 'maren,sorrel,bram,ilse,odo,tove,nerys,morrow,ligeia').split(',')) {
    const acts = (process.env.ACTS || 'idle,run,dash,attack,special,cast,oattack,ospecial,ocast,nova,dead').split(',');
    const r = await p.eval(`
        const g = __THREE_GAME_TEST_HOOKS__,
          G = g.G,
          I = g.input,
          acts = ${JSON.stringify(acts)},
          HOLD = ${JSON.stringify(HOLD)},
          N = ${N},
          W = 210,
          H = 190,
          c = document.createElement('canvas');
        c.width = N * W;
        c.height = acts.length * H;
        const x = c.getContext('2d');
        x.font = '15px sans-serif';
        const res = {};
        g.seed(2);
        g.room(0, 2, 'combat');
        G.run.state = 'x';
        const pl = G.player;
        pl.setHero('${id}');
        I.touch = true;
        const x0 = pl.x,
          z0 = pl.z;
        for (const [row, act] of acts.entries()) {
          try {
            for (const e of G.enemies) {
              e.dead = true;
              e.deadT = 9;
            }
            I.clear();
            I.tx = I.ty = 0;
            for (const a of ['attack', 'special', 'cast', 'dash', 'nova']) I.up(a);
            pl.stop();
            pl.reset();
            pl.recalc();
            pl.x = x0;
            pl.z = z0;
            pl.hp = pl.maxHp;
            pl.lumen = pl.maxLumen;
            pl.nova = 100;
            pl.st.nova = 0;
            const foes = ['idle', 'run', 'dash', 'dead'].includes(act)
              ? []
              : [0, 1, 2].map((i) =>
                  g.spawnFoe('husk', pl.x - 3 + i * 1.1, pl.z - 1 - i * 0.7, { quick: true, hpm: 60 }),
                );
            for (let i = 0; i < 50; i++) {
              g.sim(1 / 60);
              foes.forEach((e) => (e.stun = 9));
            }
            const h0 = foes.reduce((a, e) => a + e.hp, 0);
            pl.aim = pl.yaw = Math.atan2(-1.9, -1.8);
            if (act === 'idle' || act === 'dead') pl.aim = pl.yaw = 0.5;
            const [key, hold] = HOLD[act] || [act, 0],
              every =
                act === 'run'
                  ? 4
                  : act === 'idle'
                    ? 14
                    : act === 'dash'
                      ? 3
                      : act === 'nova'
                        ? 11
                        : act === 'dead'
                          ? 6
                          : hold
                            ? 4
                            : 5;
            if (act === 'dead') {
              pl.dead = true;
              pl.deadT = 0;
            } else if (act === 'run') {
              I.ty = -0.8;
              I.tx = 0.5;
              for (let i = 0; i < 30; i++) g.sim(1 / 60);
            } else if (act !== 'idle') {
              if (act === 'dash') {
                I.tx = 0.7;
                I.ty = -0.7;
                g.sim(1 / 60);
              }
              I.down(key);
            }
            let k = 0;
            for (let i = 0; k < N && i < 400; i++) {
              if (act === 'dead') pl.deadT += 1 / 60;
              if (i === Math.max(2, Math.round(hold * 60)) && act !== 'attack') I.up(key);
              g.sim(1 / 60);
              foes.forEach((e) => (e.stun = 9));
              if (i >= (hold ? Math.round(hold * 60) - 10 : 1) && i % every === 0) {
                g.R.render(1 / 60);
                const cv = document.querySelector('#c'),
                  q = g.R.toScreen(pl.x, 1, pl.z),
                  s = cv.width / innerWidth;
                x.drawImage(cv, (q.x - 125) * s, (q.y - 125) * s, 250 * s, 226 * s, k * W, row * H, W, H);
                k++;
              }
            }
            I.up(key);
            for (let i = 0; i < 60; i++) g.sim(1 / 60);
            if (foes.length) res[act] = Math.round(h0 - foes.reduce((a, e) => a + Math.max(0, e.hp), 0));
            x.fillStyle = '#fff';
            x.fillText(act, 6, row * H + 16);
          } catch (e) {
            res[act] = 'ERR ' + String(e.stack).slice(0, 300);
          }
          pl.dead = false;
        }
        return [res, c.toDataURL('image/jpeg', 0.82).split(',')[1]];
      `);
    out[id] = r[0];
    writeFileSync(`artifacts/shots/hero-${id}.jpg`, Buffer.from(r[1], 'base64'));
  }
  return out;
};
