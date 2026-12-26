// The Vigil. PART=light: what the lamp and the dark do, with pictures. PART=run: a whole night with foes dropped quickly.
// PART=fall: the hero goes down in the first watch. PART=back: a night that was left goes on where it stood
const PART = process.env.PART || 'run';
const THEME = process.env.THEME; // realm.theme
const H = 'const g=__THREE_GAME_TEST_HOOKS__,G=g.G,u=g.ui;';

const TAKE = `
  const b = document.querySelector(
    '.modal:last-child [data-a=t]:not(:disabled), .modal:last-child [data-a=b]:not(:disabled), .modal:last-child [data-a=ok]',
  );
  b?.click();
`;

export default async (p) => {
  for (let i = 0; i < 40 && !(await p.eval('return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena').catch(() => 0)); i++) {
    await p.wait(300);
  }
  await p.wait(500);
  const out = { wrong: [] };
  const need = (ok, what) => ok || out.wrong.push(what);
  const run = (js) => p.eval(`${H} ${js}`);
  await run(`
    while (u.busy) u.close(true);
    G.mode = 'hub';
    g.R.zoomT = 1;
    g.seed(${+process.env.SEED || 7});
    g.vigil({ level: '${process.env.LEVEL || 'med'}' });
  `);
  await p.wait(1700);
  const [realm, theme] = (THEME || '').split('.');
  if (theme) {
    await run(`
      const r = G.run;
      r.soil = ['wood', 'brass', 'abyss'].indexOf('${realm}');
      r.themes[r.soil] = ['${theme}'];
      r.watch = 0;
      g.modes.enter({ type: 'vigil' });
      g.R.fade = g.R.fadeT = 0;
    `);
    await p.wait(400);
  }
  const night = () =>
    run(`
      const r = G.run, L = r?.lamp, q = G.player;
      return r && { type: r.type, state: r.state, watch: r.watch, wave: r.wave, waves: r.waves, depth: r.depth,
        oil: L?.oil, reach: L?.reach, strayed: L?.strayed, hp: q.hp, foes: G.enemies.filter((e) => !e.dead).length,
        fell: !!G.arena.fell, chests: G.interactables.filter((i) => i.gift).length, carry: r.carry.length,
        dark: G.dark, doors: r.doors.map((d) => d.t.type), open: r.doors.filter((d) => d.open).length };
    `);
  const go = (n) => run(`g.advance(${n})`);
  // whoever lights it stands beside it
  const light = () =>
    run(`
      const it = G.interactables.find((i) => i.mark === 'lantern'), q = G.player;
      q.x = it.x + 1.8; q.z = it.z + 1.8; q.gy = G.arena.hAt(q.x, q.z);
      it.act();
    `);

  if (PART === 'light') {
    await go(60);
    const before = await night();
    need(before.type === 'vigil' && before.state === 'quiet', 'the lamp waits to be lit');
    need(before.chests === 3, 'three gifts');
    need(!before.fell, 'the ground was made');
    await p.shot('v-before');
    await light();
    await go(3);
    await run('G.player.god = false');
    const lit = await night();
    need(lit.state === 'fight', 'lighting it begins the fight');
    need(lit.chests === 0 && lit.carry === 3, 'gifts nobody took are kept');
    // the very frame they rise in, before they have taken a step
    const rose = await run(`
      const [x, z] = G.arena.spots.lamp;
      for (let i = 0; i < 200 && !G.enemies.length; i++) g.sim(1 / 60);
      return { far: Math.hypot(G.enemies[0].x - x, G.enemies[0].z - z), reach: G.run.lamp.reach };
    `);
    need(rose.far > rose.reach, `foes rise in the dark: ${rose.far} of ${rose.reach}`);
    await go(120);
    await p.shot('v-lit');
    const first = await night();
    need(first.wave === 1 && first.foes > 0, 'the first wave has come');
    need(first.oil < 100, 'the lamp burns down');
    // nobody but the dark may hurt them now
    await run(`
      for (const e of G.enemies) { e.dead = true; e.deadT = 9; }
      G.proj.length = 0;
      G.run.wave = G.run.waves; G.run.lamp.since = 1e9; G.run.pend = 9;
      G.run.lamp.oil = 0;
      const q = G.player, k = G.arena.cells.map((k) => [G.arena.X(k), G.arena.Z(k)]);
      const far = k.sort((a, b) => Math.hypot(...b) - Math.hypot(...a)).find(([x, z]) => G.arena.free(x, z, 0.8));
      [q.x, q.z] = far; q.gy = G.arena.hAt(q.x, q.z); q.hp = 40;
    `);
    await go(60);
    const early = await night();
    need(early.hp === 40, 'the dark waits a moment');
    await go(60 * 4);
    const bitten = await night();
    need(bitten.hp < 32 && bitten.hp > 20, `the dark bites: 40 to ${bitten.hp}`);
    need(Math.abs(bitten.reach - 3.5) < 0.05, 'an empty lamp still gives a little light');
    await p.shot('v-dark');
    await go(60 * 16);
    const spared = await night();
    need(spared.hp >= 1 && spared.hp < 3, `the dark alone never kills: ${spared.hp}`);
    await run(`const [x, z] = G.arena.spots.lamp; G.player.x = x + 2; G.player.z = z + 2; G.player.hp = 50;`);
    await go(120);
    need((await night()).hp === 50, 'it is safe in the light');
    await p.shot('v-low');
    out.end = await night();
    return out;
  }

  if (PART === 'fall') {
    await go(60);
    await light();
    await go(120);
    await run('g.hurt(1e5)');
    const log = [];
    for (let i = 0; i < 40; i++) {
      await go(30);
      const end = await run(`return document.querySelector('.end')?.innerText.replace(/\\n+/g, ' | ')`);
      if (end) {
        log.push(end);
        break;
      }
      await p.wait(100);
    }
    await p.wait(1200);
    await p.shot('v-end-lost');
    need(log.length, 'the window at the end');
    await run(`document.querySelector('.end [data-a=ok]').click()`);
    await p.wait(300);
    await run(`document.querySelector('.end [data-a=ok]')?.click()`);
    await p.wait(1600);
    out.save = await run(`return { ...G.save.vigil, mode: G.mode, run: !!G.run, waiting: !!g.waiting() }`);
    need(out.save.mode === 'hub' && !out.save.waiting, 'home again');
    need(out.save.best.med === 0, 'no watch was kept');
    return { ...out, log };
  }

  // drops whatever stands there and walks through every door
  const step = () =>
    run(`
      const r = G.run, q = G.player;
      if (!r) return 'home';
      q.inv = 99;
      const end = document.querySelector('.end');
      if (end) return 'END ' + end.innerText.replace(/\\n+/g, ' | ').slice(0, 300);
      if (u.busy) { ${TAKE} return ''; }
      if (G.swap || G.cine || G.cutscene) return '';
      if (r.type === 'vigil' && r.state === 'fight' && r.t > 0.9)
        for (const e of G.enemies) if (!e.dead && !e.ghost) { e.armor = 0; e.inv = 0; e.sink = 0; g.hit(e, Math.max(500, e.maxHp / 3), 'attack', {}); }
      const l = G.interactables, d = r.doors.find((d) => d.open)?.d;
      const near = (i) => Math.hypot(i.x - d.x, i.z - d.z);
      const it = l.find((i) => i.gift)
        || (r.type === 'vigil' && r.state === 'quiet' && l.find((i) => i.mark === 'lantern'))
        || (d && l.filter((i) => near(i) < 1.5)[0]);
      if (it) { q.x = it.x; q.z = it.z; q.gy = G.arena.hAt(q.x, q.z); it.act(); }
      return [r.type, 'watch ' + r.watch, r.state, r.type === 'vigil' ? r.wave + '/' + r.waves + (r.lamp?.guardian ? ' ' + r.lamp.guardian.id : '') : ''].join(' ');
    `);
  const log = [];
  const seeds = new Set();
  let last = '';
  for (let i = 0; i < 500; i++) {
    const s = await step();
    if (s && s !== last) log.push((last = s));
    if (s === 'home' || s.startsWith('END')) break;
    const at = await run(`return [G.run?.type, G.arena.opt.seed, G.run?.watch]`);
    if (at[0] === 'vigil') seeds.add(at[1]);
    if (PART === 'back' && log.some((l) => l.startsWith('shop'))) break;
    await go(+process.env.ADV || 40);
  }
  if (PART === 'back') {
    const left = await night();
    await run('g.leaveRun()');
    await p.wait(1800);
    need(await run('return !!g.waiting()'), 'the night is kept');
    await run('g.resumeRun(true)');
    await p.wait(1800);
    const back = await night();
    need(
      back?.type === left.type && back.watch === left.watch && back.depth === left.depth,
      'and goes on where it stood',
    );
    return { ...out, left, back };
  }
  await p.wait(1500);
  await p.shot('v-end-won');
  out.log = log;
  out.save = await run(`return { ...G.save.vigil, ash: G.save.ash, shards: G.save.shards }`);
  need(seeds.size === 1, 'the same ground in every watch');
  need(out.save.clears.med === 1, 'the night is written down');
  need(
    log.some((l) => l.startsWith('END')),
    'the window at the end',
  );
  return out;
};
