// Falling is not the end while a friend still stands. They raise you by staying beside you, and faster by striking
// at you, which also works from afar. Every fall takes longer to mend, until a boss is beaten. A won fight raises
// everybody.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { fx } from '../../render/fx.js';
import { R } from '../../render/renderer.js';
import { C } from '../../game/combat/colors.js';
import { clamp, hypot, angOf, angDiff } from '../../core/utils.js';
import { session, beside, on } from './session.js';
import { hear, tell } from './messages.js';

export const REACH = 2.8; // metres
const TIMES = [3, 5, 8]; // seconds after the first fall, the second, and every later one
const BLOW = 0.4; // seconds one strike at the fallen is worth
const ARM = 4.2; // how far a swing reaches them
const HELP = 0.6; // what a second helper adds to the speed of the first
const FADE = 0.4; // how fast it is lost again when nobody is there
/** life after being raised: by a friend, by a won fight, by the next place */
export const LIFE = { friend: 0.4, won: 0.35, door: 0.5 };

let falls = 0;
let swing = null; // the last move that has been looked at

const time = () => TIMES[Math.min(falls, TIMES.length) - 1] || TIMES[0];

/** a boss is down: old falls are forgotten */
export const rested = () => {
  falls = 0;
};

on('run', rested);

/** the hero has just died. true: it is not over yet */
export function down() {
  if (!session.live) return false;
  falls++;
  G.run.downs = (G.run.downs || 0) + 1;
  G.player.raised = 0;
  R.satT = 0.35;
  return true;
}

export function raise(life) {
  const p = G.player;
  if (!p.dead) return;
  p.reset();
  p.raised = 0;
  p.hp = Math.max(1, Math.round(p.maxHp * life));
  p.inv = 2.5;
  R.satT = 1;
  fx.wave(p.x, p.z, 5, C.gold, 0.6);
  fx.burst({ n: 24, x: p.x, z: p.z, y: 0.4, c: C.gold, sp: 4, up: 7, life: 0.8 });
  audio.play('heal', { v: 0.8 });
}

const ring = (h) => {
  fx.circ(h.x, h.z, REACH, C.gold, 0.55, h.raised || 0);
  fx.ring(h.x, h.z, REACH, C.gold, 0.7 + Math.sin(G.real * 4) * 0.2, 0.1);
};

export const helpers = () =>
  beside().filter((f) => !f.dead && hypot(f.x - G.player.x, f.z - G.player.z) < REACH).length;

/** the fallen player's own machine keeps the time, and friends are told how far it has come */
export function mend(dt) {
  for (const f of beside()) if (f.dead) ring(f);
  const p = G.player;
  if (!p.dead) {
    strikes(p);
    return;
  }
  ring(p);
  const n = helpers();
  const speed = n ? 1 + (n - 1) * HELP : -FADE;
  p.raised = clamp((p.raised || 0) + (dt / time()) * speed, 0, 1);
  if (p.raised >= 1) raise(LIFE.friend);
}

/** any swing or shot that would have struck the fallen one helps them up */
function strikes(p) {
  const fresh = p.act && p.act !== swing;
  swing = p.act;
  for (const f of beside()) {
    if (!f.dead || G.real < (f.struck || 0)) continue;
    const near = hypot(f.x - p.x, f.z - p.z);
    const swung = fresh && near < ARM && Math.abs(angDiff(p.aim, angOf(f.x - p.x, f.z - p.z))) < 1.1;
    const shot = !swung && G.proj.some((q) => !q.own && hypot(q.x - f.x, q.z - f.z) < 1.2);
    if (!swung && !shot) continue;
    f.struck = G.real + 0.22;
    tell(f, 'mend');
    fx.burst({ n: 8, x: f.x, z: f.z, y: 0.6, c: C.gold, sp: 4, up: 4, life: 0.5 });
    audio.play('pickup', { v: 0.5, p: 1.2 + f.raised * 0.6 });
  }
}

hear('mend', {}, () => {
  const p = G.player;
  if (!p.dead) return;
  p.raised = clamp((p.raised || 0) + BLOW / time(), 0, 1);
  if (p.raised >= 1) raise(LIFE.friend);
});

/** what the interface tells the fallen one, or the friend who is helping */
export function plea() {
  if (!session.live || G.mode !== 'run') return null;
  const p = G.player;
  if (p.dead) return { mine: true, done: p.raised || 0, helped: helpers() > 0, falls };
  const f = beside().find((q) => q.dead && hypot(q.x - p.x, q.z - p.z) < REACH);
  return f ? { mine: false, name: f.name, done: f.raised, helped: true } : null;
}
