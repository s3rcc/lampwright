// The large effects of the bosses: rings that roll over the floor, beams from one point to another, breath. They
// change size all the time, so they are not drawings but are worked out per pixel, on a grid of fixed size and in
// the same colours as the pixel art (render/tone.js). One instanced call for all of them.
//   fx.band(style, x, z, r, th, c, deep, a, gapHalf, gapAng)      ring on the floor, this frame
//   fx.ray(style, x1, y1, z1, x2, y2, z2, w, c, deep, k)          beam of half width w, this frame. k: 1 whole, 0 gone
//   fx.gout(style, x, y, z, len, ang, half, c, deep, k)           breath, this frame. k: how far it has come
//   fx.shaft(x, y, z, w, h, c, k)                                 light standing over a place, this frame: half width w
//   fx.ripple(style, x, z, r0, r1, d, c, deep, th)                ring that runs out by itself
//   fx.flare(style, x1, y1, z1, x2, y2, z2, w, c, deep, d)        beam that closes by itself
import * as THREE from 'three';
import { fx, PREMUL } from './fx.js';
import { U } from './materials.js';
import { TONE } from './tone.js';
import { deepOf } from './art.js';

/** what it is made of */
export const FLOW = { shock: 0, surf: 1, fire: 2, thorn: 3, light: 4, cloud: 5, flesh: 6 };

const MAX = 72;
const FL = 20;
const RING = 0;
const RAY = 1;
const CONE = 2;
const SHAFT = 3;

