// Dealing damage: to foes, one or all in a shape, and to the hero. The sums are in damage.js, the effects in feedback.js.
import { G, later } from '../../core/state.js';
import { track } from '../quests.js';
import { emit } from '../../core/events.js';
import { rand, angOf, hypot, chance } from '../../core/utils.js';
import { C } from './colors.js';
import {
  PROC,
  critChance,
  critFactor,
  fromBehind,
  heroGuards,
  strengthOf,
  weakened,
  withstand,
  woundOf,
} from './damage.js';
import {
  showBarrier,
  showDeath,
  showDodge,
  showGuarded,
  showHeal,
  showHit,
  showStands,
  showUntouched,
  showWound,
} from './feedback.js';
import { canStun, isSkill, shake, stands, stun } from './poise.js';
import { inArc, inLine, alive } from './space.js';
import { hurtWard } from './ward.js';

let uid = 1;

export const nextId = () => uid++;

// ------------------------------------------------------------ everyone in a shape
/**
 * the part of a foe a test touches: its body, or for the giants any limb resting on the floor (e.limbs = [{x,
 * z, r}])
 */
export const part = (e, f) => (f(e) ? e : e.limbs?.length ? e.limbs.find(f) : null);

const pt = (e, q, o) => (q === e ? o : { ...o, pt: q });

export function hitArc(x, z, ang, arc, r, dmg, src, o) {
  let n = 0;
  for (const e of G.enemies) {
    if (!e.dead && !e.ghost) {
      const q = part(e, (b) => inArc(b, x, z, ang, arc, r));
      if (q) {
        damageEnemy(e, dmg, src, pt(e, q, o));
        n++;
      }
    }
  }
  G.hitSet?.((b) => inArc({ x: b.x, z: b.z, r: b.r || 1 }, x, z, ang, arc, r), dmg);
  return n;
}

export function hitCircle(x, z, r, dmg, src, o) {
  let n = 0;
  for (const e of G.enemies) {
    if (!e.dead && !e.ghost) {
      const q = part(e, (b) => hypot(b.x - x, b.z - z) < r + b.r);
      if (q) {
        damageEnemy(e, dmg, src, pt(e, q, { ...o, ox: x, oz: z }));
        n++;
      }
    }
  }
  G.hitSet?.((b) => G.arena.obD(b, x, z) < r, dmg);
  return n;
}

export function hitLine(x, z, ang, len, w, dmg, src, o) {
  let n = 0;
  for (const e of G.enemies) {
    if (!e.dead && !e.ghost) {
      const q = part(e, (b) => inLine(b, x, z, ang, len, w));
      if (q) {
        damageEnemy(e, dmg, src, pt(e, q, o));
        n++;
      }
    }
  }
  G.hitSet?.((b) => inLine({ x: b.x, z: b.z, r: b.r || 1 }, x, z, ang, len, w), dmg);
  return n;
}

// ------------------------------------------------------------ damage to foes
/**
 * one blow: works out what it does, does it, shows it, and tells the hero's gifts. Returns the damage
 * @param {import('../types.js').Foe} e
 * @param {number} base before any bonus
 * @param {string} src attack, special, cast, dash, nova, or a second effect such as dot
 * @param {import('../types.js').HitOptions} [o]
 */
export function damageEnemy(e, base, src, o = {}) {
  const proc = PROC.has(src);
  if (e.dead || e.inv > 0) {
    if (e.inv > 0 && !proc) showUntouched(e);
    return 0;
  }
  const p = G.player;
  const S = p.st;
  const at = o.pt || e; // the limb that was struck, or all of it
  const ang = angOf(at.x - (o.ox ?? p.x), at.z - (o.oz ?? p.z));
  const blow = { foe: e, hero: p, st: S, src, proc, o, run: G.run, ang, away: hypot(at.x - p.x, at.z - p.z) };
  blow.backstab = fromBehind(blow);

  let d = strengthOf(blow, base, rand(0.95, 1.05));
  const crit = chance(critChance(blow));
  if (crit) d *= critFactor(blow);
  const out = withstand(blow, d);
  d = out.damage;

  Object.assign(e, out.set);
  e.hp -= out.life;
  if (d > 0) e.mine = true;
  if (G.runStats) G.runStats.dmg += Math.max(0, d + Math.min(0, e.hp));
  if (e.id === 'dummy') track('straw', { v: Math.round(d) });
  e.lastHit = G.time;
  e.aggro = true;
  const heavy = base > 45 || !!o.heavy;
  if (!proc) {
    p.gainNova(Math.min(d, 260) * 0.022 * (1 + S.novaGain));
    if (S.lumHit) p.lumen = Math.min(p.maxLumen, p.lumen + S.lumHit * (o.pc ?? 1));
  }
  showHit(blow, out, { at, crit, heavy });
  if (!proc) {
    if (!out.blocked) knockBack(e, ang, heavy, isSkill(src, o.om), o);
    if (!o.noProc) for (const h of p.onHit) h(e, d, src, o, blow.backstab, crit);
    if (crit) for (const h of p.onCrit) h(e, d, src, o);
  }
  if (e.hp <= 0) {
    killEnemy(e, src, ang);
  } else if (e.onDamage) {
    e.onDamage(e, src);
  }
  return d;
}

