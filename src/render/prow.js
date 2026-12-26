// The bow wave of a ferry: dark river water thrown up in a wedge, highest at its point, with a torn crest that runs
// outward to both sides. And, if asked for, the ferry that throws it up: old planks, two who have paid, a lit lantern.
// The other wave with a body, round and curling, is roller.js.
//   fx.prow(x, z, ang, half, high, c, deep, boat, a, t)     this frame: boat: how large the ferry is, 0 for water alone
import * as THREE from 'three';
import { fx, PREMUL } from './fx.js';
import { TONE } from './tone.js';
import { deepOf } from './art.js';
import { Geo } from './geo.js';
import { herd, swell, LIT, SOLID } from './herd.js';

const ACROSS = 30;

/** from behind to the front: how far forward, how high, and which part of the water it is: -1 to 0 the back, to 1 the
 *  steep face, to 2 what runs out over the floor. For a wave one high */
const SHAPE = [
  [-2.3, 0.02, -1],
  [-1.5, 0.1, -0.74],
  [-0.95, 0.27, -0.5],
  [-0.5, 0.56, -0.26],
  [-0.12, 0.95, 0],
  [0.06, 0.72, 0.28],
  [0.16, 0.42, 0.6],
  [0.38, 0.1, 1],
  [0.8, 0.03, 1.45],
  [1.3, 0.02, 2],
];

