// Chamber generator. Seed in, plan out: footprint, terraces, stairs, cover, hazards, doors and entrance.
// Pure, so it can be tested in node.
// Order: pattern (authored idea, random numbers) -> mirror/turn -> bake grid -> contour, doors, entrance ->
// cover -> set pieces -> prove it can be walked -> retry or fall back.
import { Field, CELL, within } from './field.js';
import { THEMES } from './themes.js';
import { isle } from './isle.js';
import { LANDINGS, spireHall } from './spire.js';
import { twoRoads } from './roads.js';
import { lampGround } from './vigil.js';
import { riverRoad, starBasin } from './under.js';
import { hangTorches } from './rock.js';
import { rng, hypot, TAU, lerp } from '../core/utils.js';

// Metrics, from the hero: dash 5.1 units, run 6.9 units a second, melee reach about 2.6.
export const M = {
  gap: 2.7,
  edge: 1.7,
  door: 3.9,
  entry: 4.6,
  ledge: 1.5,
  stairW: 3.2,
  stairRun: 3.2,
  h1: 1.4,
  h2: 2.6,
  walker: 0.95,
};

const snap = (v) => Math.round(v / CELL) * CELL;

class Plan extends Field {
  constructor(r, theme) {
    super();
    this.r = r;
    this.theme = theme;
    this.ph = [r() * 9, r() * 9];
    const a = (r() * 8) | 0;
    this.m = [
      [1, 0, 0, 1],
      [-1, 0, 0, 1],
      [1, 0, 0, -1],
      [-1, 0, 0, -1],
      [0, 1, 1, 0],
      [0, -1, 1, 0],
      [0, 1, -1, 0],
      [0, -1, -1, 0],
    ][a];
    this.place = [];
    this.solids = [];
    this.zones = [];
    this.vents = [];
    this.patches = [];
    this.sweeps = [];
    this.whirls = [];
    this.mark = null;
    this.lampsAt = [];
    this.kept = []; // [x, z, r]: cover and hazards stay out of here
    this.orn = null;
  }

  R(a, b) {
    return a + this.r() * (b - a);
  }

  one(l) {
    return l[(this.r() * l.length) | 0];
  }

  has(p) {
    return this.r() < p;
  }

  t(x, z) {
    const m = this.m;
    return [m[0] * x + m[1] * z, m[2] * x + m[3] * z];
  }

  t2(a, b) {
    return this.m[0] ? [a, b] : [b, a];
  }

  floor(x, z, rx, rz, box = 0) {
    this.shapes.push([...this.t(x, z), ...this.t2(rx, rz), box]);
    return this;
  }

  hole(x, z, rx, rz, box = 0) {
    this.holes.push([...this.t(x, z), ...this.t2(rx, rz), box]);
    return this;
  }

  box(x0, z0, x1, z1) {
    const a = this.t(snap(x0), snap(z0));
    const b = this.t(snap(x1), snap(z1));
    return {
      x0: Math.min(a[0], b[0]),
      z0: Math.min(a[1], b[1]),
      x1: Math.max(a[0], b[0]),
      z1: Math.max(a[1], b[1]),
    };
  }

  /** raised slab; stairs: list of [side, along] where side is x+ x- z+ z- in pattern space */
  slab(x0, z0, x1, z1, h, stairs = [], base = 0, w = M.stairW) {
    x0 = snap(x0);
    x1 = snap(x1);
    z0 = snap(z0);
    z1 = snap(z1);
    this.terr.push({ ...this.box(x0, z0, x1, z1), h });
    const run = snap(((h - base) / 1.4) * M.stairRun);
    const hw = snap(w / 2);
    for (const [side, at] of stairs) {
      const c = snap(at);
      const s = side[1] === '+' ? 1 : -1;
      const X = side[0] === 'x';
      const b = X
        ? this.box(s > 0 ? x1 : x0 - run, c - hw, s > 0 ? x1 + run : x0, c + hw)
        : this.box(c - hw, s > 0 ? z1 : z0 - run, c + hw, s > 0 ? z1 + run : z0);
      const [dx, dz] = X ? this.t(-s, 0) : this.t(0, -s);
      this.stairs.push({ ...b, h0: base, h1: h, dx, dz });
    }
    return this;
  }

