// The thralls of friends. Everybody works out their own (game/thralls) and tells the others how they stand; here they
// are puppets that only walk and look. What a thrall does to a foe travels like any other blow of its hero (foes.js).
import { G } from '../../core/state.js';
import { angDiff, clamp, damp, hypot } from '../../core/utils.js';
import { showTimeLeft } from '../../game/combat/feedback.js';
import { THRALL } from '../../game/thralls/registry.js';
import { CROWD } from '../../game/thralls/rules.js';
import { thrallRig } from '../../game/thralls/thralls.js';
import { pose, posed } from '../stage.js';
import { newer } from './friend.js';
import { list } from './messages.js';
import { here, on } from './session.js';

const PART = 5; // thralls in one message
const LOST = 0.6; // seconds without word of one after which it is gone
const KINDS = Object.keys(THRALL); // sent by number: new kinds go at the end

const crowds = new Map(); // player id -> Map(uid -> puppet)

// ------------------------------------------------------------ telling
/** name on the friend's side, where it comes from on ours */
const NUMBERS = [
  ['tx', (t) => t.x],
  ['tz', (t) => t.z],
  ['ty', (t) => t.yaw % (Math.PI * 2)],
  ['base', (t) => t.vy || 0],
  ['lift', (t) => t.lift],
  ['fed', (t) => t.fed],
  ['diss', (t) => t.rig.u.uDiss.value],
  ['left', (t) => (t.phase === 'fall' ? 0 : t.wax / t.fullWax)], // of its candle
];
const SIZE = 2 + NUMBERS.length + 1;

/** as many messages as it takes. n: number of the beat */
export function packThralls(n) {
  const rows = G.thralls.map((t) => [t.uid, KINDS.indexOf(t.kind), ...NUMBERS.map(([, f]) => f(t)), posed(t.rig)]);
  const l = [];
  for (let i = 0; i < rows.length; i += PART) l.push([n, here(), rows.slice(i, i + PART)]);
  return l;
}

// ------------------------------------------------------------ hearing
export function readThralls(f, m) {
  const [n, place, rows] = m;
  if (!Number.isFinite(n) || place !== here() || place < 0) return;
  if (!crowds.has(f.id)) crowds.set(f.id, new Map());
  const crowd = crowds.get(f.id);
  for (const row of list(rows, PART)) {
    if (!Array.isArray(row) || row.length !== SIZE) continue;
    const [uid, k, ...rest] = row;
    const v = rest.slice(0, NUMBERS.length);
    const kind = KINDS[k];
    if (!kind || !Number.isFinite(uid) || !v.every(Number.isFinite)) continue;
    let t = crowd.get(uid);
    if (t && (t.kind !== kind || !newer(n, t.last))) continue;
    if (!t) {
      if (crowd.size >= CROWD) continue;
      t = { kind, rig: thrallRig(kind), x: v[0], z: v[1], yaw: v[2] };
      crowd.set(uid, t);
    }
    NUMBERS.forEach(([name], i) => {
      t[name] = v[i];
    });
    t.last = n;
    t.heardAt = G.real;
    pose(t.rig, rest[NUMBERS.length]);
  }
}

// ------------------------------------------------------------ showing
/** once a frame: they walk towards where they were last heard to be */
export function showThralls(f, dt) {
  const crowd = crowds.get(f.id);
  if (!crowd) return;
  for (const [uid, t] of crowd) {
    if (G.real - t.heardAt > LOST) {
      t.rig.free();
      crowd.delete(uid);
      continue;
    }
    const { rig } = t;
    rig.show(f.seen);
    if (!f.seen) continue;
    const far = hypot(t.tx - t.x, t.tz - t.z) > 6;
    t.x = far ? t.tx : damp(t.x, t.tx, 16, dt);
    t.z = far ? t.tz : damp(t.z, t.tz, 16, dt);
    t.yaw += angDiff(t.yaw, t.ty) * (1 - Math.exp(-18 * dt));
    rig.x = t.x;
    rig.y = t.lift;
    rig.z = t.z;
    rig.base = t.base;
    rig.yaw = t.yaw;
    rig.scale = THRALL[t.kind].size * (1 + 0.1 * clamp(t.fed, 0, 3));
    rig.rate = 24;
    rig.u.uDiss.value = clamp(t.diss, 0, 1);
    rig.update(dt);
    if (t.left > 0) showTimeLeft(rig, THRALL[t.kind].size, clamp(t.left, 0, 1));
  }
}

/** how many of them stand on this screen, for the tests */
export const shownThralls = () => [...crowds.values()].reduce((n, crowd) => n + crowd.size, 0);

/** nobody is left. id: only those of this player */
export function forgetThralls(id) {
  for (const [who, crowd] of crowds) {
    if (id !== undefined && who !== id) continue;
    for (const t of crowd.values()) t.rig.free();
    crowds.delete(who);
  }
}

on('place', () => forgetThralls());
on('gone', (f) => forgetThralls(f.id));
