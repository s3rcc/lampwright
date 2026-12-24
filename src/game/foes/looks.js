// What is drawn of a foe: its model, the light at its feet, and the plate over its head.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { R } from '../../render/renderer.js';
import { C } from '../combat/colors.js';
import { rgb, clamp, damp } from '../../core/utils.js';
import { RARITY, RARITY_COLORS } from '../../constants/rarity.js';
import { snd } from './attacks.js';

/** the mark on a foe's plate, by rank; the lowest has none */
const PIP = [null, null, ...[RARITY.RARE, RARITY.EPIC, RARITY.LEGENDARY].map((r) => rgb(RARITY_COLORS[r]))];

export function sync(e, dt) {
  // rig follows entity
  const r = e.rig;
  const u = r.u;
  const h = e.hop || 0;
  e.def.pose?.(r, e, dt);
  r.x = e.x;
  r.y = h;
  r.base = e.vy || 0;
  r.z = e.z;
  r.yaw = e.yaw + (e.spinA || 0);
  if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 11);
  u.uFlash.value = Math.min(0.85, e.flash);
  u.uFlashCol.value.setRGB(1, 1, 1);
  const f = e.freeze > 0;
  const c = e.chill > 0;
  u.uTint.value.setRGB(
    e.tint0[0] * (f ? 0.5 : c ? 0.75 : 1),
    e.tint0[1] * (f ? 0.95 : c ? 0.95 : 1),
    e.tint0[2] * (f ? 1.7 : c ? 1.25 : 1),
  );
  if (!e.dead && e.spawnT <= 0) u.uDiss.value = e.fadeV;
  if (r.smooth) bossRig(e, r, dt);
  r.update(e.freeze > 0 ? 0 : dt);
}

/** feet, see-through window over the hero, glowing cracks */
function bossRig(e, r, dt) {
  const d = e.def;
  const u = r.u;
  if (dt > 0) {
    const vx = (e.x - (e.lx ?? e.x)) / dt;
    const vz = (e.z - (e.lz ?? e.z)) / dt;
    e.lx = e.x;
    e.lz = e.z;
    r.air = r.y > 0.2 ? 1 : 0;
    if (r.legs.length && !e.noWalk) {
      r.walk(dt, clamp(vx, -14, 14), clamp(vz, -14, 14), fx.H, {
        stride: d.stride,
        dur: d.stepT,
        lift: d.lift,

        land: (l) => {
          if (d.thud) {
            snd(e, 'step', 0.35 * d.thud, 0.6);
            fx.shake(0.05 * d.thud);
            fx.burst({
              n: 3,
              x: l.f.x,
              z: l.f.z,
              y: 0.1,
              sp: 2.4,
              up: 1,
              c: [0.22, 0.2, 0.22],
              kind: 2,
              size: 0.5,
              life: 0.5,
              a: 0.4,
            });
          }
        },
      });
    }
    d.solve?.(r, e, dt);
  }
  u.uVein.value.w = damp(u.uVein.value.w, e.vein || 0, 3, dt);
  if (e.vein) u.uVein.value.set(...(e.veinC || rgb(d.soul)), u.uVein.value.w);
  seeThrough(u);
}

/** a window in the giant's body wherever it covers the hero */
export function seeThrough(u) {
  const p = G.player;
  const S = u.uSee.value;
  if (p && !p.dead && !G.shot && R.main) {
    const q = R.toScreen(p.x, (p.gy || 0) + 1, p.z);
    S.set(
      (q.x / R.w) * R.main.width,
      (1 - q.y / R.h) * R.main.height,
      (R.main.height / R.h) * R.h * 0.13,
      Math.hypot(R.cam.position.x - p.x, R.cam.position.y - 1, R.cam.position.z - p.z) - 0.9,
    );
  } else {
    S.w = 0;
  }
}

/** its light on the floor, and a shield if it has one */
export function shine(e) {
  fx.ambient(e.x, e.z, e.r * 1.6, rgb(e.def.soul), 0.1 + (e.elite ? 0.15 : 0));
  if (e.shield > 0) {
    fx.ring(e.x, e.z, e.r + 0.35, C.moth, 0.8, 0.15);
    fx.glow(e.x, e.h * 0.5, e.z, e.h * 0.75, C.moth, 0.35, 6, 0.12);
  }
}

/** rank, life and armour, over the head */
export function plate(e, dt) {
  const d = e.def;
  {
    const rk = e.elite ? 4 : d.rank || 0;
    if (rk > 1 && !e.boss && !e.ghost) {
      const y = e.h + 0.42;
      if (rk === 4) {
        fx.icon(e.x, y + 0.4, e.z, 0.2, fx.sign('elite'), PIP[4]);
      } else {
        for (let k = 1; k < rk; k++) {
          const o = (k - rk / 2) * 0.26;
          fx.icon(e.x + o * 0.707, y + (e.armor > 0 ? 0.34 : 0.2), e.z - o * 0.707, 0.1, fx.sign('passive'), PIP[rk]);
        }
      }
    }
    // bars
    e.hpG = damp(e.hpG, e.hp, e.lastHit > G.time - 0.35 ? 0 : 7, dt);
    if (!e.boss && !e.ghost && (e.hp < e.maxHp || e.elite || e.armor < e.maxArmor)) {
      const w = 0.45 + Math.min(0.5, e.maxHp / 700);
      const y = e.h + 0.42;
      fx.bar(e.x, y, e.z, w, 0.065, e.elite ? rgb(e.crown.c) : C.enemy, e.hp / e.maxHp, e.hpG / e.maxHp);
      if (e.armor > 0) fx.bar(e.x, y + 0.16, e.z, w, 0.045, C.armor, e.armor / e.maxArmor, 0);
    }
  }
}
