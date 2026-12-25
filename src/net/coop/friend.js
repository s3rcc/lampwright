// Another player's hero: what they send about themselves, and how they stand on this screen.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { heroRig } from '../../models/player.js';
import { C } from '../../game/combat/colors.js';
import { HEROES } from '../../game/heroes.js';
import { S0 } from '../../game/player.js';
import { leaveHull } from '../../game/spare/engines.js';
import { SPARES, isWorn } from '../../game/spare/spares.js';
import { TALLY } from '../../game/tally.js';
import { clamp, damp, hypot, angDiff, rgb } from '../../core/utils.js';
import { draw, replay, posed, pose, tape } from '../stage.js';
import { session, here } from './session.js';
import { num, own } from './messages.js';
import { tr } from '../../lang/index.js';

const nothing = () => {};
const HOOKS = ['onHit', 'onCrit', 'onKill', 'onDash', 'onHurt', 'onTick', 'onFreeze', 'onArc'];
const MOVES = ['nearMiss', 'gainNova', 'gainLumen', 'stop', 'recalc', 'chillHit'];

/** the rest of the game treats a friend as a hero like any other, so it has everything a hero has */
export class Friend {
  constructor(peer) {
    this.peer = peer;
    this.id = peer.id;
    this.remote = true;
    this.r = 0.45;
    this.st = S0();
    this.aff = {};
    this.affIm = {};
    this.slotCol = {};
    this.col = C.gold;
    this.x = this.z = this.tx = this.tz = this.vx = this.vz = this.kx = this.kz = 0;
    this.yaw = this.ty = this.aim = this.gy = this.vy = this.y = 0;
    this.inv = this.dashT = this.dashHot = this.lift = this.barrier = 0;
    this.hp = this.maxHp = 100;
    this.diss = this.raised = 0;
    for (const k in TALLY) this[k] = 0;
    this.dead = this.safe = this.busy = this.seen = false;
    this.captor = null; // the foe that holds them
    this.emoji = null;
    this.place = -1;
    this.last = -1; // number of the newest message heard
    this.shapes = null;
    this.rig = null;
    for (const k of HOOKS) this[k] = [];
    for (const k of MOVES) this[k] = nothing;
  }

  get name() {
    return this.peer.name;
  }

  /** look: their Aspect, and after a + what is in their second hand while it is out (look() below) */
  wear(hid, look) {
    const [asp, held] = String(look).split('+');
    const h = own(HEROES, hid) ? HEROES[hid] : HEROES.maren;
    const a = h.aspects.find((q) => q.id === asp) || h.aspects[0];
    const spare = own(SPARES, held) ? held : null;
    if (this.hero === h && this.asp === a && this.held === spare) return;
    if (this.seen && isWorn(SPARES[this.held])) this.leave();
    this.free();
    this.held = spare;
    this.hero = h;
    this.hid = h.id;
    this.asp = a;
    this.col = rgb(a.c);
    this.rig = heroRig(h.id, a, spare);
  }

  /** out of an engine: it folds up where it stands */
  leave() {
    leaveHull(this.rig, this.held);
    this.rig = null;
  }

  free() {
    this.rig?.free();
    this.rig = this.hero = null;
  }

  /** once a frame: walk towards where they were last heard to be */
  show(dt, beat) {
    this.seen = this.place >= 0 && this.place === here() && !G.swap?.f && !!this.hero;
    const r = this.rig;
    r?.show(this.seen && !G.cine?.whole); // a scene has a stand-in for them
    if (!this.seen || G.cine?.whole) return;
    if (hypot(this.tx - this.x, this.tz - this.z) > 6) {
      this.x = this.tx;
      this.z = this.tz;
    }
    this.x = damp(this.x, this.tx + this.vx * 0.05, 16, dt);
    this.z = damp(this.z, this.tz + this.vz * 0.05, 16, dt);
    this.yaw += angDiff(this.yaw, this.ty) * (1 - Math.exp(-18 * dt));
    if (this.inv > 0 && !this.safe) this.inv -= dt;
    r.x = this.x;
    r.y = this.y;
    r.z = this.z;
    r.base = this.vy;
    r.yaw = this.yaw;
    r.scale = this.hero.size;
    r.rate = 24;
    r.u.uDiss.value = this.diss;
    r.update(dt);
    fx.ambient(this.x, this.z, 3.2, this.col, 0.22);
    if (!this.dead) fx.mark(this.x, this.z, 1.3, 0, this.col, 0.6, 0);
    // side by side, two lanterns would wash both heroes out
    const by = clamp(hypot(this.x - G.player.x, this.z - G.player.z) / 6, 0.15, 1);
    fx.lamp(this.x, 1.9, this.z, C.gold, 6, (this.dead ? 0.2 : 0.6) * by);
    if (!this.shapes) return;
    const age = G.real - this.shapes.at;
    if (age < 0.25) draw(this.shapes, clamp(age / beat, 0, 1));
    else this.shapes = null;
  }
}

