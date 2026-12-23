// After a boss: take the reward, the exit appears. And: die to a boss, the run ends properly.
export default async (p) => {
  const a = await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        G = g.G;
      const clr = () => {
        while (g.ui.busy) g.ui.close(true);
      };
      clr();
      G.mode = 'hub';
      g.hold(true);
      g.start();
      for (let i = 0; i < 60; i++) g.sim(1 / 60);
      G.swap = null;
      g.room(0, 8, 'boss', undefined, { theme: 'hollow' });
      for (let i = 0; i < 900 && (!G.bosses || G.cine); i++) {
        clr();
        g.sim(1 / 60);
      }
      const P = G.player;
      P.god = true;
      const door = () => (G.arena.im.door || []).some((o) => o.visible);
      const d0 = door();
      G.bosses[0].hp = 1;
      for (let i = 0; i < 600 && !G.bosses?.[0]?.dead; i++) {
        const b = G.bosses[0];
        P.x = b.x + 2;
        P.z = b.z + 2;
        if (i % 20 === 0) g.input.down('attack');
        if (i % 20 === 10) g.input.up('attack');
        g.sim(1 / 60);
      }
      g.input.up('attack');
      const menus = () => {
        let k = 0;
        while (g.ui.busy && k++ < 9) {
          const m = document.querySelector('#modals .modal:last-child');
          const b = m?.querySelector('[data-key]') || m?.querySelector('button');
          b?.click();
          for (let i = 0; i < 30; i++) {
            g.sim(1 / 60);
            g.ui.tick();
          }
        }
      };
      for (let i = 0; i < 700; i++) {
        g.sim(1 / 60);
        if (i % 30 === 0) {
          g.ui.guard = 0;
          menus();
        }
      }
      const d1 = door(),
        it = G.interactables.map((i) => i.label);
      const q = G.interactables[0];
      if (q) {
        P.x = q.x + 0.6;
        P.z = q.z + 0.6;
      }
      for (let i = 0; i < 10; i++) g.sim(1 / 60);
      g.input.down('interact');
      g.sim(1 / 60);
      g.input.up('interact');
      for (let i = 0; i < 20; i++) g.sim(1 / 60);
      const m = g.ui.busy;
      for (let i = 0; i < 300; i++) {
        g.sim(1 / 60);
        if (i % 30 === 0) {
          g.ui.guard = 0;
          menus();
        }
      }
      g.R.scale = 1;
      g.R.targets();
      g.R.render(1 / 60);
      return { before: d0, afterKill: d1, reward: it, menu: !!m, afterReward: door(), doors: G.run.doors?.length };
    `,
  );
  await p.wait(80);
  await p.shot('boss-exit');
  const b = await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        G = g.G;
      const clr = () => {
        while (g.ui.busy) g.ui.close(true);
      };
      clr();
      G.mode = 'hub';
      g.start();
      for (let i = 0; i < 60; i++) g.sim(1 / 60);
      G.swap = null;
      clr();
      g.room(1, 8, 'boss', undefined, { theme: 'tombs' });
      for (let i = 0; i < 900 && (!G.bosses || G.cine); i++) {
        clr();
        g.sim(1 / 60);
      }
      G.player.god = false;
      let n = 0;
      while (n < 4000 && !document.querySelector('.endm')) {
        n++;
        const b = G.bosses?.[0];
        if (b && !G.player.dead) {
          G.player.hp = Math.min(G.player.hp, 8);
          G.player.x = b.x + 3;
          G.player.z = b.z + 3.5;
        }
        g.sim(1 / 60);
      }
      return {
        end: document.querySelector('.endm h1')?.textContent,
        text: document.querySelector('.endm')?.innerText.slice(0, 200),
        frames: n,
      };
    `,
  );
  return { exit: a, death: b };
};
