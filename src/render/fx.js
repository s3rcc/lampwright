import * as THREE from 'three';
import { U, NL, SAFE } from './materials.js';
import { noise1, hypot } from '../core/utils.js';
import { rnd, rand, TAU, clamp } from '../core/utils.js';
import { G } from '../core/state.js';

const FMAX = 16;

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
    if (this.n >= this.max) return;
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
    A[q + 11] = l;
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
const RE = { uH: { value: null }, uHB: { value: new THREE.Vector4() }, uTop: { value: 0 } };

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
        float hh(vec2 p) {
          return texture2D(uH, (p-uHB.xy)*uHB.zw).r*4.;
        }
        #endif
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
            float th = p;
            float d = abs(r-(1.-th));
            a = ss(th, 0., d);
            a *= a;
            a *= .7+.6*texture2D(uNoise, vec2(atan(v.x, v.y)*.8, r-uTime*.6)).r;
            if (q>0.) {
              a *= 1.;
            }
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
            a = max(0., 1.-r);
            a *= a;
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
            // solid, with a dark edge on both sides: it has to read on bright floors as well as on dark ones
            float t = max(.75-v.y, (abs(v.x)-(1.-v.y)*.85)*.76);
            float d = abs(r-.6);
            float on = max(ss(.042+aa, .042, d), ss(aa, 0., t)*p);
            float rim = max(ss(.095+aa, .095, d), ss(.05+aa, .05, t)*p);
            col *= on;
            a = max(max(on, rim*.8), .1*step(r, .6));
            add = 0.;
          } else {
            float d = abs(r-(1.-p));
            float an = atan(v.x, v.y);
            a = ss(p, 0., d);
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
    void main() {
      v = position.xy;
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
    /* glsl */ `
      varying vec2 v;
      varying vec4 vC, vP;
      varying float vY;
      uniform float uTime;
      uniform sampler2D uNoise, uAtlas;
      void main() {
        float k = vP.x;
        float r = length(v);
        vec3 c = vC.rgb;
        float a = 0., add = 1.;
        if (k<.5) {
          a = max(0., 1.-r);
          a *= a;
        } else if (k<1.5) {
          float core = ss(.42, .32, r);
          float g = max(0., 1.-r);
          a = g*g*.9+core;
          c = mix(c, vec3(1.)+c*.6, ss(.36, .12, r));
          add = mix(1., .2, core);
        } else if (k<2.5) {
          float w = abs(v.x)/(1.-ss(-1., 1., v.y)*0.+.001);
          float t = v.y*.5+.5;
          float wd = mix(.05, 1., pw(t, 1.5))*ss(1., .75, t);
          a = ss(wd, wd*.2, w)*t;
          c = mix(c, vec3(1.)+c, ss(wd*.5, 0., w)*t);
          add = .8;
        } else if (k<3.5) {
          float n = texture2D(uNoise, vec2(v.x*.2+.5, v.y*vP.y-uTime*2.5)).r;
          float w = abs(v.x);
          a = ss(1., .1, w)*(.45+n*.7);
          c = mix(c, vec3(1.4), ss(.45, .1, w));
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
          a = ss(vP.y, 0., abs(r-(1.-vP.y)));
        } else if (k<7.5) {
          float n = texture2D(uNoise, vec2(v.y*vP.y+vP.z, floor(uTime*24.)*.137+vP.z)).r-.5;
          float n2 = texture2D(uNoise, vec2(v.y*vP.y*4.+vP.z, floor(uTime*24.)*.31)).g-.5;
          float e = 1.-v.y*v.y;
          float d = abs(v.x-(n*2.4+n2*.8)*e);
          a = ss(.45, 0., d)*.6+ss(.12, .02, d)*1.4;
          c = mix(c, vec3(1.5), ss(.14, .0, d));
        } else if (k<8.5) {
          float w = (1.-abs(v.y))*(v.y>0.?1.:.6);
          a = ss(w, w-.25, abs(v.x));
          c = mix(c, vec3(1.6), ss(.35, 0., abs(v.x)));
          add = .4;
        } else {
          float s = max(0., 1.-abs(v.x)*8.-abs(v.y))+max(0., 1.-abs(v.y)*8.-abs(v.x));
          a = s+pow(max(0., 1.-r), 3.);
        }
        if (k<3.5||k>5.5) a *= vC.a;
        if (k<4.||(k>5.5&&k<10.)) a *= ss(-.05, .35, vY);
        if (a<.004) discard;
        gl_FragColor = vec4(min(c, vec3(5.))*a, clamp(a*(1.-add), 0., 1.));
      }
    `,
});

// GPU particles -------------------------------------------------------------
const PN = 6000;

