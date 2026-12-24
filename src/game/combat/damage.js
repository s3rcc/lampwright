// Working out blows. Nothing here draws, sounds or changes anything: a blow goes in, numbers come out, so a test can
// ask it whatever it likes. blows.js carries the answer out.
//
// A blow: { foe, hero, st, src, proc, o, run, ang, away, backstab }
//   st      the hero's stats        src   what it was dealt with: attack, special, dot, ...
//   proc    a second effect of another blow: it gains nothing from how the hero stands
//   ang     its direction           away  how far the hero is from the place that was struck
import { angDiff, angOf, clamp } from '../../core/utils.js';

/** second effects */
export const PROC = new Set(['dot', 'arc', 'surge', 'hex', 'zone', 'thorns', 'burst']);

/** a value that only counts under a condition */
const when = (is, value) => (is ? value : 0);

// ------------------------------------------------------------ bonuses: these are added up, then multiply once
/** what every blow gains. A new bonus is one more line; keep it at the end */
const BONUS_ALWAYS = [
  ({ st, run }) => when(st.blazeDmg && run, Math.min(30, run?.streak) * st.blazeDmg),
  ({ run }) => run?.omenD?.mine || 0,
];

/** what only the blow itself gains, not its second effects */
const BONUS_BLOW = [
  ({ foe, st }) => when(foe.burn > 0, st.vsBurn),
  ({ foe, st }) => when(foe.chill > 0, st.vsChill),
  ({ foe, st }) => when(foe.hexT > 0, st.vsHex),
  ({ foe, st }) => when(foe.dazzle > 0, st.vsDazzle),
  ({ foe, st }) => when(foe.hp >= foe.maxHp, st.vsFull),
  ({ foe, st }) => when(foe.armor > 0, st.vsArmor),
  ({ hero, st }) => when(hero.dashHot > 0, st.afterDash),
  ({ hero, st }) => when(hero.hp > hero.maxHp * 0.8, st.highHp),
  ({ hero }) => when(hero.rage > 0, hero.rageV || 0),
  ({ foe, st }) => when(st.vsLow && foe.hp < foe.maxHp * 0.35, st.vsLow),
  ({ hero }) => when(hero.zenT > 0, 0.4),
  ({ hero }) => hero.trAdd + hero.addB,
  ({ st, away }) => (away > 6.5 ? st.far : when(away < 3, st.near)),
];

export function bonusOf(blow) {
  const { st, src, o, proc } = blow;
  let sum = st.all + (st[src] || 0) + (o.om ? st.omega : 0);
  if (!proc) for (const line of BONUS_BLOW) sum += line(blow);
  for (const line of BONUS_ALWAYS) sum += line(blow);
  return sum;
}

// ------------------------------------------------------------ factors: each multiplies on its own
export const fromBehind = ({ foe, hero, proc, src, ang }) =>
  !proc && !foe.boss && (hero.shroud > 0 || Math.abs(angDiff(foe.yaw, ang)) < 1.0) && src !== 'nova';

const FACTORS = [
  ({ backstab, st }) => (backstab ? 1.2 + st.backstab : 1),
  ({ hero, foe, proc }) => (!proc && (hero.gy || 0) > (foe.gy || 0) + 0.8 ? 1.15 : 1), // from higher ground
  ({ foe }) => (foe.mark > 0 ? 1.2 : 1),
  ({ foe }) => (foe.freeze > 0 ? 1.2 : 1),
  ({ foe }) => (foe.vuln > 0 ? 1.3 : 1),
];

/** what the blow would do to somebody without armour. luck: a little more or less every time */
export function strengthOf(blow, base, luck = 1) {
  let d = base * (1 + bonusOf(blow)) * luck;
  for (const factor of FACTORS) d *= factor(blow);
  return d;
}

// ------------------------------------------------------------ critical blows
const PROC_CRIT = { hex: 'hexCrit', dot: 'dotCrit', arc: 'arcCrit' };

