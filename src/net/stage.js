// What a friend sees of your screen. While your hero, your shots and (for the host) every foe are being worked out,
// each effect they draw is noted down; friends draw the same effects. So no attack in the game needs its own
// network code, and a new hero or boss works in co-op the day it is written.
import { fx } from '../render/fx.js';
import { audio } from '../core/audio.js';
import { G } from '../core/state.js';
import { art } from '../render/art.js';
import { Tint, nameColour } from './codec.js';

// drawn anew every frame: only the newest set matters
const NOW = [
  'circ',
  'ring',
  'gapRing',
  'cone',
  'line',
  'rune',
  'glow',
  'orb',
  'streak',
  'beam',
  'show',
  'band',
  'ray',
  'gout',
  'roller',
  'prow',
  'choir',
];
// happen once and then play out by themselves
const ONCE = [
  'wave',
  'boom',
  'light',
  'bolt',
  'scorch',
  'px',
  'burst',
  'slash',
  'shards',
  'art',
  'row',
  'ripple',
  'flare',
];
const BURST = [
  'n',
  'x',
  'y',
  'z',
  'ang',
  'spread',
  'sp',
  'up',
  'life',
  'c',
  'a',
  'drag',
  'grav',
  'size',
  'kind',
  'add',
  'rad',
];
const SLASH = ['x', 'z', 'y', 'ang', 'arc', 'r0', 'r1', 'c', 'd', 'dir', 'roll', 'tilt', 'a'];
const SHARDS = ['r', 'h', 'w', 'c', 'd', 'lean', 'ang', 'fill'];
// sounds only the player who caused them needs
const MINE = new Set([
  'step',
  'coin',
  'ready',
  'charge',
  'blip',
  'hurt',
  'ui',
  'uiOk',
  'uiNo',
  'pickup',
  'boon',
  'crit',
]);
const SHAPES = 170;
const EVENTS = 70;

export const tape = { on: false, shapes: false, now: [], once: [] };
let depth = 0;
const real = {};

const plain = (a) =>
  a.map((v) =>
    v === true || v === false
      ? +v
      : Array.isArray(v)
        ? v.length === 3
          ? new Tint(v)
          : null
        : typeof v === 'object' || typeof v === 'function'
          ? null
          : v,
  );

export function wire() {
  for (const n of NOW) {
    const f = (real[n] = fx[n]);
    fx[n] = function (...a) {
      if (tape.on && tape.shapes && !depth && tape.now.length < SHAPES && !(n === 'glow' && a[3] < 0.5)) {
        // a picture goes by its number: it is sent with every message
        const q = n === 'show' && typeof a[0] === 'string' ? [art.names.indexOf(a[0]), ...a.slice(1)] : a;
        tape.now.push([NOW.indexOf(n), ...plain(q)]);
      }
      depth++;
      const r = f.apply(this, a);
      depth--;
      return r;
    };
  }
  for (const n of ONCE) {
    const f = (real[n] = fx[n]);
    fx[n] = function (...a) {
      if (tape.on && !depth && !tape.hush && tape.once.length < EVENTS) note(n, a);
      depth++;
      const r = f.apply(this, a);
      depth--;
      return r;
    };
  }
  const play = audio.play;
  audio.play = function (name, o = {}) {
    if (tape.on && !tape.hush && !depth && !MINE.has(name) && tape.once.length < EVENTS) {
      const p = G.player;
      tape.once.push([99, name, o.x ?? p.x, o.z ?? p.z, o.v ?? 1, o.p ?? 1]);
    }
    return play.call(this, name, o);
  };
  for (const h of [0xff2c4c, 0xff6a8a]) nameColour(h);
}

let thin = 0;

function note(n, a) {
  const k = ONCE.indexOf(n);
  if (n === 'burst') {
    const o = a[0];
    // sparks trailing off something every frame: one in four, four times as thick
    const small = (o.n || 8) <= 2;
    if (small && thin++ % 4) return;
    tape.once.push([k, ...plain(BURST.map((q) => (q === 'n' && small ? (o.n || 1) * 3 : o[q])))]);
  } else if (n === 'slash') {
    const f = a[0].follow;
    tape.once.push([k, f ? (f === G.player ? 0 : f.uid || null) : null, ...plain(SLASH.map((q) => a[0][q]))]);
  } else if (n === 'shards') {
    tape.once.push([k, a[0], a[1], a[2], ...plain(SHARDS.map((q) => a[3][q]))]);
  } else {
    tape.once.push([k, ...plain(a)]);
  }
}

export function rewind() {
  tape.now.length = 0;
  tape.once.length = 0;
}

// ------------------------------------------------------------ playing it back
const num = (v) => v === undefined || typeof v === 'number';
const colour = (v) => Array.isArray(v) && v.length === 3 && v.every((q) => typeof q === 'number');
const WHITE = [1, 1, 1];
// where the colour is
const NC = {
  circ: 3,
  ring: 3,
  gapRing: 3,
  cone: 5,
  line: 5,
  rune: 3,
  glow: 4,
  orb: 4,
  streak: 7,
  beam: 7,
  show: 4,
  band: 5,
  ray: 8,
  gout: 7,
  roller: 5,
  prow: 5,
  choir: 5,
};
// drawn in a style or as a picture, which must be the same one to move along
const KIND = new Set(['show', 'band', 'ray', 'gout']);
const NE = { wave: 3, boom: 3, light: 3, bolt: 6, scorch: 3, ripple: 6, flare: 8 };

