// Pure geometry of a chamber: footprint, holes, height, cover and path-finding. No rendering, so node tests
// can sweep thousands of seeds.
import { hypot, clamp, rnd, angOf } from '../core/utils.js';

export const CELL = 0.8;
export const STEP = 0.55;
export const HR = 0.2; // floor cell, tallest walkable step, height-grid resolution

const REACH = 15; // metres from somebody in which a point for them is looked for, on a map that is a long road
const FLOWS = 8; // targets whose ways are remembered: four heroes and the parts of a ferry

const boxD = (x, z, s) => {
  const r = s[4] === 2 ? 0.3 : 2; // how round its corners are: 1 is a slab adrift, 2 is a room cut out of stone
  const a = Math.abs(x - s[0]) - s[2] + r;
  const b = Math.abs(z - s[1]) - s[3] + r;
  return hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
};

const ellD = (x, z, s) => (hypot((x - s[0]) / s[2], (z - s[1]) / s[3]) - 1) * Math.min(s[2], s[3]);

/** on a deck that lies this way? It narrows towards the bow. The same shape is in fx.js, for what lies on the ground */
export function onDeck({ x: X, z: Z, a, hx, hz }, x, z) {
  const s = Math.sin(a);
  const c = Math.cos(a);
  const ahead = (x - X) * s + (z - Z) * c;
  const aside = (x - X) * c - (z - Z) * s;
  return Math.abs(ahead) < hz && Math.abs(aside) < hx * clamp((hz - ahead) / 2.2 + 0.2, 0, 1);
}

/** is the point inside one of these boxes? */
export const within = (boxes, x, z) => boxes.some((b) => x >= b.x0 && x < b.x1 && z >= b.z0 && z < b.z1);

const N8 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/**
 * shapes, holes: [x,z,rx,rz,box?]  terr: {x0,z0,x1,z1,h}  stairs: {x0,z0,x1,z1,h0,h1,dx,dz}  obs: {x,z,r |
 * hx,hz, y,h,low}
 */
export class Field {
  constructor() {
    this.shapes = [];
    this.holes = [];
    this.terr = [];
    this.stairs = [];
    this.obs = [];
    this.ph = [0, 0];
    this.blend = 1.6; // metres in which two shapes run into each other
    this.wobble = 0.35; // and how uneven the edge is
    /** no island: rock stands round it, up to the roof, and nothing flies through that */
    this.rock = false;
    this.top = 0;
    /** something afloat that can be walked on: { x, z, a: heading, hx, hz: half its size, y: height, 0 if there is none } */
    this.deck = null;
  }

  // ------------------------------------------------------------ footprint
  outer(x, z) {
    let d = 1e9;
    for (const s of this.shapes) {
      const q = s[4] ? boxD(x, z, s) : ellD(x, z, s);
      const h = clamp(0.5 + (0.5 * (d - q)) / this.blend, 0, 1);
      d = d * (1 - h) + q * h - this.blend * h * (1 - h);
    }
    return d + this.wobble * Math.sin(x * 0.55 + this.ph[0]) * Math.sin(z * 0.5 + this.ph[1]);
  }

  /** signed distance to the edge of the floor, negative inside */
  sdf(x, z) {
    let d = this.outer(x, z);
    for (const h of this.holes) d = Math.max(d, -(h[4] ? boxD(x, z, h) : ellD(x, z, h)));
    return d;
  }

  // ------------------------------------------------------------ height
  /** exact height; stairs are a ramp here and get their steps from the mesh */
  height(x, z) {
    let y = 0;
    for (const t of this.terr) if (t.h > y && x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1) y = t.h;
    for (const s of this.stairs) {
      if (x >= s.x0 && x < s.x1 && z >= s.z0 && z < s.z1) y = Math.max(y, this.stairY(s, x, z));
    }
    return y;
  }

  stairY(s, x, z) {
    const t = s.dx ? (x - s.x0) / (s.x1 - s.x0) : (z - s.z0) / (s.z1 - s.z0);
    const k = s.dx + s.dz > 0 ? t : 1 - t;
    return s.h0 + (s.h1 - s.h0) * clamp(k, 0, 1);
  }

