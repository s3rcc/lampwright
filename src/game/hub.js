// The Lamphouse isle while you are home: stations, the people and what they ask for, lamps to light, crates
// to find, and the fires that keep the place alive.
// The ground plan is world/isle.js. Errands are quests.js. Nothing here fights back except straw.
import { G, later } from '../core/state.js';
import { store } from '../core/save.js';
import { audio, music } from '../core/audio.js';
import { fx } from '../render/fx.js';
import { FLOW } from '../render/flow.js';
import { gateLight } from './lights.js';
import { R } from '../render/renderer.js';
import { STATION, DUMMY, SPAWN, TOWER, LAMPS, CRATES, PLACE, placeAt, nearSpire } from '../world/isle.js';
import { Player } from './player.js';
import { C } from './combat/colors.js';
import { spawnFoe } from './foes/spawn.js';
import { addInteractable, removeInteractable } from './interactables.js';
import { startMode } from './modes.js';
import { placeHero, setArena, transition } from './scene.js';
import { playScene } from './scenes/play.js';
import { MOMENT } from './scenes/registry.js';
import { GAME_MODE } from '../constants/modes.js';
import { settleFolk, newcomer } from './folk.js';
import { bloom, track, running, stateOf } from './quests.js';
import { emblem } from '../ui/icons.js';
import { rgb, rand, chance, hypot, damp, clamp } from '../core/utils.js';
import { tr } from '../lang/index.js';

const HOT = rgb(0xff6a24);
const WARM = rgb(0xffb45a);
const BLUE = rgb(0x9ab8ff);
const RED = rgb(0xff3a2a);

/** label, what it is for, colour, icon over it, map mark, height of the icon and of the name */
const DO = {
  gate: [tr('hub.do.gate.0'), tr('hub.do.gate.1'), 0xffd060, 'gate', 'gate', 4.6, 5.2, () => openGate()],
  armoury: [
    tr('hub.do.armoury.0'),
    tr('hub.do.armoury.1'),
    0xff9a5a,
    'attack',
    'armoury',
    3.2,
    3.8,
    () => G.ui.armoury(),
  ],
  cards: [tr('hub.do.cards.0'), tr('hub.do.cards.1'), 0x9ab8ff, 'dust', 'orrery', 4.6, 5.2, () => G.ui.cards()],
  vows: [tr('hub.do.vows.0'), tr('hub.do.vows.1'), 0xff5a6a, 'elite', 'vow', 3.2, 3.8, () => G.ui.vows()],
  novas: [tr('hub.do.novas.0'), tr('hub.do.novas.1'), 0xffb040, 'nova', 'brazier', 3.3, 3.9, () => G.ui.novas()],
  ledger: [tr('hub.do.ledger.0'), tr('hub.do.ledger.1'), 0xb8f060, 'event', 'ledger', 3.4, 4, () => G.ui.ledger()],
  errands: [tr('hub.do.errands.0'), tr('hub.do.errands.1'), 0xffe0a0, 'quest', 'quest', 3.3, 3.9, () => G.ui.errands()],
  spire: [
    tr('hub.do.spire.0'),
    tr('hub.do.spire.1'),
    0xff5a2a,
    'spire',
    'spire',
    5.2,
    6,
    () => G.ui.climb((options) => setOff(GAME_MODE.SPIRE, options)),
  ],
  vigil: [
    tr('vigil.station.name'),
    tr('vigil.station.d'),
    0xffd060,
    'cast',
    'lantern',
    4.4,
    5,
    () => G.ui.vigil((level) => startMode(GAME_MODE.VIGIL, { level })),
  ],
  voyage: [
    tr('voyage.station.name'),
    tr('voyage.station.d'),
    0x8fd8d8,
    'anchor',
    'anchor',
    3.4,
    4,
    () => G.ui.voyage((level) => startMode(GAME_MODE.VOYAGE, { level })),
  ],
};

/** who comes home from here stands beside it: steps from the station. Everybody else wakes in the court */
const DOORSTEP = { spire: [2.6, 2.6], vigil: [-1.8, 1.8], voyage: [-1.6, -1.6] };

/** a few steps for the camera, then the run. With friends in the room nobody waits for them */
const setOff = (mode, options) => {
  const go = () => startMode(mode, options);
  if (G.net.on) go();
  else playScene(MOMENT.LEAVE, go, { stay: true, facts: { spire: mode === GAME_MODE.SPIRE } });
};

/** the door down: first the choice of the night, then the descent */
export const openGate = () => G.ui.descend((level) => setOff(GAME_MODE.DESCENT, { level }));

const near = (x, z, d = 24) => {
  const f = R.focus;
  return G.mode === 'title' || hypot(f.x - x, f.z - z) < d;
};

const own = () => {
  const q = (G.save.quests ||= {});
  q.lamps ||= [];
  q.crates ||= [];
  return q;
};

