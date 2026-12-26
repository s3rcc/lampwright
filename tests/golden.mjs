// Plays fixed scenes from fixed seeds and compares every number with a recording (tests/golden/<part>.json).
// For refactoring: when code only moves, nothing here may change, not even the order in which chance is asked.
//   PART=rooms node tests/cdp.mjs tests/golden.mjs --size 1280x720 --url "http://localhost:5199/?debug"
//   RECORD=1 writes the recording again. Do that only for a change of behaviour that was meant.
// PART is rooms, modes, heroes or foes; each needs its own browser, so they can run side by side (npm run test:golden).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const PART = process.env.PART || 'rooms';
const FILE = `tests/golden/${PART}.json`;

/** runs inside the page before every scene: one stream of chance, no timers, menus that answer themselves */
const SETUP = `
  const g = __THREE_GAME_TEST_HOOKS__, G = g.G, u = g.ui, I = g.input;
  const { rnd } = await import('/src/core/utils.js');
  const log = [];
  const round = (v) => typeof v === 'number' ? +v.toFixed(3) : v;
  let m = 12345;
  const chanceOf = Math.random;
  Math.random = () => ((m = (m * 48271) % 2147483647) / 2147483647);
  G.settings.quality = 'high';
  g.R.setTier('high');
  G.settings.reduced = false;
  G.settings.scenes = false; // they have a test and a chance of their own
  const own = {};
  const stub = (k, f) => { own[k] = Object.hasOwn(u, k) ? u[k] : undefined; u[k] = (...a) => { log.push([k, ...a.filter((q) => typeof q !== 'object' && typeof q !== 'function')].join('|')); return f?.(...a); }; };
  stub('boons', (s, l, cb, reroll) => { log.push(l.map((b) => b.id + b.rar).join()); if (reroll) { const again = reroll(); if (again) { log.push('again ' + again.map((b) => b.id + b.rar).join()); l = again; } } cb(l[0]); });
  stub('temper', (h, l, cb) => { log.push(l.map((t) => t.id).join()); cb(l[0]); });
  stub('dust', (l, cb) => { log.push(l.map((b) => b.id).join()); cb(l[0]); });
  stub('paths', (l, h, cb) => cb(Object.keys(h.callings)[0]));
  stub('steps', (l, p, list, cb) => { log.push(list.map((k) => k.id || k).join()); cb(list[0].id || list[0]); });
  let choice = 0;
  stub('event', (ev, n, items, then) => { log.push(items.map((i) => i.name + ':' + i.d).join('/')); if (!items[choice % items.length].act(then)) then(); });
  stub('trade', (n, line, list, pay) => { log.push(line); for (let i = 0; i < list().length; i++) { const r = list()[i]; log.push(r.name + ':' + r.d + ':' + r.cost + ':' + !!r.off); if (!r.off && pay(r.cost)) r.act(); } });
  stub('summary', (st) => log.push(JSON.stringify(st, (k, v) => round(v))));
  stub('climbEnd', (st) => log.push(JSON.stringify(st, (k, v) => round(v))));
  for (const k of ['realmCard', 'bossCard', 'roomTag', 'floorTag', 'toast', 'grade', 'bark', 'say', 'hint', 'near', 'novaFlash', 'levelUp', 'callout', 'blaze']) stub(k);
  const snap = (n) => {
    const p = G.player, r = G.run;
    log.push(JSON.stringify([n, G.mode, p && [p.x, p.z, p.hp, p.maxHp, p.lumen, p.nova, p.boons.map((b) => b.id + b.rar + b.lvl).join(), [...p.tmp].join(), p.steps.join(), +p.st.all.toFixed(3)],
      r && [r.type, r.state, r.realm, r.room, r.depth, r.gold, r.wave, r.waves, r.hpScale, r.foeDmg, r.haste, r.floor ?? null, r.rerolls, r.carry.length, r.owed.length, (r.doors || []).map((d) => [d.t.type, d.t.reward?.kind, d.t.reward?.star, d.t.reward?.bonus, d.t.omen, d.t.label, d.open])],
      G.save.ash, G.save.shards, G.save.kills, G.maxAtk,
      G.enemies.map((e) => [e.id, e.x, e.z, e.hp, e.armor, e.affix, e.haste, e.burn, e.chill, e.stun, e.dead]),
      G.interactables.map((i) => [i.label, i.sub, i.mark, i.cost ?? null, i.x, i.z]), G.proj.length, G.haz.length, G.zones.length], (k, v) => round(v)));
  };
  const sim = (n, f) => { for (let i = 0; i < n; i++) { f?.(i); g.sim(1 / 60); } };
  const alive = () => { G.player.hp = G.player.maxHp; };
  const kill = (max = 2400) => { let n = 0; while (n++ < max && (G.run.state === 'enter' || G.run.state === 'fight')) { alive(); if (n % 20 === 0) for (const e of G.enemies.slice()) if (!e.dead && !e.ghost) g.hit(e, 1e6, 'attack', {}); g.sim(1 / 60); } return n; };
  const use = (f) => { const it = G.interactables.find(f); if (!it) { log.push('nothing to use'); return; } G.player.x = it.x + 0.5; G.player.z = it.z + 0.5; it.act(); };
  const begin = (seed, hero = 'maren') => { while (u.busy) u.close(true); g.hold(true); G.save.hero = hero; if (!G.save.awake.includes(hero)) G.save.awake.push(hero); g.seed(seed); G.mode = 'hub'; G.swap = null; g.start('med'); sim(70); };
  const end = () => { log.push('chance ' + rnd()); Math.random = chanceOf; for (const k in own) if (own[k]) u[k] = own[k]; else delete u[k]; return log; };
`;

