// The second hand: every votive arm and both engines, put on, used, taken off, used up. One sheet of pictures for each.
//   ONLY=lance,pilgrim HERO=maren REALM=1 node tests/cdp.mjs tests/spare.mjs --size 1280x720 --max 200 --url "http://localhost:5199/?debug"
import { mkdirSync, writeFileSync } from 'node:fs';

export default async (p) => {
  mkdirSync('artifacts/shots', { recursive: true });
  const all = await p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__;
    while (g.ui.busy) g.ui.close(true);
    g.G.mode = 'hub';
    g.hold(true);
    g.G.save.hero = '${process.env.HERO || 'maren'}';
    document.querySelector('#ui').style.display = 'none';
    g.start();
    for (let i = 0; i < 60; i++) g.sim(1 / 60);
    return Object.keys(g.SPARES);
  `);
  const out = {};
  for (const id of process.env.ONLY?.split(',') || all) {
    const r = await p.eval(`
      const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input;
      const c = document.createElement('canvas');
      const worn = g.SPARES['${id}'].hull;
      const N = worn ? 8 : 5, W = worn ? 300 : 400, H = worn ? 300 : 330;
      const x = c.getContext('2d');
      // what is worn moves like a hero: running, every blow of its round, the jump, the blow out of the jump, Cast and Nova
      const rows = worn
        ? [['don', 7], ['off', 8], ['stand', 9], ['run', 6], ['attack', 7], ['attack', 7, 50], ['attack', 8, 106], ['special', 9], ['dash', 5], ['leap', 4, 28], ['cast', 4], ['nova', 6]]
        : [['stand', 9], ['attack', 14], ['special', 14], ['dash', 5]];
      c.width = W * N; c.height = H * rows.length;
      const step = (n = 1) => { for (let i = 0; i < n; i++) g.sim(1 / 60); };
      const tap = (k) => { I.down(k); step(); I.up(k); };
      const seen = {};
      rows.forEach(([kind, every, skip = 0], row) => {
        g.seed(2);
        g.room(${process.env.REALM || 0}, 2, 'combat');
        step(30);
        G.run.state = 'fight'; G.run.waves = 0; G.run.pend = 1;
        for (const e of G.enemies) e.dead = true;
        const pl = G.player;
        I.clear(); I.touch = true;
        pl.god = true;
        g.giveSpare(pl, '${id}');
        if (kind !== 'don') {
          tap('swap');
          step(worn ? 60 : 28);
        }
        const s = Math.SQRT1_2;
        for (let i = 0; i < 5; i++) g.spawnFoe('husk', pl.x - 3.4 * s + (i - 2) * s, pl.z - 3.4 * s - (i - 2) * s, { quick: true, hpm: 60 });
        step(30);
        G.enemies.forEach((e) => { e.stun = 9; });
        const life = () => G.enemies.reduce((a, e) => a + Math.max(0, e.hp), 0);
        const before = life(), left = pl.spare.left;
        pl.aim = pl.yaw = Math.PI * 1.25;
        const button = { stand: '', run: '', leap: 'dash', don: 'swap', off: 'swap' }[kind] ?? kind;
        if (kind === 'nova') pl.nova = 100;
        if (kind === 'run') G.enemies.forEach((e) => { e.dead = true; });
        if (button) I.down(button);
        for (let i = 0; i < skip; i++) { step(); if (kind === 'leap') { I.up('dash'); if (i > 20) I.down('attack'); } }
        for (let k = 0; k < N; k++) {
          for (let i = 0; i < every; i++) { step(); if (kind === 'stand') pl.yaw = Math.PI * (0.25 + k * 0.25); if (kind === 'run') { I.tx = 0.7; I.ty = 0.7; } }
          if (button && kind !== 'attack') I.up(button);
          g.R.render(1 / 60);
          const q = g.R.toScreen(pl.x, 1, pl.z);
          const cv = document.querySelector('#c');
          const z = cv.width / innerWidth;
          const w = kind === 'stand' ? (worn ? 290 : 200) : worn ? 400 : 560;
          x.drawImage(cv, (q.x - w * 0.5) * z, (q.y - w * (worn ? 0.62 : 0.5)) * z, w * z, w * z * H / W, k * W, row * H, W, H);
        }
        I.clear(); I.tx = I.ty = 0;
        step(60);
        seen[kind] = [Math.round(before - life()), pl.spare && +(left - pl.spare.left).toFixed(1)];
      });
      // until nothing is left of it
      const pl = G.player;
      let n = 0;
      pl.god = false;
      while (pl.spare && n++ < 6000) { pl.hp = pl.maxHp; I.down('attack'); step(); if (n % 30 === 0) I.up('attack'); }
      I.clear();
      step(120);
      seen.gone = [n, pl.spare === null, pl.r, pl.rig.id];
      return [c.toDataURL('image/jpeg', 0.85).split(',')[1], seen];
    `);
    writeFileSync(`artifacts/shots/spare-${id}.jpg`, Buffer.from(r[0], 'base64'));
    out[id] = r[1];
    if (!r[1].gone[1]) throw new Error(id + ' never broke: ' + JSON.stringify(r[1]));
  }
  return out;
};
