// A wave with a body: a long back, a lip that falls over, a dark hollow under it, and foam running out before its foot.
// The large effects of flow.js lie on the floor or face the eye; this one has to be a thing in the room, or it looks
// like a card. Its surface is worked out per pixel in the same colours as all pixel art (render/tone.js).
// One instanced call for all of them.
//   fx.roller(x, z, ang, half, high, c, deep, a, t)     this frame: half as wide as half, t: seconds, for the water in it
import * as THREE from 'three';
import { fx, PREMUL } from './fx.js';
import { TONE } from './tone.js';
import { deepOf } from './art.js';

const MAX = 24;
const FL = 16;
const ACROSS = 18;

/** from behind to the front: how far forward, how high, and which part of the water it is: -1 to 0 the back, to 1 the
 *  lip, to 2 the hollow and the foot, to 3 what runs out over the floor. For a wave one high */
const SHAPE = [
  [-2.9, 0.02, -1],
  [-2.1, 0.13, -0.78],
  [-1.4, 0.36, -0.55],
  [-0.8, 0.68, -0.32],
  [-0.32, 0.93, -0.12],
  [0.08, 1, 0.1],
  [0.4, 0.95, 0.4],
  [0.66, 0.79, 0.75],
  [0.74, 0.6, 1],
  [0.52, 0.66, 1.12],
  [0.26, 0.58, 1.3],
  [0.12, 0.38, 1.5],
  [0.16, 0.18, 1.7],
  [0.42, 0.05, 1.95],
  [0.95, 0.03, 2.4],
  [1.5, 0.02, 3],
];

const mat = new THREE.ShaderMaterial({
  ...PREMUL,
  depthWrite: true, // its own back must not shine through its face
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec2 aS;
    attribute vec4 iA, iB, iC, iD;
    varying vec2 vP;
    varying vec3 vK;
    varying vec4 vC;
    varying vec3 vD;
    void main() {
      float u = position.x, half_ = iB.x, high = iB.y, t = iB.z;
      vec2 f = vec2(sin(iA.w), cos(iA.w)), s = vec2(f.y, -f.x);
      // lower toward its ends, never the same height twice, and the ends hang back
      float l = u*half_;
      float end = pow(max(0., 1. - abs(u*u*u)), .7);
      float h = high*end*(1. + .1*sin(l*1.9 + t*5.) + .06*sin(l*4.3 - t*7.));
      float reach = high*mix(.45, 1., end)*(1. + .12*sin(l*2.7 + t*6.)*step(0., aS.y)*step(aS.y, 1.3));
      float d = position.y*reach - u*u*half_*.22;
      vec2 p = iA.xz + f*d + s*l;
      vP = vec2(l, aS.x*high);
      vK = vec3(aS.y, u, t);
      vC = iC;
      vD = iD.xyz;
      vec4 c = viewMatrix*vec4(p.x, iA.y + position.z*h, p.y, 1.);
      c.z += .25;
      gl_Position = projectionMatrix*c;
    }
  `,
  fragmentShader:
    TONE +
    /* glsl */ `
    varying vec2 vP;
    varying vec3 vK;
    varying vec4 vC;
    varying vec3 vD;
    float bell(float x, float w) { x /= w; return exp(-x*x); }
    void main() {
      vec2 i = floor(vP/PX), p = (i + .5)*PX;
      float w = weave(i), k = vK.x, t = vK.z;
      float lace = max(0., 1. - abs(fbm(vec2(p.x*1.3, p.y*1.5 + t*1.2)) - .5)*7.);
      float m = noise(p*3.1 + t), thread = noise(vec2(p.x*3.4 + p.y*.3, p.y*.55 + t*3.2));
      float v, a;
      if (k < 0.) {
        // the back: long dark water, lighter as it climbs, with old foam drawn out over it
        float up = 1. + k;
        float swell = sin(p.y*7. + sin(p.x*1.7 + t)*1.1 - t*9.)*.5 + .5;
        v = .22 + up*up*.27 + (swell - .5)*.14*up + lace*lace*(.14 + .2*up) + (m - .5)*.07 + bell(k, .1)*.4;
        a = smoothstep(.02, .45, up + (lace - .5)*.35);
        if (a < w*.9) discard;
        a = .42 + .4*up; // a warning on the floor has to be seen through it
      } else if (k < 1.) {
        // the lip: thin water with the light behind it, torn into foam where it falls
        a = .88;
        v = .5 + k*.1 + (thread - .5)*.4 + bell(k - 1., .24)*(.3 + m*.2) + bell(k, .1)*.3;
      } else if (k < 2.) {
        // the hollow: darkest right under the lip; what is drawn up the face catches the light; white at the foot
        float q = k - 1.;
        v = .16 + q*.24 + pow(thread, 2.)*.5*smoothstep(.12, .5, q) + bell(q - 1., .24)*(.3 + m*.25);
        a = .88;
      } else {
        // what runs out before it
        float q = k - 2.;
        v = .78 - q*.3 + lace*.25;
        a = step(q*1.15 + w*.22, lace*.75 + m*.45);
      }
      // the ends come apart pixel by pixel
      float e = (1. - abs(vK.y))*6.;
      if (a < .06 || e < w*1.1 + (m - .5)*.7) discard;
      gl_FragColor = vec4(heat(clamp(v, 0., 1.), vC.rgb, vD)*a*vC.a, a*vC.a);
    }
  `,
});

const arr = new Float32Array(MAX * FL);
let n = 0;
let mesh = null;
let buf = null;

function shape() {
  const pos = [];
  const s = [];
  const ix = [];
  const N = SHAPE.length;
  for (let i = 0; i <= ACROSS; i++) {
    let l = 0;
    SHAPE.forEach(([d, h, k], j) => {
      if (j) l += Math.hypot(d - SHAPE[j - 1][0], h - SHAPE[j - 1][1]);
      pos.push((i / ACROSS) * 2 - 1, d, h);
      s.push(l, k);
      if (!i || !j) return;
      const q = i * N + j;
      ix.push(q - N - 1, q - 1, q, q - N - 1, q, q - N);
    });
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
  geo.setIndex(ix);
  return geo;
}

export const roller = {
  init(scene) {
    const geo = shape();
    buf = new THREE.InstancedInterleavedBuffer(arr, FL, 1);
    buf.setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC', 'iD'].forEach((a, i) =>
      geo.setAttribute(a, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)),
    );
    geo.instanceCount = 0;
    mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 5.1;
    mesh.visible = false;
    scene.add(mesh);
    fx.roller = (x, z, ang, half, high, c, deep, a = 1, t = 0) => {
      if (n >= MAX || !c || !(a > 0.02) || !(high > 0.03)) return;
      const D = deep || deepOf(c);
      arr.set(
        [
          x,
          fx.H(x, z) + 0.05,
          z,
          ang,
          half,
          high,
          t,
          0,
          c[0],
          c[1],
          c[2],
          Math.min(1, a) * fx.veil,
          D[0],
          D[1],
          D[2],
          0,
        ],
        n++ * FL,
      );
    };
  },

  /** one, behind the loading screen, so that the first one in a fight does not wait for its program */
  warm(x, z, c) {
    fx.roller(x, z, 0, 1, 0.5, c, c);
  },

  update() {
    if (!mesh) return;
    mesh.geometry.instanceCount = n;
    mesh.visible = n > 0;
    if (n) {
      buf.clearUpdateRanges();
      buf.addUpdateRange(0, n * FL);
      buf.needsUpdate = true;
    }
    n = 0;
  },

  clear() {
    n = 0;
  },
};
