// How hard each Lampwright hits: the bot against one boss, several seeds, same number of random Kindlings.
// HEROES=maren SEEDS=1,2,3 TH=hollow
import { BOSS_ROOMS } from './bossrooms.mjs';

export default async (p) => {
  const out = {};
  const th = process.env.TH || 'chapel';
  const R = BOSS_ROOMS[th];
  for (const h of (process.env.HEROES || 'maren').split(',')) {
    const l = [];
    for (const s of (process.env.SEEDS || '1,2,3').split(',')) {
      const r = await p.eval(
        `
          const b = await import('/tests/bot.js');
          return await b.play({
            god: true,
            hero: '${h}',
            seed: ${s},
            diff: 'med',
            start: [${R}, 8, 'boss'],
            theme: '${th}',
            boons: ${[4, 9, 14][R]},
            budgetMs: 14000,
            minutes: 5,
            stopBoss: true,
          });
        `,
      );
      l.push(r.boss ? [r.boss.ttk, r.boss.taken] : ['-', r.log.at(-1)]);
      if (r.errors.length) out.err = r.errors[0];
    }
    out[h] = JSON.stringify(l);
  }
  return out;
};
