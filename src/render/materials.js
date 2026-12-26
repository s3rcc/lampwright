import * as THREE from 'three';
import { rnd } from '../core/utils.js';

export const NL = 6;
export const NB = 24;
export const NBB = 44; // 1 hero lamp + up to 3 effect lights + 2 area lights

/** Guarded helpers: reversed smoothstep edges and pow(<=0) are undefined in GLSL and one NaN poisons HDR bloom. */
export const SAFE = /* glsl */ `
    float ss(float a, float b, float x) {
      float d = b-a;
      float t = clamp((x-a)/(abs(d)<1e-5?1e-5:d), 0., 1.);
      return t*t*(3.-2.*t);
    }
    float pw(float x, float p) {
      return pow(max(x, 1e-4), p);
    }
  `;

/** Uniform objects shared by reference across every material. */
export const U = {
  uTime: { value: 0 },
  uSunDir: { value: new THREE.Vector3(0.35, 0.85, -0.25).normalize() },
  uSunCol: { value: new THREE.Color(1, 1, 1) },
  uShadeCol: { value: new THREE.Color(0.2, 0.2, 0.3) },
  uSkyCol: { value: new THREE.Color(0.2, 0.3, 0.4) },
  uRimCol: { value: new THREE.Color(0.5, 0.8, 1) },
  uFogCol: { value: new THREE.Color(0.02, 0.05, 0.06) },
  uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -99, 0, 1)) },
  uLC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  uDark: { value: 0 },
  uHero: { value: new THREE.Vector3() },
  uHaven: { value: new THREE.Vector3(0, 0, -99) }, // x, z and radius of a place the dark does not reach
  uNoise: { value: null },
  uTopY: { value: 0 },
};