export function enterHub(title) {
  const s = G.save;
  G.run = null;
  G.runStats = null;
  G.hubFight = true;
  G.maxAtk = 0;
  G.player?.rig.free();
  const p = (G.player = new Player(s.hero));
  G.mode = title === true ? 'title' : 'hub';
  const a = setArena({ realm: 'hub', kind: 'hub', seed: 77, orn: [0, 0, 5.4], has: bloom(), keepAs: 'isle' });
  music.set('hub');
  music.target = 0.3;
  audio.duckTo(1);
  for (const k in STATION) {
    const [prop, x, z, yaw, sc, r] = STATION[k];
    if (prop) a.prop(prop, x, z, yaw, sc, r);
    station(k, x, z);
  }
  lamps(a);
  crates(a);
  for (const [x, z] of DUMMY) spawnFoe('dummy', x, z, { quick: true }).yaw = 0.8;
  settleFolk();
  const step = DOORSTEP[title];
  G.ui.hush();
  if (step) {
    placeHero(p, STATION[title][1] + step[0], STATION[title][2] + step[1]);
  } else {
    placeHero(p, ...SPAWN);
  }
  G.hub = { shot: null, w: 0, at: 'court', title: title === true, t: title === 'back' ? 3 : 0 };
  R.zoomT = R.zoom = 1.1;
  if (title === true) {
    G.ui.title();
    G.shot = { x: -15, y: 0.5, z: 4, d: 92, pitch: 0.6, yaw: Math.PI / 4, w: 1 };
  } else if (title !== 'back') {
    if (!step) G.ui.hubEnter();
    const c = newcomer();
    if (c)
      later(3.4, () =>
        G.ui.toast(tr('hub.enterHub.isHere', { name: c.name }), tr('hub.enterHub.in', { home: c.home[3] })),
      );
  }
}

/** a bed has come up: blink, and it is in flower */
export function rebloom() {
  const p = G.player;
  const x = p.x;
  const z = p.z;
  transition(() => {
    enterHub('back');
    placeHero(p === G.player ? p : G.player, x, z);
  });
}

function station(k, x, z) {
  const [label, sub, col, ic, mark, y, top, act] = DO[k];
  const c = rgb(col);
  const out = k === 'gate' ? 0.9 : k === 'spire' ? 0.5 : 0;
  const it = {
    x: x + out,
    z: z + out,
    r: k === 'spire' ? 3.2 : 2.7,
    label,
    sub,
    act,
    mark,
    top,
    big: k === 'gate' || k === 'spire',
  };
  it.draw = () => {
    if (!near(x, z)) return;
    const on = G.interact === it;
    const t = G.time;
    fx.pool(x, z, 2.8, c, on ? 0.7 : 0.35);
    if (!G.cine?.whole) fx.glow(x, y, z, 0.95, c, 0.4);
    emblem(x, y + Math.sin(t * 1.8 + x) * 0.08, z, on ? 0.66 : 0.54, ic, c);
    if (k === 'gate') {
      gateLight(x, z, c, 1.1, 1.1, on ? 1.3 : 1);
    }
    if (k === 'novas') {
      fx.lamp(x, 2, z, C.ember, 5.5, 1 + Math.sin(t * 11) * 0.15);
      if (chance(0.7)) {
        fx.burst({
          n: 1,
          x,
          z,
          y: 1.45,
          rad: 0.35,
          c: C.ember,
          sp: 0.4,
          up: 3,
          grav: -2,
          life: 0.7,
          kind: 0,
          size: 0.2,
        });
      }
    }
    if (k === 'cards') {
      fx.lamp(x, 2.6, z, BLUE, 6, 0.9);
      if (chance(0.2)) fx.mote(x + rand(-2, 2), rand(0.3, 3), z + rand(-2, 2), BLUE, 0.05, 2, 0.4);
    }
    if (k === 'vigil') fx.lamp(x, 2.4, z, C.gold, 7, 1 + Math.sin(t * 7.3) * 0.08);
    if (k === 'spire') {
      fx.lamp(x + 0.8, 1.6, z + 0.8, HOT, 9, 1.7 + Math.sin(t * 5) * 0.2);
      gateLight(x - 0.4, z - 0.4, HOT, 1, 1, on ? 1.3 : 1);
    }
  };
  addInteractable(it);
}

