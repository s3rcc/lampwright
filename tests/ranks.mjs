// What the planner really spawns: 600 chambers per difficulty. Share of each rank, foes per chamber, caps
// held, repeats.
export default async (p) =>
  p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__,
      O = ['wood', 'brass', 'abyss'],
      T = {
        wood: ['chapel', 'hollow', 'briar'],
        brass: ['tombs', 'foundry', 'archive'],
        abyss: ['reef', 'wreck', 'trench'],
      },
      out = {};
    g.seed(77);
    for (const diff of ['easy', 'med', 'hard', 'hell']) {
      const n = [0, 0, 0, 0, 0],
        early = [0, 0, 0, 0, 0],
        late = [0, 0, 0, 0, 0];
      let rooms = 0,
        foes = 0,
        capBad = 0,
        max = 0,
        mag = 0;
      const kinds = new Set(),
        sets = new Set();
      for (let k = 0; k < 600; k++) {
        const r = k % 3,
          room = [1, 2, 4, 5, 6][k % 5],
          depth = r * 8 + room,
          pl = g.plan({ realm: O[r], theme: T[O[r]][((k / 3) | 0) % 3], room, depth, type: 'combat', diff });
        rooms++;
        sets.add(
          pl
            .flat()
            .map((e) => e.id)
            .sort()
            .join(),
        );
        for (const w of pl) {
          const c = [0, 0, 0, 0, 0];
          max = Math.max(max, w.length);
          for (const e of w) {
            if (e.id === 'magpie') {
              mag++;
              continue;
            }
            foes++;
            const q = e.elite ? 4 : g.DEF[e.id].rank;
            n[q]++;
            c[g.DEF[e.id].rank]++;
            if (e.elite) c[4]++;
            (depth < 9 ? early : late)[q]++;
            kinds.add(e.id);
          }
          if (
            c[2] > (diff === 'hard' || diff === 'hell' ? 5 : 4) ||
            c[3] > (diff === 'hard' || diff === 'hell' ? 3 : 2) ||
            c[4] > 1
          )
            capBad++;
        }
      }
      const pc = (a) =>
        a
          .slice(1)
          .map((v) => Math.round((v / a.reduce((x, y) => x + y, 0)) * 100) + '%')
          .join(' / ');
      out[diff] = {
        share: pc(n),
        firstRealm: pc(early),
        later: pc(late),
        foesPerRoom: +(foes / rooms).toFixed(1),
        biggestWave: max,
        capBroken: capBad,
        magpies: mag + ' in ' + rooms,
        kinds: kinds.size,
        differentRosters: sets.size,
      };
    }
    return out;
  `);
