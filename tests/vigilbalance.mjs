// How a clumsy bot gets through a Vigil: the oil, the dark and the wounds of every watch.
// SEEDS=1,2 DIFFS=med,hard HERO=maren   GOD=1: it cannot die, so every watch is seen; what counts then is how often it would have
export default async (p) => {
  const out = {};
  for (const d of (process.env.DIFFS || 'med').split(',')) {
    for (const s of (process.env.SEEDS || '1,2,3').split(',')) {
      const r = await p.eval(`
        const b = await import('/tests/bot.js');
        return await b.play({ vigil: true, hero: '${process.env.HERO || 'maren'}', diff: '${d}', seed: ${s}, god: ${!!process.env.GOD}, budgetMs: ${+process.env.BUDGET || 40000} });
      `);
      const end = r.log.findLast((l) => l.end || l.STUCK);
      (out[d] ||= []).push(
        ...r.watches.map(
          (w) =>
            `${s}.${w.n}: ${w.t}s low ${w.low} guardian at ${w.atGuardian} dark ${w.dark.toFixed(0)}s taken ${w.taken} refills ${w.refills} wick ${w.lvl}`,
        ),
        `${s}: ${end?.end || (end ? 'STUCK ' + JSON.stringify(end).slice(0, 300) : 'no end')} after ${r.simSeconds}s, ${r.realMs}ms, most foes ${r.maxFoes} ${r.errors[0] || ''}`,
      );
    }
  }
  return out;
};
