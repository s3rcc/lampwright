// The panels over the game: nothing on the screen may lie on anything else, with friends or without, in the house and
// in a chamber, folded or not. Three stand-in friends are put in the list, two of them out of sight.
export default async (p) => {
  const T = process.env.TAG || 'now';
  const run = (s) => p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, { hud, chat, link, net } = g.online; ${s}`);
  const out = { bad: [] };
  const look = async (n) => {
    // twice, with a rest: arrows look at the page anew only now and then
    for (let i = 0; i < 2; i++) {
      await run(
        `document.querySelectorAll('.tag, .card, .big, .toast, .lvl').forEach((e) => e.classList.remove('on')); g.ui.tick(); g.friendsTick?.(); `,
      );
      await p.wait(480);
    }
    const l = await run(`
      const see = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      const S = '.depth, .where.on, .pn, .till, .ibtn, .bb, .vitals, .abil, .affs > span, .blaze, .prompt, .hints .pn, #net .ready, .acts button, .marks .far, .tag2, #touch .stick';
      const b = [...document.querySelectorAll(S)].filter(see).map((e) => { const r = e.getBoundingClientRect(); return { n: e.className || e.tagName, c: e.closest('.pn') === e, l: r.left, t: r.top, r: r.right, b: r.bottom, e }; }).filter((r) => r.r - r.l > 2 && r.b - r.t > 2);
      const bad = [];
      for (let i = 0; i < b.length; i++) for (let k = i + 1; k < b.length; k++) {
        const A = b[i], B = b[k];
        if (A.n === 'BUTTON' && B.n === 'BUTTON') continue; // round ones: only their corners meet
        if (A.e.contains(B.e) || B.e.contains(A.e)) continue;
        const w = Math.min(A.r, B.r) - Math.max(A.l, B.l), h = Math.min(A.b, B.b) - Math.max(A.t, B.t);
        if (w > 1.5 && h > 1.5) bad.push(A.n + ' x ' + B.n + ' ' + Math.round(w) + 'x' + Math.round(h));
      }
      // a badge is round: any line the page draws around it would be a square
      for (const A of b) if (A.e.matches('.marks .far')) { const s = getComputedStyle(A.e); if (s.boxShadow !== 'none' || s.borderTopWidth !== '0px' || s.outlineStyle !== 'none') bad.push('a box around ' + A.n); }
      for (const A of b) if (A.l < -1 || A.t < -1 || A.r > innerWidth + 1 || A.b > innerHeight + 1) bad.push(A.n + ' leaves the screen');
      return bad;`);
    if (l.length) out.bad.push(`${n}: ${l.join(', ')}`);
    await p.shot(`panels-${T}-${n}`);
  };
  await run(
    `while (g.ui.busy) g.ui.close(true); for (const k of ['wherry', 'hobb', 'selka', 'pip', 'elder']) ((G.save.folk ||= {})[k] ||= { n: 1 }).met = 1; g.hub();`,
  );
  await p.wait(1200);
  await run(`while (g.ui.busy) g.ui.close(true); g.hold(true); for (let i = 0; i < 60; i++) g.sim(1 / 60);
    const Q = g.quests; let n = 0; for (const k in Q.QUESTS) { if (n >= 4) break; try { Q.accept(k); n++; } catch {} }
    g.ui.hint('hub'); g.R.render(1 / 60);`);
  if (process.argv.includes('--mobile')) await run(`dispatchEvent(new Event('touchstart')); g.ui.tick();`);
  await look('hub-solo');
  const friends = `
    Object.defineProperty(link, 'on', { get: () => true, configurable: true });
    const P = G.player;
    [['a', 'Marigold the Late', 0xffc65a, 1.5, 1.5, 80], ['b', 'Oswin', 0x7ad0ff, -30, 4, 30], ['c', 'Thistle', 0x9be36a, -14, -14, 0]].forEach(([id, name, c, x, z, hp]) =>
      net.friends.set(id, { id, name, peer: {}, asp: { c }, hp, maxHp: 100, dead: !hp, seen: true, place: G.mode === 'run' ? 1 : 0, hid: 'tove', kills: 128, downs: 12, assists: 104, dealt: 128400, streak: 27, ails: 7, raised: 0.4, x: P.x + x, z: P.z + z, vy: 0 }));
    window.__n0 ??= (chat.add('Oswin', 'I found the lamp by the stairs'), chat.add('Thistle', 'wait for me'), 1);
    g.friendsTick = hud.tick; hud.tick();`;
  await run(friends);
  await look('hub-friends');
  out.fold = await run(`
    const h = [...document.querySelectorAll('.pn:not([hidden]) .pn-h')], was = h.map((e) => e.getAttribute('aria-expanded'));
    h.forEach((e) => e.click());
    return [was, h.map((e) => e.getAttribute('aria-expanded')), JSON.stringify(G.settings.folds), JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => /lamp/.test(k) && !/bak/.test(k))) || '{}').settings?.folds];`);
  await look('hub-turned');
  await run(`document.querySelectorAll('.pn-h').forEach((e) => e.click()); Object.defineProperty(link, 'on', { get: () => false, configurable: true });
    g.friendsTick(); net.friends.clear();
    g.start(); for (let i = 0; i < 60; i++) g.sim(1 / 60); g.seed(4); g.room(0, 3, 'combat'); for (let i = 0; i < 120; i++) g.sim(1 / 60); g.ui.hint('run'); G.quiet = 1;
    g.R.render(1 / 60);`);
  await run(friends);
  await look('run-friends');
  // on a phone only one list is open at a time: look at the cards too
  await run(
    `const h = document.querySelector('.pn.mates .pn-h'); if (h.getAttribute('aria-expanded') === 'false') h.click();`,
  );
  await look('run-party');
  // below, the list of errands opens for a moment when one of them moves, and is gone again by itself
  out.brief = await run(`
    const e = document.querySelector('.pn.track'), see = () => !e.hidden && !e.classList.contains('folded');
    const l = [see()];
    Object.values(G.save.quests.on)[1].n = 1;
    g.ui.tick();
    l.push(see());
    return l;`);
  await look('run-errand');
  await p.wait(2400);
  out.brief.push(await run(`return document.querySelector('.pn.track').hidden`));
  return out;
};
