// Tap or hold, for Attack and Special of every Aspect. A tap strikes at once. A hold charges without striking first. Who
// lets go too early gets the ordinary move. Without Lumen, or with the setting off, holding repeats the ordinary move.
// Whose Attack calls the dead (moves.summon) pays with a call in store: as many as are kept go one after the other while
// the button is down, whatever the Lumen and the setting say. With none left, holding repeats the ordinary move.
//   HEROES=maren,bram node tests/cdp.mjs tests/hold.mjs --url http://localhost:5199/?debug
// Prints for each: ms until a tap strikes, ms until a hold starts to charge, ms until its Ω goes.
export default async (p) =>
  p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input, out = {}, bad = [];
    while (g.ui.busy) g.ui.close(true);
    G.mode = 'hub';
    g.hold(true);
    g.start();
    for (let i = 0; i < 60; i++) g.sim(1 / 60);
    g.seed(2);
    g.room(0, 2, 'combat');
    G.run.state = 'x';
    const pl = G.player, A = G.arena;
    let x0 = 0, z0 = 0, best = 0;
    for (const k of A.cells) {
      const x = A.X(k), z = A.Z(k);
      let n = 0;
      while (n < 9 && A.free(x, z + n, 1.4)) n++;
      if (n > best && A.free(x, z, 2.4)) { best = n; x0 = x; z0 = z; }
    }
    I.touch = true;
    /** press for so many frames and write down when what happened, in ms */
    const press = (kind, frames, { lumen = 1, on = true, T = 200, tr = 0, calls = true } = {}) => {
      for (const e of G.enemies) { e.dead = true; e.deadT = 9; }
      // nothing left over from the press before, and nobody else who bites
      G.zones.length = G.proj.length = G.thralls.length = 0;
      I.clear();
      pl.stop(); pl.reset(); pl.recalc();
      pl.charges = { left: pl.chargesOf().n, wait: 0 };
      pl.calls = calls ? { left: pl.callsOf().n, wait: 0 } : { left: 0, wait: 99 };
      pl.x = x0; pl.z = z0; pl.hp = pl.maxHp;
      G.settings.holdOmega = on;
      for (let i = 0; i < 20; i++) g.sim(1 / 60);
      const e = g.spawnFoe('husk', x0, z0 + 1.7, { quick: true, hpm: 9000 });
      const r = { hit: null, charge: null, omega: null, omegas: 0, used: 0, low: 9 };
      const used = pl.used;
      pl.used = function (k) { r.used++; return used.call(this, k); };
      let now = 0, h0 = 0;
      const saw = () => { r.omega ??= now; r.omegas++; };
      pl.onOmega.push(saw);
      for (let i = -30; i < T; i++) {
        now = Math.round((i * 1000) / 60);
        e.x = x0; e.z = z0 + 1.7; e.stagger = 1; e.kx = e.kz = 0;
        pl.aim = Math.atan2(e.x - pl.x, e.z - pl.z);
        pl.inv = 1; pl.barrier = 0; pl.lumen = lumen ? pl.maxLumen : 0;
        if (i === 0) { h0 = e.hp; pl.tr = tr ? pl.trMax : 0; I.down(kind); }
        if (i === frames) I.up(kind);
        g.sim(1 / 60);
        if (i >= 0 && r.hit === null && (e.hp < h0 || G.proj.some((q) => !q.own))) r.hit = now;
        if (r.charge === null && pl.charge) r.charge = now;
        r.low = Math.min(r.low, pl.charges.left);
      }
      delete pl.used;
      pl.onOmega.splice(pl.onOmega.indexOf(saw), 1);
      I.clear();
      for (let i = 0; i < 40; i++) g.sim(1 / 60);
      if (pl.leap || pl.veil || pl.spin || pl.guard || pl.undecided) bad.push('left over');
      G.settings.holdOmega = true;
      return r;
    };
    for (const id of ${JSON.stringify((process.env.HEROES || 'maren,sorrel,bram,ilse,odo,tove,nerys,morrow,ligeia').split(','))}) {
      const h = g.HEROES[id], m = g.mine(id);
      m.learned = []; m.nova = null; m.aspects = h.aspects.map((a) => a.id);
      for (const a of h.aspects) {
        m.aspect = a.id;
        pl.setHero(id);
        pl.tmp.clear(); pl.steps = []; pl.path = null;
        for (const kind of ['attack', 'special']) {
          const name = id + '.' + a.id + ' ' + kind;
          const no = (what, r) => bad.push(name + ': ' + what + ' ' + JSON.stringify(r));
          const tap = press(kind, 5);
          const hold = press(kind, 150);
          const full = press(kind, 150, { tr: 1 });
          const early = press(kind, 16);
          const calls = kind === 'attack' ? pl.callsOf().n : 0;
          const dry = press(kind, 150, calls ? { calls: false } : { lumen: 0 });
          const off = press(kind, 150, { on: false });
          if (tap.omega !== null || tap.charge !== null || !tap.used) no('a tap is no ordinary move', tap);
          for (const r of [hold, full]) {
            if (r.omega === null) no('a hold gives no omega', r);
            else if (r.hit !== null && r.hit < r.omega) no('a hold strikes first', r);
          }
          if (kind === 'special' && [tap, early, hold].some((r) => r.low !== pl.chargesOf().n - 1)) no('the wrong price', [tap.low, early.low, hold.low]);
          if (early.omega !== null || !early.used) no('let go early, and nothing comes', early);
          if (calls) {
            if (calls !== 2) no('not two calls in store', { calls });
            for (const r of [hold, off, press(kind, 150, { lumen: 0 })]) if (r.omegas !== calls || !r.used) no('not every call, and then the ordinary move', r);
          }
          for (const r of calls ? [dry] : [dry, off]) if (r.charge !== null || r.used < (kind === 'attack' ? 2 : 1)) no('holding does not repeat', r);
          out[name] = [tap.hit, hold.charge, hold.omega, 'dry ' + dry.hit].join(' ');
        }
      }
    }
    return { ms: out, bad, verdict: bad.length ? 'BAD ' + bad.length : 'ok' };
  `);
