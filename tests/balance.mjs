// How far a mortal (and clumsy) bot gets on each difficulty.  SEEDS=1,2,3 DIFFS=easy,med HERO=maren
export default async (p) => {
  const out = {};
  for (const d of (process.env.DIFFS || 'easy,med,hard,hell').split(',')) {
    out[d] = [];
    for (const s of (process.env.SEEDS || '1,2,3,4').split(',')) {
      const r = await p.eval(
        `
          const b = await import('/tests/bot.js');
          return await b.play({ hero: '${process.env.HERO || 'maren'}', diff: '${d}', seed: ${s}, budgetMs: 9000 });
        `,
      );
      const e = r.log.findLast((l) => l.end || l.room);
      out[d].push(
        `${e.room} ${e.end ? 'died' : 'alive'} ${r.simSeconds}s${r.errors.length ? ' ERR ' + r.errors[0] : ''}`,
      );
    }
  }
  return out;
};
