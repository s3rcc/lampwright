// What the photo studio shoots and how each subject stands. Runs inside the game page (see bake-portraits.mjs).
import { photograph, prop } from '/src/render/studio.js';
import { WEAPONS } from '/src/game/weapons.js';
import { arm } from '/src/models/weapons.js';
import { Geo } from '/src/render/geo.js';
import { FOLK } from '/src/models/folk.js';

const T = window.__THREE_GAME_TEST_HOOKS__, G = T.G, H = Math.PI / 2;
/** how each weapon lies on the table: roll of the whole piece, then the turn of each hand and its place */
const LAY = {
  staff: { roll: -0.62, R: [-H, 0, 0], crop: [0.3, 0, 1, 0.7] }, cleaver: { roll: -0.62, R: [-H, 0, 0] }, bow: { roll: 0.35, L: [0, H, 0] },
  daggers: { roll: 0, R: [-H, 0.0, -0.62, -0.3, -0.36], L: [-H, 0, 0.62, 0.3, -0.36] }, censers: { roll: 0, R: [H, 0, -0.45, -0.12, 0.62], L: [H, 0, 0.42, 0.12, 0.42] }, fists: { roll: 0, R: [-0.3, 0.45, Math.PI + 0.25, -0.33, -0.08], L: [-0.3, -0.45, Math.PI - 0.25, 0.36, 0.1] },
};
const weapon = (id) => {
  const [w, f] = id.split('_'), form = WEAPONS[w].forms.find((q) => q.id === f), L = LAY[w], hand = (o) => (o ? ['root', o[3] || 0, o[4] || 0, 0] : ['root', 0, 0, 0]);
  const r = prop('studio_' + id, { outline: 0.018, bones: { root: [null, 0, 0, 0], jR: hand(L.R), jL: hand(L.L), wR: ['jR', 0, 0, 0], wL: ['jL', 0, 0, 0] }, geo: (I) => { const g = new Geo(); arm(g, I.wR, I.wL, w, f, form.c); return g.build(); } });
  r.zero(); r.set('root', 0, 0, L.roll); for (const s of ['R', 'L']) if (L[s]) { r.set('j' + s, 0, 0, L[s][2] || 0); r.set('w' + s, L[s][0], L[s][1], 0); } for (const n of r.names) r.snap(n); r.update(0.001);
  return photograph(r, { w: 384, h: 384, at: [0, 0, 0], d: 14, yaw: 0.0, pitch: 0.0, pad: L.crop ? 0 : 0.05, crop: L.crop, bloom: 0.75 });
};
// ------------------------------------------------------------ living subjects: the real foe, spawned in a quiet room, holding still
let room = 0; const quiet = () => { if (!room) { room = 1; T.seed(3); T.room(0, 8, 'boss'); G.run.state = 'x'; G.run.type = 'x'; for (let i = 0; i < 30; i++) T.sim(1 / 60); } G.cutscene = 0; G.cine = null; G.bosses = null; for (const e of G.enemies) { e.dead = true; e.deadT = 9; } T.sim(1 / 60); G.player.x = 9; G.player.z = 1; G.player.god = true; };
/** a: turn away from the camera; pn: pose; pitch: camera height; crop: part of the figure to keep; n: frames to settle */
const HOW = {
  wisp: { a: 0.3 }, vesper: { pitch: 0.08 }, groth: { a: 0.55, pitch: 0.22 }, hesk: { a: 0.75 }, ossuar: { a: 0.3, crop: [0, 0, 1, 0.74] }, vharok: { a: 0.7, pitch: 0.25 }, ormgrath: { a: 0.6, crop: [-0.35, 0, 1.35, 0.42] }, ygrith: { a: 0.3, crop: [0, 0, 1, 0.8] }, orrhal: { a: 0.3 }, cinder: { a: 0.4 }, rime: { a: -0.4 },
};
const being = (id, w, h) => {
  quiet(); const o = HOW[id] || {}, D = T.DEF[id], e = T.spawnFoe(id, 0, 0, { quick: true }); e.def = { ...e.def, init: null, tick: null, ai: function* () { for (;;) yield; } }; e.gen = null; G.shot = { x: 0, y: 1, z: 0, d: 20, pitch: 0.3, yaw: 0.8, w: 1 };
  for (let i = 0; i < (o.n || 90); i++) { e.yaw = 0.785; e.pn = o.pn || null; e.t = 1.2 + i / 60; T.sim(1 / 60); } G.shot = null;
  const u = photograph(e.rig, { w, h, at: [e.x, e.h * 0.5 + (e.gy || 0), e.z], d: 12 + e.h * 5, yaw: 0.785 - (o.a ?? 0.42), pitch: o.pitch ?? 0.16, crop: o.crop, pad: o.crop ? 0.01 : 0.05, out: D.boss ? 1.1 : 0.8, bloom: 0.7, glow: 0.45 }); e.dead = true; e.deadT = 9; T.sim(1 / 60); return u;
};
/** the people of the dark, from the chest up; FULL=1 shows all of them */
const BUST = { wherry: [0.0, 0, 1, 0.52], hobb: [0.05, 0, 0.95, 0.62], selka: [0.0, 0, 1, 0.66], pip: [0.05, 0, 0.95, 0.72], elder: [0, 0, 1, 0.62], quill: [0, 0, 1, 0.78], tamsin: [0.04, 0, 0.96, 0.6], fen: [0, 0, 1, 0.82], cresset: [0, 0.08, 1, 0.66] };
const folk = (id, w, h) => { const r = prop('folk_' + id, FOLK[id]), n = { t: 1.3, near: 1, look: 0.15, nod: 0, talk: 0, shake: 0 }; r.zero(); FOLK[id].pose(r, n); for (const b of r.names) r.snap(b); r.update(0.001); return photograph(r, { w, h, at: [0, 1.2, 0], d: 18, yaw: -0.35, pitch: 0.12, crop: window.FULL ? null : BUST[id], pad: window.FULL ? 0.05 : 0.01, out: 0.8, bloom: 0.7, glow: 0.5 }); };
const BIG = ['rootmother', 'colossus', 'maw', 'vesper', 'groth', 'hesk', 'ossuar', 'vharok', 'cinder', 'rime', 'ormgrath', 'ygrith', 'orrhal'];
export const list = (set) => (set === 'weapons' ? Object.entries(WEAPONS).flatMap(([k, w]) => w.forms.map((f) => `${k}_${f.id}`)) : set === 'bosses' ? BIG : set === 'folk' ? Object.keys(FOLK) : Object.keys(T.DEF).filter((k) => T.DEF[k].rank || k === 'magpie'));
export const shoot = (set, id) => (set === 'weapons' ? weapon(id) : set === 'bosses' ? being(id, 480, 480) : set === 'folk' ? folk(id, 384, 384) : being(id, 288, 288));
