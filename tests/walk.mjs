// Can the hero really walk it? Every pattern, several seeds: follow the flow field with real input from the
// entrance to every door and two far corners.
export default async (p) => {
  const T = [
    ['wood', ['chapel', 'hollow', 'briar']],
    ['brass', ['tombs', 'foundry', 'archive']],
    ['abyss', ['reef', 'wreck', 'trench']],
  ];
  const P = (
    process.env.PATS || 'court,dais,split,hill,isles,ring,nave,maze,causeway,cross,keep,terrace,crescent'
  ).split(',');
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__,
        G = g.G;
      while (g.ui.busy) g.ui.close(true);
      G.mode = 'hub';
      g.hold(true);
      g.start('med');
      for (let i = 0; i < 60; i++) g.sim(1 / 60);
    `,
  );
  let walks = 0;
  const bad = [];
  for (const [i, pat] of P.entries()) {
    for (let s = 0; s < 3; s++) {
      const [realm, th] = T[(i + s) % 3];
      const r = await p.eval(
        `
          const g = __THREE_GAME_TEST_HOOKS__,
            G = g.G;
          g.seed(${100 + i * 10 + s});
          g.room(${T.findIndex((t) => t[0] === realm)}, ${s + 3 > 3 ? 5 : 2}, 'combat', undefined, { theme: '${th[(i + s) % 3]}', pattern: '${pat}' });
          const A = G.arena,
            p = G.player;
          G.run.state = 'x';
          G.enemies.forEach((e) => {
            e.dead = true;
            e.deadT = 9;
          });
          A.sweeps.length = 0;
          A.whirls.length = 0;
          A.patches.length = 0;
          A.vents.length = 0;
          p.god = true;
          g.input.touch = true;
          const goals = [
            ...A.doors.map((d) => [d.x - d.nx, d.z - d.nz]),
            ...[1, 2, 3].map(() => {
              const q = A.randomPoint(1, p, 6);
              return [q.x, q.z];
            }),
          ];
          const bad = [];
          for (const [x, z] of goals) {
            let ok = false;
            for (let k = 0; k < 60 * 14; k++) {
              if (Math.hypot(x - p.x, z - p.z) < 1.2) {
                ok = true;
                break;
              }
              let gx = x - p.x,
                gz = z - p.z;
              if (!A.walkable(p.x, p.z, x, z, p.gy, 0.45)) {
                A.flow(x, z);
                const h = A.heading(p.x, p.z);
                if (h !== null) {
                  gx = Math.sin(h);
                  gz = Math.cos(h);
                }
              }
              const l = Math.hypot(gx, gz) || 1;
              gx /= l;
              gz /= l;
              g.input.tx = (gx - gz) * Math.SQRT1_2;
              g.input.ty = (-gx - gz) * Math.SQRT1_2;
              g.sim(1 / 60);
            }
            if (!ok)
              bad.push([
                A.opt.theme,
                '${pat}',
                A.opt.seed,
                [+p.x.toFixed(1), +p.z.toFixed(1)],
                [+x.toFixed(1), +z.toFixed(1)],
              ]);
          }
          g.input.tx = g.input.ty = 0;
          return { n: goals.length, bad, pat: A.pattern };
        `,
      );
      walks += r.n;
      bad.push(...r.bad);
      if (r.pat !== pat) bad.push('fell back from ' + pat);
    }
  }
  return { walks, bad };
};