// ------------------------------------------------------------ what is sent about a hero
/** a new row is all it takes to share another number: name on the friend's side, where it comes from on ours */
const NUMBERS = [
  ['tx', (p) => p.x],
  ['tz', (p) => p.z],
  ['ty', (p) => p.rig.yaw % (Math.PI * 2)],
  ['vx', (p) => p.vx + p.kx],
  ['vz', (p) => p.vz + p.kz],
  ['gy', (p) => p.gy || 0],
  ['vy', (p) => p.vy || 0],
  ['y', (p) => p.y],
  ['hp', (p) => Math.ceil(p.hp)],
  ['maxHp', (p) => p.maxHp],
  ['diss', (p) => p.rig.u.uDiss.value],
  ['raised', (p) => p.raised || 0], // how far a fallen hero has been raised, 0 to 1
  ...Object.entries(TALLY), // what their card shows
];
const MOST = 1e9; // of anything that is counted
const FLAGS = [
  ['dash', (p) => p.dashT > 0],
  ['safe', (p) => p.inv > 0],
  ['dead', (p) => p.dead],
  ['shell', (p) => p.barrier > 0],
  ['busy', () => G.ui.busy], // reading a menu or choosing a gift
];
const SIZE = 5 + NUMBERS.length + 3;

/** how a hero looks. A game that does not know the part after the + shows them with their own weapon */
const look = (p) => p.aspect.id + (p.spare?.out ? `+${p.spare.id}` : '');

export function packHero(n) {
  const p = G.player;
  const at = here();
  let flags = 0;
  FLAGS.forEach(([, f], i) => {
    if (f(p)) flags |= 1 << i;
  });
  return [
    n,
    at,
    p.hid,
    look(p),
    flags,
    ...NUMBERS.map(([, f]) => f(p)),
    posed(p.rig),
    at >= 0 ? tape.now : [],
    at >= 0 ? tape.once : [],
  ];
}

/** who: finds what a swing is attached to */
export function readHero(f, m, who) {
  if (m.length !== SIZE) return;
  const [n, place, hid, asp, flags, ...rest] = m;
  const v = rest.slice(0, NUMBERS.length);
  const [bones, now, once] = rest.slice(NUMBERS.length);
  if (!v.every(Number.isFinite) || !newer(n, f.last)) return;
  f.last = n;
  const moved = f.place !== place;
  const was = f.dead;
  f.place = place;
  f.wear(hid, asp);
  NUMBERS.forEach(([k], i) => {
    f[k] = v[i];
  });
  const is = Object.fromEntries(FLAGS.map(([k], i) => [k, !!(flags & (1 << i))]));
  f.maxHp = Math.max(1, f.maxHp);
  f.raised = clamp(f.raised, 0, 1);
  for (const k in TALLY) f[k] = Math.floor(num(f[k], 0, MOST));
  f.dashT = is.dash ? 0.1 : 0;
  f.barrier = is.shell ? 1 : 0;
  f.safe = is.safe;
  f.busy = is.busy;
  f.dead = is.dead;
  if (f.safe) f.inv = Math.max(f.inv, 0.12);
  if (f.dead && !was && session.live)
    G.ui.toast(tr('coop.readHero.isDown', { name: f.name }), tr('coop.readHero.stayBesideThemTo'));
  pose(f.rig, bones);
  if (moved) {
    f.x = f.tx;
    f.z = f.tz;
    f.shapes = null;
  }
  if (place < 0 || place !== here()) return;
  if (Array.isArray(now)) f.shapes = { at: G.real, list: now.filter(Array.isArray), prev: f.shapes?.list };
  if (Array.isArray(once) && !document.hidden) replay(once, who);
}

/** message numbers run in a circle; one that comes late is worth nothing */
export const newer = (n, last) => last < 0 || (n !== last && (n - last + 30000) % 30000 < 15000);
