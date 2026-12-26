// How the Last Ferry looks and sounds. The rules are in ferry.js.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { TAU, rgb } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { FERRY } from '../../world/river.js';
import { C } from '../combat/colors.js';
import { HOLD, PARTS, partAt } from './ferry-sums.js';
import { tr } from '../../lang/index.js';

const WATER = rgb(0x3a7f8c);
const FOAM = rgb(0x9fd8d8);
const OIL = rgb(0xe8a040);
const SMOKE = [0.12, 0.1, 0.12];
const WOOD = [0.42, 0.28, 0.18];

const play = (id, at, o) => audio.play(id, { x: at.x, z: at.z, ...o });
const on = (d, side, ahead) => [
  d.x + side * Math.cos(d.a) + ahead * Math.sin(d.a),
  d.z - side * Math.sin(d.a) + ahead * Math.cos(d.a),
];

/** its lamp, the water it pushes aside, and smoke where it is broken */
export function drawFerry(d, F, r) {
  const flicker = 0.92 + Math.sin(G.time * 11) * 0.04 + Math.sin(G.time * 7.3) * 0.04;
  const [lx, lz] = on(d, 0, 1.24);
  const low = partAt(r.hull) === 2 && r.hull[2] < 0.4;
  const c = low ? rgb(0xff8a4a) : C.gold;
  fx.glow(lx, 3.1, lz, 1.5, c, flicker);
  fx.lamp(lx, 3.4, lz, C.gold, 13, 1.15 * flicker);
  fx.ambient(d.x, d.z, 7, C.gold, 0.22 * flicker);
  const speed = F.pace / 1.5;
  if (speed > 0.05) {
    const [bx, bz] = on(d, 0, FERRY.hz - 0.5);
    fx.prow(bx, bz, d.a, 1.9, 0.28 + speed * 0.3, FOAM, WATER, 0, 0.75, G.time);
    if (Math.random() < 0.5 * speed) {
      const [wx, wz] = on(d, (Math.random() - 0.5) * 3, -FERRY.hz - Math.random());
      fx.mote(wx, 0.08, wz, FOAM, 0.1, 1.2, 0.05, 0.5);
    }
  }
  r.hull.forEach((v, i) => {
    if (v >= 0.45 || Math.random() > (v > 0 ? 0.08 : 0.22)) return;
    const [x, z] = i === 2 ? on(d, 0, 2) : on(d, i ? -1.6 : 1.6, (Math.random() - 0.5) * 4);
    fx.burst({ n: 1, x, z, y: 0.2, sp: 0.4, up: 1.6, grav: -1, c: SMOKE, kind: 2, size: 0.6, life: 1.4, a: 0.4 });
  });
}

export function drawBell({ x, z }, F) {
  if (F.begun && F.going !== 'moored') return;
  const beat = 0.5 + Math.sin(G.time * 4) * 0.5;
  fx.glow(x, 1.4, z, 0.8 + beat * 0.3, C.gold, 0.5 + beat * 0.4);
  if (!F.begun) fx.shaft(x, 0, z, 0.5, 5, C.gold, 0.4 + beat * 0.35);
}

export function drawSeep(q, F, i) {
  const dry = F.going === 'dry' && q.stop === F.stop;
  if (F.spent[i]) return;
  fx.ambient(q.x, q.z, 1.9, OIL, 0.35);
  if (!dry) return;
  const cask = F.casks.find((c) => c.at === 'seep' && c.seep === i);
  if (!cask) {
    const wants = F.casks.some((c) => c.at !== 'in' && c.full < 1);
    if (wants) fx.shaft(q.x, 0, q.z, 0.55, 5, OIL, 0.5 + Math.sin(G.time * 3 + i) * 0.15);
  } else if (cask.full < 1) {
    fx.ring(q.x, q.z, HOLD, OIL, 0.55, 0.05);
    fx.circ(q.x, q.z, 1.5, OIL, 0.7, cask.full);
    if (Math.random() < 0.3) fx.mote(q.x, 0.7, q.z, OIL, 0.09, 0.7, 1.4);
  } else {
    const beat = 0.5 + Math.sin(G.time * 5) * 0.5;
    fx.ring(q.x, q.z, 1.4 + beat * 0.2, C.gold, 0.9, 0.12);
    fx.shaft(q.x, 0, q.z, 0.6, 6, C.gold, 0.6 + beat * 0.4);
  }
}

export function drawSluice(gate) {
  if (Math.hypot(gate.x - G.player.x, gate.z - G.player.z) > 26) return;
  fx.glow(gate.x, 2.4, gate.z, 0.9, rgb(G.arena.realm.orn), 0.35 + Math.sin(G.time * 1.6) * 0.1);
}