{
  // tileable value-noise texture (RG = two octaves mixes)
  const S = 256;
  const d = new Uint8Array(S * S * 4);
  const oct = (n) => {
    const g = new Float32Array(n * n).map(rnd);
    return (x, y) => {
      const u = (x / S) * n;
      const v = (y / S) * n;
      const i = u | 0;
      const j = v | 0;
      const f = u - i;
      const h = v - j;
      const a = f * f * (3 - 2 * f);
      const b = h * h * (3 - 2 * h);
      const q = (p, r) => g[((r + n) % n) * n + ((p + n) % n)];
      return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
    };
  };
  const o = [4, 8, 16, 32, 64].map(oct);
  const o2 = [6, 12, 24, 48].map(oct);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      d[i] = 255 * (o[0](x, y) * 0.45 + o[1](x, y) * 0.27 + o[2](x, y) * 0.15 + o[3](x, y) * 0.08 + o[4](x, y) * 0.05);
      d[i + 1] = 255 * (o2[0](x, y) * 0.5 + o2[1](x, y) * 0.25 + o2[2](x, y) * 0.15 + o2[3](x, y) * 0.1);
      d[i + 2] = rnd() * 255;
      d[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  U.uNoise.value = t;
}

const LIGHT =
  SAFE +
  /* glsl */ `
    uniform vec3 uSunDir, uSunCol, uShadeCol, uSkyCol, uRimCol, uFogCol, uHero, uHaven;
    uniform vec4 uLP[${NL}];
    uniform vec3 uLC[${NL}];
    uniform float uTime, uDark;
    vec3 lightAt(vec3 N, vec3 W, float soft) {
      float d = dot(N, uSunDir);
      float l = mix(ss(-.06, .10, d)*.7+ss(.46, .6, d)*.3, clamp(d, 0., 1.), soft);
      vec3 L = mix(uShadeCol, uSunCol, l)+uSkyCol*(N.y*.5+.5)*.35;
      float haven = ss(uHaven.z+.5, uHaven.z-1.3, distance(W.xz, uHaven.xy));
      L *= mix(1., max(haven, ss(8., 2.6, distance(W.xz, uHero.xz))*.88+.015), uDark);
      for (int i = 0; i<${NL}; i++) {
        vec3 v = uLP[i].xyz-W;
        float r = uLP[i].w;
        float q = dot(v, v)/(r*r);
        if (q<1.) {
          float a = 1.-q;
          a *= a;
          L += uLC[i]*a*mix(ss(-.25, .35, dot(N, normalize(v+vec3(1e-5)))), 1., soft*.5);
        }
      }
      return L;
    }
    vec3 fogIt(vec3 c, vec3 W) {
      return mix(c, uFogCol, clamp(ss(-.6, -9., W.y), 0., 1.));
    }
  `;

const shared = (extra = {}) => ({
  uTime: U.uTime,
  uSunDir: U.uSunDir,
  uSunCol: U.uSunCol,
  uShadeCol: U.uShadeCol,
  uSkyCol: U.uSkyCol,
  uRimCol: U.uRimCol,
  uFogCol: U.uFogCol,
  uLP: U.uLP,
  uLC: U.uLC,
  uDark: U.uDark,
  uHero: U.uHero,
  uHaven: U.uHaven,
  uNoise: U.uNoise,
  ...extra,
});

const VPOS =
  SAFE +
  /* glsl */ `
    attribute vec3 snormal;
    attribute vec2 aux;
    attribute vec3 vcol;
    #ifdef SKIN
    #ifdef BOSS
    uniform mat4 uBones[${NBB}];
    attribute vec4 si, sw;
    mat4 M() {
      return uBones[int(si.x+.5)]*sw.x+uBones[int(si.y+.5)]*sw.y+uBones[int(si.z+.5)]*sw.z+uBones[int(si.w+.5)]*sw.w;
    }
    #else
    uniform mat4 uBones[${NB}];
    mat4 M() {
      return uBones[int(aux.y+.5)];
    }
    #endif
    #else
    mat4 M() {
      return modelMatrix*instanceMatrix;
    }
    #endif
  `;

/** Bosses are tall enough to hide the hero, so the part between the camera and the hero opens in a dithered window. */
const SEE = /* glsl */ `
  #ifdef BOSS
  uniform vec4 uSee, uVein;
  #define SEEN \\
    if (uSee.w>0.&&distance(cameraPosition, vW)<uSee.w) { \\
      float sd = distance(gl_FragCoord.xy, uSee.xy)/uSee.z; \\
      vec2 g = mod(floor(gl_FragCoord.xy), 4.); \\
      float th = mod(g.x*5.+g.y*3.+floor(g.x*.5)*2., 8.)/8.; \\
      if (ss(.45, 1., sd)<th+.02) discard; \\
    }
  #else
  #define SEEN
  #endif
`;

/** Creates main / outline / shadow materials. For rigs, uniforms are per character. */
export function charMaterials(skin, outline = 0.035, boss = false) {
  const defines = boss ? { SKIN: 1, BOSS: 1 } : skin ? { SKIN: 1 } : {};
  const own = {
    uFlash: { value: 0 },
    uFlashCol: { value: new THREE.Color(1, 1, 1) },
    uDiss: { value: 0 },
    uTint: { value: new THREE.Color(1, 1, 1) },
    uEdge: { value: new THREE.Color(2.4, 1, 0.3) },
    uOut: { value: outline },
    uOutCol: { value: new THREE.Color(0.012, 0.01, 0.02) },
    uGlow: { value: 1 },
    uSway: { value: 0 },
    uBase: { value: 0 },
  };
  if (skin) own.uBones = { value: new Float32Array((boss ? NBB : NB) * 16) };
  if (boss) {
    own.uSee = { value: new THREE.Vector4(0, 0, 1, 0) };
    own.uVein = { value: new THREE.Vector4(1, 0.4, 0.1, 0) };
  }
  const u = shared(own);
  const main = new THREE.ShaderMaterial({
    defines,
    uniforms: u,
    vertexShader:
      VPOS +
      /* glsl */ `
        varying vec3 vN, vW, vC, vL;
        varying float vG;
        uniform float uTime, uSway;
        void main() {
          mat4 m = M();
          vec4 w = m*vec4(position, 1.);
          if (uSway>0.) {
            float s = uSway*max(position.y, 0.)*.06;
            w.x += sin(uTime*1.3+w.z*.7)*s;
            w.z += cos(uTime*1.1+w.x*.6)*s;
          }
          vW = w.xyz;
          vL = position;
          vN = normalize(mat3(m)*normal+vec3(1e-5));
          vC = vcol;
        #ifdef USE_INSTANCING_COLOR
          vC *= instanceColor;
        #endif
          vG = aux.x;
          gl_Position = projectionMatrix*viewMatrix*w;
        }
      `,
    fragmentShader:
      LIGHT +
      /* glsl */ `
        varying vec3 vN, vW, vC, vL;
        varying float vG;
        uniform float uFlash, uDiss, uGlow;
        uniform vec3 uTint, uFlashCol, uEdge;
        uniform sampler2D uNoise;
        ${SEE}
        void main() {
          SEEN
          float dn = 0.;
          if (uDiss>0.) {
            dn = texture2D(uNoise, vW.xy*.35+vW.z*.2).r;
            if (dn<uDiss*1.05) discard;
          }
          vec3 N = normalize(vN), V = normalize(cameraPosition-vW);
        #ifdef BOSS
          vec2 b1 = texture2D(uNoise, vL.xy*.5+vL.zy*.23).rg, b2 = texture2D(uNoise, vL.xy*.5+vL.zy*.23+vec2(.012, .017)).rg;
          N = normalize(N+(b1.x-b2.x)*vec3(2.6, 1.2, -2.)+(b1.y-b2.y)*vec3(-1.1, 1.8, 1.4)); // pores, bark, pitted metal
        #endif
          vec2 wr = texture2D(uNoise, vL.xy*.42+vL.zy*.27).rg;
          float wear = .74+wr.r*.52;
          wear *= 1.-ss(.56, .7, wr.g)*.22; // brush strokes and grime
          vec3 L = lightAt(N, vW, 0.);
          float rim = 1.-max(dot(N, V), 0.);
          float lit = ss(-.3, .5, dot(N, uSunDir));
          vec3 c = vC*mix(wear, 1., min(vG, 1.))*uTint*L + uRimCol*ss(.55, .8, rim)*(.12+.5*lit)*(1.-uDark*.7)*(.3+vC);
          c += vC*vG*uGlow*2.6;
        #ifdef BOSS
          if (uVein.w>0.) {
            float q = texture2D(uNoise, vL.xy*.21+vL.zy*.13).g;
            float cr = ss(.022, .0, abs(q-.5+(b1.x-.5)*.22));
            c += uVein.rgb*cr*uVein.w*(1.6+.7*sin(uTime*5.+vL.y*2.));
          }
        #endif
          c = mix(c, uFlashCol*1.6, uFlash);
          if (uDiss>0.) c += uEdge*ss(.12, 0., dn-uDiss*1.05);
          gl_FragColor = vec4(min(fogIt(c, vW), vec3(5.)), 1.);
        }
      `,
  });
  const out = new THREE.ShaderMaterial({
    defines,
    uniforms: u,
    side: THREE.BackSide,
    vertexShader:
      VPOS +
      /* glsl */ `
        uniform float uOut, uTime, uSway;
        varying vec3 vW;
        void main() {
          mat4 m = M();
          vec4 w = m*vec4(position, 1.);
          if (uSway>0.) {
            float s = uSway*max(position.y, 0.)*.06;
            w.x += sin(uTime*1.3+w.z*.7)*s;
            w.z += cos(uTime*1.1+w.x*.6)*s;
          }
          w.xyz += normalize(mat3(m)*snormal+vec3(1e-5))*uOut;
          vW = w.xyz;
          gl_Position = projectionMatrix*viewMatrix*w;
        }
      `,
    fragmentShader:
      SAFE +
      /* glsl */ `
        uniform vec3 uOutCol, uFogCol;
        uniform float uDiss;
        uniform sampler2D uNoise;
        varying vec3 vW;
        ${SEE}
        void main() {
          SEEN
          if (uDiss>0. && texture2D(uNoise, vW.xy*.35+vW.z*.2).r<uDiss*1.05) discard;
          gl_FragColor = vec4(mix(uOutCol, uFogCol, ss(-.6, -9., vW.y)), 1.);
        }
      `,
  });
  const shadow = new THREE.ShaderMaterial({
    defines,
    uniforms: u,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    stencilWrite: true,
    stencilFunc: THREE.EqualStencilFunc,
    stencilRef: 1,
    stencilZPass: THREE.IncrementStencilOp,
    vertexShader:
      VPOS +
      /* glsl */ `
        uniform vec3 uSunDir;
        uniform float uBase;
        varying float vD;
        void main() {
          mat4 m = M();
          vec4 w = m*vec4(position, 1.);
        #ifdef SKIN
          float b = uBase;
        #else
          float b = max(m[3].y+aux.y, 0.); // merged scenery keeps the height of its own ground in aux.y
        #endif
          float h = max(w.y-b, 0.);
          w.xz -= uSunDir.xz/uSunDir.y*h;
          w.y = b+.02;
          vD = h;
          gl_Position = projectionMatrix*viewMatrix*w;
        }
      `,
    fragmentShader:
      SAFE +
      /* glsl */ `
        uniform float uDiss, uDark;
        varying float vD;
        void main() {
          gl_FragColor = vec4(.0, .004, .015, .55*(1.-uDiss)*(1.-uDark*.8)*ss(12., 3., vD));
        }
      `,
  });
  return { main, out, shadow, u };
}

/** own: '' for bare ground, 'zones' for tinted patches, 'under' for torchlight and water in the colours of its corners */
export function floorMaterial(map, ornament, own = '') {
  return new THREE.ShaderMaterial({
    defines: own ? { OWN: 1, [own.toUpperCase()]: 1 } : {},
    uniforms: shared({
      uMap: { value: map },
      uOrn: { value: ornament },
      uOrnCol: { value: new THREE.Color(0.3, 1, 0.8) },
      uOrnPos: { value: new THREE.Vector4(0, 0, 5, 1) },
      uTone: { value: new THREE.Color(1, 1, 1) },
      uWet: { value: 0 },
      uSplit: { value: new THREE.Vector4(0, 0, 0, 0) }, // cracks round the rim: their light, and how many
      uFlood: { value: 0 }, // water that has come in from the rim, 0 to 1
    }),
    side: THREE.DoubleSide,
    stencilWrite: true,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilRef: 1,
    stencilZPass: THREE.ReplaceStencilOp,
    vertexShader: /* glsl */ `
      attribute vec2 edge;
      varying vec3 vW;
      varying vec2 vE;
      #ifdef OWN
      attribute vec4 zone;
      varying vec4 vZ;
      #endif
      void main() {
      #ifdef OWN
        vZ = zone;
      #endif
        vW = position;
        vE = edge;
        gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.);
      }
    `,
    fragmentShader:
      LIGHT +
      /* glsl */ `
        varying vec3 vW;
        varying vec2 vE;
        uniform sampler2D uMap, uOrn, uNoise;
        #ifdef OWN
        varying vec4 vZ;
        #endif
        uniform vec3 uOrnCol, uTone;
        uniform vec4 uOrnPos;
        uniform float uWet, uFlood;
        uniform vec4 uSplit;
        void main() {
          vec2 uv = vW.xz*.11;
          float sea = 0.;
          if (uFlood>0.) {
            vec2 s1 = texture2D(uNoise, vW.xz*.05+uTime*.012).rg;
            sea = ss(0., 1.6, uFlood*20.-vE.x-2.+s1.x*2.);
            // the ground is seen through water that moves
            uv += (s1-.5)*.035*sea;
          }
        #ifdef UNDER
          if (vZ.a>0.) {
            vec2 s2 = texture2D(uNoise, vW.xz*.05+uTime*vec2(.01, .014)).rg;
            sea = max(sea, ss(.1, .75, vZ.a+(s2.x-.5)*.35));
            uv += (s2-.5)*.035*sea;
          }
        #endif
          vec4 t = texture2D(uMap, uv);
          float h2 = texture2D(uMap, uv+vec2(.0035, -.0025)).a;
          float bump = clamp((t.a-h2)*2.2, -.6, .6);
          float n = texture2D(uNoise, vW.xz*.021).r, n2 = texture2D(uNoise, vW.xz*.06+.4).g;
          vec3 a = t.rgb*uTone*(.55+n*.95)*(1.+bump);
          a = mix(a, a*vec3(.55, .75, .8), ss(.5, .7, n2)*.6);
        #ifdef ZONES
          if (vZ.a<-.05) {
            float sf = ss(.3, .7, -vZ.a+(n2-.5)*.7)*(1.-ss(.60, .68, texture2D(uNoise, vW.xz*.034+.61).g));
            // soft ground: turf or sand has grown over the slabs
            float b1 = texture2D(uNoise, vW.xz*vec2(.62, .31)).r;
            float b2 = texture2D(uNoise, vW.xz*vec2(.27, .71)+.3).g;
            vec3 q0 = clamp((vZ.rgb-(1.+vZ.a)*.9)/max(-vZ.a, .3), vec3(.03), vec3(.6)), g = q0*(.2+.42*n+.32*n2)*(.7+1.1*b1*b2);
            a = mix(a*min(vec3(1.), vZ.rgb+.35), g, sf);
            bump *= 1.-sf;
          } else a *= vZ.rgb;
        #endif
          a *= mix(.35, 1., ss(0., 2.4, vE.x))*(1.+vE.y*.16);
          float tr = ss(.13, .05, abs(vE.x-1.02))*ss(.25, .5, n+n2*.4);
        #ifdef UNDER
          a *= 1.-.6*ss(.0, .12, vZ.a)*ss(.34, .2, vZ.a); // the kerb of the water
        #else
          a = mix(a, a*.42, tr); // carved border
        #endif
          vec3 L = lightAt(normalize(vec3(bump*.5, 1., -bump*.4)), vW, 1.);
        #ifdef UNDER
          L += vZ.rgb*(.95+.12*sin(uTime*6.3+vW.x)*sin(uTime*2.7+vW.z));
        #endif
          vec3 c = a*L;
        #ifndef UNDER
          c += uOrnCol*ss(.05, .0, abs(vE.x-1.02))*.10*(.4+n);
        #endif
          vec2 o = (vW.xz-uOrnPos.xy)/uOrnPos.z;
          if (max(abs(o.x), abs(o.y))<1.) {
            float m = texture2D(uOrn, o*.5+.5).r;
            float pulse = .55+.45*sin(uTime*1.2-length(o)*5.);
            c = mix(c, c*.45, m*.7);
            c += uOrnCol*m*(.12+.35*pulse)*uOrnPos.w*(.5+n);
          }
        #ifdef ZONES
          if (vZ.a>.01) {
            float q = texture2D(uNoise, vW.xz*.045+.13).g+(n2-.5)*.22, k2 = ss(.03, .0, abs(q-.52)), w2 = ss(.11, .0, abs(q-.52));
            float on = ss(.42, .62, texture2D(uNoise, vW.xz*.017+.7).r+vZ.a*.16);
            k2 *= on*(1.-t.a*.5);
            c = mix(c, c*.35, w2*on*vZ.a);
            c += vec3(1.9, .42, .07)*k2*vZ.a*(.75+.35*sin(uTime*1.4+q*40.));
            c += vec3(.5, .07, .01)*w2*on*vZ.a*.5;
          } // the ground is split and something burns below
        #endif
          if (uWet>0. && sea<1.) {
            float w = ss(.46, .60, n2+n*.15);
            float r = texture2D(uNoise, vW.xz*.16+vec2(uTime*.02, -uTime*.015)).r
              +texture2D(uNoise, vW.xz*.13-vec2(uTime*.017, uTime*.011)).g;
            float s = 1.-ss(0., .07, abs(r-1.04));
            s *= s;
            c = mix(c, c*.5+uSkyCol*.1+L*s*vec3(.03, .055, .055), w*uWet);
          }
          if (uSplit.a>0.) {
            float q = texture2D(uNoise, vW.xz*.045+.13).g+(n2-.5)*.22, far = abs(q-.52);
            float on = uSplit.a*ss(6.5, 1.5, vE.x+n*3.)*(1.-t.a*.4); // the middle stays plain: that is where one fights
            c = mix(c, c*.3, ss(.10, .0, far)*on);
            c += uSplit.rgb*ss(.022, .0, far)*on*(.75+.35*sin(uTime*1.4+q*40.));
            c += uSplit.rgb*ss(.10, .0, far)*on*.16;
          }
          if (sea>0.) {
            vec2 p = vW.xz*.085;
            float r = texture2D(uNoise, p+vec2(uTime*.016, -uTime*.011)).r+texture2D(uNoise, p*1.7-vec2(uTime*.013, uTime*.017)).g;
            float s = 1.-ss(.0, .05, abs(r-1.03));
            float d = distance(vW.xz, uHero.xz);
            float ring = ss(.55, 1., sin(d*5.-uTime*6.))*ss(3.2, .6, d); // round whoever wades in it
            vec3 w = c*vec3(.34, .56, .72)+uSkyCol*.16+L*(s*s*vec3(.05, .13, .17)+ring*vec3(.03, .08, .1));
          #ifdef UNDER
            // no sky to mirror: black, but for what the lamps give it
            w = c*vec3(.14, .24, .32)+L*(s*s*vec3(.02, .04, .05)+ring*vec3(.03, .07, .08));
          #endif
            c = mix(c, w, sea);
          }
          gl_FragColor = vec4(c, 1.);
        }
      `,
  });
}

export function abyssMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: shared({ uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } }),
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vW;
      varying vec2 vL;
      varying float vD;
      void main() {
        vec4 w = modelMatrix*vec4(position, 1.);
        vW = w.xyz;
        vL = uv-.5;
        vec4 v = viewMatrix*w;
        vD = -v.z;
        gl_Position = projectionMatrix*v;
      }
    `,
    fragmentShader:
      SAFE +
      /* glsl */ `
        varying vec3 vW;
        varying vec2 vL;
        varying float vD;
        uniform float uTime, uDark;
        uniform vec3 uA, uB, uFogCol;
        uniform sampler2D uNoise;
        void main() {
          vec2 p = vW.xz*.012;
          float a = texture2D(uNoise, p+vec2(uTime*.004, uTime*.002)).r;
          float b = texture2D(uNoise, p*2.3-vec2(uTime*.006, -uTime*.003)+a*.25).g;
          float v = ss(.35, .75, a*.6+b*.5);
          float c = ss(.02, .0, abs(b-.5+(a-.5)*.3))*.35;
          float far = ss(1., .45, length(vL)*2.)*ss(182., 96., vD);
          gl_FragColor = vec4(mix(uFogCol, (mix(uA, uB, v)+uB*c)*(1.-uDark*.9), far), 1.);
        }
      `,
  });
}
