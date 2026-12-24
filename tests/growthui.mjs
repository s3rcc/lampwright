// Every upgrade screen of a run for one hero, and the trait gauge.  HERO=bram node tests/cdp.mjs
// tests/growthui.mjs --size 1280x720
export default async (p) => {
  const id = process.env.HERO || 'bram';
  const T = '__THREE_GAME_TEST_HOOKS__';
  const res = {};
  await p.wait(400);
  const shot = async (n) => {
    await p.wait(700);
    await p.shot(`g-${id}-${n}`);
  };
  await p.eval(
    `
      const g = ${T};
      while (g.ui.busy) g.ui.close(true);
      g.ui.guard = 0;
      const s = g.G.save;
      if (!s.awake.includes('${id}')) s.awake.push('${id}');
      s.hero = '${id}';
      g.seed(5);
      g.start();
    `,
  );
  await p.wait(2600);
  await p.eval(
    `const g=${T},p=g.G.player; p.inv=99; p.tr=p.trMax*.6; g.ui.temper(p.hero,p.hero.techs.slice(0,3),()=>{})`,
  );
  await shot('tech');
  await p.eval(`const g=${T}; g.ui.close(true); g.ui.paths(3,g.G.player.hero,(k)=>{window.K=k})`);
  await shot('calling');
  await p.eval(`document.querySelector('#modals .modal:not(.out) [data-a=t]').click()`);
  await p.wait(500); // it is struck first
  res.call = await p.eval('return window.K');
  await p.eval(
    `
      const g = ${T},
        p = g.G.player,
        S = Object.keys(p.hero.callings[window.K].steps);
      p.path = window.K;
      p.steps = [S[0], S[1]];
      p.recalc();
      g.ui.steps(
        6,
        p.path,
        [S[2], S[3], 'k4'].filter((q, i, a) => q && a.indexOf(q) === i),
        () => {},
      );
    `,
  );
  await shot('steps');
  await p.eval(`const g=${T}; g.ui.close(true); g.G.player.tmp.add(g.G.player.hero.techs[1].id); g.G.player.recalc();`);
  await p.wait(500);
  await p.shot(`g-${id}-hud`);
  await p.eval(`${T}.ui.pause()`);
  await shot('pause');
  return res;
};
