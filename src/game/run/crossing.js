// A stretch of the Last Ferry's road. As long as the ferry sails, wave after wave comes for it, and more than half of
// the foes climb aboard; while it lies still they come in halves. Off the road lie hoards with something left in them.
// The host decides (fightCrossing); the ferry itself is in ferry.js, the last stand in laststand.js.
import { G } from '../../core/state.js';
import { audio, music } from '../../core/audio.js';
import { chance, hypot, pick, rnd } from '../../core/utils.js';
import { ROOM_TYPE } from '../../constants/rooms.js';
import { fx } from '../../render/fx.js';
import { besides } from '../../world/river.js';
import { heal } from '../combat/blows.js';
import { DEF } from '../foes/registry.js';
import { addInteractable, removeInteractable } from '../interactables.js';
import { CROWD } from '../party.js';
import { addAsh } from '../purse.js';
import { placeChoice, placeGift } from '../rewards/gifts.js';
import { canRaise } from '../rewards/registry.js';
import { rollBoonStar } from '../rewards/roll.js';
import { STARS } from '../boons.js';
import { plan } from '../rules.js';
import { dropGold } from '../setpieces.js';
import { GOING, awayFromFerry, berth, buildFerry, ferry, leadFerry, tickFerry } from './ferry.js';
import { drawHoard, showLoot } from './ferry-light.js';
import { PATIENCE, comesNow, halfOf, signOf } from './ferry-sums.js';
import { PERCH, spawnGroup } from './waves.js';
import { sink } from './sinking.js';
import { tr } from '../../lang/index.js';

/** no sky down there: how dark it is away from torches, heroes and the lamp of the ferry */
const DARK = { always: 0.82, gloom: 0.96 };
const BOARD = 0.55; // of the foes come for the ferry
const AWAY = 5; // metres between a new foe and every hero
const RING = [8, 17]; // and between it and the ferry
const LOST = 32; // metres from everybody at which a foe is given another place
/** the chamber of a realm whose waves come here, stretch by stretch */
const LIKE = [3, 4, 5];
const TWICE = 2; // times through the plan; whoever comes after that is worth nothing, so nobody waits for them
const NEAR = 20; // metres from which a hoard is pointed at
const SLOW = 1.8; // how much longer groups take while the ferry lies still

// ------------------------------------------------------------ while the screen is dark
/** the waves of this place, one after another; when all have come it begins again */
export function planCrossing(o) {
  const depth = o.leg * 2;
  const sign = signOf(o);
  const list = plan({ ...o, room: LIKE[o.leg - 1] ?? 6, depth, type: ROOM_TYPE.COMBAT, omen: sign.count ? { count: sign.count } : null }); // prettier-ignore
  if (sign.crown) {
    list.forEach((wave, i) => {
      const strong = wave.find((f) => !f.elite && DEF[f.id].cost >= 1);
      if (i % 2 && strong) strong.elite = true;
    });
  }
  return list;
}

export function planOf(r) {
  const { foes, sign } = r.course;
  const [realm, theme] = foes;
  return planCrossing({ realm, theme, sign, leg: r.leg, vows: G.save.vows, diff: r.diff, heads: G.net.heads });
}

export function buildCrossing(r) {
  r.plan = planOf(r);
  r.waves = 0; // nobody knows how many
  buildFerry(r);
  layHoards();
  layGifts(r, G.arena.spots.gifts);
}

/** all three before the first stretch, later one of three */
export function layGifts(r, spots) {
  const at = spots.map(({ x, z }) => [x, z]);
  if (r.leg === 1) {
    const l = [
      { kind: 'boon', star: r.first || rollBoonStar([]) },
      { kind: 'temper' },
      { kind: 'boon', star: rollBoonStar([]) },
    ];
    at.forEach(([x, z], i) => placeGift(x, z, l[i]));
    return;
  }
  const star = rollBoonStar([]);
  const plain = [{ kind: 'heart' }];
  if (r.tempers < 3) plain.push({ kind: 'temper' });
  if (canRaise()) plain.push({ kind: 'dust' });
  const other = pick(Object.keys(STARS).filter((s) => s !== star));
  placeChoice(at, [{ kind: 'boon', star, bonus: 0.2 }, pick(plain), { kind: 'boon', star: other }], 'voyage');
}

/** what lies in a hoard. The first two always hold a gift and a heart, so that looking for them is worth it */
const LOOT = [
  () => ({ word: 'gift', give: () => G.run.carry.push({ kind: 'boon', star: rollBoonStar([]) }) }),
  () => ({ word: 'heart', give: () => heal(G.player.maxHp * 0.35) }),
  () => ({ word: 'gold', give: (q) => dropGold(q.x, q.z, 45) }),
  () => ({ word: 'ash', give: () => addAsh(8) }),
];