  /** cover. len along x (or z when turned) */
  wall(x, z, len, turned = false, o = {}) {
    const [X, Z] = this.t(x, z);
    const t = this.m[0] ? turned : !turned;
    this.want.push({
      x: X,
      z: Z,
      hx: t ? 0.42 : len / 2,
      hz: t ? len / 2 : 0.42,
      turned: t,
      h: 1.15,
      low: true,
      prop: this.one(this.theme.wall),
      ...o,
    });
    return this;
  }

  pillar(x, z, s = 1, o = {}) {
    const [X, Z] = this.t(x, z);
    this.want.push({ x: X, z: Z, r: 0.8 * s, h: 3, s, prop: this.one(this.theme.col), ...o });
    return this;
  }

  center(x, z) {
    this.mark = this.t(x, z);
    return this;
  }

  // ---- authored maps: furniture, solids and coloured ground are laid down by hand (isle.js, spire.js)
  /**
   * one prop, merged into the scenery. o: {yaw, s, y (above the ground), at (absolute height), tint, sx, on:
   * a save condition}
   */
  deco(n, x, z, o = {}) {
    const [X, Z] = this.t(x, z);
    const yaw = o.yaw || 0;
    this.place.push({ ...o, n, x: X, z: Z, yaw: this.m[0] ? yaw : Math.PI / 2 - yaw });
    return this;
  }

  /** something you cannot walk through: a circle (r) or a box (hx, hz) */
  solid(x, z, a, b, o = {}) {
    const [X, Z] = this.t(x, z);
    const q = b === undefined ? null : this.t2(a, b);
    this.solids.push({ x: X, z: Z, ...(q ? { hx: q[0], hz: q[1] } : { r: a }), h: 3, ...o });
    return this;
  }

  /** a row of 2.4-long pieces from one point to another, facing yaw, with one solid for the whole row */
  row(n, x0, z0, x1, z1, yaw, o = {}) {
    const L = Math.abs(x1 - x0) + Math.abs(z1 - z0);
    const X = Math.abs(x1 - x0) > 0.1;
    const c = Math.max(1, Math.round(L / 2.4));
    const sx = L / (c * 2.4);
    const l = Array.isArray(n) ? n : [n];
    for (let i = 0; i < c; i++) {
      const t = (i + 0.5) / c;
      if (l[i % l.length]) {
        this.deco(l[i % l.length], x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, { ...o, yaw, sx });
      }
    }
    if (!o.ghost) {
      this.solid((x0 + x1) / 2, (z0 + z1) / 2, X ? L / 2 : 0.3, X ? 0.3 : L / 2, {
        low: !!o.low,
        h: o.low ? 0.9 : 3,
      });
    }
    return this;
  }

  /** tint a patch of ground: [r, g, b], hot 0-1 opens glowing cracks */
  zone(x0, z0, x1, z1, tint, hot = 0) {
    this.zones.push({ ...this.box(x0, z0, x1, z1), tint, hot });
    return this;
  }
}

