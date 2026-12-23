// The pixel art of the weapon Aspects: drawn in tools/art with PixelFX's painter, baked to one greyscale atlas and
// set into the world in one instanced call. A slash lies at the height of the blade, a pool on the floor, a stab
// runs from hand to point; only what stands on its own faces the camera.
//   fx.art(name, x, y, z, c, size, ang, deep, flip, d, follow, pitch)   plays once
//   fx.show(name, x, y, z, c, size, ang, t, a, deep, flip, size2)      is drawn this frame, at moment t
// ang: the way it looks, or for 'along' the direction. size: radius, length or half width in the world.
// deep: colour of the shadows; without it, a darker neighbour of c. size2: length of a rope, or a pitch upward.
import * as THREE from 'three';
import { fx, PREMUL } from './fx.js';
import { U } from './materials.js';
import { ART, AW, AH } from './art-data.js';
import url from '../assets/art.png';

const MAX = 320;
const LIVE = 110;
const FL = 20;
const NAMES = Object.keys(ART);
const LAY = 0;
const ALONG = 1;
const STAND = 2;

const mat = new THREE.ShaderMaterial({
  ...PREMUL,
  uniforms: { uMap: { value: null }, uDark: U.uDark },
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec4 iA, iB, iC, iD, iE;
    varying vec2 vU;
    varying vec4 vC;
    varying vec3 vD;
    void main() {
      vec2 q = vec2(position.x*.5+.5, .5-position.y*.5);
      vU = iC.xy+q*iC.zw;
      vC = vec4(iD.xyz, iD.w);
      vD = iE.xyz;
      // where the picture's corner is, plus how far right and how far down
      vec4 c = viewMatrix*vec4(iA.xyz+vec3(iA.w, iB.x, iB.y)*q.x+vec3(iB.z, iB.w, iE.w)*q.y, 1.);
      c.z += .35;
      gl_Position = projectionMatrix*c;
    }
  `,
  // eight greys: ink, shadow, deep, dark, body, light, pale, white
  fragmentShader: /* glsl */ `
    uniform sampler2D uMap;
    varying vec2 vU;
    varying vec4 vC;
    varying vec3 vD;
    void main() {
      float t = texture2D(uMap, vU).r;
      if (t<.03) discard;
      vec3 c = t<.12 ? vD*.06
        : t<.24 ? vD*.3
        : t<.39 ? vD
        : t<.55 ? mix(vD, vC.rgb, .45)
        : t<.70 ? vC.rgb
        : t<.85 ? mix(vC.rgb, vec3(1.), .25)*1.08
        : t<.95 ? mix(vC.rgb, vec3(1.), .55)*1.1
        : mix(vC.rgb, vec3(1.), .85)*1.15;
      gl_FragColor = vec4(c*vC.a, vC.a);
    }
  `,
});

const arr = new Float32Array(MAX * FL);
let buf = null;
let geo = null;
let mesh = null;
let n = 0;
let ready = false;

const quad = (o, u, v, uv, c, a, deep) => {
  if (n >= MAX) return;
  const q = n++ * FL;
  arr[q] = o[0];
  arr[q + 1] = o[1];
  arr[q + 2] = o[2];
  arr[q + 3] = u[0];
  arr[q + 4] = u[1];
  arr[q + 5] = u[2];
  arr[q + 6] = v[0];
  arr[q + 7] = v[1];
  arr[q + 8] = uv[0] / AW;
  arr[q + 9] = uv[1] / AH;
  arr[q + 10] = uv[2] / AW;
  arr[q + 11] = uv[3] / AH;
  arr[q + 12] = c[0];
  arr[q + 13] = c[1];
  arr[q + 14] = c[2];
  arr[q + 15] = a;
  arr[q + 16] = deep[0];
  arr[q + 17] = deep[1];
  arr[q + 18] = deep[2];
  arr[q + 19] = v[2];
};

/** the shadow side of a colour: darker, fuller, and a step round the wheel, warm toward red and cold toward blue */
const known = new Map();
export function deepOf(c) {
  const k = ((c[0] * 60) | 0) * 1e4 + ((c[1] * 60) | 0) * 100 + ((c[2] * 60) | 0);
  let d = known.get(k);
  if (d) return d;
  const m = Math.max(c[0], c[1], c[2], 0.01);
  const lo = Math.min(c[0], c[1], c[2]);
  const f = c.map((v) => Math.max(0, (v - lo * 0.8) / (m - lo * 0.8 || 1)));
  const grey = lo / m > 0.75;
  if (grey) d = [0.05 * m, 0.06 * m, 0.17 * m];
  else if (c[0] >= c[2] && c[0] >= c[1] * 0.98) d = [0.42 * f[0], 0.17 * f[1] * f[1], 0.12 * f[2] + 0.02];
  else if (c[1] > c[0] && c[1] > c[2]) d = [0.03 + 0.05 * f[0], 0.24 * f[1], 0.1 + 0.2 * f[2]];
  else d = [0.2 * f[0], 0.13 * f[1] * f[1], 0.45 * f[2]];
  if (known.size > 400) known.clear();
  known.set(k, d);
  return d;
}

const up = new THREE.Vector3();
const right = new THREE.Vector3();
const back = new THREE.Vector3();
// the camera's own frame, kept from the last frame it was seen
const near = [0, 0, 1]; // along the floor toward the camera
let lean = 1.25; // how much longer a thing on the floor must be to look unsquashed

/** one frame of one effect. e: where it stands (x, y above the floor, z) */
function put(k, i, x, y, z, c, size, ang, a, deep, flip, size2, gy) {
  const f = k.f[Math.min(k.f.length - 1, Math.max(0, i))];
  let [u, v, w, h] = f;
  const ox = f[4];
  const oy = f[5];
  if (!w) return;
  const s = size / k.r;
  const Y = y + gy;
  const D = deep || deepOf(c);
  const m = flip ? -1 : 1;
  const S = Math.sin(ang);
  const K = Math.cos(ang);
  if (k.p === LAY) {
    const U = [S * s, 0, K * s];
    const V = [-K * s * m, 0, S * s * m];
    quad(
      [x - U[0] * ox - V[0] * oy, Y, z - U[2] * ox - V[2] * oy],
      [U[0] * w, 0, U[2] * w],
      [V[0] * h, 0, V[2] * h],
      [u, v, w, h],
      c,
      a,
      D,
    );
  } else if (k.p === ALONG) {
    const tilt = k.crop ? 0 : size2 || 0;
    const U = [S * s * Math.cos(tilt), Math.sin(tilt) * s, K * s * Math.cos(tilt)];
    if (k.crop) w = Math.min(w, size2 / s);
    // across the line, square to the eye
    let V = [U[1] * back.z - U[2] * back.y, U[2] * back.x - U[0] * back.z, U[0] * back.y - U[1] * back.x];
    const l = Math.hypot(...V) / s || 1;
    const q = (V[0] * up.x + V[1] * up.y + V[2] * up.z > 0 ? -1 : 1) * m;
    V = V.map((b) => (b / l) * q);
    quad(
      [0, 1, 2].map((j) => [x, Y, z][j] - U[j] * ox - V[j] * oy),
      U.map((b) => b * w),
      V.map((b) => b * h),
      [u, v, w, h],
      c,
      a,
      D,
    );
  } else if (k.p === STAND) {
    const r = s * m;
    const l = [x - right.x * ox * r, Y, z - right.z * ox * r];
    const U = [right.x * w * r, right.y * w * r, right.z * w * r];
    // above its foot the art stands; below it, it lies on the floor
    const top = Math.min(h, Math.max(0, oy));
    if (top > 0) {
      const t = oy * s;
      quad(
        [l[0] + up.x * t, l[1] + up.y * t, l[2] + up.z * t],
        U,
        [-up.x * top * s, -up.y * top * s, -up.z * top * s],
        [u, v, w, top],
        c,
        a,
        D,
      );
    }
    if (top < h) {
      const t = Math.max(0, -oy) * s * lean;
      const L = (h - top) * s * lean;
      // a thing in the air has nothing to lie on
      const air = y > 0.35;
      quad(
        air ? [l[0], l[1], l[2]] : [l[0] + near[0] * t, l[1] + 0.05, l[2] + near[2] * t],
        U,
        air ? [-up.x * (h - top) * s, -up.y * (h - top) * s, -up.z * (h - top) * s] : [near[0] * L, 0, near[2] * L],
        [u, v + top, w, h - top],
        c,
        a,
        D,
      );
    }
  } else {
    const r = s * m;
    quad(
      [x - K * ox * r, Y + oy * s, z + S * ox * r],
      [K * w * r, 0, -S * w * r],
      [0, -h * s, 0],
      [u, v, w, h],
      c,
      a,
      D,
    );
  }
}

const live = Array.from({ length: LIVE }, () => ({ k: null }));
let at = 0;
const isBase = (k) => (k.p === LAY ? 0.07 : 0);

export const art = {
  names: NAMES,

  init(scene) {
    geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
    );
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    buf = new THREE.InstancedInterleavedBuffer(arr, FL, 1);
    buf.setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC', 'iD', 'iE'].forEach((a, i) =>
      geo.setAttribute(a, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)),
    );
    geo.instanceCount = 0;
    mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5.4;
    mesh.visible = false;
    scene.add(mesh);
    fx.art = (...a) => this.play(...a);
    fx.show = (...a) => this.show(...a);
    new THREE.TextureLoader().load(url, (t) => {
      t.magFilter = t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.flipY = false;
      t.format = THREE.RGBAFormat;
      mat.uniforms.uMap.value = t;
      ready = true;
    });
  },

  play(name, x, y, z, c, size, ang = 0, deep, flip, d, follow, pitch) {
    const k = ART[name];
    if (!k) return;
    const l = live[(at = (at + 1) % LIVE)];
    l.k = k;
    l.t = 0;
    l.x = x;
    l.y = y + isBase(k);
    l.z = z;
    l.c = c;
    l.s = size;
    l.a = ang;
    l.deep = deep;
    l.m = flip;
    l.d = d || k.d;
    l.e = follow || null;
    l.p = pitch || 0;
    if (l.e) {
      l.x -= l.e.x;
      l.z -= l.e.z;
    }
    l.gy = l.e?.vy ?? fx.H(x, z);
  },

  /** name: or its number, as it comes from a friend */
  show(name, x, y, z, c, size, ang = 0, t = 0, a = 1, deep, flip, size2) {
    if (!ready || a <= 0.02) return;
    const k = ART[name] || ART[NAMES[name]];
    if (!k) return;
    const q = (t / k.d) * k.f.length;
    put(
      k,
      k.m === 1 ? (((q % k.f.length) + k.f.length) % k.f.length) | 0 : q | 0,
      x,
      y + isBase(k),
      z,
      c,
      size,
      ang,
      Math.min(1, a),
      deep,
      flip,
      size2,
      fx.H(x, z),
    );
  },

  update(dt, cam) {
    if (!mesh) return;
    if (ready) {
      for (const l of live) {
        if (!l.k) continue;
        const i = ((l.t / l.d) * l.k.f.length) | 0;
        l.t += dt;
        if (i >= l.k.f.length) {
          l.k = l.e = null;
          continue;
        }
        if (l.e) l.gy = l.e.vy ?? l.gy;
        put(l.k, i, l.x + (l.e?.x || 0), l.y, l.z + (l.e?.z || 0), l.c, l.s, l.a, 1, l.deep, l.m, l.p, l.gy);
      }
    }
    geo.instanceCount = n;
    mesh.visible = n > 0;
    if (n) {
      buf.clearUpdateRanges();
      buf.addUpdateRange(0, n * FL);
      buf.needsUpdate = true;
    }
    n = 0;
    up.setFromMatrixColumn(cam.matrixWorld, 1);
    right.setFromMatrixColumn(cam.matrixWorld, 0);
    back.setFromMatrixColumn(cam.matrixWorld, 2);
    const h = Math.hypot(back.x, back.z) || 1;
    near[0] = back.x / h;
    near[2] = back.z / h;
    lean = Math.min(2, 1 / Math.max(0.3, back.y));
  },

  clear() {
    for (const l of live) l.k = l.e = null;
    n = 0;
  },
};