/** shapes of the last message, moved along between messages when the set is the same */
export function draw(s, k) {
  const { list, prev } = s;
  const same = prev && prev.length === list.length;
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const n = NOW[a[0]];
    if (!n || !colour(a[NC[n] + 1])) continue;
    const b = same && prev[i][0] === a[0] && (!KIND.has(n) || prev[i][1] === a[1]) ? prev[i] : null;
    const v = [];
    for (let j = 1; j < a.length; j++) {
      const q = a[j];
      if (j === NC[n] + 1 || colour(q)) v.push(q);
      else if (!num(q)) v.push(undefined);
      else v.push(b && num(b[j]) && Math.abs(q - b[j]) < 3 ? b[j] + (q - b[j]) * k : q);
    }
    real[n].apply(fx, v);
  }
}

const back = (keys, a) => {
  const o = {};
  keys.forEach((k, i) => {
    const v = a[i];
    if (k === 'c') o.c = colour(v) ? v : WHITE;
    else if (typeof v === 'number') o[k] = v;
  });
  return o;
};

/** who: finds what a swing is attached to */
export function replay(l, who) {
  for (const a of l.slice(0, EVENTS)) {
    if (!Array.isArray(a)) continue;
    if (a[0] === 99) {
      if (typeof a[1] === 'string' && num(a[2]) && num(a[3])) {
        audio.play(a[1], {
          x: a[2],
          z: a[3],
          v: Math.min(1.2, a[4] || 0) * 0.8,
          p: Math.min(3, Math.max(0.3, a[5] || 1)),
        });
      }
      continue;
    }
    const n = ONCE[a[0]];
    if (!n) continue;
    if (n === 'burst') {
      const o = back(BURST, a.slice(1));
      o.n = Math.min(60, o.n || 8);
      if (num(o.x) && num(o.z)) fx.burst(o);
    } else if (n === 'slash') {
      const o = back(SLASH, a.slice(2));
      if (a[1] !== undefined) o.follow = who(a[1]);
      fx.slash(o);
    } else if (n === 'shards') {
      fx.shards(a[1] || 0, a[2] || 0, Math.min(30, a[3] || 0), back(SHARDS, a.slice(4)));
    } else if (n === 'px') {
      if (typeof a[1] === 'string' && colour(a[5])) fx.px(a[1], a[2], a[3], a[4], a[5], a[6], a[7]);
    } else if (n === 'art') {
      if (art.names.includes(a[1]) && colour(a[5]) && num(a[2]) && num(a[4])) {
        fx.art(...a.slice(1, 14).map((v, j) => (!j || num(v) || colour(v) ? v : undefined)));
      }
    } else if (n === 'row') {
      if (art.names.includes(a[1]) && colour(a[7]) && [2, 3, 4, 5, 6, 8].every((j) => typeof a[j] === 'number')) {
        fx.row(...a.slice(1, 12).map((v, j) => (!j || num(v) || colour(v) ? v : undefined)));
      }
    } else if (colour(a[NE[n] + 1])) {
      fx[n](...a.slice(1, 12).map((v) => (num(v) || colour(v) ? v : undefined)));
    }
  }
}

// ------------------------------------------------------------ bones
const I16 = (v) => Math.max(-32768, Math.min(32767, Math.round(v)));

/** a body as it stands. Small ones send joint angles; giants, whose legs and tentacles are solved, whole matrices */
export function posed(rig) {
  const w = [];
  if (rig.smooth) {
    const a = rig.u.uBones.value;
    for (let i = 0; i < rig.bones.length; i++) {
      for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) w.push(I16(a[i * 16 + c * 4 + r] * (c < 3 ? 6000 : 200)));
    }
  } else {
    for (const b of rig.bones) {
      const f =
        (b.r.some((v) => Math.abs(v) > 0.004) ? 1 : 0) |
        (b.pc.some((v) => Math.abs(v) > 0.004) ? 2 : 0) |
        (Math.abs(b.s - 1) > 0.01 ? 4 : 0);
      w.push(f);
      if (f & 1) w.push(...b.r.map((v) => I16(v * 1000)));
      if (f & 2) w.push(...b.pc.map((v) => I16(v * 1000)));
      if (f & 4) w.push(I16(b.s * 1000));
    }
  }
  return new Uint8Array(new Int16Array(w).buffer);
}

export function pose(rig, bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length % 2) return;
  const w = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
  if (rig.smooth) {
    if (w.length === rig.bones.length * 12) rig.to = w;
    return;
  }
  let i = 0;
  for (const b of rig.bones) {
    if (i >= w.length) return;
    const f = w[i++];
    for (let k = 0; k < 3; k++) b.t[k] = f & 1 ? w[i + k] / 1000 || 0 : 0;
    if (f & 1) i += 3;
    for (let k = 0; k < 3; k++) b.pt[k] = f & 2 ? w[i + k] / 1000 || 0 : 0;
    if (f & 2) i += 3;
    b.st = f & 4 ? w[i++] / 1000 || 1 : 1;
  }
}

/** giants are not posed again on this side: their matrices glide towards the last ones heard */
export function glide(rig, dt) {
  const w = rig.to;
  if (!w) return;
  const a = rig.u.uBones.value;
  const g = rig.set1 ? 1 - Math.exp(-16 * dt) : 1;
  rig.set1 = true;
  for (let i = 0; i < rig.bones.length; i++) {
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 3; r++) {
        const k = i * 16 + c * 4 + r;
        a[k] += (w[i * 12 + c * 3 + r] / (c < 3 ? 6000 : 200) - a[k]) * g;
      }
    }
    a[i * 16 + 15] = 1;
  }
}