// ------------------------------------------------------------ patterns: each asks a different spatial question
const PAT = {
  court(p) {
    // colonnade: break lines of sight around an open middle, two high corners
    const a = p.R(12.5, 14.5);
    const b = p.R(11.5, 13);
    p.floor(0, 0, a, b, 1);
    if (p.has(0.5)) p.floor(0, -b, 6.5, 4.5);
    const n = p.has(0.5) ? 3 : 2;
    const X = a * 0.52;
    const Z = b * 0.5;
    for (let i = 0; i < n; i++) {
      for (const s of [-1, 1]) p.pillar(lerp(-X, X, n === 1 ? 0.5 : i / (n - 1)), s * Z, p.R(0.9, 1.1));
    }
    if (n === 2) for (const s of [-1, 1]) p.wall(0, s * Z, p.R(2.4, 3.2));
    p.slab(-a - 2, -b - 2, -a + 5.6, -b + 5.6, 1.4, [[p.has(0.5) ? 'x+' : 'z+', p.has(0.5) ? -b + 3.2 : -a + 3.2]]);
    fixStair(p, -a + 3, -b + 3);
    if (p.has(0.55)) {
      p.slab(a - 5.6, b - 5.6, a + 2, b + 2, 1.4, [['x-', b - 3.2]]);
    }
    p.center(0, 0);
  },

  dais(p) {
    // king of the hill: a stage with stairs on several sides and a broken outer ring of cover
    const a = p.R(13.5, 15);
    const b = p.R(12.5, 14);
    const w = p.R(4, 5.4);
    const d = p.R(3.2, 4.4);
    p.floor(0, 0, a, b, p.has(0.3) ? 1 : 0);
    const s = [
      ['x+', 0],
      ['z+', 0],
      ['x-', 0],
      ['z-', 0],
    ].filter((_, i) => i < 2 || p.has(0.55));
    p.slab(-w, -d, w, d, 1.4, s);
    const q = p.R(0, 1);
    for (let i = 0; i < 6; i++) {
      const k = (i / 6 + q / 6) * TAU;
      if (p.has(0.75)) p.wall(Math.sin(k) * a * 0.7, Math.cos(k) * b * 0.7, p.R(2, 2.8), i % 2 === 1);
    }
    p.center(0, 0);
  },

  split(p) {
    // two levels, one ledge between: hold the high ground or flank by the far stair
    const a = p.R(14.5, 16.5);
    const b = p.R(11, 12.5);
    const c = p.R(-2.5, 1);
    p.floor(0, 0, a, b, 1);
    if (p.has(0.5)) p.floor(-a + 4, 0, 7, b + 2.5);
    const z = p.R(5, b - 4.4);
    p.slab(-a - 3, -b - 5, c, b + 5, 1.4, [
      ['x+', -z],
      ['x+', z],
    ]);
    p.wall(c - 4.2, 0, p.R(2.4, 3.4), true).wall(c + 6.6, p.R(-1.5, 1.5), p.R(2.4, 3.4), true);
    p.center(-a * 0.55, 0);
  },

  hill(p) {
    // two storeys: every step up is safer from shots and further from the exit
    const a = p.R(14.5, 16);
    const b = p.R(13.5, 14.5);
    p.floor(0, 0, a, b);
    const w = p.R(7.8, 8.8);
    const d = p.R(6, 7);
    const k = p.has(0.5) ? 1 : -1;
    p.slab(-w, -d, w, d, 1.4, [['z+', k * (w - 3.4)], ['z-', -k * (w - 3.4)], ...(p.has(0.5) ? [['x+', 0]] : [])]);
    p.slab(-w, -d, -w + 7.2, d - 4.8 + p.R(0, 1.6), 2.6, [['x+', -d + 2.4]], 1.4);
    p.center(-w + 3.4, -1.4);
    p.pillar(3.6, 2.2, 0.8);
  },

  isles(p) {
    // two rooms, two bridges: thin the pack at a crossing, never get sealed in
    const g = p.R(9, 10);
    const rx = p.R(7.2, 8.2);
    const rz = p.R(10, 11.5);
    const z = p.R(5, 6);
    p.floor(-g, 0, rx, rz)
      .floor(g, 0, rx, rz, p.has(0.5) ? 1 : 0)
      .floor(0, -z, 4.5, 2.2, 1)
      .floor(0, z, 4.5, 2.2, 1);
    p.slab(-g - rx - 3, -4, -g - 1.6, 4, 1.4, [['x+', 0]]);
    p.wall(g, 0, p.R(2.6, 3.4), true)
      .pillar(g + 3, -5)
      .pillar(g + 3, 5);
    p.center(-g - 4.6, 0);
  },

  ring(p) {
    // a loop around a pit: always a way out, always a way for them round
    const a = p.R(14, 15.5);
    const b = p.R(13, 14.5);
    p.floor(0, 0, a, b);
    const rx = p.R(4.4, 5.4);
    const rz = p.R(4, 5);
    if (p.has(0.55)) {
      p.hole(-rx * 0.5 - 2, 0, rx * 0.55, rz).hole(rx * 0.5 + 2, 0, rx * 0.55, rz);
    } else {
      p.hole(0, 0, rx, rz, p.has(0.4) ? 1 : 0);
    }
    p.slab(
      -a - 2,
      -4.2,
      -a + 5,
      4.2,
      1.4,
      [
        ['z+', -a + 3],
        ['z-', -a + 3],
      ].slice(0, p.has(0.6) ? 2 : 1),
    );
    for (const [x, z] of [
      [0, -b * 0.68],
      [0, b * 0.68],
      [a * 0.72, 0],
    ]) {
      if (p.has(0.75)) p.has(0.5) ? p.pillar(x, z) : p.wall(x, z, 2.4, x !== 0);
    }
    p.center(-a + 2.6, 0);
  },

  nave(p) {
    // a long hall with aisles: pillars make lanes, the altar end looks down on all of it
    const a = p.R(16, 17.5);
    const b = p.R(8.6, 9.8);
    p.floor(0, 0, a, b, 1);
    for (const s of [-1, 1]) if (p.has(0.75)) p.floor(p.R(-3, 5), s * b, p.R(5, 6), 4.6);
    p.slab(-a - 2, -b - 6, -a + 6.4, b + 6, 1.4, [['x+', 0]], 0, 4.8);
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        if (i < 2 || p.has(0.6)) p.pillar(-a + 12.8 + i * 5.4, s * b * 0.42, p.R(0.85, 1));
      }
    }
    p.center(-a + 3, 0);
  },

  maze(p) {
    // garden walls on a grid with half the pieces missing: short sight, many corners
    const a = p.R(13.5, 15);
    const b = p.R(12.5, 14);
    const G = 6.2;
    p.floor(0, 0, a, b, 1);
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        if (!i && !j) continue;
        if (p.has(0.72)) {
          const t = p.has(0.5);
          const o = p.R(-0.8, 0.8);
          p.wall(i * G + (t ? 0 : o), j * G + (t ? o : 0), p.R(2.6, 3.8), t);
        }
      }
    }
    if (p.has(0.6)) p.slab(-a - 2, -b - 2, -a + 4.8, -b + 6.4, 1.4, [['x+', -b + 3.4]]);
    p.center(0, 0);
  },

  causeway(p) {
    // three landings in a zigzag, the middle one raised
    const w = p.R(7.2, 8.2);
    p.floor(-9.5, -6.5, w, w - 0.6)
      .floor(0, 0, 7.8, 7.4, 1)
      .floor(9.5, 6.5, w, w - 0.6);
    p.slab(-4, -3.2, 4, 3.2, 1.4, [
      ['x-', -0.4],
      ['x+', 0.4],
    ]);
    p.wall(-10.5, -6.5, 2.8, p.has(0.5)).wall(10.5, 6.5, 2.8, p.has(0.5));
    p.center(0, 0);
  },

  cross(p) {
    // four arms around a hub: hold the hub and you are open on every side
    const L = p.R(14.5, 16.5);
    const w = p.R(5.8, 6.8);
    p.floor(0, 0, L, w, 1)
      .floor(0, 0, w, L - 1, 1)
      .floor(0, 0, 9, 9);
    p.slab(-L - 2, -w - 2, -L + 5.2, w + 2, 1.4, [['x+', 0]]);
    if (p.has(0.6)) p.slab(L - 5.2, -w - 2, L + 2, w + 2, 1.4, [['x-', 0]]);
    for (const [x, z] of [
      [-5, -5],
      [5, 5],
      [5, -5],
      [-5, 5],
    ]) {
      p.pillar(x, z, p.R(0.9, 1.05));
    }
    p.center(0, 0);
  },

  keep(p) {
    // a broken square inside the room: a fort with four gates
    const a = p.R(13.5, 15);
    const b = p.R(13, 14);
    p.floor(0, 0, a, b, p.has(0.5) ? 1 : 0);
    const q = p.R(5.2, 6);
    const l = p.R(2.4, 2.9);
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        p.wall(k * (q - l * 0.55), s * q, l);
        if (p.has(0.7)) p.wall(s * (q + 0.6), k * (q - l * 0.9), l * 0.8, true);
      }
    }
    if (p.has(0.5)) {
      p.slab(-2.4, -2.4, 2.4, 2.4, 1.4, [
        ['z+', 0],
        ['z-', 0],
      ]);
    }
    p.center(0, 0);
  },

  terrace(p) {
    // a raised back wall with two stairs and an outcrop: they shoot down, you go up
    const a = p.R(14, 16);
    const b = p.R(12, 13.5);
    const c = p.R(-4.8, -3.2);
    p.floor(0, 0, a, b, p.has(0.5) ? 1 : 0);
    p.floor(0, -b * 0.55, a * 0.8, 7, 1);
    p.slab(-a - 3, -b - 6, a + 3, c, 1.4, [
      ['z+', -a * 0.55],
      ['z+', a * 0.55],
    ]);
    p.slab(-3.2, c, 3.2, c + p.R(2.4, 4), 1.4);
    p.wall(-5.4, 5, 2.8).wall(5.4, 5, 2.8);
    p.center(0, -b * 0.62);
  },

  crescent(p) {
    // a bent floor with the bite taken out: sight across, no walk across
    const a = p.R(15, 16.5);
    const b = p.R(13.5, 14.5);
    p.floor(0, 0, a, b);
    p.hole(p.R(3, 5), b * 0.62, p.R(5.4, 6.4), p.R(6.4, 7.6));
    p.slab(-4, -b - 2, 4, -b + 6.4, 1.4, [
      ['x-', -b + 3.6],
      ['x+', -b + 3.6],
    ]);
    p.pillar(-a * 0.6, 1)
      .pillar(a * 0.68, -1.5)
      .wall(-a * 0.45, b * 0.5, 2.6, true);
    p.center(0, -b + 3.6);
  },
};

