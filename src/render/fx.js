import * as THREE from 'three';
import { U, NL, SAFE } from './materials.js';
import { TONE } from './tone.js';
import { noise1, hypot } from '../core/utils.js';
import { rnd, rand, TAU, clamp } from '../core/utils.js';
import { G } from '../core/state.js';

const FMAX = 16;

/** how solid effects are drawn, by the setting Effect quality. brief: what flashes by, a blow, a blast, sparks.
 *  lasting: a hero's own shots and places. What a foe threatens with is never thinned.
 *  light: what only makes the place glow, pools of lamplight and bloom. It costs the most, so the lowest level has none */
const SOLID = {
  high: { brief: 1, lasting: 1, light: 1 },
  medium: { brief: 0.6, lasting: 0.8, light: 1 },
  low: { brief: 0.3, lasting: 0.55, light: 1 },
  minimal: { brief: 0.15, lasting: 0.45, light: 0 },
};

export class Batch {
  // immediate-mode instanced quads, rebuilt every frame
  constructor(max, mat, order) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new Float32Array(max * FMAX);
    this.buf = new THREE.InstancedInterleavedBuffer(this.a, FMAX, 1);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC', 'iD'].forEach((n, i) =>
      g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)),
    );
    this.g = g;
    this.n = 0;
    this.max = max;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    g.instanceCount = 0;
  }

  push(a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p) {
    if (this.n >= this.max || !fx.veil) return;
    const A = this.a;
    const q = this.n++ * FMAX;
    A[q] = a;
    A[q + 1] = b;
    A[q + 2] = c;
    A[q + 3] = d;
    A[q + 4] = e;
    A[q + 5] = f;
    A[q + 6] = g;
    A[q + 7] = h;
    A[q + 8] = i;
    A[q + 9] = j;
    A[q + 10] = k;
    A[q + 11] = l * fx.veil;
    A[q + 12] = m;
    A[q + 13] = n;
    A[q + 14] = o;
    A[q + 15] = p;
  }

  flush() {
    this.g.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.n) {
      this.buf.clearUpdateRanges();
      this.buf.addUpdateRange(0, this.n * FMAX);
      this.buf.needsUpdate = true;
    }
    this.n = 0;
  }
}

export const PREMUL = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
};

// Ground kinds: 0 circle telegraph, 1 ring, 2 cone, 3 line, 4 glow, 5 rune circle, 6 scorch, 7 arc-ring(gap),
// 8 the mark under a hero
const RE = {
  uH: { value: null },
  uHB: { value: new THREE.Vector4() },
  uTop: { value: 0 },
  uDeck: { value: new THREE.Vector4() }, // something afloat that can be stood on: where it is, sine and cosine of its heading
  uDeckS: { value: new THREE.Vector3() }, // half its size, and its height: 0 if there is none
};

