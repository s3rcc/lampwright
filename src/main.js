import '@fontsource/grenze-gotisch/500.css';
import '@fontsource/grenze-gotisch/600.css';
import '@fontsource/grenze-gotisch/700.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import '@fontsource/alegreya-sans/800.css';
import './ui/style.css';
import './ui/skin.css';
import './ui/stations.css';
import './ui/cards.css';
import './ui/growth.css';
import './ui/spire.css';
import './ui/hud/trait.css';
import './ui/hud/gauge.css';
import './ui/hud/oil.css';
import './ui/hud/voyage.css';
import './ui/touch.css';
import './ui/film.css';
import './ui/online.css';
import './ui/panel.css';
import './ui/wheel.css';
import './ui/slots.css';
import './ui/print.css';
import './ui/frame.css';
import './ui/pages/heroes.css';
import './ui/pages/mastery.css';
import './ui/pages/orrery.css';
import './ui/pages/altar.css';
import './ui/pages/night.css';
import './ui/pages/ledger.css';
import './ui/pages/settings.css';
import './ui/pages/end.css';
import './ui/online/panel.css';
import { G, later, tickLater } from './core/state.js';
import { emit } from './core/events.js';
import { loadSave, store, saving, pack, unpack } from './core/save.js';
import { input, initInput } from './core/input.js';
import { audio, music } from './core/audio.js';
import { openAhead } from './core/ahead.js';
import { seedRandom, clamp } from './core/utils.js';
import { R } from './render/renderer.js';
import { pfx } from './render/pixelfx.js';
import { art } from './render/art.js';
import { flow } from './render/flow.js';
import { roller } from './render/roller.js';
import { prow } from './render/prow.js';
import { choir } from './render/choir.js';
import { readyPrograms } from './render/ready.js';
import { fx } from './render/fx.js';
import { U } from './render/materials.js';
import { setRigScene } from './render/rig.js';
import { setArenaRoot } from './world/arena.js';
import { buildAtlas } from './ui/icons.js';
import { ICONS, usePack } from './ui/parts.js';
import { ui } from './ui/ui.js';
import { updateProj } from './game/combat/projectiles.js';
import { updateHaz, updateZones } from './game/combat/hazards.js';
import { damageEnemy, hurtHero, killEnemy } from './game/combat/blows.js';
import './game/content.js';
import { enterRoom } from './game/run/descent.js';
import { jumpTo } from './game/run/spire.js';
import { tickCutscene } from './game/run/bossfight.js';
import { updateRun } from './game/run/room-states.js';
import { resumeRun, leaveRun } from './game/run/leaving.js';
import { modeOf, startMode } from './game/modes.js';
import { tickSwap, transition } from './game/scene.js';
import { playScene } from './game/scenes/play.js';
import { SCENES } from './game/scenes/registry.js';
import { updateWorld } from './game/world.js';
import { DEF } from './game/foes/registry.js';
import { spawnFoe } from './game/foes/spawn.js';
import { updateThralls } from './game/thralls/thralls.js';
import { updateFoes } from './game/foes/update.js';
import { gainBoon, BOONS } from './game/boons.js';
import { afflict, cure } from './game/afflict.js';
import { DIFF, OMEN, plan, RANK } from './game/rules.js';
import { addXp, gainWick } from './game/growth.js';
import { waiting } from './game/checkpoint.js';
import { enterHub, goTo, rebloom } from './game/hub.js';
import { giveSpare } from './game/spare/hand.js';
import { SPARES } from './game/spare/spares.js';
import { HEROES, STEP, migrate, mine } from './game/heroes.js';
import { QUESTS, accept, handIn, track, stateOf } from './game/quests.js';
import { BOSSES } from './game/bosses.js';
import { party } from './game/party.js';
import { net, init as initNet } from './net/coop/index.js';
import * as account from './net/cloud.js';
import * as line from './net/link.js';
import { initOnline, tickOnline, forTests } from './ui/online/index.js';
import { tr } from './lang/index.js';
import { REALM_ORDER, ROOM_STATE } from './constants/rooms.js';
import { GAME_MODE } from './constants/modes.js';

const bar = document.querySelector('#load i');
const msg = document.querySelector('#load p');

const step = (p, t) => {
  bar.style.width = p + '%';
  if (t) msg.textContent = t;
  return new Promise((r) => setTimeout(r, 16));
};

let lastT = 0;
let held = false;
let frames = 0;
let still = false;

const FRAME = 0.05; // the longest step of the game, in seconds
const SCENE_FRAME = 0.25; // and of a scene, in which nobody can walk through a wall

/** Order: clock, input, cutscene, player, thralls, foes, shots, hazards, world, camera, effects, draw, HUD.
 * late: seconds this frame took longer than a step may be. Fights slow down by them, scenes do not */
