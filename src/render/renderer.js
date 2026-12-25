import * as THREE from 'three';
import { U, SAFE } from './materials.js';
import { G } from '../core/state.js';
import { clamp, damp } from '../core/utils.js';
import { fx } from './fx.js';
import { firstScale, pace, restart, sharpest, softest } from './sharpness.js';

/** packed 32-bit HDR: half the bandwidth of RGBA16F, which is what integrated GPUs run out of first */
const HDR = { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type };

/** px: pixels a tier may draw, up to all the screen has. max: the scale it may always have, however large the window */
const TIERS = {
  low: { max: 0.75, px: 1280 * 720, msaa: 0, bloom: 3, dens: 0.5, outline: false },
  medium: { max: 1, px: 2560 * 1440, msaa: 0, bloom: 4, dens: 0.8, outline: true },
  high: { max: 1.5, px: 3840 * 2160, msaa: 4, bloom: 5, dens: 1, outline: true },
};

/** the pixels this device managed, for each tier. Not in the save: that one travels to the player's other devices */
const KNOWN = 'lampwright.pixels';

const known = () => {
  try {
    return JSON.parse(localStorage.getItem(KNOWN)) || {};
  } catch {
    return {};
  }
};

const fsVert = /* glsl */ `
  varying vec2 v;
  void main() {
    v = position.xy*.5+.5;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`;

/** nothing closer to the camera than this is drawn, in metres */
const NEAR = 6;

const pass = (frag, uniforms, opt = {}) =>
  new THREE.ShaderMaterial({
    vertexShader: fsVert,
    fragmentShader: SAFE + 'varying vec2 v;\n' + frag,
    uniforms,
    depthTest: false,
    depthWrite: false,
    ...opt,
  });

