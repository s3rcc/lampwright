// The players' cards over the game, in every state they can show. Three stand-ins take the friends' places; the first
// card is this player's own. A picture of each state goes to artifacts/shots/cards-*.
//   node tests/cdp.mjs tests/cards.mjs --size 1280x720 --url "http://localhost:5199/?debug"
import { writeFileSync } from 'node:fs';

const STATES = {
  plain: [{}, {}, {}],
  fire: [{ ails: ['scald'] }, { ails: ['chill'] }, { ails: ['bleed'] }],
  combo: [{ streak: 7 }, { streak: 16 }, { streak: 48 }],
  other: [{ ails: ['gloom'] }, { ails: ['root', 'marked'] }, { ails: ['scald'], streak: 30 }],
  down: [{ hp: 0 }, { hp: 0, raised: 0.6 }, { hp: 20 }],
};
const PAINTED = { plain: 0, fire: 3, combo: 3, other: 3, down: 2 };

export default async (p) => {
  const run = (s) =>
    p.eval(`const g = __THREE_GAME_TEST_HOOKS__, G = g.G, { hud, link, net } = g.online;
      const cards = () => [...document.querySelectorAll('.mate')]; ${s}`);
  const out = { bad: [] };
  const check = (what, ok, more = '') => ok || out.bad.push(`${what} ${JSON.stringify(more)}`);

  /** the cards alone, three times as large */
  const picture = async (name) => {
    const clip = await run(`const r = document.querySelector('.pn.mates').getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, scale: 3 };`);
    const r = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 88, clip });
    writeFileSync(`artifacts/shots/${name}.jpg`, Buffer.from(r.result.data, 'base64'));
  };

  await run(`while (g.ui.busy) g.ui.close(true); g.hold(true); G.mode = 'hub'; g.start('med');
    for (let i = 0; i < 90; i++) g.sim(1 / 60);
    g.seed(4); g.room(0, 3, 'combat'); for (let i = 0; i < 120; i++) g.sim(1 / 60);
    while (g.ui.busy) g.ui.close(true);
    Object.defineProperty(link, 'on', { get: () => true, configurable: true });
    const P = G.player;
    [['a', 'Marigold the Late', 'tove', 0xffc65a], ['b', 'Oswin', 'ilse', 0x7ad0ff], ['c', 'Thistle', 'morrow', 0x9be36a]]
      .forEach(([id, name, hid, c], i) => net.friends.set(id, { id, name, hid, peer: {}, asp: { c }, hp: 80 - i * 20, maxHp: 100,
        seen: true, place: 1, x: P.x + 2 * i, z: P.z + 3, vy: 0, raised: 0, kills: 14 * i, downs: i, assists: 6 + i, dealt: 950 + 11390 * i, streak: 0, ails: 0 }));
    G.runStats.dmg = 23456; G.runStats.kills = 31; G.run.downs = 2; G.run.assists = 5; g.R.render(1 / 60);
    document.querySelectorAll('.card, .big, .toast, .lvl').forEach((e) => e.classList.remove('on')); g.ui.tick();`);
  await p.wait(900);

  if (process.argv.includes('--mobile')) {
    await run(`dispatchEvent(new Event('touchstart')); g.ui.tick(); hud.tick();
      const h = document.querySelector('.pn.mates .pn-h'); if (h.getAttribute('aria-expanded') === 'false') h.click();`);
    await p.wait(300);
  }

  for (const [name, list] of Object.entries(STATES)) {
    const n = await run(`const { packAils } = await import('/src/game/tally.js');
      ${JSON.stringify(list)}.forEach((s, i) => { const f = net.friends.get('abc'[i]);
        Object.assign(f, { hp: 80 - i * 20, raised: 0, streak: 0, ...s, ails: packAils(Object.fromEntries((s.ails || []).map((k) => [k, 1]))) });
        f.dead = !f.hp; });
      for (let i = 0; i < 30; i++) { hud.tick(); await new Promise((r) => setTimeout(r, 20)); }
      return cards().filter((c) => { const v = c.querySelector('canvas'); return !v.hidden && v.getContext('2d').getImageData(0, 0, v.width, v.height).data.some(Boolean); }).length;`);
    check(`${name}: cards with an effect`, n === PAINTED[name], n);
    await picture(`cards-${name}${process.env.TAG || ''}`);
  }

  check(
    'a small picture, and none on a phone',
    await run(
      `return cards().every((c) => c.querySelector('.bust').checkVisibility() === ${!process.argv.includes('--mobile')})`,
    ),
  );
  const l = await run(
    `return cards().map((c) => ['.nm', '.dealt', '.kda'].map((s) => c.querySelector(s).textContent).join(' '))`,
  );
  check('this player comes first, with their own numbers', l[0].endsWith('23.5k 31/2/5'), l);
  check('friends have theirs', l[2] === 'Oswin 12.3k 14/1/7', l);
  check('one card each', l.length === 4, l);
  await run(`net.friends.clear(); hud.tick();`);
  check('alone there are none', await run(`return document.querySelector('.pn.mates').hidden && !cards().length`));
  if (out.bad.length) throw new Error(out.bad.join('\n'));
  return { ...out, cards: l };
};