const scene = (body) => `${SETUP} try { ${body} } catch (e) { log.push('ERROR ' + e.stack); } return end();`;

const REWARDS = ['boon', 'temper', 'dust', 'heart', 'vial', 'gold', 'ash', 'shard'];

const PARTS = {
  rooms: {
    // each reward once, after a fight, then the doors it leaves behind and one step through them
    ...Object.fromEntries(
      REWARDS.map((k, i) => [
        `reward ${k}`,
        `begin(${100 + i}); g.boon(Object.keys(g.BOONS)[${i * 3}]); G.player.recalc();
         g.seed(${200 + i}); g.room(${i % 3}, ${2 + (i % 5)}, '${i % 2 ? 'elite' : 'combat'}', { kind: '${k}', star: 'frost', bonus: ${i % 3 ? 0 : 0.6} });
         snap('in'); kill(); snap('cleared'); sim(150, alive); snap('gift'); use((q) => q.gift); sim(120, alive); snap('taken');
         use((q) => q.act && !q.gift && G.run.doors.some((d) => Math.abs(d.d.x - q.x) < 2)); sim(60, alive); snap('next');`,
      ]),
    ),
    ...Object.fromEntries(
      [0, 1, 2].map((r) => [
        `guardian ${r}`,
        `begin(${300 + r}); g.seed(${310 + r}); g.room(${r}, 4, 'mini', { kind: 'gold', bonus: 0.3 }); sim(240, alive); snap('fight'); kill(); sim(200, alive); snap('after');`,
      ]),
    ),
    ...Object.fromEntries(
      [0, 1, 2].map((r) => [
        `shop ${r}`,
        `begin(${400 + r}); g.seed(${410 + r}); g.room(${r}, 7, 'shop', null); G.run.gold = 2000; sim(60); snap('in');
         use((q) => q.ware); sim(30); use((q) => q.mark === 'shop' && !q.ware); sim(30); snap('traded'); G.player.hp = 20; use((q) => q.mark === 'spring'); G.run.gold = 1; use((q) => q.ware); sim(10); snap('after');`,
      ]),
    ),
    ...Object.fromEntries(
      [0, 1, 2, 3, 4, 5].map((i) => [
        `wanderer ${i}`,
        `begin(${500 + i}); choice = ${i % 3}; g.boon(Object.keys(g.BOONS)[4]); G.player.recalc(); g.seed(${510 + i}); g.room(${i % 3}, 4, 'event', null); sim(60); snap('in'); use((q) => q.mark === 'event' && q.r === 2.7); sim(60); snap('after');`,
      ]),
    ),
  },
  modes: {
    ...Object.fromEntries(
      [0, 1, 2].map((r) => [
        `realm boss ${r}`,
        `begin(${600 + r}); g.seed(${610 + r}); g.room(${r}, 8, 'boss'); sim(900, alive); snap('fight'); kill(4000); snap('down'); sim(700, alive); snap('gift');
         ${r < 2 ? `use((q) => q.gift); sim(100, alive); use((q) => q.act); sim(60, alive); snap('next realm');` : `snap('won');`}`,
      ]),
    ),
    climb: `begin(700); G.mode = 'hub'; G.swap = null; g.seed(701); g.climb({ len: 'short', level: 'med' }); sim(70); snap('gatehall');
      for (let i = 0; i < 3; i++) { use((q) => q.gift); sim(80, alive); }
      snap('ready'); for (const q of G.run.doors) q.open || 0;
      for (let f = 0; f < 3; f++) { __THREE_GAME_TEST_HOOKS__.climbTo('floor'); sim(70, alive); snap('floor ' + f); sim(900, alive); kill(4000); sim(500, alive); snap('down ' + f); if (f < 2) { use((q) => q.gift); sim(100, alive); snap('doors ' + f); g.seed(710 + f); use((q) => q.act); sim(80, alive); snap('landing ' + f); G.run.gold = 900; use((q) => q.mark === 'shop'); sim(30); use((q) => q.gift); sim(100, alive); snap('left ' + f); } }`,
    'climb lost': `begin(720); G.mode = 'hub'; G.swap = null; g.seed(721); g.climb({ len: 'full', level: 'easy' }); sim(70); __THREE_GAME_TEST_HOOKS__.climbTo('floor'); sim(900, alive);
      const p = G.player; p.wicks = p.revives = p.barrier = 0; p.inv = 0; G.cutscene = 0; p.hp = 0; p.lethal(); sim(300); snap('lost');`,
    'run lost': `begin(730); g.seed(731); g.room(1, 3, 'combat'); sim(200, alive); const p = G.player; p.wicks = p.revives = p.barrier = 0; p.inv = 0; p.hp = 0; p.lethal(); sim(300); snap('lost');`,
    'left and resumed': `begin(740); g.seed(741); g.room(1, 5, 'elite', { kind: 'heart' }); sim(60, alive); snap('before'); g.leaveRun(); sim(70); snap('title'); g.resumeRun(); sim(70, alive); snap('back');`,
  },
  heroes: Object.fromEntries(
    ['maren', 'sorrel', 'bram', 'ilse', 'odo', 'tove', 'nerys', 'morrow', 'ligeia'].map((id, i) => [
      id,
      `begin(${800 + i}, '${id}'); g.seed(${810 + i}); g.room(${i % 3}, 5, 'combat'); G.run.lvl = 1;
       sim(1500, (n) => { alive(); G.player.lumen = G.player.maxLumen; if (n % 300 === 0) G.player.nova = 100;
         const k = ['attack', 'attack', 'special', 'cast', 'dash', 'nova'][Math.floor(n / 40) % 6]; if (n % 40 === 0) I.down(k); if (n % 40 === ${10 + i * 3}) I.up(k); if (n % 250 === 249) snap(n); });`,
    ]),
  ),
  // every ordinary foe in every crown; bosses are in 'modes', foes for several heroes in tests/together.mjs
  foes: Object.fromEntries(
    ['Volatile', 'Swift', 'Vampiric', 'Warded', 'Splitting', 'Dimming', 'Biting', 'Hushing'].map((a, i) => [
      a,
      `begin(${900 + i}); g.seed(${910 + i}); g.room(${i % 3}, 5, 'combat'); G.run.waves = 0; G.run.state = 'x'; for (const e of G.enemies) e.dead = true; sim(60, alive);
       const ids = Object.keys(g.DEF).filter((k) => !g.DEF[k].boss && !g.DEF[k].mini && !g.DEF[k].fixed && g.DEF[k].rank && !g.DEF[k].heads && k !== 'dummy').filter((_, n) => n % 8 === ${i});
       log.push(ids.join());
       for (const id of ids) { g.seed(${920 + i}); const e = g.spawnFoe(id, G.player.x + 3, G.player.z + 3, { elite: true, affix: '${a}' }); sim(420, (n) => { G.player.hp = Math.max(G.player.hp, 60); if (n % 90 === 80) g.hit(e, 12, 'attack', {}); }); snap(id); for (const q of G.enemies.slice()) g.hit(q, 1e6, 'attack', {}); sim(90, alive); for (const q of G.enemies.slice()) g.hit(q, 1e6, 'attack', {}); sim(90, alive); snap(id + ' dead'); }`,
    ]),
  ),
};

