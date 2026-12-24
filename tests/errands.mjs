// Every errand listens for something the game really reports; then lamps and crates on the isle are used by hand
export default async (p) => {
  for (let i = 0; i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0)); i++) {
    await p.wait(300);
  }
  await p.wait(400);
  const out = await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        G = g.G,
        u = g.ui;
      while (u.busy) u.close(true);
      G.mode = 'hub';
      const files = [
        'game/hub',
        'game/shop',
        'game/rewards/registry',
        'game/run/bossfight',
        'game/run/descent',
        'game/run/spire',
        'game/growth',
        'game/player',
        'game/combat/blows',
        'game/setpieces',
        'game/folk',
        'ui/ui',
        'ui/menus',
        'ui/home',
        'game/quests',
      ];
      let src = '';
      for (const f of files) src += await (await fetch('/src/' + f + '.js')).text();
      const sent = new Set([...src.matchAll(/track\\??\\.?\\(\\s*['"](\\w+)['"]/g)].map((m) => m[1]));
      const need = {};
      for (const [k, q] of Object.entries(g.quests.QUESTS)) {
        for (const e in q.on) (need[e] ||= []).push(k);
      }
      const o = { sent: [...sent], need, deaf: Object.keys(need).filter((e) => !sent.has(e)) };
      return o;
    `,
  );
  await p.eval(
    `const g=__THREE_GAME_TEST_HOOKS__,G=g.G; for(const k of ['rounds','cargo'])g.quests.accept(k); g.hub()`,
  );
  await p.wait(1500);
  out.use = await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        G = g.G,
        u = g.ui;
      while (u.busy) u.close(true);
      const Q = () => JSON.stringify(G.save.quests.on),
        b4 = Q();
      for (const i of [...G.interactables])
        if (
          i.act &&
          !['The Descent'].includes(i.label) &&
          !g.quests.none &&
          /lamp|crate|light|cargo|lift|pick/i.test((i.label || '') + (i.sub || '')) &&
          i.label !== 'The Ninefold Spire'
        ) {
          G.player.x = i.x;
          G.player.z = i.z;
          i.act();
          for (let n = 0; n < 30; n++) g.sim(1 / 60);
          while (u.busy) u.close(true);
        }
      return { b4, after: Q(), states: ['rounds', 'cargo'].map((k) => g.quests.stateOf(k)) };
    `,
  );
  return out;
};
