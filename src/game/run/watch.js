// A watch of the Vigil: one lamp, five waves and a guardian. Every foe that falls feeds the lamp, and whoever stays
// outside its light is bitten by the dark. The next wave does not wait for the last one to be over. The host decides
// (fightWatch); how the lamp burns and what the dark does to the hero of this screen is worked out on every machine
// (tickWatch). The sums are in vigil-light.js, what is seen and heard in watch-light.js.
import { G } from '../../core/state.js';
import { audio, music } from '../../core/audio.js';
import { on } from '../../core/events.js';
import { chance, damp, hypot, pick } from '../../core/utils.js';
import { REALM_ORDER, ROOMS_PER_REALM, ROOM_STATE, ROOM_TYPE } from '../../constants/rooms.js';
import { drain } from '../afflict.js';
import { STARS } from '../boons.js';
import { MINIS } from '../bosses.js';
import { spawnFoe } from '../foes/spawn.js';
import { addInteractable } from '../interactables.js';
import { CROWD } from '../party.js';
import { packGifts, placeChoice, placeGift } from '../rewards/gifts.js';
import { canRaise } from '../rewards/registry.js';
import { rollBoonStar } from '../rewards/roll.js';
import { diff, plan } from '../rules.js';
import {
  BITE,
  FULL,
  QUARTER,
  bitesBetween,
  burnt,
  fed,
  oilIn,
  quartersLost,
  reachOf,
  strayedFor,
} from './vigil-light.js';
import { DARK, darken, drawLamp, showBite, showFlare, showLit } from './watch-light.js';
import { PERCH, spawnGroup, worth } from './waves.js';
import { tr } from '../../lang/index.js';

/** the chambers of a realm whose waves make up a watch: two of the first and three of the second */
const LIKE = [3, 6];
const FEW = 2; // so many foes are left when the next wave comes
const LATE = 30; // seconds after which it comes anyway
const AWAY = 5; // metres between a new foe and every hero
const EDGE = 1; // and between a new foe and the light
/** what a vote for the lamp is called among the votes for doors (net/coop/gates.js) */
export const LAMP = 7;

/** @param {{ realm: string, theme: string, vows: object, diff: string, heads: number }} o as for plan() */
export function planWatch(o) {
  const above = REALM_ORDER.indexOf(o.realm) * ROOMS_PER_REALM;
  return LIKE.flatMap((room) => plan({ ...o, room, depth: above + room, type: ROOM_TYPE.COMBAT }));
}

/** does the next group come now? left: foes that stand or are about to; more: those who would come */
export const isDue = (left, more, waited) => left <= FEW || (waited > LATE && left + more <= CROWD);

const here = () => (G.run?.type === ROOM_TYPE.VIGIL ? G.run.lamp : null);

// ------------------------------------------------------------ while the screen is dark
export function buildWatch(r) {
  const realm = REALM_ORDER[r.realm];
  r.plan = planWatch({ realm, theme: r.themes[r.realm][0], vows: G.save.vows, diff: r.diff, heads: G.net.heads });
  r.waves = r.plan.length;
  r.lamp = {
    lit: false,
    oil: FULL,
    low: FULL, // the least there was in this watch
    reach: reachOf(FULL),
    since: 0, // r.fightT when the last group came
    guardian: null,
    quarters: 0, // of the guardian that have fed the lamp
    strayed: 0, // seconds the hero of this screen has been in the dark
    gloom: 0,
  };
  const A = G.arena;
  const [x, z] = A.spots.lamp;
  A.prop('hlamp', x, z, Math.PI / 4, 2, 0.75);
  A.nav();
  addInteractable({
    x,
    z,
    r: 3,
    own: 1,
    mark: 'lantern',
    label: tr('vigil.lamp'),
    sub: tr('vigil.lightIt'),
    draw: () => drawLamp(x, z, here()),
    act: () => G.net.vote(LAMP) || kindle(),
  });
  layGifts(r, A.spots.gifts);
}

/** all three before the first watch, later one of three */
function layGifts(r, spots) {
  if (r.watch === 1) {
    const l = [
      { kind: 'boon', star: r.first || rollBoonStar([]) },
      { kind: 'temper' },
      { kind: 'boon', star: rollBoonStar([]) },
    ];
    spots.forEach(([x, z], i) => placeGift(x, z, l[i]));
    return;
  }
  const star = rollBoonStar([]);
  const plain = [{ kind: 'heart' }];
  if (r.tempers < 3) plain.push({ kind: 'temper' });
  if (canRaise()) plain.push({ kind: 'dust' });
  const other = pick(Object.keys(STARS).filter((s) => s !== star));
  placeChoice(spots, [{ kind: 'boon', star, bonus: 0.2 }, pick(plain), { kind: 'boon', star: other }], 'vigil');
}

// ------------------------------------------------------------ host
/** the lamp is lit, by the hero alone or when everybody is ready, and the dark has noticed */
export function kindle() {
  const r = G.run;
  if (!here() || r.state !== ROOM_STATE.QUIET) return;
  r.state = ROOM_STATE.FIGHT;
  r.t = 0;
  audio.play('battle', { v: 0.8 });
}

