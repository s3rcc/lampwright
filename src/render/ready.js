// The shader programs a start on the isle does not need, but a run does. Building one takes a tenth of a second or more,
// and the first boss needs three at once. So they are made behind the title screen. They stay: neither a place nor a
// body gives its materials back.
//
// It only helps if the stand-ins here carry the same data as the real models, by name, size and type: three.js builds
// another program without a normal, and Windows finishes a program anew for every layout of data. If a layout changes,
// tests/hitch.mjs shows it: the first frame of the first boss takes long again.
import * as THREE from 'three';
import { charMaterials, floorMaterial } from './materials.js';
import { R } from './renderer.js';

const FLOOR = { position: 3, edge: 2 }; // world/arena.js
const SPLIT_FLOOR = { ...FLOOR, zone: 4 };
const BOSS = { position: 3, normal: 3, snormal: 3, vcol: 3, aux: 2, si: 4, sw: 4 }; // render/sculpt.js
const WHOLE = new Set(['si']); // small whole numbers

/** one triangle of no size */
function stand(layout, material) {
  const g = new THREE.BufferGeometry();
  for (const [name, n] of Object.entries(layout)) {
    const data = WHOLE.has(name) ? Uint8Array : Float32Array;
    g.setAttribute(name, new THREE.BufferAttribute(new data(3 * n), n));
  }
  const m = new THREE.Mesh(g, material);
  m.frustumCulled = false;
  return m;
}

const REST = 250; // ms between two of them, so that the title screen never stands still for long
const rest = () => new Promise((r) => setTimeout(r, REST));
const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

/** settles when all are ready. The driver builds them on its own time where it can. Then each is used once, one at a
 *  time, because some drivers finish the work only at the first use; the frame that follows paints over it */
export async function readyPrograms() {
  const boss = charMaterials(true, 0.035, true);
  const all = [
    stand(FLOOR, floorMaterial(null, null)),
    stand(SPLIT_FLOOR, floorMaterial(null, null, 'zones')),
    stand(SPLIT_FLOOR, floorMaterial(null, null, 'under')),
    ...[boss.main, boss.out, boss.shadow].map((m) => stand(BOSS, m)),
  ];
  const scene = new THREE.Scene().add(...all);
  await R.r.compileAsync(scene, R.cam);
  for (const m of all) {
    await rest();
    await nextFrame();
    R.r.setRenderTarget(R.main);
    R.r.render(new THREE.Scene().add(m), R.cam);
  }
  for (const m of all) m.geometry.dispose();
}
