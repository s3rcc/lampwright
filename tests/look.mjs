// How each affliction and each new screen looks.  WHAT=aff|menus
export default async (p) => {
  const res = {};
  await p.eval(
    `
      const g = __THREE_GAME_TEST_HOOKS__;
      while (g.ui.busy) g.ui.close(true);
      g.G.mode = 'hub';
      g.hold(true);
      g.start('hard');
      for (let i = 0; i < 60; i++) g.sim(1 / 60);
    `,
  );
  const W = process.env.WHAT || 'aff';
  const step = (n) => `for(let i=0;i<${n};i++){g.sim(1/60);g.ui.tick();} g.R.render(1/60);`;
  if (W === 'aff') {
    let i = 0;
    const only = process.env.ONLY?.split(',');
    for (const [n, r, th, pat, ids, afs, om] of [
      ['gloom', 0, 'chapel', 'dais', ['snuffer', 'husk', 'husk', 'sporecap'], ['gloom'], null],
      ['blur', 2, 'wreck', 'split', ['inkling', 'urchin', 'frostlancer', 'jelly'], ['blur', 'bleed'], null],
      ['dizzy', 2, 'reef', 'hill', ['siren', 'crab', 'inkling'], ['dizzy', 'chill'], 'gilded'],
      ['root', 0, 'briar', 'terrace', ['rootsnare', 'thornling', 'mireling', 'lullaby'], ['root', 'slow'], 'blood'],
      ['hush', 1, 'archive', 'ring', ['bellwarden', 'razorcog', 'sootpriest', 'executioner'], ['hush', 'marked'], null],
      ['magpie', 1, 'foundry', 'court', ['magpie', 'scalder', 'hound'], [], 'hunt'],
    ]) {
      if (only && !only.includes(n)) {
        i++;
        continue;
      }
      await p.eval(
        `
          const g = __THREE_GAME_TEST_HOOKS__,
            G = g.G;
          g.seed(${21 + i++});
          g.room(${r}, 4, 'combat', undefined, { theme: '${th}', pattern: '${pat}', omen: ${om ? `'${om}'` : 'null'} });
          const p = G.player;
          p.god = true;
          G.run.streak = ${[4, 9, 16, 28, 50, 12][i - 1] || 5};
          for (let i = 0; i < 75; i++) g.sim(1 / 60);
          G.enemies.forEach((e) => {
            e.dead = true;
            e.deadT = 9;
          });
          G.run.pend = 1;
          for (const id of ${JSON.stringify(ids)}) {
            let q;
            for (let k = 0; k < 60; k++) {
              q = G.arena.randomPoint(1, p, 3);
              if (Math.hypot(q.x - p.x, q.z - p.z) < 9) break;
            }
            g.spawnFoe(id, q.x, q.z, { quick: true, elite: id === 'husk' && !G.enemies.some((e) => e.elite) });
          }
          G.run.streakT = 5;
          for (let i = 0; i < 95; i++) g.sim(1 / 60);
          G.run.streakT = 4;
          for (const a of ${JSON.stringify(afs)}) g.afflict(a, 4);
          ${step(26)};
        `,
      );
      await p.wait(150);
      await p.shot('aff-' + n);
    }
  }
  if (W === 'menus') {
    const chk = async (n) => {
      await p.wait(650);
      await p.shot('new-' + n);
      res[n] = await p.eval(
        `
          const m = document.querySelector('#modals .modal:last-child .panel');
          if (!m) return null;
          const q = m.getBoundingClientRect();
          const bad = [...m.querySelectorAll('button')].filter((b) => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && (r.height < 34 || r.right > innerWidth + 1 || r.left < -1);
          }).length;
          const clip = [...m.querySelectorAll('button')].filter(
            (b) => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1,
          ).length;
          return { box: [q.x | 0, q.y | 0, q.right | 0, q.bottom | 0], bad, clip };
        `,
      );
      await p.eval('__THREE_GAME_TEST_HOOKS__.ui.close(true)');
      await p.wait(200);
    };
    const g = 'const g=__THREE_GAME_TEST_HOOKS__,G=g.G;';
    await p.eval(
      `
        ${g}
        g.room(0, 3, 'combat');
        ${step(30)}
        G.player.path = null;
        G.run.lvl = 4;
        G.save.clears = { easy: 1 };
        G.save.times = { easy: 1260 };
        G.save.reach = { easy: 24, med: 13 };
        G.save.foes = {
          husk: 12,
          thornling: 8,
          wisp: 3,
          hazecap: 4,
          snuffer: 2,
          rootsnare: 1,
          sentinel: 5,
          inkling: 3,
          brute: 2,
        };
        G.save.deeds = { first: 1, blaze: 1 };
      `,
    );
    await p.eval(`${g} g.ui.descend(()=>{})`);
    await chk('difficulty');
    await p.eval(
      `
        ${g}
        g.seed(5);
        G.run.rerolls = 2;
        g.ui.sparks(
          4,
          () => [
            { id: 'keen', rar: 1 },
            { id: 'purse', rar: 0 },
            { id: 'omega', rar: 3 },
          ],
          () => {},
        );
      `,
    );
    await chk('spark');
    await p.eval(`${g} g.ui.paths(3,()=>{})`);
    await chk('paths');
    await p.eval(`${g} g.ui.steps(6,'reaver',['r1','r2','r3','r4'],()=>{})`);
    await chk('steps');
    await p.eval(`${g} g.ui.ledger()`);
    await chk('ledger');
    await p.eval(
      `
        ${g}
        g.ui.ledger();
        [...document.querySelectorAll('.seg button')].at(1).dispatchEvent(new MouseEvent('click', { bubbles: true }));
        g.ui.guard = 0;
        [...document.querySelectorAll('.seg button')].at(1).click();
      `,
    );
    await chk('deeds');
    await p.eval(
      `
        ${g}
        g.ui.boons(
          'ember',
          [
            { id: 'em_a', rar: 2, lvl: 1, flare: 1 },
            { id: 'em_s', rar: 1, lvl: 1 },
            { id: 'em_c', rar: 0, lvl: 1 },
          ],
          () => {},
          () => null,
        );
      `,
    );
    await chk('kindling');
    await p.eval(
      `
        ${g}
        const q = G.player;
        q.path = 'reaver';
        q.steps = ['r0', 'r1'];
        q.sparks = [
          { id: 'keen', rar: 1 },
          { id: 'keen', rar: 0 },
          { id: 'might', rar: 2 },
          { id: 'fleet', rar: 0 },
        ];
        g.boon('em_a', 2);
        q.recalc();
        g.ui.pause();
      `,
    );
    await chk('build');
    await p.eval(
      `
        ${g}
        g.ui.summary(
          {
            won: false,
            realm: 'The Brass Necropolis',
            room: 4,
            by: 'Red Executor',
            diff: 'hard',
            time: 745,
            rooms: 12,
            kills: 142,
            dmg: 48210,
            taken: 312,
            lvl: 11,
            streak: 37,
            flawless: 3,
            gold: 820,
            ash: 96,
            shards: 3,
          },
          () => {},
        );
      `,
    );
    await chk('summary');
    await p.eval(
      `
        ${g}
        g.room(0, 2, 'combat');
        ${step(80)}
        G.run.owed = [];
        G.enemies.forEach((e) => {
          e.dead = true;
          e.deadT = 9;
        });
        G.run.wave = G.run.waves;
        g.hold(false);
      `,
    );
    for (let i = 0; i < 40 && !(await p.eval(`${g} return G.interactables.length`)); i++) await p.wait(150);
    await p.wait(400);
    await p.eval(`${g} const i=G.interactables[0]; G.player.x=i.x;G.player.z=i.z; `);
    await p.wait(500);
    await p.shot('new-reward');
    await p.eval(`${g} for(let i=0;i<4;i++){ if(G.interact)G.interact.act(); }`);
    await p.wait(700);
    await p.eval(`document.querySelector('.modal [data-key]')?.click()`);
    await p.wait(900);
    await p.eval(
      `
        ${g}
        const q = G.run.doors.find((o) => o.t.omen) || G.run.doors[0];
        G.player.x = q.d.x - q.d.nx * 1.6;
        G.player.z = q.d.z - q.d.nz * 1.6;
      `,
    );
    await p.wait(1300);
    await p.shot('new-doors');
  }
  return res;
};