/** RELIEF: the decal is cast onto the stepped floor by walking the view ray down the height map */
const groundMk = (relief) =>
  new THREE.ShaderMaterial({
    ...PREMUL,
    defines: relief ? { RELIEF: 1 } : {},
    uniforms: { uTime: U.uTime, uNoise: U.uNoise, ...RE },
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    stencilWrite: true,
    stencilFunc: THREE.LessEqualStencilFunc,
    stencilRef: 1,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec4 iA, iB, iC, iD;
      varying vec2 v;
      varying vec4 vC, vP;
      varying vec2 vS;
      #ifdef RELIEF
      uniform float uTop;
      varying vec3 vW;
      varying vec4 vI;
      varying vec2 vZ;
      #endif
      void main() {
        v = position.xy;
        vC = iC;
        vP = iD;
        vS = iB.xy;
        float s = sin(iA.w), c = cos(iA.w);
        vec2 q = v*iB.xy;
      #ifdef RELIEF
        q += v*uTop*1.25;
      #endif
        vec3 w = vec3(iA.x+q.x*c+q.y*s, iA.y+.03, iA.z-q.x*s+q.y*c);
      #ifdef RELIEF
        vW = w;
        vI = vec4(iA.xz, s, c);
        vZ = vec2(projectionMatrix[2][2], projectionMatrix[3][2]);
      #endif
        gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.);
      }
    `,
    fragmentShader:
      SAFE +
      TONE +
      /* glsl */ `
        varying vec2 v;
        varying vec4 vC, vP;
        varying vec2 vS;
        uniform float uTime;
        uniform sampler2D uNoise;
        #ifdef RELIEF
        uniform sampler2D uH;
        uniform vec4 uHB;
        uniform float uTop;
        varying vec3 vW;
        varying vec4 vI;
        varying vec2 vZ;
        uniform vec4 uDeck;
        uniform vec3 uDeckS;
        float hh(vec2 p) {
          float h = texture2D(uH, (p-uHB.xy)*uHB.zw).r*4.;
          if (uDeckS.z<=h) return h;
          // the same shape as onDeck() in world/field.js
          vec2 q = p-uDeck.xy;
          float on = dot(q, uDeck.zw), side = abs(q.x*uDeck.w-q.y*uDeck.z);
          return abs(on)<uDeckS.y&&side<uDeckS.x*clamp((uDeckS.y-on)/2.2+.2, 0., 1.) ? uDeckS.z : h;
        }
        #endif
        // a ring on the floor: a white front on the outside, its light trailing inward and breaking up
        float band(vec2 q, float R, float th, float k, inout vec3 c) {
          vec2 i = floor(q/PX);
          q = (i+.5)*PX;
          float r = length(q), w = weave(i);
          float W = max(th*1.9, PX*2.5);
          float n = noise(q*1.6+floor(uTime*14.)*.3);
          float d = (R-PX*2.-(n-.5)*min(.3, th)-r)/W;
          if (d>1.||r>R) return 0.;
          float f = d<0. ? 0. : exp(-d*d*50.)*1.1+pow(1.-d, 1.8)*(.12+.8*noise(vec2(atan(q.x, q.y)*floor(R*5.+4.), r*.5-uTime*2.)));
          f *= .35+.65*min(1., k);
          float on = step(.08+w*.3, f);
          float g = max(0., 1.-abs(d-.15)*1.1);
          c = mix(hue(c)*g*.3, heat(clamp(.32+f*.72, 0., 1.), c, shade(hue(c))), on);
          return max(on, step(.02, g));
        }
        /** one forged part laid over the ones before it: d how far outside its edge, n which way it leans, m its metal */
        void forge(float d, vec2 n, vec3 m, vec2 l, float aa, inout vec3 c, inout float a) {
          float ink = ss(.013+aa, .013, d), on = ss(aa*.5, -aa*.5, d);
          float f = dot(n, l), g = max(0., f);
          vec3 t = pow(m, vec3(1.25-.35*g))*(.44+.52*clamp(f, -.7, 1.))+vec3(.75, .5, .28)*max(m.r, max(m.g, m.b))*g*g*g*g;
          c = mix(mix(c, vec3(.012, .005, .008), ink), t, on);
          a = max(a, max(ink*.9, on));
        }
        void main() {
        #ifdef RELIEF
          vec3 d3 = (cameraPosition-vW)/(cameraPosition.y-vW.y);
          float sp = uTop/9., y = uTop;
          vec3 W = vW+d3*(y-vW.y);
          float h = hh(W.xz);
          for (int i = 0; i<10; i++) {
            if (h>=y-.03) break;
            y -= sp;
            W = vW+d3*(y-vW.y);
            h = hh(W.xz);
          }
          if (h>y+sp*1.6) discard;
          W = vW+d3*(max(h, 0.)-vW.y);
          vec2 e = W.xz-vI.xy;
          vec2 v = vec2(e.x*vI.w-e.y*vI.z, e.x*vI.z+e.y*vI.w)/vS;
          if (max(abs(v.x), abs(v.y))>1.) discard;
          float vz = (viewMatrix*vec4(W, 1.)).z+.14;
          gl_FragDepth = ((vZ.x*vz+vZ.y)/(-vz))*.5+.5;
        #endif
          float k = vP.x, p = vP.y, q = vP.z;
          float r = length(v);
          float a = 0.;
          float add = .65;
          float aa = fwidth(r)*1.5;
          vec3 col = vC.rgb;
          if (k<.5) {
            if (r>1.) discard;
            float w = .05/ max(vS.x*.25, .3);
            float edge = ss(1., 1.-aa, r)*ss(1.-w-aa, 1.-w, r);
            float fill = step(r, p)*.30+.12;
            float front = ss(.06, 0., abs(r-p))*.5;
            a = edge*.95+fill+front;
          } else if (k<1.5) {
            if (q>1.5) {
              // everything out there, and nothing in here: it ends exactly where the safe floor begins
              if (r>1.||r<1.-p) discard;
              a = .42+ss(1.-p+.09/vS.x*3., 1.-p, r)*.6;
              a *= ss(1., .9, r);
            } else if (q>.5) {
              // a warning, not an effect: plain, like the other warnings
              a = ss(p, 0., abs(r-(1.-p)));
              a *= a;
            } else a = band(v*vS, vS.x, p*vS.x, vC.a, col);
          } else if (k<2.5) {
            float an = abs(atan(v.x, v.y));
            if (r>1.||an>q) discard;
            float e = ss(q-.05/max(r, .2), q, an)+ss(.96, 1., r);
            a = .14+step(r, p)*.28+e*.7;
          } else if (k<3.5) {
            float f = v.y*.5+.5;
            float ex = ss(1.-.12/vS.x*.5-.02, 1., abs(v.x));
            a = .14+step(f, p)*.3+ex*.75+ss(.03, 0., abs(f-p))*.4;
          } else if (k<4.5) {
            vec2 i = floor(v*vS/PX);
            a = fall(length((i+.5)*PX/vS), 9., weave(i));
            add = 1.;
          } else if (k<5.5) {
            if (r>1.) discard;
            float an = atan(v.x, v.y);
            float t = uTime*q;
            float r1 = ss(.03, .0, abs(r-.96));
            float r2 = ss(.02, .0, abs(r-.74));
            float g = step(.55, fract((an+t)*2.5465))*step(.80, r)*step(r, .90);
            float sp = ss(.03, .0, abs(fract((an-t)*.9549)-.5)*r)*step(r, .74)*.5;
            float tri = ss(.025, 0., abs(cos(floor(.5+(an-t)/2.0944)*2.0944-(an-t))*r-.37))*step(r, .75);
            a = (r1+r2+g*.8+sp*.4+tri)*p+(1.-r)*.10;
            add = .9;
          } else if (k<6.5) {
            float n = texture2D(uNoise, v*.35+vP.w).r;
            a = ss(1., .3, r+n*.7-.2)*p;
            add = q;
          } else if (k>7.5) {
            // forged like the frames of the interface: an iron band between two brass rims, rivets, a point on
            // each side, and a spearhead toward the aim with a ruby at its foot. q: where the light comes from
            vec2 l = vec2(sin(q), cos(q)), n = v/max(r, .001);
            vec3 c = vC.rgb;
            col = vec3(0.);
            a = .07*step(r, .57);
            vec2 s = abs(v.x)>abs(v.y) ? vec2(v.y, abs(v.x)) : vec2(v.x, abs(v.y));
            if (v.y<abs(v.x)||p<.5) forge(max(abs(s.x)*1.5+s.y-.74, .62-s.y), vec2(sign(v.x*v.y)*.1)+n*.3, c, l, aa, col, a);
            if (p>.5) {
              float w = v.y<.76 ? mix(.05, .125, ss(.69, .76, v.y)) : .125*pow(max(0., (.96-v.y)/.2), .85);
              forge(max((abs(v.x)-w)*.8, .65-v.y), vec2(sign(v.x)*.6, .15), c, l, aa, col, a);
            }
            forge(abs(r-.615)-.045, n*(r-.615)*4., vec3(.075, .07, .095), l, aa, col, a);
            forge(abs(r-.661)-.021, n*(r-.661)*38., c*1.15, l, aa, col, a);
            forge(abs(r-.572)-.012, n*(r-.572)*60., c*1.15, l, aa, col, a);
            float st = 6.28318/16., an = (floor(atan(v.x, v.y)/st)+.5)*st;
            vec2 b = v-vec2(sin(an), cos(an))*.616;
            forge(length(b)-.011, b*60., c, l, aa, col, a);
            if (p>.5) {
              b = v-vec2(0., .616);
              forge(length(b)-.058, b*12., c, l, aa, col, a);
              forge(length(b)-.037, b*19., vec3(.95, .035, .05), l, aa, col, a);
              // where the blow goes has to be seen, the ring may stay in the background
              a *= 1.+.32*max(step(.7, v.y), step(length(b), .07));
            }
            add = 0.;
          } else {
            float an = atan(v.x, v.y);
            a = band(v*vS, vS.x, p*vS.x, vC.a, col);
            float gd = abs(mod(an-vP.w+3.14159, 6.28318)-3.14159);
            a *= ss(q-.06, q+.06, gd);
          }
          a *= vC.a;
          if (a<.004) discard;
          gl_FragColor = vec4(col*a, clamp(a*(1.-add), 0., 1.));
        }
      `,
  });

const groundFlat = groundMk(false);
const groundRelief = groundMk(true);
let H = () => 0;

// Air kinds: 0 glow, 1 orb, 2 streak/arrow, 3 beam, 4 bar, 5 glyph/icon (atlas), 6 ring, 7 lightning, 8
// blade, 9 star flare
const airMat = new THREE.ShaderMaterial({
  ...PREMUL,
  uniforms: { uTime: U.uTime, uNoise: U.uNoise, uAtlas: { value: null } },
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec4 iA, iB, iC, iD;
    varying vec2 v;
    varying vec4 vC, vP;
    varying float vY;
    varying vec2 vS;
    void main() {
      v = position.xy;
      vS = vec2(iA.w, length(iB.xyz));
      vC = iC;
      vP = iD;
      vec3 c = iA.xyz, ax = iB.xyz;
      vec3 V = normalize(cameraPosition-c+vec3(1e-5));
      vec3 sd = normalize(cross(ax, V)+vec3(1e-5));
      vec3 w = c+ax*v.y+sd*v.x*iA.w;
      vY = w.y;
      vec4 cp = viewMatrix*vec4(w, 1.);
      cp.z += iB.w;
      gl_Position = projectionMatrix*cp;
    }
  `,
  fragmentShader:
    SAFE +
    TONE +
    /* glsl */ `
      varying vec2 v, vS;
      varying vec4 vC, vP;
      varying float vY;
      uniform float uTime;
      uniform sampler2D uNoise, uAtlas;
      void main() {
        float k = vP.x;
        vec3 c = vC.rgb;
        float a = 0., add = 1.;
        // all but bars and pictures sit on the grid; small things get smaller pixels
        vec2 px = min(vec2(PX), vS*.3), i = floor(v*vS/px), g = (i+.5)*px/vS;
        float r = length(g), w = weave(i), f = 0., solid = 1.;
        vec3 D = shade(hue(c));
        if (k<.5) {
          a = fall(r, 9., w);
        } else if (k<1.5) {
          // a ball of light: white inside, its rim licking outward
          float n = noise(g*5.+vec2(0., -uTime*5.)+vC.r*9.);
          f = 1.25-r*(1.75-n*.7);
          a = fall(r, 7., w)*.5;
        } else if (k<2.5) {
          // something quick: a hot head, threads of light tearing off behind it
          float t = g.y*.5+.5;
          float wd = pw(t, 1.3)*ss(1.02, .8, t);
          float n = noise(vec2(g.x*4.+3., g.y*vS.y*1.3+uTime*22.));
          f = t*1.25-abs(g.x)/max(wd, .04)*.62+(n-.55)*(1.25-t);
          f *= step(.02, wd);
          a = fall(length(vec2(g.x, (g.y-.55)*1.4)), 6., w)*.3;
        } else if (k<3.5) {
          float n = noise(vec2(g.x*5.+9., (g.y*vP.y*8.-uTime*3.)*3.)), m = noise(vec2(g.x*2., (g.y*vP.y*8.-uTime*4.)*6.));
          float e = abs(g.x);
          f = exp(-e*e*14.)*1.1+exp(-e*2.6)*(.05+n*.9)+(m-.5)*.3-e*.3;
          a = fall(e, 7., w)*.4;
        } else if (k<4.5) {
          add = 0.;
          float f = step(v.x*.5+.5, vP.y);
          float g = step(v.x*.5+.5, vP.z);
          c = mix(vec3(.01, .01, .02), mix(vec3(.9, .85, .8), vC.rgb*(1.15-.4*step(v.y, -.1)), f), max(f, g));
          a = vC.a;
        } else if (k<5.5) {
          vec2 uv = vec2(vP.y+(v.x*.5+.5)*vP.w, vP.z+(v.y*.5+.5)*vP.w);
          vec4 t = texture2D(uAtlas, uv);
          a = t.a*vC.a;
          add = 0.;
          c = t.rgb*vC.rgb;
        } else if (k<6.5) {
          float d = abs(r-(1.-vP.y))/vP.y;
          f = 1.1-d*1.1+(noise(g*9.+uTime*4.)-.5)*.5;
          a = max(0., 1.-d)*.25;
        } else if (k<7.5) {
          // lightning: a white thread in a sheath of its own light, struck anew 24 times a second
          float b = floor(uTime*24.);
          float y = g.y*vP.y*20.;
          float n = noise(vec2(y*.45+vP.z*40., b*7.7))-.5, n2 = noise(vec2(y*1.7, b*3.1+vP.z*9.))-.5;
          float e = 1.-g.y*g.y;
          float d = abs(g.x-(n*1.15+n2*.5)*e)*vS.x/px.x;
          f = 1.3-d*.42;
          a = (max(0., 1.-d*.13)*.5+max(0., 1.-abs(g.x))*.12);
        } else if (k<8.5) {
          float wd = (1.-abs(g.y))*(g.y>0.?1.:.6);
          float n = noise(vec2(g.x*4., g.y*vS.y*3.));
          f = step(abs(g.x), wd)*(.55+.5*ss(.5, 0., abs(g.x-.1))+(n-.5)*.3+g.y*.2);
          a = fall(r, 6., w)*.3;
        } else {
          float s = max(0., 1.-abs(g.x)*7.-abs(g.y))+max(0., 1.-abs(g.y)*7.-abs(g.x));
          f = s*1.3+exp(-r*r*22.);
          a = fall(r, 7., w)*.5;
        }
        if (k<3.5||k>5.5) {
          vec3 l = pow(hue(c), vec3(1.15))*min(1.6, max(c.r, max(c.g, c.b)));
          float on = k<.5 ? 0. : step(.1+w*.3, f*min(1., .45+vC.a*.6));
          c = mix(l*a, heat(clamp(.28+f*.72, 0., 1.), vC.rgb, D), on)*min(vC.a, 1.25);
          c *= ss(-.05, .35, vY);
          a = on*min(vC.a, 1.)*ss(-.05, .35, vY);
          if (a+c.r+c.g+c.b<.006) discard;
          gl_FragColor = vec4(min(c, vec3(3.)), a*.9);
          return;
        }
        if (a<.004) discard;
        gl_FragColor = vec4(min(c, vec3(5.))*a, clamp(a*(1.-add), 0., 1.));
      }
    `,
});

