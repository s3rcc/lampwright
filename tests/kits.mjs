// Every Technique, Aspect, Calling step, Mastery node and Nova of a hero, one at a time and then all
// together, with all eight moves. Reports errors, NaN and damage.
export default async (p) =>
  p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__,
      G = g.G,
      I = g.input,
      out = {};
    while (g.ui.busy) g.ui.close(true);
    g.G.mode = 'hub';
    g.hold(true);
    g.start();
    for (let i = 0; i < 60; i++) g.sim(1 / 60);
    g.seed(2);
    g.room(0, 2, 'combat');
    G.run.state = 'x';
    const pl = G.player,
      x0 = pl.x,
      z0 = pl.z;
    I.touch = true;
    const moves = (tag) => {
      const errs = [];
      for (const e of G.enemies) {
        e.dead = true;
        e.deadT = 9;
      }
      I.clear();
      I.tx = I.ty = 0;
      pl.stop();
      pl.reset();
      pl.recalc();
      pl.x = x0;
      pl.z = z0;
      pl.hp = pl.maxHp * 0.6;
      pl.tr = 0;
      const F = [0, 1, 2, 3].map((i) =>
        g.spawnFoe('husk', pl.x - 2.4 + i * 0.9, pl.z - 1.6 - i * 0.3, { quick: true, hpm: 900 }),
      );
      const h0 = F.reduce((a, e) => a + e.hp, 0);
      let t = 0;
      const run = (n) => {
        for (let i = 0; i < n; i++) {
          t++;
          try {
            g.sim(1 / 60);
          } catch (e) {
            const k = String(e.stack).split('\\n').slice(0, 3).join(' | ');
            if (!errs.includes(k)) errs.push(k);
          }
          pl.aim = Math.atan2(F[1].x - pl.x, F[1].z - pl.z);
          pl.inv = 0;
          pl.hp = Math.max(pl.hp, 40);
          pl.lumen = pl.maxLumen;
          if (!Number.isFinite(pl.x + pl.z + pl.hp + pl.tr + pl.aspd + F[1].hp)) errs.push('NaN');
        }
      };
      run(30);
      for (let k = 0; k < 4; k++) {
        I.down('attack');
        run(3);
        I.up('attack');
        run(16);
      }
      I.down('special');
      run(4);
      I.up('special');
      run(40);
      I.down('cast');
      run(4);
      I.up('cast');
      run(30);
      I.tx = 0.6;
      I.down('dash');
      run(3);
      I.up('dash');
      I.down('attack');
      run(3);
      I.up('attack');
      run(30);
      I.tx = -0.6;
      I.down('dash');
      run(3);
      I.up('dash');
      I.tx = 0;
      run(30);
      I.down('attack');
      run(95);
      I.up('attack');
      run(40);
      I.down('special');
      run(100);
      I.up('special');
      run(50);
      pl.castCd = 0;
      I.down('cast');
      run(95);
      I.up('cast');
      run(40);
      pl.nova = 100;
      I.down('nova');
      run(3);
      I.up('nova');
      run(130);
      F[0].hp = 1;
      for (let k = 0; k < 4; k++) {
        I.down('attack');
        run(3);
        I.up('attack');
        run(16);
      }
      run(40);
      const d = h0 - F.reduce((a, e) => a + Math.max(0, e.hp), 0);
      return { d: Math.round(d), errs };
    };
    for (const id of ${JSON.stringify((process.env.HEROES || 'maren').split(','))}) {
      const h = g.HEROES[id],
        m = g.mine(id),
        R = (out[id] = {}),
        bad = [];
      const base = () => {
        m.aspect = 'base';
        m.aspects = h.aspects.map((a) => a.id);
        m.learned = [];
        m.nova = null;
        pl.setHero(id);
        pl.tmp.clear();
        pl.steps = [];
        pl.path = null;
      };
      const go = (k, f) => {
        base();
        f();
        pl.recalc();
        const r = moves(k);
        if (r.errs.length) bad.push(k + ': ' + r.errs.join(' // '));
        R[k] = r.d;
      };
      go('plain', () => {});
      for (const a of h.aspects.slice(1))
        go('@' + a.id, () => {
          m.aspect = a.id;
          pl.setHero(id);
        });
      for (const t of h.techs) go(t.id, () => pl.tmp.add(t.id));
      for (const c in h.callings)
        for (const s in h.callings[c].steps)
          go(s, () => {
            pl.path = c;
            pl.steps = [s];
          });
      for (const n of h.mastery.flatMap((b) => b.nodes))
        if (n.id !== 'c3')
          go(n.id, () => {
            m.learned = [n.id];
          });
      go('nova2', () => {
        m.learned = ['c1', 'c2', 'c3'];
        m.nova = Object.keys(h.novas)[1];
        pl.setHero(id);
      });
      go('ALL', () => {
        m.learned = h.mastery.flatMap((b) => b.nodes.map((n) => n.id));
        pl.setHero(id);
        h.techs.forEach((t) => pl.tmp.add(t.id));
        for (const c in h.callings) pl.steps.push(...Object.keys(h.callings[c].steps));
        pl.path = Object.keys(h.callings)[0];
      });
      out[id] = JSON.stringify(R) + (bad.length ? ' BAD ' + bad.join('\\n') : ' ok');
    }
    return out;
  `);
