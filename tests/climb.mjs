// The Spire. PART=rooms photographs every landing and hall; PART=run plays a whole climb with bosses dropped
// quickly, KEEP=len
export default async (p) => {
  for (let i = 0; i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0)); i++) {
    await p.wait(300);
  }
  await p.wait(500);
  const H = 'const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;';
  const out = {};
  await p.eval(
    `
      ${H}
      while (u.busy) u.close(true);
      G.mode = 'hub';
      g.R.zoomT = 1;
      g.seed?.(+${process.env.SEED || 7});
      g.climb({ len: '${process.env.LEN || 'full'}', level: 'med' });
    `,
  );
  await p.wait(1700);
  const st = () =>
    p.eval(
      `
        ${H}
        return {
          t: G.run?.type,
          s: G.run?.state,
          f: G.run?.floor,
          b: G.run?.bossId,
          sw: !!G.swap,
          busy: u.busy,
          cine: !!G.cine,
          kind: G.arena.opt.kind,
          theme: G.arena.opt.theme,
          fell: !!G.arena.fell,
          it: G.interactables.map((i) => i.label),
        };
      `,
    );
  if (process.env.PART === 'rooms') {
    await p.shot('c-gate');
    out.gate = await st();
    for (const k of (process.env.KINDS || 'loft,stair,eye').split(',')) {
      await p.eval(
        `
          ${H}
          const r = G.run;
          r.floor = ${{ loft: 2, stair: 4, eye: 7 }[k]}
          r.order = [];
          G.gold = 0;
          r.kinds = ['loft', 'stair', 'eye'].filter((q) => q !== '${k}').slice(0, 1);
          window.__k = '${k}';
          __THREE_GAME_TEST_HOOKS__.climbTo('${k}');
        `,
      );
      await p.wait(1500);
      await p.shot('c-' + k);
      await p.eval(
        `
          ${H}
          const s = G.arena.spots.gifts[1],
            q = G.player;
          q.x = s[0] + 1.5;
          q.z = s[1] + 1.5;
          q.gy = G.arena.hAt(q.x, q.z);
          g.R.camera(0.016, true);
        `,
      );
      await p.wait(700);
      await p.shot('c-' + k + '2');
      out[k] = await st();
    }
    return out;
  }
  if (process.env.PART === 'halls') {
    for (const q of (process.env.HALLS || '1:vesper,5:twins,8:ygrith').split(',')) {
      const [f, b] = q.split(':');
      await p.eval(
        `${H} const r=G.run; r.floor=${f - 1}; r.order=Array(12).fill('${b}'); __THREE_GAME_TEST_HOOKS__.climbTo('floor')`,
      );
      await p.wait(+process.env.CINE || 3600);
      await p.shot('c-in-' + b);
      await p.eval(
        `
          ${H}
          for (let i = 0; i < 900 && (G.cine || G.cutscene || !G.bosses); i++) g.sim(1 / 60);
          G.player.god = true;
          G.player.inv = 999;
          g.advance(60);
        `,
      );
      await p.wait(300);
      await p.shot('c-ff-' + b);
      out[b] = await p
        .eval(`return __THREE_GAME_DIAGNOSTICS__.state`)
        .then((s) => [s.fps, s.scale, s.calls, s.triangles]);
    }
    return out;
  }
  if (process.env.FROM) await p.eval(`${H} G.run.floor=${process.env.FROM}`);
  const log = [];
  let last = '';
  for (let i = 0; i < 700; i++) {
    const s = await p.eval(
      `
        ${H};
        const r = G.run,
          q = G.player;
        if (!r) return 'home';
        q.inv = 99;
        if (u.busy) {
          const b = document.querySelector(
            '.modal:last-child [data-a=t]:not(:disabled), .modal:last-child [data-a=b]:not(:disabled), .modal:last-child [data-a=ok]',
          );
          const end = document.querySelector('.over');
          if (end) {
            const t = end.innerText.replace(/\\n+/g, ' | ').slice(0, 260);
            end.querySelector('[data-a=ok]').click();
            return 'END ' + t;
          }
          b?.click();
          return '';
        }
        if (G.swap || G.cine || G.cutscene) return '';
        if (r.type === 'boss' && r.state === 'fight' && r.t > 0.9) {
          for (const e of G.enemies)
            if (!e.dead && !e.ghost) {
              e.armor = 0;
              e.hp = Math.min(e.hp, 60);
              e.inv = 0;
              e.sink = 0;
              g.hit(e, 500, 'attack', {});
            }
        }
        const l = G.interactables.filter((i) => i.act && (i.c || (i.mark && i.mark !== 'shop' && i.mark !== 'spring'))),
          gift = l.find((i) => i.c),
          door = l.find((i) => !i.c);
        const it = gift || door;
        if (it) {
          q.x = it.x;
          q.z = it.z;
          q.gy = G.arena.hAt(q.x, q.z);
          it.act();
        }
        return (
          r.floor +
          ' ' +
          r.type +
          ' ' +
          G.arena.opt.kind +
          ' ' +
          (r.bossId || '') +
          ' ' +
          r.state +
          (G.arena.fell ? ' FELL' : '')
        );
      `,
    );
    if (s && s !== last) {
      log.push(s);
      last = s;
    }
    if (s === 'home') break;
    await p.eval(`__THREE_GAME_TEST_HOOKS__.advance(${process.env.ADV || 45})`);
  }
  out.log = log;
  out.state = await p.eval(
    `
      ${H}
      return {
        rush: G.save.rush,
        ash: G.save.ash,
        shards: G.save.shards,
        geo: __THREE_GAME_DIAGNOSTICS__.state.geometries,
      };
    `,
  );
  return out;
};
