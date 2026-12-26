// The windows in which a hero grows during a run (screens/growth.js), for every hero and with the longest words each has: no word
// may leave its card, nor stand on another. Also: the first click counts once, and only a window that is
// still open gives anything.
// node tests/cdp.mjs tests/growthfit.mjs --size 1280x720 --url "http://localhost:5199/?debug"      [--mobile] in both directions
// HEROES=maren,bram limits it
export default async (p) => {
  const run = (s) => p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, u = g.ui, s = G.save; ${s}`);
  const out = { bad: [], seen: 0 };
  await p.wait(400);
  // SPOIL=1 makes every word larger, to see that this test can fail
  if (process.env.SPOIL)
    await p.eval(
      `document.head.insertAdjacentHTML('beforeend', '<style>.stage .tarot .d { font-size: 34px !important }</style>')`,
    );
  // the page is told to hold still only when the game ticks, so say it here as well: words are measured where they come to rest
  await run(`G.settings.reduced = true; document.body.classList.add('calm'); s.runs = 9; g.hold(true); u.guard = 0; window.shut = () => { while (u.busy) u.close(true); };
    window.fit = () => {
      const m = [...document.querySelectorAll('#modals .modal:not(.out)')].at(-1), st = m.querySelector('.stage'), bad = [];
      const box = (e) => e.getBoundingClientRect(), R = box(st), words = '.nm, .d, .rk1, h2, header p, .vow1, .mile';
      const l = [...st.querySelectorAll('.hand')][0], rolls = l.scrollHeight > l.clientHeight + 1 && getComputedStyle(l).overflowY === 'auto';
      const say = (e) => (e.textContent || e.className).slice(0, 28);
      for (const e of st.querySelectorAll(words)) {
        const r = box(e), o = e.closest('.tarot'), q = o ? box(o) : R;
        if (!r.width || (rolls && !o)) continue;
        if (r.left < q.left - 1 || r.right > q.right + 1 || r.top < q.top - 1 || r.bottom > q.bottom + 1) bad.push(say(e) + ' leaves its ' + (o ? o.className : 'stage'));
        if (!rolls && (r.bottom > R.bottom + 1 || r.right > R.right + 1)) bad.push(say(e) + ' leaves the stage');
      }
      const cross = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
      const top = [...st.querySelectorAll('header :is(h2, p, .vow1, .mile)')], all = [...st.querySelectorAll('.tarot')];
      for (const o of all) for (const h of top) if (cross(box(o), box(h))) bad.push(say(h) + ' stands on ' + o.className);
      for (let i = 1; i < all.length; i++) if (cross(box(all[i - 1]), box(all[i]))) bad.push('two choices lie on each other');
      return bad;
    };`);
  const ids = process.env.HEROES?.split(',') || (await run(`return Object.keys(g.HEROES || {})`));
  if (!ids.length) ids.push('maren', 'sorrel', 'bram', 'ilse', 'odo', 'tove', 'nerys', 'morrow', 'ligeia');
  for (const id of ids) {
    await run(
      `shut(); if (!s.awake.includes('${id}')) s.awake.push('${id}'); s.hero = '${id}'; g.seed(5); g.start(); for (let i = 0; i < 40; i++) g.sim(1 / 60);`,
    );
    const l = await run(`
      const P = G.player, H = P.hero, bad = [], rest = () => new Promise((r) => setTimeout(r, 90)), size = (o) => (o.d || '').length;
      if (P.hid !== '${id}') return ['${id} did not come'];
      let n = 0;
      const look = async (name, open) => { shut(); open(); await rest(); n++; for (const b of fit()) bad.push('${id} ' + name + ': ' + b); };
      const T = P.moves.techs.slice().sort((a, b) => size(b) - size(a));
      for (let i = 0; i < T.length; i += 3) await look('forge', () => u.temper(H, T.slice(i, i + 3), () => {}));
      await look('chapel', () => u.paths(3, H, () => {}));
      for (const [k, C] of Object.entries(H.callings)) {
        P.path = k;
        const S = Object.keys(C.steps).sort((a, b) => size(C.steps[b]) - size(C.steps[a]));
        const own = S.filter((q) => !C.steps[q].cap), other = Object.entries(H.callings).find(([q]) => q !== k)[1].steps;
        await look('book', () => u.steps(6, k, [own[0], own[1], Object.keys(other).filter((q) => !other[q].cap).sort((a, b) => size(other[b]) - size(other[a]))[0]], () => {}));
        await look('last page', () => u.steps(12, k, S.filter((q) => C.steps[q].cap), () => {}));
      }
      shut();
      return [n, ...bad];`);
    out.seen += +l.shift() || 0;
    out.bad.push(...l);
  }
  // every Kindling that can be raised, three at a time
  const sky = await run(`
    const bad = [], K = Object.keys(g.BOONS).filter((k) => !g.BOONS[k].duo && !g.BOONS[k].leg), t = [];
    for (let i = 0; i < K.length; i += 3) {
      shut(); u.dust(K.slice(i, i + 3).map((id, n) => ({ id, rar: n, lvl: n * 2 + 1 })), () => {});
      await new Promise((r) => setTimeout(r, 40));
      t.push(1); for (const b of fit()) bad.push('sky: ' + b);
    }
    shut(); return [t.length, ...new Set(bad)];`);
  out.seen += sky.shift();
  out.bad.push(...sky);
  // the strike: one click, one gift; and none from a window that was shut in the meantime
  out.bad.push(
    ...(await run(`
      G.settings.reduced = false; document.body.classList.remove('calm'); const bad = [], P = G.player, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const T = P.moves.techs.slice(0, 3), b = () => [...document.querySelectorAll('#modals .modal:not(.out) .tarot')];
      let got = [];
      u.temper(P.hero, T, (t) => got.push(t.id)); await wait(60);
      b()[1].click(); b()[2].click(); b()[1].click(); await wait(600);
      if (got.join() !== T[1].id || u.busy) bad.push('clicked three times, got ' + got.join());
      got = []; u.temper(P.hero, T, (t) => got.push(t.id)); await wait(60);
      b()[0].click(); u.close(true); await wait(600);
      if (got.length) bad.push('a window that was gone gave something');
      return bad;`)),
  );
  return out;
};
