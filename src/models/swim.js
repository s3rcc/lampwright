// How somebody without legs moves over dry land: on a swell of their own that goes with them, upright, with the tail
// under them. The tail hangs on the bones that are the left leg on everybody else, so every pose, emote and scene is
// allowed to do with the legs what it likes: this comes last and has the last word.
import { angDiff, clamp, lerp } from '../core/utils.js';

const S = Math.sin;
const K = Math.cos;
const HIGH = 0.92; // the hips of somebody who stands
const UPPER = 0.43; // from the hips to the first bend, and on to the second
const LOWER = 0.4;
const FLUKES = 0.3;
const DEEP = 0.05; // the water hides this much of what goes under the floor
const SOFT = 9; // how quickly the tail follows. 1/s
const GONE = 0.01;

/**
 * where the tail is, as three turns from straight down: + is back. high: hips over the floor, m: 0 still, 1 swimming,
 * t: seconds
 */
export function curl(high, m, t) {
  const beat = t * lerp(1.7, 7.5, m);
  const wide = lerp(0.05, 0.2, m);
  // upright: forward, back, and flat along the floor
  let a = lerp(-0.3, 0.2, m) + S(beat) * wide;
  let b = lerp(0.24, 0.62, m) + S(beat - 0.9) * wide * 1.4;
  let c = lerp(1.18, 1.05, m) + S(beat - 1.8) * wide * 2;
  // sitting or bent low: whatever is too long lies in front of them, and its end comes up
  const room = clamp((high - 0.1) / (UPPER + LOWER), 0.05, 1);
  const low = clamp((0.82 - high) / 0.35, 0, 1);
  const flat = -Math.acos(room);
  a = lerp(a, Math.min(a, flat - 0.18 * low), low);
  b = lerp(b, flat + 0.18 * low, low);
  c = low > 0.35 ? flat - 0.35 + S(beat) * 0.1 : c;
  return afloat(high, [a, b, c]);
}

/** the same three turns, each opened as far as it must be for its end to stay above the floor */
function afloat(high, turns) {
  let y = high + DEEP;
  return turns.map((v, i) => {
    const l = [UPPER, LOWER, FLUKES][i];
    const least = Math.acos(clamp(y / l, -1, 1));
    const w = Math.abs(v) < least ? (v < 0 ? -least : least) : v;
    y -= K(w) * l;
    return w;
  });
}

/** a leap: the tail streams behind on the way up and whips through on the way down. k: 0 to 1 */
export const arched = (k) => {
  const w = lerp(0.55, -0.35, k);
  return [w * 0.6, w * 1.3, w * 2];
};

/** what the last frame left: the turns of the tail, and how high the water stands */
const fresh = () => ({ at: null, side: 0, yaw: null, well: 1 });

/** r: a rig with a swell bone. p: whoever is on it */
export function swim(r, p, dt) {
  if (r.ix.swell === undefined) return;
  if (p.fin?.r !== r) p.fin = { ...fresh(), r };
  const fin = p.fin;
  const bone = (n) => r.bones[r.ix[n]];
  const hips = bone('hips');
  const [hx, , hz] = hips.t;
  const t = p.animT ?? p.t ?? 0;
  const air = p.dashT > 0 || (p.leap || 0) > 0.05;
  const lying = clamp((Math.abs(hx) - 0.75) / 0.5, 0, 1);
  const turned = fin.yaw === null || dt <= 0 ? 0 : clamp(angDiff(fin.yaw, p.yaw) / dt, -6, 6);
  fin.yaw = p.yaw;
  const want = air
    ? arched(p.dashT > 0 ? clamp(1 - p.dashT / 0.32, 0, 1) : clamp(p.leap, 0, 1))
    : curl(HIGH + hips.pt[1], clamp(p.moveAmt || 0, 0, 1), t).map((v) => v - hx);
  if (lying) {
    // along the floor, whichever way up
    [0.1, 0.16 + S(t * 1.3) * 0.05, 0.25].forEach((v, i) => (want[i] = lerp(want[i], v, lying)));
  }
  fin.at ||= [...want]; // the first pose is taken as it is
  const q = 1 - Math.exp(-(air ? 26 : SOFT) * dt);
  want.forEach((v, i) => (fin.at[i] += (v - fin.at[i]) * q));
  fin.side += (clamp(-turned * 0.09, -0.4, 0.4) - fin.side) * q;
  const [a, b, c] = fin.at;
  const put = (n, x, y, z) => {
    const l = bone(n);
    l.t = [x, y, z];
    l.r = [x, y, z];
  };
  const sway = S(t * 1.1) * 0.05 + fin.side;
  put('legL', a, 0, sway - hz);
  put('shinL', b - a, 0, sway * 0.8);
  put('footL', c - b, sway, 0);
  put('legR', 0, 0, 0);
  // the water stays on the floor, turns, and is not there in the air or under somebody who lies down
  const well = air || p.dead ? 0 : 1 - lying;
  fin.well += (well - fin.well) * (1 - Math.exp(-(well ? 9 : 18) * dt));
  const s = Math.max(GONE, fin.well) * (1 + S(t * 3.1) * 0.035);
  put('swell', K(t * 2.3) * 0.05, (t * 1.3) % (Math.PI * 2), S(t * 2.3) * 0.05);
  r.sc('swell', s);
}
