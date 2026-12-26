// Every large window at one size of screen: nothing may be cut off, stick out of its box, lie on something else or be too
// small for a finger. Pictures of all of them go to artifacts/shots.
//   node tests/cdp.mjs tests/uisizes.mjs --size 390x844 --mobile     TAG=now  ART=print|forged  ONLY=heroes,night
export default async (p) => {
  const g = '__THREE_GAME_TEST_HOOKS__';
  const tag = process.env.TAG || 'now';
  const only = process.env.ONLY?.split(',');
  const wants = (name) => !only || only.some((k) => name.startsWith(k));
  const finger = process.argv.includes('--mobile');
  const out = {};
  for (let i = 0; i < 60; i++) {
    if (await p.eval(`return !!window.${g}?.G.arena && !document.querySelector('#load')`).catch(() => 0)) break;
    await p.wait(200);
  }
  const run = (s) =>
    p.eval(
      `const g = ${g}, G = g.G, u = g.ui, $ = (q) => document.querySelector(q), top = () => $('#modals .modal:last-child'); ${s}`,
    );
  await run(`while (u.busy) u.close(true); u.guard = 0; const s = G.save;
    s.awake = ['maren', 'sorrel', 'bram', 'ilse', 'odo', 'tove']; s.ash = 1913; s.shards = 87; s.hero = 'ilse'; s.runs = 14; s.wins = 3; s.kills = 1204; s.bestTime = 1098;
    s.cards = ['hearth', 'wick', 'vial', 'blade', 'lantern', 'omega']; s.equipped = ['hearth', 'wick', 'vial', 'blade', 'lantern']; s.vows = { life: 2, crowd: 1 };
    s.bossKills = { hesk: 1, realm_wood: 1 }; s.met = { hesk: 1, vesper: 2 }; s.reach = { easy: 8, med: 24 }; s.clears = { med: 1 }; s.times = { med: 1098 };
    for (const f of ['husk', 'mote', 'rook']) s.foes[f] = 12; for (const k of ['wherry', 'hobb', 'selka']) ((s.folk ||= {})[k] ||= { n: 1 }).met = 1;
    s.heroes.ilse = { aspects: ['base', 'hail'], aspect: 'hail', learned: ['a1', 'b1', 'b2', 'c1'] };
    G.settings.art = '${process.env.ART || 'print'}'; G.settings.reduced = true; g.hub(); ${finger ? "dispatchEvent(new Event('touchstart'));" : ''}`);
  await p.wait(900);
  await run(`while (u.busy) u.close(true)`);

  /** what is wrong with the window that is open */
  const faults = () =>
    run(`
      const m = top(), W = innerWidth, H = innerHeight, bad = [];
      const see = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      const R = (e) => e.getBoundingClientRect();
      const says = (e) => (e.className.baseVal ?? e.className ?? '').toString().split(' ').slice(0, 2).join('.') + ':' + (e.textContent || '').trim().slice(0, 18);
      const P = R(m.querySelector('.panel, .star, .stage, .title') || m);
      if (P.left < -1 || P.top < -1 || P.right > W + 1 || P.bottom > H + 1) bad.push('the window leaves the screen ' + [P.left, P.top, P.right, P.bottom].map(Math.round));
      if (m.scrollHeight > m.clientHeight + 1 && getComputedStyle(m).overflowY !== 'hidden') bad.push('the window can be dragged');
      // the part of an element that its scrolling and clipping parents leave
      const clip = (e) => { let r = R(e); r = { l: r.left, t: r.top, r: r.right, b: r.bottom }; let scrolls = false;
        for (let q = e.parentElement; q && q !== m; q = q.parentElement) { const s = getComputedStyle(q); if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
          const c = R(q); if (/auto|scroll/.test(s.overflowY + s.overflowX)) scrolls = true; r = { l: Math.max(r.l, c.left), t: Math.max(r.t, c.top), r: Math.min(r.r, c.right), b: Math.min(r.b, c.bottom) }; }
        return { ...r, scrolls }; };
      // a text with a set number of lines ends in dots on purpose: the spot beside it has all of it. Running text shows all of itself
      for (const e of m.querySelectorAll('*')) {
        if (!see(e) || e.closest('svg') || e.closest('.run, .runy')) continue;
        const s = getComputedStyle(e), r = R(e);
        if (!r.width) continue;
        const wide = e.scrollWidth > e.clientWidth + 2;
        if (wide && /auto|scroll|hidden/.test(s.overflowX) && !e.matches('.mech, .sky, .face, .cast6, .hc, .tw, .stand, .cell.twins, input')) bad.push('too wide ' + says(e) + ' ' + e.scrollWidth + '>' + e.clientWidth);
        if (e.scrollHeight > e.clientHeight + 3 && s.overflowY === 'hidden' && s.webkitLineClamp === 'none' && !e.matches('.sky, .stand, .cell, .face, .tw, .isle, .hc, .man, .grid')) bad.push('cut off ' + says(e) + ' ' + e.scrollHeight + '>' + e.clientHeight);
        if ((r.left < -1 || r.right > W + 1) && !e.closest('.end .sky, .cast6')) bad.push('off the side ' + says(e));
      }
      const hit = [...m.querySelectorAll('button, input, select, a')].filter(see);
      for (const e of hit) {
        const r = R(e), c = clip(e);
        if (!c.scrolls && (c.b - c.t < r.height - 2 || c.r - c.l < r.width - 2)) bad.push('cut ' + says(e));
        if (${finger} && !e.matches('input') && (r.height < 34 || r.width < 34)) bad.push('small ' + says(e) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
        // a press on its middle must reach it
        const x = (Math.max(c.l, 0) + Math.min(c.r, W)) / 2, y = (Math.max(c.t, 0) + Math.min(c.b, H)) / 2;
        if (c.r - c.l < 12 || c.b - c.t < 12 || e.disabled) continue;
        const o = document.elementFromPoint(x, y);
        if (o && !e.contains(o) && !o.contains(e) && !e.closest('label')?.contains(o)) bad.push('under ' + says(o) + ' lies ' + says(e));
      }
      return [...new Set(bad)].slice(0, 12);`);
  const look = async (name, js, then) => {
    if (!wants(name)) return;
    await run(`while (u.busy) u.close(true)`);
    await p.wait(190);
    await run(js);
    await p.wait(340);
    if (then) {
      await run(then);
      await p.wait(120);
    }
    await run(`document.getAnimations().forEach((a) => a.effect.getTiming().iterations !== Infinity && a.finish())`);
    const l = await faults();
    if (l.length) out[name] = l;
    await p.shot(`${tag}-${name}`);
  };
  const press = (q) => `top().querySelector('${q}').click()`;
  await look('heroes', `u.armoury()`);
  await look('heroes-asleep', `u.armoury()`, press('[data-v=nerys]'));
  await look('orrery', `u.cards()`);
  await look('mastery', `u.novas()`);
  await look('mastery-nova', `u.novas()`, press('[data-a=nova]:not(.on)'));
  await look('mastery-below', `u.novas()`, press('[data-a=tab][data-v=below]'));
  await look('ledger', `u.ledger()`);
  await look('ledger-bosses', `u.ledger()`, press('[data-a=tab][data-v=bosses]'));
  await look('ledger-deeds', `u.ledger()`, press('[data-a=tab][data-v=deeds]'));
  await look('ledger-records', `u.ledger()`, press('[data-a=tab][data-v=rec]'));
  await look('errands', `u.errands()`);
  await look('night', `u.descend(() => {}, 1)`);
  await look('altar', `u.descend(() => {}, 1)`, press('[data-a=vows]'));
  await look('vigil', `G.save.vigil.best.med = 2; u.vigil(() => {}, 1)`);
  await look('voyage', `G.save.voyage.best.med = 2; u.voyage(() => {}, 1)`);
  await look('spire', `u.climb(() => {}, 1)`);
  await look('settings', `u.settings()`);
  await look('controls', `u.controls()`);
  await look('emotes', `u.emotes()`);
  await look('pause', `u.pause()`);
  // the end of a run: alone, and with three friends, one of whom has an old game that tells less
  const END = `{ time: 1210, rooms: 14, kills: 88, dmg: 125010, taken: 2210, lvl: 6, streak: 31, flawless: 3, gold: 640, ash: 1120, shards: 2, realm: 'The Brass Necropolis', room: 6, diff: 'hell', by: 'Sporecap', won: false }`;
  const PARTY = `const net = G.net; net.accounts = () => [
    { id: 'a', name: 'Marigold the Late', hid: 'maren', asp: 'base', boons: ['attack', 'cast', 'dash'].map((k) => Object.keys(g.BOONS).find((id) => g.BOONS[id].slot === k)), kills: 131, dealt: 98123, taken: 912, streak: 12, flawless: 4, gold: 555, downs: 0, assists: 61 },
    { id: 'b', name: 'Oswin', hid: 'bram', asp: 'base', boons: [], kills: 42, dealt: 201988, taken: 4002, streak: 44, flawless: 0, gold: 610, downs: 3, assists: 77 },
    { id: 'c', name: 'Thistle', hid: 'tove', asp: 'base', boons: [], kills: 9, dealt: 12011, streak: 3, downs: 1, assists: 12 }];`;
  const alone = `while (u.busy) u.close(true); G.net.accounts = () => [];`;
  const climb = (won) =>
    `{ ...${END}, won: ${won}, down: ${won ? 9 : 4}, floor: ${won ? 9 : 5}, of: 9, climb: 'full', by: 'Vharok', order: ['vesper','groth','hesk','ossuar','vharok','twins','ormgrath','ygrith','orrhal'].slice(0, ${won ? 9 : 5}) }`;
  await run(`['em_a', 'em_s'].forEach((id) => g.boon(id, 2))`);
  await look('end-lost', `${alone} u.summary(${END}, () => {})`);
  await look('end-won', `${alone} u.summary({ ...${END}, won: true, best: true, rooms: 24 }, () => {})`);
  await look('end-climb-lost', `${alone} u.climbEnd(${climb(false)}, () => {})`);
  await look('end-climb-won', `${alone} u.climbEnd(${climb(true)}, () => {})`);
  const vigil = (won) =>
    `{ ...${END}, won: ${won}, vigil: true, watch: ${won ? 3 : 2}, kept: ${won ? 3 : 1}, by: 'Vharok' }`;
  await look('end-vigil-lost', `${alone} u.vigilEnd(${vigil(false)}, () => {})`);
  await look('end-vigil-won', `${alone} u.vigilEnd(${vigil(true)}, () => {})`);
  const voyage = (won) =>
    `{ ...${END}, won: ${won}, voyage: true, leg: ${won ? 4 : 2}, kept: ${won ? 4 : 1}, sunk: ${!won}, by: 'Vharok' }`;
  await look('end-voyage-lost', `${alone} u.voyageEnd(${voyage(false)}, () => {})`);
  await look('end-voyage-won', `${alone} u.voyageEnd(${voyage(true)}, () => {})`);
  await look('end-lost-party', `${PARTY} u.summary(${END}, () => {})`, press('[data-v=b]'));
  await look('end-won-party', `${PARTY} u.summary({ ...${END}, won: true, rooms: 24 }, () => {})`);
  await look('end-won-all', `${PARTY} u.summary({ ...${END}, won: true, rooms: 24 }, () => {})`, press('[data-v=all]'));
  await look('end-lost-all', `${PARTY} u.summary(${END}, () => {})`, press('[data-v=all]'));
  await run(alone);
  await look('online', `u.online('room')`);
  await look('board', `u.online('board')`);
  await look('account', `u.online('me')`);
  return out;
};
