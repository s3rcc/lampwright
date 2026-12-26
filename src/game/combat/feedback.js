// What the player sees, hears and feels when a blow lands. No rule is decided here: leave any of it out and the fight
// goes the same way. Called by blows.js at the right moment, because the order of effects is part of a recording.
import { Vector3 } from 'three';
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

/** an Attack that does not stop it. Shown now and then: a flurry would hide the foe */
export function showStands(foe) {
  if (foe.stoodAt > G.time - 0.35) return;
  foe.stoodAt = G.time;
  fx.glow(foe.x, heightOf(foe) * 0.6, foe.z, 1.7, C.armor, 1.1, 7);
  audio.play('block', { x: foe.x, z: foe.z, v: 0.22, p: 1.25 });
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

/** a foe has taken hold of somebody */
export function showSeized(foe, hero) {
  const { x, z } = hero;
  audio.play('slam', { x, z, v: 0.8, p: 0.8 });
  audio.play('gear', { x, z, v: 0.7, p: 0.7 });
  fx.wave(x, z, 2.6, C.enemy, 0.35);
  fx.burst({ n: 16, x, z, y: 1, c: soulOf(foe), sp: 6, up: 4 });
  if (hero === G.player) fx.shake(0.5);
}

/** and has lost them again */
export function showFreed(hero) {
  const { x, z } = hero;
  audio.play('shatter', { x, z, v: 0.7 });
  fx.wave(x, z, 3.2, C.gold, 0.45);
  fx.burst({ n: 18, x, z, y: 1, c: C.gold, sp: 7, up: 5 });
}

export function showHeal(hero, life) {
  const { x, z } = hero;
  fx.number(x, 2.3, z, 0, C.heal, 1, '+' + Math.round(life));
  fx.px('heal', x, 0.1, z, C.heal, 0.036, undefined, hero);
  fx.burst({ n: 16, x, z, y: 0.3, rad: 0.7, c: C.heal, sp: 1, up: 5, grav: -1, kind: 0, size: 0.1 });
  audio.play('heal', { v: 0.6 });
}

// ------------------------------------------------------------ the second hand (game/spare)
/** it is out, or away again */
export function showDrawn(hero, { def, out }) {
  const { x, z } = hero;
  hero.flash = 0;
  hero.rig.squash(out ? 1.2 : 0.85);
  audio.play(def.hull ? 'gear' : 'swing2', { v: 0.6, p: out ? 1 : 0.8 });
  if (def.hull && !out) showOpened(hero);
  if (def.hull || !out) return;
  audio.play('ready', { v: 0.35, p: 1.2 });
  fx.wave(x, z, 2.2, def.c, 0.3);
  fx.light(x, 1.4, z, def.c, 6, 0.3, 2.5);
  fx.burst({ n: 12, x, z, y: 1.1, c: def.c, sp: 5, up: 4 });
}

const STEAM = [0.5, 0.48, 0.46];
/** steam, all round and close to the floor. n: how much of it */
const steam = (x, z, n, y = 0.3) =>
  fx.burst({ n, x, z, y, rad: 0.5, c: STEAM, kind: 2, size: 0.75, sp: 3.4, up: 1.4, life: 0.7, a: 0.42 });

/** the hatch flies open, and they are out */
function showOpened({ x, z }) {
  audio.play('block', { v: 0.55, p: 0.6 });
  steam(x, z, 12, 1.4);
}

/** the floor opens round them, and an engine begins to put itself together */
export function showClosing({ x, z }, def) {
  audio.play('boom', { v: 0.3, p: 1.5 });
  fx.rune(x, z, 2.6, def.c, 0.9, 1, 3);
  fx.art('rubble', x, 0, z, def.c, 1.6);
  fx.light(x, 1.4, z, def.c, 7, 0.5, 2.5);
  steam(x, z, 10);
}

/** one part of an engine has snapped into place. i: which of LOCKS: legs, trunk, left arm, right arm, head */
export function showLock(hero, def, i) {
  const side = [0, 0, 1, -1, 0][i];
  const x = hero.x + Math.cos(hero.yaw) * side * 0.8;
  const z = hero.z - Math.sin(hero.yaw) * side * 0.8;
  const y = def.tall * [0.2, 0.5, 0.65, 0.65, 0.85][i];
  audio.play('block', { v: 0.5, p: 0.6 + i * 0.12 });
  audio.play('gear', { v: 0.35, p: 0.9 + i * 0.15 });
  fx.burst({ n: 9, x, z, y, c: C.ember, sp: 6, up: 3, grav: 12, life: 0.4, size: 0.09 });
  fx.light(x, y, z, def.c, 5, 0.16, 2);
  hero.rig.squash(0.94, 0.12);
  fx.shake(0.1);
}

/** it stands, and lets everybody know */
export function showDressed(hero, def) {
  const { x, z } = hero;
  audio.play('slam', { v: 0.8, p: 0.75 });
  audio.play('ready', { v: 0.45, p: 0.8 });
  fx.art('quake', x, 0, z, def.c, 3.2, hero.yaw);
  fx.wave(x, z, 4.2, def.c, 0.4);
  fx.light(x, 2, z, def.c, 10, 0.4, 3);
  for (const [n, y] of [
    [8, 0.2],
    [6, def.tall * 0.75],
  ])
    steam(x, z, n, y);
  hero.rig.squash(0.82, 0.3);
  fx.shake(0.4);
  input.rumble(140, 0.7, 0.4);
}

/** there was one blow left in it, and that was it */
export function showSpent(hero, def) {
  const { x, z } = hero;
  audio.play('shatter', { v: 0.8, p: 0.8 });
  fx.px('shatter', x, 1.2, z, def.c, 0.04);
  fx.burst({ n: 22, x, z, y: 1.2, c: def.c, sp: 7, up: 5 });
  fx.number(x, 2.6, z, 0, def.c, 1, tr('spare.broken', { name: def.name }));
}

const tallest = (hero) => hero.spare?.def.tall || 2.2;

/** a hull has taken a blow */
export function showHull(hero, dmg) {
  const { x, z } = hero;
  audio.play('block', { v: 0.7, p: 0.7 });
  fx.burst({ n: 14, x, z, y: 2, c: C.ember, sp: 8, up: 4 });
  fx.number(x, tallest(hero) + 0.3, z, dmg, C.armor, 0.95);
  hero.rig.squash(0.95);
  hero.flash = 0.1;
  fx.shake(0.2);
  input.rumble(90, 0.4, 0.2);
}

/** smoke from the chimneys; the emptier it is, the blacker, and at the end it burns */
export function showSmoke(hero, spare, dt) {
  const share = Math.min(spare.left / spare.def.most, spare.hull / spare.def.hull);
  if (Math.random() > dt * 16) return;
  const { stacks } = spare.def;
  const [side, high, ahead] = stacks[Math.floor(Math.random() * stacks.length)];
  const x = hero.x + Math.cos(hero.yaw) * side + Math.sin(hero.yaw) * ahead;
  const z = hero.z - Math.sin(hero.yaw) * side + Math.cos(hero.yaw) * ahead;
  const g = 0.1 + share * 0.16;
  fx.burst({
    n: 1,
    x,
    z,
    y: high + hero.y,
    c: [g, g, g],
    kind: 2,
    size: 0.55,
    sp: 0.3,
    up: 2,
    grav: -1.4,
    life: 0.9,
    a: 0.45,
  });
  if (share < 0.25) fx.burst({ n: 1, x, z, y: high * 0.67 + hero.y, c: C.ember, sp: 1.5, up: 3, life: 0.5 });
}

/** what was worn bursts */
export function showWreck(hero, def) {
  const { x, z } = hero;
  const { r } = def.blast;
  hitstop(0.06);
  audio.play('boom', { v: 1, p: 0.75 });
  audio.play('shatter', { v: 0.8, p: 0.6 });
  fx.boom(x, z, r, def.c, 1.3);
  fx.climax(x, z, 0.6);
  fx.art('rubble', x, 0, z, def.c, 2.4);
  fx.shards(x, z, 14, { r: 1.6, h: 0.9, w: 0.26, c: [0.42, 0.26, 0.12], d: 0.9, lean: 0.8 });
  fx.number(x, 2.8, z, 0, def.c, 1.15, tr('spare.broken', { name: def.name }));
  input.rumble(300, 1, 0.6);
}

// ------------------------------------------------------------ thralls (game/thralls)
const v3 = new Vector3();
/** the shadows in the light of each kind */
const GLOOM = { walker: [0.03, 0.1, 0.02], hound: [0.12, 0.07, 0.03], warden: [0.2, 0.06, 0.015] };
const gloomOf = (thrall) => GLOOM[thrall.kind] || GLOOM.walker;

/** the floor opens, and somebody climbs out */
export function showRise(thrall) {
  const { x, z, def } = thrall;
  const k = def.size;
  fx.art('grave', x, 0, z, def.c, 1.25 * k, 0, gloomOf(thrall));
  for (const s of [-1, 1]) fx.art('hand', x + s * 0.4 * k, 0, z + 0.2, def.c, 0.55 * k, 0, gloomOf(thrall), s > 0);
  fx.light(x, 1, z, def.c, 4, 0.4, 1.6);
  audio.play('spawn', { x, z, v: 0.45, p: 1.5 / k });
}

/** a candle put on again */
export function showKindled(thrall) {
  const { x, z, def } = thrall;
  fx.art('snuff', x, 0.4, z, def.c, 0.8 * def.size, 0, gloomOf(thrall));
  fx.wave(x, z, 1.4 * def.size, def.c, 0.35, 0.12);
  audio.play('fire', { x, z, v: 0.3, p: 1.6 });
}

/** it has gone wild */
export function showWild(thrall) {
  const { x, z, def } = thrall;
  fx.art('snuff', x, 0.2, z, def.c, 1.1 * def.size, 0, gloomOf(thrall));
  fx.light(x, 1.2, z, def.c, 4, 0.4, 2);
}

/** one more of the dead can be called */
export function showCallBack(hero) {
  fx.wave(hero.x, hero.z, 1.2, hero.col, 0.35, 0.12);
  audio.play('kindle', { v: 0.28, p: 1.5 });
}

/** a thrall's blow, at the end of its arm. A big one shakes the floor */
export function showBite(thrall) {
  const { def, yaw } = thrall;
  const ahead = (def.reach + thrall.r) * 0.8;
  const x = thrall.x + Math.sin(yaw) * ahead;
  const z = thrall.z + Math.cos(yaw) * ahead;
  if (!def.wide) {
    fx.art('claw', thrall.x, 0.9, thrall.z, def.c, ahead + 0.25, yaw, gloomOf(thrall), thrall.uid & 1);
    audio.play('swing2', { x, z, v: 0.16, p: 1.5, gap: 0.06 });
    return;
  }
  fx.art('grave', x, 0, z, def.c, def.wide, yaw, gloomOf(thrall));
  audio.play('slam', { x, z, v: 0.45, p: 1.5 - def.size * 0.35, gap: 0.05 });
  if (def.wide > 3) fx.shake(0.25);
}

/** it has jumped, and comes down */
export function showLanding(thrall, r) {
  const { x, z, def } = thrall;
  fx.art('grave', x, 0, z, def.c, r, thrall.yaw, gloomOf(thrall));
  audio.play('hit1', { x, z, v: 0.35, p: 1.2 / def.size, gap: 0.05 });
}

/** its candle has burnt down */
export function showSnuffed(thrall) {
  const { x, z, def } = thrall;
  fx.art('puff', x, 0.3, z, def.c, 0.8 * def.size, 0, gloomOf(thrall));
  audio.play('die', { x, z, v: 0.2, p: 1.7 });
}

/** the candle on its head: the lower the wax, the smaller the flame. It gutters before it goes out */
export function showCandle(thrall) {
  const { def, rig, wax, fullWax, swiftTime, wildTime } = thrall;
  const left = clamp(wax / fullWax, 0, 1);
  const gutter = wax < 3 ? 0.55 + 0.45 * Math.sin(G.time * 22 + thrall.uid) : 1;
  rig.at('candle', v3);
  const size = (0.26 + 0.2 * left) * def.size * gutter * (wildTime > 0 ? 1.9 : swiftTime > 0 ? 1.35 : 1);
  fx.glow(v3.x, v3.y - fx.H(v3.x, v3.z), v3.z, size, def.c, 0.6);
  fx.pool(thrall.x, thrall.z, thrall.r * 3.4, def.c, (wildTime > 0 ? 0.4 : 0.14) + 0.1 * left);
  showTimeLeft(rig, def.size, left);
}

/** the bar over a thrall, green like that of every ally. left: share of its candle, 0 to 1 */
export function showTimeLeft(rig, size, left) {
  rig.at('candle', v3);
  fx.bar(v3.x, v3.y - fx.H(v3.x, v3.z) + 0.42, v3.z, 0.26 + 0.14 * size, 0.05, C.ally, left, 0);
}
