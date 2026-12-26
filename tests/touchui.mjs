// The interface under real fingers: no window can be dragged off its place, nothing lies over a border, a tap on the emote
// wheel makes a sign and never a blow, and the chat keeps to the right.
//   node tests/cdp.mjs tests/touchui.mjs --size 390x844 --mobile --url http://localhost:5210/?debug     also 844x390
export default async (p) => {
  const out = {};
  const bad = [];
  const check = (what, ok, more) => {
    out[what] = ok ? 'ok' : `BAD ${JSON.stringify(more ?? '')}`;
    if (!ok) bad.push(what);
  };
  const run = (s) =>
    p.eval(
      `const g = __THREE_GAME_TEST_HOOKS__, G = g.G, u = g.ui, P = G.player, $ = (q) => document.querySelector(q); ${s}`,
    );
  /** tells whether the page was left free to follow the finger, though nothing under it scrolls. Safari then drags it */
  const drag = async (x, y, dx, dy) => {
    await run(`window.loose = false; window.eye ||= (addEventListener('touchmove', (e) => {
        if (e.defaultPrevented || !e.cancelable) return; // the second: a list is gliding, and takes the finger itself
        for (let q = e.target; q && q !== document.documentElement; q = q.parentElement) {
          const s = getComputedStyle(q);
          if (q.scrollHeight > q.clientHeight + 1 && /auto|scroll/.test(s.overflowY) && !q.matches('.modal')) return;
          if (q.matches('input')) return;
        }
        loose = e.target.nodeName + '.' + (e.target.className?.baseVal ?? e.target.className);
      }));`);
    await p.touch('touchStart', [{ x, y }]);
    for (let i = 1; i <= 6; i++) await p.touch('touchMove', [{ x: x + (dx * i) / 6, y: y + (dy * i) / 6 }]);
    await p.touch('touchEnd', []);
    await p.wait(60);
    return run('return loose');
  };
  const tap = async (x, y) => {
    await p.touch('touchStart', [{ x, y }]);
    await p.wait(40);
    await p.touch('touchEnd', []);
    await p.wait(120);
  };
  // Safari sends its mouse events after a touch even when the pointer event was refused: be as strict as it is
  await p.eval(`PointerEvent.prototype.preventDefault = function () {};`);
  await run(`while (u.busy) u.close(true); u.guard = 0; G.settings.reduced = true; G.save.ash = 900; g.hub();`);
  await p.wait(1500);
  await tap(p.W / 2, p.H * 0.4); // the first touch tells the game that there are fingers

  // ------------------------------------------------------------ windows stay where they are
  const WINDOWS = {
    heroes: `u.armoury()`,
    orrery: `u.cards()`,
    mastery: `u.novas()`,
    ledger: `u.ledger()`,
    errands: `u.errands()`,
    night: `u.descend(() => {}, 1)`,
    altar: `u.vows()`,
    vigil: `u.vigil(() => {}, 1)`,
    voyage: `u.voyage(() => {}, 1)`,
    spire: `u.climb(() => {}, 1)`,
    settings: `u.settings()`,
    controls: `u.controls()`,
    emotes: `u.emotes()`,
    pause: `u.pause()`,
    end: `u.summary({ time: 754, rooms: 9, kills: 57, dmg: 31250, taken: 412, gold: 210, ash: 96, shards: 1, realm: 'The Brass Necropolis', room: 1, diff: 'hard', by: 'Sporecap' }, () => {})`,
    online: `u.online('room')`,
    kindlings: `u.boons('ember', [{ id: 'em_a', rar: 1, lvl: 1 }, { id: 'em_s', rar: 2, lvl: 1 }, { id: 'em_c', rar: 0, lvl: 1 }], () => {}, () => null)`,
    technique: `u.temper(P.hero, P.hero.techs.slice(0, 3), () => {})`,
    calling: `u.paths(3, P.hero, () => {})`,
    step: `const k = Object.keys(P.hero.callings)[0]; u.steps(6, k, Object.keys(P.hero.callings[k].steps).slice(0, 3), () => {})`,
    stardust: `u.dust([{ id: 'em_a', rar: 1, lvl: 1 }, { id: 'em_s', rar: 2, lvl: 1 }], () => {})`,
  };
  // every box that is not meant to scroll, and the page itself
  const places = `
    const m = $('#modals .modal:last-child');
    const l = [document.scrollingElement, document.body, $('#ui'), m, ...m.children].filter(Boolean);
    return JSON.stringify(l.map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height, e.scrollLeft, e.scrollTop].map(Math.round); })
      .concat([[visualViewport.offsetLeft, visualViewport.offsetTop, visualViewport.scale]]));`;
  const wide = `
    const m = $('#modals .modal:last-child'), l = [];
    // what stands in a list that goes sideways may wait beyond the edge; the list itself may not
    const row = (e) => { const q = e.parentElement?.closest('.scroll'); return q && q.scrollWidth > q.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(q).overflowX) && q.getBoundingClientRect().right <= innerWidth + 1; };
    for (const e of m.querySelectorAll('button, input, label, .set, .seg, output, h2, h3, p, .panel, .body')) {
      if (!e.checkVisibility({ visibilityProperty: true })) continue;
      if (row(e)) continue;
      const r = e.getBoundingClientRect();
      const box = e.closest('.set, .panel') === e ? null : e.closest('.set, .panel')?.getBoundingClientRect();
      if (r.width && (r.right > innerWidth + 1 || r.left < -1)) l.push('off the screen: ' + (e.className || e.nodeName) + ' ' + Math.round(r.right));
      if (r.width && box && r.right > box.right + 1) l.push('over its border: ' + (e.className || e.nodeName) + ' ' + e.textContent.trim().slice(0, 20));
    }
    return [...new Set(l)].slice(0, 6);`;
  for (const [name, open] of Object.entries(WINDOWS)) {
    await run(`while (u.busy) u.close(true)`);
    await p.wait(180);
    await run(open);
    await p.wait(260);
    await run(`document.getAnimations().forEach((a) => a.effect.getTiming().iterations !== Infinity && a.finish())`);
    const was = await run(places);
    const [w, h] = [p.W, p.H];
    let moved = null;
    for (const [x, y, dx, dy] of [
      [w * 0.5, h * 0.7, 0, -h * 0.5],
      [w * 0.5, h * 0.3, 0, h * 0.5],
      [w * 0.8, h * 0.5, -w * 0.6, 0],
      [w * 0.12, h * 0.05, w * 0.1, h * 0.6],
    ]) {
      const loose = await drag(x, y, dx, dy);
      if (loose) moved ||= `the page may follow a finger on ${loose}`;
      const now = await run(`if (!u.busy) return 'closed'; ${places}`);
      if (now !== was) moved ||= [was, now];
    }
    check(`${name}: stays`, !moved, moved);
    const l = await run(`if (!u.busy) { ${open} } ${wide}`);
    check(`${name}: inside`, !l.length, l);
  }
  // a button that asks once more says something longer: it must not grow over the border of its row
  await run(`while (u.busy) u.close(true); u.settings()`);
  await p.wait(300);
  for (const a of ['in', 'wipe', 'defaults']) await run(`$('.modal:last-child [data-a=${a}]')?.click()`);
  const grown = await run(wide);
  check('settings: inside when a button asks again', !grown.length, grown);
  // what is too long can still be read
  await run(`while (u.busy) u.close(true)`);
  await p.wait(180);
  await run(`u.vows()`);
  await p.wait(300);
  await drag(p.W * 0.72, p.H * 0.7, 0, -p.H * 0.4);
  check(
    'a long list still scrolls',
    await run(`return [...document.querySelectorAll('.modal:last-child .scroll')].some((e) => e.scrollTop > 20)`),
  );

  if (p.H > p.W) {
    await run(`while (u.busy) u.close(true)`);
    await p.wait(180);
    await run(`u.armoury()`);
    await p.wait(300);
    const y = await run(`const r = $('.cast6').getBoundingClientRect(); return r.y + r.height / 2`);
    const at = `return $('.cast6').scrollLeft`;
    const was = await run(at);
    await drag(p.W * 0.8, y, -p.W * 0.6, 0);
    const left = await run(at);
    await drag(p.W * 0.2, y, p.W * 0.7, 0);
    const back = await run(at);
    check('the row of heroes goes sideways under a finger', left > was + 20 && back < left - 20, [was, left, back]);
  }

  // ------------------------------------------------------------ emotes
  await run(`while (u.busy) u.close(true)`);
  await p.wait(200);
  const middle = (q) =>
    run(
      `const r = document.querySelector('${q}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]`,
    );
  await run(`window.done = []; const e = u.takeSign; u.takeSign = function () { e.call(this); done.push('sign'); };
    let was = null; setInterval(() => { if (P.act && P.act !== was) done.push('blow'); was = P.act; }, 8);`);
  await tap(...(await middle('#hud .emo0')));
  check('a tap opens the wheel', await run(`return u.wheelOpen`));
  await p.wait(300);
  await tap(...(await middle('#wheel .sign:nth-child(3)')));
  await p.wait(500);
  const did = await run(`return [done.splice(0), P.emote?.id, u.wheelOpen]`);
  check('a tap on a sign makes it', did[0].join() === 'sign' && did[1] === 'cheer' && !did[2], did);
  await tap(...(await middle('#hud .emo0')));
  await tap(...(await middle('#wheel .sign:nth-child(2)')));
  await p.wait(300);
  const face = await run(`return [done.splice(0), P.emoji?.id]`);
  check('a tap on a face shows it', face[0].join() === 'sign' && face[1] === 'grin', face);
  await tap(...(await middle('#hud .emo0')));
  const [mx, my] = await middle('#wheel .dial');
  await p.touch('touchStart', [{ x: mx, y: my }]);
  const to = await middle('#wheel .sign:nth-child(1)');
  for (let i = 1; i <= 5; i++)
    await p.touch('touchMove', [{ x: mx + ((to[0] - mx) * i) / 5, y: my + ((to[1] - my) * i) / 5 }]);
  await p.touch('touchEnd', []);
  await p.wait(300);
  const slid = await run(`return [done.splice(0), P.emote?.id]`);
  check('a sliding finger still reaches one', slid.join() === 'sign,wave', slid);
  await tap(...(await middle('.acts [data-t=attack]')));
  await p.wait(200);
  const hit = await run(`return done.splice(0)`);
  check('the attack button still strikes', hit.join() === 'blow', hit);

  // ------------------------------------------------------------ the chat, with friends who are stand-ins
  const chat = await run(`g.hold(true); const { hud, chat, link, net } = g.online;
    Object.defineProperty(link, 'on', { get: () => true, configurable: true });
    net.friends.set('a', { id: 'a', name: 'Oswin', peer: {}, asp: { c: 0xffc65a }, hp: 80, maxHp: 100, seen: true, place: 1, hid: 'tove',
      kills: 0, downs: 0, assists: 0, dealt: 0, streak: 0, ails: 0, raised: 0, x: P.x + 2, z: P.z + 3, vy: 0 });
    chat.add('Oswin', 'I found the lamp by the stairs'); u.tick(); hud.tick();
    const at = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
    const l = { chat: at($('.pn.chat')), talk: at($('[data-n=talk]')), mic: at($('[data-n=mic]')), pause: at($('[data-a=pause]')), W: innerWidth, H: innerHeight };
    l.thumbs = [...document.querySelectorAll('.acts button')].filter((e) => e.checkVisibility({ opacityProperty: true })).map(at);
    return l;`);
  const apart = (a, b) => a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];
  check('the chat stands on the right', chat.chat[0] >= chat.W / 2 && chat.chat[2] <= chat.W, chat);
  check(
    'its buttons are a finger wide and no more',
    [chat.talk, chat.mic].every((r) => r[2] - r[0] >= 40 && r[2] - r[0] <= 52 && r[3] - r[1] <= 52),
    chat,
  );
  check(
    'it lies on no other button',
    [chat.pause, ...chat.thumbs].every((r) => apart(chat.talk, r) && apart(chat.mic, r)),
    chat,
  );
  await p.shot('touch-chat');

  out.bad = bad;
  return out;
};
