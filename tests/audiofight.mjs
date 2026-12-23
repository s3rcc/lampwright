// Plays real fights at real speed and compares effects with music, then walks through every music change in a run.
const room = JSON.parse(process.env.ROOM || '[1,"foundry"]');
const kind = process.env.KIND || 'boss';

export default async (p) => {
  await p.send('Runtime.evaluate', {
    expression: `window.A={audio:__THREE_GAME_TEST_HOOKS__.audio,music:__THREE_GAME_TEST_HOOKS__.music}; A.audio.start()`,
    awaitPromise: true,
    userGesture: true,
  });
  return p.eval(`
    const { audio, music } = window.A,
      g = __THREE_GAME_TEST_HOOKS__,
      G = g.G,
      w = (ms) => new Promise((r) => setTimeout(r, ms));
    G.settings.master = 0.8;
    G.settings.music = 0.6;
    G.settings.sfx = 0.8;
    audio.volumes();
    const ctx = audio.master.context;
    if (ctx.state !== 'running') await ctx.resume();
    while (!audio.loaded) await w(50);
    const tap = (n) => {
        const a = ctx.createAnalyser();
        a.fftSize = 2048;
        n.connect(a);
        return a;
      },
      T = { mus: tap(audio.duck), sfx: tap(audio.sfxBus), out: tap(audio.post) },
      b = new Float32Array(2048),
      seen = [],
      note = () => {
        const k = (music.song || '-') + (music.cur && !music.cur.dead ? '' : '(silent)');
        if (seen[seen.length - 1] !== k) seen.push(k);
      };
    while (g.ui.busy) g.ui.close(true);
    G.mode = 'hub';
    g.hold(true);
    g.start();
    const live = async (ms, act) => {
      const m = {};
      for (const k in T) m[k] = [];
      const t = performance.now();
      let last = t,
        fr = 0,
        mx = 0,
        acc = 0;
      while (performance.now() - t < ms) {
        await new Promise(requestAnimationFrame);
        const n = performance.now();
        mx = Math.max(mx, n - last);
        acc = Math.min(0.1, acc + (n - last) / 1000);
        last = n;
        while (acc >= 1 / 60) {
          acc -= 1 / 60;
          act?.(fr);
          fr++;
          g.sim(1 / 60);
        }
        g.R.render(1 / 60);
        note();
        if (fr % 2 === 0)
          for (const k in T) {
            T[k].getFloatTimeDomainData(b);
            let s = 0;
            for (const v of b) s += v * v;
            m[k].push(s / 2048);
          }
      }
      const o = { longestFrameMs: Math.round(mx) };
      for (const k in T) {
        const l = m[k].slice().sort((x, y) => x - y),
          q = (f) => +(10 * Math.log10(l[Math.floor(l.length * f)] + 1e-12)).toFixed(1);
        o[k] = {
          median: q(0.5),
          loud: q(0.95),
          max: q(0.999),
          avg: +(10 * Math.log10(l.reduce((x, y) => x + y, 0) / l.length + 1e-12)).toFixed(1),
        };
      }
      return o;
    };
    for (let i = 0; i < 40; i++) g.sim(1 / 60);
    const out = {};
    g.room(${room[0]}, ${kind === 'boss' ? 8 : 3}, '${kind}', undefined, { theme: '${room[1]}' });
    const bot = (i) => {
      while (g.ui.busy) g.ui.close(true);
      G.player.god = true;
      const f = (G.bosses || []).find((e) => !e.dead) || G.enemies.find((e) => !e.dead);
      if (!f) return;
      const q = f.limbs?.[0] || f;
      if (!G.cine && i % 90 === 0) {
        G.player.x = q.x + 1.7;
        G.player.z = q.z + 1.7;
      }
      if (!G.cine) {
        if (i % 14 === 0) g.input.down('attack');
        if (i % 14 === 7) g.input.up('attack');
        if (i % 130 === 60) g.input.down('dash');
        if (i % 130 === 64) g.input.up('dash');
        if (i % 200 === 100) g.input.down('special');
        if (i % 200 === 110) g.input.up('special');
      }
    };
    for (let i = 0; i < 200 && G.run?.state !== 'fight'; i++) {
      while (g.ui.busy) g.ui.close(true);
      G.swap = null;
      g.sim(1 / 60);
    }
    if ('${kind}' === 'boss') out.entrance = await live(6500, bot);
    out.fight = await live(11000, bot);
    out.layers = music.cur?.parts.map((p) => +p.g.gain.value.toFixed(2));
    out.inten = +music.inten.toFixed(2);
    if ('${kind}' === 'boss') {
      for (const e of G.bosses || []) e.hp = e.maxHp * 0.4;
      await live(1500, bot);
      out.secondHalf = [+music.inten.toFixed(2), ...(music.cur?.parts.map((p) => +p.g.gain.value.toFixed(2)) || [])];
      for (const e of G.bosses || []) e.hp = 1;
      await live(5000, bot);
      g.input.up('attack');
    }
    G.player.god = false;
    G.player.wicks = 0;
    G.player.lethal();
    out.dead = G.player.dead;
    await live(4500, () => {
      while (g.ui.busy) g.ui.close(true);
    });
    out.songs = seen;
    out.state = G.mode;
    return out;
  `);
};
