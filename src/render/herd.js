// Many of one mesh in one call, told anew every frame: whoever draws calls put() while the game runs, update() hands the
// lot to the card. For the waves that are a thing in the room (roller.js, prow.js, choir.js), and what they share: water
// as a sheet pulled along an outline, and solid things that ride in it.
import * as THREE from 'three';

const FL = 16; // numbers for one of them: iA, iB, iC and iD of the shader, four each

export function herd(geo, mat, max) {
  const arr = new Float32Array(max * FL);
  const buf = new THREE.InstancedInterleavedBuffer(arr, FL, 1);
  buf.setUsage(THREE.DynamicDrawUsage);
  ['iA', 'iB', 'iC', 'iD'].forEach((a, i) => geo.setAttribute(a, new THREE.InterleavedBufferAttribute(buf, 4, i * 4)));
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5.1;
  mesh.visible = false;
  let n = 0;
  return {
    mesh,

    /** row: the sixteen numbers. One too many is left out */
    put(row) {
      if (n < max) arr.set(row, n++ * FL);
    },

    update() {
      geo.instanceCount = n;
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
}

/** part numbers of what is not water: the thing, and the dark line round it */
const THING = 5;
const INK = 6;

/**
 * The mesh of a wave. outline: from behind to the front [how far forward, how high, which part of the water], for a wave
 * one high; across: how many strips. g: a Geo that rides in it; o.bone of its pieces is where across the wave they stand,
 * in hundredths of half its width.
 * position: water: -1 to 1 across, forward, up; things: as built. aS: way along the outline or place across, part.
 * aC: colour and glow, aN: which way it faces
 */
export function swell(outline, across, g = null) {
  const pos = [];
  const s = [];
  const col = [];
  const nor = [];
  const ix = [];
  // the things first: the water in front of them has to go over them
  for (const part of g ? [THING, INK] : []) {
    const at = pos.length / 3;
    for (let i = 0; i < g.count; i++) {
      const j = i * 3;
      for (let k = 0; k < 3; k++) pos.push(g.p[j + k] + (part === INK ? g.sn[j + k] * 0.035 : 0));
      nor.push(g.n[j], g.n[j + 1], g.n[j + 2]);
      s.push(g.a[i * 2 + 1] / 100, part);
      if (part === INK) col.push(0.006, 0.006, 0.016, 0);
      else col.push(g.c[j], g.c[j + 1], g.c[j + 2], g.a[i * 2]);
    }
    for (const i of g.i) ix.push(at + i);
  }
  const at = pos.length / 3;
  const N = outline.length;
  for (let i = 0; i <= across; i++) {
    let l = 0;
    outline.forEach(([d, h, k], j) => {
      if (j) l += Math.hypot(d - outline[j - 1][0], h - outline[j - 1][1]);
      pos.push((i / across) * 2 - 1, d, h);
      nor.push(0, 1, 0);
      col.push(0, 0, 0, 0);
      s.push(l, k);
      if (!i || !j) return;
      const q = at + i * N + j;
      ix.push(q - N - 1, q - 1, q, q - N - 1, q, q - N);
    });
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
  geo.setAttribute('aC', new THREE.Float32BufferAttribute(col, 4));
  geo.setAttribute('aN', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(ix);
  return geo;
}

/** for the vertex shader: a thing's colour c in the light, N: which way it faces in the room */
export const LIT = /* glsl */ `
  bool thing() { return aS.y > 4.5; }
  vec3 lit(vec3 c, vec3 N) {
    float d = dot(N, vec3(.35, .8, .48));
    return c*(.5 + .3*step(-.1, d) + .35*step(.55, d));
  }
`;
/** for the fragment shader, first of all in main(): vK.x is the part, vB aC in the light, vC.a how much of it is there.
 *  Not a function: the compiler of Windows gives up on a discard inside one */
export const SOLID = /* glsl */ `
      if (vK.x > 4.5) {
        if (vK.x > 5.5 && gl_FrontFacing) discard;
        gl_FragColor = vec4(vB.rgb*(1. + vB.a*2.)*vC.a, vC.a);
        return;
      }
`;
