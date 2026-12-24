// Danger on the floor: hazards strike once after a warning, zones stay for a while.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { hypot, chance } from '../../core/utils.js';
import { C } from './colors.js';
import { inArc, inLine, eachHero } from './space.js';
import { hitCircle, hitLine, hurtHero } from './blows.js';
import { clearProjectiles } from './projectiles.js';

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

export function heroInside(p, o, pad = 0) {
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
        const f = (hero) => heroInside(hero, o) && hurtHero(hero, o.dmg, o.from);
        o.local ? f(G.player) : eachHero(f);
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
    if (!z.own) fx.thin('lasting');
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
    fx.thin();
    if (z.n >= z.every) {
      z.n -= z.every;
      if (z.tick) {
        z.tick(z);
      } else if (z.own) {
        eachHero(
          (hero) => hypot(hero.x - z.x, hero.z - z.z) < z.r + 0.1 && hurtHero(hero, z.dmg, z.from, { dot: true }),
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

/** nothing in the air and nothing on the floor */
export function clearCombat() {
  clearProjectiles();
  G.haz.length = 0;
  G.zones.length = 0;
}
