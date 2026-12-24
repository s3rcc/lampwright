// Making a foe, and clearing them all away.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { Rig } from '../../render/rig.js';
import { FOES } from '../../models/foes.js';
import { nextId } from '../combat/blows.js';
import { isUnbowed } from '../combat/poise.js';
import { party } from '../party.js';
import { diff, sharp } from '../rules.js';
import { rgb, rand, pick, TAU } from '../../core/utils.js';
import { DEF, AFFIX } from './registry.js';
import { sync } from './looks.js';

/**
 * @param {string} id in DEF
 * @param {{elite?: boolean, affix?: string, minion?: number, quick?: boolean, scale?: number, hpm?: number,
 *   def?: import('../types.js').FoeDef}} [o] elite: with a crown, affix: which one; minion: uid of whoever called it;
 *   quick: appears faster; hpm: times as much life
 * @returns {import('../types.js').Foe}
 */
export function spawnFoe(id, x, z, o = {}) {
  const d = o.def || DEF[id];
  const RN = G.run;
  const elite = !!o.elite;
  const sc = (d.scale || 1) * (o.scale || 1) * (elite ? 1.22 : 1);
  const P = party();
  const life = (RN?.hpScale || 1) * (d.boss || d.mini ? P.boss : P.hp);
  const hp = d.hp * life * (elite ? 1.8 : 1) * (o.hpm || 1);
  const e = {
    uid: nextId(),
    id,
    def: d,
    x,
    z,
    yaw: rand(TAU),
    r: d.r * sc,
    scale: sc,
    h: d.h * sc,
    hp,
    maxHp: hp,
    hpG: hp,
    armor: ((d.armor || 0) + (elite ? 45 : 0)) * life,
    shield: 0,
    guard: !!d.guard,
    ghost: true,
    t: rand(9),
    walk: rand(TAU),
    moveAmt: 0,
    stagger: 0,
    stun: 0,
    freeze: 0,
    chill: 0,
    burn: 0,
    hexT: 0,
    mark: 0,
    dazzle: 0,
    vuln: 0,
    snare: 0,
    kx: 0,
    kz: 0,
    kbHit: 0,
    mvx: 0,
    mvz: 0,
    flash: 0,
    inv: 0,
    dm: (RN?.foeDmg || 1) * P.dmg * (elite ? 1.2 : 1),
    haste: 1 + (RN?.haste || 0) + P.haste,
    sharp: !!d.trick && sharp(),
    poise: diff().poise,
    steady: 0,
    firm: false,
    unbowed: isUnbowed(d, G.net.heads),
    boss: !!d.boss,
    mini: !!d.mini,
    minion: o.minion,
    dt: 0,
    target: G.player,
    spawnT: d.boss ? 0 : o.quick ? 0.45 : 0.85,
    spawnD: 1,
    pn: null,
    gen: null,
    fadeV: 0,
    elite,
  };
  e.maxArmor = e.armor;
  e.spawnD = e.spawnT || 1;
  if (elite) {
    e.affix = o.affix || pick(Object.keys(AFFIX));
    e.crown = AFFIX[e.affix];
    e.crown.onSpawn?.(e);
  }
  e.rig = Rig.get(d.model || id, FOES[d.model || id]);
  const u = e.rig.u;
  if (d.tint) u.uTint.value.setRGB(...rgb(d.tint).map((q) => q * 1.4));
  if (elite) {
    const c = rgb(e.crown.c);
    u.uOutCol.value.setRGB(c[0] * 0.8, c[1] * 0.8, c[2] * 0.8);
    u.uOut.value = (e.rig.def.outline || 0.035) * 1.5;
  }
  e.rig.scale = sc;
  e.tint0 = [u.uTint.value.r, u.uTint.value.g, u.uTint.value.b];
  if (!d.boss) {
    u.uDiss.value = 1;
  } else {
    e.ghost = false;
  }
  e.x0 = x;
  e.z0 = z;
  e.fly = !!d.fly;
  e.gy = e.vy = fx.H(x, z);
  e.fv = 0;
  if (d.free) {
    e.free = true;
    e.gy = e.vy = 0;
  }
  d.init?.(e);
  G.enemies.push(e);
  sync(e, 0.001);
  G.net.spawned(e);
  return e;
}

export function clearFoes() {
  for (const e of G.enemies) e.rig.free();
  G.enemies.length = 0;
  G.atk = 0;
}
