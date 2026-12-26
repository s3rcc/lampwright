// What the photo studio shoots and how each subject stands. Runs inside the game page (see bake-portraits.mjs).
import { photograph, prop } from '/src/render/studio.js';
import { HEROES } from '/src/game/heroes.js';
import { heroDef, MOTION, posePlayer } from '/src/models/player.js';
import { arm } from '/src/models/weapons.js';
import { bowed } from '/src/models/fiddler.js';
import { Geo } from '/src/render/geo.js';
import { FOLK } from '/src/models/folk.js';

const T = window.__THREE_GAME_TEST_HOOKS__;
const G = T.G;
const H = Math.PI / 2;

/** how each weapon lies on the table: roll of the whole piece, then the turn of each hand and its place */
const LAY = {
  staff: { roll: -0.62, R: [-H, 0, 0], crop: [0.3, 0, 1, 0.7] },
  pike: { roll: -0.62, R: [-H, 0, 0], crop: [0.42, 0, 1, 0.58] },
  cleaver: { roll: -0.62, R: [-H, 0, 0] },
  crook: { roll: -0.62, R: [-H, 0, 0], crop: [0.36, 0, 1, 0.64] },
  harp: { roll: -0.12, L: [0, 0.62, 0] },
  harp_conch: { roll: 0.3, L: [0, 1.05, 0] },
  harp_fiddle: { roll: -0.35, L: [H, 0, 0, 0.12, 0.05], R: [-H, H, 0, -0.42, -0.5] },
  bow: { roll: 0.35, L: [0, H, 0] },
  daggers: { roll: 0, R: [-H, 0.0, -0.62, -0.3, -0.36], L: [-H, 0, 0.62, 0.3, -0.36] },
  censers: { roll: 0, R: [H, 0, -0.45, -0.12, 0.62], L: [H, 0, 0.42, 0.12, 0.42] },
  fists: {
    roll: 0,
    R: [-0.3, 0.45, Math.PI + 0.25, -0.33, -0.08],
    L: [-0.3, -0.45, Math.PI - 0.25, 0.36, 0.1],
  },
};

const weapon = (id) => {
  const [w, f] = id.split('_');
  const form = Object.values(HEROES)
    .find((h) => h.arm === w)
    .aspects.find((q) => q.id === f);
  const L = LAY[id] || LAY[w];
  const hand = (o) => (o ? ['root', o[3] || 0, o[4] || 0, 0] : ['root', 0, 0, 0]);
  const r = prop('studio_' + id, {
    outline: 0.018,
    bones: { root: [null, 0, 0, 0], jR: hand(L.R), jL: hand(L.L), wR: ['jR', 0, 0, 0], wL: ['jL', 0, 0, 0] },

    geo: (I) => {
      const g = new Geo();
      arm(g, I.wR, I.wL, w, f, form.c);
      return g.build();
    },
  });
  r.zero();
  r.set('root', 0, 0, L.roll);
  for (const s of ['R', 'L']) {
    if (L[s]) {
      r.set('j' + s, 0, 0, L[s][2] || 0);
      r.set('w' + s, L[s][0], L[s][1], 0);
    }
  }
  for (const n of r.names) r.snap(n);
  r.update(0.001);
  return photograph(r, {
    w: 384,
    h: 384,
    at: [0, 0, 0],
    d: 14,
    yaw: 0.0,
    pitch: 0.0,
    pad: L.crop ? 0 : 0.05,
    crop: L.crop,
    bloom: 0.75,
  });
};

// ----------------------------------------------- living subjects: the real foe, spawned in a quiet room, holding still
let room = 0;

const quiet = () => {
  if (!room) {
    room = 1;
    T.seed(3);
    T.room(0, 8, 'boss');
    G.run.state = 'x';
    G.run.type = 'x';
    for (let i = 0; i < 30; i++) T.sim(1 / 60);
  }
  G.cutscene = 0;
  G.cine = null;
  G.bosses = null;
  for (const e of G.enemies) {
    e.dead = true;
    e.deadT = 9;
  }
  T.sim(1 / 60);
  G.player.x = 9;
  G.player.z = 1;
  G.player.god = true;
};