const mat = new THREE.ShaderMaterial({
  ...PREMUL,
  depthWrite: true,
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec2 aS;
    attribute vec4 aC;
    attribute vec3 aN;
    attribute vec4 iA, iB, iC, iD;
    varying vec2 vP;
    varying vec3 vK;
    varying vec4 vC, vB;
    varying vec3 vD;
    ${LIT}
    void main() {
      float half_ = iB.x, high = iB.y, t = iB.z, boat = iD.w;
      vec2 f = vec2(sin(iA.w), cos(iA.w)), s = vec2(f.y, -f.x);
      vec3 at;
      vK = vec3(aS.y, 0., t);
      vB = aC;
      vP = vec2(0.);
      if (thing()) {
        // it comes up bow first, and pitches
        float q = -.24 - .07*sin(t*7.), c = cos(q), n = sin(q);
        vec3 p = position*boat, N = aN;
        p.yz = vec2(p.y*c - p.z*n, p.y*n + p.z*c);
        N.yz = vec2(N.y*c - N.z*n, N.y*n + N.z*c);
        p.y += (high - 1.5)*.6 + .05*sin(t*9.);
        at = vec3(iA.x, iA.y + p.y, iA.z);
        at.xz += f*(p.z - .1) + s*p.x;
        vec3 W = vec3(s.x*N.x + f.x*N.z, N.y, s.y*N.x + f.y*N.z);
        vB.rgb = lit(aC.rgb, W);
        if (boat < .05) at = vec3(0., -99., 0.);
      } else {
        float u = position.x, l = u*half_, b = abs(l);
        // a wedge: its point runs ahead and stands highest, its wings lie back and low
        float end = pow(max(0., 1. - pow(abs(u), 5.)), .6);
        float h = high*end*(1. - .5*pow(abs(u), .8));
        // the boat has parted it
        h *= mix(1., .5 + .62*smoothstep(.1, .62, b/max(boat, .01)), step(.05, boat));
        // teeth, thrown outward from the middle
        float saw = abs(fract(b*.95 - t*2.6)*2. - 1.), saw2 = abs(fract(b*2.3 - t*4.1 + .3)*2. - 1.);
        float top = smoothstep(.2, .95, position.z);
        h *= 1. + top*(saw*saw*.62 + saw2*.3 - .32);
        float d = position.y*high*mix(.55, 1., end) + .5 - min(b*.62, 1.5) + top*(saw - .5)*.34;
        at = vec3(iA.x, iA.y + position.z*h, iA.z);
        at.xz += f*d + s*l;
        vP = vec2(l, aS.x*high);
        vK.y = u;
      }
      vC = iC;
      vD = iD.xyz;
      vec4 c = viewMatrix*vec4(at, 1.);
      c.z += .25;
      gl_Position = projectionMatrix*c;
    }
  `,
  fragmentShader:
    TONE +
    /* glsl */ `
    varying vec2 vP;
    varying vec3 vK;
    varying vec4 vC, vB;
    varying vec3 vD;
    float bell(float x, float w) { x /= w; return exp(-x*x); }
    void main() {
      ${SOLID}
      float k = vK.x, t = vK.z;
      vec2 i = floor(vP/PX), p = (i + .5)*PX;
      float w = weave(i), b = abs(p.x);
      float m = noise(p*3.3 + t);
      float torn = noise(vec2(b*2.6 - t*6., p.y*1.1)), run = noise(vec2(b*.9 - t*3., p.y*3.6 + b*2.2));
      float v, a;
      if (k < 0.) {
        // the back: black water, and the wake lying in long lines away from the point
        float up = 1. + k;
        float line = abs(fract(p.y*.62 + b*.42 - t*.9 + (torn - .5)*.12) - .5)*2.;
        v = .12 + up*up*.2 + smoothstep(.62, .95, line)*(.12 + .34*up*(.5 + torn)) + (m - .5)*.06 + bell(k, .2)*(.38 + torn*.45);
        a = smoothstep(.02, .5, up + (torn - .5)*.5);
        if (a < w*.9) discard;
        a = .4 + .42*up; // a warning on the floor has to be seen through it
      } else if (k < 1.) {
        // the face: steep and nearly black, ripped into streaks that fly off to the side
        v = .14 + pow(run, 2.2)*.75 + bell(k, .26)*(.55 + torn*.4) + bell(k - 1., .2)*(.45 + m*.35);
        a = .9;
      } else {
        // foam before it
        float q = k - 1.;
        v = .97 - q*.42 + (m - .5)*.12;
        a = step(q*1.25 + w*.25, torn*.75 + m*.25 - .02);
      }
      float e = (1. - abs(vK.y))*5.;
      if (a < .06 || e < w*1.1 + (m - .5)*.7) discard;
      gl_FragColor = vec4(heat(clamp(v, 0., 1.), vC.rgb, vD)*a*vC.a, a*vC.a);
    }
  `,
});

/** the ferry, its stem at z 0.9: planks, a rope for a rail, two in hoods who look ahead, a lantern on the stem */
function ferry(g) {
  const WOOD = 0x9a6a3e;
  const DARK = 0x4a2f22;
  const ROPE = 0xe4d2a4;
  const FLAT = [1.571, 0, 0];
  const plan = (w, l, tip) => [
    [-w * 0.55, -l],
    [w * 0.55, -l],
    [w * 0.92, -l * 0.7],
    [w * 1.08, 0],
    [w * 0.7, l * 0.62],
    [0, tip],
    [-w * 0.7, l * 0.62],
    [-w * 1.08, 0],
    [-w * 0.92, -l * 0.7],
  ];
  g.ext(plan(0.34, 0.95, 1.05), 0.34, { c: DARK, p: [0, 0.2, 0], r: FLAT });
  g.ext(plan(0.46, 1.08, 1.22), 0.24, { c: WOOD, c2: 0x6e4a2e, p: [0, 0.46, 0], r: FLAT });
  g.ext(plan(0.5, 1.13, 1.28), 0.07, { c: 0xb98a54, p: [0, 0.61, 0], r: FLAT });
  g.ext(plan(0.4, 1.02, 1.12), 0.03, { c: 0x2e1c18, p: [0, 0.655, 0], r: FLAT });
  for (const z of [-0.72, -0.08, 0.66]) g.box(0.74 - Math.max(0, z) * 0.3, 0.06, 0.17, { c: WOOD, p: [0, 0.69, z] });
  // her rope, made fast round the stem
  for (const y of [0.74, 0.82]) g.tor(0.1, 0.035, { c: ROPE, c2: 0x9a7a4a, p: [0, y, 1.37], r: [1.4, 0, 0] }, 6.283, 7);
  // the stem, bent back over the bow with the light on it
  g.tube(
    [
      [0, 0.3, 1.12],
      [0, 0.85, 1.42],
      [0, 1.4, 1.36],
      [0, 1.5, 1.56],
    ],
    0.075,
    { c: WOOD, c2: DARK },
    7,
    0.045,
  );
  g.cyl(0.13, 0.1, 0.24, { c: 0xffc850, c2: 0xffc850, glow: 1, p: [0, 1.24, 1.6] }, 6);
  g.cone(0.18, 0.15, { c: 0x3a2a3a, p: [0, 1.43, 1.6] }, 6);
  for (const [x, z, h] of [
    [0.07, 0.32, 0.72],
    [-0.08, -0.4, 0.86],
  ]) {
    g.cone(0.27, h, { c: 0x5f7f94, c2: 0x26394c, p: [x, 0.6 + h / 2, z] }, 7);
    g.sph(0.155, { c: 0x5f7f94, c2: 0x33495c, p: [x, 0.62 + h * 0.86, z + 0.02] }, 7);
    g.sph(0.1, { c: 0x0c1220, p: [x, 0.6 + h * 0.84, z + 0.1] }, 6);
    for (const s of [-1, 1]) g.oct(0.032, { c: 0xb8f4ff, glow: 1, p: [x + s * 0.045, 0.62 + h * 0.86, z + 0.19] });
  }
  return g;
}

let all = null;

export const prow = {
  init(scene) {
    all = herd(swell(SHAPE, ACROSS, ferry(new Geo())), mat, 16);
    scene.add(all.mesh);
    fx.prow = (x, z, ang, half, high, c, deep, boat = 0, a = 1, t = 0) => {
      if (!c || !(a > 0.02) || !(high > 0.03)) return;
      const D = deep || deepOf(c);
      const A = Math.min(1, a) * fx.veil;
      all.put([x, fx.H(x, z) + 0.05, z, ang, half, high, t, 0, c[0], c[1], c[2], A, D[0], D[1], D[2], boat]);
    };
  },

  /** one, behind the loading screen, so that the first one in a fight does not wait for its program */
  warm(x, z, c) {
    fx.prow(x, z, 0, 1, 0.5, c, c, 0.5);
  },

  update: () => all?.update(),
  clear: () => all?.clear(),
};