export const R = {
  tier: 'high',
  scale: 1,
  ceil: 9,
  most: 9,
  least: 0,
  fps: 60,
  ms: 16,
  focus: new THREE.Vector3(),
  zoom: 1,
  zoomT: 1,
  hurt: 0,
  chroma: 0,
  fade: 0,
  fadeT: 0,
  fadeRate: 3,
  sat: 1,
  satT: 1,
  gloom: 0,
  blur: 0,
  dizzy: 0,

  init(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: false,
    }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    r.autoClear = false;
    r.info.autoReset = false;
    r.sortObjects = true;
    this.scene = new THREE.Scene();
    this.scene.matrixWorldAutoUpdate = true;
    this.cam = new THREE.PerspectiveCamera(30, 1, NEAR, 190);
    this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.tri = new THREE.Mesh(tri);
    this.tri.frustumCulled = false;
    this.fs = new THREE.Scene();
    this.fs.add(this.tri);
    this.mDown = pass(
      `
        uniform sampler2D t;
        uniform vec2 px;
        uniform float th;
        void main() {
          vec3 c = texture2D(t, v+px*vec2(-.5, -.5)).rgb
            +texture2D(t, v+px*vec2(.5, -.5)).rgb
            +texture2D(t, v+px*vec2(-.5, .5)).rgb
            +texture2D(t, v+px*vec2(.5, .5)).rgb;
          c *= .25;
          if (th>0.) {
            c = min(c, vec3(5.));
            float l = max(c.r, max(c.g, c.b));
            c *= ss(th, th+.55, l);
          }
          gl_FragColor = vec4(c, 1.);
        }
      `,
      { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } },
    );
    this.mUp = pass(
      `
        uniform sampler2D t;
        uniform vec2 px;
        void main() {
          vec3 c = texture2D(t, v).rgb*2.;
          c += texture2D(t, v+px*vec2(-1., -1.)).rgb
            +texture2D(t, v+px*vec2(1., -1.)).rgb
            +texture2D(t, v+px*vec2(-1., 1.)).rgb
            +texture2D(t, v+px*vec2(1., 1.)).rgb;
          gl_FragColor = vec4(c/6., 1.);
        }
      `,
      { t: { value: null }, px: { value: new THREE.Vector2() } },
      {
        transparent: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
      },
    );
    // RARE: blur, dizziness, shockwaves, impact flashes. Drivers work out both sides of an "if" that reads a texture, so
    // a frame without any of them is drawn by a program that does not have them (mCalm)
    this.mOut = pass(
      /* glsl */ `
        uniform sampler2D t, b, h;
        uniform float uTime, uHurt, uChroma, uFade, uSat, uAsp;
        uniform vec3 uLift;
        uniform vec2 px;
        vec3 S(vec2 u) {
          return texture2D(t, u).rgb;
        }
        uniform vec4 uSW;
        uniform vec2 uImp;
        uniform vec4 uAff;
        uniform float uGl;
        vec3 aces(vec3 x) {
          return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.);
        }
        void main() {
          vec2 d = v-.5;
          vec3 c;
          vec2 v0 = v;
          vec2 v = v0;
          float fr = 0.;
        #ifdef RARE
          if (uSW.w>.001) {
            vec2 q = (v-uSW.xy)*vec2(uAsp, 1.);
            float r = length(q);
            float w = (r-uSW.z*.75)/.06;
            fr = exp(-w*w)*uSW.w*(1.-uSW.z);
            v -= q/max(r, 1e-3)*fr*.035;
          }
          float dw = uAff.y;
          if (dw>.001) v += dw*vec2(sin(v.y*9.+uTime*2.1), cos(v.x*8.+uTime*1.7))*.0075;
          float far = ss(.13, .42, length((v0-uAff.zw)*vec2(uAsp, 1.)))*uAff.x;
          if (far>.004) {
            vec2 q = px*8.;
            vec3 z = min(texture2D(h, v).rgb, 2.5)*.2;
            for (int i = 0; i<8; i++) {
              float a = float(i)*.7854;
              z += texture2D(h, v+vec2(cos(a), sin(a))*q*(i%2==0?1.:1.9)).rgb*.1;
            }
            z = min(z, 2.);
            z = mix(z, vec3(dot(z, vec3(.3, .59, .11)))*vec3(1.08, .94, 1.12), .25);
            c = mix(S(v), z, min(1., far*1.6));
          } else if (dw>.02) {
            vec2 o = vec2(.0085*sin(uTime*1.3), .005*cos(uTime*1.9))*dw;
            c = S(v)*.6+S(v+o)*.4;
          } else if (uChroma>.001) {
            vec2 o = d*uChroma*.03;
            c = vec3(S(v+o).r, S(v).g, S(v-o).b);
          } else
        #endif
          {
            c = S(v);
        #ifdef FXAA
            vec3 W = vec3(.3, .6, .1);
            float m = dot(c, W);
            float n = dot(min(S(v+px*vec2(0., -1.)), 4.), W);
            float s = dot(min(S(v+px*vec2(0., 1.)), 4.), W);
            float e = dot(min(S(v+px*vec2(1., 0.)), 4.), W);
            float w = dot(min(S(v+px*vec2(-1., 0.)), 4.), W);
            float hi = max(m, max(max(n, s), max(e, w))), lo = min(m, min(min(n, s), min(e, w)));
            if (hi-lo>max(.03, hi*.12)) {
              vec2 g = vec2(-(n-s), (e-w));
              g /= max(length(g), 1e-4);
              c = c*.4+(S(v+g*px*.75)+S(v-g*px*.75))*.3;
            }
        #endif
          }
        #ifdef GLOW
          c += texture2D(b, v).rgb*.36;
        #endif
          c += vec3(.35, .5, .6)*fr*.25;
          c = aces(c*1.08);
          float l = dot(c, vec3(.3, .59, .11));
          c = mix(vec3(l), c, uSat*1.12);
          c = mix(c, c+uLift*(1.-l)*.35, .6);
        #ifdef RARE
          if (uImp.x>.001) {
            float an = atan(d.y, d.x)-uImp.y;
            float ray = step(.62, texture2D(t, vec2(.5)).r*0.+fract(sin(floor(an*22.))*43758.5));
            float g = dot(c, vec3(.3, .59, .11));
            vec3 ink = mix(vec3(.02, .01, .04), vec3(1., .95, .82), ss(.44, .6, g));
            ink = mix(ink, vec3(1., .8, .45), ray*ss(.3, .75, length(d))*.35);
            c = mix(c, ink, uImp.x*.7);
          }
          if (uGl>.001) c *= 1.-uGl*.72*ss(.2, .52, length((v0-uAff.zw)*vec2(uAsp, 1.)));
        #endif
          float vg = length(d*vec2(1., .92));
          c *= 1.-ss(.38, .85, vg)*.72;
          c = mix(c, vec3(.55, .0, .03), ss(.25, .75, vg)*uHurt);
          float cr = length(d*vec2(uAsp, 1.));
          float iris = uFade<=0.?1.:ss(0., .08, (1.-uFade)*1.15-cr);
          c *= iris;
          c = pow(max(c, 0.), vec3(1./2.2));
          c += (fract(sin(dot(v*999.+fract(uTime), vec2(12.9898, 78.233)))*43758.5)-.5)*.018;
          gl_FragColor = vec4(c, 1.);
        }
      `,
      {
        t: { value: null },
        b: { value: null },
        h: { value: null },
        uTime: U.uTime,
        uHurt: { value: 0 },
        uChroma: { value: 0 },
        uFade: { value: 0 },
        uSat: { value: 1 },
        uSW: { value: new THREE.Vector4() },
        uImp: { value: new THREE.Vector2() },
        uAff: { value: new THREE.Vector4() },
        uGl: { value: 0 },
        uAsp: { value: 1 },
        uLift: { value: new THREE.Color(0, 0, 0) },
        px: { value: new THREE.Vector2() },
      },
    );
    this.mCalm = this.mOut.clone();
    this.mCalm.uniforms = this.mOut.uniforms;
    this.ray = new THREE.Raycaster();
    this.v2 = new THREE.Vector2();
    this.v3 = new THREE.Vector3();
    this.setTier(G.settings.quality);
    addEventListener('resize', () => this.resize());
    this.watch(canvas);
    this.off = new THREE.Vector3(0, 0, 0);
  },

  setTier(q) {
    this.auto = q === 'auto';
    this.tier = this.auto ? (this.guess ||= this.guessTier()) : q;
    const t = (this.t = TIERS[this.tier]);
    fx.density = t.dens;
    this.scale = 0;
    restart(this);
    this.resize();
    this.programs();
    this.onTier?.(t);
  },

  /** both programs of the last pass, made now, so that the first blast of a fight does not wait for one */
  programs() {
    this.glow = fx.solid('light') > 0;
    const defines = { ...(!this.t.msaa && { FXAA: 1 }), ...(this.glow && { GLOW: 1 }) };
    this.mOut.defines = { ...defines, RARE: 1 };
    this.mCalm.defines = defines;
    for (const m of [this.mOut, this.mCalm]) {
      m.needsUpdate = true;
      this.tri.material = m;
      this.r.compile(this.fs, this.fsCam);
    }
  },

  guessTier() {
    try {
      const gl = this.r.getContext();
      const x = gl.getExtension('WEBGL_debug_renderer_info');
      const n = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
      return /Intel|SwiftShader|Mali|Adreno|Basic Render/i.test(n) ? 'medium' : 'high';
    } catch {
      return 'medium';
    }
  },

  /** the canvas in the screen's own pixels: a CSS size times devicePixelRatio can be one off, which blurs it all */
  watch(canvas) {
    try {
      new ResizeObserver(([e]) => {
        const b = e.devicePixelContentBoxSize[0];
        this.real = [b.inlineSize, b.blockSize];
        this.stale = true;
      }).observe(canvas, { box: 'device-pixel-content-box' });
    } catch {
      /* an older Safari: the product has to do */
    }
  },

  /** also when only devicePixelRatio changed: another screen, or the page zoomed */
  resize() {
    const w = innerWidth;
    const h = innerHeight;
    const dpr = devicePixelRatio;
    const full = this.scale >= this.most;
    const px = this.scale ** 2 * this.w * this.h;
    this.stale = false;
    this.w = w;
    this.h = h;
    this.most = sharpest(this.t, w, h, dpr);
    this.least = softest(w, h, this.most);
    if (!this.scale) {
      this.scale = firstScale(this.t, w, h, this.most, this.guessTier() === 'medium', known()[this.tier]);
    } else {
      this.scale = full ? this.most : clamp(Math.sqrt(px / (w * h)), this.least, this.most);
    }
    this.ceil = this.most;
    const [W, H] = [w * dpr, h * dpr].map((v, i) => (Math.abs(this.real?.[i] - v) < 3 ? this.real[i] : v));
    this.r.setPixelRatio(1);
    this.r.setSize(Math.round((W * this.most) / dpr), Math.round((H * this.most) / dpr), false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.targets();
  },

  targets() {
    const c = this.r.domElement;
    const W = Math.max(320, Math.round((c.width * this.scale) / this.most));
    const H = Math.max(180, Math.round((c.height * this.scale) / this.most));
    if (this.main && this.main.width === W && this.main.height === H && this.main.samples === this.t.msaa) {
      return;
    }
    this.main?.dispose();
    this.mips?.forEach((m) => m.dispose());
    this.main = new THREE.WebGLRenderTarget(W, H, {
      ...HDR,
      samples: this.t.msaa,
      stencilBuffer: true,
      depthBuffer: true,
    });
    this.mips = [];
    let w = W;
    let h = H;
    for (let i = 0; i < this.t.bloom; i++) {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      this.mips.push(new THREE.WebGLRenderTarget(w, h, { ...HDR, depthBuffer: false }));
    }
  },

  /** adaptive resolution (sharpness.js), remembered for the next visit */
  adapt(ms) {
    const changed = pace(this, ms);
    this.fps = 1000 / this.ms;
    if (!changed) return;
    this.targets();
    const all = known();
    if (this.scale < this.most) all[this.tier] = Math.round(this.scale ** 2 * this.w * this.h);
    else delete all[this.tier];
    try {
      localStorage.setItem(KNOWN, JSON.stringify(all));
    } catch {
      /* it is found out again next time */
    }
  },

  camera(dt, snap) {
    const p = G.player;
    const f = this.focus;
    const a = G.arena;
    let tx = 0;
    let tz = 0;
    if (p) {
      tx = p.x + Math.sin(p.aim) * 1.3 * (p.camLead ?? 1);
      tz = p.z + Math.cos(p.aim) * 1.3 * (p.camLead ?? 1);
    }
    // frame the fight: lean toward bosses, slightly toward the pack
    if (p && !p.dead && G.enemies.length && G.mode === 'run') {
      let ex = 0;
      let ez = 0;
      let n = 0;
      for (const e of G.enemies) {
        if (!e.dead && (!G.bosses || e.boss || e.mini)) {
          const d = Math.hypot(e.x - p.x, e.z - p.z);
          if (d < 17) {
            ex += e.x;
            ez += e.z;
            n++;
          }
        }
      }
      if (n) {
        const k = G.bosses ? 0.36 : 0.16;
        let ox = (ex / n - p.x) * k;
        let oz = (ez / n - p.z) * k;
        const l = Math.hypot(ox, oz);
        const m = G.bosses ? 4.6 : 1.8;
        if (l > m) {
          ox *= m / l;
          oz *= m / l;
        }
        tx += ox;
        tz += oz;
      }
    }
    if (G.camTarget) {
      tx = tx * (1 - G.camTarget.w) + G.camTarget.x * G.camTarget.w;
      tz = tz * (1 - G.camTarget.w) + G.camTarget.z * G.camTarget.w;
    }
    if (a) {
      const l = Math.hypot(tx - a.cx, tz - a.cz);
      const m = a.camR;
      if (l > m) {
        tx = a.cx + ((tx - a.cx) * m) / l;
        tz = a.cz + ((tz - a.cz) * m) / l;
      }
    }
    // boss framing: hold the hero low and the boss's head high; widen until both fit, and never lose the hero
    const bf = G.bosses && !G.cutscene && G.mode === 'run' && p;
    const bv = bf ? G.bosses[0].def.view || { zoom: 1.12, pitch: 0.86 } : null;
    let fit = bv?.zoom || 1;
    if (bf) {
      const pt = bv.pitch;
      const S = Math.sin(pt);
      const K = Math.cos(pt);
      const up = (x, z) => -(x + z) * 0.7071 * S;
      const vh = up(p.x, p.z);
      let vb = -99;
      for (const e of G.bosses) {
        if (!e.dead && (e.hop || 0) < 7 && (e.hop || 0) > -4) {
          vb = Math.max(vb, up(e.x, e.z) + ((e.top ?? e.def.top ?? e.def.h) - (e.sink || 0) + (e.hop || 0)) * K);
        }
      }
      if (vb > -99) {
        fit = Math.min(1.5, Math.max(fit, (vb - vh + 4.6) / 14.4));
        const q0 = 7.65 * fit - 4.1;
        const far = (q0 / (S + (q0 * K) / (28.6 * fit))) * S;
        const c = Math.min(Math.max(up(tx, tz), (vb + 1 + vh - 2.9) / 2), vh + far);
        const q = (c - up(tx, tz)) / S;
        tx -= q * 0.7071;
        tz -= q * 0.7071;
      }
    }
    const ty = (p?.gy || 0) * 0.8;
    if (snap) {
      f.set(tx, ty, tz);
    } else {
      f.x = damp(f.x, tx, 5, dt);
      f.z = damp(f.z, tz, 5, dt);
      f.y = damp(f.y, ty, 3.5, dt);
    }
    this.zoom = snap ? this.zoomT : damp(this.zoom, this.zoomT * fit, 2.4, dt);
    this.tilt = snap ? 0.92 : damp(this.tilt ?? 0.92, bv?.pitch || 0.92, 2, dt);
    // cinematic shot: {x,y,z look-at, d distance, pitch, yaw, w weight}; everything blends from the play camera
    let D = 28.6 * this.zoom * (this.cam.aspect < 0.8 ? 1.42 : this.cam.aspect < 1.3 ? 1.25 : 1);
    let pitch = this.tilt;
    let yaw = Math.PI / 4;
    let lx = f.x;
    let ly = f.y;
    let lz = f.z;
    const S = G.shot;
    if (S && S.w > 0.001) {
      const w = S.w * S.w * (3 - 2 * S.w);
      const mix = (a, b) => a + (b - a) * w;
      D = mix(D, S.d * (this.cam.aspect < 1.3 ? 1.5 : 1));
      pitch = mix(pitch, S.pitch);
      yaw = mix(yaw, S.yaw);
      lx = mix(lx, S.x);
      ly = mix(ly, S.y);
      lz = mix(lz, S.z);
    }
    const hx = Math.cos(pitch) * D * Math.sin(yaw);
    const hz = Math.cos(pitch) * D * Math.cos(yaw);
    const kk = G.settings.reduced ? 0 : G.settings.shake;
    const ox = fx.shakeAt(1) + fx.kx * kk;
    const oy = fx.shakeAt(2);
    const oz = fx.shakeAt(4) + fx.kz * kk;
    this.cam.position.set(lx + hx + ox, ly + Math.sin(pitch) * D + oy, lz + hz + oz);
    this.cam.lookAt(lx + ox, ly + 0.6 + oy, lz + oz);
    this.cam.rotateZ(fx.shakeAt(3));
    const fv = 30 + fx.fov;
    // a scene stands closer to the heroes than the game ever does, and must not cut into them
    const near = G.cine?.whole ? Math.min(NEAR, Math.max(1.2, D * 0.33)) : NEAR;
    if (Math.abs(this.cam.fov - fv) > 0.001 || this.cam.near !== near) {
      this.cam.fov = fv;
      this.cam.near = near;
      this.cam.updateProjectionMatrix();
    }
    this.cam.updateMatrixWorld();
  },

  /** screen -> ground point */
  pickGround(sx, sy, y = 0.9) {
    this.v2.set((sx / this.w) * 2 - 1, -(sy / this.h) * 2 + 1);
    this.ray.setFromCamera(this.v2, this.cam);
    const o = this.ray.ray.origin;
    const d = this.ray.ray.direction;
    const a = G.arena;
    let h = a?.top || 0;
    let t = (y + h - o.y) / d.y;
    while (h > 0 && a.hAt(o.x + d.x * t, o.z + d.z * t) < h - 0.08) {
      h = Math.max(0, h - 0.12);
      t = (y + h - o.y) / d.y;
    }
    return this.v3.set(o.x + d.x * t, y, o.z + d.z * t);
  },

  toScreen(x, y, z) {
    const p = this.v3.set(x, y, z).project(this.cam);
    return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h };
  },

  fsPass(m, target) {
    this.tri.material = m;
    this.r.setRenderTarget(target);
    this.r.render(this.fs, this.fsCam);
  },

  render(dt) {
    const r = this.r;
    if (this.stale) this.resize();
    r.info.reset();
    fx.impact = Math.max(0, fx.impact - dt / 0.07);
    this.hurt = Math.max(0, this.hurt - dt * 1.6);
    this.chroma = Math.max(0, this.chroma - dt * 3);
    this.fade += clamp(this.fadeT - this.fade, -dt * this.fadeRate, dt * this.fadeRate);
    this.sat = damp(this.sat, this.satT, 6, dt);
    r.setRenderTarget(this.main);
    r.setClearColor(U.uFogCol.value, 1);
    r.clear(true, true, true);
    r.render(this.scene, this.cam);
    let src = this.main;
    const mips = this.glow ? this.mips : [];
    mips.forEach((m, i) => {
      this.mDown.uniforms.t.value = src.texture;
      this.mDown.uniforms.px.value.set(1 / src.width, 1 / src.height);
      this.mDown.uniforms.th.value = i ? 0 : 1.05;
      this.fsPass(this.mDown, m);
      src = m;
    });
    for (let i = mips.length - 1; i > 0; i--) {
      this.mUp.uniforms.t.value = this.mips[i].texture;
      this.mUp.uniforms.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height);
      this.fsPass(this.mUp, this.mips[i - 1]);
    }
    if (this.blur > 0.01) {
      this.soft ||= [];
      let a = this.main;
      for (let i = 0; i < 5; i++) {
        const k = Math.min(3, i + 1);
        const w = Math.max(2, this.main.width >> k);
        const h = Math.max(2, this.main.height >> k);
        const o = [1, 1, 1, 2, 3][i];
        if (this.soft[i]?.width !== w || this.soft[i]?.height !== h) {
          this.soft[i]?.dispose();
          this.soft[i] = new THREE.WebGLRenderTarget(w, h, { ...HDR, depthBuffer: false });
        }
        this.mDown.uniforms.t.value = a.texture;
        this.mDown.uniforms.px.value.set(o / a.width, o / a.height);
        this.mDown.uniforms.th.value = 0;
        this.fsPass(this.mDown, this.soft[i]);
        a = this.soft[i];
      }
      this.mOut.uniforms.h.value = a.texture;
    }
    const u = this.mOut.uniforms;
    u.t.value = this.main.texture;
    u.b.value = this.mips[0].texture;
    const lowHp =
      G.player && G.mode === 'run' && !G.cine?.whole && G.player.hp < G.player.maxHp * 0.3
        ? 0.22 + 0.1 * Math.sin(G.real * 5)
        : 0;
    u.uHurt.value = Math.max(this.hurt, lowHp);
    u.uChroma.value = G.settings.reduced ? 0 : this.chroma;
    u.uImp.value.set(fx.impact > 0 ? fx.solid('brief') : 0, fx.impactAng);
    if (fx.swT < fx.swD) {
      const q = this.toScreen(fx.swX, 0.8, fx.swZ);
      u.uSW.value.set(q.x / this.w, 1 - q.y / this.h, fx.swT / fx.swD, fx.swS * fx.solid('brief'));
    } else {
      u.uSW.value.w = 0;
    }
    {
      const p = G.player;
      const q =
        p && (this.blur > 0.01 || this.dizzy > 0.01 || this.gloom > 0.01)
          ? this.toScreen(p.x, (p.gy || 0) + 0.9, p.z)
          : null;
      u.uGl.value = this.gloom;
      u.uAff.value.set(q ? this.blur : 0, q ? this.dizzy : 0, q ? q.x / this.w : 0.5, q ? 1 - q.y / this.h : 0.5);
    }
    u.uFade.value = this.fade;
    u.uSat.value = this.sat;
    u.uAsp.value = this.w / this.h;
    u.px.value.set(1 / this.main.width, 1 / this.main.height);
    const rare =
      u.uSW.value.w + u.uAff.value.x + u.uAff.value.y + u.uChroma.value + u.uImp.value.x + u.uGl.value > 0.001;
    this.fsPass(rare ? this.mOut : this.mCalm, null);
  },
};