/**
 * a: turn away from the camera; pn: pose; pitch: camera height; crop: part of the figure to keep; n: frames
 * to settle
 */
const HOW = {
  wisp: { a: 0.3 },
  vesper: { pitch: 0.08 },
  groth: { a: 0.55, pitch: 0.22 },
  hesk: { a: 0.75 },
  ossuar: { a: 0.3, crop: [0, 0, 1, 0.74] },
  vharok: { a: 0.7, pitch: 0.25 },
  ormgrath: { a: 0.6, crop: [-0.35, 0, 1.35, 0.42] },
  ygrith: { a: 0.3, crop: [0, 0, 1, 0.8] },
  orrhal: { a: 0.3 },
  cinder: { a: 0.4 },
  rime: { a: -0.4 },
  ewald: { a: 0.35, crop: [0, 0, 1, 0.78] },
  morchel: { a: 0.6, pitch: 0.22 },
  harrow: { a: 0.35, crop: [0, 0, 1, 0.8] },
  halvard: { a: 0.35 },
  brannock: { a: 0.4 },
  quillon: { a: 0.35 },
  ysmere: { a: 0.35 },
  holm: { a: 0.4 },
  vael: { a: 0.35, crop: [0, 0, 1, 0.82] },
  harrowRelit: { a: 0.3, crop: [0, 0, 1, 0.8] },
  halvardRelit: { a: 0.2, crop: [0.12, 0, 0.88, 0.72] },
  orrhalRelit: { a: -0.45, crop: [0, 0, 1, 0.8] },
  vesperRelit: { a: 0.3, crop: [0, 0, 1, 0.8] },
  vharokRelit: { a: 0.7, pitch: 0.25 },
  vaelRelit: { a: 0.2 },
  morchelRelit: { a: 0.5 },
  quillonRelit: { a: 0.5 },
  holmRelit: { a: 0.35 },
  grothRelit: { a: 0.45 },
  brannockRelit: { a: 0.5 },
  ormgrathRelit: { a: 0.75, crop: [0.1, 0, 1.15, 0.25] },
  ewaldRelit: { a: 0.3 },
  ossuarRelit: { a: 0.45 },
  ysmereRelit: { a: 0.35 },
  heskRelit: { a: 0.7 },
  twinsRelit: { a: 0.3 },
  ygrithRelit: { a: 0.35 },
};

const being = (id, w, h) => {
  quiet();
  const o = HOW[id] || {};
  const D = T.DEF[id];
  const e = T.spawnFoe(id, 0, 0, { quick: true });
  e.def = {
    ...e.def,
    init: null,
    tick: null,
    ai: function* () {
      for (;;) yield;
    },
  };
  e.gen = null;
  G.shot = { x: 0, y: 1, z: 0, d: 20, pitch: 0.3, yaw: 0.8, w: 1 };
  for (let i = 0; i < (o.n || 90); i++) {
    e.yaw = 0.785;
    e.pn = o.pn || null;
    e.t = 1.2 + i / 60;
    T.sim(1 / 60);
  }
  G.shot = null;
  const u = photograph(e.rig, {
    w,
    h,
    at: [e.x, e.h * 0.5 + (e.gy || 0), e.z],
    d: 12 + e.h * 5,
    yaw: 0.785 - (o.a ?? 0.42),
    pitch: o.pitch ?? 0.16,
    crop: o.crop,
    pad: o.crop ? 0.01 : 0.05,
    out: D.boss ? 1.1 : 0.8,
    bloom: 0.7,
    glow: 0.45,
  });
  e.dead = true;
  e.deadT = 9;
  T.sim(1 / 60);
  return u;
};

