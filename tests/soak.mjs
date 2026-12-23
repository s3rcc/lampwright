// Full god-mode runs with one configuration per process:  CFG='[{"hero":"ilse"}]' node tests/cdp.mjs
// tests/soak.mjs --url http://localhost:5199/?debug
export default async (p) => {
  const out = [];
  for (const c of JSON.parse(process.env.CFG)) {
    const r = await p.eval(
      `
        const b = await import('/tests/bot.js');
        return await b.play(${JSON.stringify({ god: true, budgetMs: 22000, ...c })});
      `,
    );
    const last = r.log.at(-1);
    out.push({
      ...c,
      simMin: +(r.simSeconds / 60).toFixed(1),
      refills: r.godRefills,
      rooms: r.log.filter((l) => l.room && l.type).length,
      last: JSON.stringify(last).slice(0, 330),
      lvl: r.log.map((l) => l.lvl ?? '').join(' '),
      gold: r.log.map((l) => l.gold ?? '').join(' '),
      foes: r.log.map((l) => l.foes ?? '').join(' '),
      oms: r.log.map((l) => l.om || '-').join(' '),
      affs: r.affs,
      path: r.path + ' ' + r.steps,
      calls: r.maxCalls,
      tris: r.maxTris,
      stats: JSON.stringify(last.stats || ''),
      dps: r.log.map((l) => l.dps ?? '').join(' '),
      errors: r.errors,
      worstStep: r.worstStepMs,
      realMs: r.realMs,
    });
  }
  return out;
};
