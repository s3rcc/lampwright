// Photographs the game's own models for the menus:  npm run bake:portraits   (dev server on 5199)
// ONLY=heroes,weapons,foes,bosses,folk limits the run; SHEET=1 writes one contact sheet to artifacts/shots
// instead of the assets. PLATES=1 writes the bare tracings for the woodcut pack instead (tools/print/figure.py).
import { writeFileSync, mkdirSync } from 'node:fs';

export default async (p) => {
  const only = (process.env.ONLY || 'heroes,weapons,foes,bosses,folk').split(',');
  const sheet = !!process.env.SHEET;
  const out = {};
  const dir = 'src/assets/portraits';
  const files = [];
  const plates = 'node_modules/.cache/plates/portraits';
  let kb = 0;
  await p.eval(
    `
      window.S = await import('/src/render/studio.js');
      window.SW = await import('/tools/studio-sets.js');
      window.FULL = ${!!process.env.FULL};
      const g = __THREE_GAME_TEST_HOOKS__;
      while (g.ui.busy) g.ui.close(true);
      g.hold(true);
      document.querySelector('#ui').style.display = 'none';
    `,
  );
  for (const set of only) {
    const l = await p.eval(`return window.SW.list('${set}')`);
    const some = process.env.ID && new RegExp(process.env.ID); // ID=f_ : only pictures whose name matches
    const got = [];
    if (!sheet && !process.env.PLATES) mkdirSync(`${dir}/${set}`, { recursive: true });
    for (const id of l) {
      if (some && !some.test(id)) continue;
      if (process.env.PLATES) {
        const t = await p.eval(
          `window.PLATES = true; window.SW.shoot('${set}', '${id}'); window.PLATES = false; return window.TRACED;`,
        );
        mkdirSync(`${plates}/${set}`, { recursive: true });
        t.split(' ').forEach((u, i) =>
          writeFileSync(
            `${plates}/${set}/${id}.${['col', 'ids', 'nor'][i]}.png`,
            Buffer.from(u.split(',')[1], 'base64'),
          ),
        );
        got.push(id);
        continue;
      }
      const u = await p.eval(`return window.SW.shoot('${set}', '${id}')`);
      got.push([id, u]);
      if (!sheet) {
        const d = Buffer.from(u.split(',')[1], 'base64');
        kb += d.length / 1024;
        files.push([`${dir}/${set}/${id}.webp`, d]);
      }
    }
    if (sheet && !process.env.PLATES) {
      const j = await p.eval(
        `
          const l = ${JSON.stringify(got)},
            im = [];
          for (const [, u] of l) {
            const m = new Image();
            m.src = u;
            await m.decode();
            im.push(m);
          }
          const n = Math.min(l.length, ${+(process.env.COLS || 6)}),
            W = Math.floor(1900 / n),
            k = W / im[0].width,
            H = Math.round(im[0].height * k) + 18,
            c = document.createElement('canvas');
          c.width = W * n;
          c.height = H * Math.ceil(l.length / n);
          const x = c.getContext('2d');
          x.fillStyle = '#5a4030';
          x.fillRect(0, 0, c.width, c.height);
          x.font = '14px sans-serif';
          im.forEach((m, i) => {
            const X = (i % n) * W,
              Y = Math.floor(i / n) * H;
            x.fillStyle = i % 2 ? '#4a3428' : '#584033';
            x.fillRect(X, Y, W, H);
            x.drawImage(m, X, Y, W, H - 18);
            x.fillStyle = '#fff';
            x.fillText(l[i][0], X + 6, Y + H - 5);
          });
          return c.toDataURL('image/jpeg', 0.88).split(',')[1];
        `,
      );
      writeFileSync(`artifacts/shots/_${set}.jpg`, Buffer.from(j, 'base64'));
    }
    out[set] = got.length;
  }
  for (const [f, d] of files) writeFileSync(f, d); // all at the end: a new picture makes the dev server reload the page
  out.kb = Math.round(kb);
  return out;
};
