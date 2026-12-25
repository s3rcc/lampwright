// Real frame rate with real frames: walks a live fight in each realm and reports median, 95th percentile and
// the resolution it settled at.
const FIGHT = (r, n, type, th, boss, restless) =>
  `
    const g = window.__THREE_GAME_TEST_HOOKS__;
    while (g.ui.busy) g.ui.close(true);
    g.G.mode = g.G.mode === 'title' ? 'hub' : g.G.mode;
    if (!g.G.run) {
      g.start('${process.env.DIFF || 'med'}');
      g.G.swap = null;
    }
    g.room(${r}, ${n}, '${type}', undefined, ${JSON.stringify({ theme: th, boss, restless })});
    if (${!!restless}) {
      for (let i = 0; i < 1200 && (!g.G.bosses || g.G.cine); i++) g.sim(1 / 60);
      g.risen();
    }
    g.G.player.lethal = () => {};
    g.input.touch = true;
    clearInterval(window._b);
    window._b = setInterval(() => {
      const p = g.G.player,
        e = g.G.enemies.find((q) => !q.dead);
      p.hp = p.maxHp;
      if (!e) {
        return;
      }
      if (e.hp < e.maxHp * 0.5) e.hp = e.maxHp;
      const d = Math.hypot(e.x - p.x, e.z - p.z) || 1,
        x = (e.x - p.x) / d,
        z = (e.z - p.z) / d;
      g.input.tx = d > 2.4 ? (x - z) * 0.7071 : 0;
      g.input.ty = d > 2.4 ? (-x - z) * 0.7071 : 0;
      p.nova = 100;
      if (${process.env.HAZE ? 1 : 0}) {
        g.afflict('blur', 3);
        p.affIm = {};
      }
      for (const a of ['attack', 'special', 'cast', 'nova', 'dash']) g.input.up(a);
      g.input.down(['attack', 'attack', 'special', 'cast', 'attack', 'nova', 'dash'][(Math.random() * 7) | 0]);
    }, 120);
  `;

export default async (p) => {
  const res = {
    gpu: await p.eval(
      `
        const g = window.__THREE_GAME_TEST_HOOKS__.R.r.getContext(),
          e = g.getExtension('WEBGL_debug_renderer_info');
        return g.getParameter(e.UNMASKED_RENDERER_WEBGL);
      `,
    ),
  };
  for (const [name, r, n, t, th, boss, restless] of [
    ['wood', 0, 6, 'elite'],
    ['brass', 1, 6, 'combat'],
    ['abyss', 2, 6, 'elite'],
    ['vesper', 0, 8, 'boss', 'chapel'],
    ['groth', 0, 8, 'boss', 'hollow'],
    ['hesk', 0, 8, 'boss', 'briar'],
    ['ossuar', 1, 8, 'boss', 'tombs'],
    ['vharok', 1, 8, 'boss', 'foundry'],
    ['twins', 1, 8, 'boss', 'archive'],
    ['ormgrath', 2, 8, 'boss', 'reef'],
    ['ygrith', 2, 8, 'boss', 'wreck'],
    ['orrhal', 2, 8, 'boss', 'trench'],
    ['ewald', 0, 8, 'boss', 'chapel', 'ewald'],
    ['morchel', 0, 8, 'boss', 'hollow', 'morchel'],
    ['harrow', 0, 8, 'boss', 'briar', 'harrow'],
    ['halvard', 1, 8, 'boss', 'tombs', 'halvard'],
    ['brannock', 1, 8, 'boss', 'foundry', 'brannock'],
    ['quillon', 1, 8, 'boss', 'archive', 'quillon'],
    ['ysmere', 2, 8, 'boss', 'reef', 'ysmere'],
    ['holm', 2, 8, 'boss', 'wreck', 'holm'],
    ['vael', 2, 8, 'boss', 'trench', 'vael'],
    ['harrowRelit', 0, 8, 'boss', 'briar', 'harrow', true],
    ['halvardRelit', 1, 8, 'boss', 'tombs', 'halvard', true],
    ['orrhalRelit', 2, 8, 'boss', 'trench', 'orrhal', true],
    ['vesperRelit', 0, 8, 'boss', 'chapel', 'vesper', true],
    ['vharokRelit', 1, 8, 'boss', 'foundry', 'vharok', true],
    ['vaelRelit', 2, 8, 'boss', 'trench', 'vael', true],
    ['morchelRelit', 0, 8, 'boss', 'hollow', 'morchel', true],
    ['quillonRelit', 1, 8, 'boss', 'archive', 'quillon', true],
    ['holmRelit', 2, 8, 'boss', 'wreck', 'holm', true],
    ['grothRelit', 0, 8, 'boss', 'hollow', 'groth', true],
    ['brannockRelit', 1, 8, 'boss', 'foundry', 'brannock', true],
    ['ormgrathRelit', 2, 8, 'boss', 'reef', 'ormgrath', true],
    ['ewaldRelit', 0, 8, 'boss', 'chapel', 'ewald', true],
    ['ossuarRelit', 1, 8, 'boss', 'tombs', 'ossuar', true],
    ['ysmereRelit', 2, 8, 'boss', 'reef', 'ysmere', true],
    ['heskRelit', 0, 8, 'boss', 'briar', 'hesk', true],
    ['twinsRelit', 1, 8, 'boss', 'archive', 'twins', true],
    ['ygrithRelit', 2, 8, 'boss', 'wreck', 'ygrith', true],
  ].filter((q) => !process.env.ONLY || process.env.ONLY.split(',').includes(q[0]))) {
    await p.eval(FIGHT(r, n, t, th, boss, restless));
    await p.wait(3500);
    res[name] = await p.eval(
      `
        const a = [];
        let l = await new Promise(requestAnimationFrame),
          mc = 0,
          mt = 0;
        const t0 = l;
        while (l - t0 < 5000) {
          const t = await new Promise(requestAnimationFrame);
          a.push(t - l);
          l = t;
          const s = window.__THREE_GAME_DIAGNOSTICS__.state;
          mc = Math.max(mc, s.calls);
          mt = Math.max(mt, s.triangles);
        }
        a.sort((x, y) => x - y);
        const s = window.__THREE_GAME_DIAGNOSTICS__.state;
        return {
          fps: +((1000 * a.length) / a.reduce((x, y) => x + y, 0)).toFixed(1),
          medianMs: +a[a.length >> 1].toFixed(1),
          p95Ms: +a[(a.length * 0.95) | 0].toFixed(1),
          worstMs: +a[a.length - 1].toFixed(1),
          scale: s.scale,
          tier: s.tier,
          maxCalls: mc,
          maxTris: mt,
          geometries: s.geometries,
          textures: s.textures,
          foes: s.enemies,
        };
      `,
    );
    await p.shot(`fight-${name}`);
  }
  return res;
};