/** a corner slab's single stair must meet its own middle */
function fixStair(p, x, z) {
  const s = p.stairs.pop();
  const t = p.terr.at(-1);
  if (!s) return;
  const X = s.dx !== 0;
  const [cx, cz] = p.t(snap(x), snap(z));
  const hw = 1.6;
  if (X) {
    s.z0 = cz - hw;
    s.z1 = cz + hw;
  } else {
    s.x0 = cx - hw;
    s.x1 = cx + hw;
  }
  if (X ? s.z0 >= t.z0 && s.z1 <= t.z1 : s.x0 >= t.x0 && s.x1 <= t.x1) {
    p.stairs.push(s);
  } else {
    p.stairs.push(s);
  }
}

// ------------------------------------------------------------ contour, doors, entrance
function contour(p) {
  const { nx, nz, x0, z0 } = p;
  const C = CELL;
  const W = nx + 1;
  const F = (p.F = new Float32Array(W * (nz + 1)));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) F[j * W + i] = p.sdf(x0 + i * C, z0 + j * C);
  const segs = (p.segs = []);
  const tris = (p.cellsP = []);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const c = [
        [i, j],
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
      ];
      const v = c.map(([a, b]) => F[b * W + a]);
      if (v.every((q) => q > 0)) continue;
      const pts = [];
      const cut = [];
      const w = (q) => [x0 + q[0] * C, z0 + q[1] * C];
      for (let k = 0; k < 4; k++) {
        const a = c[k];
        const b = c[(k + 1) % 4];
        const va = v[k];
        const vb = v[(k + 1) % 4];
        if (va <= 0) pts.push(w(a));
        if (va <= 0 !== vb <= 0) {
          const t = va / (va - vb);
          const A = w(a);
          const B = w(b);
          const q = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
          pts.push(q);
          cut.push([q, va <= 0]);
        }
      }
      tris.push({ i, j, pts });
      if (cut.length === 2) {
        const [a, b] = cut[0][1] ? [cut[0][0], cut[1][0]] : [cut[1][0], cut[0][0]];
        segs.push([a, b]);
      }
    }
  }
  p.edge = segs.map(([a, b]) => {
    const x = (a[0] + b[0]) / 2;
    const z = (a[1] + b[1]) / 2;
    const h = 0.1;
    let gx = p.sdf(x + h, z) - p.sdf(x - h, z);
    let gz = p.sdf(x, z + h) - p.sdf(x, z - h);
    const l = hypot(gx, gz) || 1;
    gx /= l;
    gz /= l;
    return {
      x,
      z,
      nx: gx,
      nz: gz,
      back: -(gx + gz) * Math.SQRT1_2,
      pit: p.outer(x, z) < -0.7,
      y: p.hAt(x - gx * 0.3, z - gz * 0.3),
    };
  });
}

