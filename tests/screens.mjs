// Every screen of the game, one picture each, to look at them side by side.  TAG=now PART=home|run node tests/cdp.mjs
// tests/screens.mjs --url http://localhost:5199/?debug --size 1280x800 [--mobile]     ONLY=spire,end limits it
export default async (p) => {
  const T = process.env.TAG || 'now';
  const only = process.env.ONLY?.split(',');
  const art = process.env.ART; // print or forged
  const run = (s) => p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, u = g.ui, s = G.save, P = G.player; ${s}`);
  const out = {};
  const shot = async (n, open, ms = 650) => {
    if (only && !only.includes(n)) return;
    try {
      await run(`while (u.busy) u.close(true); u.guard = 0; ${open}`);
      await p.wait(ms);
      await p.shot(`s-${T}-${n}`);
    } catch (e) {
      out[n] = String(e).split('\n')[0];
    }
  };
  const part = process.env.PART || 'home';
  await p.wait(500);
  if (art) await run(`G.settings.art = '${art}'`);
  if (part === 'home') {
    await shot('title', `u.title?.()`, 1500);
    await run(`while (u.busy) u.close(true);
      for (const k of ['wherry', 'hobb', 'selka', 'pip', 'elder']) ((s.folk ||= {})[k] ||= { n: 1 }).met = 1;
      Object.assign(s, { ash: 260, shards: 6, wins: 3 }); s.foes ||= {}; for (const k in g.DEF) s.foes[k] = 3;
      s.rush = { last: 'full', best: { short: 3, full: 5 }, clears: { short: 2 }, times: { short_med: 545 } }; s.met.vesper = 1;
      g.hub();`);
    await p.wait(1800);
    await shot('hub', '');
    await shot(
      'armoury2',
      `u.station('armoury'); document.querySelector('[data-d="@coil"]').dispatchEvent(new Event('pointerover', { bubbles: true }))`,
    );
    for (const k of ['armoury', 'cards', 'vows', 'novas', 'ledger', 'errands']) await shot(k, `u.station('${k}')`);
    await shot('folk', `u.folk(G.folk.find((n) => n.id === 'tamsin'))`);
    await shot('descend', `u.descend(() => {}, 1)`);
    await shot('spire', `u.climb(() => {}, 1)`);
    const end = (w) =>
      `u.climbEnd({ won: ${w}, down: ${w ? 9 : 4}, floor: ${w ? 9 : 5}, of: 9, climb: 'full', time: 812, dmg: 48210, taken: 320, lvl: 9, flawless: 2, ash: 210, shards: 3, by: 'The Orrery', order: ['vesper','groth','hesk','ossuar','vharok','twins','ormgrath','ygrith','orrhal'].slice(0, ${w ? 9 : 5}) }, () => {})`;
    await shot('climbend', end(false));
    await shot('climbwon', end(true));
    const st = (w) =>
      `u.summary({ won: ${w}, time: 1210, rooms: 14, kills: 88, dmg: 25010, taken: 210, lvl: 6, streak: 31, flawless: 3, gold: 640, ash: 120, shards: 2, by: 'a Husk', boons: [], deeds: [] }, () => {})`;
    await shot('end', st(false));
    await shot('won', st(true));
    await shot('controls', `u.controls()`);
    await shot('settings', `u.settings()`);
    await shot('online', `u.online()`, 1200);
  } else {
    await run(
      `while (u.busy) u.close(true); s.hero = 'bram'; if (!s.awake.includes('bram')) s.awake.push('bram'); g.seed(5); g.start();`,
    );
    await p.wait(2600);
    await run(`P.inv = 999; P.boons.push({ id: 'em_a', rar: 1, lvl: 1 }, { id: 'em_s', rar: 2, lvl: 1 }); P.recalc();`);
    await shot('play', '');
    await shot('pause', `u.pause()`);
    await shot(
      'boons',
      `u.boons('ember', [{ id: 'em_a', rar: 1, lvl: 1 }, { id: 'em_s', rar: 2, lvl: 1 }, { id: 'em_c', rar: 0, lvl: 1 }], () => {}, () => null)`,
      1200,
    );
    await shot('temper', `u.temper(P.hero, P.hero.techs.slice(0, 3), () => {})`, 1200);
    await shot('dust', `u.dust(P.boons.slice(0, 2), () => {})`, 1200);
    await shot('sparks', `u.sparks(3, () => g.rollSparks(3), () => {})`, 1200);
    await shot('paths', `u.paths(3, P.hero, () => {})`, 1200);
    await shot(
      'steps',
      `const k = Object.keys(P.hero.callings)[0]; u.steps(6, k, Object.keys(P.hero.callings[k].steps).slice(0, 3), () => {})`,
      1200,
    );
    await run(`while (u.busy) u.close(true); g.room(1, 7, 'shop');`);
    await p.wait(2000);
    await shot('trade', `G.interactables.find((i) => i.mark === 'shop').act()`, 1200);
    await run(`while (u.busy) u.close(true); g.room(0, 4, 'event');`);
    await p.wait(2000);
    await shot('event', `G.interactables.find((i) => i.mark === 'event').act()`, 1200);
  }
  return out;
};