function sim(raw, late = 0) {
  G.real += raw;
  let dt = raw;
  if (net.shared) G.hitstop = G.slowT = 0;
  const stop = G.paused && !net.shared;
  if (G.hitstop > 0) {
    G.hitstop -= raw;
    dt *= 0.05;
  }
  if (G.slowT > 0) {
    G.slowT -= raw;
    dt *= G.slow;
  }
  if ((stop && G.mode !== 'title') || still) dt = 0;
  G.dt = dt;
  G.time += dt;
  U.uTime.value = G.time;
  input.update(raw);
  tickSwap(raw);
  if (dt > 0) {
    net.begin(raw);
    tickLater(dt);
    tickCutscene(G.cine?.whole ? dt + late : dt);
    net.roll();
    G.player.update(dt);
    updateThralls(dt);
    updateFoes(dt);
    updateProj(dt);
    updateHaz(dt);
    updateZones(dt);
    net.end();
    updateRun(dt);
  } else {
    net.begin(raw);
  }
  if (!still && !stop) {
    updateWorld(dt);
  } else if (stop) {
    updateWorld(0);
  }
  G.arena.update(dt);
  net.frame(raw);
  U.uDark.value = Math.max(G.dark, R.gloom * 0.94);
  R.camera(stop ? 0 : raw);
  fx.update(stop || still ? 0 : dt > 0 ? Math.max(dt, raw * 0.3) : 0, R.cam);
  pfx.update(stop || still ? 0 : dt, R.cam);
  art.update(stop || still ? 0 : dt, R.cam);
  flow.update(stop || still ? 0 : dt);
  roller.update();
  prow.update();
  choir.update();
  fx.flush(dt);
}

function frame(t) {
  requestAnimationFrame(frame);
  const ms = t - lastT;
  lastT = t;
  if (held) return;
  const raw = clamp(ms / 1000, 0.001, FRAME);
  // on a slow machine a scene still takes its own time: in a shared run everybody waits for the host's
  sim(raw, clamp(ms / 1000, raw, SCENE_FRAME) - raw);
  R.render(raw);
  G.calls = R.r.info.render.calls;
  if (!G.paused && document.visibilityState === 'visible') R.adapt(ms);
  ui.tick();
  tickOnline();
  frames++;
}

async function boot() {
  saving.onLost = () => ui.toast(tr('main.boot.nothingIsBeingKept'), tr('main.boot.thisBrowserWillNot'));
  await loadSave(migrate);
  usePack(G.settings.art);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches && !G.save.runs) G.settings.reduced = true;
  await step(8, tr('main.boot.trimmingTheWick'));
  try {
    R.init(document.querySelector('#c'));
  } catch (e) {
    msg.textContent = tr('main.boot.thisBrowserCouldNot');
    console.error(e);
    return;
  }
  setRigScene(R.scene);
  setArenaRoot(R.scene);
  fx.init(R.scene);
  pfx.init(R.scene);
  art.init(R.scene);
  flow.init(R.scene);
  roller.init(R.scene);
  prow.init(R.scene);
  choir.init(R.scene);
  await step(30, tr('main.boot.namingTheStars'));
  await Promise.all([
    document.fonts.load('800 60px "Alegreya Sans"'),
    document.fonts.load('600 60px "Grenze Gotisch"'),
    document.fonts.load('500 20px "Alegreya Sans"'),
  ]).catch(() => {});
  // the bold ones are wanted by the first window. The door does not wait for them
  for (const f of ['700 20px "Alegreya Sans"', '700 60px "Grenze Gotisch"']) document.fonts.load(f).catch(() => {});
  buildAtlas(ICONS);
  await step(50, tr('main.boot.layingTheFloor'));
  R.onTier = () => {
    for (const o of G.arena?.outs || []) o.visible = R.t.outline;
  };
  ui.init();
  const keepUp = initNet();
  initOnline();
  initInput(document.querySelector('#c'));
  await step(66, tr('main.boot.wakingTheLamphouse'));
  enterHub(true);
  await step(84, tr('main.boot.warmingTheGlass'));
  // the graphics driver builds the programs while the pictures are still on their way
  for (const on of [true, false]) {
    fx.warm(on);
    R.r.compile(R.scene, R.cam);
  }
  // a slow line does not hold up the door
  await Promise.race([art.loaded, new Promise((r) => setTimeout(r, 4000))]);
  const gold = [1, 0.7, 0.3];
  flow.warm(G.player.x, G.player.z, gold);
  roller.warm(G.player.x, G.player.z, gold);
  prow.warm(G.player.x, G.player.z, gold);
  choir.warm(G.player.x, G.player.z, gold);
  fx.show('quake', G.player.x, 0.05, G.player.z, gold, 1, 0, 0, 1, gold);
  sim(0.016);
  fx.warm(true);
  R.r.compile(R.scene, R.cam);
  R.render(0.016);
  fx.warm(false);
  R.r.compile(R.scene, R.cam);
  R.render(0.016);
  await step(100, tr('main.boot.lit'));
  // whatever closes the page, the last word is written
  const last = () => {
    if (G.save) store();
  };
  addEventListener('pagehide', last);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) last();
    keepUp(() => sim(0.033));
    const c = audio.master?.context;
    if (c && !net.on) document.hidden ? c.suspend() : c.resume();
  });
  const wake = () => {
    audio.start();
    removeEventListener('pointerdown', wake);
    removeEventListener('keydown', wake);
  };
  addEventListener('pointerdown', wake);
  addEventListener('keydown', wake);
  document.querySelector('#c').addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    ui.toast(tr('main.boot.graphicsPaused'), tr('main.boot.theGraphicsDriverReset'));
  });
  document.querySelector('#load').classList.add('done');
  setTimeout(() => document.querySelector('#load')?.remove(), 600);
  lastT = performance.now();
  requestAnimationFrame(frame);
  openAhead();
  readyPrograms().catch(() => {}); // then the first boss takes a moment longer
}

