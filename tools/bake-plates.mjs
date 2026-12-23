// Traces every drawing for the woodcut pack:  npm run bake:plates   (dev server on 5199), then python tools/print/cut.py
// ONLY=icons or ui or arcana, or names (a star's name traces its eight cards), limits it. The tracings are only a step on the way and stay in node_modules/.cache/plates.
import { writeFileSync, mkdirSync } from 'node:fs';

const DIR = 'node_modules/.cache/plates';

export default async (p) => {
  const want = process.env.ONLY?.split(',') || ['icons', 'ui', 'arcana'];
  const names = want.filter((w) => !['icons', 'ui', 'arcana'].includes(w));
  const only = names.length ? JSON.stringify(names) : 'null';
  const stars = names.length && names.every((n) => /^(dawn|ember|frost|moth|storm|thorn|tide)(-|$)/.test(n));
  const n = {};
  for (const [kind, js] of [
    ['icons', `(await import('/tools/icon-forge.js')).bake`],
    ['ui', `(await import('/tools/ui-forge.js')).bake`],
    ['arcana', `(await import('/tools/arcana-forge.js')).bake`],
  ]) {
    if (names.length ? stars && kind !== 'arcana' : !want.includes(kind)) continue;
    mkdirSync(`${DIR}/${kind}`, { recursive: true });
    await p.eval(`window.PLATES = true; window.OUT = await (${js})(${only}); window.PLATES = false;`);
    const l = await p.eval('return Object.keys(window.OUT)');
    n[kind] = l.length;
    const step = kind === 'arcana' ? 2 : 12; // the big ones a few at a time
    for (let i = 0; i < l.length; i += step) {
      const o = await p.eval(
        `return ${JSON.stringify(l.slice(i, i + step))}.map((k) => window.OUT[k].url || window.OUT[k])`,
      );
      o.forEach((v, j) => {
        const f = `${DIR}/${kind}/${l[i + j]}`;
        for (const q of ['ids', 'pics'])
          if (v[q]) writeFileSync(`${f}.${q}.png`, Buffer.from(v[q].split(',')[1], 'base64'));
        writeFileSync(`${f}.json`, JSON.stringify({ k: v.k, list: v.list, pics: !!v.pics }));
      });
    }
  }
  return n;
};
