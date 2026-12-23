// Screenshot helper for the debug build: installs window.shot(realm, room, type, frames, perFrame) and
// window.menu(name).
const g = window.__THREE_GAME_TEST_HOOKS__;
window.g3 = g;
window.shot = (realm, room, type, n = 150, f) => {
  g.setPausedForScreenshot(false);
  g.hold(true);
  g.seed(5);
  while (g.ui.busy) g.ui.close(true);
  if (g.G.mode === 'title') g.G.mode = 'hub';
  g.G.hitstop = g.G.slowT = 0;
  g.room(realm, room, type);
  g.G.player.hp = g.G.player.maxHp;
  for (let i = 0; i < n; i++) {
    f?.(i, g.G, g);
    g.sim(1 / 60);
    g.ui.tick();
  }
  g.setPausedForScreenshot(true);
  g.hold(false);
  return g.G.enemies.map((e) => e.id + (e.affix ? '*' + e.affix : ''));
};
window.menu = async (n, ...a) => {
  g.setPausedForScreenshot(false);
  while (g.ui.busy) g.ui.close(true);
  if (n === 'boons') {
    const M = await import('/src/game/boons.js');
    g.ui.boons(
      a[0],
      M.offers(a[0], 3, 0.5),
      () => {},
      () => null,
    );
  } else {
    g.ui[n](...a);
  }
};
/** stand next to the nearest foe and swing */
window.brawl =
  (acts = ['attack'], from = 60, dist = 1.7) =>
  (i, G) => {
    const p = G.player;
    const e = G.enemies
      .filter((q) => !q.dead)
      .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    g.input.touch = true;
    p.inv = 0.2;
    if (i < from || !e) return;
    const d = Math.hypot(e.x - p.x, e.z - p.z) || 1;
    if (d > dist + e.r) {
      p.x += ((e.x - p.x) / d) * 0.12;
      p.z += ((e.z - p.z) / d) * 0.12;
    }
    p.aim = Math.atan2(e.x - p.x, e.z - p.z);
    if (i % 6 === 0) {
      g.input.down(acts[((i / 6) | 0) % acts.length]);
    } else if (i % 6 === 3) {
      for (const a of acts) g.input.up(a);
    }
  };
