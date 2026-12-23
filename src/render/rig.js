import * as THREE from 'three';
import { charMaterials, NB, NBB } from './materials.js';
import { easeOutBack, clamp } from '../core/utils.js';

export let rigScene = null;

export const setRigScene = (s) => {
  rigScene = s;
};

const pools = new Map();
const geos = new Map();
const va = new THREE.Vector3();
const vb = new THREE.Vector3();
const vc = new THREE.Vector3();
const vd = new THREE.Vector3();
const ve = new THREE.Vector3();
const vn = new THREE.Vector3();
const qa = new THREE.Quaternion();
const qb = new THREE.Quaternion();
const m1 = new THREE.Matrix4();
const m2 = new THREE.Matrix4();

/** rotation whose axes are: x along d, y inside the plane of d and p */
const frameOf = (m, d, p) => {
  vn.crossVectors(d, p).normalize();
  ve.crossVectors(vn, d);
  return m.makeBasis(d, ve, vn);
};

const q = new THREE.Quaternion();
const e = new THREE.Euler();
const p = new THREE.Vector3();
const one = new THREE.Vector3();
const rootM = new THREE.Matrix4();
const DZ = [0, 0, 0];

/** Rigid-weight character. One geometry, one bone matrix array, three draws. */
export class Rig {
  /** def: { bones:{name:[parent|null,x,y,z]}, geo:()=>BufferGeometry, outline } */
  constructor(id, def) {
    this.id = id;
    this.def = def;
    this.names = Object.keys(def.bones);
    this.ix = {};
    this.bones = [];
    if (this.names.length > (def.smooth ? NBB : NB)) throw new Error('too many bones: ' + id);
    this.names.forEach((n, i) => {
      const [par, x, y, z] = def.bones[n];
      this.ix[n] = i;
      this.bones.push({
        par: par == null ? -1 : this.ix[par],
        o: [x, y, z],
        r: [0, 0, 0],
        t: [0, 0, 0],
        pc: [0, 0, 0],
        pt: [0, 0, 0],
        s: 1,
        st: 1,
        k: 0,
        w: new THREE.Matrix4(),
        bd: [
          x + (this.bones[this.ix[par]]?.bd[0] || 0),
          y + (this.bones[this.ix[par]]?.bd[1] || 0),
          z + (this.bones[this.ix[par]]?.bd[2] || 0),
        ],
        ik: null,
        sp: null,
        m: null,
      });
    });
    if (!geos.has(id)) geos.set(id, def.geo(this.ix));
    const g = geos.get(id);
    const m = charMaterials(true, def.outline ?? 0.035, !!def.smooth);
    this.smooth = !!def.smooth;
    // legs: {a, b, end (in b), home [x,z], pole, y (rest height), grp}; planted feet, solved with two-bone IK
    this.legs = (def.legs || []).map((l) => {
      const B = this.bones[this.ix[l.a]];
      const S = this.bones[this.ix[l.b]];
      const d1 = new THREE.Vector3(...S.o);
      const d2 = new THREE.Vector3(...l.end);
      const L = {
        ...l,
        l1: d1.length(),
        l2: d2.length(),
        pv: new THREE.Vector3(...l.pole),
        f: new THREE.Vector3(),
        fr: new THREE.Vector3(),
        to: new THREE.Vector3(),
        t: 1,
        w: 1,
        free: null,
        fl: new THREE.Vector3(...(l.home3 || [l.home[0], 0, l.home[1]])),
        on: false,
      };
      d1.normalize();
      d2.normalize();
      L.ba = frameOf(new THREE.Matrix4(), d1, L.pv).clone().transpose();
      L.bb = frameOf(new THREE.Matrix4(), d2, L.pv).clone().transpose();
      B.ik = L;
      S.ikb = L;
      if (l.foot) this.bones[this.ix[l.foot]].flat = true;
      return L;
    });
    // springs: {n: [chain], tip (in each bone), k, d, g (gravity)}; the chain trails behind the body
    for (const s of def.springs || []) {
      s.n.forEach((n, i) => {
        const nx = s.n[i + 1];
        const tip = nx ? this.bones[this.ix[nx]].o : s.tip;
        this.bones[this.ix[n]].sp = {
          p: new THREE.Vector3(),
          v: new THREE.Vector3(),
          tip,
          k: (s.k || 60) * (1 - i * 0.08),
          d: s.d || 7,
          g: s.g || 0,
          on: false,
        };
      });
    }
    this.u = m.u;
    this.main = new THREE.Mesh(g, m.main);
    this.out = new THREE.Mesh(g, m.out);
    this.sh = new THREE.Mesh(g, m.shadow);
    for (const x of [this.main, this.out, this.sh]) {
      x.frustumCulled = false;
      x.matrixAutoUpdate = false;
      rigScene.add(x);
    }
    this.sh.renderOrder = 1;
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.base = 0;
    this.yaw = 0;
    this.scale = 1;
    this.pitch = 0;
    this.roll = 0;
    this.rate = 14;
    this.visible = true;
    this.sq = 1;
    this.sqT = 1;
    this.sqD = 0.18;
    this.sq0 = 1;
  }

