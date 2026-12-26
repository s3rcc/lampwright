import * as THREE from 'three';
import { U, charMaterials, floorMaterial, abyssMaterial } from '../render/materials.js';
import { R } from '../render/renderer.js';
import { fx } from '../render/fx.js';
import { REALMS } from './realms.js';
import { PROPS, SETS, cliffRock } from '../models/props.js';
import { rgb, rand, hypot, clamp, TAU, rng, css, lerp } from '../core/utils.js';
import { Field, CELL } from './field.js';
import { generate } from './mapgen.js';
import { wetAt } from './river.js';
import { raiseWalls, torchlight } from './rock.js';
import { THEMES } from './themes.js';
import { Turn, castsOf } from './turns.js';
import { G } from '../core/state.js';
import { LANDMARK } from '../models/landmarks.js';
import '../models/house.js';

// for moveProp, which is called every frame
const AT = new THREE.Matrix4();
const WHERE = new THREE.Vector3();
const TURNED = new THREE.Quaternion();
const LEAN = new THREE.Euler();
const SIZE = new THREE.Vector3();

const texs = new Map();
let ornTex = null;
let abyss = null;
let root = null;

/** painted, tileable ground texture; alpha holds height for bump shading */
function groundTex(id, realm) {
  if (texs.has(id)) return texs.get(id);
  if (texs.size > 5) {
    const k = texs.keys().next().value;
    texs.get(k).dispose();
    texs.delete(k);
  }
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true });
  const r = rng(id.length * 977 + 5);
  const [A, B] = realm.stone;
  const h = document.createElement('canvas');
  h.width = h.height = S;
  const y = h.getContext('2d', { willReadFrequently: true });
  x.fillStyle = css(B);
  x.fillRect(0, 0, S, S);
  y.fillStyle = '#3a3a3a';
  y.fillRect(0, 0, S, S);
  const mix = (a, b, t) => {
    const f = (s) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, clamp(t, 0, 1)));
    return `rgb(${f(16)},${f(8)},${f(0)})`;
  };
  const wrap = (f) => {
    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        x.save();
        y.save();
        x.translate(ox, oy);
        y.translate(ox, oy);
        f();
        x.restore();
        y.restore();
      }
    }
  };
  const poly = (pts, tone, hh) =>
    wrap(() => {
      const path = (k, q) => {
        k.beginPath();
        pts.forEach(([a, b], i) => (i ? k.lineTo(a, b) : k.moveTo(a, b)));
        k.closePath();
        if (q) k.fill();
      };
      x.fillStyle = mix(B, A, tone);
      path(x, 1);
      x.lineWidth = 5;
      x.strokeStyle = mix(B, 0, 0.45);
      x.stroke();
      y.fillStyle = `rgb(${hh},${hh},${hh})`;
      path(y, 1);
      y.lineWidth = 8;
      y.strokeStyle = '#303030';
      y.stroke();
    });
  if (realm.style === 'hex' || realm.style === 'hexb') {
    const w = 128;
    const H = 128;
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 8; i++) {
        const cx = i * w + ((j % 2) * w) / 2;
        const cy = j * H;
        const p = [];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * TAU;
          p.push([cx + Math.sin(a) * 74 * (0.93 + r() * 0.07), cy + Math.cos(a) * 82 * (0.93 + r() * 0.07)]);
        }
        poly(p, 0.35 + r() * 0.65, (130 + r() * 80) | 0);
      }
    }
  } else if (realm.style === 'earth') {
    // no slabs: trodden rock, with lumps in it that shine where the light falls
    for (let i = 0; i < 260; i++) {
      const [a, b, q] = [r() * S, r() * S, 14 + r() ** 2 * 62];
      const p = [];
      for (let k = 0; k < 7; k++)
        p.push([
          a + Math.sin((k / 7) * TAU) * q * (0.7 + r() * 0.5),
          b + Math.cos((k / 7) * TAU) * q * (0.6 + r() * 0.4),
        ]);
      const [tone, hh] = [0.15 + r() * 0.75, (90 + r() * 90) | 0];
      wrap(() => {
        for (const [ctx, fill] of [
          [x, mix(B, A, tone)],
          [y, `rgb(${hh},${hh},${hh})`],
        ]) {
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = fill;
          ctx.beginPath();
          p.forEach(([u, v], k) => (k ? ctx.lineTo(u, v) : ctx.moveTo(u, v)));
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      });
    }
  } else {
    const rows = realm.style === 'inlay' ? 4 : realm.style === 'plank' ? 16 : realm.style === 'slab' ? 8 : 6;
    const rh = S / rows;
    for (let j = 0; j < rows; j++) {
      const n = realm.style === 'inlay' ? 4 : realm.style === 'plank' ? 2 : 4 + ((r() * 3) | 0);
      const off = r() * S;
      let px = 0;
      for (let i = 0; i < n; i++) {
        const w = i === n - 1 ? S - px : (S / n) * (realm.style === 'inlay' ? 1 : 0.75 + r() * 0.5);
        const g = 5;
        const k = realm.style === 'flag' ? 12 : 3;
        const ja = () => (r() - 0.5) * k;
        poly(
          [
            [(off % S) + px + g + ja(), j * rh + g + ja()],
            [(off % S) + px + w - g + ja(), j * rh + g + ja()],
            [(off % S) + px + w - g + ja(), (j + 1) * rh - g + ja()],
            [(off % S) + px + g + ja(), (j + 1) * rh - g + ja()],
          ],
          0.4 + r() * 0.6,
          (120 + r() * 70) | 0,
        );
        px += w;
      }
    }
  }
  // paint strokes, cracks, moss / inlay
  for (let i = 0; i < 900; i++) {
    const a = r() * S;
    const b = r() * S;
    const l = 20 + r() * 70;
    const an = r() * TAU;
    const d = r() < 0.5;
    x.strokeStyle = d ? `rgba(0,0,0,${0.03 + r() * 0.05})` : `rgba(255,255,255,${0.02 + r() * 0.045})`;
    x.lineWidth = 4 + r() * 16;
    x.lineCap = 'round';
    wrap(() => {
      x.beginPath();
      x.moveTo(a, b);
      x.lineTo(a + Math.cos(an) * l, b + Math.sin(an) * l);
      x.stroke();
    });
  }
  for (let i = 0; i < 26; i++) {
    let a = r() * S;
    let b = r() * S;
    let an = r() * TAU;
    const p = [[a, b]];
    for (let k = 0; k < 7; k++) {
      an += (r() - 0.5) * 1.4;
      a += Math.cos(an) * 26;
      b += Math.sin(an) * 26;
      p.push([a, b]);
    }
    wrap(() => {
      for (const [q, s] of [
        [x, 'rgba(0,0,0,.4)'],
        [y, '#383838'],
      ]) {
        q.strokeStyle = s;
        q.lineWidth = 2.5;
        q.beginPath();
        p.forEach(([u, v], k) => (k ? q.lineTo(u, v) : q.moveTo(u, v)));
        q.stroke();
      }
    });
  }
  const ms = (realm.moss >> 16) + ',' + ((realm.moss >> 8) & 255) + ',' + (realm.moss & 255);
  if (realm.style === 'inlay') {
    wrap(() => {
      for (let j = 0; j <= 4; j++) {
        x.fillStyle = `rgba(${ms},.75)`;
        x.fillRect(0, j * 256 - 5, S, 10);
        y.fillStyle = '#d8d8d8';
        y.fillRect(0, j * 256 - 4, S, 8);
      }
      for (let j = 0; j < 4; j++) {
        x.strokeStyle = `rgba(${ms},.5)`;
        x.lineWidth = 6;
        x.beginPath();
        x.arc(j * 256, ((j * 2) % 4) * 256, 58, 0, TAU);
        x.stroke();
      }
    });
  } else {
    for (let i = 0; i < 70; i++) {
      const a = r() * S;
      const b = r() * S;
      for (let k = 0; k < 9; k++) {
        const u = a + (r() - 0.5) * 70;
        const v = b + (r() - 0.5) * 70;
        const q = 6 + r() * 20;
        wrap(() => {
          x.fillStyle = `rgba(${ms},.13)`;
          x.beginPath();
          x.arc(u, v, q, 0, TAU);
          x.fill();
        });
      }
    }
  }
  const p = x.getImageData(0, 0, S, S);
  const hd = y.getImageData(0, 0, S, S).data;
  const out = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    out[i * 4] = p.data[i * 4];
    out[i * 4 + 1] = p.data[i * 4 + 1];
    out[i * 4 + 2] = p.data[i * 4 + 2];
    out[i * 4 + 3] = hd[i * 4];
  }
  const t = new THREE.DataTexture(out, S, S);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  texs.set(id, t);
  return t;
}

