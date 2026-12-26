// Two hands on a violin. Where the violin lies and where the bow crosses it are places; the angles of both arms follow
// from them. So the bow stays on the strings all the way across, and nobody has to guess eighteen angles.
import * as THREE from 'three';
import { clamp, lerp } from '../core/utils.js';

const V = (...a) => new THREE.Vector3(...a);

// Ligeia's arms, in the frame of her chest: +x is her left, +z before her
const SHOULDER = { L: V(0.235, 0.51, 0), R: V(-0.235, 0.51, 0) };
const UPPER = 0.3;
const FORE = 0.32;

// the violin: which way its scroll looks, how far it is rolled toward the bow, and the wrist under its neck
const NECK = V(0.3, 0.02, 0.95).normalize();
const ROLL = 0.42;
const HOLD = V(0.33, 0.56, 0.5);
/** where the bow crosses the strings, seen from the left wrist: along the violin, and above it */
export const CROSS = { z: -0.24, y: 0.165 };
/** the hair hangs this far under the wrist that holds the bow */
export const HAIR = 0.07;
/** how much of the bow lies between the hand and the strings, at the frog and at the tip */
export const STROKE = [0.2, 0.74];

/** axes of a thing that looks along z, with y as near to up as it can be */
const frame = (z, up) => {
  const x = V().crossVectors(up, z).normalize();
  return new THREE.Matrix4().makeBasis(x, V().crossVectors(z, x), z);
};
/** the same turn can be said in two ways. The one with the smaller numbers is the one a pose can glide to */
const turns = (m) => {
  const { x, y, z } = new THREE.Euler().setFromRotationMatrix(m, 'YXZ');
  if (Math.abs(y) < Math.PI / 2) return [x, y, z];
  return [Math.PI - x, y - Math.sign(y) * Math.PI, z - Math.sign(z) * Math.PI];
};

/** an arm from its shoulder to a place, the elbow toward pole; what it holds lies as hand says */
function arm(from, to, pole, hand) {
  const d = to.clone().sub(from);
  const l = clamp(d.length(), 0.1, UPPER + FORE - 0.002);
  d.normalize();
  const side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  const along = (UPPER * UPPER + l * l - FORE * FORE) / (2 * l);
  const out = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
  const elbow = d.clone().multiplyScalar(along).addScaledVector(side, out);
  const lower = d.clone().multiplyScalar(l).sub(elbow).normalize();
  const y = elbow.clone().normalize().negate();
  const z = lower.clone().addScaledVector(y, -lower.dot(y)).normalize();
  const upper = new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z);
  const bend = -Math.acos(clamp(-lower.dot(y), -1, 1));
  const fore = upper.clone().multiply(new THREE.Matrix4().makeRotationX(bend));
  return [turns(upper), [bend, 0, 0], turns(fore.invert().multiply(hand))];
}

const violin = frame(NECK, V(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationZ(ROLL));
const [ACROSS, OVER] = [V(), V()];
violin.extractBasis(ACROSS, OVER, V());
const [armL, foreL, wL] = arm(SHOULDER.L, HOLD, V(0.5, -1, 0), violin);

/** the bow arm. k: -1 the hand is at the strings, 1 the bow is drawn all the way out */
function bowArm(k) {
  const t = lerp(STROKE[0], STROKE[1], clamp(k * 0.5 + 0.5, 0, 1));
  const hand = HOLD.clone()
    .addScaledVector(NECK, CROSS.z)
    .addScaledVector(OVER, CROSS.y + HAIR)
    .addScaledVector(ACROSS, -t);
  // the bow points across the violin, its hair down on the strings
  return arm(SHOULDER.R, hand, V(-1, -0.7, -0.2), frame(ACROSS, OVER));
}

const STEPS = 12;
const BOW = Array.from({ length: STEPS + 1 }, (_, i) => bowArm((i / STEPS) * 2 - 1));

/** the violin under her chin */
export function tuck(r) {
  r.set('armL', ...armL);
  r.set('foreL', ...foreL);
  r.set('wL', ...wL);
}

/** and the bow on it, k: -1 to 1 */
export function bowed(r, k) {
  tuck(r);
  const at = clamp(k * 0.5 + 0.5, 0, 1) * STEPS;
  const i = Math.min(STEPS - 1, Math.floor(at));
  ['armR', 'foreR', 'wR'].forEach((n, j) =>
    r.set(n, ...BOW[i][j].map((a, c) => a + (BOW[i + 1][j][c] - a) * (at - i))),
  );
}