/** everybody finds their own share in it, so nobody has to be told */
function layHoards() {
  const A = G.arena;
  const { coves } = A.river;
  if (!coves.length) return;
  const parts = A.herd('hoard', coves.length);
  coves.forEach((q, i) => {
    A.moveProp(parts, q.x, A.hAt(q.x, q.z), q.z, Math.PI / 4 + rnd() - 0.5, 1, i);
    A.obs.push({ x: q.x, z: q.z, r: 0.95, y: A.hAt(q.x, q.z), h: 1.4 });
    const loot = LOOT[i % LOOT.length]();
    const hoard = addInteractable({
      x: q.x,
      z: q.z,
      r: 2.5,
      own: 1,
      mark: '',
      label: tr('voyage.hoard.name'),
      sub: tr('voyage.hoard.d'),
      draw() {
        // looking for them is part of the voyage, so nothing points at one that is still far away
        hoard.mark = hypot(G.player.x - q.x, G.player.z - q.z) < NEAR ? 'purse' : '';
        drawHoard(q);
      },
      act() {
        q.empty = true;
        removeInteractable(hoard);
        loot.give(q);
        showLoot(q);
        G.ui.roomTag(tr(`voyage.hoard.${loot.word}`));
      },
    });
  });
  A.nav();
}

// ------------------------------------------------------------ host
/** every frame of the fight; true when the ferry lies at the lock and nobody is left */
export function fightCrossing(r, live, dt = G.dt) {
  if (leadFerry(r, dt)) {
    sink();
    return false;
  }
  const F = r.ferry;
  const left = live + r.pend;
  if (F.going === GOING.THERE) return !left;
  callBack();
  sendWaves(r, left, F.going === GOING.SAIL || (F.going === GOING.DRY && F.dryT > PATIENCE));
  return false;
}

/** full: a whole wave, not half of one */
export function sendWaves(r, left, full) {
  const wave = r.plan[r.wave % r.plan.length];
  const group = full ? wave : halfOf(wave);
  const waited = r.fightT - (r.lastWave ?? -99);
  if (!comesNow({ left, more: group.length, waited, crowd: CROWD, slow: full ? 1 : SLOW })) return;
  r.lastWave = r.fightT;
  r.wave++;
  const idle = r.wave > r.plan.length * TWICE;
  if (r.wave > 1) audio.play('wave', { v: 0.6 });
  music.target = full ? 1 : 0.7;
  spawnGroup(
    group,
    (o) => aroundFerry(PERCH.includes(o.id) && chance(0.6)),
    (foe) => {
      // those who seize a hero have no use for planks
      foe.boards = !foe.def.heads && chance(BOARD);
      if (idle) foe.minion = true;
    },
  );
}

/** somewhere near the ferry, away from every hero, and never beyond a sluice that is still shut */
export function aroundFerry(high) {
  const A = G.arena;
  const heroes = (G.net.heroes || [G.player]).filter((h) => !h.dead);
  const shut = A.river.sluices[ferry().stop]?.s ?? 1e9;
  let best = null;
  let least = 1e9;
  for (let i = 0; i < 40; i++) {
    const k = A.cells[(rnd() * A.cells.length) | 0];
    const q = { x: A.X(k), z: A.Z(k) };
    const d = awayFromFerry(q);
    const near = Math.min(...heroes.map((h) => hypot(q.x - h.x, q.z - h.z)));
    // how far it is from being a good place
    const off =
      Math.max(0, RING[0] - d, d - RING[1]) +
      Math.max(0, AWAY - near) * 2 +
      (high && i < 20 && A.hc[k] < 0.9 ? 3 : 0) +
      (A.free(q.x, q.z, 0.9) ? 0 : 50) +
      (besides(A.river.path, q.x, q.z).s > shut - 2 ? 60 : 0);
    if (!off) return q;
    if (off < least) [best, least] = [q, off];
  }
  return best || { x: berth().x, z: berth().z };
}

/** a foe that was left behind comes up again closer by, or nobody would ever see the last of it */
function callBack() {
  for (const e of G.enemies) {
    if (e.dead || e.ghost || e.captive || awayFromFerry(e) < LOST) continue;
    if ((G.net.heroes || [G.player]).some((h) => !h.dead && hypot(h.x - e.x, h.z - e.z) < LOST * 0.6)) continue;
    const q = aroundFerry(false);
    Object.assign(e, { x: q.x, z: q.z, x0: q.x, z0: q.z, gy: G.arena.hAt(q.x, q.z), ghost: true, spawnT: 0.85 });
  }
}

// ------------------------------------------------------------ everybody
export function tickCrossing(r, dt) {
  tickFerry(r, dt);
  if (!ferry()) return;
  const gloom = signOf(r.course).dark;
  G.darkT = gloom ? DARK.gloom : DARK.always;
  fx.haven(berth().x, berth().z, gloom ? 9 : 12);
}