/** the people of the dark, from the chest up; FULL=1 shows all of them */
const BUST = {
  wherry: [0.0, 0, 1, 0.52],
  hobb: [0.05, 0, 0.95, 0.62],
  selka: [0.0, 0, 1, 0.66],
  pip: [0.05, 0, 0.95, 0.72],
  elder: [0, 0, 1, 0.62],
  quill: [0, 0, 1, 0.78],
  tamsin: [0.04, 0, 0.96, 0.6],
  fen: [0, 0, 1, 0.82],
  cresset: [0, 0.08, 1, 0.66],
  brian: [0, 0, 1, 0.8],
};

const folk = (id, w, h) => {
  const r = prop('folk_' + id, FOLK[id]);
  const n = { t: 1.3, near: 1, look: 0.15, nod: 0, talk: 0, shake: 0 };
  r.zero();
  FOLK[id].pose(r, n);
  for (const b of r.names) r.snap(b);
  r.update(0.001);
  return photograph(r, {
    w,
    h,
    at: [0, 1.2, 0],
    d: 18,
    yaw: -0.35,
    pitch: 0.12,
    crop: window.FULL ? null : BUST[id],
    pad: window.FULL ? 0.05 : 0.01,
    out: 0.8,
    bloom: 0.7,
    glow: 0.5,
  });
};

/** the nine: h_ from the chest up, f_ the whole figure with each weapon (STANCE). How each likes to be looked at */
const down = (r) => {
  r.set('armR', 0.1, 0, -0.16);
  r.set('armL', 0.1, 0, 0.16);
  r.set('foreR', -0.25);
  r.set('foreL', -0.25);
};

const SIT = {
  maren: { yaw: -0.45, fy: 0.55, bust: [0.0, 0.0, 1, 0.42] },
  sorrel: {
    yaw: -0.3,
    bust: [0.02, 0, 0.98, 0.47],

    pose: (r) => {
      r.set('armR', 0.05, 0, -0.75);
      r.set('foreR', -0.55);
      r.set('wR', 0.9, 0.2, 0);
      r.set('armL', -0.5, 0, 0.7);
      r.set('foreL', -1.2);
      r.set('wL', -0.3, -0.9, 0);
      r.set('head', -0.1, 0.1, 0);
    },
  },
  bram: {
    yaw: -0.35,
    fy: 0.5,
    bust: [0.0, 0, 1, 0.5],

    pose: (r) => {
      r.set('armR', -0.35, 0, -0.45);
      r.set('foreR', -1.75);
      r.set('wR', -0.55, 0, 0);
      r.set('armL', 0.1, 0, 0.35);
      r.set('foreL', -0.5);
    },
  },
  ilse: {
    yaw: 0.35,
    fy: -0.3,
    bust: [0.0, 0, 1, 0.46],

    pose: (r) => {
      r.set('armL', -0.5, 0, 0.85);
      r.set('foreL', -0.35);
      r.set('wL', 0.8, 0.2, 0.2);
      r.set('armR', 0.2, 0, -0.3);
      r.set('foreR', -0.5);
    },
  },
  // one of his suns up on its chain, the other at his side
  odo: {
    yaw: -0.35,
    fy: 0.35,
    bust: [0.0, 0, 1, 0.52],

    pose: (r) => {
      r.pos('hips', 0, 0.12, 0);
      r.set('torso', -0.08, 0.15, 0);
      r.set('head', 0.06, -0.12, 0);
      r.set('armR', -1.5, 0, -0.75);
      r.set('foreR', -0.9);
      r.set('wR', 1.9, 0, 0.1);
      r.set('armL', 0.1, 0, 0.75);
      r.set('foreL', -0.45);
      r.set('wL', 1.1, 0, 0);
    },
  },
  tove: {
    yaw: -0.4,
    bust: [0.0, 0, 1, 0.54],

    pose: (r) => {
      r.set('armR', -0.15, 0, -0.75);
      r.set('foreR', -0.8);
      r.set('armL', -0.5, 0, 0.6);
      r.set('foreL', -1.0);
    },
  },
  nerys: {
    yaw: -0.12,
    fy: 0.45,
    bust: [0.0, 0.0, 1, 0.47],

    pose: (r) => {
      r.set('armR', -0.75, 0, -0.5);
      r.set('foreR', -0.95);
      r.set('wR', 0.0, 0, 0.12);
      r.set('armL', 0.1, 0, 0.6);
      r.set('foreL', -1.5, 0, -0.5);
    },
  },
  // up on her swell with the harp at her shoulder, the hand already on its way to the strings
  ligeia: {
    yaw: -0.35,
    fy: -0.35,
    bust: [0.14, 0.0, 0.72, 0.28],

    pose: (r) => {
      r.set('torso', -0.04, 0.12, 0.08);
      r.set('head', 0.04, -0.1, -0.1);
      r.set('armL', -0.75, 0, 0.35);
      r.set('foreL', -1.0);
      r.set('wL', 1.75, 0.1, 0);
      r.set('armR', -0.9, 0, -0.1);
      r.set('foreR', -1.0);
    },
  },
  // the scythe planted, a hand held out for whoever is on the way up
  morrow: {
    yaw: -0.4,
    fy: 0.4,
    bust: [0.0, 0.0, 1, 0.46],

    pose: (r) => {
      r.set('head', 0.08, 0.12, 0.04);
      r.set('armR', -0.8, 0, -0.5);
      r.set('foreR', -0.9);
      r.set('wR', 0.12, 0, 0.1);
      r.set('armL', -0.75, 0, 0.3);
      r.set('foreL', -1.5, 0, -0.5);
    },
  },
};