// GPU particles -------------------------------------------------------------
const PN = 6000;

const partMat = new THREE.ShaderMaterial({
  ...PREMUL,
  uniforms: { uT: { value: 0 }, uSolid: { value: 1 } },
  vertexShader:
    SAFE +
    /* glsl */ `
      attribute vec4 a0, a1, a2, a3;
      uniform float uT;
      varying vec4 vC;
      varying vec2 v;
      varying float vA, vK, vY, vF;
      varying vec3 vZ;
      void main() {
        float age = uT-a0.w;
        float life = a1.w;
        float f = age/life;
        if (f>=1.||f<0.) {
          gl_Position = vec4(2., 2., 2., 1.);
          return;
        }
        float dr = a3.x;
        float g = a3.y;
        vK = floor(a3.w);
        vA = fract(a3.w)*1.02;
        float tt = dr>0.?(1.-exp(-dr*age))/dr:age;
        vec3 p = a0.xyz+a1.xyz*tt;
        p.y += -.5*g*age*age;
        if (g>0.) p.y = max(p.y, .05);
        float s = a3.z*(vK>1.5? (.4+f*1.6): (1.-f*f));
        vec3 vel = a1.xyz*exp(-dr*age)-vec3(0., g*age, 0.);
        v = position.xy;
        vec4 c = viewMatrix*vec4(p, 1.);
        vec2 off = v*s;
        vF = f;
        vZ = vec3(s, s, a0.w*7.+a1.x);
        if (vK>.5&&vK<1.5) {
          vec2 d = (viewMatrix*vec4(vel, 0.)).xy;
          float l = length(d);
          d = l>.01?d/l:vec2(0., 1.);
          float st = 1.+min(l*.22, 5.);
          off = (vec2(-d.y, d.x)*v.x*.6+d*v.y*st)*s;
          vZ.xy = vec2(.6, st)*s;
        }
        c.xy += off;
        vY = p.y+off.y*.6;
        vC = a2;
        vC.a *= vK>1.5?ss(1., .55, f)*ss(0., .08, f):ss(1., .7, f);
        gl_Position = projectionMatrix*c;
      }
    `,
  fragmentShader:
    SAFE +
    TONE +
    /* glsl */ `
      varying vec4 vC;
      varying vec2 v;
      varying float vA, vK, vY, vF;
      varying vec3 vZ;
      uniform float uSolid;
      void main() {
        vec2 px = min(vec2(PX*.8), vZ.xy*.4), i = floor(v*vZ.xy/px), g = (i+.5)*px/vZ.xy;
        float r = length(g), w = weave(i), m = max(vC.r, max(vC.g, vC.b));
        vec3 c;
        float a;
        if (vK>1.5) {
          // smoke: lumps lit from above, eaten away as they thin out
          vec2 s = g*1.5+vZ.z;
          float n = fbm(s), hi = fbm(s+vec2(-.2, .3));
          float b = 1.12-r*1.1+(n-.5)*1.5-vF*.75;
          a = clamp(b*2.4, 0., .8)*min(1., vC.a*1.1);
          if (b<w*.12) discard;
          a *= ss(-.1, .7, vY);
          /* soft against the flat floor: exact, and needs no depth pass */
          c = vC.rgb*(.72+(n-hi)*3.+g.y*.35+(1.-vF)*.25);
          if (a<.01) discard;
          gl_FragColor = vec4(max(c, 0.)*a, a*(1.-vA*.6))*uSolid;
          return;
        }
        // a spark: a hot pixel with a tail that cools, and a little light round it
        float f = vK>.5 ? (g.y*.5+.5)*1.15-abs(g.x)*.75 : 1.2-(abs(g.x)+abs(g.y))*.95;
        f -= vF*.35;
        float on = step(.2+w*.2, f);
        float gl = max(0., 1.-r);
        if (vA<.5) {
          // not light but matter: leaves, splinters, drops of blood
          if (on<.5) discard;
          gl_FragColor = vec4(vC.rgb*(.6+f*.6)*vC.a, vC.a)*uSolid;
          return;
        }
        c = mix(hue(vC.rgb)*gl*gl*.35, heat(clamp(.35+f*.7, 0., 1.), vC.rgb, shade(hue(vC.rgb))), on)*min(1., .35+m)*vC.a;
        a = on*vC.a;
        if (a+gl<.01) discard;
        gl_FragColor = vec4(c, a*(1.-vA*.4))*uSolid;
      }
    `,
});

