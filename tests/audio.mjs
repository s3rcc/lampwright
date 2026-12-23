// Live audio check in the real game: load time, every effect audible, music and effects level in a fight,
// frame cost. SONGS=wood,vharok picks what to play.
const list = (process.env.SONGS || 'hub,wood,vharok').split(',');

export default async (p) => {
  const at = Date.now();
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
    const tap = (n) => {
        const a = ctx.createAnalyser();
        a.fftSize = 2048;
        n.connect(a);
        return a;
      },
      T = { mus: tap(audio.duck), sfx: tap(audio.sfxBus), out: tap(audio.post) },
      b = new Float32Array(2048);
    const meter = async (ms) => {
      const r = {};
      for (const k in T) r[k] = { pk: 0, s: 0, n: 0, top: 0 };
      const t = performance.now();
      let fr = 0,
        run = 1;
      const raf = () => {
        fr++;
        run && requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
      while (performance.now() - t < ms) {
        for (const k in T) {
          T[k].getFloatTimeDomainData(b);
          let s = 0;
          for (const v of b) {
            const a = Math.abs(v);
            if (a > r[k].pk) r[k].pk = a;
            s += v * v;
          }
          r[k].s += s;
          r[k].n += 2048;
          r[k].top = Math.max(r[k].top, s / 2048);
        }
        await w(35);
      }
      run = 0;
      const o = { fps: Math.round((fr / (performance.now() - t)) * 1000) };
      for (const k in T)
        o[k] = {
          peak: +r[k].pk.toFixed(2),
          avg: +(10 * Math.log10(r[k].s / r[k].n + 1e-12)).toFixed(1),
          top: +(10 * Math.log10(r[k].top + 1e-12)).toFixed(1),
        };
      return o;
    };
    const res = { rate: ctx.sampleRate, songs: {} };
    const t0 = performance.now();
    while (!audio.loaded && performance.now() - t0 < 25000) await w(50);
    res.fxReadyMs = Math.round(performance.now() - t0);
    for (const s of ${JSON.stringify(list)}) {
      G.bosses = [{ maxHp: 1, hp: 1 }];
      const t = performance.now();
      music.stop();
      music.set(s);
      music.target = s === 'hub' ? 0.3 : 0.15;
      music.inten = 0;
      while (music.song !== s && performance.now() - t < 20000) await w(30);
      const ready = Math.round(performance.now() - t);
      await w(4000);
      const calm = await meter(5000);
      music.target = 1;
      G.bosses[0].hp = 0.1;
      await w(2500);
      res.songs[s] = { readyMs: ready, layers: music.cur?.parts.length, calm, fight: await meter(5000) };
    }
    if (${JSON.stringify(process.env.FX || '')}) {
      music.stop();
      await w(900);
      res.fx = {};
      res.silent = [];
      res.hot = [];
      for (const n of audio.names) {
        audio.play(n, { v: 0.7, gap: 0 });
        const m = await meter(320);
        res.fx[n] = m.sfx.top;
        if (m.sfx.peak < 0.01) res.silent.push(n);
        if (m.out.peak > 0.99) res.hot.push(n + ' ' + m.out.peak);
        await w(60);
      }
    }
    return JSON.stringify(res);
  `);
};