/** how far the bow is drawn, as bones by name */
const fiddling = (k) => {
  const b = {};
  bowed({ set: (n, ...v) => (b[n] = v) }, k);
  return b;
};

/** bones by name: [x, y, z] turns them, "at" lowers or shifts the hips */
const lay = (o) => (r) => {
  for (const [b, v] of Object.entries(o)) {
    if (b === 'at') r.pos('hips', ...v);
    else r.set(b, ...[v].flat());
  }
};

/**
 * how each other weapon is carried: the figure on the hero page tells the weapons apart by the stance as well.
 * fy: turn towards the camera. Arms: x forward is minus, z outward is minus for the right and plus for the left
 */
const STANCE = {
  // both lamps low and wide, so that the smoke can choose
  odo_incense: {
    fy: 0.2,
    b: {
      at: [0, 0.14, 0],
      torso: [0.08, 0, 0],
      head: [0.2, 0, 0.05],
      armR: [-0.35, 0, -0.95],
      foreR: -0.5,
      wR: [0.9, 0, 0],
      armL: [-0.35, 0, 0.95],
      foreL: -0.5,
      wL: [0.9, 0, 0],
    },
  },
  // the bell goes up over the shoulder. It has to come down again
  odo_drown: {
    fy: 0.6,
    b: {
      at: [0, 0.1, 0],
      hips: [0, 0.2, 0],
      torso: [-0.15, -0.45, 0],
      head: [0, 0.35, 0],
      armR: [-2.5, 0, -0.55],
      foreR: -0.7,
      wR: [-0.1, 0, 0],
      armL: [-1.1, 0, 0.4],
      foreL: -0.3,
      wL: [1.2, 0, 0],
    },
  },
  // a chest full of air, and the whole bay behind it
  ligeia_conch: {
    fy: 1.2,
    b: {
      torso: [-0.2, -0.15, 0],
      head: [-0.05, 0.15, 0],
      armL: [-1.3, 0, 0.35],
      foreL: -1.15,
      wL: [2.35, 0, 0],
      armR: [-1.35, 0, -0.1],
      foreR: -0.85,
    },
  },
  // the violin under her chin, the bow halfway across
  ligeia_fiddle: {
    fy: -0.5,
    b: { ...fiddling(0.2), torso: [-0.04, -0.12, 0], head: [0.1, 0.42, 0.24] },
  },
  // the hounds are already running: the lash thrown back over the shoulder, a finger pointing after them
  morrow_hunt: {
    fy: 0.55,
    b: {
      at: [0, -0.1, 0],
      hips: [0.05, 0.2, 0],
      torso: [0.16, -0.35, 0],
      head: [-0.12, 0.2, 0],
      armR: [-2.2, 0, -0.75],
      foreR: -0.75,
      wR: [-0.7, 0, 0],
      armL: [-1.5, 0, 0.25],
      foreL: -0.05,
      legL: [-0.75, 0.1, 0.08],
      shinL: 0.6,
      legR: [0.5, -0.2, -0.1],
      shinR: 0.35,
    },
  },
  // leaning on the stone, both hands on the shaft: it will be answered in its own time
  morrow_barrow: {
    fy: 0.35,
    b: {
      torso: [0.14, 0.1, 0],
      head: [0.12, -0.05, 0.06],
      armR: [-1.15, 0, 0.1],
      foreR: -0.85,
      wR: [0.45, 0, 0],
      armL: [-1.1, 0, -0.1],
      foreL: -1.05,
      legL: [-0.2, 0.3, 0.14],
      shinL: 0.15,
      legR: [0.1, -0.35, -0.14],
      shinR: 0.1,
    },
  },
  // the taper asks for patience: a hand up to the moon, the staff planted wide
  maren_moon: {
    fy: 0.3,
    b: {
      torso: [-0.14, -0.25, 0],
      head: [-0.3, 0.25, 0.08],
      armL: [-2.5, 0, 0.55],
      foreL: -0.35,
      armR: [-0.45, 0, -0.75],
      foreR: -0.35,
      wR: [-0.75, 0, 0],
      legL: [-0.3, 0.2, 0.12],
      shinL: 0.3,
      legR: [0.25, -0.3, -0.14],
      shinR: 0.15,
    },
  },
  // the coil wants to strike: a long lunge with the staff thrown forward
  maren_coil: {
    fy: 0.7,
    b: {
      at: [0, -0.2, 0],
      hips: [0.12, 0.2, 0],
      torso: [0.3, -0.45, 0],
      head: [-0.3, 0.25, 0],
      armR: [-1.75, 0, 0.1],
      foreR: -0.15,
      wR: [0.2, 0, 0],
      armL: [0.7, 0, 0.6],
      foreL: -0.7,
      legL: [-1.0, 0.1, 0.08],
      shinL: 0.85,
      legR: [0.75, -0.2, -0.1],
      shinR: 0.35,
    },
  },
  // out of the mist: low, one blade across the face
  sorrel_mist: {
    fy: -0.15,
    b: {
      at: [0, -0.3, 0],
      torso: [0.35, 0.3, 0],
      head: [-0.25, -0.25, 0],
      armR: [-1.45, 0, 0.55],
      foreR: -1.3,
      wR: [0.6, 0.9, 0],
      armL: [0.6, 0, 0.7],
      foreL: -0.5,
      wL: [0.5, 0, 0],
      legL: [-1.15, 0.35, 0.25],
      shinL: 1.3,
      legR: [0.35, -0.4, -0.35],
      shinR: 0.9,
    },
  },
  // the viper strikes: one arm at full length, the other drawn back above the head
  sorrel_viper: {
    fy: 0.85,
    b: {
      at: [0, -0.18, 0],
      torso: [0.35, 0.5, 0],
      head: [-0.3, -0.35, 0],
      armR: [-1.65, 0, 0.1],
      foreR: -0.05,
      wR: [1.6, 0, 0],
      armL: [-2.5, 0, 0.55],
      foreL: -1.1,
      wL: [2.6, 0, 0],
      legR: [-1.0, -0.1, -0.05],
      shinR: 0.9,
      legL: [0.75, 0.2, 0.1],
      shinL: 0.35,
    },
  },
  // the wall: the blade planted before him, both hands on the hilt
  bram_bulwark: {
    fy: 0.3,
    b: {
      at: [0, -0.12, 0],
      torso: [0.2, 0.25, 0],
      head: [-0.15, -0.2, 0],
      armR: [-0.8, 0, 0.3],
      foreR: -0.8,
      wR: [3.2, 0, 0],
      armL: [-1.1, 0, -0.35],
      foreL: -0.8,
      legL: [-0.55, 0.3, 0.2],
      shinL: 0.6,
      legR: [0.3, -0.35, -0.2],
      shinR: 0.35,
    },
  },
  // the red one is lifted for the last blow
  bram_red: {
    fy: 0.55,
    b: {
      torso: [-0.2, -0.35, 0],
      head: [0.1, 0.3, 0],
      armR: [-2.6, 0, -0.35],
      foreR: -0.45,
      wR: [0.9, 0, 0],
      armL: [-1.0, 0, 0.8],
      foreL: -0.5,
      legL: [-0.6, 0.2, 0.15],
      shinL: 0.45,
      legR: [0.4, -0.3, -0.15],
      shinR: 0.3,
    },
  },
  // drawn to the ear, aimed along the ground
  ilse_hunter: { fy: -1.0, f: (r) => HEROES.ilse.draw(r) },
  // the hail falls from above: on one knee, bow to the sky
  ilse_hail: {
    fy: -0.95,
    f: (r) => {
      HEROES.ilse.draw(r);
      lay({
        at: [0, -0.42, 0],
        torso: [-0.35, -1.0, 0],
        head: [-0.35, 0.85, 0],
        armL: [-2.15, 0, 0.9],
        armR: [-1.9, 0, 0.8],
        legL: [-1.45, 0.25, 0.1],
        shinL: 1.5,
        legR: [0.25, -0.2, -0.1],
        shinR: 1.5,
      })(r);
    },
  },
  // the drowned bells toll: one high, one low
  odo_drown: {
    fy: -0.3,
    b: {
      torso: [-0.05, 0.25, 0.1],
      head: [-0.12, -0.2, -0.08],
      armR: [-2.45, 0, -0.5],
      foreR: -0.35,
      armL: [-0.35, 0, 0.75],
      foreL: -0.5,
    },
  },
  // a blessing with incense: both arms wide
  odo_incense: {
    fy: 0.1,
    b: {
      torso: [-0.12, 0, 0],
      head: [-0.25, 0, 0],
      armR: [-1.5, 0, -0.75],
      foreR: -0.9,
      armL: [-1.5, 0, 0.75],
      foreL: -0.9,
    },
  },
  // a straight right with everything behind it
  tove_spark: {
    fy: -0.75,
    b: {
      at: [0, -0.14, 0],
      torso: [0.25, 0.65, 0],
      head: [-0.2, -0.5, 0],
      armR: [-1.6, 0, 0.12],
      foreR: -0.05,
      armL: [-0.5, 0, 0.35],
      foreL: -2.0,
      legR: [-0.8, -0.1, -0.05],
      shinR: 0.7,
      legL: [0.65, 0.2, 0.1],
      shinL: 0.35,
    },
  },
  // the titan lifts both fists to bring the floor down
  tove_titan: {
    fy: -0.2,
    b: {
      torso: [-0.22, 0, 0],
      head: [0.05, 0, 0],
      armR: [-2.7, 0, -0.45],
      foreR: -0.6,
      armL: [-2.7, 0, 0.45],
      foreL: -0.6,
      legL: [-0.25, 0.35, 0.3],
      shinL: 0.35,
      legR: [-0.1, -0.35, -0.3],
      shinR: 0.35,
    },
  },
  // the whaler throws: iron over the shoulder, the free hand on the mark
  nerys_whaler: {
    fy: 0.6,
    b: {
      torso: [-0.12, -0.6, 0],
      head: [0, 0.5, 0],
      armR: [-2.2, 0, -0.55],
      foreR: -1.1,
      wR: [2.55, 0, 0],
      armL: [-1.55, 0, 0.3],
      foreL: -0.1,
      legL: [-0.7, 0.2, 0.1],
      shinL: 0.35,
      legR: [0.55, -0.3, -0.12],
      shinR: 0.55,
    },
  },
  // the moon pike rests across the back between two cuts
  nerys_moon: {
    fy: -0.25,
    b: {
      at: [0, -0.1, 0],
      torso: [0.12, 0.35, 0],
      head: [-0.1, -0.35, 0],
      armR: [0.3, 0, -0.85],
      foreR: -0.25,
      wR: [-2.2, 0, 0],
      armL: [-1.35, 0, 0.45],
      foreL: -0.35,
      legL: [-0.65, 0.35, 0.2],
      shinL: 0.65,
      legR: [0.35, -0.4, -0.22],
      shinR: 0.4,
    },
  },
};

