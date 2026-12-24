// A bot fights each boss to the end:  TH=chapel HEROES=maren,ilse DIFF=med node tests/cdp.mjs
// tests/bosses.mjs --url "http://localhost:5199/?debug"
import { BOSS_ROOMS, place } from './bossrooms.mjs';

export default async (p) => {
  const out = {};
  for (const th of (process.env.TH || 'chapel').split(',')) {
    for (const w of (process.env.HEROES || 'maren,ilse').split(',')) {
      const R = BOSS_ROOMS[th];
      const r = await p.eval(
        `
          const b = await import('/tests/bot.js');
          return await b.play({
            god: true,
            hero: '${w}',
            seed: ${process.env.SEED || 5},
            diff: '${process.env.DIFF || 'med'}',
            start: [${R}, 8, 'boss'],
            ...${JSON.stringify(place(th))},
            boons: ${[4, 9, 14][R]},
            budgetMs: 24000,
            minutes: 8,
            stopBoss: true,
          });
        `,
      );
      out[th + ' ' + w] =
        `${JSON.stringify(r.boss)} calls ${r.maxCalls} tris ${r.maxTris} worst ${r.worstStepMs}ms affs ${r.affs} end ${JSON.stringify(r.log.at(-1)).slice(0, 260)} ERR ${r.errors.length ? r.errors.join(' // ') : 0}`;
    }
  }
  return out;
};
