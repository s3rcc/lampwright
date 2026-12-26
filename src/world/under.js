// The Undercroft: what the Last Ferry sails through. Not an island in the sky like the chambers of the realms, but rooms
// cut out of the rock, with walls round them (rock.js) and darkness between them. One map, drawn anew from its seed:
//   quay hall -> passage -> landing hall -> sluice -> passage -> lock hall
// and off the water: galleries that leave it and come back, vaults with one way in, alcoves and cells.
// A place is built like one of BUILT, and one of its halls may break through into another (a crypt into a cave).
// How long and wide it is depends on how many heroes there are (CREW in game/run/ferry-sums.js); the place itself knows
// nothing of heroes.
import { TAU, clamp, hypot } from '../core/utils.js';
import { KEEP, UP, along, aside, besides, isStraight, squared, winding } from './river.js';

const HIGH = 1.4;
const ROCK = 1.5; // metres of rock between two rooms, at least
const NECK = 1.95; // half the width of the way into a vault: the big foes fit through
const AFTER = 17; // metres from the middle of a landing to its sluice
const LATE = 9; // metres from a sluice in which there is no way round it

/**
 * square: dug along the grid by masons, not washed out by water
 * hall: from and to, half the size of a hall     pass: half the width of a passage
 * dress(p, hall): what fills a hall              line(p, path, s, pass): what lies along a passage
 */
const BUILT = {
  caverns: { hall: [10, 12.5], pass: 5.4, dress: boulders },
  catacombs: { square: true, hall: [10.5, 13], pass: 5, dress: columns, line: alcoves },
  cells: { square: true, hall: [10, 12.5], pass: 5, dress: guardhouse, line: cells },
};

// ------------------------------------------------------------ halls
/** nothing but rock within r metres? */
const solid = (p, q, r) => p.outer(q.x, q.z) > r;
const box = (p, q, a, b = a) => p.floor(q.x, q.z, a, b, 2);
const round = (p, q, r) => p.floor(q.x, q.z, r, r);

/** a round room is never quite round */
function hollow(p, q, r) {
  round(p, q, r * 0.86);
  const from = p.R(0, TAU);
  const n = p.has(0.5) ? 4 : 3;
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * TAU + p.R(-0.4, 0.4);
    const d = r * p.R(0.5, 0.68);
    round(p, { x: q.x + Math.sin(a) * d, z: q.z + Math.cos(a) * d }, r * p.R(0.48, 0.62));
  }
}

function carve(p, hall) {
  if (hall.built.square) box(p, hall, hall.a, hall.b);
  else hollow(p, hall, (hall.a + hall.b) / 2);
}

// ------------------------------------------------------------ what fills them
/** masses of rock that water has left standing: they hide what is behind them, and there is a way round each */
function boulders(p, { x, z, a }) {
  const from = p.R(0, TAU);
  for (let i = 0; i < 3; i++) {
    const t = from + (i / 3) * TAU + p.R(-0.3, 0.3);
    const r = p.R(1.5, 2.3);
    const q = { x: x + Math.sin(t) * a * 0.56, z: z + Math.cos(t) * a * 0.56 };
    if (p.sdf(q.x, q.z) > -r - 3 || besides(p.river.path, q.x, q.z).d < KEEP + r + 0.9) continue;
    p.hole(q.x, q.z, r, r * p.R(0.8, 1.2));
  }
}

/** an aisle: columns on a grid, wherever the water leaves them room */
function columns(p, { x, z, a, b }) {
  const gap = 5.2;
  for (let i = -2; i <= 2; i++) {
    for (let k = -2; k <= 2; k++) {
      if (Math.abs(i * gap) < a - 2.2 && Math.abs(k * gap) < b - 2.2) p.pillar(x + i * gap, z + k * gap, 1);
    }
  }
}

/** a block of masonry with a way round it, where the guards sat, and bars that still stand */
function guardhouse(p, { x, z, a, b }) {
  for (const s of p.has(0.5) ? [1, -1] : [-1, 1]) {
    const [w, d] = [p.R(1.6, 2.2), p.R(1.6, 2.2)];
    const q = { x: x + s * a * 0.55, z: z - s * b * 0.55 };
    if (besides(p.river.path, q.x, q.z).d < KEEP + hypot(w, d) + 0.6) continue;
    p.hole(q.x, q.z, w, d, 2);
  }
  for (const s of [-1, 1])
    p.wall(x + s * a * 0.62, z + s * b * 0.6, 2.4, p.has(0.5), { prop: 'bars', low: false, h: 2.4 });
}

