// Skipping an entrance, the hidden exit, dying to a boss, no hall twice in a row, relic unlocks by realm
// (the exit after a boss opens once the gift is taken: tests/exit.mjs plays that part)
import { BOSS_ROOMS, place } from './bossrooms.mjs';

const halls = (process.env.TH?.split(',') || Object.keys(BOSS_ROOMS)).map((k) => [k, BOSS_ROOMS[k], place(k)]);

export default async (p) =>
  p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__,
      G = g.G,
      out = {};
    const S = JSON.stringify(G.save);
    while (g.ui.busy) g.ui.close(true);
    G.mode = 'hub';
    g.hold(true);
    g.start();
    const sim = (n) => {
      for (let i = 0; i < n; i++) g.sim(1 / 60);
    };
    sim(60);
    out.skip = {};
    for (const [th, r, o] of ${JSON.stringify(halls)})
      for (const at of [70, 200, 330]) {
        g.room(r, 8, 'boss', undefined, o);
        for (let i = 0; i < 900 && !G.cine; i++) {
          while (g.ui.busy) g.ui.close(true);
          G.swap = null;
          g.sim(1 / 60);
        }
        if (!G.cine) {
          out.skip[th] =
            (out.skip[th] || '') +
            ' ' +
            at +
            ':no scene ' +
            G.mode +
            ' ' +
            G.run?.state +
            ' ' +
            G.run?.type +
            ' p' +
            G.paused +
            ' dead' +
            G.player.dead;
          continue;
        }
        G.player.god = true;
        const doors = (G.arena.im.door || []).some((o) => o.visible);
        sim(at);
        const during = !!G.cine;
        g.input.down('attack');
        g.sim(1 / 60);
        g.input.up('attack');
        sim(60);
        const e = G.bosses[0];
        const bad = [];
        if (!during) bad.push('ended early');
        if (G.cine || G.shot || G.cutscene) bad.push('still in scene');
        // a blink may be its first attack: hidden is who does not come back within a second
        const away = () => e.ghost || e.hop < -1 || e.sink > 0.5 || e.fadeV > 0.1;
        for (let i = 0; i < 60 && away(); i++) g.sim(1 / 60);
        if (away()) bad.push('hidden');
        if (Math.hypot(e.x, e.z) > 17) bad.push('outside ' + e.x.toFixed(1));
        if (doors) bad.push('exit shown');
        if (G.darkT) bad.push('dark');
        const hp = e.hp;
        G.player.x = e.x + Math.sin(0.785) * 2.5;
        G.player.z = e.z + Math.cos(0.785) * 2.5;
        for (let i = 0; i < 1200 && G.bosses && !G.bosses.every((b) => b.dead); i++) {
          // whoever gets up again has a life of its own
          for (const b of G.bosses) if (b.inv < 1) b.hp = Math.min(b.hp, 1);
          if (i % 20 === 0) g.input.down('attack');
          if (i % 20 === 10) g.input.up('attack');
          const b = G.bosses.find((q) => !q.dead);
          if (b) {
            const q = b.limbs?.[0] || b;
            G.player.x = q.x + 1.6;
            G.player.z = q.z + 1.6;
          }
          g.sim(1 / 60);
        }
        g.input.up('attack');
        if (!G.bosses || G.bosses.every((b) => b.dead)) {
        } else bad.push('could not kill');
        sim(400);
        while (g.ui.busy) g.ui.close(true);
        if (!G.run || G.run.state === 'won') {
          G.mode = 'hub';
          g.start();
          sim(60);
        }
        out.skip[th] = (out.skip[th] || '') + (bad.length ? ' ' + at + ':' + bad.join('/') : ' ok');
      }
    G.mode = 'hub';
    g.start();
    sim(60);
    g.room(0, 8, 'boss', undefined, { theme: 'hollow' });
    for (let i = 0; i < 800 && (!G.bosses || G.cine); i++) g.sim(1 / 60);
    G.player.god = false;
    G.player.hp = 1;
    let n = 0;
    while (n < 3600 && !g.ui.busy) {
      n++;
      const b = G.bosses?.[0];
      if (b && !G.player.dead) {
        G.player.x = b.x + 1;
        G.player.z = b.z + 3;
      }
      g.sim(1 / 60);
    }
    out.death = (document.querySelector('.endm h1')?.textContent || 'none') + ' after ' + n;
    while (g.ui.busy) g.ui.close(true);
    let same = 0;
    const seen = [{}, {}, {}];
    for (let i = 0; i < 60; i++) {
      G.mode = 'hub';
      const last = { ...G.save.lastHall };
      g.start();
      G.swap = null;
      const R = G.run;
      ['wood', 'brass', 'abyss'].forEach((k, j) => {
        const t = R.themes[j][1];
        seen[j][t] = (seen[j][t] || 0) + 1;
        if (t === last[k]) same++;
        G.save.lastHall = { ...G.save.lastHall, [k]: t };
      });
    }
    out.halls = JSON.stringify(seen);
    out.repeats = same;
    out.kills = JSON.stringify(G.save.bossKills);
    Object.assign(G.save, JSON.parse(S));
    return out;
  `);
