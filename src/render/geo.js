import * as THREE from 'three';
import { rgb } from '../core/utils.js';

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const v = new THREE.Vector3();
const s = new THREE.Vector3();
const n3 = new THREE.Matrix3();

/** Builds one merged geometry out of coloured, bone-tagged primitives. */
const big = (r, o) => r * (Array.isArray(o.s) ? Math.max(...o.s) : (o.s ?? 1));

export class Geo {
  constructor() {
    this.p = [];
    this.n = [];
    this.sn = [];
    this.c = [];
    this.a = [];
    this.i = [];
    this.bone = 0;
    this.count = 0;
    this.mirror = 1;
  }

  b(bone) {
    this.bone = bone;
    return this;
  }

  /** o: {c, c2 (bottom colour), glow, p:[x,y,z], r:[x,y,z], s:number|[x,y,z]} */
  add(g, o = {}) {
    const P = o.p || [0, 0, 0];
    const R = o.r || [0, 0, 0];
    const S = o.s === undefined ? [1, 1, 1] : Array.isArray(o.s) ? o.s : [o.s, o.s, o.s];
    m4.compose(v.set(P[0], P[1], P[2]), q.setFromEuler(e.set(R[0], R[1], R[2], 'YXZ')), s.set(S[0], S[1], S[2]));
    n3.getNormalMatrix(m4);
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const base = this.count;
    const c1 = rgb(o.c ?? 0x888888);
    const c2 = rgb(o.c2 ?? o.c ?? 0x888888);
    const grad = o.c2 !== undefined ? 1 : 0.72;
    g.computeBoundingBox();
    const y0 = g.boundingBox.min.y;
    const yh = Math.max(g.boundingBox.max.y - y0, 1e-4);
    const keys = new Map();
    const t = [];
    for (let i = 0; i < pos.count; i++) {
      const k =
        Math.round(pos.getX(i) * 500) + ',' + Math.round(pos.getY(i) * 500) + ',' + Math.round(pos.getZ(i) * 500);
      const f = (pos.getY(i) - y0) / yh;
      const sh = grad + (1 - grad) * f;
      v.fromBufferAttribute(pos, i).applyMatrix4(m4);
      this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(nor, i).applyMatrix3(n3).normalize();
      this.n.push(v.x, v.y, v.z);
      let acc = keys.get(k);
      if (!acc) keys.set(k, (acc = [0, 0, 0]));
      acc[0] += v.x;
      acc[1] += v.y;
      acc[2] += v.z;
      t.push(acc);
      if (o.c2 !== undefined) {
        this.c.push(c2[0] + (c1[0] - c2[0]) * f, c2[1] + (c1[1] - c2[1]) * f, c2[2] + (c1[2] - c2[2]) * f);
      } else {
        this.c.push(c1[0] * sh, c1[1] * sh, c1[2] * sh);
      }
      this.a.push(o.glow || 0, o.bone ?? this.bone);
    }
    for (const a of t) {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      this.sn.push(a[0] / l, a[1] / l, a[2] / l);
    }
    const flip = S[0] * S[1] * S[2] < 0;
    if (g.index) {
      const ix = g.index;
      for (let i = 0; i < ix.count; i += 3) {
        const a = ix.getX(i);
        const b = ix.getX(i + 1);
        const c = ix.getX(i + 2);
        flip ? this.i.push(base + a, base + c, base + b) : this.i.push(base + a, base + b, base + c);
      }
    } else {
      for (let i = 0; i < pos.count; i += 3) {
        flip ? this.i.push(base + i, base + i + 2, base + i + 1) : this.i.push(base + i, base + i + 1, base + i + 2);
      }
    }
    this.count += pos.count;
    g.dispose();
    return this;
  }

  /**
   * takes over what another one has built on some of its bones, by their numbers
   * s: how much larger, to: hang it on this bone instead, moved by at
   */
  take(other, bones, { s = 1, to, at: by = [0, 0, 0] } = {}) {
    const at = new Map();
    for (let v = 0; v < other.count; v++) {
      if (!bones.has(other.a[v * 2 + 1])) continue;
      at.set(v, this.count++);
      for (const k of ['n', 'sn', 'c']) this[k].push(...other[k].slice(v * 3, v * 3 + 3));
      for (let k = 0; k < 3; k++) this.p.push(other.p[v * 3 + k] * s + by[k]);
      this.a.push(other.a[v * 2], to ?? other.a[v * 2 + 1]);
    }
    for (let i = 0; i < other.i.length; i += 3) {
      const face = other.i.slice(i, i + 3);
      if (face.every((v) => at.has(v))) this.i.push(...face.map((v) => at.get(v)));
    }
    return this;
  }

