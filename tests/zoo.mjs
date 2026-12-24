// New foes: portraits, then each one alone against a hero who does not dodge. Checks it runs, telegraphs, and
// lands its affliction.
export default async (p) => {
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__;
      while (g.ui.busy) g.ui.close(true);
      g.G.mode = 'hub';
      g.hold(true);
      document.querySelector('#ui').style.display = 'none';
      g.start('med');
      for (let i = 0; i < 60; i++) g.sim(1 / 60);
    `,
  );
  const L = {
    wood: [0, ['mireling', 'hazecap', 'snuffer', 'lullaby', 'rootsnare', 'bindweed', 'magpie']],
    brass: [1, ['razorcog', 'sootpriest', 'scalder', 'bellwarden', 'executioner', 'gaoler']],
    abyss: [2, ['inkling', 'frostlancer', 'siren', 'urchin', 'blindeye', 'swallower']],
  };
  if (!process.env.NOPIC) {
    for (const [n, [r, l]] of Object.entries(L)) {
      await p.eval(
        `
          const g = __THREE_GAME_TEST_HOOKS__,
            G = g.G;
          g.seed(3);
          g.room(${r}, 8, 'boss');
          G.run.state = 'x';
          G.run.type = 'x';
          const pl = G.player;
          for (let i = 0; i < 30; i++) g.sim(1 / 60);
          G.cutscene = 0;
          pl.x = 0;
          pl.z = 5.2;
          pl.yaw = pl.aim = 0.785;
          G.enemies.forEach((e) => {
            e.dead = true;
            e.deadT = 9;
          });
          g.sim(1 / 60);
          const l = ${JSON.stringify(l)};
          l.forEach((id, i) => {
            const o = (i - (l.length - 1) / 2) * 2.7;
            const e = g.spawnFoe(id, o * 0.707, -o * 0.707, { quick: true });
            e.def = {
              ...e.def,
              ai: function* () {
                while (1) yield;
              },
              tick: null,
            };
            e.gen = null;
          });
          G.camTarget = { x: 0, z: 0, w: 1 };
          for (let i = 0; i < 70; i++) {
            g.sim(1 / 60);
            G.enemies.forEach((e) => {
              e.yaw = 0.785;
              e.pn = null;
            });
          }
          g.R.zoomT = 0.5;
          g.R.zoom = 0.5;
          g.R.camera(0, true);
          g.sim(1 / 60);
          g.R.render(1 / 60);
        `,
      );
      await p.wait(120);
      await p.shot('zoo-' + n);
    }
  }
  const out = {};
  for (const [n, [r, l]] of Object.entries(L)) {
    for (const id of l) {
      out[id] = await p.eval(
        `
          const g = __THREE_GAME_TEST_HOOKS__,
            G = g.G;
          g.seed(9);
          g.room(${r}, 4, 'combat');
          G.run.type = 'x';
          for (let i = 0; i < 30; i++) g.sim(1 / 60);
          G.run.state = 'fight';
          G.run.plan = [];
          G.run.wave = G.run.waves = 9;
          G.run.pend = 1;
          G.enemies.forEach((e) => {
            e.dead = true;
            e.deadT = 9;
          });
          const p = G.player;
          const q = G.arena.randomPoint(1, p, 5);
          const e = g.spawnFoe('${id}', q.x, q.z, { quick: true });
          const seen = {};
          let hits = 0,
            err = null,
            maxZ = 0;
          try {
            for (let i = 0; i < 60 * 22; i++) {
              const h = p.hp;
              g.sim(1 / 60);
              if (p.hp < h) hits++;
              p.hp = p.maxHp;
              for (const k in p.aff) seen[k] = 1;
              p.affIm = {};
              maxZ = Math.max(maxZ, G.haz.length + G.zones.length + G.proj.length);
              if (Number.isNaN(e.x + e.z)) throw new Error('NaN');
              if (p.dashT <= 0 && p.aff.root && i % 120 === 0) p.dash();
            }
          } catch (x) {
            err = x.stack.slice(0, 400);
          }
          return { aff: Object.keys(seen).join(), hits, maxZ, err, alive: !e.dead };
        `,
      );
    }
  }
  return out;
};