function ornament() {
  if (ornTex) return ornTex;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, S, S);
  x.translate(S / 2, S / 2);
  x.strokeStyle = '#fff';
  x.fillStyle = '#fff';
  const ring = (r, w) => {
    x.lineWidth = w;
    x.beginPath();
    x.arc(0, 0, r, 0, TAU);
    x.stroke();
  };
  ring(246, 5);
  ring(226, 2);
  ring(168, 4);
  ring(70, 4);
  for (let i = 0; i < 28; i++) {
    x.save();
    x.rotate((i / 28) * TAU);
    x.beginPath();
    x.moveTo(0, -218);
    x.lineTo(5, -196 + (i % 4 ? 8 : 0));
    x.lineTo(0, -176);
    x.lineTo(-5, -196 + (i % 4 ? 8 : 0));
    x.fill();
    x.restore();
  }
  for (let i = 0; i < 7; i++) {
    x.save();
    x.rotate((i / 7) * TAU);
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(0, -164);
    x.quadraticCurveTo(44, -110, 0, -74);
    x.quadraticCurveTo(-44, -110, 0, -164);
    x.stroke();
    x.beginPath();
    x.arc(0, -114, 8, 0, TAU);
    x.fill();
    x.restore();
  }
  for (let i = 0; i < 8; i++) {
    x.save();
    x.rotate((i / 8) * TAU);
    x.beginPath();
    x.moveTo(0, -60);
    x.lineTo(8, -16);
    x.lineTo(-8, -16);
    x.fill();
    x.restore();
  }
  ornTex = new THREE.CanvasTexture(c);
  ornTex.anisotropy = 4;
  return ornTex;
}

/**
 * hand-placed scenery becomes a few big meshes, cut into squares so the camera can skip what it does not see.
 * Kept between visits.
 */
const stills = new Map();
const CHUNK = 15;

