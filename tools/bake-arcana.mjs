// Paints the seven stars as tarot figures:  npm run bake:arcana   (dev server on 5199).  ONLY=frost,cast limits it.
import { writeFileSync, mkdirSync } from 'node:fs';

export default async (p) => {
  const only = process.env.ONLY ? JSON.stringify(process.env.ONLY.split(',')) : 'null';
  const dir = 'src/assets/arcana';
  mkdirSync(dir, { recursive: true });
  const o = await p.eval(`const m = await import('/tools/arcana-forge.js'); return await m.bake(${only})`);
  let kb = 0;
  for (const [k, u] of Object.entries(o)) {
    const d = Buffer.from(u.split(',')[1], 'base64');
    kb += d.length / 1024;
    writeFileSync(`${dir}/${k}.webp`, d);
  }
  return { cards: Object.keys(o).length, kb: Math.round(kb) };
};
