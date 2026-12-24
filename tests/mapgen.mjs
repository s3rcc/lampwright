// Sweeps the chamber generator without a browser: node tests/mapgen.mjs [seeds] [--draw pattern]
import { createServer } from 'vite';

// the texts are gathered by Vite, so the game's files are read through it
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { generate, PAT } = await vite.ssrLoadModule('/src/world/mapgen.js');
const { THEMES } = await vite.ssrLoadModule('/src/world/themes.js');
const N = +(process.argv[2] || 60);
const draw = process.argv.includes('--draw') ? process.argv[process.argv.indexOf('--draw') + 1] : null;

const ascii = (p) => {
  let s = '';
  for (let j = 0; j < p.nz; j += 1) {
    for (let i = 0; i < p.nx; i++) {
      const x = p.x0 + (i + 0.5) * 0.8;
      const z = p.z0 + (j + 0.5) * 0.8;
      let c = ' ';
      if (p.sdf(x, z) < 0) {
        const h = p.hAt(x, z);
        c = p.stairs.some((q) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1)
          ? '/'
          : h > 2
            ? ':'
            : h > 0.9
              ? '-'
              : '.';
        for (const o of p.obs) {
          if (p.obD(o, x, z) < 0.3) c = o.jar ? 'u' : o.bomb ? 'B' : o.mark ? 'M' : o.r ? 'O' : '#';
        }
        for (const v of p.vents) if (Math.hypot(v.x - x, v.z - z) < 0.8) c = '^';
        for (const v of [...p.patches, ...p.whirls]) if (Math.hypot(v.x - x, v.z - z) < v.r) c = '~';
        if (Math.hypot(p.entry.x - x, p.entry.z - z) < 0.6) c = '@';
      }
      if (p.doors.some((d) => Math.hypot(d.x - x, d.z - z) < 0.9)) c = 'D';
      s += c;
    }
    s += '\n';
  }
  return s;
};

const st = {};
const t0 = performance.now();
let n = 0;
let fell = 0;
let tries = 0;
let worst = 0;
let same = 0;
const sig = new Set();

for (const realm in THEMES) {
  for (const theme in THEMES[realm]) {
    for (const pattern of draw ? [draw] : Object.keys(THEMES[realm][theme].pat)) {
      for (let s = 0; s < N; s++) {
        const o = {
          realm,
          theme,
          pattern,
          kind: draw === 'roads' ? 'roads' : 'combat',
          doors: 1 + (s % 3),
          level: s % 24,
          seed: 1000 + s * 131 + n * 7,
        };
        const a = performance.now();
        const p = generate(o);
        worst = Math.max(worst, performance.now() - a);
        n++;
        tries += p.tries;
        if (p.fell) fell++;
        const q = (st[pattern] ||= { n: 0, tries: 0, swapped: 0, area: 0, cover: 0, high: 0, jars: 0 });
        q.n++;
        q.tries += p.tries;
        if (p.pattern !== pattern) q.swapped++;
        q.area += p.area;
        q.cover += p.obs.filter((b) => !b.jar && !b.bomb).length;
        q.jars += p.obs.filter((b) => b.jar).length;
        q.high += p.cells.filter((k) => p.hc[k] > 0.9).length / p.cells.length;
        const k = p.obs.map((b) => b.x.toFixed(1) + b.z.toFixed(1)).join();
        if (sig.has(k)) same++;
        sig.add(k);
        if (s === 0) {
          const b = generate(o);
          if (JSON.stringify(b.obs) !== JSON.stringify(p.obs)) throw new Error('not deterministic');
        }
        if (draw && s < 2) console.log(realm, theme, p.pattern, 'tries', p.tries, '\n' + ascii(p));
      }
    }
  }
}

for (const kind of ['boss', 'mini', 'quiet']) {
  for (const realm in THEMES) {
    for (const theme in THEMES[realm]) {
      for (let s = 0; s < 20; s++) {
        const p = generate({
          realm,
          theme,
          kind,
          doors: kind === 'quiet' ? 1 + (s % 2) : 1,
          level: 8,
          seed: s * 77 + 5,
        });
        if (p.fell || p.doors.length < 1) {
          fell++;
          console.log('fell', kind, realm, theme, s);
        }
      }
    }
  }
}

console.table(
  Object.fromEntries(
    Object.entries(st).map(([k, q]) => [
      k,
      {
        rooms: q.n,
        triesAvg: +(q.tries / q.n).toFixed(2),
        swapped: q.swapped,
        area: Math.round(q.area / q.n),
        cover: +(q.cover / q.n).toFixed(1),
        jars: +(q.jars / q.n).toFixed(1),
        highPct: Math.round((100 * q.high) / q.n),
      },
    ]),
  ),
);
console.log({
  rooms: n,
  fallbacks: fell,
  triesAvg: +(tries / n).toFixed(2),
  worstMs: +worst.toFixed(1),
  avgMs: +((performance.now() - t0) / n).toFixed(1),
  duplicates: same,
});
await vite.close();
