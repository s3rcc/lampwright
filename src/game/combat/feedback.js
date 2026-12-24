// What the player sees, hears and feels when a blow lands. No rule is decided here: leave any of it out and the fight
// goes the same way. Called by blows.js at the right moment, because the order of effects is part of a recording.
import { G, hitstop } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { input } from '../../core/input.js';
import { chance, clamp, rgb } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { R } from '../../render/renderer.js';
import { C } from './colors.js';
import { tr } from '../../lang/index.js';

const soulOf = (foe) => rgb(foe.def?.soul || 0xffa050);
const heightOf = (foe) => (foe.def?.h || 1.6) * (foe.scale || 1);

/** it cannot be hurt right now */
export function showUntouched(foe) {
  fx.burst({ n: 3, x: foe.x, z: foe.z, y: 1.2, c: C.grey, sp: 4 });
  audio.play('block', { v: 0.3 });
}

/** guard, shield or armour has given way */
function showBroken({ x, z }, { guardBroke, shieldBroke, armorBroke }) {
  if (guardBroke) {
    fx.wave(x, z, 2.4, C.armor, 0.3);
    fx.burst({ n: 16, x, z, y: 1.2, c: C.armor, sp: 9, up: 5 });
    audio.play('shatter', { x, z, v: 0.8, p: 0.7 });
  }
  if (shieldBroke) {
    fx.burst({ n: 14, x, z, y: 1.3, c: C.moth, sp: 7 });
    audio.play('shatter', { x, z, v: 0.6 });
  }
  if (armorBroke) {
    fx.wave(x, z, 2.4, C.armor, 0.3);
    fx.burst({ n: 16, x, z, y: 1.2, c: C.armor, sp: 8, up: 5 });
    audio.play('shatter', { x, z, v: 0.7 });
  }
}

/** a blow and what came of it (damage.js). at: where it struck */
export function showHit(blow, out, { at, crit, heavy }) {
  const { foe, hero, proc, src, o } = blow;
  const { damage, blocked } = out;
  const col = o.c || (proc ? C.white : hero.slotCol[src] || hero.col);
  const top = at !== foe ? 1.6 : heightOf(foe);
  showBroken(at, out);
  foe.flash = blocked ? 0.25 : foe.boss || foe.mini ? 0.2 : 0.8;
  fx.number(
    at.x,
    top + 0.3,
    at.z,
    damage,
    crit ? C.crit : proc ? col : blocked ? C.grey : C.white,
    crit ? 1.55 : proc ? 0.72 : clamp(0.8 + damage / 160, 0.85, 1.35),
    crit ? Math.round(damage) + '!' : undefined,
  );
  if (!proc) showBlow(blow, { at, crit, heavy, blocked, col, top });
}

function showBlow({ foe, o, ang }, { at, crit, heavy, blocked, col, top }) {
  const { x, z } = at;
  fx.burst({
    n: crit ? 14 : heavy ? 11 : 6,
    x: x - Math.sin(ang) * at.r * 0.6,
    z: z - Math.cos(ang) * at.r * 0.6,
    y: top * 0.55,
    ang,
    spread: 0.7,
    sp: heavy ? 13 : 9,
    up: 4,
    c: crit ? C.crit : col,
    life: 0.35,
    size: heavy ? 0.1 : 0.075,
  });
  fx.glow(x, top * 0.55, z, 1.3, col, 0.9, 9);
  if (blocked || crit || !(foe.pxT > G.time)) {
    foe.pxT = G.time + 0.07;
    const hx = x - Math.sin(ang) * at.r * 0.5;
    const hz = z - Math.cos(ang) * at.r * 0.5;
    if (blocked) {
      fx.px('block', hx, top * 0.3, hz, C.armor, 0.03, ang);
    } else if (crit) {
      fx.px('crit', hx, top * 0.15, hz, C.crit, 0.04, ang);
    } else if (!o.soft || heavy) {
      fx.px('hit', hx, top * 0.25, hz, col, heavy ? 0.036 : 0.026, ang);
    }
  }
  if (blocked) {
    audio.play('block', { x, z, v: 0.5 });
  } else {
    audio.play(o.snd || (heavy ? 'hitH' : chance(0.5) ? 'hit1' : 'hit2'), { x, z, v: heavy ? 0.85 : 0.6 });
  }
  if (crit) {
    audio.play('crit', { x, z, v: 0.5 });
    fx.shake(0.15);
    if (heavy) hitstop(0.05);
  }
  if (heavy && !foe.sqL) {
    foe.rig?.squash(0.84);
  } else if ((foe.rig?.sqT ?? 0) >= 1) {
    foe.rig?.squash(0.93, 0.12);
  }
  if (!o.soft) {
    fx.kick(ang, heavy ? 0.16 : 0.05);
    if (heavy) {
      hitstop(0.065);
      fx.shake(0.3);
    }
    if (heavy && o.om) fx.climax(x, z, 0.5, ang);
  }
}

