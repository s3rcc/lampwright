// Decodes every shipped piece the way the game does and checks it: the seam of each loop, both layers in
// step, and the sheet of effects.
export default async (p) =>
  p.eval(`
    const lib = (await import('/src/audio/library.json')).default,
      C = new OfflineAudioContext(2, 48000, 48000),
      get = async (f) => C.decodeAudioData(await (await fetch('/audio/' + f + '.mp3')).arrayBuffer()),
      out = { seams: {}, bad: [] };
    // the jump at the seam against the ordinary step from sample to sample around it: a click is a jump far above that. The second figure is the level of both sides (dB)
    const seam = (b, len) => {
      const sr = b.sampleRate,
        a = Math.round(lib.pre * sr),
        n = Math.round(len * sr),
        w = Math.round(0.05 * sr);
      let worst = 0,
        lv = 0;
      for (let c = 0; c < b.numberOfChannels; c++) {
        const x = b.getChannelData(c);
        let d = 0,
          e = 0;
        for (let i = 1; i < w; i++) {
          d += (x[a + i] - x[a + i - 1]) ** 2 + (x[a + n - i] - x[a + n - i - 1]) ** 2;
          e += x[a + i] ** 2 + x[a + n - i] ** 2;
        }
        worst = Math.max(worst, Math.abs(x[a] - x[a + n - 1]) / Math.sqrt(d / (2 * w) + 1e-12));
        lv = Math.max(lv, e / (2 * w));
      }
      return [+worst.toFixed(1), +(10 * Math.log10(lv + 1e-12)).toFixed(0)];
    };
    const jobs = [
      ...Object.entries(lib.songs)
        .filter(([, s]) => s.len)
        .flatMap(([k, s]) => s.files.map((f) => [f, s.len])),
      ...Object.entries(lib.beds).map(([k, l]) => ['bed_' + k, l]),
    ];
    for (const [f, len] of jobs) {
      const b = await get(f),
        q = seam(b, len);
      out.seams[f] = q;
      if (b.duration < lib.pre + len + 0.1) out.bad.push(f + ' is short: ' + b.duration);
      if (q[0] > 5) out.bad.push(f + ' clicks at the seam: ' + q[0]);
    }
    const own = new Set(Object.values(lib.sheets).flat());
    out.click = {};
    for (const [file, names] of [['fx', Object.keys(lib.fx).filter((n) => !own.has(n))], ...Object.entries(lib.sheets)]) {
      const s = await get(file),
        x = s.getChannelData(0),
        sr = s.sampleRate;
      let k = 0;
      for (let i = 0; i < sr * 0.2; i++) if (Math.abs(x[i]) > Math.abs(x[k])) k = i;
      out.click[file] = [+(k / sr).toFixed(4), +Math.abs(x[k]).toFixed(2)];
      const skew = k / sr - lib.click;
      for (const n of names)
        for (const [a, l] of lib.fx[n]) {
          let pk = 0;
          for (let i = Math.round((a + skew) * sr); i < (a + skew + l) * sr; i++) pk = Math.max(pk, Math.abs(x[i] || 0));
          if (pk < 0.02) out.bad.push(n + ' is silent ' + pk.toFixed(3));
          if (pk > 1.05) out.bad.push(n + ' clips ' + pk.toFixed(2));
        }
    }
    return JSON.stringify(out);
  `);
