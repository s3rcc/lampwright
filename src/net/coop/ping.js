// Pointing: a light and a bell where a player's cursor is, for those who play without talking.
import { G } from '../../core/state.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { fx } from '../../render/fx.js';
import { R } from '../../render/renderer.js';
import { hypot } from '../../core/utils.js';
import { C } from '../../game/combat.js';
import { link } from '../link.js';
import { session, on } from './session.js';
import { hear, tellAll, num } from './messages.js';
import { foeBy } from './foes.js';

const STAY = 3; // seconds
const pings = new Map(); // player id -> { x, z, foe, t }: one each
let wait = 0;

on('place', () => pings.clear());

function show(id, x, z, uid) {
  pings.set(id, { x, z, foe: foeBy(uid), t: STAY });
  audio.play('bell', { x, z, v: 0.5, p: 1.5 });
}

export function ping() {
  if (!session.live || G.mode !== 'run' || G.real < wait) return;
  wait = G.real + 0.5;
  const at = R.pickGround(input.sx, input.sy, 0.4);
  const foe = G.enemies.find((e) => !e.dead && !e.ghost && hypot(e.x - at.x, e.z - at.z) < e.r + 0.8);
  tellAll('ping', { x: +at.x.toFixed(2), z: +at.z.toFixed(2), u: foe?.uid });
  show(link.me, at.x, at.z, foe?.uid);
}

hear('ping', {}, (m, f) => {
  if (G.real < (f.pinged || 0)) return;
  f.pinged = G.real + 0.4;
  show(f.id, num(m.x, -99, 99), num(m.z, -99, 99), m.u);
});

export function draw(dt) {
  for (const [id, q] of pings) {
    q.t -= dt;
    if (q.t <= 0) {
      pings.delete(id);
      continue;
    }
    const on = q.foe && !q.foe.dead ? q.foe : q;
    const c = (id === link.me ? G.player.col : session.friends.get(id)?.col) || C.gold;
    const a = Math.min(1, q.t * 2);
    const r = (q.foe?.r || 0.7) + 0.25 + Math.abs(Math.sin(G.real * 4)) * 0.25;
    fx.ring(on.x, on.z, r, c, a, 0.16);
    fx.beam(on.x, 0.2, on.z, on.x, 5, on.z, 0.7, c, 0.35 * a);
    fx.glow(on.x, 2.4, on.z, 1, c, 0.7 * a);
  }
}
