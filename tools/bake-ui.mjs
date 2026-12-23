// Writes the interface art:  npm run bake:ui   (dev server on 5199).  ONLY=tarot,arcana limits it.
import { writeFileSync, mkdirSync } from 'node:fs';

export default async (p) => {
  mkdirSync('src/assets/ui', { recursive: true });
  const o = await p.eval(
    `return await window.bake(${process.env.ONLY ? JSON.stringify(process.env.ONLY.split(',')) : 'null'})`,
  );
  const r = {};
  for (const [k, v] of Object.entries(o)) {
    const [h, b] = v.url.split(',');
    const d = Buffer.from(b, 'base64');
    writeFileSync(`src/assets/ui/${k}.${h.includes('png') ? 'png' : 'webp'}`, d);
    r[k] = `${v.w}x${v.h} ${(d.length / 1024).toFixed(1)} KB`;
  }
  r.total = (Object.values(o).reduce((a, v) => a + v.url.length * 0.75, 0) / 1024) | 0;
  return r;
};