  /** call once the footprint and terraces are final */
  bake() {
    let x0 = 1e9;
    let x1 = -1e9;
    let z0 = 1e9;
    let z1 = -1e9;
    for (const s of this.shapes) {
      x0 = Math.min(x0, s[0] - s[2]);
      x1 = Math.max(x1, s[0] + s[2]);
      z0 = Math.min(z0, s[1] - s[3]);
      z1 = Math.max(z1, s[1] + s[3]);
    }
    const f = (v) => Math.floor((v - 2) / CELL) * CELL;
    const c = (v) => Math.ceil((v + 2) / CELL) * CELL;
    this.x0 = x0 = f(x0);
    this.z0 = z0 = f(z0);
    this.x1 = x1 = c(x1);
    this.z1 = z1 = c(z1);
    this.nx = Math.round((x1 - x0) / CELL);
    this.nz = Math.round((z1 - z0) / CELL);
    this.cx = (x0 + x1) / 2;
    this.cz = (z0 + z1) / 2;
    this.top = Math.max(0, ...this.terr.map((t) => t.h));
    const W = (this.hw = Math.round((x1 - x0) / HR));
    const D = (this.hd = Math.round((z1 - z0) / HR));
    const H = (this.hg = new Float32Array(W * D));
    if (this.top) {
      for (let j = 0; j < D; j++) {
        for (let i = 0; i < W; i++) H[j * W + i] = this.height(x0 + (i + 0.5) * HR, z0 + (j + 0.5) * HR);
      }
    }
    const n = this.nx * this.nz;
    this.walk = new Uint8Array(n);
    this.hc = new Float32Array(n);
    this.dist = new Float32Array(n).fill(1e9);
    this.flows = new Map(); // cell -> the way there from everywhere (flow)
    this.q = new Int32Array(n * 6);
    this.sc = new Uint8Array(n);
    for (let k = 0; k < n; k++) {
      const x = this.X(k);
      const z = this.Z(k);
      this.hc[k] = this.height(x, z);
      this.sc[k] = 1 + this.stairs.findIndex((s) => x >= s.x0 && x < s.x1 && z >= s.z0 && z < s.z1);
    }
    this.nav();
  }

  hAt(x, z) {
    if (!this.top) return 0;
    const i = clamp(((x - this.x0) / HR) | 0, 0, this.hw - 1);
    const j = clamp(((z - this.z0) / HR) | 0, 0, this.hd - 1);
    const h = this.hg[j * this.hw + i];
    return this.deck && h < this.deck.y && onDeck(this.deck, x, z) ? this.deck.y : h;
  }

  X(k) {
    return this.x0 + ((k % this.nx) + 0.5) * CELL;
  }

  Z(k) {
    return this.z0 + (((k / this.nx) | 0) + 0.5) * CELL;
  }

  cell(x, z) {
    const i = ((x - this.x0) / CELL) | 0;
    const j = ((z - this.z0) / CELL) | 0;
    return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i;
  }

  /** ground contact: snaps up steps, falls off ledges. Returns the drop when something lands. */
  settle(e, dt) {
    const h = this.hAt(e.x, e.z);
    if (e.gy === undefined) {
      e.gy = e.vy = h;
      e.fv = 0;
      return 0;
    }
    let f = 0;
    if (h >= e.gy - 0.35 || e.fly) {
      if (e.fv) f = e.from - h;
      e.gy = h;
      e.fv = 0;
    } else {
      if (!e.fv) e.from = e.gy;
      e.fv += 34 * dt;
      e.gy -= e.fv * dt;
      if (e.gy <= h) {
        e.gy = h;
        f = e.from - h;
        e.fv = 0;
      }
    }
    e.vy += (e.gy - e.vy) * (e.fv ? 1 : 1 - Math.exp(-20 * dt));
    return f;
  }