// ----------------------------------------------- diagnostics and test hooks (the QA contract from threejs-game-skills)
window.__THREE_GAME_DIAGNOSTICS__ = {
  get renderer() {
    return R.r.info;
  },

  get state() {
    const p = G.player;
    const r = G.run;
    return {
      frame: frames,
      mode: G.mode,
      paused: G.paused,
      fps: Math.round(R.fps),
      ms: +R.ms.toFixed(2),
      tier: R.tier,
      scale: +R.scale.toFixed(2),
      calls: G.calls,
      triangles: R.r.info.render.triangles,
      geometries: R.r.info.memory.geometries,
      textures: R.r.info.memory.textures,
      player: p && { x: +p.x.toFixed(2), z: +p.z.toFixed(2), hp: p.hp, maxHp: p.maxHp, dead: p.dead },
      enemies: G.enemies.filter((e) => !e.dead).length,
      score: G.runStats?.kills || 0,
      realm: r && (r.rush ? 'spire' : REALM_ORDER[r.realm]),
      watch: r?.watch,
      oil: r?.lamp && +r.lamp.oil.toFixed(1),
      floor: r?.floor,
      room: r?.room,
      roomState: r?.state,
      complete: r?.state === ROOM_STATE.WON,
      failed: !!p?.dead,
    };
  },
};

const start = (level) => startMode(GAME_MODE.DESCENT, { level });

if (import.meta.env.DEV || /[?&]debug\b/.test(location.search)) {
  window.__THREE_GAME_TEST_HOOKS__ = {
    net,
    online: forTests,
    account,
    line,
    audio,
    music,
    G,
    R,
    fx,
    ui,
    input,
    sim,
    spawnFoe,
    BOONS,
    DEF,
    DIFF,
    OMEN,
    RANK,
    STEP,
    plan,
    party,
    afflict: (id, dur, from) => afflict(G.player, id, dur, from),
    hurt: (dmg, from = null, o = {}) => hurtHero(G.player, dmg, from, o),
    cure,
    addXp,
    gainWick,
    seed: seedRandom,
    setPausedForScreenshot(v) {
      still = v;
    },
    setReducedMotion(v) {
      G.settings.reduced = v;
    },
    hold(v) {
      held = v;
    },

    /** advance n fixed steps without waiting for the display */
    advance(n = 60, dt = 1 / 60) {
      for (let i = 0; i < n; i++) {
        sim(dt);
        ui.tick();
      }
      R.render(dt);
      G.calls = R.r.info.render.calls;
      return window.__THREE_GAME_DIAGNOSTICS__.state;
    },

    HEROES,
    SPARES,
    giveSpare,
    mine,
    migrate,
    waiting,
    resumeRun,
    leaveRun,
    pack,
    unpack,
    start,
    climb: (options) => startMode(GAME_MODE.SPIRE, options),
    climbTo: jumpTo,
    modes: { enter: (d) => modeOf(G.run).enter(d) },
    vigil: (options) => startMode(GAME_MODE.VIGIL, options),
    voyage: (options) => startMode(GAME_MODE.VOYAGE, options),
    emit,
    hit: damageEnemy,
    later,
    goTo,
    rebloom,
    quests: { QUESTS, accept, handIn, track, stateOf },
    BOSSES,
    SCENES,
    playScene,
    enterHub,

    room(realm, room, type = 'combat', reward = { kind: 'boon', star: 'ember' }, o = {}) {
      if (!G.run) {
        start();
        G.swap = null;
      }
      G.run.realm = realm;
      G.run.room = room - 1;
      G.run.open = 0;
      if (o.theme) {
        G.run.themes[realm] = [o.theme, o.theme];
        G.run.lairs[realm] = o.boss;
      }
      G.run.restless = !!o.restless;
      enterRoom({ type, reward, ...o });
      R.fade = R.fadeT = 0;
    },

    /** the last blow against a Restless boss */
    fell: () => G.bosses.forEach((e) => killEnemy(e, 'test')),

    /** and straight on to the second form */
    risen() {
      this.fell();
      sim(1 / 60);
      while (G.cine) {
        input.pressed.attack = 1;
        tickCutscene(1 / 60);
      }
    },

    boon(id, rar = 1, lvl = 1) {
      return gainBoon({ id, rar, lvl });
    },
    hub: () => transition(() => enterHub()),
  };
}

boot();
