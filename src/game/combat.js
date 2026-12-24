import { G, later } from '../core/state.js';
import { track } from './quests.js';
import { emit } from '../core/events.js';
import { fx } from '../render/fx.js';
import { audio } from '../core/audio.js';
import { rand, angDiff, angOf, angTo, hypot, TAU, clamp, chance } from '../core/utils.js';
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
  showUntouched,
  showWound,
} from './feedback.js';
export { C };

let uid = 1;
export const nextId = () => uid++;
export const alive = (e) => e && !e.dead && !e.gone;

/**
 * run a foe's test against everyone it could touch. Alone that is the hero; in co-op G.net.heroes also holds the
 * friends, and each of them stands in as G.player for the length of the test
 */
export function eachHero(f) {
  if (!G.net.heroes) return f();
  const me = G.player;
  let r = false;
  for (const h of G.net.heroes) {
    if (h.dead) continue;
    G.player = h;
    r = f() || r;
  }
  G.player = me;
  return r;
}

// ------------------------------------------------------------ queries
/**
 * the part of a foe a test touches: its body, or for the giants any limb resting on the floor (e.limbs = [{x,
 * z, r}])
 */
const part = (e, f) => (f(e) ? e : e.limbs?.length ? e.limbs.find(f) : null);
const pt = (e, q, o) => (q === e ? o : { ...o, pt: q });

export const gap = (e, x, z) => {
  let d = hypot(e.x - x, e.z - z) - e.r;
  if (e.limbs) for (const q of e.limbs) d = Math.min(d, hypot(q.x - x, q.z - z) - q.r);
  return d;
};

export function eachIn(x, z, r, f) {
  const E = G.enemies;
  for (let i = 0; i < E.length; i++) {
    const e = E[i];
    if (e.dead || e.ghost) continue;
    const d = gap(e, x, z) + e.r;
    if (d < r + e.r) f(e, d);
  }
}

export function nearest(x, z, r, not) {
  let b = null;
  let bd = r;
  for (const e of G.enemies) {
    if (!e.dead && !e.ghost && e !== not && !(not instanceof Set && not.has(e))) {
      const d = gap(e, x, z);
      if (d < bd) {
        bd = d;
        b = e;
      }
    }
  }
  return b;
}

export function inArc(e, x, z, ang, arc, r) {
  const dx = e.x - x;
  const dz = e.z - z;
  const d = hypot(dx, dz);
  if (d > r + e.r) return false;
  if (d < e.r + 0.7) return true;
  return Math.abs(angDiff(ang, angOf(dx, dz))) < arc / 2 + Math.atan2(e.r, d);
}

export function inLine(e, x, z, ang, len, w) {
  const dx = e.x - x;
  const dz = e.z - z;
  const s = Math.sin(ang);
  const c = Math.cos(ang);
  const f = dx * s + dz * c;
  const l = Math.abs(dx * c - dz * s);
  return f > -e.r && f < len + e.r && l < w + e.r;
}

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

// ------------------------------------------------------------ damage to enemies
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
    if (!out.blocked) knockBack(e, ang, heavy, o);
    if (!o.noProc) for (const h of p.onHit) h(e, d, src, o, blow.backstab, crit);
    if (crit) for (const h of p.onCrit) h(e, d, src, o);
  }
  if (e.hp <= 0) {
    killEnemy(e, src, ang);
  } else if (e.onDamage) {
    e.onDamage(e);
  }
  return d;
}

