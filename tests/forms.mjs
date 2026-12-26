// Every Aspect of every hero, move by move, on foes that stay put. Per move: damage to one foe / to four of them.
// HEROES=maren,bram limits it. "combo" is per second. Reports errors, NaN and moves that hit nothing.
export default async (p) =>
  p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input, out = {};
    while (g.ui.busy) g.ui.close(true);
    G.mode = 'hub';
    g.hold(true);
    g.start();
    for (let i = 0; i < 60; i++) g.sim(1 / 60);
    g.seed(2);
    g.room(0, 2, 'combat');
    G.run.state = 'x';
    const pl = G.player, A = G.arena;
    // the most open spot of the room, with floor to dash over
    let x0 = 0, z0 = 0, best = 0;
    for (const k of A.cells) {
      const x = A.X(k), z = A.Z(k);
      let n = 0;
      while (n < 9 && A.free(x, z + n, 1.4)) n++;
      if (n > best && A.free(x, z, 2.4)) { best = n; x0 = x; z0 = z; }
    }
    I.touch = true;
    const STEP = {
      combo: [360, (i) => (i % 3 ? I.up('attack') : I.down('attack')), 1 / 6],
      special: [150, (i) => (i === 0 ? I.down('special') : i === 4 && I.up('special')), 1],
      omA: [330, (i) => (i === 0 ? I.down('attack') : i === 90 && I.up('attack')), 1],
      omS: [420, (i) => (i === 0 ? I.down('special') : i === 100 && I.up('special')), 1],
      dash: [100, (i) => {
        const at = Math.max(3, Math.round(pl.hero.dash.t * 60) - 5);
        if (i === 0) I.down('dash');
        if (i === 3) I.up('dash');
        if (i === at) I.down('attack');
        if (i === at + 4) I.up('attack');
      }, 1],
    };
    const test = (k, n) => {
      const errs = new Set();
      for (const e of G.enemies) { e.dead = true; e.deadT = 9; }
      I.clear();
      pl.stop(); pl.reset(); pl.recalc();
      pl.x = x0; pl.z = z0; pl.tr = 0; pl.hp = pl.maxHp;
      for (let i = 0; i < 20; i++) g.sim(1 / 60);
      const at = [[0, 1.7], [1.2, 2.1], [-1.2, 2.1], [0, 3]].slice(0, n);
      if (k === 'dash') for (const q of at) q[1] += pl.hero.dash.t * pl.hero.dash.v * (1 + pl.st.speed * 0.5) + 0.4;
      const F = at.map(([x, z]) => g.spawnFoe('husk', x0 + x, z0 + z, { quick: true, hpm: 9000 }));
      const [T, f, m] = STEP[k];
      let h0 = 0, free = 0, was = null;
      for (let i = -30; i < T; i++) {
        if (i === 0) h0 = F.reduce((a, e) => a + e.hp, 0);
        F.forEach((e, j) => { e.x = x0 + at[j][0]; e.z = z0 + at[j][1]; e.stagger = 1; e.kx = e.kz = 0; });
        if (i >= 0) f(i);
        if (k === 'combo') { pl.x = x0; pl.z = z0; }
        pl.aim = Math.atan2(F[0].x - pl.x, F[0].z - pl.z);
        I.tx = I.ty = k === 'dash' && i >= 0 && i < 6 ? -Math.SQRT1_2 : 0;
        pl.inv = 1; pl.lumen = pl.maxLumen; pl.barrier = 0;
        try { g.sim(1 / 60); } catch (e) { errs.add(String(e.stack).split('\\n').slice(0, 3).join(' | ')); }
        if (!Number.isFinite(pl.x + pl.z + pl.y + pl.hp + pl.tr + pl.lumen + F[0].hp)) errs.add('NaN');
      }
      I.clear();
      for (let i = 0; i < 40; i++) g.sim(1 / 60);
      if (pl.leap || pl.veil || pl.spin || pl.guard) errs.add('left over ' + [pl.leap, pl.veil, pl.spin, pl.guard]);
      return [Math.round((h0 - F.reduce((a, e) => a + Math.max(0, e.hp), 0)) * m), [...errs]];
    };
    for (const id of ${JSON.stringify((process.env.HEROES || 'maren,sorrel,bram,ilse,odo,tove,nerys,morrow,ligeia').split(','))}) {
      const h = g.HEROES[id], m = g.mine(id);
      m.learned = []; m.nova = null; m.aspects = h.aspects.map((a) => a.id);
      for (const a of h.aspects) {
        m.aspect = a.id;
        pl.setHero(id);
        pl.tmp.clear(); pl.steps = []; pl.path = null;
        const l = [], bad = [];
        for (const k in STEP) {
          const v = [1, 4].map((n) => test(k, n));
          l.push(k + ' ' + v.map((q) => q[0]).join('/'));
          for (const q of v) bad.push(...q[1]);
          if (!v[1][0]) bad.push(k + ' hits nothing');
        }
        out[id + '.' + a.id] = l.join('  ') + (bad.length ? '  BAD ' + [...new Set(bad)].join(' // ') : '');
      }
    }
    out.room = best;
    return out;
  `);
