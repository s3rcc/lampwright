// The One-Armed Saint: put something in the bowl, pull down the arm, and see what the drums say. Everybody pulls for
// themselves; what they win stands on the floor before it until they take it.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { hypot, rgb, rnd } from '../../core/utils.js';
import { DRUMS, PULL, SAINT } from '../../models/saint.js';
import { fx } from '../../render/fx.js';
import { Rig } from '../../render/rig.js';
import { emblem } from '../../ui/icons.js';
import { heal } from '../combat/blows.js';
import { addFolk, lineOf, react, speak } from '../folk.js';
import { addInteractable, removeInteractable } from '../interactables.js';
import { addGold } from '../purse.js';
import { track } from '../quests.js';
import { priced } from '../shop.js';
import { SPARES, fresh } from '../spare/spares.js';
import { tr } from '../../lang/index.js';
import { lift, strike } from './curse.js';
import { clearFloor, giveWay, held, isClear, lay, layTheirs, ownIds, widthOf } from './floor.js';
import { clearPrizes, sendCoins, sendDoom, sendHeart, tickPrizes } from './prizes.js';
import { FACES, dryAfter, priceOf, pull } from './rolls.js';

const STOPS = [0.95, 1.45, 2.1]; // when each drum stands still; the last one takes its time
const DONE = 2.45;
const SPIN = 14; // pictures a second that run past
const WIN = { gold: 100, heart: 0.35 };
const LAMP = rgb(0xffb84a);
const SEA = rgb(0x5ad8c0);
const BAD = rgb(0xb070ff);

/** how much larger it stands than it was built: taller than anybody who comes to it, the Iron Pilgrim as well */
const BIG = 1.5;
/** the one in this place, or null */
let saint = null;

export function clearSaint() {
  clearPrizes();
  clearFloor();
  saint?.rig.free();
  saint = null;
}

/** a place before it, seen from its foot: x along the screen, y up, z towards the front */
const from = (s, x, z) => {
  const K = Math.cos(s.yaw);
  const S = Math.sin(s.yaw);
  return { x: s.x + x * K + z * S, z: s.z - x * S + z * K };
};

/** a place on the Saint itself */
const part = (s, x, z) => from(s, x * BIG, z * BIG);

/** where everything falls out: between the bowl and the drums. y from the floor */
const hem = (s) => ({ ...part(s, 0, 1), y: 0.8 * BIG, yaw: s.yaw });

export function addSaint(x, z, yaw) {
  clearSaint();
  const rig = Rig.get('saint', SAINT);
  const a = G.arena;
  Object.assign(rig, { scale: BIG, x, z, yaw, base: a.hAt(x, z) });
  rig.zero();
  for (const b of rig.names) rig.snap(b);
  a.obs.push({ x, z, r: 1.3 * BIG, y: rig.base, h: 3.4 * BIG });
  saint = {
    x,
    z,
    yaw,
    rig,
    pulls: 0,
    dry: 0,
    t: 0,
    spin: null,
    faces: ['gold', 'heart', 'skull'],
    win: 0,
  };
  saint.at = [0, 1, 2].map((i) => FACES.indexOf(saint.faces[i]));
  const at = part(saint, 1.3, 1.3); // beside the arm, so that nobody stands before the drums
  const it = { x: at.x, z: at.z, r: 2, label: tr('saint.name'), mark: 'saint', own: 1, act: () => pullArm(saint) };
  saint.it = addInteractable(it);
  saint.keeper = addKeeper(saint);
  saint.tray = roomFor(saint, BEFORE, 0.7) || from(saint, ...BEFORE[0]);
  saint.floor = roomFor(saint, IN_FRONT, 0.6) || saint.tray;
  ask(saint);
  return saint;
}

/** where the keeper may stand: beyond the arm if there is floor, else on the other side */
const BESIDE = [
  [4.1, 0.9],
  [4, -0.4],
  [-3.9, 0.8],
  [-4, -0.4],
];

/** where the prize may stand */
const BEFORE = [
  [-3, 2.3],
  [-3.4, 0.6],
  [-1.2, 3.9],
  [0, 4],
];

/** where what does not stay comes down */
const IN_FRONT = [
  [0, 3],
  [-0.8, 2.6],
  [0, 2.4],
];

/** the first of these places with floor under it, as high as the Saint itself, and nothing in the way */
const roomFor = (s, l, r) =>
  l
    .map(([x, z]) => from(s, x, z))
    .find((q) => G.arena.free(q.x, q.z, r) && Math.abs(G.arena.hAt(q.x, q.z) - s.rig.base) < 0.1);

