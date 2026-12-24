// What stays on a foe after a blow: fire, frost, hex, marks. And what jumps from it: lightning and waves.
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio } from '../../core/audio.js';
import { rand, angOf, chance } from '../../core/utils.js';
import { C } from './colors.js';
import { eachIn, nearest } from './space.js';
import { damageEnemy } from './blows.js';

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
      const held = e.unbowed ? 0 : e.boss ? 0.7 : 1.6 + G.player.st.freezeDur;
      e.freeze = held;
      audio.play('ice', { x: e.x, z: e.z, v: 0.8 });
      fx.burst({ n: 16, x: e.x, z: e.z, y: 1, c: C.frost, sp: 5, up: 4 });
      fx.wave(e.x, e.z, 2, C.frost, 0.3);
      fx.px('snow', e.x, 0.1, e.z, C.frost, 0.038);
      fx.shards(e.x, e.z, 9, { r: e.r + 0.35, h: 1.5, w: 0.2, c: C.frost, d: held || 0.4, lean: -0.15 });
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
