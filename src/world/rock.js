// The rock round the rooms of the Undercroft (under.js): walls that rise from the edge of the floor into the dark, high
// where the camera sees their face and cut low where they would stand between it and the fight. And the torches on them:
// their light lies in the colours of the ground and the walls, so there can be as many as a place needs.
import { clamp, hypot, lerp, rgb } from '../core/utils.js';

const LOW = 0.6; // a wall on the near side
const TALL = 5; // and on the far side
const SLOPE = 1.31; // metres of height that hide one metre of floor behind them: the pitch of the camera
const SEE = -Math.SQRT1_2; // the way it looks, in x and in z
const COURSE = 0.8; // height of a course of masonry
const BLOCK = 1.6; // and the length of a stone in it
const JOINT = 0.035; // half as wide as the gap between two stones. Behind it is the dark, so nothing has to be drawn there
const EVERY = 7; // metres between two torches
const SELDOM = 20; // and where few are left
const SHINE = 7; // and as far as one is seen

const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** the same number for the same stone, 0 to 1 */
const hash = (a, b, c) => {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** torches on the walls the camera sees, spread evenly. p: the plan in mapgen.js, after its edge is known */
export function hangTorches(p, few) {
  p.torches = [];
  const gap = few ? SELDOM : EVERY;
  const good = p.edge.filter((e) => e.back > 0.55 && !p.doors.some((d) => hypot(d.x - e.x, d.z - e.z) < 3.4));
  // a new order each time, and the same for the same seed
  const order = good.map((e) => [p.r(), e]).sort((a, b) => a[0] - b[0]);
  for (const [, e] of order) {
    if (p.torches.some((t) => hypot(t.x - e.x, t.z - e.z) < gap)) continue;
    p.torches.push({ x: e.x, z: e.z, y: e.y, nx: e.nx, nz: e.nz, yaw: Math.atan2(-e.nx, -e.nz) });
  }
}

/** how bright the torches make this point, 0 to about 1.3 */
export function torchlight(torches, x, z) {
  let l = 0;
  for (const t of torches) {
    // it hangs a little in front of its wall
    const q = ((t.x - t.nx * 0.6 - x) ** 2 + (t.z - t.nz * 0.6 - z) ** 2) / (SHINE * SHINE);
    if (q < 1) l += (1 - q) ** 2.4;
  }
  return Math.min(1.3, l);
}

/** metres from this point to the next floor in this direction, at most `most` */
function rockAhead(A, x, z, dx, dz, most) {
  for (let d = 0.5; d < most; d += 0.4) if (A.sdf(x + dx * d, z + dz * d) < 0) return d;
  return most;
}

/** the corners of the footprint: which way is outwards there, how high the wall is, and how far its top reaches back */
function corners(A) {
  const at = new Map();
  const key = (q) => `${Math.round(q[0] * 50)},${Math.round(q[1] * 50)}`;
  A.segs.forEach(([a, b], i) => {
    const e = A.edge[i];
    for (const q of [a, b]) {
      const c = at.get(key(q)) || at.set(key(q), { x: q[0], z: q[1], nx: 0, nz: 0 }).get(key(q));
      c.nx += e.nx;
      c.nz += e.nz;
    }
  });
  for (const c of at.values()) {
    const l = hypot(c.nx, c.nz) || 1;
    c.nx /= l;
    c.nz /= l;
    const back = (c.nx + c.nz) * SEE;
    const behind = rockAhead(A, c.x + c.nx * 0.3, c.z + c.nz * 0.3, SEE, SEE, 9);
    const across = rockAhead(A, c.x + c.nx * 0.2, c.z + c.nz * 0.2, c.nx, c.nz, 5);
    // no wall may hide a floor
    c.deep = Math.min(1.8, across * 0.45, back > 0 ? behind * 0.4 : 9);
    const most = Math.max(LOW, (behind - c.deep) * SLOPE * 0.85);
    c.h = Math.min(lerp(LOW, TALL, smooth(-0.15, 0.55, back)), back > 0 ? most : LOW + 0.5);
    c.light = torchlight(A.torches, c.x, c.z);
  }
  return (q) => at.get(key(q));
}

/**
 * the walls, as the lists a model is made of (Geo in render/geo.js has the same)
 * A: the arena. look: { cliff, stone: colours of the realm, fog, lamp }, masonry: courses of stone in place of rock
 */
export function raiseWalls(A, look, masonry) {
  const out = { position: [], normal: [], snormal: [], vcol: [], aux: [] };
  const [c0] = look.cliff.map(rgb);
  const rim = rgb(look.stone[0]);
  const dark = rgb(look.fog);
  const lamp = rgb(look.lamp);
  const corner = corners(A);
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  /** four corners { at, c, g }, seen from the side `to` points at */
  const quad = (P, to) => {
    const [a, b, c] = P.map((q) => q.at);
    const u = b.map((v, i) => v - a[i]);
    const w = c.map((v, i) => v - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1;
    const side = n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0 ? -1 : 1;
    n = n.map((v) => (v / l) * side);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      out.position.push(...P[i].at);
      out.normal.push(...n);
      out.snormal.push(...n);
      out.vcol.push(...P[i].c);
      out.aux.push(P[i].g, 0);
    }
  };

  /** a point of the wall: t from 0 at its foot to 1 at its top. out: how far this stone stands out */
  const point = (c, y0, t, out = 0) => {
    const y = c.h * t;
    let d; // how far it stands back
    if (masonry) {
      d = 0.16 - out;
    } else {
      const j = Math.sin(c.x * 1.9 + t * 7) * Math.cos(c.z * 1.7 - t * 5) + Math.sin((c.x + c.z) * 0.9 + t * 11) * 0.6;
      d = t * (0.2 + c.h * 0.14) + j * 0.62 * Math.min(1, t * 3) * Math.min(1, c.h / 2.5);
    }
    return [c.x + c.nx * d, y0 + y, c.z + c.nz * d];
  };
  /** its colour: rock at the foot, lost in the dark further up, warm beside a torch */
  const paint = (c, t, tone) => {
    const high = c.h * t;
    const base = c0.map((v) => v * tone);
    const lit = c.light * (1 - Math.abs(high - 1.9) / 5.5);
    const col = mix(mix(base, dark, clamp(high / 4.6, 0, 1) ** 1.2), mix(base, lamp, 0.22), clamp(lit * 0.6, 0, 0.7));
    return { c: col, g: Math.max(0, lit) * 0.24 };
  };

  A.segs.forEach(([a, b], i) => {
    const e = A.edge[i];
    if (A.doors.some((d) => hypot(d.x - e.x, d.z - e.z) < 1.75)) return; // a way out
    const [p, q] = [corner(a), corner(b)];
    const y0 = e.y;
    const face = [-e.nx, 0.2, -e.nz];
    const high = Math.max(p.h, q.h);
    const rows = masonry ? Math.max(1, Math.round(high / COURSE)) : high > 1.2 ? 5 : 1;
    // metres along the wall, for the joints. A piece of the wall ends where a cell of the grid does, a stone about there
    const way = (c) => -e.nz * c.x + e.nx * c.z;
    const stoneAt = (v, k) => Math.floor(v / BLOCK + (k % 2) * 0.5);
    const mid = (way(p) + way(q)) / 2;
    const on = Math.sign(way(q) - way(p)) || 1;
    for (let k = 0; k < rows; k++) {
      const [t0, t1] = [k / rows, (k + 1) / rows];
      const id = stoneAt(mid, k);
      const seed = masonry ? hash(k, id, Math.round(e.nx * 3)) : hash(k, i, 1);
      const tone = masonry ? 0.62 + seed * 0.75 : 0.7 + seed * 0.6;
      const stands = masonry ? (k ? seed * 0.12 : 0.16) : 0;
      const gap = masonry ? JOINT / Math.max(0.2, high) : 0;
      // is there another stone beyond this end?
      const ends = [-1, 1].map((s) => masonry && stoneAt(mid + s * on * 0.8, k) !== id);
      const at = (c, t, end) => {
        const { at: [x, y, z], ...look } = { at: point(c, y0, t, stands), ...paint(c, t, tone) }; // prettier-ignore
        const d = ends[end] ? (end ? -JOINT : JOINT) * on : 0;
        return { at: [x - e.nz * d, y, z + e.nx * d], ...look };
      };
      quad([at(p, t0 + gap, 0), at(q, t0 + gap, 1), at(q, t1 - gap, 1), at(p, t1 - gap, 0)], face);
    }
    // the top of it, which is where the darkness begins
    const slope = Math.abs(p.h - q.h) > 0.3; // a steep piece would catch the light like a blade
    const top = (c, back) => {
      const [x, y, z] = point(c, y0, 1);
      const far = back ? c.deep : 0;
      const edge = mix(rim, dark, slope ? 0.85 : 0.2 + clamp(c.h / TALL, 0, 1) * 0.6).map((v) => v * 0.8);
      return { at: [x + c.nx * far, y, z + c.nz * far], c: back ? dark : edge, g: back ? 0 : c.light * 0.1 };
    };
    quad([top(p, false), top(q, false), top(q, true), top(p, true)], [0, 1, 0]);
  });
  return out;
}
