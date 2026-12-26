// The end of a run: its lines come one after another, each with its own note; a press shows them all; in a shared run
// everybody's numbers can be looked at, also those that arrive late.
//   node tests/cdp.mjs tests/ending.mjs --size 1366x768 --url http://localhost:5199/?debug     also 390x844 and 844x390 --mobile
export default async (p) => {
  const out = {};
  const bad = [];
  const finger = process.argv.includes('--mobile');
  const check = (what, ok, more) => {
    out[what] = ok ? 'ok' : `BAD ${JSON.stringify(more ?? '')}`;
    if (!ok) bad.push(what);
  };
  const run = (s) =>
    p.eval(
      `const g = __THREE_GAME_TEST_HOOKS__, G = g.G, u = g.ui, $ = (q) => document.querySelector(q), all = (q) => [...document.querySelectorAll(q)]; ${s}`,
    );
  const until = async (js, ms) => {
    for (let t = 0; t < ms; t += 80) {
      if (await run(`return !!(${js})`)) return true;
      await p.wait(80);
    }
    return false;
  };
  const press = async (x, y) => {
    if (finger) {
      await p.touch('touchStart', [{ x, y }]);
      await p.wait(40);
      await p.touch('touchEnd', []);
    } else {
      await run(`document.elementFromPoint(${x}, ${y}).click()`);
    }
    await p.wait(140);
  };
  const middle = (q) =>
    run(`const r = $('${q}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]`);
  const LAST = `{ time: 754, rooms: 9, kills: 57, dmg: 31250, taken: 412, lvl: 4, streak: 18, flawless: 2, gold: 210, ash: 96, shards: 1, realm: 'The Brass Necropolis', room: 1, diff: 'hard', by: 'Sporecap' }`;
  const audio = `(await import('/src/core/audio.js')).audio`;

  await run(`while (u.busy) u.close(true); u.guard = 0; G.settings.reduced = false; g.hub();
    const a = ${audio}; window.heard = []; const play = a.play.bind(a);
    a.play = (n, o) => { if (['tally', 'toll', 'clear', 'snuff'].includes(n)) heard.push([n, o?.p || 1, performance.now()]); play(n, o); };`);
  await p.wait(700);

  // ---- both ways to end, told line by line
  for (const [won, note, last] of [
    [false, 'toll', 'snuff'],
    [true, 'tally', 'clear'],
  ]) {
    const name = won ? 'victory' : 'defeat';
    await run(`while (u.busy) u.close(true); heard.length = 0; window.home = 0;
      u.summary({ ...${LAST}, won: ${won} }, () => home++);
      window.seen = []; $('#modals .modal:last-child').addEventListener('animationstart', (e) => e.animationName === 'told' && seen.push(e.target.dataset.k || e.target.className.split(' ')[0]));`);
    await until(`+getComputedStyle($('.modal:last-child .rv')).opacity > 0`, 3000);
    const early = await run(`return all('.modal:last-child .rv').map((e) => +getComputedStyle(e).opacity)`);
    check(`${name}: not everything is there at once`, early.at(-1) === 0 && early[0] > 0, early);
    await p.wait(750);
    await p.shot(`ending-${name}-half`);
    check(`${name}: it comes to its end by itself`, await until(`$('.end.done')`, 6000));
    const h = await run('return heard');
    const rows = await run('return seen');
    const wanted = [...(won ? [] : ['trail']), 'kills', 'dealt', 'time', 'taken', 'streak', 'flawless', 'rooms', 'lvl', 'gold', 'gain']; // prettier-ignore
    check(`${name}: one after another, in order`, rows.join() === wanted.join(), rows);
    check(
      `${name}: every line has a note, and the end its own`,
      h.length === wanted.length && h.slice(0, -1).every((q) => q[0] === note) && h.at(-1)[0] === last,
      h,
    );
    const steps = h.slice(0, -1).map((q) => q[1]);
    check(
      `${name}: the notes go ${won ? 'up' : 'down'}`,
      steps.every((q, i) => !i || (won ? q >= steps[i - 1] : q <= steps[i - 1])) && steps[0] !== steps.at(-1),
      steps,
    );
    const gaps = h.slice(1).map((q, i) => q[2] - h[i][2]);
    // the middle one: a computer that is busy for a moment may show two in one picture
    check(
      `${name}: with time between them`,
      [...gaps].sort((a, b) => a - b)[gaps.length >> 1] > 150,
      gaps.map(Math.round),
    );
    const says = await run(`return all('.end .ln').map((e) => e.dataset.k + ' ' + e.querySelector('b').textContent)`);
    check(
      `${name}: the numbers are right`,
      ['kills 57', 'dealt 31,250', 'time 12:34', 'taken 412', 'gold 210'].every((q) => says.includes(q)),
      says,
    );
    check(`${name}: nobody else to look at alone`, !(await run(`return !!$('.lookat')`)));
    await press(...(await middle('.end [data-a=ok]')));
    check(`${name}: the button leads home, once`, (await run('return [home, u.busy]')).join() === '1,false');
  }

  // ---- a press shows everything, and does not leave
  await run(`heard.length = 0; window.home = 0; u.summary({ ...${LAST}, won: true }, () => home++)`);
  await p.wait(700);
  await press(...(await middle('.end h1')));
  const now = await run(
    `return [!!$('.end.done'), home, $('.ln[data-k=dealt] b').textContent, all('.end .rv').every((e) => getComputedStyle(e).opacity === '1')]`,
  );
  check('a press shows all of it at once, and stays', now.join() === 'true,0,31,250,true', now);
  const n = await run('return heard.length');
  await p.wait(900);
  check('and nothing sounds after that', (await run('return heard.length')) === n);
  await run('u.close(true)');

  // ---- friends
  await run(`window.friends = [{ id: 'a', name: 'Oswin', hid: 'bram', asp: 'base', boons: [], kills: 99, dealt: 1200, taken: 5, streak: 3, flawless: 0, gold: 7, downs: 2, assists: 31 }];
    G.net.accounts = () => friends; window.home = 0; u.summary({ ...${LAST}, won: false }, () => home++);`);
  await p.wait(500);
  const [x, y] = await middle('[data-a=who][data-v=a]');
  await press(x, y);
  const says = (k) => run(`return $('.ln[data-k=${k}] b')?.textContent`);
  check('a friend can be looked at before the lines are through', (await says('kills')) === '99', await says('kills'));
  check('with what only counts together', (await says('assists')) === '31' && (await says('downs')) === '2');
  check('who did most of something wears the crown', await run(`return !!$('.ln[data-k=kills].top .best') && !$('.ln[data-k=dealt].top')`)); // prettier-ignore
  check('time and place are the same for all', (await says('time')) === '12:34');
  await p.shot('ending-friend');
  if (!finger) {
    await p.key('KeyE', true);
    await p.key('KeyE', false);
    await p.wait(150);
    check('E goes on, to all side by side', await run(`return all('.beside thead th').length === 2`));
    await p.key('KeyE', true);
    await p.key('KeyE', false);
    await p.wait(150);
    check('and round again to oneself', (await says('kills')) === '57', await says('kills'));
  } else {
    await press(...(await middle('[data-a=who][data-v=all]')));
    check('all side by side', await run(`return all('.beside thead th').length === 2`));
  }
  await run(`$('[data-a=who][data-v=all]').click(); friends.push({ id: 'b', name: 'Late', hid: 'tove', asp: 'base', boons: [], kills: 4 });
    (await import('/src/core/events.js')).emit('accountTold');`);
  await p.wait(100);
  const late = await run(`return [all('.beside thead th').length, all('.beside tbody tr:first-child td').map((e) => e.textContent).join(), all('.beside tbody tr:nth-child(2) td').at(-1).textContent]`); // prettier-ignore
  check('somebody who tells late comes in, and what is unknown is a dash', late.join('|') === '3|57,99,4|–', late);
  await p.shot('ending-all');
  await press(...(await middle('.end [data-a=ok]')));
  await run(`(await import('/src/core/events.js')).emit('accountTold')`);
  check('home, and nothing listens any more', (await run('return [home, u.busy]')).join() === '1,false');
  out.bad = bad;
  return out;
};
