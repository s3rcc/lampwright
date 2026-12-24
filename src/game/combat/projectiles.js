// Everything that flies, from either side.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { angDiff, angOf, angTo, hypot, clamp } from '../../core/utils.js';
import { eachHero, gap, nearest } from './space.js';
import { hitCircle, hurtHero, part, damageEnemy } from './blows.js';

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
      eachHero((hero) => hypot(hero.x - q.x, hero.z - q.z) < q.boom + 0.3 && hurtHero(hero, q.dmg, q.from));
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
        eachHero((p) => {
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
              if (!q.boom) hurtHero(p, q.dmg, q.from);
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
    if (!q.own) fx.thin('lasting');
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
    fx.thin();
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

export function clearProjectiles() {
  for (const q of G.proj) {
    q.onEnd = q.onHit = q.from = q.draw = null;
    ppool.push(q);
  }
  G.proj.length = 0;
}