function doors(p, want) {
  p.doors = [];
  if (!want) return true;
  if (p.doorAt) {
    const [x, z, nx, nz] = p.doorAt;
    p.doors.push({ x, z, yaw: Math.atan2(-nx, -nz), nx, nz, y: p.hAt(x - nx * 1.2, z - nz * 1.2) });
    return true;
  }
  const onStair = (e) => p.stairs.some((s) => e.x > s.x0 - 2 && e.x < s.x1 + 2 && e.z > s.z0 - 2 && e.z < s.z1 + 2);
  const back = p.edge
    .filter((e) => !p.court || within([p.court], e.x, e.z))
    .filter((e) => !e.pit && e.back > 0.7 && !onStair(e) && p.free(e.x - e.nx * 1.8, e.z - e.nz * 1.8, 1.1))
    .map((e) => ({ ...e, s: (e.x - e.z) * Math.SQRT1_2 }))
    .sort((a, b) => a.s - b.s);
  if (!back.length) return false;
  const lo = back[0].s;
  const hi = back[back.length - 1].s;
  for (let i = 0; i < want; i++) {
    const t = want === 1 ? (lo + hi) / 2 : lerp(lo + 1.6, hi - 1.6, i / (want - 1));
    let best = null;
    let bd = 1e9;
    for (const e of back) {
      const d = Math.abs(e.s - t) - (e.back - 0.7) * 2;
      if (d < bd && p.doors.every((q) => hypot(q.x - e.x, q.z - e.z) > 4.6)) {
        bd = d;
        best = e;
      }
    }
    if (best) {
      p.doors.push({
        x: best.x,
        z: best.z,
        yaw: Math.atan2(-best.nx, -best.nz),
        nx: best.nx,
        nz: best.nz,
        y: best.y,
      });
    }
  }
  return p.doors.length === want;
}