  static get(id, def) {
    const a = pools.get(id);
    const r = a && a.length ? a.pop() : new Rig(id, def);
    r.reset();
    r.show(true);
    return r;
  }

  free() {
    this.show(false);
    let a = pools.get(this.id);
    if (!a) pools.set(this.id, (a = []));
    a.push(this);
  }

  /** volume-preserving squash (<1) or stretch (>1) that springs back with overshoot */
  squash(y, d = 0.18) {
    this.sq0 = y;
    this.sqT = 0;
    this.sqD = d;
  }

  show(v) {
    this.visible = v;
    this.main.visible = this.out.visible = this.sh.visible = v;
  }

  reset() {
    for (const b of this.bones) {
      b.r.fill(0);
      b.t.fill(0);
      b.pc.fill(0);
      b.pt.fill(0);
      b.s = b.st = 1;
      b.k = 0;
      b.m = null;
      if (b.sp) b.sp.on = false;
    }
    for (const l of this.legs || []) {
      l.on = false;
      l.free = null;
    }
    this.air = 0;
    if (this.u.uVein) this.u.uVein.value.w = 0;
    if (this.u.uSee) this.u.uSee.value.w = 0;
    this.pitch = this.roll = this.y = 0;
    this.scale = 1;
    this.rate = 14;
    this.sqT = 1;
    const u = this.u;
    u.uFlash.value = 0;
    u.uDiss.value = 0;
    u.uGlow.value = 1;
    u.uTint.value.setRGB(1, 1, 1);
    u.uOutCol.value.setRGB(0.012, 0.01, 0.02);
    u.uOut.value = this.def.outline ?? 0.035;
  }

  /** rotation target */
  set(n, x = 0, y = 0, z = 0) {
    const i = this.ix[n];
    if (i !== undefined) {
      const t = this.bones[i].t;
      t[0] = x;
      t[1] = y;
      t[2] = z;
    }
    return this;
  }

  add(n, x = 0, y = 0, z = 0) {
    const i = this.ix[n];
    if (i !== undefined) {
      const t = this.bones[i].t;
      t[0] += x;
      t[1] += y;
      t[2] += z;
    }
    return this;
  }

  /** position offset target */
  pos(n, x = 0, y = 0, z = 0) {
    const i = this.ix[n];
    if (i !== undefined) {
      const t = this.bones[i].pt;
      t[0] = x;
      t[1] = y;
      t[2] = z;
    }
    return this;
  }

  sc(n, v) {
    const i = this.ix[n];
    if (i !== undefined) this.bones[i].st = v;
    return this;
  }

  /** snap a bone straight to its target */
  snap(n) {
    const b = this.bones[this.ix[n]];
    if (b) {
      for (let i = 0; i < 3; i++) {
        b.r[i] = b.t[i];
        b.pc[i] = b.pt[i];
      }
      b.s = b.st;
    }
  }

  zero() {
    for (const b of this.bones) {
      b.t[0] = b.t[1] = b.t[2] = 0;
      b.pt[0] = b.pt[1] = b.pt[2] = 0;
      b.st = 1;
    }
  }

