// Captures every menu and the first-run flow with real clicks and keys.
export default async (p) => {
  const res = {};
  const k = async (c, ms = 120) => {
    await p.key(c, true);
    await p.wait(ms);
    await p.key(c, false);
  };
  await p.wait(600);
  await p.shot('01-title');
  const click = async (sel) => {
    const r = await p.eval(
      `
        const e = document.querySelector(${JSON.stringify(sel)});
        if (!e) return null;
        const q = e.getBoundingClientRect();
        return [q.x + q.width / 2, q.y + q.height / 2];
      `,
    );
    if (!r) throw new Error('no ' + sel);
    if (p.mobile) {
      await p.touch('touchStart', [{ x: r[0], y: r[1] }]);
      await p.touch('touchEnd', []);
      await p.eval(`document.querySelector(${JSON.stringify(sel)})?.click()`);
    } else {
      await p.mouse('mouseMoved', r[0], r[1]);
      await p.mouse('mousePressed', r[0], r[1]);
      await p.mouse('mouseReleased', r[0], r[1]);
    }
    await p.wait(420);
  };
  await click('[data-a=go]');
  await p.wait(1200);
  await p.shot('02-hub');
  res.mode = await p.eval('return __THREE_GAME_DIAGNOSTICS__.state.mode');
  await p.eval('__THREE_GAME_TEST_HOOKS__.G.save.ash=260;__THREE_GAME_TEST_HOOKS__.G.save.shards=6;');
  for (const [i, n] of ['armoury', 'cards', 'vows', 'novas', 'controls', 'settings', 'pause'].entries()) {
    await p.eval(`__THREE_GAME_TEST_HOOKS__.ui.${n}()`);
    await p.wait(700);
    await p.shot(`1${i}-${n}`);
    const o = await p.eval(
      `
        const m = document.querySelector('#modals .modal:last-child .panel').getBoundingClientRect();
        const bad = [...document.querySelectorAll('#modals .modal:last-child button')].filter((b) => {
          const r = b.getBoundingClientRect();
          return r.width > 0 && (r.height < 34 || r.right > innerWidth + 1 || r.left < -1);
        }).length;
        return [
          Math.round(m.x),
          Math.round(m.y),
          Math.round(m.right),
          Math.round(m.bottom),
          innerWidth,
          innerHeight,
          bad,
        ];
      `,
    );
    (res.panels ||= {})[n] = o;
    await p.eval('__THREE_GAME_TEST_HOOKS__.ui.close(true)');
    await p.wait(250);
  }
  await p.eval(`const g=__THREE_GAME_TEST_HOOKS__; g.seed(4); g.start();`);
  await p.wait(3200);
  await p.shot('20-first-room');
  const a = await p.eval('return __THREE_GAME_DIAGNOSTICS__.state.player');
  if (p.mobile) {
    const s = await p.eval(
      `const r=document.querySelector('.stick').getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2]`,
    );
    await p.touch('touchStart', [{ x: s[0], y: s[1] }]);
    await p.touch('touchMove', [{ x: s[0], y: s[1] - 45 }]);
    await p.wait(700);
    await p.shot('21-touch-move');
    await p.touch('touchEnd', []);
  } else {
    await k('KeyW', 700);
  }
  const b = await p.eval('return __THREE_GAME_DIAGNOSTICS__.state.player');
  res.moved = [+(b.x - a.x).toFixed(2), +(b.z - a.z).toFixed(2)];
  if (!p.mobile) {
    for (let i = 0; i < 6; i++) {
      await p.mouse('mousePressed', 1000, 480);
      await p.wait(60);
      await p.mouse('mouseReleased', 1000, 480);
      await p.wait(170);
    }
    await p.shot('22-attack');
    await p.mouse('mousePressed', 1000, 480, 'right');
    await p.wait(900);
    await p.shot('23-omega-charge');
    await p.mouse('mouseReleased', 1000, 480, 'right');
    await p.wait(120);
    await p.shot('24-omega-release');
    await k('Space', 60);
    await k('KeyQ', 60);
    await p.wait(350);
    await p.shot('25-cast');
    await k('Escape', 50);
    await p.wait(400);
    res.pausedByEsc = await p.eval('return __THREE_GAME_DIAGNOSTICS__.state.paused');
    await k('Escape', 50);
    await p.wait(400);
    res.resumed = !(await p.eval('return __THREE_GAME_DIAGNOSTICS__.state.paused'));
  }
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        M = g.BOONS;
      g.ui.boons(
        'ember',
        [
          { id: 'em_a', rar: 1, lvl: 1 },
          { id: 'em_s', rar: 2, lvl: 1 },
          { id: 'em_c', rar: 0, lvl: 1 },
        ],
        () => {},
        () => null,
      );
    `,
  );
  await p.wait(900);
  await p.shot('30-kindling');
  await p.eval('__THREE_GAME_TEST_HOOKS__.ui.close(true)');
  await p.eval(`const g=__THREE_GAME_TEST_HOOKS__; g.room(1,7,'shop')`);
  await p.wait(2600);
  await p.shot('31-shop');
  await p.eval(`const g=__THREE_GAME_TEST_HOOKS__; g.room(0,4,'event')`);
  await p.wait(2600);
  await p.shot('32-event-room');
  await p.eval(`const g=__THREE_GAME_TEST_HOOKS__; g.room(0,2,'combat'); g.G.player.hp=1; g.G.player.inv=0;`);
  for (let i = 0; i < 60; i++) {
    await p.wait(250);
    if (
      await p.eval(
        `
          const g = __THREE_GAME_TEST_HOOKS__;
          g.G.player.hp = Math.min(1, g.G.player.hp);
          const e = g.G.enemies.find((q) => !q.dead);
          if (e && !g.G.player.dead) {
            g.G.player.x = e.x + 0.8;
            g.G.player.z = e.z;
          }
          return !!document.querySelector('.endm');
        `,
      )
    ) {
      break;
    }
  }
  await p.wait(500);
  await p.shot('33-death');
  res.deathScreen = await p.eval(`return document.querySelector('.endm h1')?.textContent`);
  await click('[data-a=ok]');
  await p.wait(1500);
  res.afterRetry = await p.eval('return __THREE_GAME_DIAGNOSTICS__.state.mode');
  return res;
};
