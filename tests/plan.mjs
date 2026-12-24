// node tests/plan.mjs : authored maps must be walkable end to end, whatever the seed
import { createServer } from 'vite';

// the texts are gathered by Vite, so the game's files are read through it
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { generate } = await vite.ssrLoadModule('/src/world/mapgen.js');
const { STATION, HOME, PLACE, LAMPS, CRATES, SPAWN, DUMMY } = await vite.ssrLoadModule('/src/world/isle.js');

const show = (p) => {
  let s = '';
  for (let j = 0; j < p.nz; j++) {
    for (let i = 0; i < p.nx; i++) {
      const k = j * p.nx + i;
      s += p.cells.includes(k)
        ? p.hc[k]
          ? Math.min(9, Math.round(p.hc[k] / 0.4))
          : '.'
        : p.sdf(p.X(k), p.Z(k)) < 0
          ? '#'
          : ' ';
    }
    s += '\n';
  }
  return s;
};

let bad = 0;
const t0 = performance.now();
const a = generate({ realm: 'hub', kind: 'hub', seed: 77, doors: 0, level: 0 });
if (process.argv[2] === 'map') console.log(show(a));
console.log(
  'hub',
  a.fell ? 'FELL BACK' : 'ok',
  a.nx + 'x' + a.nz,
  a.cells?.length,
  'cells',
  Math.round(performance.now() - t0) + ' ms',
  'deco',
  a.place.length,
);

if (a.fell) {
  bad++;
} else {
  const S = new Set(a.cells);
  const at = (n, x, z, r = 2.4) => {
    let ok = false;
    for (const k of S) {
      if (Math.hypot(a.X(k) - x, a.Z(k) - z) < r) {
        ok = true;
        break;
      }
    }
    if (!ok) {
      bad++;
      console.log('cannot reach', n, x, z);
    }
  };
  for (const k in STATION) at(k, STATION[k][1], STATION[k][2], 2.6);
  for (const k in HOME) at(k, HOME[k][0], HOME[k][1], 2);
  for (const k in PLACE) at('place ' + k, ...PLACE[k].at, 0.7);
  LAMPS.forEach((l, i) => at('lamp' + i, ...l, 1.4));
  CRATES.forEach((l, i) => at('crate' + i, ...l, 1.4));
  DUMMY.forEach((l) => at('dummy', ...l, 1));
  at('spawn', ...SPAWN, 0.7);
}

for (const kind of ['gatehall', 'loft', 'stair', 'eye']) {
  let f = 0;
  let c = 0;
  for (let s = 1; s < 41; s++) {
    const p = generate({ realm: 'spire', theme: 'gallery', kind, seed: s * 977, doors: 1, level: 1 });
    if (p.fell) {
      f++;
      continue;
    }
    c = p.cells.length;
    for (const [x, z] of [...p.spots.gifts, p.spots.well, p.spots.who]) {
      if (!p.cells.some((k) => Math.hypot(p.X(k) - x, p.Z(k) - z) < 1.6)) {
        bad++;
        console.log(kind, s, 'spot unreachable', x, z);
      }
    }
    if (s === 1 && process.argv[2] === 'map') console.log(show(p));
  }
  console.log(kind, f ? f + ' FELL BACK' : 'ok', c, 'cells');
  bad += f;
}

{
  const p = generate({ realm: 'spire', theme: 'furnace', kind: 'boss', seed: 5, doors: 1, level: 9 });
  console.log('hall', p.fell ? 'FELL' : 'ok', p.place.length);
  if (p.fell) bad++;
}

process.exit(bad ? 1 : 0);
