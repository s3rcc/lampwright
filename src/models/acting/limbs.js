// Arms and legs that reach for something: given where a hand or a foot has to be, how shoulder and elbow, hip and knee
// have to turn. The answer is in the angles a rig takes ('YXZ'), so friends are sent it like any other pose.
import * as THREE from 'three';
import { clamp, TAU } from '../../core/utils.js';

const PI = Math.PI;
const dir = new THREE.Vector3();
const side = new THREE.Vector3();
const bone = new THREE.Vector3();
const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();
const M = new THREE.Matrix4();
const E = new THREE.Euler();
const REACH = 0.992; // of the whole length: a limb pulled quite straight snaps

/**
 * goal: where the end has to be, seen from the first joint, in the space the first bone hangs in. a, b: the two lengths.
 * pole: which way the joint between them points. bends: 1 like a knee, -1 like an elbow.
 * Writes the turn of the first bone into out and returns how far the second one is bent (about its x)
 */
export function reachFor(out, goal, a, b, pole, bends) {
  const far = clamp(goal.length(), Math.abs(a - b) + 0.02, (a + b) * REACH);
  dir.copy(goal).normalize();
  side.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (side.lengthSq() < 1e-6) side.set(0, 0, bends);
  side.normalize();
  const cos = clamp((a * a + far * far - b * b) / (2 * a * far), -1, 1);
  const sin = Math.sqrt(1 - cos * cos);
  bone.copy(dir).multiplyScalar(cos).addScaledVector(side, sin);
  Y.copy(bone).negate();
  Z.copy(side).multiplyScalar(cos).addScaledVector(dir, -sin).multiplyScalar(bends);
  X.crossVectors(Y, Z);
  out.setFromRotationMatrix(M.makeBasis(X, Y, Z));
  return bends * (PI - Math.acos(clamp((a * a + b * b - far * far) / (2 * a * b), -1, 1)));
}

const wrap = (v, near) => v + TAU * Math.round((near - v) / TAU);

/** the same turn as angles, in the way of writing it that is nearest to `was`: nothing spins on the way from one frame
 *  to the next. Writes into was */
export function anglesNear(q, was) {
  E.setFromQuaternion(q, 'YXZ');
  const one = [wrap(E.x, was[0]), wrap(E.y, was[1]), wrap(E.z, was[2])];
  const two = [wrap(PI - E.x, was[0]), wrap(E.y + PI, was[1]), wrap(E.z + PI, was[2])];
  const off = (v) => Math.abs(v[0] - was[0]) + Math.abs(v[1] - was[1]) + Math.abs(v[2] - was[2]);
  const best = off(two) < off(one) ? two : one;
  for (let i = 0; i < 3; i++) was[i] = best[i];
  return was;
}

/** follows a value like something with weight: it starts slowly, and arrives slowly or a little too far.
 *  s: {p, v} lists of numbers. w: how fast. z: 1 comes to rest at once, less swings past */
export function follow(s, goal, w, z, dt) {
  const n = Math.max(1, Math.ceil((dt * w) / 0.5));
  const h = dt / n;
  for (let i = 0; i < s.p.length; i++) {
    for (let j = 0; j < n; j++) {
      s.v[i] += (w * w * (goal[i] - s.p[i]) - 2 * z * w * s.v[i]) * h;
      s.p[i] += s.v[i] * h;
    }
  }
  return s.p;
}