/** armour and great size keep a foe where it is */
function knockBack(e, ang, heavy, skill, o) {
  if (e.boss || e.armor > 0 || e.def?.fixed) return;
  const mass = e.def?.mass || 1;
  const k = ((o.kb ?? 5) * (1 + G.player.st.kb)) / mass;
  e.kx += Math.sin(ang) * k;
  e.kz += Math.cos(ang) * k;
  e.kbHit = k > 9 ? 0.3 : 0;
  if (mass >= 2.4 && !heavy) return;
  if (!skill && canStun(e) && stands(e)) showStands(e);
  shake(e, (o.stag ?? 0.2) / mass, skill);
}

export function killEnemy(e, src, ang = 0) {
  if (e.dead) return;
  if (e.onLethal && e.onLethal(e)) return;
  e.dead = true;
  e.deadT = 0;
  e.hp = 0;
  G.net.fell(e, src, ang);
  if (src !== 'net') {
    G.save.kills++;
    if (G.runStats) G.runStats.kills++;
    for (const h of G.player.onKill) h(e, src);
  } else if (e.mine && G.run) {
    G.run.assists = (G.run.assists || 0) + 1; // a friend struck last
  }
  emit('foeKilled', e, src, ang);
  showDeath(e);
  if (!e.boss) {
    e.kx += Math.sin(ang) * 5;
    e.kz += Math.cos(ang) * 5;
  }
  if (!e.net) e.crown?.onDeath?.(e);
  e.onDeath?.(e);
}

// ------------------------------------------------------------ damage to the player
/**
 * a foe's blow against a hero. Returns true if it cost them life
 * @param {import('../types.js').Hero} p
 * @param {number} dmg
 * @param {import('../types.js').Foe|null} from
 * @param {{dot?: boolean}} [o] dot: a little at a time, from standing in something
 */
export function hurtHero(p, dmg, from, o = {}) {
  if (p.planks) return hurtWard(dmg, from);
  if (p.remote) return G.net.hurt(p, dmg, from, o);
  if (p.dead || p.inv > 0 || G.mode !== 'run' || p.god) return false;
  const S = p.st;
  dmg = weakened(dmg, from, S);
  if (chance(S.dodge)) {
    showDodge(p);
    p.inv = 0.35;
    return false;
  }
  if (heroGuards(p, from, o.dot)) {
    showGuarded(p);
    p.inv = 0.2;
    p.guardHits = (p.guardHits || 0) + 1;
    if (S.f_riposte && !from.dead) {
      later(0.02, () => {
        if (alive(from)) damageEnemy(from, S.f_riposte, 'thorns', { c: C.gold });
      });
    }
    return false;
  }
  dmg = woundOf(dmg, p, { run: G.run, dot: o.dot });
  if (p.barrier > 0) {
    p.barrier--;
    p.inv = 0.6;
    showBarrier(p, S.barrierBlast);
    if (S.barrierBlast) {
      for (const e of G.enemies) {
        if (!e.dead && !e.ghost && hypot(e.x - p.x, e.z - p.z) < 4.6) stun(e, 1.6);
      }
      hitCircle(p.x, p.z, 4.6, S.barrierBlast, 'thorns', { c: C.gold });
    }
    return false;
  }
  if (p.soak(dmg, o.dot)) return false;
  p.hp -= dmg;
  if (p.unfall > 0) {
    p.hp = Math.max(1, p.hp);
  }
  p.flash = 1;
  p.inv = o.dot ? 0.35 : 0.75;
  if (G.run) G.run.roomHurt = true;
  if (G.runStats) {
    G.runStats.taken += dmg;
    if (from?.def?.name) G.runStats.by = from.def.name;
  }
  showWound(p, dmg, o.dot);
  emit('playerHurt', p, from);
  if (p.hp > 0) from?.crown?.onHitPlayer?.(from, p);
  if (from && !from.dead) {
    for (const h of p.onHurt) h(from, dmg);
    from.crown?.afterHitPlayer?.(from);
  }
  if (p.hp <= 0) p.lethal();
  return true;
}

export function heal(v, quiet) {
  const p = G.player;
  if (p.dead) return;
  v *= G.run?.healScale ?? 1;
  const b = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + v);
  if (!quiet && p.hp > b) showHeal(p, p.hp - b);
}
