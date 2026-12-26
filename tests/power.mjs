// How hard each Lampwright hits and how much they take: the bot against one boss, several seeds, same number of random
// Kindlings. The bot's own chance is fixed too, so the same code gives the same numbers.
//   HEROES=maren,morrow.hunt SEEDS=1,2,3 TH=hollow,tombs
// A name alone is the first Aspect, name.* all three. Prints seconds to win, damage taken a minute, and each fight.
import { BOSS_ROOMS } from './bossrooms.mjs';

const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);

export default async (p) => {
  const out = {};
  const forms = await p.eval(`const H = __THREE_GAME_TEST_HOOKS__.HEROES;
    return ${JSON.stringify((process.env.HEROES || 'maren').split(','))}.flatMap((n) => {
      const [h, a] = n.split('.');
      return a === '*' ? H[h].aspects.map((q) => h + '.' + q.id) : [h + '.' + (a || 'base')];
    });`);
  for (const form of forms) {
    const [hero, aspect] = form.split('.');
    const l = [];
    for (const th of (process.env.TH || 'chapel').split(',')) {
      const R = BOSS_ROOMS[th];
      for (const s of (process.env.SEEDS || '1,2,3').split(',')) {
        const r = await p.eval(
          `
          const b = await import('/tests/bot.js');
          const real = Math.random;
          let m = 7919 * ${s} + 17;
          Math.random = () => (m = (m * 48271) % 2147483647) / 2147483647;
          try {
            return await b.play({
              god: true,
              hero: '${hero}',
              aspect: '${aspect}',
              seed: ${s},
              diff: 'med',
              start: [${R}, 8, 'boss'],
              theme: '${th}',
              boons: ${[4, 9, 14][R]},
              budgetMs: 14000,
              minutes: 5,
              stopBoss: true,
            });
          } finally {
            Math.random = real;
          }
        `,
        );
        l.push(r.boss ? [r.boss.ttk, r.boss.taken] : [300, 0, r.log.at(-1)]);
        if (r.errors.length) out.err = r.errors[0];
      }
    }
    const time = mean(l.map((q) => q[0]));
    out[form] = `${time.toFixed(0)} s, ${((mean(l.map((q) => q[1])) / time) * 60).toFixed(0)} a minute  ${JSON.stringify(l)}`;
  }
  return out;
};
