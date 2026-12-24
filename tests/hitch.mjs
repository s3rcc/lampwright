// Where the game stops for a moment: every hall and its bosses entered once in a fresh page, each step timed apart, and
// every frame of the first seconds that took longer than SLOW ms with what was new in it.
//   node tests/cdp.mjs tests/hitch.mjs --size 1280x720 --url "http://localhost:5199/?debug"      ONLY=chapel,tombs limits it
// It waits IDLE ms (4000) on the title screen first, as a player does: src/render/ready.js works there. IDLE=0 shows the game without it.
const HALLS = [
  ['chapel', 0],
  ['hollow', 0],
  ['briar', 0],
  ['tombs', 1],
  ['foundry', 1],
  ['archive', 1],
  ['reef', 2],
  ['wreck', 2],
  ['trench', 2],
];

export default async (p) => {
  const only = process.env.ONLY?.split(',');
  const out = await p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__, G = g.G, R = g.R, gl = R.r.getContext(), px = new Uint8Array(4);
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    while (g.ui.busy) g.ui.close(true);
    await new Promise((r) => setTimeout(r, ${+(process.env.IDLE ?? 4000)}));
    g.hold(true);
    G.mode = 'hub';
    const done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const have = () => [R.r.info.programs.length, R.r.info.memory.geometries, R.r.info.memory.textures];
    const frame = () => {
      const a = have(), t0 = performance.now();
      g.sim(1 / 60); g.ui.tick();
      const t1 = performance.now();
      R.render(1 / 60); done();
      const t2 = performance.now();
      const b = have();
      return { rules: Math.round(t1 - t0), draw: Math.round(t2 - t1), programs: b[0] - a[0], models: b[1] - a[1], textures: b[2] - a[2] };
    };
    const report = { gpu: gl.getParameter(info.UNMASKED_RENDERER_WEBGL), rooms: [] };
    const visit = (name, f, n) => {
      const t0 = performance.now();
      f();
      const build = Math.round(performance.now() - t0);
      const first = frame();
      const slow = [];
      const all = [];
      for (let i = 1; i < n; i++) {
        G.player.hp = G.player.maxHp;
        const q = frame();
        all.push(q.rules + q.draw);
        if (q.rules + q.draw > ${+process.env.SLOW || 30}) slow.push([i, q.rules, q.draw, q.programs, q.models, q.textures].join(' '));
      }
      all.sort((a, b) => a - b);
      report.rooms.push({ name, build, first: Object.values(first).join(' '), usual: all[all.length >> 1], slow });
    };
    g.seed(5);
    visit('start of a run', () => { g.start('med'); G.swap = null; }, 30);
    for (const [th, realm] of ${JSON.stringify(HALLS.filter(([h]) => !only || only.includes(h)))}) {
      visit(th, () => g.room(realm, 3, 'combat', undefined, { theme: th }), 150);
      visit(th + ' boss', () => g.room(realm, 8, 'boss', undefined, { theme: th }), 150);
    }
    g.hold(false);
    return report;
  `);
  return JSON.stringify(out, null, 1);
};
