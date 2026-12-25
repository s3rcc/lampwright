// A model that stands there already, in other colours and with a few more pieces on it: a burnt tree, a gravestone whose
// name shines. The points stay where they are, so its outline, its place and everything that was tested with it hold.
import * as THREE from 'three';
import { Geo } from '../render/geo.js';

const done = new Map();

/**
 * @param {string} key names the result, which is made once
 * @param {THREE.BufferGeometry} base
 * @param {(c: number[], glow: number, y: number, i: number) => number} paint changes the colour of a point in place and
 *   returns how much it glows. i counts the points, for chance that is the same every time
 * @param {(g: Geo) => void} [more] adds pieces
 */
export function recast(key, base, paint, more) {
  if (!done.has(key)) done.set(key, make(base, paint, more));
  return done.get(key);
}

function make(base, paint, more) {
  const at = base.attributes;
  const vcol = at.vcol.array.slice();
  const aux = at.aux.array.slice();
  const c = [0, 0, 0];
  for (let i = 0; i < at.position.count; i++) {
    for (let k = 0; k < 3; k++) c[k] = vcol[i * 3 + k];
    aux[i * 2] = paint(c, aux[i * 2], at.position.getY(i), i);
    for (let k = 0; k < 3; k++) vcol[i * 3 + k] = c[k];
  }
  const g = new THREE.BufferGeometry();
  const own = { vcol, aux };
  const added = more && new Geo();
  more?.(added);
  const extra = added?.build();
  for (const [name, a] of Object.entries(at)) {
    const array = own[name] || a.array;
    const data = extra ? joined(array, extra.attributes[name].array) : array;
    // what has not changed is shared with the first model
    g.setAttribute(name, data === a.array ? a : new THREE.BufferAttribute(data, a.itemSize));
  }
  g.setIndex(extra ? longer(base.index, extra.index, at.position.count) : base.index);
  return g;
}

function joined(a, b) {
  const out = new Float32Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}

function longer(a, b, from) {
  const out = new Uint32Array(a.count + b.count);
  out.set(a.array);
  for (let i = 0; i < b.count; i++) out[a.count + i] = b.array[i] + from;
  return new THREE.BufferAttribute(out, 1);
}