// ------------------------------------------------------------ little things to do on the way
function lamps(a) {
  const all = stateOf('rounds') === 'done';
  const l = own().lamps;
  LAMPS.forEach(([x, z], i) => {
    a.prop('hlamp', x, z, 0.8, 1, 0.36);
    const lit = () => all || l.includes(i) || stateOf('rounds') === 'done';
    const it = {
      x,
      z,
      r: 2,
      label: tr('hub.lamps.houseLamp'),
      sub: tr('hub.lamps.coldForYears'),
      lampOf: i,

      act() {
        l.push(i);
        fx.wave(x, z, 3, C.gold, 0.5);
        fx.burst({ n: 18, x, z, y: 1.9, c: C.gold, sp: 4, up: 4, life: 0.7 });
        fx.light(x, 2, z, C.gold, 9, 0.6, 4);
        audio.play('fire', { v: 0.6, p: 1.3 });
        track('lamp');
        removeInteractable(it);
        store();
      },
    };
    addInteractable({
      x: 1e4,
      z: 1e4,
      r: 0,

      draw() {
        const open = running('rounds') && !lit();
        const k = G.interactables.indexOf(it);
        if (open && k < 0) {
          it.mark = 'quest';
          it.own = 1;
          addInteractable(it);
        }
        if (!near(x, z)) return;
        if (lit()) {
          fx.pool(x, z, 4, WARM, 0.5);
          fx.glow(x, 1.92, z, 1.1, WARM, 0.8 + Math.sin(G.time * 6 + i) * 0.06);
          fx.lamp(x, 2.1, z, WARM, 6.5, 1.1);
        } else if (open) {
          fx.rune(x, z, 1.1, C.gold, 0.7 + Math.sin(G.time * 3) * 0.2, 1, 0.5);
          if (chance(0.12)) fx.mote(x + rand(-0.4, 0.4), 0.3, z + rand(-0.4, 0.4), C.gold, 0.06, 1.4, 1.2);
        }
      },
    });
  });
}

function crates(a) {
  const l = own().crates;
  CRATES.forEach(([x, z], i) => {
    let shown = null;
    const it = {
      x,
      z,
      r: 1.9,
      label: tr('hub.crates.aCrateWashedUp'),
      sub: tr('hub.crates.wherrysMarkIsOn'),
      mark: 'quest',
      own: 1,

      act() {
        l.push(i);
        audio.play('pickup', { v: 0.7 });
        fx.burst({ n: 14, x, z, y: 0.6, c: WARM, sp: 3, up: 4 });
        track('crate');
        removeInteractable(it);
        if (shown) shown.at = G.time;
        store();
      },
    };
    addInteractable({
      x: 1e4,
      z: 1e4,
      r: 0,

      draw() {
        const open = running('cargo') && !l.includes(i);
        if (open && !shown) {
          shown = { at: 0 };
          addInteractable(it);
        }
        if (!open || !near(x, z)) return;
        const y = 0.75 + Math.sin(G.time * 2 + i) * 0.06;
        fx.pool(x, z, 1.6, WARM, 0.6);
        fx.glow(x, y, z, 1.1, WARM, 0.35);
        emblem(x, y, z, 0.62, 'crate', WARM);
        if (chance(0.15)) fx.mote(x + rand(-0.5, 0.5), 0.2, z + rand(-0.5, 0.5), C.gold, 0.06, 1.4, 1.1);
      },
    });
  });
}

// ------------------------------------------------------------ every frame at home
/** the Great Lamp burns higher the more you have done */
const pride = () => {
  const s = G.save;
  return clamp(
    0.5 +
      s.wins * 0.12 +
      Object.keys(s.bossKills || {}).length * 0.03 +
      Object.keys(s.quests?.done || {}).length * 0.02,
    0.5,
    1.5,
  );
};

export function updateHub(dt) {
  const h = G.hub;
  const p = G.player;
  const t = G.time;
  if (!h || !p) return;
  h.t += dt;
  if (h.last !== Math.floor(h.t)) {
    h.last = Math.floor(h.t);
    h.pride = pride();
  }
  const k = h.pride || 0.6;
  // the Great Lamp: a living flame in the middle of everything
  if (near(0, 0, 26)) {
    fx.pool(0, 0, 9, WARM, 0.35);
    fx.glow(0, 2.1 + k * 0.4, 0, 2.6 * k + 0.6, WARM, 0.75);
    fx.glow(0, 1.8, 0, 1.2 * k + 0.4, C.gold, 0.9);
    fx.lamp(0, 3, 0, WARM, 13, 1.7 + Math.sin(t * 9) * 0.12);
    for (let i = 0; i < 2; i++) {
      if (chance(0.75)) {
        fx.burst({
          n: 1,
          x: rand(-0.4, 0.4),
          z: rand(-0.4, 0.4),
          y: 1.4,
          rad: 0.3,
          c: chance(0.3) ? C.gold : C.ember,
          sp: 0.5,
          up: 3.4 * k + 1,
          grav: -2.6,
          life: 0.75 + k * 0.3,
          kind: 0,
          size: 0.34 * k + 0.14,
        });
      }
    }
    if (chance(0.3)) fx.mote(rand(-1, 1), 2.4, rand(-1, 1), C.gold, 0.07, 2.6, 2);
  }
  // the forge breathes, and rings when Hobb is home
  if (near(0.6, -18.4)) {
    const b = 0.8 + Math.sin(t * 2.2) * 0.25;
    fx.glow(0.6, 1.5, -18, 2.4, HOT, 0.45 * b);
    fx.pool(0.6, -16.4, 4.4, HOT, 0.5 * b);
    fx.lamp(0.6, 2, -16.8, HOT, 9, 1.5 * b);
    if (chance(0.35)) fx.mote(0.6 + rand(-1.2, 1.2), 1.4, -18 + rand(-0.4, 0.4), HOT, 0.07, 1.4, 2.2);
  }
  tower(h, p, dt, t);
  // where am I: a name as you walk in
  if (G.mode !== 'hub' || G.swap) return;
  const at = placeAt(p.x, p.z);
  if (at && at !== h.at) {
    h.at = at;
    const P = PLACE[at];
    if (h.t > 3.5 && !G.ui.busy) G.ui.placeTag(P.name, P.sub, P.hot);
    if (at === 'spire' && !G.save.quests.sawSpire) {
      G.save.quests.sawSpire = 1;
      audio.play('roar', { v: 0.35, p: 0.6 });
      fx.shake(0.4);
      store();
    }
  }
}