  build() {
    const g = new THREE.BufferGeometry();
    const F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
    g.setAttribute('position', F(this.p, 3));
    g.setAttribute('normal', F(this.n, 3));
    g.setAttribute('snormal', F(this.sn, 3));
    g.setAttribute('vcol', F(this.c, 3));
    g.setAttribute('aux', F(this.a, 2));
    g.setIndex(
      this.i.length > 0 && this.count > 65535
        ? new THREE.BufferAttribute(new Uint32Array(this.i), 1)
        : new THREE.BufferAttribute(new Uint16Array(this.i), 1),
    );
    return g;
  }

  // ---- primitives -------------------------------------------------------
  box(w, h, d, o = {}) {
    // o.t = top taper [x,z]
    const g = new THREE.BoxGeometry(w, h, d);
    if (o.t) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > 0) {
          p.setX(i, p.getX(i) * o.t[0]);
          p.setZ(i, p.getZ(i) * (o.t[1] ?? o.t[0]));
        }
      }
      g.computeVertexNormals();
    }
    return this.add(g, o);
  }

  cyl(r1, r2, h, o = {}, seg = 10) {
    return this.add(new THREE.CylinderGeometry(r1, r2, h, seg, 1, !!o.open), o);
  }

  cone(r, h, o = {}, seg = 8) {
    return this.add(new THREE.ConeGeometry(r, h, seg), o);
  }

  // small parts cover a few pixels, so they get few faces: a bead needs three rings, a wire needs three sides
  sph(r, o = {}, seg = 12) {
    const q = big(r, o);
    return this.add(
      q < 0.05
        ? new THREE.SphereGeometry(r, Math.min(seg, 5), 3)
        : new THREE.SphereGeometry(r, q < 0.09 ? Math.min(seg, 7) : seg, q < 0.09 ? 4 : Math.max(5, (seg * 0.6) | 0)),
      o,
    );
  }

  dome(r, o = {}, ang = 1.57, seg = 14) {
    return this.add(new THREE.SphereGeometry(r, seg, 7, 0, 6.2832, 0, ang), o);
  }

  cap(r, h, o = {}, seg = 8) {
    return this.add(
      new THREE.CapsuleGeometry(r, h, big(r, o) < 0.12 ? 2 : 3, big(r, o) < 0.12 ? Math.min(seg, 7) : seg),
      o,
    );
  }

  ico(r, o = {}, d = 0) {
    return this.add(new THREE.IcosahedronGeometry(r, d), o);
  }

  oct(r, o = {}) {
    return this.add(new THREE.OctahedronGeometry(r, 0), o);
  }

  tor(r, t, o = {}, arc = 6.2832, seg = 16) {
    const q = big(t, o);
    return this.add(new THREE.TorusGeometry(r, t, q < 0.03 ? 3 : q < 0.07 ? 4 : 6, seg, arc), o);
  }

  lathe(pts, o = {}, seg = 12) {
    return this.add(
      new THREE.LatheGeometry(
        pts.map((p) => new THREE.Vector2(p[0], p[1])),
        seg,
      ),
      o,
    );
  }

  tube(pts, r, o = {}, seg = 10, r2 = r) {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(cv, seg, 1, 6, false);
    const p = g.attributes.position;
    const c = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      cv.getPointAt(i / seg, c);
      const rr = r + (r2 - r) * (i / seg);
      for (let j = 0; j <= 6; j++) {
        const k = i * 7 + j;
        p.setXYZ(k, c.x + (p.getX(k) - c.x) * rr, c.y + (p.getY(k) - c.y) * rr, c.z + (p.getZ(k) - c.z) * rr);
      }
    }
    return this.add(g, o);
  }

  /** extrude a 2D outline in XY, centred on Z */
  ext(pts, depth, o = {}, bevel = 0) {
    const sh = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(sh, {
      depth,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 1,
      curveSegments: 4,
    });
    g.translate(0, 0, -depth / 2);
    return this.add(g, o);
  }
}
