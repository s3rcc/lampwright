// The wave that took the choir: a wall of green water, as upright as an organ and fluted like its pipes, with its ends
// closing in. It is water and nothing else: who sings on it and the ship that burns in it are pixel art (soul and wreck
// in tools/art/song.mjs), and whoever makes the wave draws them. The other waves with a body are roller.js and prow.js.
//   fx.choir(x, z, ang, half, high, c, deep, burn, a, t)     this frame. burn: how much fire there is in its pipes, 0 to 1
import * as THREE from 'three';
import { fx, PREMUL } from './fx.js';
import { TONE } from './tone.js';
import { deepOf } from './art.js';
import { herd, swell } from './herd.js';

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
    attribute vec4 iA, iB, iC, iD;
    varying vec2 vP;
    varying vec4 vK;
    varying vec4 vC;
    varying vec3 vD;
    void main() {
      float half_ = iB.x, high = iB.y, t = iB.z;
      vec2 f = vec2(sin(iA.w), cos(iA.w)), s = vec2(f.y, -f.x);
      float u = position.x, l = u*half_;
      float end = pow(max(0., 1. - pow(abs(u), 7.)), .5);
      // pipes: each its own height, pointed, and they rise and fall as if somebody played
      float cell = l/.46, id = floor(cell), in_ = abs(fract(cell) - .5)*2.;
      float pipe = sin(id*2.4 + t*5.)*.09 + (.5 - in_)*.16;
      float top = smoothstep(.3, .95, position.z);
      float h = high*end*(1. - .3*u*u + pipe*top);
      // round like a pipe, and the ends come forward
      float d = position.y*high*mix(.5, 1., end) + u*u*half_*.22 + (1. - in_*in_)*.1*step(0., aS.y)*step(aS.y, .95);
      vec3 at = vec3(iA.x, iA.y + position.z*h, iA.z);
      at.xz += f*d + s*l;
      vP = vec2(l, aS.x*high);
      vK = vec4(aS.y, u, t, iD.w);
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
    varying vec4 vK;
    varying vec4 vC;
    varying vec3 vD;
    float bell(float x, float w) { x /= w; return exp(-x*x); }
    void main() {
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
        // fire behind the mouths, and what of it licks up the pipe
        float lick = noise(vec2(p.x*5., p.y*2.4 + t*5.));
        v += vK.w*(bell(k - low, .1)*step(x, .5)*(.5 + lick*.5) + smoothstep(.55, .85, lick)*(1. - smoothstep(low - .45, low + .1, k))*(1. - x)*.4);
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

let all = null;

export const choir = {
  init(scene) {
    all = herd(swell(SHAPE, ACROSS), mat, 12);
    scene.add(all.mesh);
    fx.choir = (x, z, ang, half, high, c, deep, burn = 0, a = 1, t = 0) => {
      if (!c || !(a > 0.02) || !(high > 0.03)) return;
      const D = deep || deepOf(c);
      const A = Math.min(1, a) * fx.veil;
      all.put([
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
        A,
        D[0],
        D[1],
        D[2],
        Math.min(1, burn),
      ]);
    };
  },

  /** one, behind the loading screen, so that the first one in a fight does not wait for its program */
  warm(x, z, c) {
    fx.choir(x, z, 0, 1, 0.5, c, c);
  },

  update: () => all?.update(),
  clear: () => all?.clear(),
};