function still(key, list) {
  if (key && stills.has(key)) return stills.get(key);
  const cells = new Map();
  for (const d of list) {
    const k = Math.floor(d.x / CHUNK) + ',' + Math.floor(d.z / CHUNK);
    (cells.get(k) || cells.set(k, []).get(k)).push(d);
  }
  const out = [];
  for (const l of cells.values()) {
    let nv = 0;
    let ni = 0;
    for (const d of l) {
      d.g = PROPS[d.n]();
      nv += d.g.attributes.position.count;
      ni += d.g.index.count;
    }
    const P = new Float32Array(nv * 3);
    const N = new Float32Array(nv * 3);
    const SN = new Float32Array(nv * 3);
    const C = new Float32Array(nv * 3);
    const A = new Float32Array(nv * 2);
    const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0;
    let q = 0;
    for (const d of l) {
      const a = d.g.attributes;
      const n = a.position.count;
      const s = d.s || 1;
      const sx = s * (d.sx || 1);
      const c = Math.cos(d.yaw);
      const e = Math.sin(d.yaw);
      const t = d.tint || 1;
      const p = a.position.array;
      const o = a.normal.array;
      const w = a.snormal.array;
      const u = a.vcol.array;
      const x = a.aux.array;
      const ix = d.g.index.array;
      for (let i = 0; i < n; i++) {
        const j = i * 3;
        const k = (v + i) * 3;
        const X = p[j] * sx;
        const Z = p[j + 2] * s;
        P[k] = d.x + X * c + Z * e;
        P[k + 1] = d.y + p[j + 1] * s;
        P[k + 2] = d.z - X * e + Z * c;
        for (const [S, D] of [
          [o, N],
          [w, SN],
        ]) {
          const m = S[j] / (d.sx || 1);
          const r = S[j + 2];
          D[k] = m * c + r * e;
          D[k + 1] = S[j + 1];
          D[k + 2] = -m * e + r * c;
        }
        C[k] = u[j] * t;
        C[k + 1] = u[j + 1] * t;
        C[k + 2] = u[j + 2] * t;
        A[(v + i) * 2] = x[i * 2];
        A[(v + i) * 2 + 1] = Math.max(0, d.ground);
      }
      for (let i = 0; i < ix.length; i++) I[q + i] = ix[i] + v;
      v += n;
      q += ix.length;
    }
    const g = new THREE.BufferGeometry();
    for (const [n, a, k] of [
      ['position', P, 3],
      ['normal', N, 3],
      ['snormal', SN, 3],
      ['vcol', C, 3],
      ['aux', A, 2],
    ]) {
      g.setAttribute(n, new THREE.BufferAttribute(a, k));
    }
    g.setIndex(new THREE.BufferAttribute(I, 1));
    g.computeBoundingSphere();
    g.boundingSphere.radius += 3;
    out.push(g);
  }
  if (key) {
    stills.set(key, out);
    if (stills.size > 3) {
      const k = stills.keys().next().value;
      for (const g of stills.get(k)) g.dispose();
      stills.delete(k);
    }
  } else {
    out.own = true;
  }
  return out;
}

const th0 = (o) => (THEMES[o.realm]?.[o.theme] ? o.theme : null);

/** A chamber: the generated plan (footprint, height, cover) plus everything needed to draw it. */
export class Arena extends Field {
  constructor(opt) {
    super();
    this.opt = opt;
    const base = REALMS[opt.realm];
    const th = THEMES[opt.realm]?.[opt.theme];
    this.theme = th || null;
    const mood = th?.moods ? opt.seed % th.moods.length : -1; // the same place in another light
    this.realm = th
      ? {
          ...base,
          ...th.look,
          ...th.moods?.[mood],
          style: th.style,
          tex: `${opt.realm}_${opt.theme}${mood < 0 ? '' : mood}`,
        }
      : { ...base, tex: opt.realm };
    Object.assign(this, generate({ level: 0, kind: 'combat', doors: 0, ...opt }));
    // how far from the middle the camera follows; two roads reach into the corners, and a river
    // into everything
    this.camR = this.river ? 1e3 : Math.max(this.x1 - this.x0, this.z1 - this.z0) / 2 - (this.roads ? -2.5 : 5.5);
    this.set = th ? { ...th, sway: SETS[base.props].sway } : SETS[base.props];
    this.group = new THREE.Group();
    this.disposables = [];
    this.lamps = [];
    this.outs = [];
    this.im = {};
    this.mats = charMaterials(false, 0.04);
    this.pm = charMaterials(false, 0.035);
    this.disposables.push(this.mats.main, this.mats.out, this.mats.shadow, this.pm.main, this.pm.out, this.pm.shadow);
    this.build();
  }

  /** height with the stairs cut into steps, as drawn */
  tread(x, z) {
    let y = 0;
    for (const t of this.terr) if (t.h > y && x >= t.x0 && x < t.x1 && z >= t.z0 && z < t.z1) y = t.h;
    for (const s of this.stairs) {
      if (x >= s.x0 && x < s.x1 && z >= s.z0 && z < s.z1) {
        const L = s.dx ? s.x1 - s.x0 : s.z1 - s.z0;
        const u = s.dx ? (s.dx > 0 ? x - s.x0 : s.x1 - x) : s.dz > 0 ? z - s.z0 : s.z1 - z;
        const n = Math.round(L / 0.4);
        y = Math.max(y, s.h0 + ((s.h1 - s.h0) * (clamp(Math.floor(u / 0.4 + 1e-4), 0, n - 1) + 0.5)) / n);
      }
    }
    return y;
  }

  /** nearest higher ledge, for the shade at its foot */
  foot(x, z, y) {
    let d = 9;
    for (const t of this.terr) {
      if (t.h > y + 0.3) {
        d = Math.min(d, hypot(Math.max(t.x0 - x, x - t.x1, 0), Math.max(t.z0 - z, z - t.z1, 0)));
      }
    }
    return d;
  }

  /** colour of the ground at a point, softened where two places meet */
  ground(x, z, out) {
    let r = 0;
    let g = 0;
    let b = 0;
    let h = 0;
    let w = 0;
    if (this.rock) {
      // the light of the torches, and how much water stands here
      const l = torchlight(this.torches, x, z);
      const wet = this.river && !this.river.star ? wetAt(this.river.path, x, z) : 0;
      out.push(...rgb(this.realm.lamp).map((v) => v * l), wet);
      return;
    }
    for (const q of this.zones) {
      const d = Math.max(q.x0 - x, x - q.x1, q.z0 - z, z - q.z1);
      const k = clamp(0.5 - d / 1.6, 0, 1);
      if (k > 0) {
        r += q.tint[0] * k;
        g += q.tint[1] * k;
        b += q.tint[2] * k;
        h += q.hot * k;
        w += k;
      }
    }
    w ? out.push(r / w, g / w, b / w, h / w) : out.push(1, 1, 1, 0);
  }