/** further places, once those are taken: nearest first, and none that hides the drums from who stands before them */
const FURTHER = [];
for (let x = -7; x <= 7; x += 0.7) {
  for (let z = 0.4; z <= 8.2; z += 0.7) if (Math.abs(x) > 2.8 || z > 3.8) FURTHER.push([x, z]);
}
FURTHER.sort((a, b) => hypot(a[0], a[1] - 3) - hypot(b[0], b[1] - 3));
const ASIDE = 1.9; // metres from the arm, the keeper, a door

/** where one more prize can stand: free floor, and nothing beside it that somebody might want to use */
function placeFor(s, def) {
  const others = [s.it, ...G.interactables.filter((i) => !i.def)];
  const free = [...BEFORE, ...FURTHER].filter(([x, z]) => {
    const q = from(s, x, z);
    return isClear(q.x, q.z, def) && others.every((i) => hypot(i.x - q.x, i.z - q.z) >= ASIDE);
  });
  return roomFor(s, free, widthOf(def) * 0.8);
}

/** Fat-Belly Brian, who fished it out of the sea and has not won since */
function addKeeper(s) {
  const at = roomFor(s, BESIDE, 1.2);
  if (!at) return null;
  const n = addFolk('brian', at.x, at.z, s.yaw, { see: 6 });
  const front = { x: at.x + Math.sin(s.yaw) * 1.3, z: at.z + Math.cos(s.yaw) * 1.3 };
  const talk = () => speak(n, lineOf('brian'));
  addInteractable({ ...front, r: 1.7, n, label: n.c.name, sub: n.c.title, mark: 'event', own: 1, act: talk });
  return n;
}

/** what the next pull costs, and what the prompt says about it */
function ask(s) {
  s.it.cost = s.pulls ? priced(priceOf(s.pulls)) : 0;
  s.it.sub = s.pulls ? tr('saint.again') : tr('saint.free');
}

function pay(s) {
  const r = G.run;
  const { cost } = s.it;
  if (r.gold < cost) {
    audio.play('uiNo');
    s.shake = 0.5;
    react(s.keeper, 'poor');
    return false;
  }
  if (cost) {
    r.gold -= cost;
    track('spend', { v: cost });
  }
  audio.play('coin');
  return true;
}

function pullArm(s) {
  if (s.spin || !pay(s)) return;
  const won = pull(s.dry, [G.player.spare?.id, ...ownIds()], [rnd(), rnd(), rnd()]);
  s.pulls++;
  s.dry = dryAfter(s.dry, won);
  s.spin = { t: 0, won, still: 0, last: 0 };
  removeInteractable(s.it);
  s.rig.rate = 16;
  s.rig.set('arm', PULL);
  audio.play('gear', { x: s.x, z: s.z, v: 0.8 });
  audio.play('block', { x: s.x, z: s.z, v: 0.5, p: 0.6 });
  fx.shake(0.12);
}

/** the drums run, and one after the other stands still */
function spin(s, dt) {
  const q = s.spin;
  q.t += dt;
  if (q.t > 0.45) s.rig.set('arm', 0);
  for (let i = 0; i < 3; i++) {
    if (q.t < STOPS[i]) {
      s.at[i] += SPIN * (1 + i * 0.13) * dt * (i === 2 && q.t > STOPS[1] ? 0.55 : 1);
      s.rig.set('r' + i, s.at[i] * 1.9);
    } else if (q.still === i) {
      q.still++;
      s.at[i] = FACES.indexOf(q.won.faces[i]);
      s.rig.squash(0.97, 0.12);
      const hope = q.won.faces[0] === q.won.faces[1] ? 1.5 : 1.15;
      audio.play('block', { x: s.x, z: s.z, v: 0.6, p: [0.9, hope, 1.5][i] });
      const at = part(s, (i - 1) * DRUMS.gap, 1);
      fx.burst({
        n: 6,
        x: at.x,
        z: at.z,
        y: s.rig.base + DRUMS.y * BIG,
        c: LAMP,
        sp: 2,
        up: 2,
        grav: 8,
        life: 0.4,
        size: 0.09,
      });
    }
  }
  const tick = Math.floor(q.t * 11);
  if (tick !== q.last && q.t < STOPS[2]) {
    q.last = tick;
    audio.play('ui', { x: s.x, z: s.z, v: 0.3, p: 0.8 + (tick % 3) * 0.1 });
  }
  if (q.t < DONE) return;
  s.spin = null;
  settle(s, q.won);
  ask(s);
  addInteractable(s.it);
}

