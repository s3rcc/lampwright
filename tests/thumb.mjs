// A finger on a phone: every button of the chat and every head of a list answers wherever it is touched, and the stick
// keeps out of it but still works beside it. Friends are stand-ins, nothing is sent and no microphone is asked for.
//   node tests/cdp.mjs tests/thumb.mjs --mobile --size 844x390 --url "http://localhost:5199/?debug"
export default async (p) => {
  const T = process.env.TAG || 'now';
  const run = (s) =>
    p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, { hud, chat, link, net } = g.online;
      const $ = (s) => document.querySelector(s); ${s}`);
  const out = { bad: [] };
  const check = (what, ok, more) => {
    if (!ok) out.bad.push(`${what} ${JSON.stringify(more ?? '')}`);
  };
  /** a tap; hold is where the other thumb rests meanwhile. Tells what was pressed and whether a stick was born there */
  const tap = async (x, y, hold) => {
    const other = hold ? [{ ...hold, id: 1 }] : [];
    if (hold) await p.touch('touchStart', other);
    const from = await run(`return $('.stick').style.left`);
    await p.touch('touchStart', [...other, { x, y, id: 2 }]);
    const stick = await run(`return $('.stick').style.left !== ${JSON.stringify(from)}`);
    await p.touch('touchEnd', other);
    if (hold) await p.touch('touchEnd', []);
    await p.wait(120); // a click that came on top of it would count twice
    return { hits: await run('return __pressed()'), stick };
  };
  const tick = `g.ui.tick(); hud.tick();`;

  await run(`while (g.ui.busy) g.ui.close(true); dispatchEvent(new Event('touchstart'));
    g.start(); for (let i = 0; i < 60; i++) g.sim(1 / 60); g.seed(4); g.room(0, 3, 'combat');
    for (let i = 0; i < 60; i++) g.sim(1 / 60); g.hold(true);
    Object.defineProperty(link, 'on', { get: () => true, configurable: true });
    const P = G.player;
    [['a', 'Marigold the Late'], ['b', 'Oswin'], ['c', 'Thistle']].forEach(([id, name], i) =>
      net.friends.set(id, { id, name, peer: {}, asp: { c: 0xffc65a }, hp: 80, maxHp: 100, seen: true, place: 1, hid: 'tove',
        kills: 128, downs: 12, assists: 104, dealt: 128400, streak: 0, ails: 0, raised: 0, x: P.x + i * 2, z: P.z + 3, vy: 0 }));
    chat.add('Oswin', 'I found the lamp by the stairs'); chat.add('Thistle', 'wait for me');
    // the real buttons answer; only the microphone is a stand-in that says there is none
    window.__hits = [];
    navigator.mediaDevices.getUserMedia = async () => { __hits.push('mic'); throw new DOMException('', 'NotFoundError'); };
    window.__pressed = () => {
      const l = __hits.splice(0);
      if (chat.typing) { l.push('talk'); chat.talk(false); }
      return l;
    };
    ${tick}`);
  await p.wait(300);

  for (const open of [true, false]) {
    const n = open ? 'cards open' : 'cards folded';
    await run(
      `const h = $('.pn.mates .pn-h'); if ((h.getAttribute('aria-expanded') === 'true') !== ${open}) h.click(); ${tick}`,
    );
    await p.wait(300);
    const l =
      await run(`const at = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
      return { talk: at($('[data-n=talk]')), mic: at($('[data-n=mic]')), chat: at($('.pn.chat')), stick: at($('.stick')),
        cards: at($('.pn.mates')), high: innerHeight, folded: $('.pn.chat').classList.contains('folded') };`);
    out[n] = l;
    const { talk, mic, stick, cards } = l;
    const apart = (a, b) => a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1];
    check(`${n}: the chat is there, unfolded`, !l.folded && l.chat[3] > l.chat[1], l);
    check(`${n}: both buttons in one row`, talk[1] === mic[1] && talk[3] === mic[3] && talk[2] <= mic[0], l);
    check(`${n}: a finger fits on them`, talk[3] - talk[1] >= 40 && talk[2] - talk[0] >= 40, l);
    check(`${n}: the chat is clear of the stick at rest`, apart(l.chat, stick), l);
    // four open cards are taller than what a phone of 320 has above the stick; they take no presses, so it still works
    if (l.high >= 360) check(`${n}: the cards are clear of the stick at rest`, apart(cards, stick), l);
    const rest = { x: (stick[0] + stick[2]) / 2, y: (stick[1] + stick[3]) / 2 };
    for (const [k, r] of Object.entries({ talk, mic })) {
      for (const [x, y, hold] of [
        [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2],
        [r[0] + 4, r[1] + 4],
        [r[2] - 4, r[3] - 4],
        [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2, rest],
      ]) {
        const t = await tap(x, y, hold);
        check(
          `${n}: ${k} answers once at ${x},${y}${hold ? ' while walking' : ''}`,
          t.hits.join() === k && !t.stick,
          t,
        );
      }
    }
    const gap = await tap((talk[2] + mic[0]) / 2, talk[1] + 8);
    // the browser may give a near miss to the nearest button, which is as good
    check(`${n}: no stick between the buttons`, !gap.stick, gap);
    // the thumb has its place, and its stick moves the hero
    await p.touch('touchStart', [rest]);
    await p.touch('touchMove', [{ x: rest.x + 40, y: rest.y }]);
    check(
      `${n}: the stick works`,
      await run(`return $('.stick').classList.contains('on') && $('.stick i').style.transform.includes('40')`),
    );
    await p.touch('touchEnd', []);
    await p.shot(`thumb-${T}-${open ? 'open' : 'folded'}`);
  }

  // quiet: the lines leave, the buttons stay where they were, and a new line brings the chat back
  await run(
    `document.querySelector('.chat .log').replaceChildren(); chat.add('Oswin', 'I found the lamp'); chat.add('Thistle', 'wait for me');`,
  );
  const seen = `return { top: Math.round($('[data-n=talk]').getBoundingClientRect().top),
    lines: [...document.querySelectorAll('.chat .log p')].filter((e) => e.checkVisibility({ opacityProperty: true })).length }`;
  const before = await run(seen);
  await p.wait(8900);
  const quiet = await run(seen);
  await p.shot(`thumb-${T}-quiet`);
  await run(`chat.add('Oswin', 'here again')`);
  const back = await run(seen);
  out.quiet = [before, quiet, back];
  check('a quiet chat hides its lines', quiet.lines === 0, out.quiet);
  check('a new line shows alone', back.lines === 1, out.quiet);
  check('the buttons do not move', before.top === quiet.top && quiet.top === back.top, out.quiet);

  await run(`chat.talk(true); ${tick}`);
  await p.wait(250);
  out.typing = await run(
    `const r = $('.chat form input').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom, innerWidth].map(Math.round)`,
  );
  check(
    'the line to write in is on the screen',
    out.typing[0] >= 0 && out.typing[2] <= out.typing[4] && out.typing[2] - out.typing[0] > 180,
    out.typing,
  );
  check('all lines are there to read while writing', (await run(seen)).lines === 3);
  await p.shot(`thumb-${T}-typing`);
  await run('chat.talk(false)');
  return out;
};
