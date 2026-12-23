// After a realm's boss: spend the level, take the gift, and the way down must open and lead to the next realm
export default async (p) => {
  for (let i = 0; i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0)); i++) {
    await p.wait(300);
  }
  return p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__,
      G = g.G,
      u = g.ui,
      out = {};
    while (u.busy) u.close(true);
    G.mode = 'hub';
    g.hold(true);
    g.start();
    const tick = async () => {
      if (u.busy) {
        await new Promise((f) => setTimeout(f, 420));
        const l = [
            ...([...document.querySelectorAll('.modal')].at(-1)?.querySelectorAll('button:not(:disabled)') || []),
          ],
          b = l[0];
        if (b) b.click();
        else {
          (out.forced ||= []).push(
            document.querySelector('.modal:last-of-type')?.innerText.slice(0, 60) +
              ' | ' +
              l.map((q) => q.dataset.a + ':' + q.innerText.slice(0, 22)).join(';'),
          );
          u.close(true);
        }
        await new Promise((f) => setTimeout(f, 60));
      }
      G.player.god = true;
      G.player.inv = 9;
      g.sim(1 / 60);
    };
    for (let i = 0; i < 90; i++) await tick();
    for (const [th, r] of ${JSON.stringify(
      process.env.PART === '2'
        ? [
            ['tombs', 1],
            ['foundry', 1],
            ['archive', 1],
          ]
        : [
            ['hollow', 0],
            ['briar', 0],
            ['chapel', 0],
          ],
    )}) {
      g.room(r, 8, 'boss', undefined, { theme: th });
      let n = 0;
      for (; n < 1500 && (!G.bosses || G.cine || G.run.state !== 'fight'); n++) await tick();
      for (let i = 0; i < 400 && G.bosses && !G.bosses.every((b) => b.dead); i++) {
        for (const b of [...G.bosses, ...G.enemies])
          if (!b.dead) {
            b.armor = 0;
            b.inv = 0;
            b.ghost = 0;
            b.hp = Math.min(b.hp, 40);
            g.hit(b, 500, 'attack', {});
          }
        await tick();
      }
      let opened = 0,
        took = 0;
      for (let i = 0; i < 1500 && !opened; i++) {
        await tick();
        const it = G.interactables.find((q) => q.c && q.act);
        if (it && !u.busy && !took) {
          G.player.x = it.x;
          G.player.z = it.z;
          it.act();
          took = i;
        }
        opened = (G.arena.im.door || []).some((o) => o.visible) && G.interactables.some((q) => q.own && q.act) ? i : 0;
      }
      const d = G.interactables.find((q) => q.own && q.act && !q.c);
      const label = d?.label;
      d?.act();
      for (let i = 0; i < 200; i++) await tick();
      out[th] = {
        dbg: [
          n,
          G.run?.open,
          G.run?.depth,
          G.run?.state,
          (G.bosses || []).map((b) => [b.id, b.dead, Math.round(b.hp)]),
          u.busy,
          document.querySelector('.modal:last-of-type')?.innerText.slice(0, 80),
          G.interactables.map((q) => q.label + (q.c ? 'c' : '') + (q.own ? 'o' : '')).slice(0, 4),
        ],
        took,
        opened,
        label,
        then: [G.run?.realm, G.run?.type],
      };
    }
    return out;
  `);
};
