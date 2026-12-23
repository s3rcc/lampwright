// The new island driven only by real keys: walk to someone, talk, take an errand, open the board, travel,
// open the Spire, go in
export default async (p) => {
  for (let i = 0; i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0)); i++) {
    await p.wait(300);
  }
  await p.wait(500);
  const out = {};
  const H = 'const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;';
  const key = (code, k = code) =>
    p.eval(
      `
        for (const t of ['keydown', 'keyup'])
          (document.activeElement || document.body).dispatchEvent(
            new KeyboardEvent(t, { code: '${code}', key: '${k}', bubbles: true, cancelable: true }),
          );
        if ('${code}' === 'Enter' && document.activeElement?.click) document.activeElement.click();
      `,
    );
  const press = async (c, k, ms = 90) => {
    await p.eval(`dispatchEvent(new KeyboardEvent('keydown',{code:'${c}',key:'${k}',bubbles:true}))`);
    await p.wait(ms);
    await p.eval(`dispatchEvent(new KeyboardEvent('keyup',{code:'${c}',key:'${k}',bubbles:true}))`);
    await p.wait(250);
  };
  const top = () => p.eval(`return document.querySelector('.modal:last-of-type')?.innerText.split('\\n')[0]||''`);
  const pos = () => p.eval(`${H} return [+G.player.x.toFixed(1),+G.player.z.toFixed(1),+G.player.gy.toFixed(1)]`);
  await p.eval(`document.querySelector('[data-a=go]').click()`);
  await p.wait(2400);
  out.start = await pos();
  await press('KeyD', 'd', 700);
  out.right = await pos();
  await press('KeyA', 'a', 700);
  await p.eval(
    `
      ${H}
      const n = G.folk.find((n) => n.id === (G.folk.some((q) => q.id === 'tamsin') ? 'tamsin' : G.folk[0].id));
      G.player.x = n.x + 1.2;
      G.player.z = n.z + 1.2;
      G.player.gy = G.arena.hAt(G.player.x, G.player.z);
    `,
  );
  await p.wait(500);
  await press('KeyE', 'e');
  await p.wait(500);
  out.talk = await top();
  await p.eval(`document.querySelector('.modal [data-a=yes]').click()`);
  await p.wait(400);
  await press('Escape', 'Escape');
  await p.wait(400);
  out.taken = await p.eval(`${H} return [Object.keys(G.save.quests.on),u.busy]`);
  await p.eval(
    `
      ${H}
      const it = G.interactables.find((i) => i.label.includes('Errand'));
      G.player.x = it.x + 1;
      G.player.z = it.z + 1;
      G.player.gy = G.arena.hAt(G.player.x, G.player.z);
    `,
  );
  await p.wait(500);
  await press('KeyE', 'e');
  await p.wait(500);
  out.board = await top();
  await p.eval(`document.querySelector('.pin[data-v=spire]').click()`);
  await p.wait(2200);
  out.travel = await pos();
  out.busy = await p.eval(`${H} return u.busy`);
  // find the way on the floor grid, then walk it with held keys: across the bridge, up both stairs, to the door
  await p.eval(`
    ${H}
    window.walkTo = async (tx, tz, max = 16) => {
      const a = G.arena,
        q = G.player,
        C = [...a.cells],
        near = (x, z) =>
          C.reduce(
            (b, k) => {
              const d = Math.hypot(a.X(k) - x, a.Z(k) - z);
              return d < b[0] ? [d, k] : b;
            },
            [1e9, 0],
          )[1],
        step = Math.abs(a.X(1) - a.X(0)) || 1,
        set = new Set(C),
        nx = a.nx;
      const s = near(tx, tz),
        dist = new Map([[s, 0]]),
        Q = [s];
      for (let i = 0; i < Q.length; i++) {
        const k = Q[i];
        for (const d of [1, -1, nx, -nx]) {
          const m = k + d;
          if (set.has(m) && !dist.has(m) && (!a.nav || a.nav[m] !== 0) && Math.abs(a.hc[m] - a.hc[k]) < 0.75) {
            dist.set(m, dist.get(k) + 1);
            Q.push(m);
          }
        }
      }
      const held = new Set(),
        K = (c, on) => {
          if (held.has(c) === on) return;
          on ? held.add(c) : held.delete(c);
          dispatchEvent(
            new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c.slice(3).toLowerCase(), bubbles: true }),
          );
        };
      const t0 = performance.now();
      let far = 0;
      while (performance.now() - t0 < max * 1000 && Math.hypot(q.x - tx, q.z - tz) > 2.4) {
        let k = near(q.x, q.z);
        for (let n = 0; n < 2; n++) {
          let b = k;
          for (const d of [1, -1, nx, -nx]) if ((dist.get(k + d) ?? 1e9) < (dist.get(b) ?? 1e9)) b = k + d;
          k = b;
        }
        const dx = a.X(k) - q.x,
          dz = a.Z(k) - q.z,
          r = (dx - dz) * 0.707,
          u = -(dx + dz) * 0.707,
          l = Math.hypot(r, u) || 1;
        K('KeyD', r / l > 0.35);
        K('KeyA', r / l < -0.35);
        K('KeyW', u / l > 0.35);
        K('KeyS', u / l < -0.35);
        far = Math.max(far, dist.get(near(q.x, q.z)) ?? -1);
        await new Promise((f) => setTimeout(f, 16));
      }
      for (const c of [...held]) K(c, false);
      return [+((performance.now() - t0) / 1000).toFixed(1), +Math.hypot(q.x - tx, q.z - tz).toFixed(1), dist.size];
    };
  `);
  await p.eval(`${H} const s=[-6,4]; G.player.x=s[0]; G.player.z=s[1]; G.player.gy=G.arena.hAt(...s)`);
  out.walk = await p.eval(`return walkTo(-41,12,22)`);
  out.door = await pos();
  await p.shot('k-door');
  await press('KeyE', 'e');
  await p.wait(700);
  out.spire = await top();
  await p.eval(`document.querySelector('.gatep [data-a=go], .gatep .btn.big')?.click()`);
  await p.wait(2200);
  out.inside = await p.eval(`${H} return [G.mode,G.run?.type,G.arena.opt.kind,!!G.run?.rush]`);
  return out;
};
