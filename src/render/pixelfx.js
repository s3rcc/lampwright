// Optional pixel-art accents: frames baked from PixelFX (MIT, github.com/patch-gg/pixelfx) drawn as tinted
// billboards in one instanced call.
import * as THREE from 'three';
import { fx, Batch, PREMUL } from './fx.js';
import { TONE } from './tone.js';
import { G } from '../core/state.js';
import { FX, W, H } from './pixelfx-data.js';
import url from '../assets/pixelfx.webp';

// The bake draws the blasts from the game's camera angle (tools/look-down.mjs), so the origin of a frame is the
// middle of the blast on the floor. SPAN: how many pixels from there to its shock ring; fit() sizes the art with
// it to the area it really hits. LIFT: what bursts in the air is drawn round a point this many pixels up.
const SPAN = {
  boom: 54,
  plasma: 84,
  dark: 92,
  snow: 38,
  smite: 64,
  splash: 48,
  poof: 40,
  spark: 28,
  strike: 46,
  shatter: 60,
};
const LIFT = { spark: 18, snow: 14, poof: 9 };

const SLOPE = 0.75; // how fast the floor comes nearer going down the screen: 1 / tan(camera pitch)
const MAX = 48;
const up = new THREE.Vector3();
const right = new THREE.Vector3();

const mat = new THREE.ShaderMaterial({
  ...PREMUL,
  uniforms: { uMap: { value: null } },
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec4 iA, iB, iC, iD;
    varying vec2 vU;
    varying vec4 vC;
    void main() {
      vC = iC;
      vU = iD.xy+vec2(position.x*.5+.5, .5-position.y*.5)*iD.zw;
      vec4 c = viewMatrix*vec4(iA.xyz, 1.);
      c.xy += iB.xy+position.xy*vec2(iA.w, iB.z);
      c.z += iB.w+max(0., -(iB.y+position.y*iB.z))*${SLOPE};
      gl_Position = projectionMatrix*c;
    }
  `,
  // red: brightness, upper half in the effect's colour, lower half smoke. green: coverage. blue: light
  fragmentShader:
    TONE +
    /* glsl */ `
      uniform sampler2D uMap;
      varying vec2 vU;
      varying vec4 vC;
      void main() {
        vec3 t = texture2D(uMap, vU).rgb;
        if (t.g+t.b<.03) discard;
        vec3 h = hue(vC.rgb);
        vec3 c = t.r<.5 ? body(t.r*2.125, vC.rgb) : heat(t.r*2.-1., vC.rgb, shade(h));
        gl_FragColor = vec4((c*t.g+shine(vC.rgb)*t.b*.75)*vC.a, t.g*vC.a);
      }
    `,
});

const CAP = { hit: 2, crit: 2, poof: 4, zap: 4, shatter: 4, dark: 4 };
const used = {}; // starts allowed per 90 ms, so a swing through a crowd stays readable
const live = Array.from({ length: MAX }, () => ({ t: 9, k: null }));
let at = 0;
let batch = null;
let ready = false;
let asked = false;

export const pfx = {
  init(scene) {
    batch = new Batch(MAX * 2, mat, 5.5);
    scene.add(batch.mesh);
    fx.px = (...a) => this.play(...a);
    fx.fit = (n, r) => Math.min(0.09, Math.max(0.024, (r * 1.1) / (SPAN[n] || 46)));
    this.load();
  },

  /** fetched only while the setting is on, so switching the layer off costs nothing */
  load() {
    if (asked || !G.settings.pixelfx) return;
    asked = true;
    new THREE.TextureLoader().load(
      url,
      (t) => {
        t.magFilter = t.minFilter = THREE.NearestFilter;
        t.generateMipmaps = false;
        t.flipY = false;
        mat.uniforms.uMap.value = t;
        ready = true;
      },
      undefined,
      () => {
        asked = false;
      },
    );
  },

  get on() {
    return ready && G.settings.pixelfx;
  },

  /**
   * s: world units per pixel. ang: direction of the hit, mirrors the frame. follow: entity to stick to.
   * Returns whether it played.
   */
  play(name, x, y, z, c, s = 0.042, ang, follow) {
    if (!this.on) {
      this.load();
      return false;
    }
    const k = FX[name];
    if (!k) return false;
    if (CAP[name]) {
      const u = (used[name] ||= { t: -9, n: 0 });
      if (G.time - u.t > 0.09 || G.time < u.t) {
        u.t = G.time;
        u.n = 0;
      }
      if (++u.n > CAP[name]) return false;
    }
    const l = live[(at = (at + 1) % MAX)];
    l.k = k;
    l.sink = LIFT[name] || 0;
    l.t = 0;
    l.x = x;
    l.y = y + fx.H(x, z);
    l.y0 = y;
    l.z = z;
    l.c = c;
    l.s = s;
    l.fw = follow || null;
    l.fl = ang !== undefined && right.x * Math.sin(ang) + right.z * Math.cos(ang) < 0;
    return true;
  },

  update(dt, cam) {
    if (!batch) return;
    up.setFromMatrixColumn(cam.matrixWorld, 1);
    right.setFromMatrixColumn(cam.matrixWorld, 0);
    const a = G.settings.reduced ? 0.6 : 1;
    fx.thin('brief');
    const light = fx.solid('light');
    if (this.on) {
      for (const l of live) {
        if (!l.k) continue;
        const f = l.k.f;
        const i = ((l.t / l.k.d) * f.length) | 0;
        l.t += dt;
        if (i >= f.length) {
          l.k = l.fw = null;
          continue;
        }
        const [u, v, w, h, ox, oy] = f[i];
        if (!w) continue;
        const s = l.s;
        const m = l.fl ? -1 : 1;
        const e = l.fw;
        const last = f.length - i < 4 ? (f.length - i) / 4 : 1;
        // above the floor line the art stands up; below it, it lies along the floor. Two halves, so what
        // stands in front of a blast stays in front
        const X = e ? e.x : l.x;
        const Y = e ? l.y0 + (e.vy || 0) : l.y;
        const Z = e ? e.z : l.z;
        // its light on the floor
        const R = Math.min(6, 0.8 + w * s * 0.75);
        const c = l.c;
        const glow = (0.3 * a * (f.length - i)) / f.length;
        if (light) fx.ground.push(X, 0.02, Z, 0, R, R, 0, 0, c[0], c[1], c[2], glow, 4, 0, 0, 0);
        const top = (oy - l.sink) * s;
        const bot = top - h * s;
        const half = (a1, b1) => {
          const hh = (a1 - b1) / 2;
          const v0 = v + (top - a1) / s;
          const dv = (a1 - b1) / s;
          batch.push(
            X,
            Y,
            Z,
            (w * s) / 2,
            (w / 2 - ox) * s * m,
            (a1 + b1) / 2,
            hh,
            1.1,
            l.c[0],
            l.c[1],
            l.c[2],
            a * last,
            l.fl ? (u + w) / W : u / W,
            v0 / H,
            l.fl ? -w / W : w / W,
            dv / H,
          );
        };
        if (top > 0 && bot < 0) {
          half(top, 0);
          half(0, bot);
        } else {
          half(top, bot);
        }
      }
    }
    fx.thin();
    batch.flush();
  },

  clear() {
    for (const l of live) l.k = l.fw = null;
  },
};