/** armour and great size keep a foe where it is */
function knockBack(e, ang, heavy, o) {
  if (e.boss || e.armor > 0 || e.def?.fixed) return;
  const mass = e.def?.mass || 1;
  const k = ((o.kb ?? 5) * (1 + G.player.st.kb)) / mass;
  e.kx += Math.sin(ang) * k;
  e.kz += Math.cos(ang) * k;
  e.kbHit = k > 9 ? 0.3 : 0;
  if (mass < 2.4 || heavy) e.stagger = Math.max(e.stagger, (o.stag ?? 0.2) / mass);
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

// ------------------------------------------------------------ statuses
export const status = {
  burn(e, v) {
    if (e.dead) return;
    e.burn = Math.min((e.burn || 0) + v * (1 + G.player.st.burnPow), G.player.st.burnCap ? 1e9 : 900);
    if (!e.burnT) e.burnT = 0.25;
  },

  chill(e, n) {
    if (e.dead) return;
    if (e.freeze > 0) return;
    e.chill = (e.chill || 0) + n;
    e.chillT = 4 + G.player.st.chillDur;
    const need = (e.boss ? 14 : 8) - G.player.st.freezeEarly;
    if (e.chill >= need) {
      e.chill = 0;
      e.freeze = e.boss ? 0.7 : 1.6 + G.player.st.freezeDur;
      audio.play('ice', { x: e.x, z: e.z, v: 0.8 });
      fx.burst({ n: 16, x: e.x, z: e.z, y: 1, c: C.frost, sp: 5, up: 4 });
      fx.wave(e.x, e.z, 2, C.frost, 0.3);
      fx.px('snow', e.x, 0.1, e.z, C.frost, 0.038);
      fx.shards(e.x, e.z, 9, { r: e.r + 0.35, h: 1.5, w: 0.2, c: C.frost, d: e.freeze, lean: -0.15 });
      const v = 40 + G.player.st.shatter;
      damageEnemy(e, v, 'burst', { c: C.frost });
      for (const h of G.player.onFreeze) h(e);
    }
  },

  hex(e, v) {
    if (e.dead) return;
    if (e.hexT > 0) {
      e.hexD = Math.max(e.hexD, v) + v * G.player.st.hexStack;
    } else {
      e.hexT = Math.max(0.35, 1.1 - G.player.st.hexFast);
      e.hexD = v;
    }
  },

  arc(e, v, n = 3, from) {
    let a = e;
    const seen = new Set([e]);
    const S = G.player.st;
    let x1 = from?.x ?? e.x;
    let z1 = from?.z ?? e.z;
    audio.play('zap', { x: e.x, z: e.z, v: 0.45 });
    for (let i = 0; i < n + S.arcN; i++) {
      if (i > 0) {
        const b = nearest(a.x, a.z, 5.5, seen);
        if (!b) break;
        x1 = a.x;
        z1 = a.z;
        a = b;
        seen.add(b);
      }
      if (i > 0 || from) {
        fx.bolt(x1, 1.2, z1, a.x, 1.1, a.z, C.storm, 0.2, 0.5);
      } else {
        fx.bolt(a.x + rand(-1, 1), 6, a.z + rand(-1, 1), a.x, 0.6, a.z, C.storm, 0.2, 0.6);
      }
      if (i === 0 && !from) {
        fx.px('strike', a.x, 0.05, a.z, C.storm, 0.03);
      } else {
        fx.px('zap', a.x, 1.1, a.z, C.storm, 0.03);
      }
      fx.light(a.x, 1.5, a.z, C.storm, 4, 0.15, 2);
      damageEnemy(a, v * (1 + S.arcPow) * (a.chill > 0 ? 1 + S.arcChill : 1), 'arc', { c: C.storm });
      for (const h of G.player.onArc) h(a);
    }
  },

  surge(e, v, ang) {
    const S = G.player.st;
    const r = 2.2 + S.surgeR;
    audio.play('water', { x: e.x, z: e.z, v: 0.5 });
    fx.px('splash', e.x, 0.05, e.z, C.tide, r * 0.016);
    fx.wave(e.x, e.z, r, C.tide, 0.32, 0.3);
    fx.shards(e.x, e.z, 7, { r: r * 0.55, h: 1.1, w: 0.24, c: C.tide, d: 0.4, lean: 0.7 });
    fx.burst({ n: 8, x: e.x, z: e.z, y: 0.6, c: C.tide, sp: 6, up: 5, grav: 14 });
    eachIn(e.x, e.z, r, (q) => {
      damageEnemy(q, v * (1 + S.surgePow) * (q.burn > 0 ? 1 + S.steam : 1), 'surge', { c: C.tide });
      if (!q.boss && !q.def?.fixed) {
        const a = S.undertow ? angOf(e.x - q.x, e.z - q.z) : ang;
        const k = 5 / (q.def?.mass || 1);
        q.kx += Math.sin(a) * k;
        q.kz += Math.cos(a) * k;
        q.kbHit = 0.3;
      }
      if (S.undertow) status.hex(q, S.undertow);
    });
  },

  mark(e, t) {
    e.mark = Math.max(e.mark || 0, t);
  },
  dazzle(e, t) {
    e.dazzle = Math.max(e.dazzle || 0, t * (e.boss ? 0.6 : 1));
  },
};

export function tickStatus(e, dt) {
  const S = G.player.st;
  const h = (e.def?.h || 1.6) * (e.scale || 1);
  if (e.burn > 0) {
    e.burnT -= dt * (1 + S.burnRate);
    if (chance(dt * 14)) {
      fx.burst({
        n: 1,
        x: e.x,
        z: e.z,
        y: rand(0.3, h),
        rad: e.r,
        c: C.ember,
        sp: 0.8,
        up: 3,
        grav: -2,
        size: 0.13,
        life: 0.5,
        kind: 0,
      });
    }
    if (e.burnT <= 0) {
      e.burnT = 0.25;
      const d = Math.min(e.burn, 4 + e.burn * 0.1);
      e.burn -= d;
      damageEnemy(e, d, 'dot', { c: C.ember });
      if (e.burn < 0.5) e.burn = 0;
    }
  }
  if (e.chillT > 0) {
    e.chillT -= dt;
    if (e.chillT <= 0) e.chill = 0;
  }
  if (e.freeze > 0) {
    e.freeze -= dt;
    if (e.freeze <= 0) {
      fx.px('shatter', e.x, 0.1, e.z, C.frost, 0.036);
      fx.burst({ n: 14, x: e.x, z: e.z, y: h * 0.5, c: C.frost, sp: 7 });
      audio.play('shatter', { x: e.x, z: e.z, v: 0.4 });
    }
  }
  if (e.hexT > 0) {
    e.hexT -= dt;
    fx.icon && fx.glow(e.x, h + 0.35, e.z, 0.35 + (1 - e.hexT) * 0.3, C.moth, 1.2, 9);
    if (e.hexT <= 0) {
      audio.play('hex', { x: e.x, z: e.z, v: 0.6 });
      fx.px('dark', e.x, 0.1, e.z, C.moth, fx.fit('dark', 1.8 + S.hexR));
      fx.wave(e.x, e.z, 1.8 + S.hexR, C.moth, 0.3, 0.3);
      fx.burst({ n: 12, x: e.x, z: e.z, y: 1, c: C.moth, sp: 6 });
      fx.light(e.x, 1.4, e.z, C.moth, 4, 0.25, 2.5);
      const d = e.hexD * (1 + S.hexPow);
      if (S.hexR) {
        eachIn(e.x, e.z, 1.8 + S.hexR, (q) => q !== e && damageEnemy(q, d * 0.5, 'hex', { c: C.moth }));
      }
      if (S.pyre) status.burn(e, d * S.pyre);
      damageEnemy(e, d, 'hex', { c: C.moth });
    }
  }
  if (e.mark > 0) {
    e.mark -= dt;
    fx.ring(e.x, e.z, e.r + 0.45, C.thorn, 0.8, 0.14);
  }
  if (e.dazzle > 0) {
    e.dazzle -= dt;
    if (chance(dt * 8)) {
      fx.burst({ n: 1, x: e.x, z: e.z, y: h, rad: 0.3, c: C.dawn, sp: 1, up: 1, grav: 0, size: 0.09 });
    }
  }
  if (e.vuln > 0) e.vuln -= dt;
}

// ------------------------------------------------------------ projectiles
G.proj = [];
const ppool = [];

/** o: x,z,ang,sp,r,dmg,life,own(0 player,1 foe),src,c,style,size,pierce,home,boom,kb,om,grow,acc,turn,onEnd,onHit
 *  comes home: ret (when it turns; acc must have stopped it by then) and back (how hard it is pulled) */
export function shoot(o) {
  const q = ppool.pop() || { seen: new Set() };
  q.seen.clear();
  q.x = o.x;
  q.y = o.y ?? 1;
  q.z = o.z;
  q.ang = o.ang;
  q.sp = o.sp;
  q.r = o.r ?? 0.3;
  q.dmg = o.dmg;
  q.life = o.life ?? 1.6;
  q.t = 0;
  q.own = o.own || 0;
  q.src = o.src || 'attack';
  q.c = o.c;
  q.style = o.style || 'orb';
  q.size = o.size ?? 0.42;
  q.pierce = o.pierce || 0;
  q.home = o.home || 0;
  q.boom = o.boom || 0;
  q.kb = o.kb;
  q.om = o.om;
  q.pc = o.pc;
  q.acc = o.acc || 0;
  q.turn = o.turn || 0;
  q.onEnd = o.onEnd;
  q.onHit = o.onHit;
  q.from = o.from;
  q.crit = o.crit;
  q.ret = o.ret;
  q.back = o.back ?? 60;
  q.trail = 0;
  q.minSp = o.minSp ?? 2;
  q.wall = o.wall !== false;
  q.snd = o.snd;
  q.soft = o.soft;
  q.lit = o.lit;
  q.draw = o.draw;
  q.gy = o.gy ?? (o.own ? fx.H(o.x, o.z) : (G.player.gy ?? 0));
  G.proj.push(q);
  return q;
}

function endProj(q, boom) {
  if (boom && q.boom) {
    fx.boom(q.x, q.z, q.boom, q.c, 0.6);
    audio.play('boom', { x: q.x, z: q.z, v: 0.45, p: 1.2 });
    if (q.own) {
      eachHero(() => hypot(G.player.x - q.x, G.player.z - q.z) < q.boom + 0.3 && hurtPlayer(q.dmg, q.from));
    } else {
      hitCircle(q.x, q.z, q.boom, q.dmg, q.src, { om: q.om, pc: q.pc, kb: q.kb, soft: true });
    }
  }
  q.onEnd?.(q);
}

export function updateProj(dt) {
  const P = G.proj;
  const p = G.player;
  for (let i = P.length - 1; i >= 0; i--) {
    const q = P[i];
    const d = q.own ? dt * (G.foeTime ?? 1) : dt;
    q.t += d;
    q.life -= d;
    let end = q.life <= 0;
    let boom = end;
    if (q.home) {
      const t = q.own ? G.net.near(q.x, q.z) || p : nearest(q.x, q.z, 11, q.seen);
      if (t && !(q.own && t.dead)) q.ang = angTo(q.ang, angOf(t.x - q.x, t.z - q.z), q.home * d);
    }
    if (q.ret && q.t > q.ret) {
      q.ang = angOf(p.x - q.x, p.z - q.z);
      if (q.sp < 0) {
        q.sp = 6;
        q.seen.clear();
      }
      q.sp += q.back * d;
      if (hypot(p.x - q.x, p.z - q.z) < 0.9) end = true;
    }
    q.ang += q.turn * d;
    q.sp = q.ret && q.t <= q.ret ? q.sp + q.acc * d : Math.max(q.minSp, q.sp + q.acc * d);
    const s = Math.sin(q.ang);
    const c = Math.cos(q.ang);
    q.x += s * q.sp * d;
    q.z += c * q.sp * d;
    if (q.wall && !end && (q.ret ? false : G.arena.shotStop(q.x, q.z, q.r * 0.5, q.gy))) {
      end = boom = true;
      G.hitSet?.((b) => G.arena.obD(b, q.x, q.z) < q.r + 0.5, q.own ? 0 : q.dmg);
      fx.burst({ n: 6, x: q.x, z: q.z, c: q.c, sp: 4 });
    }
    {
      const h = fx.H(q.x, q.z);
      const k = 9 * d;
      q.gy += clamp(h - q.gy, -k, k);
      q.hy = q.gy - h;
    }
    if (!end) {
      if (q.own) {
        eachHero(() => {
          const p = G.player;
          if (end || hypot(p.x - q.x, p.z - q.z) >= q.r + p.r * 0.85) return;
          if (p.inv <= 0 && !p.dead) {
            if (p.guard && !p.remote && Math.abs(angDiff(p.yaw, q.ang + Math.PI)) < 1.7) {
              q.own = 0;
              q.ang += Math.PI;
              q.dmg *= 6;
              q.life = 2;
              q.src = 'special';
              q.seen.clear();
              q.home = 0;
              audio.play('block');
            } else {
              if (!q.boom) hurtPlayer(q.dmg, q.from);
              q.onHit?.(p, q);
              end = boom = true;
            }
          } else {
            p.nearMiss();
          }
        });
      } else {
        for (const e of G.enemies) {
          if (!e.dead && !e.ghost && !q.seen.has(e) && gap(e, q.x, q.z) < q.r) {
            q.seen.add(e);
            const b = part(e, (b) => hypot(b.x - q.x, b.z - q.z) < q.r + b.r);
            if (!q.boom) {
              damageEnemy(e, q.dmg, q.src, {
                pt: b === e ? undefined : b,
                ox: q.x - s,
                oz: q.z - c,
                om: q.om,
                pc: q.pc,
                kb: q.kb,
                crit: q.crit,
                soft: q.soft ?? true,
                snd: q.snd,
              });
            }
            q.onHit?.(e, q);
            if (q.pierce-- <= 0) {
              end = boom = true;
              break;
            }
          }
        }
      }
    }
    // draw
    const z = q.size;
    const y0 = q.y;
    q.y += q.hy;
    fx.pool(q.x, q.z, z * 4.5, q.c, 0.4);
    if (q.style === 'orb') {
      fx.orb(q.x, q.y, q.z, z * 1.7, q.c, 1.3);
      q.trail -= dt;
      if (q.trail <= 0) {
        q.trail = 0.035;
        fx.burst({
          n: 1,
          x: q.x,
          z: q.z,
          y: q.y,
          c: q.c,
          sp: 0.8,
          up: 0.6,
          grav: 0,
          size: z * 0.42,
          life: 0.3,
          kind: 0,
        });
      }
    } else if (q.style === 'streak') {
      fx.streak(q.x - s * z, q.y, q.z - c * z, s * z * 2.6, 0, c * z * 2.6, z * 0.62, q.c, 1.6);
    } else if (q.style === 'blade') {
      fx.streak(q.x, q.y, q.z, s * z * 1.5, 0, c * z * 1.5, z * 0.42, q.c, 1.6, 8);
      fx.streak(q.x - s * z * 1.6, q.y, q.z - c * z * 1.6, s * z * 1.7, 0, c * z * 1.7, z * 0.3, q.c, 0.7);
    } else if (q.style === 'wave') {
      fx.cone(q.x - s * z * 2, q.z - c * z * 2, z * 3.2, q.ang, 0.7, q.c, 0.9, 0);
      fx.streak(q.x, 0.6, q.z, c * z * 1.6, 0, -s * z * 1.6, z * 0.8, q.c, 1.2, 3);
    }
    q.draw?.(q, dt);
    q.y = y0;
    if (q.lit) fx.lamp(q.x, 1.3, q.z, q.c, 5, 1.3);
    if (end) {
      endProj(q, boom);
      const l = P.length - 1;
      const at = P[i] === q ? i : P.indexOf(q);
      if (at >= 0) {
        P[at] = P[l];
        P.pop();
      }
      q.onEnd = q.onHit = q.from = q.draw = null;
      ppool.push(q);
    }
  }
}

// ------------------------------------------------------------ hazards (telegraphed strikes) and zones
G.haz = [];
G.zones = [];

/** o: shape circle|line|cone|ring ; x,z,r / ang,len,w / half ; delay, dmg, own, fn, c, src */
export function hazard(o) {
  o.t = 0;
  o.shape ||= 'circle';
  o.own ??= 1;
  o.c ||= o.own ? C.enemy : C.gold;
  G.haz.push(o);
  return o;
}

export function playerInside(o, pad = 0) {
  const p = G.player;
  const r = p.r * 0.6 + pad;
  if (o.shape === 'line') return inLine({ x: p.x, z: p.z, r }, o.x, o.z, o.ang, o.len, o.w);
  if (o.shape === 'cone') return inArc({ x: p.x, z: p.z, r }, o.x, o.z, o.ang, o.half * 2, o.r);
  if (o.shape === 'ring') {
    const d = hypot(p.x - o.x, p.z - o.z);
    return Math.abs(d - o.r) < (o.th || 0.8) + r;
  }
  return hypot(p.x - o.x, p.z - o.z) < o.r + r;
}

export function drawShape(o, k) {
  const a = o.own ? 0.95 : 0.6;
  if (o.shape === 'line') {
    fx.line(o.x, o.z, o.ang, o.len, o.w, o.c, a, k);
  } else if (o.shape === 'cone') {
    fx.cone(o.x, o.z, o.r, o.ang, o.half, o.c, a, k);
  } else if (o.shape === 'ring') {
    fx.ring(o.x, o.z, o.r + (o.th || 0.8), o.c, 0.5 + k * 0.5, (2 * (o.th || 0.8)) / (o.r + (o.th || 0.8)));
  } else {
    fx.circ(o.x, o.z, o.r, o.c, a, k);
  }
}

export function updateHaz(dt) {
  for (let i = G.haz.length - 1; i >= 0; i--) {
    const o = G.haz[i];
    const d = o.own ? dt * (G.foeTime ?? 1) : dt;
    if (o.wait > 0) {
      o.wait -= d;
      continue;
    }
    o.t += d;
    o.follow && o.follow(o);
    if (o.t < o.delay) {
      if (!o.hide) drawShape(o, o.t / o.delay);
      o.draw?.(o, o.t / o.delay);
      continue;
    }
    G.haz.splice(i, 1);
    if (o.dmg) {
      if (o.own) {
        const f = () => playerInside(o) && hurtPlayer(o.dmg, o.from);
        o.local ? f() : eachHero(f);
      } else if (o.shape === 'line') {
        hitLine(o.x, o.z, o.ang, o.len, o.w, o.dmg, o.src || 'attack', o.o);
      } else {
        hitCircle(o.x, o.z, o.r, o.dmg, o.src || 'attack', o.o);
      }
    }
    if (o.fn) {
      o.fn(o);
    } else if (o.shape === 'circle') {
      fx.boom(o.x, o.z, o.r, o.c, 0.6);
      audio.play('boom', { x: o.x, z: o.z, v: 0.5, p: 1.15 });
    } else if (o.shape === 'line') {
      const s = Math.sin(o.ang);
      const c = Math.cos(o.ang);
      fx.bolt(o.x, 0.6, o.z, o.x + s * o.len, 0.6, o.z + c * o.len, o.c, 0.25, o.w * 1.3, 3);
      audio.play('slam', { x: o.x, z: o.z, v: 0.4 });
      fx.shake(0.15);
    }
  }
}

/** persistent area: r, dur, every, own, dmg, src, draw(z,k), tick(z), slow */
export function zone(o) {
  o.t = 0;
  o.n = 0;
  o.own ??= 1;
  o.every ??= 0.5;
  G.zones.push(o);
  return o;
}

export function updateZones(dt) {
  for (let i = G.zones.length - 1; i >= 0; i--) {
    const z = G.zones[i];
    const d = z.own ? dt * (G.foeTime ?? 1) : dt;
    z.t += d;
    z.n += d;
    z.move?.(z, d);
    const k = z.t / z.dur;
    const a = Math.min(1, z.t * 5) * Math.min(1, (z.dur - z.t) * 4);
    if (z.draw) {
      z.draw(z, k, a);
    } else {
      fx.circ(z.x, z.z, z.r, z.c, 0.55 * a, 1);
      fx.pool(z.x, z.z, z.r * 1.2, z.c, 0.4 * a);
      if (chance(dt * z.r * 9)) {
        fx.burst({
          n: 1,
          x: z.x,
          z: z.z,
          y: 0.2,
          rad: z.r * 0.9,
          c: z.c,
          sp: 0.5,
          up: 3,
          grav: -1.5,
          size: 0.14,
          life: 0.6,
          kind: 0,
        });
      }
    }
    if (z.n >= z.every) {
      z.n -= z.every;
      if (z.tick) {
        z.tick(z);
      } else if (z.own) {
        eachHero(
          () => hypot(G.player.x - z.x, G.player.z - z.z) < z.r + 0.1 && hurtPlayer(z.dmg, z.from, { dot: true }),
        );
      } else {
        hitCircle(z.x, z.z, z.r, z.dmg, z.src || 'zone', { c: z.c, soft: true, kb: 0, noProc: true });
      }
    }
    if (z.t >= z.dur || z.kill) {
      G.zones.splice(i, 1);
      z.end?.(z);
    }
  }
}

// ------------------------------------------------------------ damage to the player
export function hurtPlayer(dmg, from, o = {}) {
  const p = G.player;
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
        if (!e.dead && !e.ghost && hypot(e.x - p.x, e.z - p.z) < 4.6 && !e.boss) {
          e.stun = Math.max(e.stun, 1.6);
        }
      }
      hitCircle(p.x, p.z, 4.6, S.barrierBlast, 'thorns', { c: C.gold });
    }
    return false;
  }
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
  emit('playerHurt', from);
  if (p.hp > 0) from?.crown?.onHitPlayer?.(from);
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

export function clearCombat() {
  for (const q of G.proj) {
    q.onEnd = q.onHit = q.from = q.draw = null;
    ppool.push(q);
  }
  G.proj.length = 0;
  G.haz.length = 0;
  G.zones.length = 0;
}

export { later, TAU };