function tower(h, p, dt, t) {
  const [X, Z] = TOWER;
  const tw = nearSpire(p.x, p.z);
  const show = G.mode === 'title' || tw > 0 || hypot(p.x - X, p.z - Z) < 40;
  if (show) {
    fx.shaft(X, 22, Z, 4.2, 44, HOT, 1.6);
    fx.ray(FLOW.light, X, 22, Z, X, 52, Z, 0.9, C.gold, HOT, 0.8 + Math.sin(t * 3) * 0.1);
    fx.glow(X, 25, Z, 7, HOT, 0.55);
    fx.glow(X, 24, Z, 3, C.gold, 0.6);
    if (chance(0.025)) {
      const a = rand(0, 6.28);
      const d = rand(3, 7);
      fx.bolt(X, rand(28, 36), Z, X + Math.sin(a) * d, rand(14, 22), Z + Math.cos(a) * d, RED, 0.22, 0.7);
      if (tw > 0.3) audio.play('zap', { v: 0.12, p: 0.5 });
    }
    if (chance(0.5)) {
      fx.mote(X + rand(-7, 7), rand(2, 16), Z + rand(-7, 7), HOT, rand(0.06, 0.14), rand(1.6, 3), rand(1, 3));
    }
    for (const [x, z] of [
      [-26.9, 24.8],
      [-33.8, 30],
      [-40, 27],
    ]) {
      fx.glow(x, -1.5, z, 3.4, HOT, 0.28 + Math.sin(t * 1.7 + x) * 0.05);
    }
    if (chance(0.3)) fx.mote(rand(-44, -28), 0.2, rand(8, 30), HOT, rand(0.04, 0.09), 2.4, rand(0.6, 1.6));
  }
  // the camera steps back and looks up as you walk towards it; the title screen looks at the whole isle
  if (G.cutscene) return;
  const want = G.mode === 'title' ? 1 : tw;
  if (h.title && G.mode !== 'title' && (G.shot?.w || 0) < 0.02) h.title = false;
  if (h.title) {
    G.shot.w = damp(G.shot.w, G.mode === 'title' ? 1 : 0, 1.6, dt || 0.016);
    if (G.mode === 'title') G.shot.yaw = Math.PI / 4 + Math.sin(t * 0.07) * 0.05;
    return;
  }
  h.w = damp(h.w, want, 2.2, dt);
  if (h.w < 0.004) {
    G.shot = null;
    h.w = 0;
    return;
  }
  const S = (G.shot ||= {});
  S.x = p.x * 0.62 + X * 0.38;
  S.y = p.gy * 0.4 + 5.8;
  S.z = p.z * 0.62 + Z * 0.38;
  S.d = 54;
  S.pitch = 0.54;
  S.yaw = Math.PI / 4;
  S.w = h.w;
}

/** step through the lamp: from the map to any named place */
export function goTo(k) {
  const P = PLACE[k];
  const p = G.player;
  if (!P) return;
  p.locked = 0.4;
  audio.play('dash', { p: 0.7 });
  fx.climax(p.x, p.z, 0.4);
  R.fadeT = 1;
  R.fadeRate = 5;
  later(0.25, () => {
    placeHero(p, ...P.at);
    if (G.hub) {
      G.hub.at = k;
      G.hub.w = nearSpire(p.x, p.z);
    }
    R.fadeT = 0;
    R.fadeRate = 3;
    fx.wave(p.x, p.z, 4, C.gold, 0.5);
    G.ui.placeTag(P.name, P.sub, P.hot);
  });
}