  // ------------------------------------------------------------ solids
  obD(o, x, z) {
    if (o.r) return hypot(x - o.x, z - o.z) - o.r;
    const a = Math.abs(x - o.x) - o.hx;
    const b = Math.abs(z - o.z) - o.hz;
    return hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0);
  }

  /** push a circle inside bounds, off ledges it cannot climb and out of cover; true if it touched something */
  collide(e, r) {
    let hit = false;
    const d = this.sdf(e.x, e.z) + r;
    if (d > 0) {
      const h = 0.08;
      let nx = this.sdf(e.x + h, e.z) - this.sdf(e.x - h, e.z);
      let nz = this.sdf(e.x, e.z + h) - this.sdf(e.x, e.z - h);
      const l = hypot(nx, nz) || 1;
      e.x -= (nx / l) * d;
      e.z -= (nz / l) * d;
      hit = true;
    }
    const gy = e.gy ?? this.hAt(e.x, e.z);
    const dash = e.dashT > 0;
    if (this.top && !e.fly) {
      const lim = gy + (dash ? 1.7 : STEP + r * 0.25);
      for (const t of this.terr) if (t.h > lim && this.pushBox(e, r, t.x0, t.z0, t.x1, t.z1)) hit = true;
      for (const s of this.stairs) {
        if (
          Math.max(s.h0, s.h1) > lim &&
          this.stairY(s, clamp(e.x, s.x0, s.x1), clamp(e.z, s.z0, s.z1)) > lim &&
          this.pushBox(e, r, s.x0, s.z0, s.x1, s.z1)
        ) {
          hit = true;
        }
      }
    }
    for (const o of this.obs) {
      if (Math.abs((o.y || 0) - gy) > 1 || (dash && o.low)) continue;
      if (o.r) {
        const dx = e.x - o.x;
        const dz = e.z - o.z;
        const rr = o.r + r;
        const q = dx * dx + dz * dz;
        if (q < rr * rr) {
          const l = Math.sqrt(q) || 0.01;
          e.x = o.x + (dx / l) * rr;
          e.z = o.z + (dz / l) * rr;
          hit = true;
        }
      } else if (this.pushBox(e, r, o.x - o.hx, o.z - o.hz, o.x + o.hx, o.z + o.hz)) {
        hit = true;
      }
    }
    return hit;
  }

  pushBox(e, r, x0, z0, x1, z1) {
    const cx = clamp(e.x, x0, x1);
    const cz = clamp(e.z, z0, z1);
    const dx = e.x - cx;
    const dz = e.z - cz;
    const q = dx * dx + dz * dz;
    if (q >= r * r) return false;
    if (q > 1e-8) {
      const l = Math.sqrt(q);
      e.x = cx + (dx / l) * r;
      e.z = cz + (dz / l) * r;
      return true;
    }
    const a = e.x - x0;
    const b = x1 - e.x;
    const c = e.z - z0;
    const d = z1 - e.z;
    const m = Math.min(a, b, c, d);
    if (m === a) {
      e.x = x0 - r;
    } else if (m === b) {
      e.x = x1 + r;
    } else if (m === c) {
      e.z = z0 - r;
    } else {
      e.z = z1 + r;
    }
    return true;
  }

  /** can something standing at height gy not enter this spot? */
  blocked(x, z, r = 0.1, gy) {
    if (this.sdf(x, z) > -r + 0.35) return true;
    const g = gy ?? this.hAt(x, z);
    if (gy !== undefined && this.hAt(x, z) > gy + STEP) return true;
    for (const o of this.obs) if (Math.abs((o.y || 0) - g) < 1 && this.obD(o, x, z) < r) return true;
    return false;
  }

  /** shots cross pits and fly off high ground, but cover and ledges stop them */
  shotStop(x, z, r, gy) {
    if ((this.rock ? this.sdf(x, z) : this.outer(x, z)) > -r + 0.35 || this.hAt(x, z) > gy + 0.75) return true;
    for (const o of this.obs) {
      if (gy < (o.y || 0) + (o.h ?? 2) - 0.5 && gy > (o.y || 0) - 1 && this.obD(o, x, z) < r) return true;
    }
    return false;
  }

  free(x, z, r) {
    if (this.sdf(x, z) > -r) return false;
    const g = this.hAt(x, z);
    if (this.top) {
      for (const [a, b] of N8) if (Math.abs(this.hAt(x + a * r, z + b * r) - g) > 0.6) return false;
    }
    for (const o of this.obs) if (Math.abs((o.y || 0) - g) < 1 && this.obD(o, x, z) < r) return false;
    return true;
  }

  sees(ax, az, bx, bz, gy) {
    const l = hypot(bx - ax, bz - az);
    const n = Math.ceil(l / 0.45);
    for (let i = 1; i < n; i++) {
      if (this.shotStop(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n, 0.1, gy)) return false;
    }
    return true;
  }

  /** straight walk without meeting an edge, a ledge or cover */
  walkable(ax, az, bx, bz, gy, r) {
    const l = hypot(bx - ax, bz - az);
    const n = Math.ceil(l / 0.5);
    let h = gy;
    for (let i = 1; i < n; i++) {
      const x = ax + ((bx - ax) * i) / n;
      const z = az + ((bz - az) * i) / n;
      if (this.blocked(x, z, r, h)) return false;
      h = this.hAt(x, z);
    }
    return true;
  }

  // ------------------------------------------------------------ paths
  /** r: clearance a walker needs */
  nav(r = 0.55) {
    const n = this.walk.length;
    for (let k = 0; k < n; k++) {
      const x = this.X(k);
      const z = this.Z(k);
      let ok = this.sdf(x, z) < -r;
      if (ok) {
        for (const o of this.obs) {
          if (Math.abs((o.y || 0) - this.hc[k]) < 1 && this.obD(o, x, z) < r) {
            ok = false;
            break;
          }
        }
      }
      this.walk[k] = ok ? 1 : 0;
    }
    this.flowK = -1;
    this.flows.clear();
  }

  /**
   * may a walker go from cell a to cell b? drops are fine, climbs are not, and a staircase is climbed from
   * its foot, never from its side
   */
  step(a, b) {
    const d = this.hc[b] - this.hc[a];
    if (d <= 0.25) return true;
    if (d > STEP + 0.1) return false;
    const p = this.sc[a];
    const q = this.sc[b];
    if (p === q) return true;
    const s = this.stairs[(q || p) - 1];
    return Math.abs(a - b) === (s.dx ? 1 : this.nx);
  }

  /** walking distance from every cell to the target, over walkable cells. The last few targets are remembered */
  flow(x, z) {
    const s = this.near(x, z);
    if (s < 0 || s === this.flowK) return;
    this.flowK = s;
    const known = this.flows.get(s);
    if (known) {
      this.dist = known;
      return;
    }
    // the oldest makes room, and its list is used again
    const oldest = this.flows.size >= FLOWS ? this.flows.keys().next().value : null;
    this.dist = oldest === null ? new Float32Array(this.walk.length) : this.flows.get(oldest);
    this.flows.delete(oldest);
    this.flows.set(s, this.dist);
    const D = this.dist;
    const W = this.walk;
    const Q = this.q;
    const nx = this.nx;
    const L = Q.length;
    D.fill(1e9);
    D[s] = 0;
    let a = 0;
    let b = 0;
    Q[b++] = s;
    while (a !== b) {
      const k = Q[a];
      a = (a + 1) % L;
      const i = k % nx;
      const j = (k / nx) | 0;
      for (const [u, v] of N8) {
        const p = i + u;
        const q = j + v;
        if (p < 0 || q < 0 || p >= nx || q >= this.nz) continue;
        const n = q * nx + p;
        if (!W[n] || !this.step(n, k)) continue;
        if (u && v && !(W[j * nx + p] && W[q * nx + i] && this.step(n, j * nx + p) && this.step(n, q * nx + i))) {
          continue;
        }
        const c = D[k] + (u && v ? 1.42 : 1);
        if (c < D[n] - 1e-3) {
          D[n] = c;
          Q[b] = n;
          b = (b + 1) % L;
        }
      }
    }
  }

  /** nearest walkable cell */
  near(x, z) {
    const c = this.cell(x, z);
    if (c >= 0 && this.walk[c]) return c;
    let best = -1;
    let bd = 1e9;
    const i = ((x - this.x0) / CELL) | 0;
    const j = ((z - this.z0) / CELL) | 0;
    for (let v = -3; v <= 3; v++) {
      for (let u = -3; u <= 3; u++) {
        const p = i + u;
        const q = j + v;
        if (p < 0 || q < 0 || p >= this.nx || q >= this.nz) continue;
        const k = q * this.nx + p;
        if (!this.walk[k]) continue;
        const d = hypot(this.X(k) - x, this.Z(k) - z) + Math.abs(this.hc[k] - this.hAt(x, z));
        if (d < bd) {
          bd = d;
          best = k;
        }
      }
    }
    return best;
  }

  /** looks two cells ahead, but never cuts the corner of a staircase */
  /** heading that follows the flow field, or null when no path is known */
  heading(x, z) {
    let k = this.near(x, z);
    let k0 = k;
    if (k < 0 || this.dist[k] > 1e8) return null;
    const nx = this.nx;
    for (let s = 0; s < 2; s++) {
      const i = k % nx;
      const j = (k / nx) | 0;
      let b = k;
      let bd = this.dist[k];
      for (const [u, v] of N8) {
        const p = i + u;
        const q = j + v;
        if (p < 0 || q < 0 || p >= nx || q >= this.nz) continue;
        const n = q * nx + p;
        if (
          this.walk[n] &&
          this.dist[n] < bd - 0.3 &&
          this.step(k, n) &&
          (!(u && v) || (this.walk[j * nx + p] && this.walk[q * nx + i]))
        ) {
          bd = this.dist[n];
          b = n;
        }
      }
      if (s && (this.sc[k0] || this.sc[k] || this.sc[b]) && b - k !== k - k0) break;
      k0 = k;
      k = b;
    }
    const dx = this.X(k) - x;
    const dz = this.Z(k) - z;
    return hypot(dx, dz) < 0.05 ? null : angOf(dx, dz);
  }

  /** cells that can be reached from a point and can also reach it */
  loopSet(x, z) {
    const s = this.near(x, z);
    const n = this.walk.length;
    const F = new Uint8Array(n);
    if (s < 0) return [];
    const st = [s];
    F[s] = 1;
    while (st.length) {
      const k = st.pop();
      const i = k % this.nx;
      const j = (k / this.nx) | 0;
      for (let e = 0; e < 4; e++) {
        const p = i + N8[e][0];
        const q = j + N8[e][1];
        if (p < 0 || q < 0 || p >= this.nx || q >= this.nz) continue;
        const m = q * this.nx + p;
        if (!F[m] && this.walk[m] && this.step(k, m)) {
          F[m] = 1;
          st.push(m);
        }
      }
    }
    this.flowK = -1;
    this.flow(x, z);
    const out = [];
    for (let k = 0; k < n; k++) if (F[k] && this.dist[k] < 1e8) out.push(k);
    this.flowK = -1;
    return out;
  }

  /** a random reachable spot; want: 'high' prefers raised ground */
  randomPoint(r = 1.2, avoid, minD = 0, want) {
    const L = this.cells;
    if (L?.length) {
      for (let i = 0; i < 90; i++) {
        const k = L[(rnd() * L.length) | 0];
        const x = this.X(k) + (rnd() - 0.5) * 0.6;
        const z = this.Z(k) + (rnd() - 0.5) * 0.6;
        if (want === 'high' && i < 30 && this.hc[k] < 0.9) continue;
        const d = avoid ? hypot(x - avoid.x, z - avoid.z) : 0;
        // on a long road nobody is sent to its other end
        if (this.river && avoid && d > REACH + i * 0.3) continue;
        if (this.free(x, z, i < 60 ? r : 0.5) && (!avoid || d > minD * (1 - i / 110))) {
          return { x, z };
        }
      }
    }
    return { x: this.shapes[0][0], z: this.shapes[0][1] };
  }

  /** a free spot inside one of these boxes, if possible this far from every hero */
  pointIn(boxes, r, heroes, minD) {
    const L = this.cells.filter((k) => within(boxes, this.X(k), this.Z(k)));
    let best = null;
    let far = -1;
    for (let i = 0; i < 40; i++) {
      const k = L[(rnd() * L.length) | 0];
      const at = { x: this.X(k), z: this.Z(k) };
      if (!this.free(at.x, at.z, r)) continue;
      const d = Math.min(...heroes.map((h) => hypot(at.x - h.x, at.z - h.z)));
      if (d > minD) return at;
      if (d > far) [best, far] = [at, d];
    }
    return best || { x: this.X(L[0]), z: this.Z(L[0]) };
  }
}