class Particles {
  constructor() {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new Float32Array(PN * 16);
    this.buf = new THREE.InstancedInterleavedBuffer(this.a, 16, 1);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    ['a0', 'a1', 'a2', 'a3'].forEach((n, i) =>
      g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)),
    );
    for (let i = 0; i < PN; i++) this.a[i * 16 + 3] = -99;
    g.instanceCount = PN;
    this.mesh = new THREE.Mesh(g, partMat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.i = 0;
    this.from = 0;
    this.n = 0;
    this.t = 0;
    this.full = true;
  }

  emit(x, y, z, vx, vy, vz, life, r, g, b, al, drag, grav, size, kind, add) {
    const A = this.a;
    const q = this.i * 16;
    A[q] = x;
    A[q + 1] = y;
    A[q + 2] = z;
    A[q + 3] = this.t;
    A[q + 4] = vx;
    A[q + 5] = vy;
    A[q + 6] = vz;
    A[q + 7] = life;
    A[q + 8] = r;
    A[q + 9] = g;
    A[q + 10] = b;
    A[q + 11] = al;
    A[q + 12] = drag;
    A[q + 13] = grav;
    A[q + 14] = size;
    A[q + 15] = kind + clamp(add, 0, 0.98);
    this.i = (this.i + 1) % PN;
    this.n++;
  }

  flush(dt) {
    partMat.uniforms.uT.value = this.t;
    this.t += dt;
    if (!this.n) return;
    const b = this.buf;
    b.clearUpdateRanges();
    if (this.n >= PN || this.full) {
      this.full = false;
    } else if (this.from + this.n <= PN) {
      b.addUpdateRange(this.from * 16, this.n * 16);
    } else {
      b.addUpdateRange(this.from * 16, (PN - this.from) * 16);
      b.addUpdateRange(0, (this.from + this.n - PN) * 16);
    }
    b.needsUpdate = true;
    this.from = this.i;
    this.n = 0;
  }
}

// Slash arcs ------------------------------------------------------------------
const SN = 20;
const slashGeo = new THREE.PlaneGeometry(1, 1, 44, 1);

const slashMat = () =>
  new THREE.ShaderMaterial({
    ...PREMUL,
    side: THREE.DoubleSide,
    uniforms: {
      uP: { value: new THREE.Vector4() },
      uQ: { value: new THREE.Vector4() },
      uC: { value: new THREE.Color() },
      uSolid: { value: 1 },
      uO: { value: new THREE.Vector4() },
    },
    vertexShader: /* glsl */ `
      uniform vec4 uP, uQ, uO;
      varying vec2 v;
      void main() {
        v = uv;
        float an = uQ.x+(uv.x-.5)*uQ.y;
        float r = mix(uP.x, uP.y, uv.y);
        vec3 q = vec3(sin(an)*r, 0., cos(an)*r);
        q.y = (sin(an-uQ.x+uQ.z*1.57)*uQ.w)*r;
        gl_Position = projectionMatrix*viewMatrix*vec4(uO.xyz+q, 1.);
      }
    `,
    // a swing: white heat at the head and along the edge, threads of light behind it that cool, thin out and leave sparks
    fragmentShader:
      SAFE +
      TONE +
      /* glsl */ `
        uniform vec4 uP, uQ, uO;
        uniform vec3 uC;
        uniform float uSolid;
        varying vec2 v;
        void main() {
          float t = uP.z, size = uP.y-uP.x;
          float an = (v.x-.5)*uQ.y, ra = mix(uP.x, uP.y, v.y);
          vec2 i = floor(vec2(sin(an), cos(an))*ra/PX), q = (i+.5)*PX;
          ra = length(q);
          an = atan(q.x, q.y);
          // over half a turn the angle comes round again: keep to the side this pixel is on
          an += 6.28318*floor(((v.x-.5)*uQ.y-an)/6.28318+.5);
          float x = an/uQ.y+.5, y = (ra-uP.x)/size;
          float head = min(t*2.6, 1.12);
          float d = head-(uO.w>0.?x:1.-x);
          float w = weave(i);
          float th = pw(max(sin(3.1416*clamp((head-d)*.92+.05, 0., 1.)), 0.), .6);
          float edge = .9-.05*(noise(vec2(an*5., 3.))-.5);
          float s = (edge-y)/max(.02, th*.8*(1.-t*.55));
          float lead = exp(-max(d, 0.)*max(d, 0.)*60.)*(1.-ss(.4, .75, t));
          float far = d<0. ? 0. : max(0., 1.-abs(s-.15)*.75)*exp(-d*1.6);
          float glow = floor(far*5.+w*.4)/5.*.36*(1.-t);
          float f = 0.;
          if (d>=0. && s>=0. && s<1. && x>0. && x<1.) {
            float thr = noise(vec2(ra*7.5, an*1.6+uP.x)), fine = fbm(vec2(ra*4., an*ra*2.2-t*5.));
            float age = d*.5+ss(.42, 1., t)*1.05;
            // the edge is the hottest thread, not a line of its own: it breaks up as it cools
            f = exp(-s*s*34.)*(.35+thr*.75)*(1.-ss(.35, .9, t))+pw(1.-s, .9)*(.36+thr*.8)+lead*(.75-s*.3)+(fine-.5)*.7-age*(.55+s*.55);
          } else if (d>=0. && t>.12 && hash(i+floor(t*9.))>.988 && abs(s)<1.2) f = 1.-t;
          float on = step(.1+w*.28, f);
          if (on+glow<.01) discard;
          vec3 l = hue(uC);
          vec3 c = mix(l*glow, heat(clamp(.3+f*.7, 0., 1.), uC, shade(l)), on);
          gl_FragColor = vec4(c*uP.w, on*min(1., uP.w))*uSolid;
        }
      `,
  });