const partMat = new THREE.ShaderMaterial({
  ...PREMUL,
  uniforms: { uT: { value: 0 } },
  vertexShader:
    SAFE +
    /* glsl */ `
      attribute vec4 a0, a1, a2, a3;
      uniform float uT;
      varying vec4 vC;
      varying vec2 v;
      varying float vA, vK, vY;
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
        if (vK>.5&&vK<1.5) {
          vec2 d = (viewMatrix*vec4(vel, 0.)).xy;
          float l = length(d);
          d = l>.01?d/l:vec2(0., 1.);
          float st = 1.+min(l*.22, 5.);
          off = (vec2(-d.y, d.x)*v.x*.6+d*v.y*st)*s;
        }
        c.xy += off;
        vY = p.y+off.y*.6;
        vC = a2;
        vC.a *= vK>1.5?(1.-f)*ss(0., .12, f):ss(1., .6, f);
        gl_Position = projectionMatrix*c;
      }
    `,
  fragmentShader:
    SAFE +
    /* glsl */ `
      varying vec4 vC;
      varying vec2 v;
      varying float vA, vK, vY;
      void main() {
        float r = length(v);
        float a = vK>1.5?ss(1., .0, r)*.8:ss(1., .35, r);
        a *= vC.a;
        if (vK>1.5) a *= ss(-.1, .7, vY);
        /* soft against the flat floor: exact, and needs no depth pass */ if (a<.004) discard;
        vec3 c = vC.rgb;
        if (vK<1.5&&vA>.9) c = mix(c, vec3(1.3), ss(.5, .0, r)*.6);
        gl_FragColor = vec4(c*a, a*(1.-vA));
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
      uNoise: U.uNoise,
      uP: { value: new THREE.Vector4() },
      uQ: { value: new THREE.Vector4() },
      uC: { value: new THREE.Color() },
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
    // brush-stroke crescent: thick behind the blade, torn into streaks as it ages, one hot cutting edge
    fragmentShader:
      SAFE +
      /* glsl */ `
        uniform vec4 uP, uO;
        uniform vec3 uC;
        uniform sampler2D uNoise;
        varying vec2 v;
        void main() {
          float t = uP.z;
          float head = min(t*2.4, 1.);
          float u = uO.w>0.?v.x:1.-v.x;
          float d = head-u;
          if (d<0.) discard;
          float w = v.y;
          float th = pw(max(sin(3.1416*clamp(u*.94+.04, 0., 1.)), 0.), .55)*(1.-ss(.45, 1., t)*.75);
          float inner = 1.-.86*th;
          float body = ss(inner, inner+.34, w)*ss(1., .965, w);
          if (body<.003) discard;
          float s1 = texture2D(uNoise, vec2(u*.16-t*.12, w*1.7)).r, s2 = texture2D(uNoise, vec2(u*.42+t*.2, w*3.6+.37)).g;
          float brush = s1*.62+s2*.5;
          float age = ss(.0, .8, d)*.42+ss(.3, 1., t)*.62;
          float ink = ss(age-.06, age+.16, brush);
          float edge = ss(.86, .97, w)*(1.-ss(.25, .9, t));
          float lead = ss(.16, .0, d)*(1.-ss(.35, .6, t));
          float a = body*(ink*(.5+.5*brush)+edge*.7)*uP.w;
          vec3 c = mix(uC*(.55+brush*.75), vec3(1.7, 1.6, 1.5), clamp(edge*.85+lead*ink*.6, 0., 1.));
          if (a<.004) discard;
          gl_FragColor = vec4(c*a, clamp(a*.5, 0., 1.));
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

const camUp = new THREE.Vector3();
const camRight = new THREE.Vector3();

export const fx = {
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
  },

  H: () => 0,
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
  ring(x, z, r, c, a = 1, th = 0.12) {
    this.ground.push(x, 0.01, z, 0, r, r, 0, 0, c[0], c[1], c[2], a, 1, th, 0, 0);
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
    this.ground.push(x, 0.03, z, ang, r, r, 0, 0, c[0], c[1], c[2], a, 8, arrow, 0, 0);
  },

  pool(x, z, r, c, a = 1) {
    this.ground.push(x, 0.02, z, 0, r, r, 0, 0, c[0], c[1], c[2], a, 4, 0, 0, 0);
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
    u.uC.value.setRGB(o.c[0] * 1.6, o.c[1] * 1.6, o.c[2] * 1.6);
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
    camRight.setFromMatrixColumn(cam.matrixWorld, 0);
    for (const m of this.slashes) {
      if (m.visible) {
        m.t += dt;
        const u = m.material.uniforms;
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
        this.ring(l.x, l.z, l.r * (0.15 + k * 0.85), l.c, l.a * (1 - f) * 1.6, l.th * (1.2 - f * 0.5));
      }
    }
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
        this.addL(l.x, l.y, l.z, l.c, l.r, l.p * Math.max(0, l.t / l.d));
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
  },

  glyph: () => null,
  booms: new Map(), // colour -> pixel explosion, filled by combat.js
  fit: () => 0.04,
  px: () => false, // replaced by render/pixelfx.js
  // both replaced by render/art.js
  art: () => {},
  show: () => {},
};
