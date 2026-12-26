// Automated play-tester. Loaded from the debug build:  const b = await import('/tests/bot.js'); await
// b.play({ hero: 'maren', god: true })
// It drives the same input intents a player uses and steps the simulation faster than real time.
const T = () => window.__THREE_GAME_TEST_HOOKS__;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function play({
  hero = 'maren',
  aspect,
  learned,
  god = false,
  seed = 1,
  minutes = 40,
  budgetMs = 25000,
  start = null,
  stopRoom = 0,
  untilDeath = true,
  boons = 0,
  vows = null,
  nova,
  diff = 'med',
  theme,
  boss: who,
  restless,
  stopBoss,
  vigil = false, // a night at the lamp in place of a descent; what became of each watch is in the answer
  hull = false, // the ferry cannot be lost; leg.sunk counts how often it would have been
  onStep = null, // called after every step
  voyage = false, // the Last Ferry in place of a descent; what became of each stretch is in the answer
} = {}) {
  const t = T();
  const { G, input, ui } = t;
  const log = [];
  const errors = [];
  const spikes = [];
  const t0 = performance.now();
  t.hold(true);
  t.seed(seed);
  ui.guard = 0;
  const affs = new Set();
  let secs = 0;
  let last = '';
  let stuck = 0;
  let maxCalls = 0;
  let maxTris = 0;
  let maxFoes = 0;
  let hits = 0;
  let roomT = 0;
  let dmgAt = 0;
  let bt = 0;
  let home = false; // on the way back to the lamp of a Vigil
  let hit0 = 0;
  let taken0 = 0;
  let boss = null;
  let rose = null; // when a Restless boss got up again
  let first = null;
  let worst = 0;
  const watches = [];
  let watch = null;
  /** a night: how the oil, the dark and the foes went in each watch */
  const note = (r, p) => {
    const L = r.lamp;
    if (!L?.lit) return;
    if (watch?.n !== r.watch) {
      watch = { n: r.watch, low: 100, atGuardian: null, dark: 0, taken0: G.runStats.taken, refills0: hits, lvl: r.lvl };
      watches.push(watch);
    }
    if (r.state !== 'fight') return;
    watch.low = Math.round(L.low);
    watch.t = Math.round(r.fightT);
    if (L.guardian) watch.atGuardian ??= [Math.round(r.fightT), Math.round(L.oil)];
    if (L.gloom) watch.dark += 0.05;
    watch.taken = Math.round(G.runStats.taken - watch.taken0);
    watch.refills = hits - watch.refills0;
    watch.hp = Math.round(p.hp);
  };
  const legs = [];
  let leg = null;
  /** a voyage: the hull, the time and the wounds of each stretch */
  const noteLeg = (r) => {
    const F = r.ferry;
    if (!F) return;
    if (leg?.n !== r.leg) {
      leg = { n: r.leg, sign: r.course.sign, taken0: G.runStats.taken, refills0: hits, lvl: r.lvl, dry: 0, mend: 0 };
      legs.push(leg);
    }
    if (r.state !== 'fight') return;
    leg.t = Math.round(r.fightT);
    leg.hull = r.hull.map((v) => Math.round(v * 100));
    leg.wave = r.wave;
    leg.star = r.star?.turn;
    if (F.going === 'dry') leg.dry += 0.05;
    if (F.mending) leg.mend += 0.05;
    leg.taken = Math.round(G.runStats.taken - leg.taken0);
    leg.refills = hits - leg.refills0;
    leg.boons = G.player.boons.length;
    if (hull && r.hull[2] < 0.3) {
      leg.sunk = (leg.sunk || 0) + 1;
      r.hull = [1, 1, 1];
    }
  };
  /**
   * what somebody on the ferry does when no foe is near: { x, z } to go there, use: 'tap' or 'hold' once they are there.
   * null: fight
   */
  const errand = (r, p, live) => {
    const F = r.ferry;
    const d = G.arena.deck;
    const close = live.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 6 || Math.hypot(e.x - d.x, e.z - d.z) < 6);
    const can = (mark) => G.interactables.filter((i) => i.r > 0 && i.mark === mark);
    const nearest = (l) => l.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    if (F.going === 'dry') {
      const mine = F.casks.find((c) => c.at === 'hand' && c.by === p);
      const low = F.casks.find((c) => c.at === 'seep' && c.full < 1);
      const seep = low && G.arena.river.stops.flatMap((q) => q.seeps)[low.seep];
      if (mine) {
        const it = nearest(can(mine.full >= 1 ? 'anchor' : 'tide'));
        return it && { x: it.x, z: it.z, use: 'tap', it };
      }
      if (close && secs % 12 < 7) return null; // foes or not, the oil has to be fetched
      if (seep) return { x: seep.x, z: seep.z + 1.6, rest: 1.5 };
      const it = nearest(can('tide')) || nearest(can('anchor'));
      return it && { x: it.x, z: it.z, use: 'tap', it };
    }
    if (close) return null;
    const mend = G.interactables.find((i) => i.r > 0 && i.label === 'Mend the hull');
    if (mend && r.hull[r.hull.findIndex((v) => v > 0)] < 0.75) return { x: mend.x, z: mend.z, use: 'hold', it: mend };
    const bell = nearest(can('anchor'));
    if (F.going === 'moored') return bell && { x: bell.x, z: bell.z, use: 'tap', it: bell };
    if (F.going === 'there' && live.length) return null;
    return { x: d.x, z: d.z, rest: 1.4 };
  };
  const step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      const a = performance.now();
      const d0 = G.runStats?.dmg || 0;
      const hp0 = G.enemies.reduce((q, e) => q + Math.max(0, e.hp), 0);
      try {
        t.sim(1 / 60);
        ui.tick();
        onStep?.();
      } catch (e) {
        const k = String(e.stack || e)
          .split('\n')
          .slice(0, 4)
          .join(' | ');
        if (errors.length < 12 && !errors.includes(k)) errors.push(k);
      }
      worst = Math.max(worst, performance.now() - a);
      const dd = (G.runStats?.dmg || 0) - d0;
      if (dd > 500 && spikes.length < 12) {
        spikes.push({
          d: Math.round(dd),
          hp0: Math.round(hp0),
          act: G.player.actKind,
          n: G.enemies.length,
          tmp: [...G.player.tmp].join(),
          at: `${G.run?.realm}.${G.run?.room}`,
        });
      }
      secs += 1 / 60;
    }
  };
  while (ui.busy) {
    ui.close(true);
  }
  step(40);
  G.mode = 'hub';
  G.save.hero = hero;
  {
    const m = t.mine(hero);
    if (aspect) m.aspect = aspect;
    if (aspect && aspect !== 'base' && !m.aspects.includes(aspect)) m.aspects.push(aspect);
    if (nova || learned) m.learned = learned || ['c1', 'c2', 'c3'];
    if (nova) m.nova = nova;
  }
  if (vows) G.save.vows = vows;
  input.touch = true;
  if (vigil) t.vigil({ level: diff });
  else if (voyage) t.voyage({ level: diff });
  else t.start(diff);
  step(60);
  if (start) {
    t.room(start[0], start[1], start[2] || 'combat', undefined, theme ? { theme, boss: who, restless } : {});
    const ids = Object.keys(t.BOONS)
      .filter((k) => !t.BOONS[k].duo && !t.BOONS[k].leg)
      .sort(() => Math.random() - 0.5);
    const used = new Set();
    for (const id of ids) {
      if (G.player.boons.length >= boons) break;
      const s = t.BOONS[id].slot;
      if (s && used.has(s)) continue;
      used.add(s);
      t.boon(id, 1 + ((Math.random() * 2) | 0), 1);
    }
    G.player.recalc();
  }
  /** one thing after another, some seconds each. On a voyage the bell comes last */
  const around = () => {
    const all = voyage ? G.interactables.filter((i) => i.r > 0 && (i.mark !== '' || !G.run.cleared)) : G.interactables;
    const l = voyage && all.some((i) => i.gift) ? all.filter((i) => i.gift) : all;
    return l[Math.floor(secs / 9) % Math.max(1, l.length)];
  };
  const key = () => `${G.run?.realm}.${G.run?.room}${voyage ? G.run?.type : ''}`;
  while (secs < minutes * 60 && performance.now() - t0 < budgetMs) {
    const p = G.player;
    const r = G.run;
    for (const k in p.aff || {}) affs.add(k);
    if (r) note(r, p);
    if (r?.leg) noteLeg(r);
    if (!r) {
      log.push('back in hub');
      break;
    }
    if (key() !== last) {
      last = key();
      log.push({
        room: last,
        type: r.type,
        t: Math.round(secs),
        hp: Math.round(p.hp),
        boons: p.boons.length,
        gold: r.gold,
        lvl: r.lvl,
        foes: r.plan?.flat().length,
        om: r.omen,
        map: G.arena.theme?.name + '/' + G.arena.pattern,
        dps: roomT ? Math.round((G.runStats.dmg - dmgAt) / Math.max(1, secs - roomT)) : 0,
      });
      roomT = secs;
      dmgAt = G.runStats.dmg;
      stuck = 0;
      if (stopRoom && r.realm * 8 + r.room >= stopRoom) break;
    }
    if (G.bosses && !G.cutscene && !bt) {
      bt = secs;
      hit0 = hits;
      taken0 = G.runStats.taken;
    }
    first ||= bt && G.bosses?.[0];
    if (first && !rose && G.bosses && G.bosses[0] !== first)
      rose = { at: Math.round(secs - bt), taken: Math.round(G.runStats.taken - taken0) };
    if (bt && !boss && (!G.bosses || G.bosses.every((e) => e.dead))) {
      boss = {
        ttk: Math.round(secs - bt),
        refills: hits - hit0,
        taken: Math.round(G.runStats.taken - taken0),
        rose,
      };
      if (stopBoss) {
        step(420);
        log.push({ after: G.run?.state || 'end', doors: G.run?.doors?.length });
        break;
      }
    }
    if (god) {
      if (p.hp < p.maxHp * 0.5) {
        hits++;
        p.hp = p.maxHp;
      }
    }
    if (ui.busy) {
      const m = document.querySelector('#modals .modal:last-child');
      // a window that has its answer closes by the real clock
      if (m.matches('.chosen, .out')) {
        await wait(30);
        if (performance.now() - t0 > budgetMs) break;
        continue;
      }
      if (m.classList.contains('endm')) {
        log.push({
          end: m.querySelector('h1').textContent,
          t: Math.round(secs),
          room: last,
          stats: { ...G.runStats },
        });
        if (untilDeath) break;
      }
      const b = [...m.querySelectorAll('[data-key]')];
      const out = m.querySelector('[data-a=close]');
      const el =
        out && Math.random() < 0.3
          ? out
          : b.length
            ? b[Math.floor(Math.random() * b.length)]
            : m.querySelector('button');
      el?.click();
      step(2);
      if (performance.now() - t0 > budgetMs) break;
      continue;
    }
    const live = G.enemies.filter((e) => !e.dead && !e.ghost);
    maxFoes = Math.max(maxFoes, live.length);
    let gx = 0;
    let gz = 0;
    let tgt = null;
    const afloat = r.ferry && r.state === 'fight';
    const task = afloat && errand(r, p, live);
    const D = G.arena.deck;
    // on a voyage only those near the ferry matter, or near its hero
    const foes = afloat
      ? live.filter((e) => r.ferry.going === 'there' || Math.hypot(e.x - D.x, e.z - D.z) < 11 || Math.hypot(e.x - p.x, e.z - p.z) < 5)
      : live;
    if (task || (afloat && !foes.length)) {
      for (const a of ['attack', 'special', 'cast', 'dash', 'nova']) input.up(a);
      const to = task || { x: D.x, z: D.z, rest: 1.4 };
      const d = Math.hypot(to.x - p.x, to.z - p.z) || 1;
      const there = to.rest ? d < to.rest : d < 0.7 || G.interact === to.it;
      if (!there) [gx, gz] = [(to.x - p.x) / d, (to.z - p.z) / d];
      const press = to.use && G.interact === to.it && (to.use === 'hold' || Math.random() < 0.5);
      input[press ? 'down' : 'up']('interact');
      tgt = to;
    } else if (foes.length) {
      input.up('interact');
      let b = 1e9;
      for (const e of foes) {
        const d = Math.hypot(e.x - p.x, e.z - p.z);
        if (d < b) {
          b = d;
          tgt = e;
        }
      }
      const want =
        hero === 'ilse' ? 6 : hero === 'nerys' ? 3.3 : hero === 'ligeia' ? 4.5 : hero === 'morrow' ? 2.4 : 1.9;
      const see = G.arena.sees(p.x, p.z, tgt.x, tgt.z, p.gy);
      const s = b > want + (tgt.r || 0) || !see ? 1 : b < want * 0.5 ? -1 : 0;
      gx = ((tgt.x - p.x) / b) * s;
      gz = ((tgt.z - p.z) / b) * s;
      const k = Math.random();
      if (s <= 0 || b < 7) {
        if (k < 0.12) {
          input.down('attack');
        } else if (k < 0.15) {
          input.down('special');
        } else if (k < 0.165) {
          input.down('cast');
        }
        if (Math.random() < 0.05) for (const a of ['attack', 'special', 'cast']) input.up(a);
        if (p.nova >= 100) {
          input.down('nova');
        } else {
          input.up('nova');
        }
      }
      if (Math.random() < 0.02) {
        input.down('dash');
      } else {
        input.up('dash');
      }
      if (s === 0) {
        gx = (tgt.x - p.x) * 0.1;
        gz = (tgt.z - p.z) * 0.1;
      }
      // out of the light only for a moment, then back to the lamp
      const L = r.lamp;
      if (L?.lit) {
        const [x, z] = G.arena.spots.lamp;
        const d = Math.hypot(x - p.x, z - p.z) || 1;
        home = L.strayed > 0.9 || (home && d > L.reach * 0.7);
        if (home) [gx, gz] = [(x - p.x) / d, (z - p.z) / d];
      }
    } else {
      for (const a of ['attack', 'special', 'cast', 'dash', 'nova']) input.up(a);
      const it = around();
      if (it) {
        const d = Math.hypot(it.x - p.x, it.z - p.z) || 1;
        gx = (it.x - p.x) / d;
        gz = (it.z - p.z) / d;
        // let go now and then: a press that came too early counts only when it is pressed again
        if (G.interact && Math.random() > 0.1 && (G.interact === it || Math.random() < 0.02)) {
          input.down('interact');
        } else {
          input.up('interact');
        }
      }
    }
    const wob = Math.sin(secs * 0.7) * 0.35;
    {
      const A = G.arena;
      const o = tgt || around();
      if (o && Math.hypot(gx, gz) > 0.5 && !A.walkable(p.x, p.z, o.x, o.z, p.gy, 0.45)) {
        A.flow(o.x, o.z);
        const h = A.heading(p.x, p.z);
        if (h !== null) {
          gx = Math.sin(h);
          gz = Math.cos(h);
        }
      }
    }
    [gx, gz] = [gx * Math.cos(wob) - gz * Math.sin(wob), gx * Math.sin(wob) + gz * Math.cos(wob)];
    input.tx = (gx - gz) * Math.SQRT1_2;
    input.ty = (-gx - gz) * Math.SQRT1_2;
    step(3);
    stuck += 0.05;
    if (stuck > (voyage ? 480 : 240)) {
      log.push({
        STUCK: last,
        state: r.state,
        foes: live.map((e) => e.id + ':' + Math.round(e.hp) + '@' + e.x.toFixed(1) + ',' + e.z.toFixed(1)),
        p: [p.x, p.z],
        ints: G.interactables.map((i) => [i.label, +i.x.toFixed(1), +i.z.toFixed(1), i.r]),
        near: G.interact?.label,
        held: input.held.interact,
        map: G.arena.theme?.name + '/' + G.arena.pattern + '/' + G.arena.opt.seed,
        h: (G.arena.flow(G.interactables[0]?.x || 0, G.interactables[0]?.z || 0), G.arena.heading(p.x, p.z)),
        walk: G.interactables[0] && G.arena.walkable(p.x, p.z, G.interactables[0].x, G.interactables[0].z, p.gy, 0.45),
        gy: p.gy,
        swap: !!G.swap,
        paused: G.paused,
        cut: G.cutscene,
      });
      break;
    }
    if (Math.random() < 0.01) {
      t.R.render(1 / 60);
      maxCalls = Math.max(maxCalls, t.R.r.info.render.calls);
      maxTris = Math.max(maxTris, t.R.r.info.render.triangles);
      await wait(0);
    }
    if (Math.abs(p.x) > 120 || Number.isNaN(p.x + p.z + p.hp)) {
      errors.push('player state invalid ' + p.x + ' ' + p.z + ' ' + p.hp);
      break;
    }
  }
  input.touch = false;
  input.clear();
  input.tx = input.ty = 0;
  ui.guard = 260;
  t.hold(false);
  return {
    hero,
    boss,
    simSeconds: Math.round(secs),
    realMs: Math.round(performance.now() - t0),
    godRefills: hits,
    maxFoes,
    watches,
    legs,
    affs: [...affs].join(),
    path: G.player?.path,
    steps: G.player?.steps?.join(),
    maxCalls,
    maxTris,
    worstStepMs: +worst.toFixed(1),
    errors,
    spikes,
    log,
    boons: G.player?.boons.map((b) => b.id + ':' + b.rar),
  };
}