// Shards rise fast, overshoot, hold, then sink: a real silhouette instead of another glowing ring.
const SHN = 160;

const shardMat = new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uSunDir: U.uSunDir, uDark: U.uDark },
  vertexShader:
    SAFE +
    /* glsl */ `
      attribute vec4 s0, s1, s2;
      uniform float uT;
      varying vec3 vN;
      varying vec3 vC;
      varying float vF, vE;
      void main() {
        float f = (uT-s0.w)/max(s1.w, .01);
        if (f<0.||f>=1.) {
          gl_Position = vec4(2., 2., 2., 1.);
          return;
        }
        float up = min(f/.12, 1.);
        up = 1.+2.7*(up-1.)*(up-1.)*(up-1.)+1.7*(up-1.)*(up-1.);
        float dn = 1.-ss(.62, 1., f);
        float h = s1.x*up*dn;
        vec3 p = position*vec3(s1.y*(.6+.4*dn), max(h, .001), s1.y*(.6+.4*dn));
        float cy = cos(s1.z), sy = sin(s1.z);
        float tl = s2.w;
        p.z += p.y*tl;
        p.xz = mat2(cy, -sy, sy, cy)*p.xz;
        vN = normal;
        vN.xz = mat2(cy, -sy, sy, cy)*vN.xz;
        vC = s2.rgb;
        vF = position.y;
        vE = ss(.25, .0, f);
        gl_Position = projectionMatrix*viewMatrix*vec4(p+s0.xyz, 1.);
      }
    `,
  fragmentShader:
    SAFE +
    /* glsl */ `
      varying vec3 vN;
      varying vec3 vC;
      varying float vF, vE;
      uniform vec3 uSunDir;
      void main() {
        float d = dot(normalize(vN+vec3(1e-5)), uSunDir);
        vec3 c = vC*(.28+.55*ss(-.05, .1, d)+.35*ss(.45, .6, d));
        c = mix(c*.35, c, ss(0., .45, vF));
        c += vC*(vE*1.8+ss(.75, 1., vF)*.7);
        gl_FragColor = vec4(min(c, vec3(4.)), 1.);
      }
    `,
});

/** the colour of warnings on the floor, set by the game */
let warning = null;
export const warnWith = (c) => (warning = c);

const camUp = new THREE.Vector3();
let lit = 0; // the way on the floor that is up and left on the screen, where the interface has its light
const camRight = new THREE.Vector3();

