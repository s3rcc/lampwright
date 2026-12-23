// A save from before the heroes must come through whole.
export default async (p) => {
  const out = {};
  await p.wait(400);
  const T = '__THREE_GAME_TEST_HOOKS__';
  const old = {
    v: 1,
    ash: 123,
    shards: 7,
    runs: 14,
    wins: 2,
    kills: 900,
    weapon: 'cleaver',
    forms: { cleaver: 'red', bow: 'hail', staff: 'staff_x' },
    unlockedWeapons: ['staff', 'daggers', 'cleaver', 'bow'],
    unlockedForms: ['cleaver_red', 'bow_hail', 'staff_moon'],
    nova: 'lance',
    cards: ['hearth'],
    equipped: ['hearth'],
    capacity: 12,
    bossKills: { vesper: 1 },
    quests: { done: { straw: 1 }, on: { arms: { n: 5, set: { staff: 3, bow: 2 } } }, lamps: [], crates: [] },
    difficulty: 'hard',
  };
  out.r = await p.eval(
    `
      const { migrate } = ${T},
        a = migrate(${JSON.stringify(old)}),
        b = migrate(JSON.parse(JSON.stringify(a)));
      return JSON.stringify(a) === JSON.stringify(b) ? a : 'NOT STABLE';
    `,
  );
  await p
    .eval(
      `
        const { G } = ${T};
        const real = JSON.stringify(${JSON.stringify(old)});
        for (const [t, k] of [
          [window, 'pagehide'],
          [document, 'visibilitychange'],
        ])
          t.addEventListener(k, () => localStorage.setItem('lampwright.save.v1', real));
        G.save = {};
        localStorage.setItem('lampwright.save.v1', real);
        location.reload();
      `,
    )
    .catch(() => {});
  await p.wait(3500);
  for (let i = 0; i < 40 && !(await p.eval(`return !!window.${T}?.G.arena`).catch(() => 0)); i++) {
    await p.wait(300);
  }
  out.game = await p.eval(
    `
      const { G } = ${T};
      const s = G.save;
      return {
        hero: s.hero,
        pl: G.player.hid,
        aspect: G.player.aspect.id,
        nova: G.player.novaDef.id,
        awake: s.awake,
        ash: s.ash,
        shards: s.shards,
        runs: s.runs,
        cap: s.capacity,
        arms: s.quests.on.arms,
        left: ['weapon', 'forms', 'unlockedWeapons', 'unlockedForms', 'nova'].filter((k) => k in s),
      };
    `,
  );
  return out;
};
