// Falling in the Spire, giving up from the pause menu, the endless climb past nine floors, and a normal
// descent afterwards
export default async (p) => {
  for (let i = 0; i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0)); i++) {
    await p.wait(300);
  }
  await p.wait(500);
  const H = 'const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;';
  const out = {};
  await p.eval(`${H} while(u.busy)u.close(true); G.mode='hub'; g.climb({len:'full',level:'med'})`);
  await p.wait(1600);
  await p.eval(`${H} __THREE_GAME_TEST_HOOKS__.climbTo('floor')`);
  await p.wait(1200);
  await p.eval(
    `
      ${H}
      for (let i = 0; i < 1200 && (G.cine || G.cutscene || !G.bosses); i++) g.sim(1 / 60);
      G.player.god = false;
      G.player.inv = 0;
      G.player.hp = 1;
      let n = 0;
      while (n < 3600 && !u.busy) {
        n++;
        const b = G.bosses?.[0];
        if (b && !G.player.dead) {
          G.player.x = b.x + 1;
          G.player.z = b.z + 3;
        }
        g.sim(1 / 60);
      }
    `,
  );
  out.death = await p.eval(
    `return (document.querySelector('.over')?.innerText||'none').replace(/\\n+/g,' | ').slice(0,220)`,
  );
  await p.shot('d-death');
  await p.eval(`document.querySelector('.over [data-a=ok]')?.click()`);
  await p.wait(2200);
  out.home = await p.eval(
    `${H} return [G.mode,!!G.run,G.arena.opt.realm,Math.round(G.player.x),Math.round(G.player.z),G.save.rush]`,
  );
  await p.shot('d-home');
  await p.eval(`${H} G.save.rush.clears.full=1; g.climb({len:'endless',level:'med'})`);
  await p.wait(1600);
  await p.eval(`${H} G.run.floor=11; __THREE_GAME_TEST_HOOKS__.climbTo('floor')`);
  await p.wait(1200);
  out.endless = await p.eval(
    `
      ${H}
      for (let i = 0; i < 1200 && (G.cine || G.cutscene || !G.bosses); i++) g.sim(1 / 60);
      return [
        G.run.floor,
        G.run.bossId,
        Math.round(G.bosses[0].maxHp),
        document.querySelector('.hud')?.innerText.replace(/\\n+/g, ' | ').slice(0, 160),
      ];
    `,
  );
  await p.shot('d-endless');
  await p.eval(`${H} g.hub()`);
  await p.wait(1200);
  await p.eval(`${H} while(u.busy)u.close(true); g.start('med')`);
  await p.wait(1800);
  out.normal = await p.eval(
    `
      ${H}
      const r = [G.mode, G.run?.type, G.arena.opt.realm, !!G.run?.climb];
      for (const [a, b, c] of [
        [0, 2, 'combat'],
        [1, 3, 'elite'],
        [2, 8, 'boss'],
      ]) {
        g.room(a, b, c);
        for (let i = 0; i < 240; i++) g.sim(1 / 60);
        r.push([a, c, G.enemies.length, G.arena.opt.theme]);
      }
      return r;
    `,
  );
  await p.shot('d-normal');
  return out;
};
