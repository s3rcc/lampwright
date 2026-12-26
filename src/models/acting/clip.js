// A performance written down: key poses in time, and what lies between them. A key says only what matters in it; every
// part of the body has a line of its own through its keys, so that not all of it arrives at once.
//
// What a key can say (metres on a body as big as Maren's; every other body is measured to it, see body.js):
//   hips [left, up, ahead]             from where they are in standing
//   lean, chest, head [x, y, z]        turned: x forward, y to the left, z over to the right (body.js turns them into bones)
//   handL, handR [space, out, up, ahead]   out is away from the body on both sides. The space is what it is measured from:
//       arm (its shoulder, in arm lengths), chest, head, hips, knee, lamp (the lantern), staff (the weapon they lean on),
//       spot (d.spot of a scene: a mate, a flame, the Sun) or floor (between the feet)
//   footL, footR [out, up, ahead, pitch, turn]   where the ankle is over the floor. pitch: onto the toes
//   elbowL, elbowR, kneeL, kneeR [out, up, ahead]   which way it points
//   toolL, toolR [out, up, ahead]      which way the weapon points
//   lamp: which hand holds the lantern. 1 left, -1 right, 0 it hangs from the belt
//   skirt: how far the back of the coat is lifted      crisp: how closely the body follows. 1 has all its weight
//   null: from here on as the body does by itself: feet stand, arms hang or carry the weapon
import { clamp } from '../../core/utils.js';

const smooth = (k) => k * k * (3 - 2 * k);
const list = (v) => (Array.isArray(v) ? v : [v]);

/** how steep the line is at each key: flat where it turns round, so that it never shoots over a key */
function slopes(keys) {
  const n = keys.length;
  const rise = (i, c) => (keys[i + 1].v[c] - keys[i].v[c]) / (keys[i + 1].t - keys[i].t);
  return keys.map((k, i) =>
    k.v.map((_, c) => {
      if (!i || i === n - 1) return 0;
      const a = rise(i - 1, c);
      const b = rise(i, c);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    }),
  );
}

/** one line through keys that all mean the same kind of place */
class Line {
  constructor(keys) {
    this.keys = keys;
    this.m = slopes(keys);
    this.space = keys[0].space;
  }

  /** the end joins the beginning without a jerk */
  close(from) {
    const i = this.keys.findIndex((k) => k.t >= from);
    const n = this.keys.length - 1;
    if (i < 0 || i >= n) return;
    const [a, b] = [this.keys[i], this.keys[i + 1]];
    const [y, z] = [this.keys[n - 1], this.keys[n]];
    const m = a.v.map((v, c) => {
      const p = (b.v[c] - v) / (b.t - a.t);
      const q = (z.v[c] - y.v[c]) / (z.t - y.t);
      return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
    });
    this.m[i] = this.m[n] = m;
  }

  at(t) {
    const { keys, m } = this;
    const n = keys.length;
    if (t <= keys[0].t) return keys[0].v;
    if (t >= keys[n - 1].t) return keys[n - 1].v;
    let i = 0;
    while (keys[i + 1].t < t) i++;
    const [a, b] = [keys[i], keys[i + 1]];
    const T = b.t - a.t;
    const k = (t - a.t) / T;
    const k2 = k * k;
    const k3 = k2 * k;
    return a.v.map(
      (v, c) =>
        v * (2 * k3 - 3 * k2 + 1) +
        m[i][c] * T * (k3 - 2 * k2 + k) +
        b.v[c] * (3 * k2 - 2 * k3) +
        m[i + 1][c] * T * (k3 - k2),
    );
  }
}

/** all the lines of one part, one for each stretch in which it means the same kind of place */
class Track {
  constructor(keys, from) {
    this.lines = [];
    let run = [];
    for (const k of keys) {
      if (run.length && run[0].space !== k.space) {
        this.lines.push(new Line(run));
        run = [];
      }
      run.push(k);
    }
    this.lines.push(new Line(run));
    if (from !== undefined) this.lines[this.lines.length - 1].close(from);
  }

  /** [{ space, v, w }]: one place, or two while it goes from one to the other. space null is the body by itself */
  at(t) {
    const { lines } = this;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      const end = l.keys[l.keys.length - 1].t;
      if (t <= end || i === lines.length - 1) return [{ space: l.space, v: l.at(t), w: 1 }];
      const next = lines[i + 1];
      const start = next.keys[0].t;
      if (t >= start) continue;
      const k = smooth((t - end) / (start - end));
      return [
        { space: l.space, v: l.at(t), w: 1 - k },
        { space: next.space, v: next.at(t), w: k },
      ];
    }
    return [];
  }
}

const PLACED = /^hand/;

/** what a part of the body means by its key */
const read = (part, t, v) => {
  if (v === null) return { t, space: null, v: [0] };
  if (PLACED.test(part)) return { t, space: v[0], v: v.slice(1) };
  return { t, space: 'own', v: list(v) };
};

/**
 * keys: { seconds: pose }. o.time: how long it is, if not until the last key; keys after it
 * only say how it goes on. o.loop: from this second on it goes round
 * and round; the body has to be there as it is at the end. o.bare: no weapon in the hands
 */
export function clip(poses, o = {}) {
  const keys = together(poses);
  const times = Object.keys(keys)
    .map(Number)
    .sort((a, b) => a - b);
  const parts = {};
  for (const t of times) {
    for (const [part, v] of Object.entries(keys[t])) (parts[part] ||= []).push(read(part, t, v));
  }
  const seam = o.time === undefined ? o.loop : undefined; // keys after the end say by themselves how it goes on
  const tracks = Object.fromEntries(Object.entries(parts).map(([part, l]) => [part, new Track(l, seam)]));
  return { time: times[times.length - 1], ...o, tracks };
}

/** where in the clip this second is */
export const wrapped = ({ time, loop }, t) => {
  if (t <= time || loop === undefined) return clamp(t, 0, time);
  return loop + ((t - loop) % (time - loop));
};

/** what every part wants at this second */
export function sample(c, t) {
  const at = wrapped(c, t);
  const wish = {};
  for (const part in c.tracks) wish[part] = c.tracks[part].at(at);
  return wish;
}

/** a part that has only one place, or null while it is left to the body */
export const plain = (l) => (l && l[l.length - 1].space ? l[l.length - 1].v : null);

/** one set of keys made of several: poses at the same second become one */
export function together(...sets) {
  const all = {};
  for (const [t, pose] of sets.flatMap(Object.entries)) {
    const at = +(+t).toFixed(3);
    all[at] = { ...all[at], ...pose };
  }
  return all;
}

/** n keys, every so many seconds from `from` on */
export const beats = (from, every, n, pose) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [+(from + i * every).toFixed(3), pose(i)]));
