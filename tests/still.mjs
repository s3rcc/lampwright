// Nothing jumps: whatever is chosen, filtered or turned over in a window, every box keeps its size, and every box that is
// still there keeps its place. Only the cards of a filtered list may move up into a gap.
//   node tests/cdp.mjs tests/still.mjs --size 1366x768 --url http://localhost:5210/?debug     also 1920x1080, 390x844 and 844x390 --mobile
//   ONLY=heroes,orrery limits it
export default async (p) => {
  const out = {};
  const only = process.env.ONLY?.split(',');
  const run = (s) =>
    p.eval(
      `const g = __THREE_GAME_TEST_HOOKS__, G = g.G, u = g.ui, S = G.save, top = () => [...document.querySelectorAll('#modals .modal:not(.out)')].at(-1); ${s}`,
    );
  await run(`G.settings.reduced = true; document.body.classList.add('calm'); g.hub(); u.guard = 0;
    S.awake = Object.keys(g.HEROES || {}).filter((id) => !['nerys', 'morrow', 'ligeia'].includes(id)); if (!S.awake.length) S.awake = ['maren', 'sorrel', 'bram', 'ilse', 'odo', 'tove'];
    S.ash = 2093; S.shards = 90; S.runs = 12; S.cards = [...new Set([...(S.cards || []), 'hearth'])];`);
  await p.wait(500);
  const WINDOWS = {
    heroes: 'u.armoury()',
    orrery: 'u.cards()',
    mastery: 'u.novas()',
    ledger: 'u.ledger()',
    errands: 'u.errands()',
    night: 'u.descend(() => {}, 1)',
    altar: 'u.vows()',
    vigil: 'u.vigil(() => {}, 1)',
    voyage: 'u.voyage(() => {}, 1)',
    spire: 'u.climb(() => {}, 1)',
    settings: 'u.settings()',
    controls: 'u.controls()',
    emotes: 'u.emotes()',
    folk: `u.folk(G.folk.find((n) => n.id === 'tamsin'))`,
  };
  // what a press only looks at, or changes back and forth. Whatever pays, leaves or starts something is left alone
  const LOOKS = [
    'see',
    'kind',
    'tab',
    'n',
    'w',
    'nova',
    'who',
    'd',
    'v',
    'pick',
    'k',
    'sel',
    'look',
    'q',
    'show',
    'p',
    'e',
    'r',
    's',
    'b',
    'len',
    'lvl',
    'talk',
    'yes',
    'realm',
    'boss',
  ];
  await run(`window.map = () => {
      const m = top(), W = m.querySelector('.panel, .stage, .end') || m, o = {};
      const w = W.getBoundingClientRect(), seen = {};
      for (const e of [W, ...W.querySelectorAll('.pg > *, .body > *, .well, .detail, .deed0, .act, .seg, .leafc, .foot, .head, .aside, button, [data-key]')]) {
        const r = e.getBoundingClientRect();
        if (!r.width || !e.checkVisibility({ visibilityProperty: true })) continue;
        const b = e.querySelector('[data-a]')?.dataset;
        if (!e.dataset.a && !e.className) continue;
        const own = e.dataset.a ? e.dataset.a + ':' + (e.dataset.v ?? '') : (b ? b.a + b.v : '') + ' ' + (e.className.baseVal ?? e.className).split(' ').filter((c) => !/^(on|lk|has|s-|turn|own|poor|full|set|no)/.test(c)).join('.');
        let k = own, scroll = 0; while (seen[k]) k += '+'; seen[k] = 1;
        for (let q = e.parentElement; q && q !== m; q = q.parentElement) scroll += q.scrollTop;
        o[k] = [r.x - w.x, r.y - w.y + scroll, r.width, r.height].map(Math.round);
      }
      return o;
    };`);
  for (const [name, js] of Object.entries(WINDOWS)) {
    if (only && !only.includes(name)) continue;
    await run(`while (u.busy) u.close(true); u.guard = 0; ${js}`);
    await p.wait(260);
    const res = await run(`
      const wait = (n) => new Promise((r) => setTimeout(r, n)), bad = new Map(), acts = new Set();
      const LOOKS = ${JSON.stringify(LOOKS)};
      const diff = (a, b, what, filter) => {
        for (const k in a) {
          if (!b[k]) continue;
          const d = a[k].map((v, i) => b[k][i] - v);
          // a list may become shorter, what stands in it may not
          const size = Math.abs(d[2]) > 1 || (Math.abs(d[3]) > 1 && !(filter && / /.test(k))), place = Math.abs(d[0]) > 1 || Math.abs(d[1]) > 1;
          if (size || (place && !filter)) { const t = k + (size ? ' ' + a[k].slice(2) + '>' + b[k].slice(2) : ' moves ' + d.slice(0, 2)); bad.set(k, (bad.get(k) || []).concat(what + ': ' + t)); }
        }
      };
      const presses = () => [...top().querySelectorAll('[data-a]')].filter((e) => { acts.add(e.dataset.a); return LOOKS.includes(e.dataset.a) && !e.disabled && e.getAttribute('aria-disabled') !== 'true' && e.checkVisibility(); }).map((e) => [e.dataset.a, e.dataset.v]);
      const press = async (a, v) => { const e = [...top().querySelectorAll('[data-a]')].find((q) => q.dataset.a === a && q.dataset.v === v); if (!e) return; e.click(); await wait(45); document.getAnimations().forEach((q) => q.effect.getTiming().iterations !== Infinity && q.finish()); };
      let n = 0;
      const round = async (tag) => {
        const l = presses().filter(([a]) => a !== 'tab');
        let was = map();
        for (const [a, v] of l.flatMap((q) => (q[0] === 'talk' ? [q, q, q, q, q] : [q]))) { await press(a, v); const now = map(); diff(was, now, tag + a + ':' + v, a === 'kind'); was = now; n++; }
      };
      const tabs = presses().filter(([a]) => a === 'tab');
      if (tabs.length) { let was = map(); for (const [a, v] of tabs) { await press(a, v); const now = map(); diff(was, now, 'tab:' + v, true); was = now; await round(v + '/'); was = map(); } }
      else await round('');
      return { n, acts: [...acts].join(' '), bad: [...bad.values()].map((l) => l[0] + (l.length > 1 ? '  (x' + l.length + ')' : '')) };`);
    out[name] = res;
  }
  out.bad = Object.entries(out).flatMap(([k, o]) => (o.bad.length ? [k] : []));
  return out;
};