/** every frame of the fight; true when it is won */
export function fightWatch(r, live) {
  const L = r.lamp;
  if (L.guardian) {
    const lost = quartersLost(L.guardian.hp, L.guardian.maxHp);
    if (lost > L.quarters) {
      feed(L, QUARTER * (lost - L.quarters));
      L.quarters = lost;
    }
    return L.guardian.dead;
  }
  const left = live + r.pend;
  const last = r.wave >= r.waves;
  if (!isDue(left, last ? 1 : r.plan[r.wave].length, r.fightT - L.since)) return false;
  L.since = r.fightT;
  if (last) callGuardian(r);
  else send(r.plan[r.wave++]);
  if (r.wave > 1) audio.play('wave', { v: 0.75 });
  tellOil(L);
  return false;
}

function send(wave) {
  const all = wave.reduce((n, f) => n + worth(f), 0);
  spawnGroup(
    wave,
    (o) => outside(PERCH.includes(o.id) && chance(0.6)),
    (foe) => {
      foe.oil = oilIn(worth(foe), all);
    },
  );
}

/** somewhere the light does not reach, away from every hero */
function outside(high) {
  const L = here();
  const [x, z] = G.arena.spots.lamp;
  const heroes = (G.net.heroes || [G.player]).filter((h) => !h.dead);
  let best = null;
  let far = -1;
  for (let i = 0; i < 24; i++) {
    const q = G.arena.randomPoint(1.1, null, 0, high && i < 12 ? 'high' : '');
    const d = Math.min(
      hypot(q.x - x, q.z - z) - L.reach - EDGE,
      ...heroes.map((h) => hypot(q.x - h.x, q.z - h.z) - AWAY),
    );
    if (d >= 0) return q;
    if (!best || d > far) [best, far] = [q, d];
  }
  return best;
}

function callGuardian(r) {
  const at = outside(false);
  const foe = spawnFoe(MINIS[REALM_ORDER[r.realm]], at.x, at.z);
  G.net.guardian(foe);
  meetGuardian(foe);
}

function feed(L, oil) {
  L.oil = fed(L.oil, oil);
  tellOil(L);
}

const tellOil = (L) => G.net.oil(L.oil, G.run.wave);

/** a guest hears how much there is, and which wave has come */
export function hearOil(oil, wave) {
  if (!here()) return;
  here().oil = oil;
  G.run.wave = wave;
}

on('foeKilled', (foe) => {
  if (foe.oil && here()) feed(here(), foe.oil);
});

// ------------------------------------------------------------ everybody
export function meetGuardian(foe) {
  if (!here()) return;
  here().guardian = foe;
  G.bosses = [foe];
  music.target = 1;
  G.ui.bossCard(foe.def.name, tr('run.updateRun.guardianOfTheWay'));
  audio.play('roar', { v: 0.7 });
}

/** the lamp burns down, and the dark goes for whoever has left its light */
export function tickWatch(r, dt) {
  const L = r.lamp;
  if (!L) return;
  if (r.state === ROOM_STATE.FIGHT) {
    if (!L.lit) begin(r, L);
    L.oil = burnt(L.oil, r.watch, diff().burn, dt);
    L.low = Math.min(L.low, L.oil);
    stray(r, L, dt);
  } else {
    L.gloom = 0;
  }
  L.reach = damp(L.reach, reachOf(L.oil), 4, dt);
  darken(L, r);
}

function begin(r, L) {
  const [x, z] = G.arena.spots.lamp;
  L.lit = true;
  packGifts();
  const lamp = G.interactables.find((it) => it.mark === 'lantern');
  if (lamp) Object.assign(lamp, { mark: '', r: 0 }); // it still burns, but there is nothing more to do with it
  music.target = 0.8;
  showLit(x, z);
  G.ui.roomTag(tr('vigil.lit'));
}

function stray(r, L, dt) {
  const p = G.player;
  const [x, z] = G.arena.spots.lamp;
  const dark = !p.dead && !p.captor && hypot(p.x - x, p.z - z) > L.reach;
  const before = L.strayed;
  L.strayed = p.dead ? 0 : strayedFor(before, dark, dt);
  L.gloom = dark ? DARK.gloom : 0;
  if (!dark) return;
  const bites = bitesBetween(before, L.strayed);
  if (!bites) return;
  drain(p, bites * BITE.life, showBite(p));
  if (!G.save.seen.dark) {
    G.save.seen.dark = 1;
    G.ui.toast(tr('vigil.dark.name'), tr('vigil.dark.d'));
  }
}

/** the guardian is down: the lamp flares up, and whatever is left burns with it */
export function endWatch(r) {
  const [x, z] = G.arena.spots.lamp;
  r.lamp.oil = FULL;
  r.lamp.guardian = null;
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.hp = 0;
    e.dead = true;
    e.deadT = 0;
  }
  showFlare(x, z);
}