  build() {
    const r = this.r;
    const realm = this.realm;
    const set = this.set;
    const C = CELL;
    const { x0, z0, x1, z1, nx, nz } = this;
    // ---- floor: one mesh for every level, so telegraphs and shadows share its stencil
    const P = [];
    const ED = [];
    const ZN = [];
    const own = this.rock || this.zones.length > 0; // every corner has a colour of its own
    const put = (x, y, z, base) => {
      P.push(x, y, z);
      if (own) this.ground(x, z, ZN);
      ED.push(Math.max(0, Math.min(-this.sdf(x, z), 0.2 + this.foot(x, z, base))), base);
    };
    for (const { i, j, pts } of this.cellsP) {
      const cx = x0 + (i + 0.5) * C;
      const cz = z0 + (j + 0.5) * C;
      const st = this.stairs.find((s) => cx >= s.x0 && cx < s.x1 && cz >= s.z0 && cz < s.z1);
      if (!st) {
        const y = this.tread(cx, cz);
        for (let k = 1; k < pts.length - 1; k++) {
          put(pts[0][0], y, pts[0][1], y);
          put(pts[k][0], y, pts[k][1], y);
          put(pts[k + 1][0], y, pts[k + 1][1], y);
        }
      } else {
        for (let k = 0; k < 2; k++) {
          const a = k * 0.4;
          const X = !!st.dx;
          const ax = x0 + i * C + (X ? a : 0);
          const az = z0 + j * C + (X ? 0 : a);
          const bx = ax + (X ? 0.4 : C);
          const bz = az + (X ? C : 0.4);
          const y = this.tread((ax + bx) / 2, (az + bz) / 2);
          for (const [x, z] of [
            [ax, az],
            [ax, bz],
            [bx, bz],
            [ax, az],
            [bx, bz],
            [bx, az],
          ]) {
            put(x, y, z, y);
          }
        }
      }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    fg.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(ED), 2));
    if (own) fg.setAttribute('zone', new THREE.BufferAttribute(new Float32Array(ZN), 4));
    const fm = floorMaterial(groundTex(realm.tex, realm), ornament(), this.rock ? 'under' : own ? 'zones' : '');
    const fu = fm.uniforms;
    const oc = rgb(realm.orn);
    const mk0 = this.mark || [0, 0];
    fu.uOrnCol.value.setRGB(...oc);
    fu.uTone.value.setRGB(...realm.tone);
    fu.uWet.value = realm.wet;
    fu.uOrnPos.value.set(
      ...(this.opt.orn || [mk0[0], mk0[1], this.pattern === 'boss' ? 8 : 4.6]),
      this.rock ? 0 : ({ quiet: 0.25, hub: 0.4 }[this.opt.kind] ?? 0.55),
    );
    this.floorU = fu;
    const floor = new THREE.Mesh(fg, fm);
    floor.frustumCulled = false;
    floor.renderOrder = -1;
    this.group.add(floor);
    this.disposables.push(fg, fm);
    // ---- cliffs round the footprint, walls and coping between levels
    const cp = [];
    const cn = [];
    const cs = [];
    const cc = [];
    const ca = [];
    const [cA, cB] = realm.cliff.map(rgb);
    const lip = rgb(realm.stone[0]).map((v) => v * 1.25);
    const jag = (x, z, k) => Math.sin(x * 1.7 + k * 2.1) * Math.cos(z * 1.9 - k) * 0.5;
    const rows = [
      [0, 0],
      [0.16, -0.04],
      [0.2, -0.5],
      [-0.1, -1.6],
      [0.35, -3.4],
      [-0.6, -7.5],
    ];
    const quad = (A, B, D, E, n, c1, c2, g = 0) => {
      for (const [p, c] of [
        [A, c1],
        [B, c1],
        [D, c2],
        [A, c1],
        [D, c2],
        [E, c2],
      ]) {
        cp.push(...p);
        cn.push(...n);
        cs.push(n[0], 0, n[2]);
        cc.push(...c);
        ca.push(g, 0);
      }
    };
    for (const [a, b] of this.rock ? [] : this.segs) {
      const nr = [b[1] - a[1], -(b[0] - a[0])];
      const l = hypot(nr[0], nr[1]) || 1;
      let ox = nr[0] / l;
      let oz = nr[1] / l;
      const mx = (a[0] + b[0]) / 2;
      const mz = (a[1] + b[1]) / 2;
      if (this.sdf(mx + ox * 0.4, mz + oz * 0.4) < 0) {
        ox = -ox;
        oz = -oz;
      }
      const y0 = this.tread(
        (Math.floor((mx - ox * 0.02 - x0) / C) + 0.5) * C + x0,
        (Math.floor((mz - oz * 0.02 - z0) / C) + 0.5) * C + z0,
      );
      for (let k = 0; k < rows.length - 1; k++) {
        const q = (p, m) => {
          const w = rows[m];
          const jj = m > 1 ? jag(p[0], p[1], m) : 0;
          return [p[0] + ox * (w[0] + jj), y0 + w[1] + (m > 1 ? jj * 0.7 : 0), p[1] + oz * (w[0] + jj)];
        };
        const ny = k === 0 ? 1 : 0.15;
        const nl = Math.hypot(1, ny);
        const col = (m) => (m <= 1 ? lip : [0, 1, 2].map((i) => lerp(cA[i], cB[i], (m - 2) / 3)));
        quad(
          q(a, k),
          q(b, k),
          q(b, k + 1),
          q(a, k + 1),
          [(k ? ox : 0) / nl, ny / nl, (k ? oz : 0) / nl],
          col(k),
          col(k + 1),
        );
      }
    }
    const wt = cA.map((v) => v * 1.5);
    const wb = cB.map((v, i) => v * 0.6 + cA[i] * 0.25);
    const og = oc.map((v) => v * 0.55);
    const face = (ax, az, bx, bz, ex, ez) => {
      const mx = (ax + bx) / 2;
      const mz = (az + bz) / 2;
      if (this.sdf(mx, mz) > 0) return;
      const a = this.tread(mx + ex * 0.05, mz + ez * 0.05);
      const b = this.tread(mx - ex * 0.05, mz - ez * 0.05);
      if (Math.abs(a - b) < 0.03) return;
      const s = a > b ? -1 : 1;
      const hi = Math.max(a, b);
      const lo = Math.min(a, b);
      const n = [ex * s, 0, ez * s];
      const big = hi - lo > 0.6;
      const o = big ? 0.1 : 0.03;
      const pt = (x, z, y, k) => [x + n[0] * k, y, z + n[2] * k];
      const m = big ? hi - 0.24 : hi - 0.06;
      quad(
        pt(ax, az, hi + 0.015, big ? -0.34 : -0.05),
        pt(bx, bz, hi + 0.015, big ? -0.34 : -0.05),
        pt(bx, bz, hi + 0.015, o),
        pt(ax, az, hi + 0.015, o),
        [0, 1, 0],
        lip,
        lip,
      );
      quad(
        pt(ax, az, hi + 0.015, o),
        pt(bx, bz, hi + 0.015, o),
        pt(bx, bz, m, o),
        pt(ax, az, m, o),
        n,
        lip,
        big ? lip.map((v) => v * 0.6) : lip,
      );
      if (big) {
        quad(
          pt(ax, az, m, 0.03),
          pt(bx, bz, m, 0.03),
          pt(bx, bz, m - 0.07, 0.03),
          pt(ax, az, m - 0.07, 0.03),
          n,
          og,
          og,
          0.8,
        );
        quad(
          pt(ax, az, m - 0.07, 0),
          pt(bx, bz, m - 0.07, 0),
          pt(bx, bz, lo - 0.02, 0),
          pt(ax, az, lo - 0.02, 0),
          n,
          wt,
          wb,
        );
      } else {
        quad(
          pt(ax, az, m, 0),
          pt(bx, bz, m, 0),
          pt(bx, bz, lo - 0.02, 0),
          pt(ax, az, lo - 0.02, 0),
          n,
          lip.map((v) => v * 0.45),
          lip.map((v) => v * 0.3),
        );
      }
    };
    if (this.top) {
      for (let j = 0; j <= nz * 2; j++) {
        for (let i = 0; i <= nx * 2; i++) {
          const x = x0 + i * 0.4;
          const z = z0 + j * 0.4;
          face(x, z, x, z + 0.4, 1, 0);
          face(x, z, x + 0.4, z, 0, 1);
        }
      }
    }
    const cg = new THREE.BufferGeometry();
    for (const [n, a, k] of [
      ['position', cp, 3],
      ['normal', cn, 3],
      ['snormal', cs, 3],
      ['vcol', cc, 3],
      ['aux', ca, 2],
    ]) {
      cg.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), k));
    }
    this.mats.main.side = THREE.DoubleSide;
    if (this.rock) this.raise();
    const cl = new THREE.InstancedMesh(cg, this.mats.main, 1);
    cl.setMatrixAt(0, new THREE.Matrix4());
    cl.frustumCulled = false;
    this.group.add(cl);
    this.disposables.push(cg, cl);
    // ---- props: [x, y, z, yaw, scale, tint, stretch x]
    const inst = (this.inst = {});
    const add = (n, x, y, z, yaw, s, tint = 1, sx = 1) => (inst[n] ||= []).push([x, y, z, yaw, s, tint, sx]) - 1;
    const nearDoor = (x, z, d) =>
      this.doors.some((q) => hypot(q.x - x, q.z - z) < d) ||
      (this.opt.keep || []).some((q) => hypot(q[0] - x, q[1] - z) < q[2]);
    const edge = this.edge;
    const one = (l) => l[(r() * l.length) | 0];
    for (const d of this.doors) add(realm.door || 'door', d.x + d.nx * 0.5, d.y, d.z + d.nz * 0.5, d.yaw, 1);
    for (const o of this.obs) {
      if (o.prop) {
        const len = o.r ? 1 : (Math.max(o.hx, o.hz) * 2) / 2.4;
        o.inst = [
          o.prop,
          add(
            o.prop,
            o.x,
            o.y,
            o.z,
            o.r ? r() * TAU : (o.turned ? Math.PI / 2 : 0) + (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 0.1,
            o.s || 1,
            0.92 + r() * 0.2,
            len,
          ),
        ];
      }
    }
    for (const v of this.vents) add('grate', v.x, this.hAt(v.x, v.z), v.z, r() * TAU, 1);
    const placed = (this.torches || []).map((t) => [t.x, t.z]);
    for (const t of this.torches || []) {
      add('torch', t.x - t.nx * 0.05, t.y, t.z - t.nz * 0.05, t.yaw, 1);
      this.lamps.push({ x: t.x - t.nx * 0.6, z: t.z - t.nz * 0.6, y: t.y + 2.3, ph: r() * 9, r: 4 });
    }
    const order = (this.bare ? [] : edge).map((e) => [r(), e]).sort((a, b) => a[0] - b[0]);
    const hall = this.opt.kind === 'boss' && th0(this.opt);
    if (hall) {
      const q = -14.9;
      add(LANDMARK(hall), q, -0.15, q, Math.PI / 4, 1);
      for (let i = 0; i < 11; i++) {
        const a = r() * TAU;
        const d = 9 + r() * 5.4;
        const x = Math.sin(a) * d;
        const z = Math.cos(a) * d;
        if (x + z > -9 && this.sdf(x, z) < -0.8) add('fallen', x, 0, z, r() * TAU, 0.9 + r() * 0.35, 0.9);
      }
    }
    for (const [, e] of order) {
      if (e.pit || (hall && e.nx + e.nz < -1.05)) continue;
      const tall = e.back > 0.25;
      const gap = tall ? 2.7 : 3.4;
      const off = this.rock ? -0.2 : tall ? 1.0 + r() * 0.5 : 0.35; // in front of a wall, or beyond the edge
      const x = e.x + e.nx * off;
      const z = e.z + e.nz * off;
      if (placed.some((p) => hypot(p[0] - x, p[1] - z) < gap) || nearDoor(x, z, 3.2)) continue;
      if (this.rock && (e.back < -0.2 || r() < 0.4)) continue; // nothing in front of a wall that is cut low
      if (!tall && r() < 0.35) continue;
      placed.push([x, z]);
      const n = tall ? one(set.tall) : e.back < -0.3 ? set.low[(r() * Math.min(2, set.low.length)) | 0] : one(set.low);
      add(
        n,
        x,
        e.y - (tall ? 0.15 : 0),
        z,
        Math.atan2(-e.nx, -e.nz) + (r() - 0.5) * (this.rock ? 0.15 : 0.6),
        (tall ? 0.85 : 0.7) + r() * 0.4,
        0.85 + r() * 0.3,
      );
      if (tall && !this.rock && r() < 0.45) this.lamps.push({ x: e.x - e.nx * 0.5, z: e.z - e.nz * 0.5, ph: r() * 9 });
    }
    for (let i = 0; i < (this.bare ? 0 : this.rock ? edge.length / 7 : 38); i++) {
      const e = edge[(r() * edge.length) | 0];
      const d = 0.5 + r() * 1.1;
      const x = e.x - e.nx * d;
      const z = e.z - e.nz * d;
      if (
        nearDoor(x, z, 2.6) ||
        Math.abs(this.hAt(x, z) - e.y) > 0.05 ||
        this.stairs.some((s) => x > s.x0 - 0.5 && x < s.x1 + 0.5 && z > s.z0 - 0.5 && z < s.z1 + 0.5)
      ) {
        continue;
      }
      add(one(set.small), x, e.y, z, r() * TAU, 0.45 + r() * 0.4, 0.8 + r() * 0.4);
    }
    // clutter hugging cover and the foot of ledges, so nothing stands on a bare plate
    for (const o of this.obs) {
      if (!o.brk && r() < 0.75) {
        const a = r() * TAU;
        const q = (o.r || 0.42) + 0.35;
        const x = o.x + Math.sin(a) * q;
        const z = o.z + Math.cos(a) * q;
        if (this.sdf(x, z) < -0.5 && Math.abs(this.hAt(x, z) - o.y) < 0.05) {
          add(one(set.small), x, o.y, z, r() * TAU, 0.35 + r() * 0.3, 0.9);
        }
      }
    }
    for (const [x, z, r2] of this.lampsAt) this.lamps.push({ x, z, ph: x * 3 + z, r: r2 });
    if (!this.bare) {
      for (const t of this.terr) {
        for (let i = 0; i < 7; i++) {
          const s = r() < 0.5;
          const x = s ? (r() < 0.5 ? t.x0 - 0.35 : t.x1 + 0.35) : lerp(t.x0, t.x1, r());
          const z = s ? lerp(t.z0, t.z1, r()) : r() < 0.5 ? t.z0 - 0.35 : t.z1 + 0.35;
          if (
            this.sdf(x, z) > -0.6 ||
            this.hAt(x, z) > t.h - 0.9 ||
            nearDoor(x, z, 2.6) ||
            this.stairs.some((q) => x > q.x0 - 0.8 && x < q.x1 + 0.8 && z > q.z0 - 0.8 && z < q.z1 + 0.8)
          ) {
            continue;
          }
          add(one(set.small), x, this.hAt(x, z), z, r() * TAU, 0.4 + r() * 0.35, 0.8 + r() * 0.3);
          if (!this.rock && r() < 0.25) this.lamps.push({ x, z, ph: r() * 9 });
        }
      }
    }
    if (this.obs.some((o) => o.mark)) {
      const o = this.obs.find((q) => q.mark);
      this.lamps.push({ x: o.x, z: o.z, ph: 1, r: 5 });
    }
    // background islands sinking into fog
    const far = [];
    for (let i = 0; i < (this.rock ? 0 : 26); i++) {
      const a = r() * TAU;
      const d = Math.max(x1 - x0, z1 - z0) / 2 + 7 + r() * 20;
      const x = this.cx + Math.sin(a) * d;
      const z = this.cz + Math.cos(a) * d;
      const y = -4.5 - r() * 5;
      if (x + z > 14 && y > -7) continue;
      far.push([x, y - 2.5, z, r() * TAU, 1.5 + r() * 2.5]);
      if (y > -7 && !this.bare) add(one(set.tall), x, y - 0.2, z, r() * TAU, 1 + r() * 0.8, 0.7);
    }
    // a skyline of big things. The camera looks from +x+z, so each stands further off than all the floor in its line of
    // view: it can never come between the player and the fight
    const sky = [];
    if (set.skyline && !this.bare) {
      const R2 = Math.SQRT1_2;
      const far0 = (Math.hypot(x1 - x0, z1 - z0) / 2 + 4) | 0;
      const back = (v) => {
        for (let u = -far0; u < 0; u += 0.5) {
          if (this.sdf(this.cx + (u + v) * R2, this.cz + (u - v) * R2) < 0.3) return u;
        }
        return 0;
      };
      for (const k of [-2, -1, 0, 1, 2]) {
        const size = 0.72 + r() * 0.24;
        const v = k * 10.5 + (r() - 0.5) * 3;
        const deep = 7.5 + (k & 1 ? 5 : 0) + r() * 2.5;
        if (hall && !k) continue; // the hall has its own giant there
        let u = 0;
        for (let w = -9; w <= 9; w += 1.5) u = Math.min(u, back(v + w));
        u -= deep;
        sky.push([
          this.cx + (u + v) * R2,
          -7.5 - r() * 2,
          this.cz + (u - v) * R2,
          Math.PI / 4 + r() * 0.5 - 0.25,
          size,
        ]);
      }
    }
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const p = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const col = new THREE.Color();
    const batch = (geo, list, mats, shadow, outline) => {
      const out = [];
      const mk = (mat, ro) => {
        const I = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((l, i) => {
          m.compose(p.set(l[0], l[1], l[2]), q.setFromAxisAngle(up, l[3]), sc.set(l[4] * (l[6] ?? 1), l[4], l[4]));
          I.setMatrixAt(i, m);
          if (mat === mats.main) I.setColorAt(i, col.setRGB(l[5] ?? 1, l[5] ?? 1, l[5] ?? 1));
        });
        I.frustumCulled = false;
        I.renderOrder = ro;
        this.group.add(I);
        this.disposables.push(I);
        out.push(I);
        return I;
      };
      mk(mats.main, 0);
      const o = mk(mats.out, 0);
      o.visible = outline;
      this.outs.push(o);
      if (shadow) mk(mats.shadow, 1);
      return out;
    };
    this.stands = []; // scenery as tall as a hero, solid or not: what a camera close to the floor has to look past
    for (const n in inst) {
      const sw = set.sway?.[n] || 0;
      const mats = sw ? charMaterials(false, 0.035) : this.pm;
      mats.u.uSway.value = sw;
      if (sw) this.disposables.push(mats.main, mats.out, mats.shadow);
      const geo = PROPS[n]();
      this.im[n] = batch(geo, inst[n], mats, true, R.t.outline);
      if (!geo.boundingBox) geo.computeBoundingBox();
      const b = geo.boundingBox;
      for (const [x, y, z, , s] of inst[n]) {
        if (b.max.y * s > 1)
          this.stands.push({ x, y, z, r: Math.min(2, (b.max.x - b.min.x) * s * 0.4), h: b.max.y * s });
      }
    }
    if (sky.length) this.sky = this.im[set.skyline] = batch(PROPS[set.skyline](), sky, this.pm, false, R.t.outline);
    // hand-placed scenery. `on` and `off` name things the player has done, so the house changes with them
    const sv = this.opt.has || {};
    const list = this.place
      .filter((d) => (!d.on || sv[d.on]) && !(d.off && sv[d.off]))
      .map((d) => {
        const h = this.height(d.x, d.z);
        const y = d.at ?? h + (d.y || 0);
        return { ...d, y, ground: d.at !== undefined ? Math.max(d.at, 0) : y };
      });
    if (list.length) {
      const gs = still(this.opt.keepAs && this.opt.keepAs + Object.keys(sv).sort().join(), list);
      if (gs.own) this.disposables.push(...gs);
      for (const g of gs) {
        for (const [mat, ro] of [
          [this.pm.main, 0],
          [this.pm.out, 0],
          [this.pm.shadow, 1],
        ]) {
          const I = new THREE.InstancedMesh(g, mat, 1);
          I.setMatrixAt(0, new THREE.Matrix4());
          I.renderOrder = ro;
          I.boundingSphere = g.boundingSphere.clone();
          this.group.add(I);
          this.disposables.push(I);
          if (mat === this.pm.out) {
            I.visible = R.t.outline;
            this.outs.push(I);
          }
        }
      }
    }
    const rockM = charMaterials(false, 0.04);
    rockM.u.uTint.value.setRGB(...cA);
    this.disposables.push(rockM.main, rockM.out, rockM.shadow);
    if (far.length) {
      batch(cliffRock(), far, rockM, false, false);
      this.outs.pop();
    }
    this.relief();
    root.add(this.group);
    this.applyLook();
  }

  /** the walls of a place in the rock, and the torches on them */
  raise() {
    const g = new THREE.BufferGeometry();
    const lists = raiseWalls(this, this.realm, this.realm.style !== 'earth');
    for (const n in lists)
      g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(lists[n]), n === 'aux' ? 2 : 3));
    const I = new THREE.InstancedMesh(g, this.mats.main, 1);
    I.setMatrixAt(0, new THREE.Matrix4());
    I.frustumCulled = false;
    this.group.add(I);
    this.disposables.push(g, I);
  }

  /** the way on stays hidden until the hall is empty */
  doorsVisible(v) {
    for (const I of this.im[this.realm.door || 'door'] || []) {
      I.visible = v && (!this.outs.includes(I) || R.t.outline);
    }
  }

  /** height map shared with the ground decals and shadows */
  relief() {
    let t = null;
    if (this.top) {
      const d = new Uint8Array(this.hg.length);
      for (let i = 0; i < d.length; i++) d[i] = Math.round((this.hg[i] / 4) * 255);
      t = new THREE.DataTexture(d, this.hw, this.hd, THREE.RedFormat);
      t.minFilter = t.magFilter = THREE.NearestFilter;
      t.unpackAlignment = 1;
      t.needsUpdate = true;
      this.disposables.push(t);
    }
    fx.relief(this, t);
  }

  /** take a broken object out of the room: draw, collision and paths */
  remove(o) {
    const i = this.obs.indexOf(o);
    if (i < 0) return;
    this.obs.splice(i, 1);
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    if (o.inst) {
      for (const I of this.im[o.inst[0]]) {
        I.setMatrixAt(o.inst[1], z);
        I.instanceMatrix.needsUpdate = true;
      }
    }
    this.nav();
  }

  /** n of the same thing, in place of one prop each: a call to draw them all. They are nowhere until moveProp() */
  herd(n, count) {
    const g = PROPS[n]();
    const M = (this.sm ||= (() => {
      const q = charMaterials(false, 0.035);
      this.disposables.push(q.main, q.out, q.shadow);
      return q;
    })());
    const parts = [];
    for (const [mat, ro] of [
      [M.main, 0],
      [M.out, 0],
      [M.shadow, 1],
    ]) {
      const I = new THREE.InstancedMesh(g, mat, count);
      I.frustumCulled = false;
      I.renderOrder = ro;
      this.group.add(I);
      this.disposables.push(I);
      if (mat === M.out) {
        I.visible = R.t.outline;
        this.outs.push(I);
      }
      parts.push(I);
    }
    for (let i = 0; i < count; i++) this.moveProp(parts, 0, 0, 0, 0, 0, i);
    return parts;
  }

  /** where the i-th of a herd is now. s 0: nowhere */
  moveProp(parts, x, y, z, yaw = 0, s = 1, i = 0, pitch = 0, roll = 0) {
    AT.compose(WHERE.set(x, y, z), TURNED.setFromEuler(LEAN.set(pitch, yaw, roll, 'YXZ')), SIZE.set(s, s, s));
    for (const I of parts) {
      I.setMatrixAt(i, AT);
      I.instanceMatrix.needsUpdate = true;
    }
  }

  /** place one authored prop (stations, stalls); r > 0 makes it solid */
  prop(n, x, z, yaw = 0, s = 1, r = 0) {
    this.moveProp(this.herd(n, 1), x, this.hAt(x, z), z, yaw, s);
    if (r) {
      this.obs.push({ x, z, r, y: this.hAt(x, z), h: 3 });
      if (!this.bare) this.nav();
    } // authored places call nav() once, when everything stands
  }

  applyLook() {
    const L = this.realm;
    U.uSunCol.value.setRGB(...L.sun);
    U.uShadeCol.value.setRGB(...L.shade);
    U.uSkyCol.value.setRGB(...L.sky);
    U.uRimCol.value.setRGB(...L.rim);
    U.uFogCol.value.setRGB(...rgb(L.fog));
    R.mOut.uniforms.uLift.value.setRGB(...rgb(L.lift));
    if (!abyss) {
      abyss = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), abyssMaterial());
      abyss.rotation.x = -Math.PI / 2;
      abyss.position.y = -11;
      abyss.renderOrder = -2;
      abyss.frustumCulled = false;
      root.add(abyss);
    }
    abyss.material.uniforms.uA.value.setRGB(...rgb(L.a));
    abyss.material.uniforms.uB.value.setRGB(...rgb(L.b));
    abyss.scale.setScalar(this.opt.realm === 'hub' || this.river ? 2.2 : 1);
    abyss.position.x = this.cx;
    abyss.position.z = this.cz;
    this.seaU = abyss.material.uniforms;
  }

  /**
   * the light of this place on its way to another: k 0 to 1. to: sun, shade, sky, rim as in REALMS, fog as a number.
   * Without arguments it is again as it was before the first call, in a hall that has turned too
   */
  shine(to, k = 0) {
    const lights = { sun: U.uSunCol, shade: U.uShadeCol, sky: U.uSkyCol, rim: U.uRimCol, fog: U.uFogCol };
    if (!to && !this.own) return;
    this.own ||= Object.fromEntries(Object.entries(lights).map(([n, u]) => [n, u.value.toArray()]));
    for (const n in lights) {
      const goal = !to ? this.own[n] : n === 'fog' ? rgb(to.fog) : to[n];
      lights[n].value.setRGB(...this.own[n].map((v, i) => lerp(v, goal[i], k)));
    }
    if (!to) this.own = null;
  }

  /** it will turn soon: the models are painted now, one a frame, so that nothing stutters */
  prepare(name) {
    this.casts = castsOf(this, name);
  }

  /** the hall becomes another while everybody stands in it: a name from TURNS in turns.js */
  turn(name) {
    this.turned = new Turn(this, name);
  }

  update(dt) {
    this.casts?.next();
    this.turned?.update(dt);
    const c = rgb(this.realm.lamp);
    const t = G.time;
    this.mt = (this.mt || 0) - dt;
    const near = this.lamps;
    for (const l of near) {
      const f = 0.85 + 0.15 * Math.sin(t * 7 + l.ph) * Math.sin(t * 3.1 + l.ph * 2);
      if (this.rock && hypot(l.x - R.focus.x, l.z - R.focus.z) > 24) continue;
      fx.ambient(l.x, l.z, l.r || 3.2, c, 0.22 * f);
      if (l.y) fx.glow(l.x, l.y, l.z, 0.75 * f, c, 0.55 * f);
    }
    if (this.mt <= 0) {
      this.mt = 0.09 / fx.density;
      const f = R.focus;
      fx.mote(
        f.x + rand(-13, 13),
        rand(0.2, 5),
        f.z + rand(-13, 13),
        c,
        rand(0.02, 0.06),
        rand(2, 4),
        rand(0.1, 0.7),
        0.7,
      );
    }
  }

  dispose() {
    root.remove(this.group);
    for (const d of this.disposables) {
      if (!d.isMaterial) {
        d.dispose?.();
      }
    } /* materials stay so their compiled programs remain cached between rooms */
  }
}

export const setArenaRoot = (s) => {
  root = s;
};
