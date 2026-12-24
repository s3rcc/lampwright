// Writes the pictures of the emote wheel:  npm run bake:signs   (dev server on 5199)
import { readdirSync, writeFileSync } from 'node:fs';

export default async (p) => {
  const faces = readdirSync('tools/signs')
    .filter((f) => f.endsWith('.svg'))
    .map((f) => f.slice(4, -4));
  const o = await p.eval(`return (await import('/tools/signs/signs.js')).bake(${JSON.stringify(faces)})`);
  for (const [k, u] of Object.entries(o)) {
    writeFileSync(`src/assets/icons/${k}.webp`, Buffer.from(u.split(',')[1], 'base64'));
  }
  return { signs: Object.keys(o).length };
};
