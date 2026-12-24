// PART=descent|climb|file runs one third.
// Leave a run, close the page, come back: the same hero, the same place, nothing gained or lost. For a
// descent and for a climb.
const T = '__THREE_GAME_TEST_HOOKS__';
const NAME = process.env.OUT || 'resume';

export default async (p) => {
  const out = {};
  const bad = [];
  const ok = (n, v, w = true) => {
    if (JSON.stringify(v) !== JSON.stringify(w)) {
      bad.push(`${n}: ${JSON.stringify(v)} (wanted ${JSON.stringify(w)})`);
    }
  };
  const ready = async () => {
    for (
      let i = 0;
      i < 60 && !(await p.eval(`return !!window.${T}?.G.arena && !document.querySelector('#load')`).catch(() => 0));
      i++
    ) {
      await p.wait(300);
    }
  };
  const reload = async () => {
    await p.eval('location.reload()').catch(() => {});
    await p.wait(1500);
    await ready();
  };
  const until = async (c, n = 40) => {
    for (let i = 0; i < n; i++) {
      if (await p.eval(`const {G,ui}=${T}; return !!(${c})`)) return true;
      await p.wait(150);
    }
    return false;
  };
  const me = () =>
    p.eval(
      `
        const { G } = ${T},
          p = G.player,
          r = G.run;
        return {
          hid: p.hid,
          aspect: p.aspect.id,
          nova: p.novaDef.id,
          hp: p.hp,
          max: p.maxHp,
          charge: p.nova,
          boons: p.boons,
          strength: +p.st.all.toFixed(3),
          owed: r.owed,
          steps: p.steps,
          path: p.path,
          tmp: [...p.tmp],
          wicks: p.wicks,
          armor: +p.st.armor.toFixed(3),
          gold: r.gold,
          lvl: r.lvl,
          xp: r.xp,
          realm: r.realm,
          room: r.room,
          depth: r.depth,
          floor: r.floor,
          type: r.type,
          omen: r.omen,
          themes: r.themes,
          order: r.order,
          boss: r.bossId,
          n: String(r.rush?.n),
          diff: r.diff,
          vows: G.save.vows,
          seed: G.arena.opt.seed,
          theme: G.arena.opt.theme,
          plan: r.plan?.map((w) => w.map((o) => o.id)),
          doors: r.doors.map((d) => [d.t.type, d.t.reward?.kind, d.t.reward?.star, d.t.omen]),
          ash: G.save.ash,
          shards: G.save.shards,
          runs: G.save.runs,
        };
      `,
    );
  const same = (n, a, b) => {
    for (const k in a) ok(`${n} ${k}`, b[k], a[k]);
  };
  const click = (a) =>
    p.eval(
      `
        const b = [...document.querySelectorAll('.modal')].at(-1)?.querySelector('[data-a="${a}"]');
        b?.click();
        return b?.textContent.trim().slice(0, 40) || null;
      `,
    );
  const part = process.env.PART || 'descent,climb,file';
  const on = (k) => part.includes(k);
  await ready();
  if (on('descent')) {
    // a descent, half built, in the middle of a fight
    await p.eval(
      `
        const { G, ui, start, seed } = ${T};
        while (ui.busy) ui.close(true);
        G.mode = 'hub';
        const s = G.save;
        s.run = null;
        if (!s.awake.includes('nerys')) s.awake.push('nerys');
        s.hero = 'nerys';
        s.vows = { life: 1 };
        s.ash = 500;
        s.shards = 10;
        start('easy');
      `,
    );
    ok('starts', await until(`G.run?.depth===1&&!G.swap`));
    await p.eval(
      `
        const h = ${T},
          { G, BOONS } = h,
          p = G.player;
        p.god = true;
        h.boon('em_a', 2, 3);
        h.boon('da_5', 1, 1);
        p.path = 'whaler';
        p.steps.push('wh0', 'wh1');
        p.tmp.add(p.hero.techs[0].id);
        p.bonusHp = 25;
        G.run.lvl = 6;
        p.recalc();
        p.hp = 61;
        p.nova = 42;
        G.run.gold = 77;
        G.run.xp = 9;
        G.run.realm = 1;
        G.run.room = 3;
        h.room(1, 5, 'combat', { kind: 'boon', star: 'tide' }, { omen: undefined });
      `,
    );
    await p.wait(400);
    const a = await me();
    out.descent = { room: a.depth, plan: a.plan, doors: a.doors };
    await until(`G.run.state==='fight'`);
    const saved = await p.eval(`return !!document.querySelector('.saved')`);
    ok('saved mark', saved);
    // win some Ash and get hurt, then the page goes away
    await p.eval(
      `
        const { G } = ${T};
        G.player.hp = 12;
        G.run.gold = 500;
        G.save.run.got.ash += 33;
        G.save.ash += 33;
        G.save.run.got.shards += 2;
        G.save.shards += 2;
      `,
    );
    await reload();
    out.title = await p.eval(`return document.querySelector('.title nav')?.innerText`);
    await p.wait(400);
    await p.shot(`${NAME}-title`);
    ok('continue', await click('back'), 'Continue');
    ok('back in', await until(`G.run?.depth===${a.depth}&&!G.swap&&G.mode==='run'`));
    same('descent', a, await me());
    ok('fights on', await until(`G.run.state==='fight'&&G.enemies.length>0`));
    await p.shot(`${NAME}-back`);
    // out through the pause page, back in through the gate
    await p.eval(`const {ui,G}=${T}; G.player.god=true; ui.pause()`);
    await p.wait(300);
    await p.shot(`${NAME}-pause`);
    out.leave = await click('leave');
    ok('title again', await until(`G.mode==='title'&&!G.swap&&document.querySelector('.title')`));
    await p.wait(300);
    await click('go');
    await until(`G.mode==='hub'`);
    await p.eval(`const {G,ui}=${T}; G.save.hero='maren'; G.save.vows={}; ui.descend(()=>{})`);
    await p.wait(300);
    await p.shot(`${NAME}-gate`);
    out.gate = await p.eval(`return document.querySelector('.modal:last-of-type')?.innerText`);
    await click('back');
    await until(`G.run?.depth===${a.depth}&&!G.swap`);
    same('gate', a, await me());
    // giving it up lets it go for good
    await p.eval(`const {ui}=${T}; ui.pause()`);
    await p.wait(300);
    await click('quit');
    await click('quit');
    await until(`G.mode==='hub'&&!G.swap`);
    ok('given up', await p.eval(`return ${T}.G.save.run`), null);
    // a run saved when every Wick was a choice between Sparks: the Wicks themselves now make up for them
    await p.eval(`const {G,start}=${T}; G.mode='hub'; start('easy')`);
    await until(`G.run?.depth===1&&!G.swap`);
    await p.eval(
      `
        const { G } = ${T};
        const q = G.save.run;
        q.run.lvl = 6;
        q.run.owed = [4, 5, 6];
        q.me.path = Object.keys(G.player.hero.callings)[0];
        q.me.sparks = [{ id: 'might', rar: 1 }, { id: 'stout', rar: 0 }];
      `,
    );
    await reload();
    await click('back');
    await until(`G.run?.depth===1&&!G.swap&&G.mode==='run'`);
    const o = await me();
    ok('old run: strength of its Wicks', o.strength >= 0.1, true);
    ok('old run: only the lesson is owed', o.owed, [6]);
  }
  if (on('climb')) {
    // the endless climb: the length has no number, the order of bosses must hold
    await p.eval(
      `
        const h = ${T},
          { G, ui } = h;
        while (ui.busy) ui.close(true);
        G.save.rush.clears.full = 1;
        h.climb({ len: 'endless', level: 'hard' });
      `,
    );
    ok('climbs', await until(`G.run?.rush&&G.run.type==='rest'&&!G.swap`));
    const g0 = await me();
    await reload();
    await click('back');
    await until(`G.run?.rush&&!G.swap&&G.run.type`);
    same('gatehall', g0, await me());
    await p.eval(`const {G}=${T}; G.player.god=true; __THREE_GAME_TEST_HOOKS__.climbTo('floor')`);
    await until(`G.run.floor===1&&!G.swap`);
    const f = await me();
    await reload();
    await p.wait(300);
    out.climb = await p.eval(`return document.querySelector('.wait')?.innerText`);
    await click('back');
    await until(`G.run?.floor===1&&!G.swap`);
    same('floor', f, await me());
    ok('boss comes', await until(`G.bosses?.length&&G.run.state==='fight'`, 60));
    await p.eval(`const {G}=${T}; __THREE_GAME_TEST_HOOKS__.climbTo('loft')`);
    await until(`G.run.type==='rest'&&!G.swap`);
    const l = await me();
    await reload();
    await click('back');
    await until(`G.run?.type==='rest'&&!G.swap`);
    same('landing', l, await me());
  }
  if (on('file')) {
    await p.eval(`const {G,ui,start}=${T}; while(ui.busy)ui.close(true); G.mode='hub'; start('easy')`);
    await until(`G.run?.depth===1&&!G.swap&&G.save.run`);
    // death ends it at once
    await p.eval(
      `
        const { G } = ${T};
        G.save.equipped = [];
        const q = G.player;
        q.god = false;
        q.wicks = 0;
        q.inv = 0;
        q.barrier = 0;
        q.ward = 0;
        q.hp = 0;
        q.lethal();
      `,
    );
    out.dead = await p.eval(`const {G}=${T}; return [G.player.dead,G.save.run]`);
    ok('death', out.dead, [true, null]);
    // a save cut short falls back on the spare copy; a file goes out and comes in; rubbish does not
    out.file = await p.eval(
      `
        const h = ${T},
          { G } = h;
        G.save.ash = 4321;
        const t = h.pack();
        G.save.ash = 1;
        const r = [h.unpack('nonsense'), h.unpack('{"a":1}'), h.unpack('[]'), G.save.ash, h.unpack(t), G.save.ash];
        h.unpack(t.replace('4321', '"<img src=x>"'));
        r.push(G.save.ash);
        h.unpack(t);
        return r;
      `,
    );
    ok('file', out.file, [false, false, false, 1, true, 4321, 0]);
    await reload();
    await p.eval(
      `
        for (const [t, k] of [
          [window, 'pagehide'],
          [document, 'visibilitychange'],
        ])
          t.addEventListener(k, () => localStorage.setItem('lampwright.save.v1', '{"ash":43'));
      `,
    );
    await reload();
    ok('spare copy', await p.eval(`return ${T}.G.save.ash`), 4321);
  }
  out.bad = bad;
  out.verdict = bad.length ? 'BROKEN' : 'ok';
  return out;
};