export const fx = {
  /** what is drawn now is this solid, 1 to 0: see thin() */
  veil: 1,
  solid: (kind) => (SOLID[G.settings.effects] || SOLID.high)[kind],
  /** draws one kind of effect as solid as the setting allows. Call it again with nothing when that is done */
  thin(kind) {
    this.veil = kind ? this.solid(kind) : 1;
  },

  init(scene) {
    this.ground = new Batch(900, groundFlat, 2);
    this.air = new Batch(1600, airMat, 6);
    this.parts = new Particles();
    scene.add(this.ground.mesh, this.air.mesh, this.parts.mesh);
    this.slashes = Array.from({ length: SN }, () => {
      const m = new THREE.Mesh(slashGeo, slashMat());
      m.frustumCulled = false;
      m.visible = false;
      m.renderOrder = 4;
      m.t = 9;
      m.d = 1;
      scene.add(m);
      return m;
    });
    this.si = 0;
    this.lights = Array.from({ length: 40 }, () => ({ t: 0, d: 0 }));
    this.li = 0;
    this.nums = Array.from({ length: 70 }, () => ({ t: 9 }));
    this.ni = 0;
    this.decals = Array.from({ length: 50 }, () => ({ t: 9, d: 1 }));
    this.di = 0;
    this.bolts = Array.from({ length: 40 }, () => ({ t: 9, d: 1 }));
    this.bi = 0;
    this.rings = Array.from({ length: 30 }, () => ({ t: 9, d: 1 }));
    this.ri = 0;
    this.shakeA = 0;
    this.shT = 0;
    this.kx = 0;
    this.kz = 0;
    this.fov = 0;
    this.density = 1;
    this.impact = 0;
    this.impactAng = 0;
    this.swT = 9;
    this.swD = 1;
    this.swS = 0;
    this.swX = this.swZ = 0;
    this.L = Array.from({ length: 64 }, () => ({ x: 0, y: 0, z: 0, c: null, r: 1, p: 0, w: 0 }));
    this.Ln = 0;
    // solid shards: ice, stone slabs, thorns, splashes. One instanced draw.
    const sg = new THREE.InstancedBufferGeometry();
    const cone = new THREE.ConeGeometry(1, 1, 5).toNonIndexed();
    cone.translate(0, 0.5, 0);
    cone.computeVertexNormals();
    sg.setAttribute('position', cone.attributes.position);
    sg.setAttribute('normal', cone.attributes.normal);
    this.shA = new Float32Array(SHN * 16);
    this.shB = new THREE.InstancedInterleavedBuffer(this.shA, 16, 1);
    this.shB.setUsage(THREE.DynamicDrawUsage);
    ['s0', 's1', 's2'].forEach((n, i) => sg.setAttribute(n, new THREE.InterleavedBufferAttribute(this.shB, 4, i * 4)));
    for (let i = 0; i < SHN; i++) this.shA[i * 16 + 3] = -99;
    sg.instanceCount = SHN;
    this.shI = 0;
    this.shDirty = 0;
    this.shT0 = 0;
    this.shM = new THREE.Mesh(sg, shardMat);
    this.shM.frustumCulled = false;
    scene.add(this.shM);
  },

  /** height map of the current chamber; null means flat */
  relief(a, t) {
    this.ground.mesh.material = t ? groundRelief : groundFlat;
    RE.uH.value = t;
    RE.uTop.value = a.top;
    RE.uHB.value.set(a.x0, a.z0, 1 / (a.x1 - a.x0), 1 / (a.z1 - a.z0));
    H = this.H = a.top ? (x, z) => a.hAt(x, z) : () => 0;
    U.uTopY.value = a.top;
    this.floor = (x, z) => a.sdf(x, z) < 0.3;
    this.deck(null);
  },

  /** whatever lies on the ground lies on this deck too (Field.deck) */
  deck(d) {
    if (d) RE.uDeck.value.set(d.x, d.z, Math.sin(d.a), Math.cos(d.a));
    RE.uDeckS.value.set(d?.hx || 0, d?.hz || 0, d?.y || 0);
  },

  H: () => 0,
  /** is there ground here */
  floor: () => true,
  /** both decal programs, so neither compiles in the middle of a run */
  warm(on) {
    this.ground.mesh.material = on ? groundRelief : groundFlat;
  },
  setAtlas(t) {
    airMat.uniforms.uAtlas.value = t;
  },
  // ---- immediate mode ----
  circ(x, z, r, c, a = 1, p = 1) {
    this.ground.push(x, 0, z, 0, r, r, 0, 0, c[0], c[1], c[2], a, 0, p, 0, 0);
  },
  /** hard 1: a warning for everything between the outside and th inwards, with a sharp inner edge */
  ring(x, z, r, c, a = 1, th = 0.12, hard = 0) {
    this.ground.push(x, 0.01, z, 0, r, r, 0, 0, c[0], c[1], c[2], a, 1, th, hard ? 2 : c === warning ? 1 : 0, 0);
  },
  gapRing(x, z, r, c, a, th, gapHalf, gapAng) {
    this.ground.push(x, 0.01, z, 0, r, r, 0, 0, c[0], c[1], c[2], a, 7, th, gapHalf, gapAng);
  },
  cone(x, z, r, ang, half, c, a = 1, p = 1) {
    this.ground.push(x, 0, z, ang, r, r, 0, 0, c[0], c[1], c[2], a, 2, p, half, 0);
  },

  line(x, z, ang, len, w, c, a = 1, p = 1) {
    this.ground.push(
      x + (Math.sin(ang) * len) / 2,
      0,
      z + (Math.cos(ang) * len) / 2,
      ang,
      w,
      len / 2,
      0,
      0,
      c[0],
      c[1],
      c[2],
      a,
      3,
      p,
      0,
      0,
    );
  },

  /** where a hero stands and, with arrow, which way they aim */
  mark(x, z, r, ang, c, a = 1, arrow = 1) {
    this.ground.push(x, 0.03, z, ang, r, r, 0, 0, c[0], c[1], c[2], a, 8, arrow, lit - ang, 0);
  },

  pool(x, z, r, c, a = 1) {
    this.ground.push(x, 0.02, z, 0, r, r, 0, 0, c[0], c[1], c[2], a, 4, 0, 0, 0);
  },
  /** a pool that says nothing, it is only the light of a lamp, a hero, a foe: the first to go when speed counts */
  ambient(x, z, r, c, a) {
    this.thin('light');
    this.pool(x, z, r, c, a);
    this.thin();
  },
  rune(x, z, r, c, a = 1, vis = 1, spin = 0.5) {
    this.ground.push(x, 0.015, z, 0, r, r, 0, 0, c[0], c[1], c[2], a, 5, vis, spin, 0);
  },

  glow(x, y, z, s, c, a = 1, kind = 0, p = 0) {
    this.air.push(x, y + H(x, z), z, s, camUp.x * s, camUp.y * s, camUp.z * s, 0, c[0], c[1], c[2], a, kind, p, 0, 0);
  },

  orb(x, y, z, s, c, a = 1) {
    this.glow(x, y, z, s, c, a, 1);
  },
  streak(x, y, z, dx, dy, dz, w, c, a = 1, kind = 2) {
    this.air.push(x, y + H(x, z), z, w, dx, dy, dz, 0, c[0], c[1], c[2], a, kind, 1, 0, 0);
  },

  beam(x1, y1, z1, x2, y2, z2, w, c, a = 1, kind = 3) {
    y1 += H(x1, z1);
    y2 += H(x2, z2);
    const dx = (x2 - x1) / 2;
    const dy = (y2 - y1) / 2;
    const dz = (z2 - z1) / 2;
    const l = Math.hypot(dx, dy, dz);
    this.air.push(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      (z1 + z2) / 2,
      w,
      dx,
      dy,
      dz,
      0,
      c[0],
      c[1],
      c[2],
      a,
      kind,
      kind === 7 ? l * 0.05 : l * 0.12,
      kind === 7 ? (x1 * 7.3 + z2 * 3.1) % 1 : 0,
      0,
    );
  },

  bar(x, y, z, w, h, c, f, ghost, a = 1) {
    this.air.push(
      x,
      y + H(x, z),
      z,
      w,
      camUp.x * h,
      camUp.y * h,
      camUp.z * h,
      2.5,
      c[0],
      c[1],
      c[2],
      a,
      4,
      f,
      ghost,
      0,
    );
  },

  icon(x, y, z, s, uv, c, a = 1, w = s) {
    this.air.push(
      x,
      y + H(x, z),
      z,
      w,
      camUp.x * s,
      camUp.y * s,
      camUp.z * s,
      1.5,
      c[0],
      c[1],
      c[2],
      a,
      5,
      uv[0],
      uv[1],
      uv[2],
    );
  },

  // ---- particles ----
  /** o: n,x,y,z,ang,spread,sp,up,life,c,a,drag,grav,size,kind(0 dot,1 spark,2 smoke),add,rad */
  burst(o) {
    const n = Math.ceil((o.n || 8) * this.density);
    const c = o.c;
    const gy = H(o.x, o.z);
    const sp = o.sp ?? 5;
    const k = o.kind ?? 1;
    const add = o.add ?? (k === 2 ? 0.25 : 0.96);
    for (let i = 0; i < n; i++) {
      const a = o.ang === undefined ? rand(TAU) : o.ang + rand(-1, 1) * (o.spread ?? 0.5);
      const s = sp * rand(0.35, 1);
      const rr = o.rad ? rand(o.rad) : 0;
      const ra = o.rad ? rand(TAU) : 0;
      this.parts.emit(
        o.x + Math.sin(ra) * rr,
        gy + (o.y ?? 1) + rand(-0.15, 0.15),
        o.z + Math.cos(ra) * rr,
        Math.sin(a) * s,
        (o.up ?? 2) * rand(0.2, 1.1),
        Math.cos(a) * s,
        (o.life ?? 0.5) * rand(0.6, 1.2),
        c[0],
        c[1],
        c[2],
        o.a ?? 1,
        o.drag ?? 2.5,
        o.grav ?? 6,
        (o.size ?? 0.09) * rand(0.6, 1.3),
        k,
        add,
      );
    }
  },

  mote(x, y, z, c, size = 0.06, life = 2, vy = 0.6, a = 1) {
    this.parts.emit(
      x,
      y + H(x, z),
      z,
      rand(-0.4, 0.4),
      vy,
      rand(-0.4, 0.4),
      life,
      c[0],
      c[1],
      c[2],
      a,
      0.2,
      0,
      size,
      0,
      0.96,
    );
  },

  // ---- timed effects ----
  slash(o) {
    const m = this.slashes[(this.si = (this.si + 1) % SN)];
    const u = m.material.uniforms;
    m.t = 0;
    m.d = o.d ?? 0.26;
    m.visible = true;
    m.f = o.follow || null;
    m.ox = m.f ? o.x - m.f.x : 0;
    m.oz = m.f ? o.z - m.f.z : 0;
    u.uP.value.set(o.r0 ?? 0.6, o.r1 ?? 3, 0, o.a ?? 1);
    u.uQ.value.set(o.ang, o.arc ?? 2.4, o.roll ?? 0, o.tilt ?? 0);
    u.uC.value.setRGB(o.c[0], o.c[1], o.c[2]);
    m.y0 = o.y ?? 1;
    u.uO.value.set(o.x, m.y0 + (o.follow?.vy ?? H(o.x, o.z)), o.z, o.dir ?? 1);
  },

  light(x, y, z, c, r = 6, d = 0.3, pow = 2) {
    const l = this.lights[(this.li = (this.li + 1) % this.lights.length)];
    l.x = x;
    l.y = y;
    l.z = z;
    l.c = c;
    l.r = r;
    l.d = d;
    l.t = d;
    l.p = pow;
  },

  /** per-frame light, must be re-submitted each frame */
  lamp(x, y, z, c, r, pow) {
    this.addL(x, y, z, c, r, pow);
  },

  /** while it is dark the light stays in this circle. Holds until it is told otherwise or the place is cleared */
  haven(x, z, r) {
    U.uHaven.value.set(x, z, r);
  },

  addL(x, y, z, c, r, p) {
    if (this.Ln >= this.L.length) return;
    const l = this.L[this.Ln++];
    const h = U.uHero.value;
    l.x = x;
    l.y = y + H(x, z);
    l.z = z;
    l.c = c;
    l.r = r;
    l.p = p;
    l.w = (p * r) / (6 + hypot(x - h.x, z - h.z));
  },

  scorch(x, z, r, c = [0.01, 0.01, 0.015], d = 5, a = 0.7, add = 0) {
    const l = this.decals[(this.di = (this.di + 1) % this.decals.length)];
    l.x = x;
    l.z = z;
    l.r = r;
    l.c = c;
    l.d = d;
    l.t = 0;
    l.a = a;
    l.add = add;
    l.s = rnd();
  },

  bolt(x1, y1, z1, x2, y2, z2, c, d = 0.18, w = 0.5, kind = 7) {
    const l = this.bolts[(this.bi = (this.bi + 1) % this.bolts.length)];
    l.x1 = x1;
    l.y1 = y1;
    l.z1 = z1;
    l.x2 = x2;
    l.y2 = y2;
    l.z2 = z2;
    l.c = c;
    l.d = d;
    l.t = 0;
    l.w = w;
    l.k = kind;
  },

  wave(x, z, r, c, d = 0.4, th = 0.16, a = 1) {
    const l = this.rings[(this.ri = (this.ri + 1) % this.rings.length)];
    l.x = x;
    l.z = z;
    l.r = r;
    l.c = c;
    l.d = d;
    l.t = 0;
    l.th = th;
    l.a = a;
  },

  number(x, y, z, val, c, size = 1, text) {
    if (!G.settings.numbers && !text) return;
    const l = this.nums[(this.ni = (this.ni + 1) % this.nums.length)];
    l.x = x + rand(-0.4, 0.4);
    l.y = y + H(x, z);
    l.z = z;
    l.s = text || String(Math.max(1, Math.round(val)));
    l.c = c;
    l.t = 0;
    l.z0 = size;
    l.vx = rand(-0.8, 0.8);
    l.d = text ? 1.3 : 0.75;
  },

  /** add trauma; the camera uses trauma squared, so stacked small hits stay calm */
  shake(a) {
    this.shakeA = Math.min(1, Math.max(this.shakeA, a * 0.75) + a * 0.25);
  },
  punch(deg) {
    if (!G.settings.reduced) this.fov = Math.min(3.5, this.fov + deg);
  },

  /** n shards in a ring or cluster. o:{r,h,w,c,d,lean,ang} */
  shards(x, z, n, o) {
    const A = this.shA;
    for (let i = 0; i < n; i++) {
      const a = o.ang !== undefined ? o.ang + rand(-0.5, 0.5) : (i / n) * TAU + rand(-0.3, 0.3);
      const rr = o.r * (o.fill ? Math.sqrt(rand()) : rand(0.8, 1.1));
      const q = this.shI * 16;
      const c = o.c;
      const s = rand(0.7, 1.15);
      A[q] = x + Math.sin(a) * rr;
      A[q + 1] = H(x, z) - 0.05;
      A[q + 2] = z + Math.cos(a) * rr;
      A[q + 3] = this.parts.t + rand(0, 0.05);
      A[q + 4] = o.h * rand(0.6, 1.2);
      A[q + 5] = o.w * rand(0.75, 1.25);
      A[q + 6] = a;
      A[q + 7] = (o.d ?? 0.8) * rand(0.85, 1.15);
      A[q + 8] = c[0] * s;
      A[q + 9] = c[1] * s;
      A[q + 10] = c[2] * s;
      A[q + 11] = o.lean ?? 0.35;
      this.shI = (this.shI + 1) % SHN;
    }
    this.shDirty = 1;
  },

  /** climax beat: 1-3 frame optical impact plus a refracting shockwave */
  climax(x, z, s = 1, ang = 0) {
    if (G.settings.reduced) return;
    if (s >= 0.9 && G.real - (this.impactAt ?? -9) > 2.5) {
      this.impact = 1;
      this.impactAt = G.real;
    }
    this.impactAng = ang;
    this.swX = x;
    this.swZ = z;
    this.swT = 0;
    this.swD = 0.45;
    this.swS = Math.min(1, s);
  },

  kick(ang, a) {
    this.kx += Math.sin(ang) * a;
    this.kz += Math.cos(ang) * a;
  },

  boom(x, z, r, c, p = 1) {
    const k = this.booms.get(c) || 'boom';
    const px = this.px(k, x, 0.1, z, c, this.fit(k, r));
    this.wave(x, z, r * 1.15, c, 0.35 + r * 0.03, 0.22, 1.3);
    this.light(x, 1.4, z, c, r * 2.2, 0.35, 3.5 * p);
    this.burst({ n: 10 + r * 5, x, z, y: 0.5, sp: r * 3.4, up: 6, c, life: 0.6, size: 0.11 });
    this.burst({
      n: px ? 2 : 5 + r * 2,
      x,
      z,
      y: 0.4,
      sp: r * 1.4,
      up: 1.5,
      c: [c[0] * 0.25, c[1] * 0.25, c[2] * 0.25],
      life: 0.9,
      size: r * 0.32,
      kind: 2,
      grav: -0.6,
      a: 0.5,
    });
    this.scorch(x, z, r * 0.85);
    this.shake(0.14 + r * 0.05 * p);
    if (r > 3.2) {
      this.climax(x, z, 0.35 + r * 0.06 * p);
      this.punch(0.6 + r * 0.12);
    }
  },

  update(dt, cam) {
    camUp.setFromMatrixColumn(cam.matrixWorld, 1);
    const m = cam.matrixWorld.elements;
    const flat = Math.hypot(m[4], m[6]) || 1;
    lit = Math.atan2(m[4] / flat - m[0], m[6] / flat - m[2]);
    camRight.setFromMatrixColumn(cam.matrixWorld, 0);
    const solid = this.solid('brief');
    partMat.uniforms.uSolid.value = solid;
    this.thin('brief');
    for (const m of this.slashes) {
      if (m.visible) {
        m.t += dt;
        const u = m.material.uniforms;
        u.uSolid.value = solid;
        u.uP.value.z = m.t / m.d;
        if (m.f) {
          u.uO.value.x = m.f.x + m.ox;
          u.uO.value.z = m.f.z + m.oz;
          u.uO.value.y = m.y0 + (m.f.vy ?? 0);
        }
        if (m.t >= m.d) m.visible = false;
      }
    }
    for (const l of this.decals) {
      if (l.t < l.d) {
        l.t += dt;
        this.ground.push(
          l.x,
          0,
          l.z,
          l.s * 6,
          l.r,
          l.r,
          0,
          0,
          l.c[0],
          l.c[1],
          l.c[2],
          Math.min(1, ((l.d - l.t) / l.d) * 2),
          6,
          l.a,
          l.add,
          l.s,
        );
      }
    }
    for (const l of this.rings) {
      if (l.t < l.d) {
        l.t += dt;
        const f = Math.min(1, l.t / l.d);
        const k = 1 - (1 - f) * (1 - f);
        this.thin(l.c === warning ? null : 'brief');
        this.ring(l.x, l.z, l.r * (0.15 + k * 0.85), l.c, l.a * (1 - f) * 1.6, l.th * (1.2 - f * 0.5));
      }
    }
    this.thin('brief');
    for (const l of this.bolts) {
      if (l.t < l.d) {
        l.t += dt;
        this.beam(
          l.x1,
          l.y1,
          l.z1,
          l.x2,
          l.y2,
          l.z2,
          l.w * (l.k === 7 ? 1 : 1 - l.t / l.d),
          l.c,
          1.5 * (1 - l.t / l.d),
          l.k,
        );
      }
    }
    this.thin();
    for (const l of this.nums) {
      if (l.t < l.d) {
        l.t += dt;
        const f = l.t / l.d;
        const pop = f < 0.12 ? 0.6 + (f / 0.12) * 0.8 : 1.4 - Math.min(1, (f - 0.12) / 0.12) * 0.4;
        const s = 0.27 * l.z0 * pop;
        const up = 1.3 * (1 - (1 - f) * (1 - f));
        const a = f > 0.7 ? (1 - f) / 0.3 : 1;
        const w = s * 1.02;
        const n = l.s.length;
        const ox = l.x + camRight.x * l.vx * f;
        const oz = l.z + camRight.z * l.vx * f;
        for (let i = 0; i < n; i++) {
          const k = (i - (n - 1) / 2) * w;
          const uv = this.glyph(l.s[i]);
          if (uv) {
            this.air.push(
              ox + camRight.x * k,
              l.y + up,
              oz + camRight.z * k,
              s,
              camUp.x * s,
              camUp.y * s,
              camUp.z * s,
              3,
              l.c[0],
              l.c[1],
              l.c[2],
              a,
              5,
              uv[0],
              uv[1],
              uv[2],
            );
          }
        }
      }
    }
    // strongest lights win the shader slots; selection sort over a fixed pool, nothing allocated
    for (const l of this.lights) {
      if (l.t > 0) {
        l.t -= dt;
        this.addL(l.x, l.y, l.z, l.c, l.r, l.p * solid * Math.max(0, l.t / l.d));
      }
    }
    const L = this.L;
    const n = this.Ln;
    for (let i = 0; i < NL; i++) {
      let b = -1;
      let bw = 0;
      for (let j = 0; j < n; j++) {
        if (L[j].w > bw) {
          bw = L[j].w;
          b = j;
        }
      }
      if (b < 0) {
        U.uLC.value[i].set(0, 0, 0);
        continue;
      }
      const l = L[b];
      l.w = 0;
      U.uLP.value[i].set(l.x, l.y, l.z, l.r);
      U.uLC.value[i].set(l.c[0] * l.p, l.c[1] * l.p, l.c[2] * l.p);
    }
    this.Ln = 0;
    this.shT += dt;
    this.shakeA = Math.max(0, this.shakeA - dt * 1.4);
    const kf = Math.exp(-12 * dt);
    this.kx *= kf;
    this.kz *= kf;
    this.fov *= Math.exp(-dt / 0.2);
    if (this.fov < 0.002) this.fov = 0;
    if (this.swT < this.swD) this.swT += dt;
  },

  /** trauma-squared shake sampled from smooth noise: [x, y, z, roll] */
  shakeAt(i) {
    return G.settings.reduced
      ? 0
      : this.shakeA * this.shakeA * G.settings.shake * noise1(this.shT * 24, i) * (i === 3 ? 0.035 : 0.55);
  },

  flush(dt) {
    shardMat.uniforms.uT.value = this.parts.t;
    if (this.shDirty) {
      this.shB.needsUpdate = true;
      this.shDirty = 0;
    }
    this.ground.flush();
    this.air.flush();
    this.parts.flush(dt);
  },

  clear() {
    for (const a of [this.decals, this.rings, this.bolts, this.nums]) for (const l of a) l.t = 99;
    for (const l of this.lights) l.t = 0;
    for (const m of this.slashes) m.visible = false;
    this.haven(0, 0, -99);
  },

  glyph: () => null,
  booms: new Map(), // colour -> pixel explosion, filled by game/combat/colors.js
  fit: () => 0.04,
  px: () => false, // replaced by render/pixelfx.js
  // both replaced by render/art.js
  art: () => {},
  show: () => {},
  row: () => {},
  // replaced by render/flow.js
  band: () => {},
  ray: () => {},
  gout: () => {},
  ripple: () => {},
  flare: () => {},
  roller: () => {}, // replaced by render/roller.js
  prow: () => {}, // replaced by render/prow.js
  choir: () => {}, // replaced by render/choir.js
};