/**
 * Loads the page again with its clock and chance fixed and no frames of its own. Otherwise the title runs for as long
 * as the page took to load, leaves the camera a hair elsewhere, and the hero aims a hair differently.
 * It also waits for the picture of the effects, which the game itself does not: until that is there a hit throws sparks
 * instead, and those ask the same stream of chance as the rules.
 */
async function freeze(p) {
  const url = await p.eval('return location.href');
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      window.requestAnimationFrame = () => 0;
      Date.now = () => 1.7e12;
      { let m = 4242; Math.random = () => (m = (m * 48271) % 2147483647) / 2147483647; }
      localStorage.clear();
    `,
  });
  await p.send('Page.navigate', { url });
  for (let i = 0; i < 150; i++) {
    await p.wait(200);
    if (
      await p
        .eval(
          `return !!window.__THREE_GAME_TEST_HOOKS__?.G.arena && !document.querySelector('#load:not(.done)')
          && (await import('/src/render/pixelfx.js')).pfx.on`,
        )
        .catch(() => false)
    )
      return;
  }
  throw new Error('the game did not start');
}

export default async (p) => {
  const now = {};
  await freeze(p);
  for (const [name, body] of Object.entries(PARTS[PART])) now[name] = await p.eval(scene(body));
  const errors = Object.entries(now).flatMap(([n, l]) =>
    l.filter((s) => s.startsWith('ERROR')).map((s) => `${n}: ${s}`),
  );
  if (process.env.RECORD || !existsSync(FILE)) {
    mkdirSync('tests/golden', { recursive: true });
    writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n');
    return { part: PART, recorded: Object.keys(now).length, errors };
  }
  const was = JSON.parse(readFileSync(FILE, 'utf8'));
  const changed = [];
  for (const name of new Set([...Object.keys(was), ...Object.keys(now)])) {
    const a = was[name] || [];
    const b = now[name] || [];
    const i = Array.from({ length: Math.max(a.length, b.length) }, (_, k) => k).find((k) => a[k] !== b[k]);
    if (i === undefined) continue;
    const at = [...(a[i] || '')].findIndex((c, k) => c !== (b[i] || '')[k]);
    const from = Math.max(0, at - 60);
    changed.push({ name, line: i, was: a[i]?.slice(from, from + 160), now: b[i]?.slice(from, from + 160) });
  }
  if (changed.length || errors.length)
    throw new Error('not as recorded\n' + JSON.stringify({ changed, errors }, null, 1));
  return { part: PART, same: Object.keys(now).length };
};
