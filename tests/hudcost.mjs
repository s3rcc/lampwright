// What the HUD costs the GPU: one live fight at a fixed resolution, the HUD changed between samples, order
// repeated so drift cancels out.  OLD=1 on the dev server compares with the plain style.css look.
export default async (p) => {
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        G = g.G;
      while (g.ui.busy) g.ui.close(true);
      G.mode = 'hub';
      g.start('med');
      G.swap = null;
      g.seed(4);
      g.room(0, 6, 'combat');
      G.player.lethal = () => {};
      G.player.god = true;
      const R = g.R;
      R.adapt = () => {};
      R.scale = ${process.env.SCALE || 1};
      R.targets();
      let k = 0;
      window._b = setInterval(() => {
        const p = G.player,
          e = G.enemies.find((q) => !q.dead);
        p.hp = p.maxHp * (0.5 + 0.5 * Math.abs(Math.sin(k * 0.1)));
        p.lumen = 60;
        p.nova = 100;
        if (!G.enemies.some((q) => !q.dead)) g.spawnFoe('brute', 0, 0, { quick: true });
        if (e && e.hp < e.maxHp * 0.6) e.hp = e.maxHp;
        const a = ['attack', 'special', 'cast', 'attack', 'nova', 'attack'][k++ % 6];
        g.input.up('nova');
        g.input.up('attack');
        g.input.up('special');
        g.input.up('cast');
        g.input.down(a);
      }, 140);
      const s = document.createElement('style');
      s.id = 'ab';
      document.head.append(s);
    `,
  );
  await p.wait(2500);
  const V = process.env.OLD
    ? { none: '#hud{display:none!important}', old: '', full: '' }
    : {
        none: '#hud{display:none!important}',
        full: '',
        nofilter: '#hud *{filter:none!important}',
        noanim: '#hud *{animation:none!important}',
        nomask: '#hud *,#hud *::before{mask:none!important;-webkit-mask:none!important}',
        noframes: '#hud *::after,#hud *::before{display:none!important}',
      };
  const r = {};
  for (let i = 0; i < (process.env.OLD ? 8 : 3); i++) {
    for (const [n, c] of Object.entries(V)) {
      const v = await p.eval(
        `
          document.querySelector('#ab').textContent = ${JSON.stringify(c)};
          for (const q of document.querySelectorAll('style[data-vite-dev-id$="skin.css"]')) q.disabled = ${n === 'old'};
          for (let i = 0; i < 12; i++) await new Promise(requestAnimationFrame);
          const t = performance.now();
          let n = 0;
          while (performance.now() - t < 1900) {
            await new Promise(requestAnimationFrame);
            n++;
          }
          return (performance.now() - t) / n;
        `,
      );
      (r[n] ||= []).push(+v.toFixed(1));
    }
  }
  return Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.join(' ')]));
};