function entrance(p) {
  if (p.start) return (p.entry = p.start);
  let b = null;
  let bs = -1e9;
  for (let k = 0; k < p.walk.length; k++) {
    if (!p.walk[k]) continue;
    const x = p.X(k);
    const z = p.Z(k);
    if (!p.free(x, z, 1.5)) continue;
    const s = x + z - Math.abs(x - p.cx - (z - p.cz)) * 0.25 - p.hc[k] * 2;
    if (s > bs) {
      bs = s;
      b = { x, z };
    }
  }
  return (p.entry = b);
}

// ------------------------------------------------------------ cover and set pieces
const half = (o) => o.r || Math.max(o.hx, o.hz);

function clear(p, x, z, r, o = {}) {
  if (p.sdf(x, z) > -(r + (o.edge ?? M.edge))) return false;
  const g = p.hAt(x, z);
  const n = 10;
  const q = r + (o.ledge ?? M.ledge);
  if (p.top) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      if (Math.abs(p.hAt(x + Math.sin(a) * q, z + Math.cos(a) * q) - g) > 0.05) return false;
    }
  }
  for (const s of p.stairs) {
    if (x > s.x0 - r - 2.1 && x < s.x1 + r + 2.1 && z > s.z0 - r - 2.1 && z < s.z1 + r + 2.1) return false;
  }
  for (const b of p.obs) if (Math.abs(b.y - g) < 1 && p.obD(b, x, z) < r + (o.gap ?? M.gap)) return false;
  for (const v of p.vents) if (hypot(v.x - x, v.z - z) < r + 2.6) return false;
  for (const v of [...p.patches, ...p.whirls]) if (hypot(v.x - x, v.z - z) < r + v.r + 0.8) return false;
  if (p.kept.some((k) => hypot(k[0] - x, k[1] - z) < r + k[2])) return false;
  if (p.doors.some((d) => hypot(d.x - x, d.z - z) < r + (o.door ?? M.door))) return false;
  return hypot(p.entry.x - x, p.entry.z - z) > r + (o.entry ?? M.entry);
}

function spot(p, r, o, tries = 40) {
  for (let i = 0; i < tries; i++) {
    const k = (p.r() * p.walk.length) | 0;
    if (!p.walk[k]) continue;
    const x = p.X(k) + p.R(-0.4, 0.4);
    const z = p.Z(k) + p.R(-0.4, 0.4);
    if (o?.near && hypot(x - o.near[0], z - o.near[1]) > o.nr) continue;
    if (clear(p, x, z, r, o)) return { x, z };
  }
  return null;
}

const put = (p, o) => {
  o.y = p.hAt(o.x, o.z);
  p.obs.push(o);
  return o;
};

