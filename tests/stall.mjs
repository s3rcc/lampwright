// Samples a fight while the bot plays it:  CFG='{"weapon":"bow","start":[2,8,"boss"],"boons":11}' [FOE=knight
// AFFIX=Vampiric N=6] node tests/cdp.mjs tests/stall.mjs --url http://localhost:5199/?debug
export default async (p) =>
  p.eval(`
    const h = __THREE_GAME_TEST_HOOKS__,
      G = h.G,
      b = await import('/tests/bot.js'),
      c = ${JSON.stringify(JSON.parse(process.env.CFG))},
      foe = ${JSON.stringify(process.env.FOE || '')},
      affix = ${JSON.stringify(process.env.AFFIX || '')},
      N = ${+(process.env.N || 1)};
    const out = [];
    for (let k = 0; k < N; k++) {
      const sim = h.sim;
      let n = 0,
        placed = false,
        e0 = null,
        d0 = 0,
        born = 0,
        healed = 0,
        lastHp = 0;
      const rows = [];
      h.sim = (d) => {
        sim(d);
        n++;
        if (foe && !placed && G.run?.room === c.start[1] && G.run?.realm === c.start[0] && n > 90) {
          G.run.state = 'x';
          G.enemies.forEach((e) => {
            e.dead = true;
            e.deadT = 9;
          });
          e0 = h.spawnFoe(foe, G.player.x - 3, G.player.z - 3, {
            quick: true,
            elite: !!affix,
            affix: affix || undefined,
          });
          placed = true;
          born = n;
          lastHp = e0.hp;
        }
        if (!foe && !e0) {
          e0 = G.enemies.find((e) => e.boss && !e.dead) || null;
          if (e0) {
            born = n;
            lastHp = e0.hp;
          }
        }
        if (e0) {
          if (e0.hp > lastHp) healed += e0.hp - lastHp;
          lastHp = e0.hp;
          if ((n - born) % 600 === 0) {
            const D = G.runStats.dmg;
            rows.push(
              [
                ((n - born) / 60) | 0,
                Math.round(e0.hp),
                Math.round(e0.armor),
                e0.phase || 0,
                +(e0.inv || 0).toFixed(1),
                e0.ghost ? 1 : 0,
                +(e0.dmgTaken || 1).toFixed(2),
                e0.shield,
                Math.hypot(e0.x - G.player.x, e0.z - G.player.z).toFixed(1),
                G.player.actKind || '-',
                Math.round(D - d0),
                G.enemies.length,
              ].join(' '),
            );
            d0 = D;
          }
          if (e0.dead && foe) G.enemies.length && 0;
        }
      };
      const lim = foe ? 1.7 : 4.5;
      const r = await b.play({ god: true, budgetMs: 9000, minutes: lim, ...c, seed: (c.seed || 1) + k });
      h.sim = sim;
      out.push({
        maxHp: Math.round(e0?.maxHp || 0),
        armor: Math.round(e0?.maxArmor || 0),
        killed: !!e0?.dead,
        healed: Math.round(healed),
        refills: r.godRefills,
        boons: r.boons?.length,
        rows: foe ? rows.length + ' samples, last ' + rows.at(-1) : rows,
        err: r.errors,
      });
      G.run = null;
      G.mode = 'hub';
      h.G.enemies.length = 0;
    }
    return out;
  `);