const mat = new THREE.ShaderMaterial({
  ...PREMUL,
  uniforms: { uTime: U.uTime },
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec4 iA, iB, iC, iD, iE;
    varying vec2 vP;
    varying vec4 vC, vE;
    varying vec3 vD;
    flat varying int vK, vS;
    void main() {
      vC = iC;
      vD = iD.xyz;
      vE = iE;
      vK = int(iA.w + .5);
      vS = int(iD.w + .5);
      vec3 p;
      if (vK == 0) {
        float e = iB.x + iB.y + 2.4;
        vP = position.xy*e;
        p = iA.xyz + vec3(vP.x, 0., vP.y);
        vE.xy = iB.xy;
      } else if (vK == 1) {
        vec3 d = iB.xyz - iA.xyz;
        float l = max(length(d), .01);
        d /= l;
        vec3 n = normalize(cross(d, cameraPosition - iA.xyz));
        float w = iE.x*2.2 + 1.2;
        vP = vec2(mix(-w, l + w, position.x*.5 + .5), position.y*w);
        p = iA.xyz + d*vP.x + n*vP.y;
        vE.y = l;
      } else if (vK == 3) {
        vec3 n = normalize(cross(vec3(0., 1., 0.), cameraPosition - iA.xyz));
        vP = vec2(position.x*iB.x, mix(-iB.x*.6, iB.y, position.y*.5 + .5));
        p = iA.xyz + n*vP.x + vec3(0., vP.y, 0.);
        vE = vec4(iB.xyz, iA.x*1.7 + iA.z*2.3);
      } else {
        float l = iB.x*1.08;
        vP = vec2(position.x*.5 + .5, position.y*min(1., sin(min(1.57, iB.z*1.25)) + .06))*l;
        vec2 d = vec2(sin(iB.y), cos(iB.y));
        p = iA.xyz + vec3(d.x*vP.x + d.y*vP.y, 0., d.y*vP.x - d.x*vP.y);
        vE.xy = iB.xz;
      }
      vec4 c = viewMatrix*vec4(p, 1.);
      c.z += vK == 3 ? .3 + max(0., -vP.y)*1.5 : .3;
      gl_Position = projectionMatrix*c;
    }
  `,
  // every shape answers: x how hot, y how solid, z how much light lies round it
  fragmentShader:
    TONE +
    /* glsl */ `
    uniform float uTime;
    varying vec2 vP;
    varying vec4 vC, vE;
    varying vec3 vD;
    flat varying int vK, vS;

    float bell(float x, float w) { x /= w; return exp(-x*x); }
    // thin light goes out pixel by pixel
    vec3 burn(float v, float glow, float w) { return vec3(clamp(.3 + v*.72, 0., 1.), step(.06 + w*.26, v), glow); }

    void ring(vec2 p, float w, inout vec3 o) {
      float R = vE.x, th = vE.y, r = length(p);
      vec2 u = p/max(r, .01);
      float glow = fall(abs(r - R)/(th + 2.2), 7., w)*.34;
      float post = 0.;
      if (vE.z > 0.) {
        float s = (abs(mod(atan(u.x, u.y) - vE.w + 9.42478, 6.28319) - 3.14159) - vE.z)*r;
        if (s < -.5) { o = vec3(0.); return; }
        // the open door has posts of light
        post = bell(s, .13)*step(abs(r - R), th);
        if (s < 0.) { o = burn(post, max(0., 1. + s*2.)*glow, w); return; }
      }
      float t = uTime;
      float beat = floor(t*14.);
      if (vS == 3) {
        // two stems wound round each other, and what grows on them: round, lit from the upper left
        float a = atan(p.y, p.x), N = floor(R*1.7);
        float s1 = r - R - .3*sin(a*N), s2 = r - R - .3*sin(a*N + 2.6);
        float s = abs(s1) < abs(s2) ? s1 : s2;
        float T = floor(R*5.), f = abs(fract(a*T/6.28319) - .5)*2.;
        float tip = pow(max(0., f - .35)/.65, 2.);
        float W = .19 + .42*tip, q = s/W;
        if (abs(q) > 1.) { o = vec3(0., 0., glow*.45); return; }
        float l = dot(u*q, vec2(-.5, -.75));
        float bark = fbm(vec2(a*R*6., s*9.));
        float v = .2 + (1. - q*q)*.2 + l*.38 + (bark - .5)*.5 + tip*.4;
        o = vec3(clamp(v, .08, 1.), 1., glow*.45);
        return;
      }
      vec2 q2 = u*R;
      float n = fbm(q2*.8 + beat*.21), m = noise(q2*3.4 + beat*.13), thr = noise(vec2(atan(p.y, p.x)*floor(R*4.), r*.35 - t*2.));
      if (vS == 2) {
        // tongues of flame leaning outward from a hot foot
        float h = th*.8 + .35 + 1.5*pow(noise(q2*1.5 - u*t*5.), 1.3);
        float q = (r - R + th*.7)/(th + h);
        float g = fbm(vec2(atan(p.y, p.x)*floor(R*2.2), r*1.7 - t*8.));
        float v = q < 0. ? 1. + q*3.4 : 1.18 - q*1.05;
        o = burn(v + (g - .5)*1.15 + post, glow*1.2, w);
        return;
      }
      float q = (R + th + (n - .5)*(vS == 4 ? .12 : .5) - r)/(th*2. + .7);
      if (q < 0.) {
        // drops and sparks thrown ahead of it
        float s = hash(floor(p/PX/2.) + floor(t*10.));
        o = vec3(1., step(.985, s)*step(-.5, q), glow);
        return;
      }
      if (vS == 4) {
        // sound and light: a clear front, a second one after it, and the air trembling in between
        float a = atan(p.y, p.x)*floor(R*2.4)/3.14159;
        float v = bell(q - .07, .075)*1.05 + bell(q - .62, .06)*.6*(.4 + m) + (1. - q)*(.12 + .75*pow(thr, 2.)) + bell(fract(a) - .5, .1)*.5*step(.16, q)*step(q, .55);
        o = burn(q > 1. ? 0. : v + post, glow*1.25, w);
        return;
      }
      if (vS == 1) {
        // a wave: foam on the lip, water you can see the floor through, foam again where it runs out
        float lace = 1. - abs(fbm(q2*1.6 + q*2.2) - .5)*9.;
        float v = .3 + (1. - q)*.18 + bell(q - .08, .12)*(.6 + n*.5) + max(0., lace)*.5*(1. - q*.4) + (m - .5)*.22;
        float a = (.5 + v*.5)*(1. - smoothstep(.55, 1.05, q + (n - .5)*.7));
        o = vec3(clamp(v, 0., 1.), a < .12 ? 0. : a, glow);
        return;
      }
      float v = bell(q - .06, .085)*(.75 + m*.6) + pow(max(0., 1. - q), 1.7)*(.1 + thr*.95) + (n - .5)*.35;
      o = burn(q > 1. ? 0. : v + post, glow, w);
      return;
    }

    void ray(vec2 p, float w, inout vec3 o) {
      float W = vE.x, L = vE.y, k = vE.z, t = uTime, u = p.x;
      float past = u < 0. ? -u : max(0., u - L);
      float d = length(vec2(past, p.y));
      float wide = W*(.35 + .65*k);
      float v = p.y/wide, a = d/wide;
      float glow = fall(d/(W*1.5 + 1.1), 7., w)*.42*k;
      if (vS == 6) {
        // a tongue: round, wet and pitted
        a *= 1. + .1*sin(u*3.);
        if (a > 1.) { o = vec3(0.); return; }
        float g = fbm(vec2(u*2.2, p.y*5.));
        float l = -v*.75 + (g - .5)*.9;
        float wet = bell(v + .42 + (g - .5)*.3, .13)*step(.45, noise(vec2(u*2.6, 4.)));
        o = vec3(clamp(.33 + sqrt(1. - min(1., a*a))*.16 + l*.3 + wet*.6 - bell(v - .05, .1)*.12, .05, 1.), 1., 0.);
        return;
      }
      float n = fbm(vec2(u*1.3 - t*22., p.y*2.2 + 3.));
      float thr = noise(vec2(u*.55 - t*15., p.y/W*7. + 20.));
      float gone = (1. - k)*1.25;
      if (vS == 1) {
        float lace = max(0., 1. - abs(fbm(vec2(u*1.2 - t*14., p.y*2.6)) - .5)*8.);
        float e = a + (n - .5)*.45;
        float q = .3 + lace*.5 + bell(e - .9, .14)*.65 + (thr - .5)*.3;
        float A = e > 1.05 + (w - .5)*.1 ? 0. : .62 + q*.4;
        o = vec3(clamp(q, 0., 1.), A*step(gone*.7, n + .1), glow*.7);
        return;
      }
      if (vS == 2) {
        float h = 1.35 - a*.95 + (n - .5)*1.5 + (thr - .5)*.6 - gone;
        o = burn(h, glow*1.3, w);
        return;
      }
      if (vS == 5) {
        float e = 1.1 - a + (n - .5)*1.1 - gone;
        o = vec3(clamp(.2 + n*.45 - v*.16, 0., 1.), clamp(e*2.2, 0., .72), glow*.25);
        return;
      }
      // light: a white heart, threads running along it, two more wound round it
      float s = sin(u*1.6 - t*24.)*.8, z = sin(u*1.05 - t*17. + 2.)*.95;
      float q = bell(a, .34)*1.25 + exp(-a*1.9)*(.12 + thr*1.1) + bell(v - s, .09)*.7 + bell(v - z, .07)*.5 + (n - .5)*.35 - gone;
      // where it strikes and where it starts it flares
      float end = min(length(vec2(u, p.y)), length(vec2(u - L, p.y)))/W;
      q += max(0., 1. - end*.75)*(.5 + n*.6);
      o = burn(a > 1.7 ? 0. : q, glow, w);
      return;
    }

    void cone(vec2 p, float w, inout vec3 o) {
      float L = vE.x, H = vE.y, k = vE.z, t = uTime;
      float r = length(p), a = atan(p.y, p.x)/H;
      float f = r/L;
      if (r < .6 || f > k*1.08) { o = vec3(0.); return; }
      float n = fbm(vec2(r*.62 - t*11., a*H*(r*.7 + 2.))), m = noise(vec2(r*2.1 - t*21., a*H*(r*1.5 + 4.)));
      float e = abs(a) + (n - .5)*.6;
      float glow = max(0., 1. - e*.8)*(1. - f*.6)*.2;
      if (vS == 5) {
        // smoke with a body: thick where it is young, and the floor shows through where it thins
        vec2 s = p*.8 - vec2(t*6., 0.);
        float b = fbm(s), hi = fbm(s + vec2(-.16, -.22));
        float A = (b - .3)*3.2 + .7 - max(0., e - .6)*3. - max(0., f - .75*k)*4.;
        o = vec3(clamp(.34 + (b - hi)*2.6 + (1. - f)*.14, .04, 1.), clamp(A, 0., .74), glow*.5);
        return;
      }
      if (vS == 1) {
        float lace = max(0., 1. - abs(n - .5)*8.);
        float v = .32 + lace*.45 + bell(e - .85, .12)*.5 + max(0., f - k*.86)*4. + (m - .5)*.35;
        o = vec3(clamp(v, 0., 1.), step(e, .98 + w*.08)*(.55 + clamp(v, 0., 1.)*.45), glow);
        return;
      }
      // fire: white at the mouth, then every tongue cools on its own
      float h = 1.12 - f/k*.75 - e*e*.6 + (n - .5)*1.7 + (m - .5)*.5;
      o = burn(h, glow*1.6, w);
      return;
    }

    // light over a gate, a gift, a tower: threads of it, each with its own breath, thinning out upwards pixel by
    // pixel, and sparks climbing through. Only light, so what stands behind stays readable
    void shaft(vec2 p, float w, inout vec3 o) {
      float W = vE.x, k = vE.z, t = uTime, s = vE.w, u = p.x/W;
      // it stands on a round patch of floor, and narrows a little on its way up
      float foot = -sqrt(max(0., 1. - u*u))*W*.55;
      float h = max(0., p.y)/vE.y, e = 1. - u*u*(1. + h*1.4);
      if (e < 0. || p.y < foot) return;
      e *= .35 + .65*e;
      float up = pow(max(0., 1. - h), 1.4);
      float a = noise(vec2(p.x*2.3 + s, t*.45)), b = noise(vec2(p.x*6.5 + s*3., t*.8 + p.y*.12));
      float v = e*up*(.18 + a*a*1.25 + b*b*b*.8) + e*exp(-abs(p.y)*1.5)*.35 + .3*exp(-(p.y - foot)*14.);
      o.z = floor(v*k*9. + w*.95)/9.;
      // sparks: one to a cell, every lane at its own pace
      float C = max(.3, W*.22), l = floor(p.x/C), y = p.y - t*(.7 + hash(vec2(l, s))*1.1);
      vec2 c = vec2(l, floor(y/1.3));
      vec2 q = vec2(p.x - l*C, y - c.y*1.3) - vec2(.2 + .5*hash(c + s), .3 + .7*hash(c.yx + s))*vec2(C, 1.);
      float on = step(max(abs(q.x), abs(q.y)), PX*.5)*step(.62, hash(c*1.7 + s))*step(h, .75)*step(abs(u), .85)*step(.25, k);
      o.x = .95 - h*.5;
      o.y = on;
    }

    void main() {
      vec2 i = floor(vP/PX);
      vec2 p = (i + .5)*PX;
      float w = weave(i);
      vec3 q = vec3(0.);
      if (vK == 0) ring(p, w, q);
      else if (vK == 1) ray(p, w, q);
      else if (vK == 3) shaft(p, w, q);
      else cone(p, w, q);
      if (q.y + q.z < .02) discard;
      vec3 lit = shine(vC.rgb);
      gl_FragColor = vec4((heat(q.x, vC.rgb, vD)*q.y + lit*q.z*(1. - q.y*.6))*vC.a, q.y*vC.a);
    }
  `,
});

const arr = new Float32Array(MAX * FL);
let n = 0;
let mesh = null;
let buf = null;

const put = (kind, style, x, y, z, b0, b1, b2, c, a, deep, e0, e1, e2, e3) => {
  if (n >= MAX || !c || !(a > 0.02)) return;
  const D = deep || deepOf(c);
  const q = n++ * FL;
  arr[q] = x;
  arr[q + 1] = y;
  arr[q + 2] = z;
  arr[q + 3] = kind;
  arr[q + 4] = b0;
  arr[q + 5] = b1;
  arr[q + 6] = b2;
  arr[q + 8] = c[0];
  arr[q + 9] = c[1];
  arr[q + 10] = c[2];
  arr[q + 11] = Math.min(1, a) * fx.veil;
  arr[q + 12] = D[0];
  arr[q + 13] = D[1];
  arr[q + 14] = D[2];
  arr[q + 15] = style;
  arr[q + 16] = e0;
  arr[q + 17] = e1;
  arr[q + 18] = e2;
  arr[q + 19] = e3;
};

const LIVE = 48;
const live = Array.from({ length: LIVE }, () => ({ t: 9, d: 1, a: null }));
let at = 0;
const keep = (d, a) => {
  const l = live[(at = (at + 1) % LIVE)];
  l.t = 0;
  l.d = d;
  l.a = a;
};

export const flow = {
  init(scene) {
    const geo = new THREE.InstancedBufferGeometry();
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
    mesh.renderOrder = 5.2;
    mesh.visible = false;
    scene.add(mesh);
    fx.band = (style, x, z, r, th, c, deep, a = 1, gapHalf = 0, gapAng = 0) =>
      put(RING, style, x, fx.H(x, z) + 0.09, z, r, th, 0, c, a, deep, 0, 0, gapHalf, gapAng);
    fx.ray = (style, x1, y1, z1, x2, y2, z2, w, c, deep, k = 1) =>
      put(RAY, style, x1, y1, z1, x2, y2, z2, c, 1, deep, w, 0, k, 0);
    fx.gout = (style, x, y, z, len, ang, half, c, deep, k = 1) =>
      put(CONE, style, x, y, z, len, ang, half, c, 1, deep, 0, 0, k, 0);
    // told nobody: every machine lights its own places
    fx.shaft = (x, y, z, w, h, c, k = 1) =>
      put(SHAFT, 0, x, fx.H(x, z) + y, z, w, h, Math.min(1.6, k), c, 1, null, 0, 0, 0, 0);
    // what plays by itself draws through these, so that friends are not told twice
    fx.bandNow = fx.band;
    fx.rayNow = fx.ray;
    fx.ripple = (...a) => keep(a[5], [RING, ...a]);
    fx.flare = (...a) => keep(a[10] || 0.3, [RAY, ...a]);
  },

  /** one of each, behind the loading screen, so that the first one in a fight does not wait for its program */
  warm(x, z, c) {
    fx.band(0, x, z, 1, 0.4, c, c);
    fx.ray(0, x, 1, z, x + 1, 1, z, 0.4, c, c);
    fx.gout(0, x, 1, z, 1, 0, 0.5, c, c);
    fx.shaft(x, 0, z, 1, 2, c);
  },

  update(dt) {
    if (!mesh) return;
    fx.thin('brief');
    for (const l of live) {
      if (l.t >= l.d || !l.a) continue;
      const k = l.t / l.d;
      l.t += dt;
      const [kind, s, ...a] = l.a;
      if (kind === RING) {
        const [x, z, r0, r1, , c, deep, th = 0.45] = a;
        const r = r0 + (r1 - r0) * (1 - (1 - k) ** 2);
        fx.bandNow(s, x, z, r, th * (1 - k * k * 0.8), c, deep);
      } else {
        const [x1, y1, z1, x2, y2, z2, w, c, deep] = a;
        // there at once, then it narrows and comes apart
        fx.rayNow(s, x1, y1, z1, x2, y2, z2, w * (k < 0.12 ? 1.25 : 1), c, deep, k < 0.25 ? 1 : (1 - k) / 0.75);
      }
    }
    fx.thin();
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
    for (const l of live) l.a = null;
    n = 0;
  },
};
