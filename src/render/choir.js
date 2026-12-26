// The wave that took the choir: a wall of green water, as upright as an organ and fluted like its pipes, with its ends
// closing in. Those who drowned in it stand on its crest and sing. Or, if asked for, the ship that went down with them,
// broken and burning, in the middle of it. The other waves with a body are roller.js and prow.js.
//   fx.choir(x, z, ang, half, high, c, deep, ship, a, t)     this frame: ship: how large the wreck is, 0 for none
import * as THREE from 'three';
import { fx, PREMUL } from './fx.js';
import { TONE } from './tone.js';
import { deepOf } from './art.js';
import { Geo } from './geo.js';
import { herd, swell, LIT, SOLID } from './herd.js';

const ACROSS = 36;

/** from behind to the front: how far forward, how high, and which part of the water it is: -1 to 0 the back, to 1 the
 *  pipes, to 2 what runs out over the floor. For a wave one high */
const SHAPE = [
  [-1.25, 0.02, -1],
  [-0.85, 0.16, -0.74],
  [-0.55, 0.46, -0.45],
  [-0.32, 0.82, -0.18],
  [-0.14, 1, 0],
  [0.04, 0.97, 0.08],
  [0.13, 0.74, 0.3],
  [0.16, 0.44, 0.6],
  [0.24, 0.14, 0.88],
  [0.42, 0.04, 1],
  [0.7, 0.03, 1.4],
  [1.05, 0.02, 2],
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
      float half_ = iB.x, high = iB.y, t = iB.z, ship = iD.w;
      vec2 f = vec2(sin(iA.w), cos(iA.w)), s = vec2(f.y, -f.x);
      vec3 at;
      vK = vec3(aS.y, 0., t);
      vB = aC;
      vP = vec2(0.);
      if (thing()) {
        bool hull = aS.x > 1.5;
        float u = hull ? 0. : aS.x;
        vec3 p = position, N = aN;
        // the hull lifts its broken bow; the choir breathes, one after the other
        float q = hull ? -.2 - .05*sin(t*5.) : -.16*sin(t*6. + u*5.), c = cos(q), n = sin(q);
        p.yz = vec2(p.y*c - p.z*n, p.y*n + p.z*c);
        N.yz = vec2(N.y*c - N.z*n, N.y*n + N.z*c);
        if (hull) p *= ship;
        float up = hull ? (high - 1.7)*.5 : high*(1. - .3*u*u) - .3 + .07*sin(t*7. + u*9.);
        at = vec3(iA.x, iA.y + p.y + up, iA.z);
        at.xz += f*(p.z - (hull ? 0. : .12*high) + u*u*half_*.22) + s*(p.x + u*half_);
        vB.rgb = lit(aC.rgb, vec3(s.x*N.x + f.x*N.z, N.y, s.y*N.x + f.y*N.z));
        if (hull ? ship < .05 : (abs(u) < .3 && ship > .05)) at = vec3(0., -99., 0.);
      } else {
        float u = position.x, l = u*half_;
        float end = pow(max(0., 1. - pow(abs(u), 7.)), .5);
        // pipes: each its own height, pointed, and they rise and fall as if somebody played
        float cell = l/.46, id = floor(cell), in_ = abs(fract(cell) - .5)*2.;
        float pipe = sin(id*2.4 + t*5.)*.09 + (.5 - in_)*.16;
        float top = smoothstep(.3, .95, position.z);
        float h = high*end*(1. - .3*u*u + pipe*top);
        // round like a pipe, and the ends come forward
        float d = position.y*high*mix(.5, 1., end) + u*u*half_*.22 + (1. - in_*in_)*.1*step(0., aS.y)*step(aS.y, .95);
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
      float w = weave(i), m = noise(p*3.2 + t);
      float x = abs(fract(p.x/.46) - .5)*2., id = floor(p.x/.46);
      float fall_ = noise(vec2(p.x*4.2, p.y*.7 - t*2.6));
      float v, a;
      if (k < 0.) {
        // the back: it lies in heavy folds
        float up = 1. + k;
        float fold = noise(vec2(p.x*2.6, p.y*.8 - t*1.5))*.6 + noise(vec2(p.x*6., p.y*1.6 - t*2.))*.4;
        v = .13 + up*up*.24 + (fold - .5)*.22 + smoothstep(.6, .8, fold)*.24*up + bell(k, .12)*(.3 + m*.3);
        a = smoothstep(.02, .45, up + (fold - .5)*.4);
        if (a < w*.9) discard;
        a = .5 + .4*up; // a warning on the floor has to be seen through it
      } else if (k < 1.) {
        // the pipes: a light down the round of each, night between them, and the mouth low down, as they have it
        float round_ = 1. - x*x;
        v = .1 + round_*round_*.2 + (fall_ - .5)*.16 + pow(fall_, 3.)*.4*smoothstep(.6, 0., k) + bell(x - .3, .1)*.14*step(.5, fract(p.x/.46));
        // not all on one line, as the pipes are not all of one length
        float low = .6 + sin(id*2.4)*.13;
        v = mix(v, .04, step(.35, bell(k - low, .08))*step(x, .42));
        v += bell(k - low - .11, .035)*step(x, .5)*.3;
        v += bell(k, .11)*(.38 + m*.4) + bell(k - 1., .13)*(.4 + m*.35);
        a = .92;
      } else {
        // foam before it
        float q = k - 1.;
        v = .86 - q*.3 + (m - .5)*.2;
        a = step(q*1.1 + w*.25, noise(vec2(p.x*2.2, p.y*2. - t*2.))*.8 + m*.2);
      }
      float e = (1. - abs(vK.y))*7.;
      if (a < .06 || e < w*1.1 + (m - .5)*.7) discard;
      gl_FragColor = vec4(heat(clamp(v, 0., 1.), vC.rgb, vD)*a*vC.a, a*vC.a);
    }
  `,
});

/** one of the choir from the waist up, hooded, face to the sky, arms raised and mouth wide open */
function singer(g, u, k) {
  g.b(Math.round(u * 100));
  const ROBE = 0x9fd8c4;
  const DEEP = 0x1c4a48;
  const PALE = 0xd8f2e4;
  g.cone(0.29 * k, 0.86 * k, { c: ROBE, c2: DEEP, p: [0, 0.2 * k, 0] }, 7);
  // the hood stands up behind the face
  g.sph(0.21 * k, { c: 0x6fb0a0, c2: 0x2a5e5a, p: [0, 0.62 * k, -0.03], s: [1, 1.12, 1] }, 6);
  g.cone(0.15 * k, 0.2 * k, { c: 0x6fb0a0, c2: 0x4a8a80, p: [0, 0.76 * k, -0.17 * k], r: [-1.15, 0, 0] }, 5);
  g.sph(0.165 * k, { c: PALE, c2: 0x9cc8b8, p: [0, 0.63 * k, 0.07 * k], s: [0.9, 1.12, 0.9] }, 7);
  g.oct(0.08 * k, { c: 0x081214, p: [0, 0.57 * k, 0.2 * k], s: [0.8, 1.4, 0.6] });
  for (const s of [-1, 1]) {
    g.oct(0.042 * k, { c: 0x081214, p: [s * 0.065 * k, 0.7 * k, 0.19 * k], s: [1, 1.3, 0.7] });
    g.tube(
      [
        [s * 0.1 * k, 0.4 * k, 0.02],
        [s * 0.3 * k, 0.5 * k, 0.12],
        [s * 0.37 * k, 0.86 * k, 0.16],
      ],
      0.075 * k,
      { c: ROBE, c2: 0x5a9a8c },
      2,
      0.05 * k,
    );
    g.oct(0.065 * k, { c: PALE, p: [s * 0.375 * k, 0.92 * k, 0.17], s: [0.8, 1.4, 0.8] });
  }
}

/** the ship that went down with them: half a hull with its ribs bare, a mast that leans, and fire in all of it */
function wreck(g) {
  g.b(200);
  const WOOD = 0x5c4436;
  const WET = 0x1c1a20;
  const FIRE = 0xff8a30;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      g.box(0.09, 0.3, 1.9 - i * 0.06 - (s > 0 && i > 1 ? 0.7 : 0), {
        c: i % 2 ? WOOD : 0x6e5240,
        c2: WET,
        p: [s * (0.24 + i * 0.12), 0.18 + i * 0.29, 0.34 + (s > 0 && i > 1 ? 0.35 : 0)],
        r: [0, -s * 0.36, s * 0.2],
      });
    }
    for (let i = 0; i < 3; i++) {
      g.tube(
        [
          [s * 0.3, 0.1, -0.7 - i * 0.42],
          [s * 0.72, 0.6, -0.72 - i * 0.44],
          [s * (0.66 - i * 0.05), 1.25 - i * 0.18, -0.75 - i * 0.46],
        ],
        0.07,
        { c: WOOD, c2: WET },
        2,
        0.035,
      );
    }
  }
  g.tube(
    [
      [0, 0.05, 1.05],
      [0, 0.9, 1.35],
      [0, 1.6, 1.62],
    ],
    0.12,
    { c: 0x6e5240, c2: WET },
    3,
    0.07,
  );
  g.box(0.7, 0.06, 1.7, { c: 0x2a1c1a, p: [0, 0.72, 0.1] });
  // the mast, its yard, and what is left of the sail
  g.cyl(0.055, 0.09, 2.6, { c: WOOD, c2: WET, p: [0.12, 1.95, -0.1], r: [-0.16, 0, -0.12] }, 6);
  g.cyl(0.04, 0.05, 1.7, { c: WOOD, p: [0.22, 2.6, -0.2], r: [0, 0.2, 1.42] }, 5);
  g.ext(
    [
      [-0.78, 0],
      [0.72, 0.1],
      [0.66, -0.7],
      [0.3, -0.52],
      [0.12, -1.15],
      [-0.2, -0.74],
      [-0.5, -1.3],
      [-0.7, -0.6],
    ],
    0.03,
    { c: 0x8a7c68, c2: 0x3a1a14, p: [0.2, 2.56, -0.14], r: [0.12, 0.2, 0.02] },
  );
  // fire on the deck and at the masthead
  for (const [x, y, z, r] of [
    [-0.16, 0.92, 0.5, 0.2],
    [0.2, 0.95, -0.35, 0.26],
    [-0.2, 0.88, -0.7, 0.17],
    [0.3, 3.2, -0.3, 0.13],
  ]) {
    g.cone(r, r * 3, { c: 0xffd070, c2: FIRE, glow: 0.8, p: [x, y + r, z], r: [0.15, 0, 0.1] }, 5);
  }
}

let all = null;

export const choir = {
  init(scene) {
    const g = new Geo();
    [-0.76, -0.4, 0, 0.4, 0.76].forEach((u, i) => singer(g, u, [0.92, 1.05, 1.15, 0.98, 1.08][i]));
    wreck(g);
    all = herd(swell(SHAPE, ACROSS, g), mat, 12);
    scene.add(all.mesh);
    fx.choir = (x, z, ang, half, high, c, deep, ship = 0, a = 1, t = 0) => {
      if (!c || !(a > 0.02) || !(high > 0.03)) return;
      const D = deep || deepOf(c);
      const A = Math.min(1, a) * fx.veil;
      all.put([x, fx.H(x, z) + 0.05, z, ang, half, high, t, 0, c[0], c[1], c[2], A, D[0], D[1], D[2], ship]);
    };
  },

  /** one, behind the loading screen, so that the first one in a fight does not wait for its program */
  warm(x, z, c) {
    fx.choir(x, z, 0, 1, 0.5, c, c, 0.5);
  },

  update: () => all?.update(),
  clear: () => all?.clear(),
};
