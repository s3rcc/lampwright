// The One-Armed Saint: the door that leads there, the first pull for nothing, the price that rises, what falls out, and
// the second hand it goes into; and its place on the middle landing of the Spire.
//   REALM=1 ART=forged node tests/cdp.mjs tests/saint.mjs --size 1280x720 --max 200 --url "http://localhost:5199/?debug"
export default async (p) => {
  const T = process.env.TAG || 'now';
  const run = (s) =>
    p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input;
      const step = (n = 1) => { for (let i = 0; i < n; i++) g.sim(1 / 60); };
      const find = (label) => G.interactables.find((i) => i.label === label);
      const stand = (it) => { G.player.x = it.x + 0.6; G.player.z = it.z + 0.6; G.player.gy = G.arena.hAt(it.x, it.z); step(2); };
      const press = (k) => { I.down(k); step(); I.up(k); };
      const mine = () => G.interactables.filter((i) => i.key && !i.who), newest = () => mine().at(-1);
      const saint = () => G.interactables.find((i) => i.mark === 'saint' && i.act.toString().includes('pullArm')); ${s}`);
  const out = { bad: [] };
  const check = (what, ok, more) => {
    if (!ok) out.bad.push(`${what} ${JSON.stringify(more ?? '')}`);
  };
  const see = async (n, zoom = 1) => {
    await run(
      `g.R.zoomT = ${zoom}; if (${zoom} !== 1) for (let i = 0; i < 90; i++) g.R.camera(1 / 60); g.R.render(1 / 60); g.ui.tick();`,
    );
    await p.wait(120);
    await p.shot(`saint-${T}-${n}`);
  };
  const realm = +(process.env.REALM || 0);

  // the chamber before the middle has three doors, and the third leads there
  await run(`while (g.ui.busy) g.ui.close(true); G.mode = 'hub'; g.hold(true); G.settings.art = '${process.env.ART || 'print'}';
    g.start(); step(60); g.seed(${process.env.SEED || 4}); g.room(${realm}, 3, 'event'); step(90);`);
  const doors = await run(`return G.run.doors.map((q) => q.t.type)`);
  check('three doors', doors.join() === 'mini,event,fortune', doors);
  await run(`while (g.ui.busy) g.ui.close(true); const it = G.interactables.find((i) => i.mark === 'saint'); stand(it); press('interact');
    let n = 0; while (G.run.room === 3 && n++ < 200) step(); step(120); g.R.fade = g.R.fadeT = 0;`);
  const there = await run(`return [G.run.room, G.run.type, G.run.state, G.run.doors.every((q) => q.open)]`);
  check('it is there', there.join() === '4,fortune,quiet,true', there);
  await see('1-room');

  // the first pull asks for nothing
  await run(`G.run.gold = 0; stand(saint());`);
  await see('2-near', 0.4);
  const free = await run(`const c = saint().cost; press('interact'); step(20); return [c, G.run.gold, !saint()];`);
  check('the first is free, and it cannot be pulled twice', free.join() === '0,0,true', free);
  await see('3-pull', 0.4);
  await run(`step(55);`);
  await see('4-spin', 0.4);
  await run(`step(90);`);
  await see('5-stop', 0.4);

  // its keeper stands beside it and has something to say
  const says = await run(`const n = G.folk.find((q) => q.id === 'brian'), it = G.interactables.find((i) => i.n === n);
    stand(it); g.ui.hush(); const near = G.interact === it; press('interact'); step(3); return [near, !!g.ui.sp?.t];`);
  check('the keeper talks', says.join() === 'true,true', says);

  // nobody pulls without the price of it
  const poor = await run(
    `G.run.gold = 0; stand(saint()); const c = saint().cost; press('interact'); step(5); return [c, !!saint()];`,
  );
  check('it asks for its price', poor[0] > 0 && poor[1], poor);

  // on and on: every kind of luck, a price that rises, and arms at the latest after four pulls without
  out.pulls = await run(`const l = []; G.run.gold = 1e6;
    for (let k = 0; k < 24; k++) {
      const s = saint(), cost = s.cost, gold = G.run.gold; G.player.hp = 20; G.run.dooms = [];
      const had = newest()?.key;
      stand(s); press('interact'); step(265);
      const arms = newest()?.key !== had && newest()?.id, { hp } = G.player, left = gold - cost;
      const doom = G.run.dooms[0]?.id || (hp < 20 ? 'blood' : G.run.gold < left ? 'purse' : '');
      l.push([cost, arms ? arms : doom ? 'doom ' + doom : hp > 20 ? 'heart' : G.run.gold > left ? 'gold' : 'none']);
    }
    return l;`);
  // what has fallen stays there: five at most, no arm twice, each with room round it and none in the way
  const floor =
    await run(`const l = mine(); return { n: l.length, twice: l.filter((i, n) => !i.def.burns && l.findIndex((q) => q.id === i.id) !== n).length,
    keys: l.map((i) => i.key), free: l.every((i) => G.arena.free(i.x, i.z, 0.6)),
    apart: Math.min(...l.flatMap((a, i) => l.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.z - b.z)))),
    arm: Math.min(...l.map((i) => Math.hypot(i.x - saint().x, i.z - saint().z))) };`);
  check('five stand there', floor.n === 5 && !floor.twice && floor.free, floor);
  check('with room between them', floor.apart > 1.6 && floor.arm > 1.8, floor);
  check(
    'and the oldest went first',
    floor.keys.every((k, i) => !i || k === floor.keys[i - 1] + 1),
    floor,
  );
  out.floor = floor;
  await run(`const l = mine(); G.player.x = l[0].x + 1.5; G.player.z = l[0].z + 1.5; step(40);`);
  await see('5-floor');
  const costs = out.pulls.map((q) => q[0]);
  check(
    'the price rises',
    costs.every((c, i) => !i || c > costs[i - 1]),
    costs,
  );
  let dry = 0;
  for (const [, what] of out.pulls) {
    dry = ['none', 'gold', 'heart'].includes(what) || what.startsWith('doom') ? dry + 1 : 0;
    check('arms come in the end', dry <= 4, out.pulls);
  }

  // what it lays on a hero lasts for so many won fights, and a heart lifts it
  const doomed = await run(`const { strike, lift } = await import('/src/game/saint/curse.js'), pl = G.player;
    lift(pl); pl.recalc(); pl.hp = pl.maxHp; const was = [pl.maxHp, pl.st.speed, pl.st.all, pl.st.frail];
    for (const id of ['lead', 'rust', 'glass', 'candle']) strike(pl, id);
    const now = [pl.maxHp, pl.st.speed, pl.st.all, pl.st.frail], hp = pl.hp, seen = () => document.querySelectorAll('.affs span u').length;
    g.ui.tick(); const rings = [seen()];
    for (let i = 0; i < 4; i++) { g.emit('fightWon'); g.ui.tick(); rings.push(seen()); }
    const then = [pl.maxHp, pl.st.speed, pl.st.all, pl.st.frail];
    strike(pl, 'lead'); const one = G.run.dooms.length; lift(pl);
    for (const id of ['glass', 'lead', 'candle']) strike(pl, id);
    pl.hp = 1; strike(pl, 'blood');
    return { was, now, hp, rings, then, one, lifted: pl.hp };`);
  check('dooms weigh on them', doomed.now.join() !== doomed.was.join() && doomed.hp === doomed.now[0], doomed);
  check('they wear off', doomed.rings.join() === '4,4,4,1,0' && doomed.then.join() === doomed.was.join(), doomed);
  check('and none of them kills', doomed.lifted === 1 && doomed.one === 1, doomed);
  await run(`step(40);`);
  await see('5-doomed');
  await run(`(await import('/src/game/saint/curse.js')).lift(G.player); G.player.hp = G.player.maxHp; step(5);`);

  // what stands there is taken, drawn with one button and put away with it
  await see('6-prize');
  const taken = await run(`const it = newest(); stand(it); g.ui.tick(); const say = [it.label, it.sub];
    press('interact'); step(5); return { say, id: it.id, has: G.player.spare?.id, gone: !G.interactables.includes(it) };`);
  check('it is theirs', taken.id === taken.has && taken.gone, taken);
  out.taken = taken.say;
  // with a full hand: what was in there is put down as it is, and can be had again
  const swapped =
    await run(`const pl = G.player; pl.spare.left -= 1.5; const { id, left } = pl.spare, n = mine().length, it = mine()[0];
    stand(it); press('interact'); step(5); const down = newest(); const a = [pl.spare.id === it.id, down?.id === id, mine().length === n];
    stand(down); press('interact'); step(5); return [...a, pl.spare.id === id, pl.spare.left === left, mine().length === n];`);
  check('one is put down for another', swapped.every(Boolean), swapped);
  await see('7-taken');
  const drawn = await run(`press('swap'); step(70); const a = G.player.spare.out; g.ui.tick(); return a;`);
  check('it is out', drawn);
  await see('8-drawn');
  check('and away', await run(`press('swap'); step(70); return !G.player.spare.out;`));

  // the Spire: on the landing halfway up, and only there
  await run(`G.mode = 'hub'; g.climb({ len: 'short', level: 'med' }); step(60);`);
  // every landing can be built mirrored, so both ways are looked at
  const land = async (kind, floor, turned) => {
    for (let seed = 1; seed < 30; seed++) {
      const is =
        await run(`G.run.floor = ${floor}; G.run.order = []; G.run.gold = 500; g.seed(${seed}); g.climbTo('${kind}');
        step(100); g.R.fade = g.R.fadeT = 0; return G.arena.spots.who[2] === 0.9 ? 0 : 1;`);
      if (is === turned) return;
    }
    check(`${kind} is never built this way round`, false, turned);
  };
  for (const [kind, floor, middle] of [
    ['loft', 1, true],
    ['stair', 1, true],
    ['eye', 1, false], // no room for it
    ['loft', 2, false],
  ]) {
    for (const turned of [0, 1]) {
      await land(kind, floor, turned);
      const l =
        await run(`const s = saint(); if (!s) return null; const p = G.player; p.x = s.x + 0.4; p.z = s.z + 0.4; p.gy = G.arena.hAt(p.x, p.z); step(3);
        return { near: G.interact === s, brian: G.folk.some((n) => n.id === 'brian' && Math.hypot(n.x - s.x, n.z - s.z) < 7), free: G.arena.free(s.x + 0.4, s.z + 0.4, 0.45), others: G.interactables.filter((i) => i !== s && Math.hypot(i.x - s.x, i.z - s.z) < 2).map((i) => i.label) };`);
      check(`${kind} ${turned}: the Saint`, middle ? l?.near && l.brian && l.free && !l.others.length : !l, l);
      if (!middle) continue;
      // what it gives stands where a hero can get at it
      const prize = await run(`const p = G.player; let it = null;
        for (let k = 0; k < 6 && !it; k++) { G.run.gold = 1e6; saint().act(); step(170); it = newest(); }
        return it && [it.label, G.arena.free(it.x, it.z, 0.6), Math.abs(G.arena.hAt(it.x, it.z) - p.gy) < 0.2];`);
      check(`${kind} ${turned}: the prize`, prize?.[1] && prize[2], prize);
      await see(`9-${kind}-${turned}`, 1.2);
    }
  }
  return out;
};
