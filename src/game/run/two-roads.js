// Two Roads: a place for several heroes (its map: src/world/roads.js). Every wave but the last is shared out over two
// roads, and the foes of a road wait until somebody walks it. When a road is clear its lamp can be lit; when both
// burn, the way into the court is free, and the last wave comes as soon as somebody enters it. One hero alone can do
// all of it, one road after the other. The host decides (fightRoads); showClear and showLit happen on every machine.
import { G, later } from '../../core/state.js';
import { audio, music } from '../../core/audio.js';
import { ROOM_STATE } from '../../constants/rooms.js';
import { within } from '../../world/field.js';
import { DEF } from '../foes/registry.js';
import { addInteractable } from '../interactables.js';
import { drawGate, drawLamp, showGateFall, showLampLit } from './road-lights.js';
import { planWaves, spawnGroup } from './waves.js';
import { tr } from '../../lang/index.js';

/** seconds after which the foes of the second road come looking, if nobody has walked it */
export const HUNT = 12;
const CROWN = 1.8; // a crowned foe counts for this many
const AWAY = 7; // metres between a new foe and every hero

const worth = (f) => DEF[f.id].cost * (f.elite ? CROWN : 1);

/** a wave in two halves that are worth about the same */
export function shareOut(wave, value = worth) {
  const halves = [[], []];
  const sum = [0, 0];
  for (const f of [...wave].sort((a, b) => value(b) - value(a))) {
    const i = sum[1] < sum[0] ? 1 : 0;
    halves[i].push(f);
    sum[i] += value(f);
  }
  return halves;
}

/** should the foes of this road appear? other: when somebody first set foot on the other road, or null */
export const wakes = (walked, other, now) => walked || (other !== null && now - other > HUNT);

const roads = () => G.run?.roads;
const allLit = (r) => r.roads.every((road) => road.lit);

// ------------------------------------------------------------ while the screen is dark
export function buildRoads(r) {
  planWaves();
  const A = G.arena;
  r.roads = null;
  r.court = false;
  if (!A.roads) return; // no such map could be drawn: an ordinary fight
  const halves = r.plan.slice(0, -1).map((wave) => shareOut(wave));
  r.roads = A.roads.map((_, i) => ({
    groups: halves.map((h) => h[i]).filter((g) => g.length),
    sent: 0, // groups that have come
    coming: 0, // foes that are about to appear
    woken: null, // r.fightT when somebody first walked it
    clear: false,
    lit: false,
  }));
  A.roads.forEach((road, i) => {
    A.prop('hlamp', road.lamp.x, road.lamp.z, Math.PI / 4, 1.25, 0.45);
    road.shut = { ...road.gate, y: A.hAt(road.gate.x, road.gate.z), h: 3 };
    A.obs.push(road.shut);
    addInteractable((road.use = lampAt(road, i)));
    addInteractable({ x: road.gate.x, z: road.gate.z, r: 0, draw: () => road.shut && drawGate(road.shut) });
  });
  A.nav();
  const here = r.depth;
  later(3.4, () => {
    if (r.depth === here) G.ui.roomTag(tr('run.roads.start'));
  });
}

const lampAt = (road, i) => ({
  ...road.lamp,
  r: 2.6,
  own: 1,
  mark: 'lantern',
  label: tr(`run.roads.${road.name}`),
  sub: tr('run.roads.notYet'),
  draw: () => drawLamp(road.lamp, roads()?.[i]),
  act() {
    if (!roads()[i].clear) audio.play('uiNo', { v: 0.5 });
    else if (!G.net.light(i)) lightLamp(i);
  },
});

// ------------------------------------------------------------ host
/** every frame of the fight; true when it is won */
export function fightRoads(r, live) {
  const A = G.arena;
  const heroes = (G.net.heroes || [G.player]).filter((h) => !h.dead);
  const walked = (boxes) => heroes.some((h) => within(boxes, h.x, h.z));
  r.roads.forEach((road, i) => {
    if (road.clear) return;
    if (road.woken === null) {
      if (!wakes(walked(A.roads[i].areas), r.roads[1 - i].woken, r.fightT)) return;
      road.woken = r.fightT;
    }
    const left = road.coming + G.enemies.filter((e) => !e.dead && e.road === i).length;
    if (road.sent < road.groups.length) {
      if (left <= (road.sent ? 1 : 0)) send(r, road, i, heroes);
    } else if (!left) {
      showClear(i);
      G.net.lamp(i, 'clear');
    }
  });
  if (!r.court) {
    if (allLit(r) && walked([A.court])) wakeCourt(r, heroes);
    return false;
  }
  return !live && !r.pend;
}

function send(r, road, i, heroes) {
  const group = road.groups[road.sent++];
  road.coming += group.length;
  spawnGroup(
    group,
    () => G.arena.pointIn(G.arena.roads[i].areas, 1, heroes, AWAY),
    (foe) => {
      foe.road = i;
      road.coming--;
    },
  );
  if (road.sent > 1) audio.play('wave', { v: 0.6 });
}

function wakeCourt(r, heroes) {
  r.court = true;
  r.wave = r.waves;
  music.target = 1;
  audio.play('wave', { v: 0.85 });
  spawnGroup(r.plan.at(-1), () => G.arena.pointIn([G.arena.court], 1.1, heroes, 5));
}

/** somebody uses the lamp of a clear road */
export function lightLamp(i) {
  const road = roads()?.[i];
  if (!road?.clear || road.lit || G.run.state !== ROOM_STATE.FIGHT) return;
  showLit(i);
  G.net.lamp(i, 'lit');
}

// ------------------------------------------------------------ everybody
export function showClear(i) {
  const road = roads()?.[i];
  if (!road || road.clear) return;
  road.clear = true;
  const { use, name } = G.arena.roads[i];
  use.sub = tr('run.roads.lightIt');
  G.ui.roomTag(tr(`run.roads.${name}Clear`));
  audio.play('ready', { v: 0.7 });
}

export function showLit(i) {
  const road = roads()?.[i];
  if (!road || road.lit) return;
  road.clear = road.lit = true;
  const { use, lamp } = G.arena.roads[i];
  use.mark = '';
  use.r = 0;
  showLampLit(lamp);
  if (!allLit(G.run)) return;
  for (const q of G.arena.roads) {
    showGateFall(q.shut);
    G.arena.remove(q.shut);
    q.shut = null;
  }
  G.ui.roomTag(tr('run.roads.open'));
}