  update(dt) {
    if (!this.visible) return;
    if (this.sqT < 1) this.sqT = Math.min(1, this.sqT + dt / this.sqD);
    this.u.uBase.value = this.base;
    const sy = this.sqT < 1 ? this.sq0 + (1 - this.sq0) * easeOutBack(this.sqT) : 1;
    const xz = 1 / Math.sqrt(sy);
    const f = 1 - Math.exp(-this.rate * dt);
    const arr = this.u.uBones.value;
    e.set(this.pitch, this.yaw, this.roll, 'YXZ');
    rootM.compose(
      p.set(this.x, this.y + this.base, this.z),
      q.setFromEuler(e),
      one.set(this.scale * xz, this.scale * sy, this.scale * xz),
    );
    for (let i = 0; i < this.bones.length; i++) {
      const b = this.bones[i];
      const g = b.k ? 1 - Math.exp(-b.k * dt) : f;
      const r = b.r;
      const t = b.t;
      const c = b.pc;
      const d = b.pt;
      r[0] += (t[0] - r[0]) * g;
      r[1] += (t[1] - r[1]) * g;
      r[2] += (t[2] - r[2]) * g;
      c[0] += (d[0] - c[0]) * g;
      c[1] += (d[1] - c[1]) * g;
      c[2] += (d[2] - c[2]) * g;
      b.s += (b.st - b.s) * g;
      b.w.compose(
        p.set(b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2]),
        q.setFromEuler(e.set(r[0], r[1], r[2], 'YXZ')),
        one.setScalar(Math.max(b.s, 1e-4)),
      );
      const pw = b.par < 0 ? rootM : this.bones[b.par].w;
      if (b.m) {
        b.w.copy(b.m);
      } else if (b.flat) {
        va.set(b.o[0], b.o[1], b.o[2]).applyMatrix4(pw);
        b.w.copy(rootM).setPosition(va);
      } else if (b.ik) {
        this.reach(b, pw, dt);
      } else if (b.ikb) {
        const l = b.ikb;
        m1.makeRotationFromQuaternion(l.qb);
        m1.setPosition(b.o[0] + c[0], b.o[1] + c[1], b.o[2] + c[2]);
        b.w.multiplyMatrices(pw, m1);
      } else {
        b.w.premultiply(pw);
      }
      if (b.sp && dt > 0) {
        const s = b.sp;
        const w = b.w.elements;
        va.set(w[12], w[13], w[14]);
        vb.set(...s.tip).applyMatrix4(b.w);
        if (!s.on || s.p.distanceTo(vb) > 4 * this.scale) {
          s.p.copy(vb);
          s.v.set(0, 0, 0);
          s.on = true;
        }
        const n = dt > 0.02 ? 2 : 1;
        const h = dt / n;
        for (let j = 0; j < n; j++) {
          s.v.addScaledVector(vc.subVectors(vb, s.p), s.k * h);
          s.v.y -= s.g * h;
          s.v.multiplyScalar(Math.exp(-s.d * h));
          s.p.addScaledVector(s.v, h);
        }
        const L = vb.distanceTo(va);
        vc.subVectors(s.p, va).normalize();
        s.p.copy(va).addScaledVector(vc, L);
        if (this.floor && s.p.y < this.base + 0.15) s.p.y = this.base + 0.15;
        vb.sub(va).normalize();
        vc.subVectors(s.p, va).normalize();
        qa.setFromUnitVectors(vb, vc);
        m1.makeRotationFromQuaternion(qa);
        b.w.setPosition(0, 0, 0);
        b.w.premultiply(m1);
        b.w.setPosition(va);
      }
      b.w.toArray(arr, i * 16);
      if (this.smooth) {
        const k = i * 16;
        const [x, y, z] = b.bd;
        arr[k + 12] -= arr[k] * x + arr[k + 4] * y + arr[k + 8] * z;
        arr[k + 13] -= arr[k + 1] * x + arr[k + 5] * y + arr[k + 9] * z;
        arr[k + 14] -= arr[k + 2] * x + arr[k + 6] * y + arr[k + 10] * z;
      }
    }
  }

  /** lay a bone chain (bound along +z) over a world curve through 4 points; bones stretch to fit */
  curve(names, a, b, c, d, ref = [0, 1, 0], thick = 1) {
    const n = names.length;
    const B = (t, out) => {
      const u = 1 - t;
      const k0 = u * u * u;
      const k1 = 3 * u * u * t;
      const k2 = 3 * u * t * t;
      const k3 = t * t * t;
      return out.set(
        a[0] * k0 + b[0] * k1 + c[0] * k2 + d[0] * k3,
        a[1] * k0 + b[1] * k1 + c[1] * k2 + d[1] * k3,
        a[2] * k0 + b[2] * k1 + c[2] * k2 + d[2] * k3,
      );
    };
    vd.set(...ref);
    for (let i = 0; i < n; i++) {
      const o = this.bones[this.ix[names[i]]];
      const S = this.scale * thick;
      B(i / n, va);
      B((i + 1) / n, vb);
      const L = Math.max(vb.distanceTo(va), 0.01);
      vc.subVectors(vb, va).normalize();
      ve.crossVectors(vd, vc);
      if (ve.lengthSq() < 0.01) ve.set(1, 0, 0);
      ve.normalize();
      vn.crossVectors(vc, ve).normalize();
      vd.copy(vn);
      const z = L / (this.def.seg || 1);
      (o.m ||= new THREE.Matrix4())
        .makeBasis(vb.copy(ve).multiplyScalar(S), vn.multiplyScalar(S), vc.multiplyScalar(z))
        .setPosition(va);
    }
  }

  /**
   * hang a spine on points that run from the head back: pts[i] is where bone i starts; every bone looks at
   * the one before it
   */
  spine(names, pts, up) {
    for (let i = 0; i < names.length; i++) {
      const o = this.bones[this.ix[names[i]]];
      const S = this.scale;
      const p = pts[i];
      const q = pts[i + 1] || p;
      const a = pts[i - 1] || p;
      vc.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]);
      if (vc.lengthSq() < 1e-6) vc.set(0, 0, 1);
      vc.normalize();
      vd.set(up?.[0] || 0, up?.[1] ?? 1, up?.[2] || 0);
      ve.crossVectors(vd, vc);
      if (ve.lengthSq() < 0.02) ve.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      ve.normalize();
      vn.crossVectors(vc, ve);
      (o.m ||= new THREE.Matrix4())
        .makeBasis(ve.multiplyScalar(S), vn.multiplyScalar(S), vc.multiplyScalar(S))
        .setPosition(p[0], p[1], p[2]);
    }
  }

  /** two-bone solve: hip b, target l.f (world) or l.free (root space) */
  reach(b, pw, dt) {
    const l = b.ik;
    if (l.free) {
      va.set(...l.free);
    } else {
      va.copy(l.f).applyMatrix4(m2.copy(rootM).invert());
    }
    if (this.air && !l.free) va.set(l.home[0], this.air < 0 ? 0 : (l.hang ?? 0.9), l.home[1]);
    const g = 1 - Math.exp(-(l.free || this.air ? 13 : 60) * Math.max(dt, 0.001));
    l.fl.lerp(va, g);
    va.copy(l.fl).applyMatrix4(rootM);
    va.y += (l.y || 0) * this.scale;
    va.applyMatrix4(m2.copy(pw).invert());
    const hx = b.o[0] + b.pc[0];
    const hy = b.o[1] + b.pc[1];
    const hz = b.o[2] + b.pc[2];
    va.x -= hx;
    va.y -= hy;
    va.z -= hz;
    const D = clamp(va.length(), Math.abs(l.l1 - l.l2) + 0.05, (l.l1 + l.l2) * 0.995);
    va.normalize();
    vb.copy(l.pv).addScaledVector(va, -l.pv.dot(va)).normalize();
    const ca = clamp((l.l1 * l.l1 + D * D - l.l2 * l.l2) / (2 * l.l1 * D), -1, 1);
    const sa = Math.sqrt(1 - ca * ca);
    vc.copy(va).multiplyScalar(ca).addScaledVector(vb, sa);
    vd.copy(va).multiplyScalar(D).addScaledVector(vc, -l.l1).normalize();
    const pole = va.copy(l.pv);
    frameOf(m1, vc, pole).multiply(l.ba);
    qa.setFromRotationMatrix(m1);
    frameOf(m1, vd, pole).multiply(l.bb);
    qb.setFromRotationMatrix(m1);
    (l.qb ||= new THREE.Quaternion()).copy(qa).invert().multiply(qb);
    m1.makeRotationFromQuaternion(qa);
    m1.setPosition(hx, hy, hz);
    b.w.multiplyMatrices(pw, m1);
  }

  /** keep feet where they stand; lift one group at a time when the body has moved on. ground(x,z) -> y */
  walk(dt, vx, vz, ground, o = {}) {
    const L = this.legs;
    const sy = Math.sin(this.yaw);
    const cy = Math.cos(this.yaw);
    const S = this.scale;
    const W = (hx, hz, out) => out.set(this.x + (hx * cy + hz * sy) * S, 0, this.z + (-hx * sy + hz * cy) * S);
    const sp = Math.hypot(vx, vz);
    const stride = (o.stride || 0.9) * S;
    const dur = clamp((o.dur || 0.3) / (1 + sp * 0.09), 0.1, 0.5);
    let busy = -1;
    for (const l of L) if (l.t < 1) busy = l.grp;
    for (const l of L) {
      W(l.home[0], l.home[1], va);
      va.x += vx * dur * 0.8;
      va.z += vz * dur * 0.8;
      va.y = ground(va.x, va.z);
      if (!l.on || Math.hypot(l.f.x - va.x, l.f.z - va.z) > stride * 4) {
        l.f.copy(va);
        l.t = 1;
        l.on = true;
      }
      const d = Math.hypot(l.f.x - va.x, l.f.z - va.z);
      if (
        l.t >= 1 &&
        !this.air &&
        !l.free &&
        (busy < 0 || busy === l.grp) &&
        d > (sp > 0.6 || this.turned ? stride * 0.55 : stride * 0.35)
      ) {
        l.t = 0;
        l.fr.copy(l.f);
        busy = l.grp;
      }
      if (l.t < 1) {
        l.t = Math.min(1, l.t + dt / dur);
        const k = l.t * l.t * (3 - 2 * l.t);
        l.f.lerpVectors(l.fr, va, k);
        l.f.y = l.fr.y + (va.y - l.fr.y) * k + Math.sin(l.t * Math.PI) * (o.lift || 0.55) * S;
        if (l.t >= 1) o.land?.(l);
      }
    }
  }

  /** world position of a bone-local point */
  at(n, out, x = 0, y = 0, z = 0) {
    return out.set(x, y, z).applyMatrix4(this.bones[this.ix[n]].w);
  }
}

export { DZ };
