// The tricks of sharper foes: each foe that has one, alone against a hero who runs in a circle. On Medium none may
// show, on Hard all must. Says how often the hero is hit on both.  node tests/cdp.mjs tests/tricks.mjs
const SECONDS = 60;

// what only the trick looks like
const SIGN = {
  husk: `e.pn === 'wind2' && (e.w2 = (e.w2 || 0) + e.dt) > 0.6`,
  sporecap: `G.haz.some((h) => h.from === e && h.r === 1.8)`,
  hound: `(e.pn === 'wind' && e.was !== 'wind' && (e.runs = (e.runs || 0) + 1), e.tok || (e.runs = 0), e.runs > 2)`,
  duelist: `e.pn === 'point' && e.ghost`,
  harpooner: `(e.pn === 'aimback' && e.was === 'point')`,
  jelly: `e.fuse === 1 && Math.hypot(e.mvx, e.mvz) > 3`,
};

export default async (p) => {
  const out = {};
  await p.eval(`const g = __THREE_GAME_TEST_HOOKS__; while (g.ui.busy) g.ui.close(true); g.G.mode = 'hub'; g.hold(true);
    document.querySelector('#ui').style.display = 'none'; g.start('med'); for (let i = 0; i < 60; i++) g.sim(1 / 60);`);
  for (const [i, id] of Object.keys(SIGN).entries()) {
    for (const night of ['med', 'hard']) {
      const r = await p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, P = G.player;
        G.run.diff = '${night}'; g.seed(${70 + i}); g.room(${i >> 1}, 3, 'combat', undefined, { pattern: 'court' });
        G.run.state = 'x'; for (const e of G.enemies) e.dead = true;
        let e, tricks = 0, on = false, hits = 0, hp = P.maxHp, shown = 0;
        for (let n = 0; n < ${SECONDS * 60}; n++) {
          if (!e || e.dead) e = g.spawnFoe('${id}', G.arena.cx, G.arena.cz, { quick: true });
          e.hp = e.maxHp;
          const a = n / 60 * 1.2; // at a run round the middle, as somebody does who never stops
          const x = G.arena.cx + Math.sin(a) * 4.5, z = G.arena.cz + Math.cos(a) * 4.5;
          P.vx = (x - P.x) * 60; P.vz = (z - P.z) * 60;
          if (Math.hypot(P.vx, P.vz) > 9) { P.vx *= 9 / Math.hypot(P.vx, P.vz); P.vz *= 9 / Math.hypot(P.vx, P.vz); }
          P.x = x; P.z = z; P.hp = hp = P.maxHp;
          e.was = e.pn;
          g.sim(1 / 60);
          if (P.hp < hp) hits++;
          if (e.pn !== 'wind2') e.w2 = 0;
          const now = !!(${SIGN[id]});
          if (now && !on) tricks++;
          on = now;
        }
        return { sharp: e.sharp, tricks, hits };`);
      (out[id] ||= {})[night] = r;
      if (night === 'hard' ? !r.tricks || !r.sharp : r.tricks || r.sharp)
        throw new Error(`${id} on ${night}: ${JSON.stringify(r)}`);
    }
  }
  return out;
};
