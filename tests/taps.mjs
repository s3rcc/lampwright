// A finger is not a mouse: it rolls a little, it stays a while, and it comes straight after a drag. Every button of every
// window has to answer its first tap all the same.
//   node tests/cdp.mjs tests/taps.mjs --size 844x390 --mobile --url http://localhost:5210/?debug     also 390x844
//   ONLY=settings,heroes limits it; fingers: sliders, lists and drags. IPHONE=1 plays Safari's part
export default async (p) => {
  const out = {};
  const bad = [];
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const run = (s) =>
    p.eval(
      `const g = __THREE_GAME_TEST_HOOKS__, G = g.G, u = g.ui, $ = (q) => document.querySelector(q), top = () => [...document.querySelectorAll('#modals .modal:not(.out)')].at(-1); ${s}`,
    );
  await run(`while (u.busy) u.close(true); u.guard = 0; G.settings.reduced = true; G.save.ash = 900; g.hub();`);
  await p.wait(1200);
  // An iPhone tells the page of every small slip, which Chrome keeps to itself, and makes no click of a touch whose
  // movement the page has refused, nor of the next one. IPHONE=1 plays that part with events of our own
  await run(`window.got = []; let refused = false;
    window.iphone = (x, y, dx, dy) => {
      const t = document.elementFromPoint(x, y);
      const send = (type, X, Y) => {
        const one = new Touch({ identifier: 7, target: t, clientX: X, clientY: Y });
        const l = type === 'touchend' ? [] : [one];
        return t.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, composed: true, touches: l, targetTouches: l, changedTouches: [one] }));
      };
      const before = refused;
      send('touchstart', x, y);
      refused = !!(dx || dy) && !send('touchmove', x + dx, y + dy);
      if (send('touchend', x + dx, y + dy) && !refused && !before) t.click();
    };
    $('#ui').addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (!b?.closest('.modal')) return; got.push(b); e.stopImmediatePropagation(); }, true);`);
  /** roll: how far the finger slips while it is down, px */
  const tap = async (x, y, [dx, dy, stay = 30]) => {
    if (process.env.IPHONE) return run(`iphone(${x}, ${y}, ${dx}, ${dy})`);
    await p.touch('touchStart', [{ x, y }]);
    for (const k of [0.4, 1]) if (dx || dy) await p.touch('touchMove', [{ x: x + dx * k, y: y + dy * k }]);
    await p.wait(stay);
    await p.touch('touchEnd', []);
    await p.wait(Math.hypot(dx, dy) > 10 ? 110 : 25); // the browser may first have its say
  };
  await tap(p.W / 2, 4, [0, 0]);
  const WINDOWS = {
    settings: `u.settings()`,
    'settings-audio': `u.settings('audio')`,
    'settings-display': `u.settings('display')`,
    'settings-gameplay': `u.settings('gameplay')`,
    'settings-controls': `u.settings('controls')`,
    controls: `u.controls()`,
    emotes: `u.emotes()`,
    pause: `u.pause()`,
    heroes: `u.armoury()`,
    orrery: `u.cards()`,
    mastery: `u.novas()`,
    ledger: `u.ledger()`,
    errands: `u.errands()`,
    night: `u.descend(() => {}, 1)`,
    altar: `u.vows()`,
    spire: `u.climb(() => {}, 1)`,
    online: `u.online('room')`,
  };
  const HOW = {
    still: [0, 0],
    'rolls a little': [4, 3],
    'rolls sideways': [18, 2],
    'rolls down': [2, 18],
    'stays long': [1, 0, 750],
  };
  for (const [name, open] of Object.entries(WINDOWS)) {
    if (only && !only.includes(name)) continue;
    await run(`while (u.busy) u.close(true); ${open}`);
    // a window that is still opening is not measured
    await p.wait(250);
    await run(
      `await Promise.all(document.getAnimations().filter((a) => a.effect.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0)))`,
    );
    await p.wait(200);
    const n = await run(
      `window.all = [...top().querySelectorAll('button:not([disabled])')].filter((b) => b.checkVisibility({ visibilityProperty: true })); return all.length`,
    );
    const lost = {};
    let tried = 0;
    // enough to meet every kind of button: a long list is not pressed to its end
    const step = Math.max(1, Math.ceil(n / 9));
    for (let i = 0; i < n; i += step) {
      // a list that glides is only stopped by a finger: let it come to rest
      const gone = await run(
        `const l = [...top().querySelectorAll('*')].filter((e) => !e.matches('.run, .runy')), at = () => l.map((e) => e.scrollTop + e.scrollLeft).join(), was = at(); all[${i}].scrollIntoView({ block: 'nearest', inline: 'nearest' }); return was !== at()`,
      );
      if (gone) await p.wait(130);
      const at = await run(`const b = all[${i}]; const r = b.getBoundingClientRect();
        const x = r.x + r.width / 2, y = r.y + r.height / 2; return b.contains(document.elementFromPoint(x, y)) ? [x, y, b.dataset.a + ':' + (b.dataset.v || b.textContent.trim().slice(0, 12))] : ['covered', b.dataset.a + ':' + (b.dataset.v || '')]`);
      if (at[0] === 'covered') {
        (lost.covered ||= []).push(at[1]);
        continue;
      }
      for (const [how, d] of Object.entries(HOW)) {
        if (d[2] && i) continue; // once in each window is enough
        await run(`got.length = 0`);
        await tap(at[0], at[1], d);
        tried++;
        const hits = await run(`return got.filter((b) => b === all[${i}]).length + (got.length > 1 ? 10 : 0)`);
        // a finger that has moved the list meant the list
        const y = await run(`const r = all[${i}].getBoundingClientRect(); return r.y + r.height / 2`);
        if (Math.abs(y - at[1]) > 6) {
          if (hits) (lost[`${how}, moved the list`] ||= []).push(at[2]);
          await run(`all[${i}].scrollIntoView({ block: 'nearest', inline: 'nearest' })`);
          await p.wait(130);
          at[1] = await run(`const r = all[${i}].getBoundingClientRect(); return r.y + r.height / 2`);
        } else if (hits !== 1) (lost[how] ||= []).push(`${at[2]}${hits ? ' twice' : ''}`);
      }
    }
    const faults = Object.entries(lost).map(([k, l]) => `${k} ${l.length}: ${l.slice(0, 5).join(', ')}`);
    out[name] = faults.length ? [`of ${tried}`, ...faults] : `ok ${tried}`;
    if (faults.length) bad.push(name);
  }
  // a slider answers where it is pressed, a tap right after a drag counts, and a list that is moved presses nothing
  if (!only || only.includes('fingers')) {
    const check = (what, ok, more) => {
      out[what] = ok ? 'ok' : `BAD ${JSON.stringify(more)}`;
      if (!ok) bad.push(what);
    };
    await run(`while (u.busy) u.close(true); u.settings()`);
    await p.wait(350);
    const r = await run(
      `const r = top().querySelector('[data-k=music]').getBoundingClientRect(); return [r.x, r.y + r.height / 2, r.width]`,
    );
    await tap(r[0] + r[2] * 0.2, r[1], [0, 0]);
    const low = await run(`return G.settings.music`);
    await tap(r[0] + r[2] * 0.8, r[1], [0, 0]);
    const high = await run(`return G.settings.music`);
    check('a slider goes where it is pressed', low < 0.3 && high > 0.7, [low, high]);
    await run(`got.length = 0`);
    const swipe = async (from, to) => {
      await p.touch('touchStart', [from]);
      for (let i = 1; i <= 8; i++) {
        await p.touch('touchMove', [{ x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }]);
        await p.wait(16);
      }
      await p.touch('touchEnd', []);
    };
    const b = await run(
      `const r = top().querySelector('.set button, button.set').getBoundingClientRect(); return { x: r.x + r.width / 2, y: Math.min(innerHeight - 90, r.y + r.height / 2) }`,
    );
    await swipe(b, { x: b.x, y: b.y - 120 });
    await p.wait(700);
    const list = await run(`return [got.length, top().querySelector('.setp').scrollTop]`);
    check('a list that is moved presses nothing', !list[0] && list[1] > 40, list);
    const at = await run(
      `const r = top().querySelector('.foot [data-a=close]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]`,
    );
    await swipe({ x: at[0], y: at[1] }, { x: at[0] - 90, y: at[1] });
    await tap(...at, [6, 4]);
    check('a tap right after a drag', (await run(`return got.map((b) => b.dataset.a).join()`)) === 'close');
  }
  out.bad = bad;
  return out;
};