/** tombs in the walls of a passage */
function alcoves(p, path, s, pass) {
  for (const side of [1, -1]) {
    const q = aside(path[s], side * (pass + 1));
    if (!isStraight(path[s]) || !p.has(0.7) || !solid(p, aside(path[s], side * (pass + 3.4)), 2.2)) continue;
    box(p, q, 1.9);
  }
}

/** cells on both sides of a passage, open towards it; before some of them half of the bars still stand */
function cells(p, path, s, pass) {
  if (!isStraight(path[s])) return;
  for (const side of [1, -1]) {
    const q = aside(path[s], side * (pass + 1.5));
    if (!solid(p, aside(path[s], side * (pass + 5)), 3)) continue;
    box(p, q, 2.1);
    if (!p.has(0.6)) continue;
    const at = aside(path[s], side * (pass + 0.1), 1.05);
    const turned = Math.abs(Math.sin(path[s].a)) < 0.5;
    p.solid(at.x, at.z, turned ? 0.2 : 1.05, turned ? 1.05 : 0.2, { prop: 'bars', turned, h: 2.4 });
  }
}

// ------------------------------------------------------------ off the water
/** a way that leaves the water at one metre and comes back at another, with rock in between. False if there is no room */
function gallery(p, path, from, to, side, built, pass) {
  const half = built.square ? 2.3 : 2.7;
  const far = pass + half + ROCK + p.R(0.6, 2);
  const way = [];
  const ends = built.square ? 0 : 5; // metres in which it turns away from the water
  for (let s = from; s <= to; s++) {
    if (built.square && !isStraight(path[s])) return false;
    const k = ends ? clamp(Math.min(s - from, to - s) / ends, 0, 1) : 1;
    way.push({ ...aside(path[s], side * far * k), inside: k === 1 });
  }
  if (way.some((q) => q.inside && !solid(p, q, half + 0.9))) return false;
  if (built.square) {
    for (const s of [from, to]) for (let d = pass; d < far; d += 2) box(p, aside(path[s], side * d), half);
  }
  way.forEach((q, i) => {
    if (i % 2 && i < way.length - 1) return;
    if (built.square) box(p, q, half);
    else round(p, q, half);
  });
  return true;
}

/** a room with one way in, and something in it. Null if there is no room for it */
function vault(p, path, s, side, built, small) {
  if (built.square && !isStraight(path[s])) return null;
  const r = small ? p.R(3.1, 3.6) : p.R(3.7, 4.7);
  let d = 6;
  while (d < 30 && !solid(p, aside(path[s], side * d), r + ROCK)) d += 0.5;
  if (d >= 30) return null;
  const c = aside(path[s], side * d);
  if (besides(path, c.x, c.z).d < d - 2) return null; // the water comes back round to it
  for (let k = KEEP + 1; k < d; k += 1.6) {
    const q = aside(path[s], side * k);
    if (p.sdf(q.x, q.z) > -2.6) {
      if (built.square) box(p, q, NECK);
      else round(p, q, NECK + 0.3);
    }
    p.kept.push([q.x, q.z, 1.7]);
  }
  if (built.square) box(p, c, r);
  else hollow(p, c, r + 0.4);
  const at = aside(path[s], side * (d + r * 0.35));
  p.kept.push([at.x, at.z, 2.2]);
  return { ...at, s };
}

/** a terrace beside the course, with one stair that leads down towards it. False if there is no room */
function terrace(p, path, q, side, wide) {
  const c = aside(q, side * wide * p.R(0.74, 0.86));
  const [w, d] = [p.R(3, 4.2), p.R(3, 4.2)];
  const area = [c.x - w, c.z - d, c.x + w, c.z + d];
  const far = (x, z, r) => besides(path, x, z).d > r;
  for (const x of [area[0], c.x, area[2]])
    for (const z of [area[1], c.z, area[3]]) if (!far(x, z, KEEP + 1.6)) return false;
  if (p.terr.some((t) => area[0] < t.x1 + 4 && area[2] > t.x0 - 4 && area[1] < t.z1 + 4 && area[3] > t.z0 - 4))
    return false;
  // nor on the way to a vault
  if (p.kept.some(([x, z, r]) => x > area[0] - r && x < area[2] + r && z > area[1] - r && z < area[3] + r))
    return false;
  const [dx, dz] = [q.x - c.x, q.z - c.z];
  const stair = Math.abs(dx) > Math.abs(dz) ? [dx > 0 ? 'x+' : 'x-', c.z] : [dz > 0 ? 'z+' : 'z-', c.x];
  const n = stair[0][0] === 'x' ? [Math.sign(dx) * (w + 1.6), 0] : [0, Math.sign(dz) * (d + 1.6)];
  // the stair has floor under it and all round it, and does not end in the water
  for (const k of [0.4, 1, 2.6]) {
    for (const o of [-2.2, 0, 2.2]) {
      const [x, z] = [c.x + n[0] * k + (n[0] ? 0 : o), c.z + n[1] * k + (n[0] ? o : 0)];
      if (p.sdf(x, z) > -1.4 || (k < 2 && !far(x, z, KEEP + 0.4))) return false;
    }
  }
  p.slab(...area, HIGH, [stair]);
  return true;
}

