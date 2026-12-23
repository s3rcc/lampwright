// The photo studio: poses the game's own models under a fixed light and develops them as cut-out pictures.
// Only tools/bake-portraits.mjs loads this file. Nothing in the game imports it, so it never ships.
import * as THREE from 'three';
import { U } from './materials.js';
import { Rig, rigScene, setRigScene } from './rig.js';
import { R } from './renderer.js';

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(20, 1, 0.1, 400);
const look = new THREE.Vector3();

const light = {
  sun: new THREE.Vector3(-0.55, 0.8, 0.62).normalize(),
  key: [1.16, 1.08, 0.95],
  shade: [0.34, 0.27, 0.38],
  sky: [0.42, 0.4, 0.52],
  rim: [1.5, 1.05, 0.62],
};

const aces = (x) => Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));

// ---------------------------------------------------------------- tracings for the woodcut pack (tools/print/figure.py)
/** gives every solid of a model a number: triangles that share a corner belong together */
const number = (g) => {
  if (g.attributes.prim) return;
  const p = g.attributes.position;
  const ix = g.index?.array;
  const n = ix ? ix.length : p.count;
  const up = new Int32Array(p.count).map((_, i) => i);
  const top = (i) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  const at = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 4000)},${Math.round(p.getY(i) * 4000)},${Math.round(p.getZ(i) * 4000)}`;
    if (at.has(k)) up[top(i)] = top(at.get(k));
    else at.set(k, i);
  }
  for (let i = 0; i < n; i += 3) {
    const [a, b, c] = [0, 1, 2].map((q) => top(ix ? ix[i + q] : i + q));
    up[b] = a;
    up[top(c)] = a;
  }
  const id = new Map();
  const v = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const t = top(i);
    if (!id.has(t)) id.set(t, id.size + 1);
    v[i] = id.get(t);
  }
  g.setAttribute('prim', new THREE.BufferAttribute(v, 1));
};

/** the model with its bare paint (0), or its numbers and which way it faces (1): no light at all */
const bare = (m, pass) => {
  number(m.geometry);
  const o = m.material;
  const c = o.clone();
  c.uniforms = o.uniforms;
  c.vertexShader = o.vertexShader
    .replace('attribute vec3 vcol;', 'attribute vec3 vcol;\nattribute float prim;\nflat varying float vP;')
    .replace('vG = aux.x;', 'vG = aux.x;\nvP = prim;');
  c.fragmentShader = `
    varying vec3 vN, vW, vC, vL;
    varying float vG;
    flat varying float vP;
    void main() {
      vec3 n = normalize((viewMatrix*vec4(normalize(vN), 0.)).xyz);
      gl_FragColor = ${pass ? 'vec4(vP+(gl_FrontFacing ? 0. : 0.), n.xy, 1.+distance(cameraPosition, vW))' : 'vec4(vC, 1.+min(vG, 4.))'};
    }`;
  m.material = c;
  return () => {
    m.material = o;
    c.dispose();
  };
};

/** three pictures out of the two exposures: paint, numbers with glow, facing with distance */
const trace = (a, b, W, H) => {
  const mk = () => Object.assign(document.createElement('canvas'), { width: W, height: H });
  const o = [mk(), mk(), mk()];
  const d = o.map((c) => c.getContext('2d').createImageData(W, H));
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = ((H - 1 - y) * W + x) * 4;
      const j = (y * W + x) * 4;
      if (b[i + 3] < 0.5) continue;
      const z = Math.min(65535, Math.round((b[i + 3] - 1) * 500));
      const id = Math.round(b[i]);
      for (let q = 0; q < 3; q++) d[0].data[j + q] = Math.pow(Math.min(1, Math.max(0, a[i + q])), 1 / 2.2) * 255;
      d[1].data.set([id & 255, id >> 8, Math.min(255, (a[i + 3] - 1) * 60)], j);
      d[2].data.set([(b[i + 1] * 0.5 + 0.5) * 255, (b[i + 2] * 0.5 + 0.5) * 255, (z >> 4) & 255], j);
      for (const v of d) v.data[j + 3] = 255;
    }
  }
  o.forEach((c, i) => c.getContext('2d').putImageData(d[i], 0, 0));
  return o.map((c) => c.toDataURL('image/png')).join(' ');
};

/** photograph a rig. yaw/pitch: where the camera stands; pad: empty border; floor: hide what is below this height */
export function photograph(
  rig,
  {
    w = 256,
    h = 256,
    yaw = 0,
    pitch = 0.2,
    pad = 0.06,
    at = [0, 1, 0],
    d = 30,
    bloom = 0.55,
    crop = null,
    q = 0.88,
    type = 'image/webp',
    ss = 2,
    out = 1,
    glow = 0.34,
  } = {},
) {
  const keep = {};
  const W = w * ss;
  const H = h * ss;
  for (const k of ['uSunDir', 'uSunCol', 'uShadeCol', 'uSkyCol', 'uRimCol', 'uFogCol']) {
    keep[k] = U[k].value.clone();
  }
  const lp = U.uLP.value.map((v) => v.clone());
  const dark = U.uDark.value;
  // the key light follows the camera, so every subject is lit from its upper left
  U.uSunDir.value.copy(light.sun).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
  U.uSunCol.value.setRGB(...light.key);
  U.uShadeCol.value.setRGB(...light.shade);
  U.uSkyCol.value.setRGB(...light.sky);
  U.uRimCol.value.setRGB(...light.rim);
  U.uFogCol.value.setRGB(0.02, 0.012, 0.02);
  U.uLP.value.forEach((v) => v.set(0, -999, 0, 1));
  U.uDark.value = 0;
  const parent = rig.main.parent;
  rig.show(true);
  rig.sh.visible = false;
  scene.add(rig.main, rig.out);
  const u = rig.u;
  const o0 = u.uOut.value;
  const g0 = u.uGlow.value;
  u.uGlow.value = glow;
  u.uOut.value = o0 * out;
  u.uDiss.value = 0;
  u.uFlash.value = 0;
  if (u.uSee) u.uSee.value.w = 0;
  cam.aspect = w / h;
  cam.clearViewOffset();
  look.set(...at);
  cam.position.set(
    look.x + Math.sin(yaw) * Math.cos(pitch) * d,
    look.y + Math.sin(pitch) * d,
    look.z + Math.cos(yaw) * Math.cos(pitch) * d,
  );
  cam.lookAt(look);
  cam.updateMatrixWorld();
  const r = R.r;
  const shot = (tw, th, samples) => {
    const t = new THREE.WebGLRenderTarget(tw, th, {
      type: THREE.FloatType,
      samples,
      depthBuffer: true,
      stencilBuffer: true,
    });
    const px = new Float32Array(tw * th * 4);
    const c = r.getClearColor(new THREE.Color()).clone();
    const a = r.getClearAlpha();
    r.setRenderTarget(t);
    r.setClearColor(0, 0);
    r.clear(true, true, true);
    r.render(scene, cam);
    r.readRenderTargetPixels(t, 0, 0, tw, th, px);
    r.setRenderTarget(null);
    r.setClearColor(c, a);
    t.dispose();
    return px;
  };
  // first a contact print to find the edges of the subject, then the real exposure through a matching window
  const n = 320;
  const m = Math.round((n * h) / w);
  cam.fov = 70;
  cam.updateProjectionMatrix();
  const p0 = shot(n, m, 0);
  let x0 = n;
  let x1 = 0;
  let y0 = m;
  let y1 = 0;
  for (let y = 0; y < m; y++) {
    for (let x = 0; x < n; x++) {
      if (p0[(y * n + x) * 4 + 3] > 0.5) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, m - 1 - y);
        y1 = Math.max(y1, m - y);
      }
    }
  }
  if (crop) {
    const bw = x1 - x0;
    const bh = y1 - y0;
    [x0, y0, x1, y1] = [x0 + bw * crop[0], y0 + bh * crop[1], x0 + bw * crop[2], y0 + bh * crop[3]];
  }
  const k = Math.max((x1 - x0) / n, (y1 - y0) / m) / (1 - pad * 2);
  const cx = (x0 + x1) / 2 / n;
  const cy = (y0 + y1) / 2 / m;
  cam.setViewOffset(1000, 1000, (cx - k / 2) * 1000, (cy - k / 2) * 1000, k * 1000, k * 1000);
  cam.updateProjectionMatrix();
  if (window.PLATES) {
    rig.out.visible = false;
    const [a, b] = [0, 1].map((pass) => {
      const undo = bare(rig.main, pass);
      const p = shot(W, H, 0);
      undo();
      return p;
    });
    window.TRACED = trace(a, b, W, H);
    rig.out.visible = true;
  }
  const px = shot(W, H, 4);
  scene.remove(rig.main, rig.out);
  if (parent && parent !== scene) parent.add(rig.main, rig.out);
  u.uOut.value = o0;
  u.uGlow.value = g0;
  for (const q2 in keep) U[q2].value.copy(keep[q2]);
  lp.forEach((v, i) => U.uLP.value[i].copy(v));
  U.uDark.value = dark;
  const mk = () => Object.assign(document.createElement('canvas'), { width: W, height: H });
  const A = mk();
  const B = mk();
  const ax = A.getContext('2d');
  const bx = B.getContext('2d');
  const a = ax.createImageData(W, H);
  const b = bx.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = ((H - 1 - y) * W + x) * 4;
      const j = (y * W + x) * 4;
      const al = Math.min(1, px[i + 3]);
      if (al <= 0) continue;
      let c = [px[i] / al, px[i + 1] / al, px[i + 2] / al].map((v) => aces(v * 1.12));
      const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
      c = c.map((v) => Math.pow(Math.max(0, l + (v - l) * 1.12), 1 / 2.2) * 255);
      for (let q2 = 0; q2 < 3; q2++) a.data[j + q2] = c[q2];
      a.data[j + 3] = al * 255;
      const e = Math.max(px[i], px[i + 1], px[i + 2]);
      if (e > 1.7) {
        for (let q2 = 0; q2 < 3; q2++) b.data[j + q2] = c[q2];
        b.data[j + 3] = Math.min(255, (e - 1.7) * 200);
      }
    }
  }
  ax.putImageData(a, 0, 0);
  bx.putImageData(b, 0, 0);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(A, 0, 0, w, h);
  if (bloom) {
    x.globalCompositeOperation = 'lighter';
    for (const [s, g] of [
      [0.012, 0.5],
      [0.04, 0.45],
    ]) {
      x.filter = `blur(${Math.max(1, w * s)}px)`;
      x.globalAlpha = bloom * g;
      x.drawImage(B, 0, 0, w, h);
    }
  }
  return c.toDataURL(type, q);
}

/** a rig that only lives in the studio */
export function prop(id, def) {
  const s = rigScene;
  setRigScene(scene);
  const r = new Rig(id, def);
  setRigScene(s);
  scene.remove(r.main, r.out, r.sh);
  return r;
}