/** each kind of luck, and what comes of it */
const PRIZES = {
  none(s) {
    s.shake = 0.6;
    audio.play('slam', { x: s.x, z: s.z, v: 0.3, p: 0.7 });
    fx.number(s.x, 5, s.z, 0, [0.6, 0.62, 0.72], 0.9, s.dry > 1 ? tr('saint.warmer') : tr('saint.nothing'));
  },

  doom(s, won) {
    s.shake = 1.1;
    audio.play('bell', { x: s.x, z: s.z, v: 0.8, p: 0.45 });
    fx.wave(s.x, s.z, 5, BAD, 0.6);
    sendDoom(won.doom, hem(s), s.floor, s.rig.base, () => strike(G.player, won.doom));
  },

  gold: (s) => sendCoins(hem(s), s.rig.base, () => addGold(priced(WIN.gold))),

  /** life, and whatever it has laid on them before is forgiven */
  heart: (s) =>
    sendHeart(hem(s), s.floor, s.rig.base, () => {
      heal(G.player.maxHp * WIN.heart);
      lift(G.player);
    }),

  arms: (s, won) => setOut(s, SPARES[won.id]),
  engine: (s, won) => setOut(s, SPARES[won.id]),
};

const isGood = (won) => won.pay !== 'none' && won.pay !== 'doom';

function settle(s, won) {
  if (isGood(won)) {
    s.win = 1.6;
    audio.play(won.id ? 'rare' : 'ready', { v: 0.7 });
    fx.wave(s.x, s.z, won.id ? 7 : 4, LAMP, 0.6);
    fx.light(s.x, 3.4, s.z, LAMP, won.id ? 16 : 9, 0.9, 5);
    if (s.keeper) s.keeper.cheer = won.id ? 2.6 : 1.4;
  }
  react(s.keeper, won.pay);
  PRIZES[won.pay](s, won);
}

/** arms fall from the hem of the Saint and stand there, beside whatever is there already */
function setOut(s, def) {
  const at = placeFor(s, def) || giveWay() || s.tray;
  lay(fresh(def), hem(s), at.x, at.z);
}

/** what a friend has won, or put down. If both were given the same place in the same moment, theirs stands elsewhere here */
export function friendLays(who, key, spare, x, z, falls) {
  if (!saint) return;
  const at = (!isClear(x, z, spare.def) && placeFor(saint, spare.def)) || { x, z };
  layTheirs(who, key, spare, falls ? hem(saint) : held(at, saint.yaw), at.x, at.z, falls);
}

/** three pictures behind the pane. While a drum runs they slide past, two at a time */
function drawDrums(s) {
  const y = s.rig.base + DRUMS.y * BIG;
  for (let i = 0; i < 3; i++) {
    const at = part(s, (i - 1) * DRUMS.gap, DRUMS.z + 0.16);
    const runs = s.spin && s.spin.still <= i;
    const past = runs ? s.at[i] % 1 : 0;
    const n = Math.floor(s.at[i]) % FACES.length;
    const won = s.win > 0 && Math.sin(s.win * 22) > 0;
    if (won) fx.glow(at.x, y, at.z, 0.8 * BIG, LAMP, 0.5);
    emblem(at.x, y + (0.5 - past) * (runs ? 0.6 : 0), at.z, 0.43 * BIG, FACES[n], LAMP, runs ? 0.75 : 1);
    if (runs) emblem(at.x, y + 0.3 - past * 0.6, at.z, 0.3 * BIG, FACES[(n + 1) % FACES.length], LAMP, past * 0.6);
  }
}

export function tickSaint(dt) {
  tickPrizes(dt);
  const s = saint;
  if (!s) return;
  const { rig, x, z } = s;
  const p = G.player;
  s.t += dt;
  if (s.spin) spin(s, dt);
  s.win = Math.max(0, s.win - dt);
  s.shake = Math.max(0, (s.shake || 0) - dt);
  const near = Math.max(0, 1 - hypot(p.x - x, p.z - z) / 7);
  const side = Math.atan2(p.x - x, p.z - z) - s.yaw;
  rig.set(
    'head',
    0.1 + near * 0.16 + (s.win > 0 ? Math.sin(s.t * 14) * 0.08 : 0),
    Math.sin(side) * near * 0.55 + (s.shake > 0 ? Math.sin(s.shake * 26) * 0.3 : 0),
    Math.sin(s.t * 0.7) * 0.04,
  );
  rig.set('halo', 0, 0, Math.sin(s.t * 0.9) * 0.07 + (s.win > 0 ? Math.sin(s.t * 17) * 0.12 : 0));
  rig.u.uGlow.value = 0.7 + Math.sin(s.t * 2.6) * 0.1 + s.win * 0.4;
  rig.update(dt);
  fx.pool(x, z, 6.6, s.win > 0 ? LAMP : SEA, 0.3 + s.win * 0.15);
  const lamp = from(s, 0, 3.6);
  fx.lamp(lamp.x, 4.4, lamp.z, LAMP, 11, 0.6 + s.win * 0.5);
  if (Math.random() < 0.12) fx.mote(x + Math.random() * 3 - 1.5, 0.3, z + Math.random() * 3 - 1.5, SEA, 0.06, 1, 2);
  drawDrums(s);
}

/** the middle of a realm: a quiet chamber with nobody in it but the Saint */
export function buildSaint() {
  addSaint(0, 0, Math.PI / 4);
}
