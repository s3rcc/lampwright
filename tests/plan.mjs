// node tests/plan.mjs : authored maps must be walkable end to end, whatever the seed
import { createServer } from 'vite';

// the texts are gathered by Vite, so the game's files are read through it
const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error' });
const { generate } = await vite.ssrLoadModule('/src/world/mapgen.js');
const { THEMES } = await vite.ssrLoadModule('/src/world/themes.js');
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

// the ground of a Vigil: the lamp and the gifts can be reached, the middle is open, and there is room beyond the light
for (const realm in THEMES) {
  for (const theme in THEMES[realm]) {
    let wrong = 0;
    for (let s = 1; s < 26; s++) {
      const p = generate({ realm, theme, kind: 'vigil', seed: s * 977, doors: 2, level: 6 });
      const why = [];
      if (p.fell) {
        why.push('fell back');
      } else {
        const near = (x, z, r) => p.cells.filter((k) => Math.hypot(p.X(k) - x, p.Z(k) - z) < r);
        for (const [x, z] of [p.spots.lamp, ...p.spots.gifts])
          if (!near(x, z, 1.6).length) why.push(`no way to ${x} ${z}`);
        if (near(...p.spots.lamp, 3.5).length < 45) why.push('something stands beside the lamp');
        if (p.cells.length - near(...p.spots.lamp, 13).length < 60) why.push('no room outside the light');
        if (p.doors.length !== 2) why.push('a door is missing');
      }
      if (why.length) {
        wrong++;
        console.log('vigil', realm, theme, s, why.join(', '));
      }
      if (s === 1 && process.argv[2] === 'map') console.log(show(p));
    }
    console.log('vigil', realm, theme, wrong ? wrong + ' WRONG' : 'ok');
    bad += wrong;
  }
}

// the Undercroft of the Last Ferry, for one to four heroes: it gets through, and everything beside it can be reached
const { SIGNS, sizeOf } = await vite.ssrLoadModule('/src/game/run/ferry-sums.js');
const themes = Object.keys(THEMES.under).map((theme) => ['under', theme]);
for (const [t, [realm, theme]] of themes.entries()) {
  let wrong = 0;
  for (let s = 0; s < 24; s++) {
    const heads = 1 + (s % 4);
    const sign = Object.values(SIGNS)[(s + t) % 5];
    const size = sizeOf(1 + (s % 3), heads, sign);
    const basin = theme === 'pit';
    const p = generate({ realm, theme, kind: basin ? 'star' : 'river', seed: 1 + s * 977 + t, doors: basin ? 0 : 2, level: 6, size }); // prettier-ignore
    const why = [];
    if (p.fell) {
      why.push('fell back');
    } else {
      const free = (x, z, r) => p.cells.some((k) => Math.hypot(p.X(k) - x, p.Z(k) - z) < r);
      const { path, stops, coves, from, to } = p.river;
      // nothing stands in its way: the hull is 1.75 m to either side
      const beam = p.obs.filter((o) => path.some((q, m) => m >= from - 3 && m <= to + 3 && Math.hypot(q.x - o.x, q.z - o.z) < o.r + 1.7)); // prettier-ignore
      if (beam.length) why.push(`${beam.length} things on the road`);
      for (const q of stops.flatMap((q) => q.seeps)) if (!free(q.x, q.z, 1.5)) why.push('a seep out of reach');
      for (const q of coves) if (!free(q.x, q.z, 2.4)) why.push('a hoard out of reach');
      for (const q of p.spots.gifts) if (!free(q.x, q.z, 1.6)) why.push('a gift out of reach');
      if (!basin && p.doors.length !== 2) why.push('a door is missing');
      if (!basin && coves.length < size.coves - 1) why.push('too few hoards');
    }
    if (why.length) {
      wrong++;
      console.log('ferry', realm, theme, s, why.join(', '));
    }
    if (s === 1 && process.argv[2] === 'map') console.log(show(p));
  }
  console.log('ferry', realm, theme, wrong ? wrong + ' WRONG' : 'ok');
  bad += wrong;
}

// two roads: each lamp can be reached and nothing leads into the court until the gates are gone
for (const realm in THEMES) {
  for (const theme in THEMES[realm]) {
    let wrong = 0;
    let tries = 0;
    for (let s = 1; s < 26; s++) {
      const p = generate({ realm, theme, kind: 'roads', seed: s * 977, doors: 1 + (s % 3), level: 13 });
      tries += p.tries;
      const reach = (from) => new Set(p.loopSet(from.x, from.z));
      const has = (set, at) => set.has(p.near(at.x, at.z));
      const why = [];
      if (p.fell) why.push('fell back');
      else {
        const [a, b] = p.roads;
        const inside = (d) => d.x < p.court.x1 && d.z < p.court.z1;
        const goal = { x: p.doors[0].x - p.doors[0].nx * 1.8, z: p.doors[0].z - p.doors[0].nz * 1.8 };
        if (!p.doors.every(inside)) why.push('door outside the court');
        for (const { gate } of p.roads) p.obs.push({ ...gate, y: p.hAt(gate.x, gate.z), h: 3 });
        p.nav();
        const shut = reach(p.entry);
        if (!has(shut, a.lamp) || !has(shut, b.lamp)) why.push('lamp out of reach');
        if (has(shut, goal)) why.push('a way round the gates');
        p.obs.length -= 2;
        p.nav();
        const open = reach(p.entry);
        if (!has(open, goal)) why.push('no way into the court');
      }
      if (why.length) {
        wrong++;
        if (wrong === 1) console.log('two roads', theme, s * 977, why.join(', '));
      }
    }
    console.log('two roads', theme, wrong ? wrong + ' WRONG' : 'ok', 'tries', (tries / 25).toFixed(1));
    bad += wrong;
  }
}

process.exit(bad ? 1 : 0);
