// The violin: worked out from the bones, as the game would place them.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bowed, CROSS, HAIR, STROKE } from '../../src/models/fiddler.js';
import { heroDef } from '../../src/models/player.js';

const BONES = heroDef('ligeia', { id: 'fiddle', c: 0xffffff }).bones;

/** where a point in the frame of a bone lies, seen from her chest */
function place(pose, bone, point) {
  const v = new THREE.Vector3(...point);
  for (let n = bone; n !== 'torso'; n = BONES[n][0]) {
    v.applyEuler(new THREE.Euler(...(pose[n] || [0, 0, 0]), 'YXZ')).add(new THREE.Vector3(...BONES[n].slice(1)));
  }
  return v;
}
const at = (k) => {
  const pose = {};
  bowed({ set: (n, ...v) => (pose[n] = v) }, k);
  return pose;
};
const KS = Array.from({ length: 21 }, (_, i) => i / 10 - 1);

describe('the bow', () => {
  it('lies on the strings through the whole stroke', () => {
    for (const k of KS) {
      const pose = at(k);
      const strings = place(pose, 'wL', [0, CROSS.y, CROSS.z]);
      const along = STROKE[0] + (STROKE[1] - STROKE[0]) * (k * 0.5 + 0.5);
      const hair = place(pose, 'wR', [0, -HAIR, along]);
      expect(hair.distanceTo(strings), `k ${k}`).toBeLessThan(0.06);
    }
  });

  it('is drawn, not waved: the hand moves away from the strings all the time', () => {
    const far = KS.map((k) => place(at(k), 'wR', [0, 0, 0]).distanceTo(place(at(k), 'wL', [0, CROSS.y, CROSS.z])));
    for (let i = 1; i < far.length; i++) expect(far[i]).toBeGreaterThan(far[i - 1]);
  });

  it('never makes an arm jump from one moment to the next', () => {
    for (let i = 1; i < KS.length; i++) {
      const [a, b] = [at(KS[i - 1]), at(KS[i])];
      for (const n of ['armR', 'foreR', 'wR']) a[n].forEach((v, j) => expect(Math.abs(v - b[n][j])).toBeLessThan(0.35));
    }
  });
});

describe('the violin', () => {
  it('stays where it is while the bow moves, under her chin', () => {
    const rest = place(at(0), 'wL', [0, 0, -0.6]);
    for (const k of KS) expect(place(at(k), 'wL', [0, 0, -0.6]).distanceTo(rest)).toBeLessThan(1e-6);
    expect(rest.y).toBeGreaterThan(0.4);
    expect(rest.y).toBeLessThan(0.75);
    expect(Math.hypot(rest.x, rest.z)).toBeLessThan(0.35);
  });
});