export function critChance({ foe, hero, st, src, proc, o }) {
  if (proc) return PROC_CRIT[src] ? st[PROC_CRIT[src]] : 0;
  return (
    st.crit +
    (st['crit_' + src] || 0) +
    (o.crit || 0) +
    when(foe.mark > 0, st.markCrit) +
    when(foe.chill > 0, st.chillCrit) +
    when(foe.freeze > 0 && st.freezeCrit, 1) +
    when(hero.sure > 0, 1)
  );
}

export const critFactor = ({ hero, st }) => 2.5 + st.critDmg + hero.critB;

// ------------------------------------------------------------ what the foe has to say about it
const GUARD_BREAKS = 170; // what a guard holds before it gives way

export const guards = ({ foe, proc, o, ang }) =>
  !!foe.guard &&
  !proc &&
  !o.unblock &&
  foe.stun <= 0 &&
  foe.freeze <= 0 &&
  Math.abs(angDiff(foe.yaw, ang + Math.PI)) < 1.05;

/**
 * a blow of strength d against ward, guard, shield and armour, in this order.
 * damage: what is left of it     life: how much of that the foe itself loses     set: what changes about the foe
 * blocked: it was mostly held    guardBroke, shieldBroke, armorBroke: what gave way
 */
export function withstand(blow, d) {
  const { foe, proc } = blow;
  const out = { damage: d, life: 0, blocked: false, guardBroke: false, shieldBroke: false, armorBroke: false, set: {} };
  let stun = foe.stun;
  if (foe.warded && !proc) out.damage *= 0.75;
  if (guards(blow)) {
    const held = (foe.gb || 0) + out.damage;
    out.damage *= 0.15;
    out.guardBroke = held > GUARD_BREAKS;
    out.blocked = !out.guardBroke;
    out.set.gb = out.guardBroke ? 0 : held;
    if (out.guardBroke) stun = Math.max(stun, 1.5);
  }
  if (foe.dmgTaken) out.damage *= foe.dmgTaken;
  if (foe.shield > 0) {
    out.set.shield = foe.shield - 1;
    out.damage *= 0.1;
    out.blocked = true;
    out.shieldBroke = out.set.shield <= 0;
  }
  out.life = out.damage;
  if (foe.armor > 0) {
    const taken = Math.min(foe.armor, out.damage);
    out.life = out.damage - taken;
    out.set.armor = foe.armor - taken;
    if (out.set.armor <= 0) {
      out.set.armor = 0;
      out.armorBroke = true;
      stun = Math.max(stun, foe.boss ? 0 : 0.8);
    }
  }
  if (stun !== foe.stun) out.set.stun = stun;
  return out;
}

// ------------------------------------------------------------ blows against a hero
/** how much a foe's own state takes out of its blow */
export const weakened = (dmg, foe, st) => {
  if (foe?.dazzle > 0) dmg *= 0.65;
  if (foe?.burn > 0) dmg *= 1 - st.burnWeak;
  return dmg;
};

/** a raised guard holds what comes from the front */
export const heroGuards = (hero, foe, dot) =>
  !!hero.guard && !dot && !!foe && Math.abs(angDiff(hero.yaw, angOf(foe.x - hero.x, foe.z - hero.z))) < 1.7;

/** life a hero loses: whole numbers, and never less than one */
export function woundOf(dmg, hero, { run, dot } = {}) {
  const { st } = hero;
  return Math.max(
    1,
    Math.round(
      dmg *
        (1 + (run?.dmgScale || 0)) *
        (1 - clamp(st.armor, 0, 0.6)) *
        (hero.aff?.marked ? 1.25 : 1) *
        (hero.ward > 0 ? 0.75 : 1) *
        (st.lowGuard && hero.hp < hero.maxHp * 0.4 ? 1 - st.lowGuard : 1) *
        (dot ? 0.6 : 1),
    ),
  );
}
