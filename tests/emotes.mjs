// The emote wheel with a real key, mouse or finger, the screen that fills it, and a sheet of every emote.
//   node tests/cdp.mjs tests/emotes.mjs --size 1280x720 --url "http://localhost:5199/?debug"      (and with --mobile --size 844x390)
//   HERO=odo chooses who acts
export default async (p) => {
  const T = process.env.TAG || 'now';
  const run = (s) =>
    p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, u = g.ui, P = G.player, $ = (q) => document.querySelector(q);
      const mid = (e) => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }; ${s}`);
  const out = { bad: [] };
  const check = (what, ok, more) => {
    if (!ok) out.bad.push(`${what} ${JSON.stringify(more ?? '')}`);
  };
  const ticks = () => p.wait(120);
  const open = () => run(`return !$('#wheel').hidden`);
  const place = (i) => run(`return mid(document.querySelectorAll('#wheel .sign')[${i}])`);

  await run(`u.guard = 0; while (u.busy) u.close(true);
    const id = ${JSON.stringify(process.env.HERO || 'maren')}; if (!G.save.awake.includes(id)) G.save.awake.push(id); G.save.hero = id; G.settings.wheel = []; g.hub();`);
  await p.wait(1500);
  await run(`while (u.busy) u.close(true);`);
  await run(`u.guard = 260`); // the click that opens the choice must not choose
  check('at home', await run(`return G.mode === 'hub' && !G.swap`));

  if (p.mobile) {
    await run(`dispatchEvent(new Event('touchstart'))`);
    await ticks();
    const tap = async (q) => {
      await p.touch('touchStart', [q]);
      await ticks();
      await p.touch('touchEnd', []);
      await ticks();
    };
    await tap(await run(`return mid($('.emo0'))`));
    check('a finger opens it', await open());
    await p.shot(`emotes-${T}-wheel`);
    await tap(await place(1));
    check('a finger takes an emoji', await run(`return P.emoji?.id === 'grin' && $('#wheel').hidden`));
    await p.shot(`emotes-${T}-emoji`);
    await tap(await run(`return mid($('.emo0'))`));
    await tap({ x: 4, y: 200 });
    check('beside it closes it', !(await open()));
    await tap(await run(`return mid($('.emo0'))`));
    await tap(await run(`return mid($('#wheel .hub'))`));
  } else {
    // hold, point, let go
    await p.mouse('mouseMoved', 640, 360, 'none');
    await p.key('KeyB', true);
    await ticks();
    check('the key opens it', await open());
    check('nothing is chosen yet', await run(`return !$('#wheel .sign.on')`));
    const wave = await place(0);
    await p.mouse('mouseMoved', wave.x, wave.y, 'none');
    await ticks();
    await p.shot(`emotes-${T}-wheel`);
    check('it does not stop the game', await run('return !G.paused'));
    await p.key('KeyB', false);
    await ticks();
    check('letting go does it', await run(`return P.emote?.id === 'wave' && $('#wheel').hidden`));

    // the middle takes nothing back
    await p.mouse('mouseMoved', 640, 360, 'none');
    await p.key('KeyB', true);
    await p.wait(400);
    await p.key('KeyB', false);
    await ticks();
    check('held and let go in the middle closes it', !(await open()));

    // a tap leaves it open for a click, which is no attack
    await p.key('KeyB', true);
    await p.wait(60);
    await p.key('KeyB', false);
    await ticks();
    check('a tap leaves it open', await open());
    const love = await place(3);
    await p.mouse('mouseMoved', love.x, love.y, 'none');
    await p.mouse('mousePressed', love.x, love.y);
    await p.mouse('mouseReleased', love.x, love.y);
    await ticks();
    check('a click takes it', await run(`return P.emoji?.id === 'love' && $('#wheel').hidden && !P.act`));
    check('it floats over the head', await run(`return !!$('.overhead .emo')`));
    await p.shot(`emotes-${T}-emoji`);

    // walking ends an emote; Esc closes the wheel and not the game
    await run(`P.emote = { id: 'jig', t: 0, beat: 0 }`);
    await p.key('KeyD', true);
    await ticks();
    await p.key('KeyD', false);
    check('walking ends it', await run('return !P.emote'));
    await p.key('KeyB', true);
    await p.wait(60);
    await p.key('KeyB', false);
    await ticks();
    await p.key('Escape', true);
    await p.key('Escape', false);
    await ticks();
    check('Esc closes only the wheel', await run(`return $('#wheel').hidden && !u.busy`));

    // the middle of the open wheel leads to the screen that fills it
    await p.key('KeyB', true);
    await p.wait(60);
    await p.key('KeyB', false);
    await ticks();
    const hub = await run(`return mid($('#wheel .hub'))`);
    await p.mouse('mouseMoved', hub.x, hub.y, 'none');
    await p.mouse('mousePressed', hub.x, hub.y);
    await p.mouse('mouseReleased', hub.x, hub.y);
    await ticks();
  }

  check('the middle opens the choice', await run(`return !!$('.modal .emotes')`));
  await p.wait(300);
  await p.shot(`emotes-${T}-choice`);
  check('the click that opened it chose nothing', await run('return !G.settings.wheel.length'));
  await run(`u.guard = 0`);
  const press = (a, v) => run(`$('.modal [data-a=${a}]${v === undefined ? '' : `[data-v="${v}"]`}').click()`);
  await press('place', 2);
  await press('put', 'rage');
  await press('place', 0);
  await press('put', 'grin');
  await press('place', 7);
  await press('clear');
  const want = ['grin', 'wave', 'rage', 'love', 'jig', 'tears', 'sit', null];
  let is = await run('return G.settings.wheel');
  check('it lies where it was put', JSON.stringify(is) === JSON.stringify(want), is);
  out.fit = await run(`const s = $('.modal .panel').getBoundingClientRect();
    return [...document.querySelectorAll('.modal .dial, .modal footer button')].every((e) => { const r = e.getBoundingClientRect(); return r.top >= s.top - 1 && r.bottom <= s.bottom + 1 && r.left >= s.left - 1 && r.right <= s.right + 1; })`);
  check('everything is inside the board', out.fit);
  await p.shot(`emotes-${T}-chosen`);
  await press('close');
  is = await run(`return JSON.parse(localStorage.getItem('lampwright.save.v1')).settings.wheel`);
  check('it is saved', JSON.stringify(is) === JSON.stringify(want), is);
  await run(`u.emotes(); $('.modal [data-a=reset]').click(); u.close(true);`);
  check('and can be put back', await run('return G.settings.wheel.length === 0'));

  // every emote, seen from the game
  if (!p.mobile) {
    await run(`g.hold(true); P.emoji = null; u.tick()`);
    for (const [id, t] of Object.entries({
      wave: 0.9,
      bow: 1,
      cheer: 1.05,
      clap: 0.86,
      laugh: 0.7,
      sit: 1.5,
      jig: 0.9,
      whirl: 0.8,
      sway: 0.5,
    })) {
      await run(`P.stop(); P.emote = { id: '${id}', t: 0, beat: 0 }; g.advance(${Math.round(t * 60)});`);
      const r = await p.send('Page.captureScreenshot', {
        format: 'jpeg',
        quality: 90,
        clip: {
          ...(await run(
            `const q = g.R.toScreen(P.x, P.vy + 1, P.z); return { x: q.x - 90, y: q.y - 100, width: 180, height: 190 }`,
          )),
          scale: 1.5,
        },
      });
      await run(`(window.__sheet ||= []).push('data:image/jpeg;base64,${r.result.data}')`);
    }
    await run(`const c = document.createElement('div'); c.style = 'position:fixed;inset:0;z-index:99;background:#222;display:flex;flex-wrap:wrap;gap:4px';
      c.innerHTML = window.__sheet.map((s) => '<img style="height:250px" src="' + s + '">').join(''); document.body.append(c);`);
    await p.wait(300);
    await p.shot(`emotes-${T}-sheet`);
  }
  return out;
};
