// The doors of a place: what stands over them, and walking through. Which doors there are is up to the mode.
//   run.doors = [{ d: the door in the arena, t: { type, reward, icon, c, label, sub, omen, restless, go }, open }]
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { rgb, rand, chance } from '../../core/utils.js';
import { ROOM_STATE, ROOM_TYPE } from '../../constants/rooms.js';
import { C } from '../combat/colors.js';
import { addInteractable } from '../interactables.js';
import { gateLight } from '../lights.js';
import { currentMode } from '../modes.js';
import { rewardColor, rewardIcon, rewardLine, rewardName } from '../rewards/registry.js';
import { OMEN } from '../rules.js';
import { transition } from '../scene.js';
import { emblem } from '../../ui/icons.js';
import { tr } from '../../lang/index.js';
import { EMBER } from './restless.js';

/** a door either says itself where it leads (t.go), or the mode knows */
export const goThrough = ({ t }) => transition(t.go || (() => currentMode().enter(t)));

export function openDoors() {
  const r = G.run;
  if (r.open === r.depth) return;
  r.open = r.depth;
  if (r.type === ROOM_TYPE.BOSS) G.arena.doorsVisible(true);
  audio.play('door', { v: 0.5, p: 1.3 });
  for (const q of r.doors) {
    q.open = true;
    const { d, t } = q;
    fx.wave(d.x, d.z, 3, C.gold, 0.5);
    fx.shake(0.12);
    const rw = t.reward;
    addInteractable({
      x: d.x - d.nx * 0.6,
      z: d.z - d.nz * 0.6,
      r: 2.3,
      own: 1,
      mark: t.icon || rewardIcon(rw),
      warn:
        t.type === ROOM_TYPE.ELITE
          ? 'elite'
          : t.type === ROOM_TYPE.GUARDIAN
            ? 'skull'
            : t.restless
              ? 'cinder'
              : t.omen
                ? OMEN[t.omen].icon
                : '',
      label:
        t.label && !rw?.kind
          ? t.label
          : t.type === ROOM_TYPE.GUARDIAN
            ? tr('run.enterRoom.guardian', { name: rewardName(rw) })
            : t.type === ROOM_TYPE.REALM || t.type === ROOM_TYPE.BOSS
              ? t.label
              : `${t.type === ROOM_TYPE.ELITE ? `${tr('run.openDoors.crownedFoes')} ` : ''}${rewardName(rw)}`,
      sub:
        t.sub || t.type === ROOM_TYPE.GUARDIAN
          ? t.sub || tr('run.openDoors.aStrongerFoeA')
          : t.type === ROOM_TYPE.ELITE
            ? rw?.kind === 'boon'
              ? tr('run.openDoors.harderFightBetterOdds')
              : tr('run.openDoors.harderFightAnd60')
            : t.type === ROOM_TYPE.EVENT
              ? tr('run.openDoors.noFightingHere')
              : rw && t.type === ROOM_TYPE.COMBAT
                ? rewardLine(rw)
                : '',
      omen: t.omen && OMEN[t.omen],
      draw: () => {},

      act() {
        if (G.swap) return;
        if (G.net.vote(r.doors.indexOf(q))) return;
        G.player.locked = 1;
        goThrough(q);
      },
    });
  }
}

/** a curtain of light across the way you came in */
function fogGate() {
  const c = rgb(G.arena.realm.orn);
  const e = G.arena.entry;
  const q = 1.7;
  fx.shaft(e.x + q, 0, e.z + q, 3.6, 4.2, c, 1 + Math.sin(G.time * 1.3) * 0.15);
  if (chance(0.3)) {
    const k = rand(-3.4, 3.4);
    fx.mote(e.x + q + k, rand(0.1, 1.6), e.z + q - k, c, 0.08, 1.4, 0.8);
  }
}

export function drawDoors() {
  if (G.run.type === ROOM_TYPE.BOSS && G.run.state === ROOM_STATE.FIGHT && !G.cine?.whole) fogGate();
  for (const { d, t, open } of G.run.doors || []) {
    if (!open && G.run.type === ROOM_TYPE.BOSS) continue;
    const X = d.x + d.nx * 0.5;
    const Z = d.z + d.nz * 0.5;
    const rw = t.reward;
    const c = t.icon ? rgb(t.c) : rewardColor(rw);
    const ic = t.icon || rewardIcon(rw);
    const a = open ? 1 : 0.34;
    const y = 3.5 + Math.sin(G.time * 1.7 + d.x) * 0.07;
    if (open) {
      gateLight(X, Z, c, -1.5 * d.nx, -1.5 * d.nz);
    }
    fx.glow(X, y, Z, 1.15, c, 0.5 * a);
    emblem(X, y, Z, 0.78, ic, c, a);
    if (t.type === ROOM_TYPE.ELITE || t.type === ROOM_TYPE.GUARDIAN) {
      emblem(X, y + 1.05, Z, 0.42, t.type === ROOM_TYPE.GUARDIAN ? 'skull' : 'elite', rgb(0xff5a5a), a);
    }
    if (t.restless) {
      emblem(X, y + 1.05, Z, 0.46, 'cinder', EMBER, a);
      if (Math.random() < 0.3)
        fx.mote(X + Math.random() * 2 - 1, 0.4, Z + Math.random() * 2 - 1, EMBER, 0.07, 1.8, 1.2);
    }
    if (t.omen) {
      const o = OMEN[t.omen];
      const q = rgb(o.c);
      const sx = 0.62 * d.nz * (t.type === ROOM_TYPE.ELITE ? 1 : 0);
      const sz = -0.62 * d.nx * (t.type === ROOM_TYPE.ELITE ? 1 : 0);
      emblem(X + sx, y + 1.05, Z + sz, 0.42, o.icon, q, a);
      if (open) {
        fx.rune(d.x - d.nx * 0.7, d.z - d.nz * 0.7, 1.5, q, 0.8, 1, 0.8);
        if (chance(0.2)) fx.mote(X + rand(-1, 1), 1, Z + rand(-1, 1), q, 0.08, 1.2, 1);
      }
    }
  }
}
