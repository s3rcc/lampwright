// Writes the icons:  npm run bake:icons   (dev server on 5199).  ONLY=heart,dash limits it; SHEET=1 writes a
// contact sheet to artifacts/shots instead: each icon large, at 28 px on parchment, and as a black shape.
import { writeFileSync, mkdirSync } from 'node:fs';

export default async (p) => {
  const only = process.env.ONLY ? JSON.stringify(process.env.ONLY.split(',')) : 'null';
  const dir = 'src/assets/icons';
  if (process.env.SHEET) {
    const j = await p.eval(
      `
        const o = window.bakeIcons(${only}),
          k = Object.keys(o),
          n = 14,
          W = 134,
          H = 172,
          c = document.createElement('canvas');
        c.width = n * W;
        c.height = Math.ceil(k.length / n) * H;
        const x = c.getContext('2d');
        x.fillStyle = '#3a1f18';
        x.fillRect(0, 0, c.width, c.height);
        x.font = '13px sans-serif';
        for (let i = 0; i < k.length; i++) {
          const m = new Image();
          m.src = o[k[i]];
          await m.decode();
          const X = (i % n) * W,
            Y = Math.floor(i / n) * H;
          x.fillStyle = '#e8d3a4';
          x.fillRect(X + 4, Y + 112, W - 8, 40);
          x.drawImage(m, X + 11, Y, 112, 112);
          x.drawImage(m, X + 16, Y + 116, 32, 32);
          x.drawImage(m, X + 58, Y + 121, 22, 22);
          const s = document.createElement('canvas');
          s.width = s.height = 32;
          const q = s.getContext('2d');
          q.drawImage(m, 0, 0, 32, 32);
          q.globalCompositeOperation = 'source-in';
          q.fillRect(0, 0, 32, 32);
          x.drawImage(s, X + 92, Y + 116);
          x.fillStyle = '#fff';
          x.fillText(k[i], X + 6, Y + 166);
        }
        return c.toDataURL('image/jpeg', 0.9).split(',')[1];
      `,
    );
    writeFileSync('artifacts/shots/_icons.jpg', Buffer.from(j, 'base64'));
    return 'sheet';
  }
  mkdirSync(dir, { recursive: true });
  const o = await p.eval(`return window.bakeIcons(${only})`);
  let kb = 0;
  for (const [k, u] of Object.entries(o)) {
    const d = Buffer.from(u.split(',')[1], 'base64');
    kb += d.length / 1024;
    writeFileSync(`${dir}/${k}.webp`, d);
  }
  return { icons: Object.keys(o).length, kb: Math.round(kb) };
};