// ------------------------------------------------------------ the whole of it
/** metres at which a dug course turns: early, then every now and then, never at a sluice and not in the lock */
function corners(p, long, sluices) {
  const l = [];
  let t = p.R(17, 21);
  while (t < long - 14) {
    const gate = sluices.find((s) => Math.abs(s - t) < 10);
    if (gate) t = gate + 10.5;
    if (t < long - 12) l.push(Math.round(t));
    t += p.R(25, 34);
  }
  return l;
}

/** where the halls are, by metres: the quay, the landings, the lock, and one more wherever the way between is long */
function hallsOf(long, stops) {
  const fixed = [1, ...stops.map((q) => q.s), long - 3];
  const more = fixed.slice(1).flatMap((s, i) => (s - fixed[i] > 44 ? [Math.round((s + fixed[i]) / 2) + 3] : []));
  return [...fixed, ...more].sort((a, b) => a - b);
}

/**
 * @param {object} p the plan in mapgen.js
 * @param {{ theme: string, size: { long: number, bank: number, stops: number, coves: number, seeps: number } }} o
 */
export function riverRoad(p, o) {
  const { long, bank, stops: many, coves, seeps } = o.size;
  const built = BUILT[o.theme] || BUILT.caverns;
  const pass = built.pass * Math.sqrt(bank);
  if (built.square) [p.blend, p.wobble] = [0.15, 0];

  // the first landing a little before the middle; two share the road
  const stops = Array.from({ length: many }, (_, i) => ({ s: Math.round(long * (many > 1 ? 0.33 + i * 0.35 : 0.46)) }));
  const gates = stops.map(({ s }) => s + AFTER);
  const turns = built.square ? corners(p, long, gates) : [];
  const path = built.square ? squared(p, long, turns) : winding(p, long);
  p.river = { path, stops, sluices: [], coves: [], from: 6, to: long - 5 };
  for (let s = 0; s < path.length; s += 2) p.kept.push([path[s].x, path[s].z, KEEP]);

  // the halls, and the passage through all of them
  const places = hallsOf(long, stops);
  const odd = p.has(0.55) ? places[1 + ((p.r() * (places.length - 1)) | 0)] : -1; // this one is of another kind
  const others = Object.values(BUILT).filter((q) => q !== built);
  const halls = places.map((s) => {
    const size = () => p.R(...built.hall) * bank * (s === 1 || s === long - 3 ? 0.92 : 1);
    return { s, ...path[clamp(s, 0, long)], a: size(), b: size(), built: s === odd ? p.one(others) : built };
  });
  halls.forEach((h) => carve(p, h));
  for (let s = 0; s < path.length; s += 3) built.square ? box(p, path[s], pass) : round(p, path[s], pass);
  for (const t of turns) box(p, path[t], pass + 1.6); // a ferry this long needs room to come about
  p.river.sluices = gates.map((s) => ({ s, ...along(path, s), half: pass }));
  const shut = (from, to) => gates.some((s) => from < s + LATE && to > s - LATE);

  // off the water: first what is worth a way of its own, then what brings a hero round, then what is only there
  const found = p.river.coves;
  for (let i = 0; i < 90 && found.length < coves; i++) {
    const s = Math.round(p.R(9, long - 12));
    if (shut(s, s)) continue;
    const at = vault(p, path, s, p.has(0.5) ? 1 : -1, built, i > 50);
    if (at) found.push(at);
  }
  const passages = halls.slice(1).map((h, i) => [halls[i].s, h.s]);
  for (const [from, to] of passages) {
    for (let i = 0; i < 6; i++) {
      const s = Math.round(p.R(from + 4, to - 14));
      const e = s + Math.round(p.R(10, 16));
      if (e < to - 2 && !shut(s, e) && gallery(p, path, s, e, p.has(0.5) ? 1 : -1, built, pass)) break;
    }
  }
  if (built.line) for (let s = 13; s < long - 12; s += 5) if (!shut(s - 5, s + 5)) built.line(p, path, s, pass);
  halls.forEach((h) => h.built.dress(p, h));

  // terraces in the halls
  for (const h of halls) {
    for (const on of h.s < 9 ? [8] : [-3, 4]) {
      const q = path[clamp(h.s + on, 0, long)];
      for (const side of p.has(0.5) ? [1, -1] : [-1, 1]) if (p.has(0.8)) terrace(p, path, q, side, Math.min(h.a, h.b));
    }
  }

  for (const stop of stops) {
    stop.seeps = [];
    for (let i = 0; i < 180 && stop.seeps.length < seeps; i++) {
      const s = clamp(Math.round(stop.s + p.R(-10, 11)), 0, long);
      const q = aside(path[s], (p.has(0.5) ? 1 : -1) * p.R(KEEP + 2.2, built.hall[1] * bank));
      if (p.sdf(q.x, q.z) > -1.9 || p.height(q.x, q.z) || besides(path, q.x, q.z).d < KEEP + 1.6) continue;
      if (p.stairs.some((t) => q.x > t.x0 - 1.6 && q.x < t.x1 + 1.6 && q.z > t.z0 - 1.6 && q.z < t.z1 + 1.6)) continue;
      if (stop.seeps.some((t) => hypot(t.x - q.x, t.z - q.z) < (i < 90 ? 4.4 : 3.4))) continue;
      stop.seeps.push(q);
      p.kept.push([q.x, q.z, 1.8]);
    }
  }

  // broken walls along the water: something to stand behind when the shots come
  for (let s = 14; s < long - 10; s += Math.round(p.R(8, 13))) {
    const q = aside(path[s], (p.has(0.5) ? 1 : -1) * p.R(KEEP + 1.4, KEEP + 5));
    if (p.has(0.6)) p.wall(q.x, q.z, p.R(2.2, 3), p.has(0.5));
    else p.pillar(q.x, q.z, p.R(0.85, 1.05));
  }

  const last = halls.at(-1);
  const [w, d] = [last.a + 1.2, last.b + 1.2];
  p.court = p.box(last.x - w, last.z - d, last.x + w, last.z + d); // the doors are in the walls of the last hall
  // behind the ferry, in a row across the quay
  const quay = path[0];
  p.spots = { gifts: [-1, 0, 1].map((i) => aside(quay, i * 2.7, -3.6)) };
  p.start = aside(quay, 0, -6.4);
  p.kept.push([...Object.values(aside(quay, 0, -3.6)), 3.6]);
  p.must = [...found, ...stops.flatMap((q) => q.seeps), ...p.spots.gifts];
  if (stops.some((q) => q.seeps.length < seeps) || found.length < coves - 1) p.why = 'crowded';
}

