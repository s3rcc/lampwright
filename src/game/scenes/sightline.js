// Rooms are generated, so anything may stand between the camera and the heroes of a scene. This finds the way round it.

const STEPS = [0, 0.2, -0.2, 0.4, -0.4, 0.6, -0.6, 0.85, -0.85, 1.1, -1.1]; // how far the camera may go round, nearest first
const HIGH = 0.6; // from so far above nothing hides anybody
const CHEST = 1.1;
const WAY = [0.2, 0.4, 0.6, 0.8]; // where a gliding camera is looked at
const MIDDLE = 0.6; // whoever stands nearer to the middle of the picture than this is who it is about

/** does the floor or one of these things stand on the way from here to there? */
function covered(field, things, a, b) {
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  for (let s = 0.7; s < L - 0.4; s += 0.35) {
    const k = s / L;
    const x = a.x + (b.x - a.x) * k;
    const z = a.z + (b.z - a.z) * k;
    const y = a.y + (b.y - a.y) * k;
    if (field.hAt(x, z) > y) return true;
    for (const o of things) {
      if (!o.gone && (o.y || 0) + (o.h ?? 3) > y - 0.5 && field.obD(o, x, z) < 0.25) return true;
    }
  }
  return false;
}

/** how much of the people in this shot is hidden. Whoever it is about counts for more than those beside them */
function hidden(s, people, field, things) {
  const far = Math.cos(s.pitch) * s.d;
  const eye = { x: s.x + far * Math.sin(s.yaw), y: s.y + Math.sin(s.pitch) * s.d, z: s.z + far * Math.cos(s.yaw) };
  let sum = 0;
  for (const d of people) {
    const off = Math.hypot(d.x - s.x, d.z - s.z);
    if (off > s.d * 0.4) continue; // not in the picture
    const chest = { x: d.x, z: d.z, y: field.hAt(d.x, d.z) + (d.h || 0) + CHEST };
    if (covered(field, things, chest, eye)) sum += off < MIDDLE ? 3 : 1;
  }
  return sum;
}

const between = (a, b, k) =>
  Object.fromEntries(['x', 'y', 'z', 'd', 'pitch', 'yaw'].map((n) => [n, a[n] + (b[n] - a[n]) * k]));

/**
 * The yaw from which this shot shows most of the people in it, as near as there is one to the yaw it was meant to have.
 * s: a shot of bosses/stage.js. people: whoever may be in it, with x, z and h. field: the place. things: what stands there.
 * from: the shot the camera comes from, if it glides: then nobody may be hidden on the way either
 */
export function sidestep(s, people, field, things, from) {
  if (s.pitch > HIGH) return s.yaw;
  const near = things.filter((o) => Math.hypot(o.x - s.x, o.z - s.z) < Math.max(s.d, from?.d || 0) + 3);
  let best = s.yaw;
  let least = Infinity;
  for (const turn of STEPS) {
    const end = { ...s, yaw: s.yaw + turn };
    const way = from ? WAY.map((k) => between(from, end, k)) : [];
    const n = [end, ...way].reduce((sum, q) => sum + hidden(q, people, field, near), 0);
    if (n < least) {
      least = n;
      best = end.yaw;
    }
    if (!n) break;
  }
  return best;
}
