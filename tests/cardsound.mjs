// The choosing screens by ear, in figures: a chamber is won with a Calling and a lesson owed, then its chest is opened. For every
// window: what played, how loud the effects were, how far each card's sound is from that card's turn. LAG=250 stops
// the page for that many ms as each window opens, as a slow computer does.
// EDGE=1 instead tries a window closed at once, cards dealt again, a hand on the cards and reduced motion.
// REC=file.raw also keeps what the effects bus played (mono, 16 bit) with the times of the windows in file.raw.json.
// node tests/cdp.mjs tests/cardsound.mjs --url "http://localhost:5199/?debug" --size 1280x720
import { writeFileSync } from 'node:fs';

export default async (p) => {
  await p.send('Runtime.evaluate', {
    expression: `window.A = __THREE_GAME_TEST_HOOKS__.audio; A.start()`,
    awaitPromise: true,
    userGesture: true,
  });
  const run = (s) => p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input; ${s}`);
  await run(`
    const a = g.audio, ctx = a.master.context, lag = ${+process.env.LAG || 0};
    Object.assign(G.settings, { master: 0.8, music: 0, sfx: 0.8 });
    a.volumes();
    if (ctx.state !== 'running') await ctx.resume();
    // the loudest 200 ms of the effects bus, measured on every sample
    const tap = ctx.createScriptProcessor(1024, 1, 1), nil = ctx.createGain();
    nil.gain.value = 0;
    a.sfxBus.connect(tap);
    tap.connect(nil).connect(ctx.destination);
    window.L = { pow: [], plays: [], turns: [], at: performance.now(), out: {}, rec: ${process.env.REC ? '[]' : 'null'}, cut: {} };
    tap.onaudioprocess = (e) => {
      const x = e.inputBuffer.getChannelData(0);
      let s = 0;
      for (const v of x) s += v * v;
      L.pow.push(s / x.length);
      if (L.rec) L.rec.push(x.slice());
    };
    const play = a.play;
    a.play = function (n, o) {
      L.plays.push([n, performance.now(), !!G.ui.busy]);
      return play.call(this, n, o);
    };
    // the frame in which each card is first drawn moving
    const seen = new WeakSet();
    const look = () => {
      for (const e of document.querySelectorAll('#modals .hand > .tarot')) {
        const q = seen.has(e) ? null : e.getAnimations().find((q) => q.animationName === 'turn');
        if (!q || q.currentTime === null || q.currentTime < q.effect.getTiming().delay) continue;
        seen.add(e);
        L.turns.push(performance.now());
      }
      requestAnimationFrame(look);
    };
    look();
    const open = G.ui.open;
    G.ui.open = function (...q) {
      if (q[0].includes('tarot')) note('before ' + (window.next || 'spark'));
      const r = open.apply(this, q);
      if (lag) for (const t = performance.now(); performance.now() - t < lag; );
      return r;
    };
    window.note = (name) => {
      if (L.rec) L.cut[name] = (L.rec.length * 1024) / ctx.sampleRate;
      const w = Math.round((0.2 * ctx.sampleRate) / 1024);
      let top = 0;
      for (let i = 0; i + w <= L.pow.length; i++) top = Math.max(top, L.pow.slice(i, i + w).reduce((m, v) => m + v, 0) / w);
      const all = L.pow.reduce((m, v) => m + v, 0) / (L.pow.length || 1);
      const db = (v) => +(10 * Math.log10(v + 1e-12)).toFixed(1);
      L.out[name] = { loudest: db(top), mean: db(all), plays: L.plays.map(([n, t]) => n + '@' + Math.round(t - L.at)) };
      if (L.turns.length) {
        const s = L.plays.filter((q) => ['card', 'boon', 'ready', 'nova'].includes(q[0]));
        L.out[name].cardAt = L.turns.map((t) => Math.round(t - L.at));
        L.out[name].off = L.turns.map((t) => Math.round(Math.min(...s.map((q) => Math.abs(q[1] - t)))));
      }
      L.pow = [];
      L.plays = [];
      L.turns = [];
      L.at = performance.now();
    };
    while (g.ui.busy) g.ui.close(true);
    g.hold(true);
    G.mode = 'hub';
    g.start();
    for (let i = 0; i < 60; i++) g.sim(1 / 60);
    g.seed(4);
    g.room(0, 2, 'combat');
    for (let i = 0; i < 40; i++) g.sim(1 / 60);
  `);
  if (process.env.EDGE)
    return run(`
      const w = (ms) => new Promise((r) => setTimeout(r, ms)), bad = [];
      const got = (n) => L.plays.filter((q) => q[0] === n).length;
      const deal = () => { L.plays = []; g.G.run.rerolls = 3; g.ui.boons('ember', ['em_a', 'em_s', 'em_c'].map((id) => ({ id, rar: 1, lvl: 1 })), () => {}, () => (g.G.run.rerolls--, ['em_1', 'em_2', 'em_d'].map((id) => ({ id, rar: 1, lvl: 1 })))); };
      const ok = (c, t) => c || bad.push(t + ': ' + L.plays.map((q) => q[0]).join());
      note('start');
      deal(); await w(40); g.ui.close(true); await w(900);
      ok(!got('card'), 'cards are heard after the window is gone');
      deal(); await w(900);
      ok(got('card') === 3 && got('deal') === 1, 'a hand of three');
      ok(!got('cardUp'), 'nobody touched a card');
      L.plays = []; document.querySelector('#modals .modal:not(.out) [data-a=re]').click(); await w(900);
      ok(got('card') === 3 && got('deal') === 1, 'dealt again');
      L.plays = []; const c = document.querySelectorAll('#modals .modal:not(.out) .tarot');
      for (const e of c) { e.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' })); await w(120); }
      ok(got('cardUp') === 3 && !got('ui'), 'a hand over the cards');
      g.ui.close(true); document.body.classList.add('calm'); deal(); await w(900);
      ok(!got('card') && got('deal') === 1, 'reduced motion');
      document.body.classList.remove('calm'); g.ui.close(true);
      return { bad };`);
  await run(`
    G.player.inv = 1e9;
    let n = 0;
    while (G.run.state !== 'clear' && !G.interactables.some((i) => i.gift) && !g.ui.busy && n < 1800) {
      G.run.owed = [3, 6];
      g.sim(1 / 60);
      n++;
      for (const e of G.enemies) if (!e.dead && n % 20 === 0) g.hit(e, 1e6, 'attack', {});
    }
    await new Promise((r) => setTimeout(r, 1800));
    note('before');
    g.hold(false);
  `);
  const until = (c) =>
    run(
      `for (let i = 0; i < 90; i++) { if (${c}) return true; await new Promise((r) => setTimeout(r, 40)); } return false;`,
    );
  const screen = async (name) => {
    // the browser needs a real gesture only once; from here on clicks are scripted
    if (!(await until(`document.querySelector('#modals .modal:not(.out) .hand > .tarot')`))) return false;
    await p.wait(1900);
    await run(`note('${name}'); window.next = '${{ calling: 'lesson', lesson: 'third', third: 'fourth' }[name] || 'gift'}';
      document.querySelector('#modals .modal:not(.out) .hand > .tarot').click()`);
    return true;
  };
  // what the kills earned may owe a third window
  for (const n of ['calling', 'lesson', 'third', 'fourth']) {
    await until(
      `document.querySelector('#modals .modal:not(.out) .hand > .tarot') || G.interactables.some((i) => i.gift)`,
    );
    if (await run(`return G.interactables.some((i) => i.gift)`)) break;
    await screen(n);
    await p.wait(450); // what is chosen is struck before its window goes
  }
  const chest = await until(`G.interactables.some((i) => i.gift)`);
  if (chest) {
    await p.wait(900);
    await run(`const it = G.interactables.find((i) => i.gift); G.player.x = it.x + 1; G.player.z = it.z + 1; await new Promise((r) => setTimeout(r, 300));
      note('chest lands'); I.down('interact'); await new Promise((r) => setTimeout(r, 60)); I.up('interact');`);
    await screen('gift');
    await p.wait(1500);
    await run(`note('gift taken')`);
  }
  if (process.env.REC) {
    // from the first window on, 16 bit, a piece at a time
    const l =
      await run(`const n = L.rec.length * 1024, b = new Int16Array(n); L.rec.forEach((x, i) => x.forEach((v, k) => (b[i * 1024 + k] = Math.max(-1, Math.min(1, v)) * 32767)));
      L.bytes = new Uint8Array(b.buffer, Math.floor((L.cut['before calling'] || 0) * g.audio.master.context.sampleRate) * 2);
      L.rec = null;
      return { rate: g.audio.master.context.sampleRate, cut: L.cut, size: L.bytes.length };`);
    const b = [];
    for (let i = 0; i < l.size; i += 240000)
      b.push(
        Buffer.from(
          await run(
            `let s = ''; const u = L.bytes.subarray(${i}, ${i + 240000}); for (let k = 0; k < u.length; k += 8000) s += String.fromCharCode(...u.subarray(k, k + 8000)); return btoa(s);`,
          ),
          'base64',
        ),
      );
    writeFileSync(process.env.REC, Buffer.concat(b));
    writeFileSync(process.env.REC + '.json', JSON.stringify(l));
  }
  return { chest, ...(await run(`return L.out`)) };
};