/** h_maren: the bust. f_maren_coil: the whole figure with that weapon */
const hero = (key, w, h) => {
  const [, id, form = 'base'] = key.split('_');
  const full = key[0] === 'f';
  const st = STANCE[`${id}_${form}`];
  const q = st ? { ...SIT[id], fy: st.fy, pose: st.f || lay(st.b) } : SIT[id];
  const r = prop(
    'hero_' + key,
    heroDef(
      id,
      HEROES[id].aspects.find((a) => a.id === form),
      { bare: !full },
    ),
  );
  const p = {
    hid: id,
    aspect: { id: form },
    animT: 0.9,
    moveAmt: 0,
    speedNow: 0,
    pose: full ? q.pose : down,
    dashT: 0,
  };
  posePlayer(r, p, 0.016);
  for (const b of r.names) r.snap(b);
  r.update(0.001);
  return photograph(r, {
    w,
    h,
    at: [0, 1.1, 0],
    d: 18,
    yaw: full ? (q.fy ?? q.yaw) : q.yaw,
    pitch: 0.1,
    crop: full ? null : q.bust,
    pad: full ? 0.04 : 0.01,
    out: 0.85,
    bloom: 0.7,
    glow: 0.5,
  });
};

const BIG = [
  'rootmother',
  'colossus',
  'maw',
  'vesper',
  'groth',
  'hesk',
  'ossuar',
  'vharok',
  'cinder',
  'rime',
  'ormgrath',
  'ygrith',
  'orrhal',
  'ewald',
  'morchel',
  'harrow',
  'halvard',
  'brannock',
  'quillon',
  'ysmere',
  'holm',
  'vael',
  'harrowRelit',
  'halvardRelit',
  'orrhalRelit',
  'vesperRelit',
  'vharokRelit',
  'vaelRelit',
  'morchelRelit',
  'quillonRelit',
  'holmRelit',
  'grothRelit',
  'brannockRelit',
  'ormgrathRelit',
  'ewaldRelit',
  'ossuarRelit',
  'ysmereRelit',
  'heskRelit',
  'twinsRelit',
  'ygrithRelit',
];

export const list = (set) =>
  set === 'weapons'
    ? Object.values(HEROES).flatMap((h) => h.aspects.map((f) => `${h.arm}_${f.id}`))
    : set === 'heroes'
      ? Object.keys(HEROES).flatMap((k) => ['h_' + k, ...HEROES[k].aspects.map((a) => `f_${k}_${a.id}`)])
      : set === 'bosses'
        ? BIG
        : set === 'folk'
          ? Object.keys(FOLK)
          : Object.keys(T.DEF).filter((k) => T.DEF[k].rank || k === 'magpie');

export const shoot = (set, id) =>
  set === 'weapons'
    ? weapon(id)
    : set === 'heroes'
      ? hero(id, 384, id[0] === 'f' ? 512 : 384)
      : set === 'bosses'
        ? being(id, 480, 480)
        : set === 'folk'
          ? folk(id, 384, 384)
          : being(id, 288, 288);
