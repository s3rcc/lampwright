// What a friend sees of the Aspects' art: every form fights while the tape runs, the tape goes through the codec,
// and the other side plays it back. Counts the pictures at both ends and the size of a message.
// HEROES=maren,sorrel node tests/cdp.mjs tests/arttape.mjs   (about 8 s a hero)
export default async (p) => {
  const r = await p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__, G = g.G, I = g.input;
    const stage = await import('/src/net/stage.js');
    const { encode, decode } = await import('/src/net/codec.js');
    while (g.ui.busy) g.ui.close(true);
    g.G.mode = 'hub';
    g.hold(true);
    g.start();
    for (let i = 0; i < 60; i++) g.sim(1 / 60);
    stage.wire();
    const out = {};
    let most = 0;
    for (const id of '${process.env.HEROES || ''}'.split(',').filter(Boolean).concat(${process.env.HEROES ? '[]' : 'Object.keys(g.HEROES)'})) {
      const m = g.mine(id);
      m.aspects = g.HEROES[id].aspects.map((a) => a.id);
      for (const form of m.aspects) {
        if (form === g.HEROES[id].aspects[0].id) continue;
        m.aspect = form;
        g.seed(2);
        g.room(0, 2, 'combat');
        G.run.state = 'x';
        const pl = G.player;
        pl.setHero(id);
        pl.recalc();
        I.clear();
        I.touch = true;
        for (let i = 0; i < 50; i++) g.sim(1 / 60);
        for (let i = 0; i < 4; i++) g.spawnFoe('husk', pl.x - 2 + i, pl.z - 2, { quick: true, hpm: 900 });
        const sent = { art: 0, show: 0 }, got = { art: 0, show: 0 };
        let bad = 0, was = null;
        for (const act of ['attack', 'special', 'attack', 'special']) {
          pl.lumen = 99;
          const hold = sent.half ? 106 : 3;
          for (let i = 0; i < (sent.half ? 210 : 110); i++) {
            if (i === 0) I.down(act);
            if (i === hold) I.up(act);
            pl.hp = pl.maxHp;
            stage.rewind();
            stage.tape.on = stage.tape.shapes = true;
            g.sim(1 / 60);
            if (i % 8 === 0) g.R.render(1 / 60);
            stage.tape.on = false;
            const { now, once } = stage.tape;
            sent.show += now.filter((a) => a[0] === 10).length;
            const names = once.filter((a) => typeof a[1] === 'string' && a.length > 7 && a[0] === 9);
            sent.art += names.length;
            const bytes = encode([now, once]);
            most = Math.max(most, bytes.byteLength);
            const back = decode(bytes);
            // the other side
            const { art, show } = g.fx;
            g.fx.art = (...a) => { got.art++; if (typeof a[0] !== 'string' || !(a[5] > 0)) bad++; return art.apply(g.fx, a); };
            stage.replay(back[1], () => null);
            g.fx.art = art;
            const list = back[0];
            got.show += list.filter((a) => a[0] === 10 && Array.isArray(a[5]) && a[6] > 0).length;
            stage.draw({ list, prev: was }, 0.5);
            was = list;
          }
          I.clear();
          sent.half = act === 'special';
        }
        out[id + '.' + form] = [sent.art, got.art, sent.show, got.show, bad].join(' ');
        if (sent.art !== got.art || sent.show !== got.show || bad || !(sent.art + sent.show)) out.FAILED = (out.FAILED || 0) + 1;
      }
    }
    // a stranger's nonsense must not break the page
    stage.replay([[9, 'constructor', 0, 0, 0, [1, 1, 1], 1], [9, 'nothing', 0, 0, 0, [1, 1, 1], 1]], () => null);
    stage.draw({ list: [[10, 9999, 0, 0, 0, [1, 1, 1], 1, 0, 0, 1], [10, -1.5, 0, 0, 0, [1, 1, 1], 1, 0, 0, 1]], prev: null }, 1);
    g.sim(1 / 60);
    g.R.render(1 / 60);
    out['largest message, bytes'] = most;
    return out;
  `);
  return r;
};