function furnish(p, th, o) {
  const quiet = o.kind === 'quiet' || o.kind === 'hub' || o.kind in LANDINGS;
  const boss = o.kind === 'boss';
  let area = 0;
  for (const w of p.walk) area += w * CELL * CELL;
  p.area = area;
  if (!quiet && !boss && p.mark && p.has(0.75)) {
    const [x, z] = p.mark;
    if (clear(p, x, z, 1.25, { gap: 2.4, ledge: 1.2 })) {
      put(p, { x, z, r: 1.15, h: 2.6, prop: th.mark, s: 1, mark: true });
    }
  }
  for (const c of p.want) {
    if (clear(p, c.x, c.z, half(c) * 0.8, { gap: c.r ? 2.2 : 1.9, edge: 1.4, ledge: 1.1 })) {
      put(p, c);
    }
  }
  if (quiet) return;
  if (boss) {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + p.R(-0.12, 0.12);
      put(p, { x: Math.sin(a) * 10.4, z: Math.cos(a) * 10.4, r: 0.8, h: 3, s: 1, prop: th.col[0], brk: 2 });
    }
    return;
  }
  const target = area / 34;
  let n = p.obs.length;
  for (let i = 0; i < 30 && n < target; i++) {
    if (p.has(0.42)) {
      const s = p.R(0.85, 1.05);
      const q = spot(p, 0.8 * s, {}, 12);
      if (q) {
        put(p, { ...q, r: 0.8 * s, s, h: 3, prop: p.one(th.col) });
        n++;
      }
    } else {
      const len = p.R(2.2, 3.3);
      const t = p.has(0.5);
      const q = spot(p, len * 0.45, {}, 12);
      if (q) {
        put(p, {
          ...q,
          hx: t ? 0.42 : len / 2,
          hz: t ? len / 2 : 0.42,
          turned: t,
          h: 1.15,
          low: true,
          prop: p.one(th.wall),
        });
        n++;
      }
    }
  }
  // breakables in small clusters, some volatile
  const jars = 3 + ((p.r() * 3) | 0);
  for (let i = 0; i < jars; i++) {
    const q = spot(p, 0.5, { gap: 1.0, edge: 0.7, ledge: 0.9, entry: 3, door: 3 });
    if (!q) continue;
    const m = 1 + ((p.r() * 3) | 0);
    const a = p.r() * TAU;
    for (let k = 0; k < m; k++) {
      const x = q.x + Math.sin(a + k * 2.1) * (k ? 0.95 : 0);
      const z = q.z + Math.cos(a + k * 2.1) * (k ? 0.95 : 0);
      if (k && !clear(p, x, z, 0.4, { gap: 0.1, edge: 0.4, ledge: 0.6, entry: 3, door: 3 })) continue;
      put(p, { x, z, r: 0.42, h: 1, s: p.R(0.85, 1.1), prop: th.jar, brk: 1, jar: true });
    }
  }
  const haz = th.haz;
  const bombs = th.bomb ? haz.filter((h) => h === 'pod').length + 1 + ((p.r() * 2) | 0) : 0;
  for (let i = 0; i < bombs; i++) {
    const q = spot(p, 0.6, { gap: 1.8, edge: 1.2 });
    if (q) put(p, { ...q, r: 0.55, h: 1.1, s: 1, prop: th.bomb, brk: 1, bomb: true });
  }
  const heavy = Math.min(1, 0.45 + o.level * 0.05);
  for (const h of haz) {
    if (!p.has(heavy)) continue;
    if (h === 'vent') {
      for (let i = 0, m = 2 + ((p.r() * 3) | 0); i < m; i++) {
        const q = spot(p, 1.5, { gap: 0.7, edge: 0.6 });
        if (q) p.vents.push({ ...q, r: 1.6, ph: p.r() * 4 });
      }
    } else if (h === 'bramble' || h === 'spores') {
      for (let i = 0, m = 1 + ((p.r() * 2) | 0); i < m; i++) {
        const r = p.R(1.7, 2.5);
        const q = spot(p, r, { gap: 0.4, edge: 0.3 });
        if (q) p.patches.push({ ...q, r, kind: h });
      }
    } else if (h === 'whirl') {
      const q = spot(p, 2.4, { gap: 0.8, edge: 0.8 }, 80);
      if (q) p.whirls.push({ ...q, r: 2.6 });
    } else if (h === 'sweep') {
      const c = p.obs.find((b) => b.mark) || p.obs.find((b) => b.r > 0.7 && b.h > 2 && p.sdf(b.x, b.z) < -6);
      if (c && !p.sweeps.length) {
        p.sweeps.push({
          x: c.x,
          z: c.z,
          y: c.y,
          len: p.R(5.5, 7),
          dir: p.has(0.5) ? 1 : -1,
          ph: p.r() * TAU,
        });
      }
    }
  }
}