export function showSluice(gate) {
  play('door', gate, { v: 1, p: 0.7 });
  play('gear', gate, { v: 0.6, p: 0.7 });
  fx.shake(0.25);
  fx.wave(gate.x, gate.z, 7, rgb(G.arena.realm.orn), 0.7);
  for (const o of gate.piles) fx.burst({ n: 3, x: o.x, z: o.z, y: 0.2, c: FOAM, sp: 2, up: 4, grav: 9, life: 0.7 });
  G.ui.roomTag(tr('voyage.sluice'));
}

/** rung: go is true if it sets out, false if it stops */
export function showBell(at, go) {
  play('bell', at, { v: 0.8, p: go ? 1.15 : 0.9 });
  fx.wave(at.x, at.z, go ? 7 : 4, C.gold, 0.7);
  fx.light(at.x, 2, at.z, C.gold, 10, 0.5, 4);
}

export function showBlow(d, part) {
  const side = part === 1 ? -1.6 : part === 0 ? 1.6 : 0;
  const [x, z] = on(d, side, (Math.random() - 0.5) * 5);
  play('block', { x, z }, { v: 0.35, p: 0.65 });
  fx.burst({ n: 5, x, z, y: 0.5, c: WOOD, sp: 3, up: 4, grav: 14, life: 0.6, size: 0.13, kind: 2, a: 0.9 });
}

export function showBroken(d, part) {
  if (part < 0) return;
  play('shatter', d, { v: 1, p: 0.7 });
  play('slam', d, { v: 0.9 });
  fx.shake(0.6);
  const [x, z] = part === 2 ? on(d, 0, 0) : on(d, part ? -1.8 : 1.8, 0);
  fx.burst({ n: 24, x, z, y: 0.4, rad: 1.6, c: WOOD, sp: 6, up: 7, grav: 14, life: 1, size: 0.2, kind: 2, a: 0.9 });
  fx.wave(x, z, 5, C.white, 0.5);
  G.ui.toast(tr(`voyage.hull.${PARTS[part]}Gone`), part === 2 ? tr('voyage.hull.lost') : tr('voyage.hull.gone'));
}

export function showMending({ x, z }, dt) {
  fx.ring(x, z, 1.1 + Math.sin(G.time * 10) * 0.06, C.gold, 0.8, 0.1);
  if (Math.random() > dt * 7) return;
  play('temper', { x, z }, { v: 0.22, p: 1.2 + Math.random() * 0.3 });
  fx.burst({ n: 5, x, z, y: 0.5, c: C.gold, sp: 3, up: 4, grav: 10, life: 0.4 });
}

export function showPoured(at, all) {
  play('water', at, { v: 0.7, p: 1.2 });
  play(all ? 'ready' : 'boon', at, { v: 0.6 });
  fx.burst({ n: 14, x: at.x, z: at.z, y: 0.9, c: OIL, sp: 3, up: 4, life: 0.6 });
  if (!all) return;
  fx.wave(at.x, at.z, 9, C.gold, 0.8);
  G.ui.roomTag(tr('voyage.full'));
}

export function showDry(casks) {
  audio.play('gear', { v: 0.7, p: 0.55 });
  G.ui.toast(tr('voyage.dry.name'), tr('voyage.dry.d', { n: casks }));
}

export function showAground(d) {
  play('door', d, { v: 0.8, p: 0.8 });
  fx.shake(0.2);
  fx.wave(d.x, d.z, 9, C.gold, 0.9);
  if (G.arena.river.star) return;
  G.ui.roomTag(tr('voyage.there'));
}

/** a hoard that still holds something; near: how the hero of this screen sees it */
export function drawHoard(q) {
  if (q.empty) return;
  const beat = 0.5 + Math.sin(G.time * 2.4 + q.x) * 0.5;
  fx.glow(q.x, 0.9, q.z, 0.7 + beat * 0.2, C.gold, 0.5);
  fx.ambient(q.x, q.z, 3, C.gold, 0.3);
  if (Math.random() < 0.06) {
    const a = Math.random() * TAU;
    fx.mote(q.x + Math.sin(a) * 0.7, 0.6, q.z + Math.cos(a) * 0.7, C.gold, 0.07, 1.3, 1);
  }
}

export function showLoot(q) {
  play('boon', q, { v: 0.6 });
  play('shatter', q, { v: 0.35, p: 1.3 });
  fx.wave(q.x, q.z, 3, C.gold, 0.4);
  fx.burst({ n: 16, x: q.x, z: q.z, y: 0.7, c: C.gold, sp: 4, up: 6, grav: 12, life: 0.7 });
}
