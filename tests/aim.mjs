// Aim assist on a phone: the thumb runs away from a foe, and every move still goes at it. Without a foe in reach the
// stick aims, and with a mouse or a gamepad nothing pulls the aim back while a move lasts.
//   node tests/cdp.mjs tests/aim.mjs --mobile --size 844x390 --url "http://localhost:5199/?debug"
export default async (p) => {
  const out = await p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input;
    while (g.ui.busy) g.ui.close(true);
    g.hold(true); g.start(); for (let i = 0; i < 60; i++) g.sim(1 / 60);
    g.seed(2); g.room(0, 2, 'combat'); G.run.state = 'x';
    const P = G.player, x0 = P.x, z0 = P.z;
    const HOLD = { attack: 70, special: 70, cast: 70, nova: 30 };
    /** the largest turn away from the foe (or from the stick) while the move lasts, and the life it took */
    const go = (move, how, far) => {
      for (const e of G.enemies) { e.dead = true; e.deadT = 9; }
      I.clear(); P.stop(); P.reset(); P.recalc();
      I.touch = how === 'touch'; I.pad = how === 'pad'; I.keys = {}; I.tx = I.ty = 0;
      P.x = x0; P.z = z0; P.lumen = P.maxLumen; P.nova = 100; P.castCd = 0;
      const e = g.spawnFoe('husk', P.x - far, P.z, { quick: true, hpm: 900 });
      for (let i = 0; i < 40; i++) { e.x = P.x - far; e.z = P.z; g.sim(1 / 60); }
      const hp = e.hp;
      // to the right and down on the screen is +x in the world, straight away from the foe
      const walk = () => { if (how === 'touch') { I.tx = 0.7; I.ty = -0.7; } else I.keys = { KeyD: true, KeyS: true }; };
      walk(); I.down(move);
      let off = 0, frames = 0, walked = P.x;
      for (let i = 0; i < HOLD[move]; i++) {
        walk(); P.inv = 1; P.hp = P.maxHp; if (how === 'pad') I.pad = true;
        e.x = Math.max(e.x, P.x - far); e.z = P.z; e.stun = 1;
        g.sim(1 / 60);
        if (!P.act) continue;
        frames++;
        off = Math.max(off, Math.abs(Math.atan2(Math.sin(P.aim + Math.PI / 2), Math.cos(P.aim + Math.PI / 2))));
      }
      I.up(move);
      return { off: +off.toFixed(2), frames, walked: +(P.x - walked).toFixed(1), took: Math.round(hp - e.hp) };
    };
    const res = {};
    for (const m of Object.keys(HOLD)) res[m] = { touch: go(m, 'touch', 3), empty: go(m, 'touch', 20), pad: go(m, 'pad', 3) };
    return res;`);
  const bad = [];
  for (const [move, r] of Object.entries(out)) {
    if (!r.touch.frames || r.touch.off > 0.35)
      bad.push(`${move}: leaves the foe while walking ${JSON.stringify(r.touch)}`);
    if (r.empty.off < 3) bad.push(`${move}: does not follow the stick when nobody is near ${JSON.stringify(r.empty)}`);
    if (r.pad.off < 3) bad.push(`${move}: pulls the aim of a gamepad ${JSON.stringify(r.pad)}`);
  }
  return { bad, out };
};
