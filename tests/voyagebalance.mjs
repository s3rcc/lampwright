// How a clumsy bot gets through a voyage of the Last Ferry: the hull, the time and the wounds of every stretch.
// SEEDS=1,2 DIFFS=med,hard HERO=maren   GOD=1: it cannot die, so every stretch is seen; what counts then is how often it
// would have. HULL=1: the ferry cannot be lost either
export default async (p) => {
  const out = {};
  for (const d of (process.env.DIFFS || 'med').split(',')) {
    for (const s of (process.env.SEEDS || '1,2,3').split(',')) {
      const r = await p.eval(`
        const b = await import('/tests/bot.js');
        return await b.play({ hull: ${!!process.env.HULL}, voyage: true, hero: '${process.env.HERO || 'maren'}', diff: '${d}', seed: ${s}, god: ${!!process.env.GOD}, budgetMs: ${+process.env.BUDGET || 45000} });
      `);
      const end = r.log.findLast((l) => l.end || l.STUCK);
      (out[d] ||= []).push(
        ...r.legs.map(
          (w) =>
            `${s}.${w.n} ${w.sign}: ${w.t}s hull ${w.hull} dry ${w.dry.toFixed(0)}s mend ${w.mend.toFixed(0)}s waves ${w.wave} taken ${w.taken} refills ${w.refills} sunk ${w.sunk || 0} boons ${w.boons} wick ${w.lvl}${w.star === undefined ? '' : ` turn ${w.star}`}`,
        ),
        `${s}: ${end?.end || (end ? 'STUCK ' + JSON.stringify(end).slice(0, 400) : 'no end')} after ${r.simSeconds}s, ${r.realMs}ms, most foes ${r.maxFoes} kills ${end?.stats?.kills} triangles ${r.maxTris} calls ${r.maxCalls} ${r.errors[0] || ''}`,
      );
    }
  }
  return out;
};