/** everything reachable from the entrance and able to come back, wide enough for the big foes */
function prove(p) {
  p.nav(p.bare ? 0.7 : M.walker);
  const all = p.walk.reduce((a, b) => a + b, 0);
  const L = p.loopSet(p.entry.x, p.entry.z);
  if (all < 260 || L.length < all * 0.93) {
    p.why = `reach ${L.length}/${all}`;
    return false;
  }
  const S = new Set(L);
  const near = (x, z) => {
    const k = p.near(x, z);
    return k >= 0 && S.has(k);
  };
  if (!p.doors.every((d) => near(d.x - d.nx * 1.8, d.z - d.nz * 1.8))) return false;
  if (p.must?.some((q) => !near(q.x, q.z))) {
    p.why = 'apart';
    return false;
  }
  for (const s of p.stairs) {
    const X = (s.x0 + s.x1) / 2;
    const Z = (s.z0 + s.z1) / 2;
    if (p.sdf(X, Z) > -1.3 || !near(X, Z)) {
      p.why = `stair ${X},${Z}`;
      return false;
    }
  }
  p.cells = L;
  p.nav(0.55);
  return true;
}

const HUB = { wall: ['crate'], col: ['crate'], haz: [], pat: {} };

const NEUTRAL = {
  hub: isle,
  ...LANDINGS,

  boss: (p, o) => {
    p.floor(0, 0, 16.2, 16.2);
    if (o.realm === 'spire') spireHall(p, o.theme);
  },

  quiet: (p) => p.floor(0, 0, 9.4, 7.9).center(0, 0),

  roads: twoRoads,
  vigil: lampGround,
  river: riverRoad,
  star: starBasin,

  mini: (p) => {
    p.floor(0, 0, 13.6, 12.6);
    for (const s of [-1, 1]) p.pillar(s * 8.2, -s * 3).wall(s * 2, s * 8, 2.6);
  },

  plain: (p) => p.floor(0, 0, 13, 12, 1).wall(-5, 0, 2.8, true).wall(5, 0, 2.8, true),
};

export function attempt(seed, o, pat) {
  const th = THEMES[o.realm]?.[o.theme] || HUB;
  const p = new Plan(rng(seed), th);
  p.want = [];
  p.pattern = pat;
  p.rock = o.realm === 'under';
  if (!PAT[pat]) p.m = [1, 0, 0, 1];
  (PAT[pat] || NEUTRAL[pat])(p, o);
  if (p.why) return null; // the pattern itself found no room
  p.bake();
  for (const q of p.solids) put(p, q);
  if (p.solids.length) p.nav();
  contour(p);
  if (!entrance(p) || !doors(p, o.doors)) return null;
  furnish(p, th, o);
  if (p.rock) hangTorches(p, o.size?.dim);
  if (!prove(p)) return o.debug ? p : null;
  return p;
}

/** o: {realm, theme, seed, kind: combat|mini|boss|quiet|roads|vigil|river|star (these two with a size, river.js), doors, level 0-24, not: pattern to avoid, pattern} */
export function generate(o) {
  const r = rng(o.seed);
  const th = THEMES[o.realm]?.[o.theme] || HUB;
  const w = Object.entries(th.pat).filter(([k]) => k !== o.not);
  let tries = 0;
  if (o.kind !== 'combat') {
    const most = o.kind === 'river' ? 30 : 12; // there is much on it that has to find room
    for (; tries < most; tries++) {
      const p = attempt(o.seed + tries * 7919, o, o.kind);
      if (p) return Object.assign(p, { tries });
    }
  } else {
    for (; tries < 40; tries++) {
      let q = r() * w.reduce((a, b) => a + b[1], 0);
      let pat = w[0][0];
      for (const [k, v] of w) {
        q -= v;
        if (q <= 0) {
          pat = k;
          break;
        }
      }
      const p = attempt(o.seed + tries * 7919, o, o.pattern && tries < 30 ? o.pattern : pat);
      if (p) return Object.assign(p, { tries });
    }
  }
  const p = attempt(o.seed, { ...o, kind: 'combat' }, 'plain') || attempt(7, { ...o, kind: 'combat' }, 'plain');
  return Object.assign(p, { tries, fell: true });
}

export { PAT };