export function showDeath(foe) {
  const { x, z } = foe;
  const soul = soulOf(foe);
  const great = !foe.boss && (foe.elite || foe.def?.mass > 2 || !G.enemies.some((q) => q !== foe && !q.dead));
  audio.play('die', { x, z, v: great ? 0.5 : 0.7, p: foe.def?.mass > 2 ? 0.7 : 1.1 });
  if (great) audio.play('kill', { x, z, v: 0.85 });
  fx.burst({ n: 18, x, z, y: heightOf(foe) * 0.5, sp: 7, up: 5, c: soul, life: 0.8, rad: foe.r });
  fx.burst({
    n: 5,
    x,
    z,
    y: 0.6,
    sp: 2,
    up: 2,
    c: C.dark,
    kind: 2,
    size: 0.7 * (foe.scale || 1),
    life: 0.9,
    grav: -1,
    a: 0.5,
  });
  fx.light(x, 1.2, z, soul, 5, 0.3, 2);
  fx.px(foe.boss ? 'smite' : 'poof', x, 0.05, z, soul, foe.boss ? 0.08 : 0.034 + foe.r * 0.022);
  if (!foe.boss) {
    hitstop(0.04);
    fx.shake(0.22);
  }
}

// ------------------------------------------------------------ the hero
export const showDodge = (hero) => fx.number(hero.x, 2.3, hero.z, 0, C.frost, 0.9, tr('combat.hurtPlayer.dodge'));

export function showGuarded({ x, z }) {
  audio.play('block');
  fx.wave(x, z, 2, C.gold, 0.25);
  fx.shake(0.2);
}

export function showBarrier({ x, z }, blast) {
  audio.play('shatter');
  fx.burst({ n: 20, x, z, c: C.frost, sp: 7 });
  fx.wave(x, z, 2.4, C.frost, 0.3);
  if (blast) fx.boom(x, z, 4, C.gold, 0.8);
}

/** dot: a little at a time, from standing in something */
export function showWound(hero, dmg, dot) {
  R.hurt = 0.6;
  R.chroma = 0.6;
  fx.shake(dot ? 0.15 : 0.55);
  if (!dot) {
    hitstop(0.07);
    hero.rig.squash(0.85);
    input.rumble(180, 0.7, 0.4);
  }
  audio.play('hurt', { v: 0.9 });
  fx.burst({ n: 14, x: hero.x, z: hero.z, y: 1.2, c: C.enemy, sp: 8, up: 4 });
  fx.number(hero.x, 2.2, hero.z, dmg, C.enemy, 1.1);
}

export function showHeal(hero, life) {
  const { x, z } = hero;
  fx.number(x, 2.3, z, 0, C.heal, 1, '+' + Math.round(life));
  fx.px('heal', x, 0.1, z, C.heal, 0.036, undefined, hero);
  fx.burst({ n: 16, x, z, y: 0.3, rad: 0.7, c: C.heal, sp: 1, up: 5, grav: -1, kind: 0, size: 0.1 });
  audio.play('heal', { v: 0.6 });
}