/** where the star lies: a round basin, a short way in, and the shell at the far side of it */
export function starBasin(p, o) {
  const R = 14.5 * (0.6 + 0.4 * o.size.bank);
  p.floor(0, 0, R + 1, R + 1).floor(R * 0.62 + 1.5, R * 0.62 + 1.5, 9, 9);
  const from = R * 0.86;
  const path = [];
  for (let s = 0; from - s * Math.SQRT1_2 > 0; s++) {
    path.push({ x: from - s * Math.SQRT1_2, z: from - s * Math.SQRT1_2, a: UP });
  }
  for (const q of path) p.kept.push([q.x, q.z, KEEP]);
  const star = { x: -6.1, z: -6.1, r: 3.1 };
  p.kept.push([star.x, star.z, 6.2]);
  for (const s of [-1, 1]) {
    const [near, far] = [R * 0.52, R + 3];
    p.slab(s > 0 ? near : -far, s > 0 ? -far : near, s > 0 ? far : -near, s > 0 ? -near : far, HIGH, [
      s > 0 ? ['z+', R * 0.7] : ['x+', R * 0.7],
    ]);
    p.pillar(s * p.R(7, 8), s * p.R(-1, 1) + 6, p.R(0.9, 1.1));
  }
  p.river = { path, stops: [], sluices: [], coves: [], from: 5, to: path.length - 2, star };
  p.spots = { gifts: [-1, 0, 1].map((i) => ({ x: from + 1.8 + i * 2, z: from + 1.8 - i * 2 })) };
}
