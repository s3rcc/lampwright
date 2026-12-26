// Afflictions: what foes do to the hero besides damage. One short rule each, a timer on the HUD, and a few
// seconds of grace after it ends.
import { G } from '../core/state.js';
import { on } from '../core/events.js';
import { fx } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { audio } from '../core/audio.js';
import { C } from './combat/colors.js';
import { diff } from './rules.js';
import { rgb, rand, chance, damp, hypot } from '../core/utils.js';
import { tr } from '../lang/index.js';
import { ROOM_STATE } from '../constants/rooms.js';

/** co-op sends them by their place in this list: a new one goes at the end */
export const AFF = {
  gloom: {
    name: tr('afflict.aff.gloom.name'),
    d: tr('afflict.aff.gloom.d'),
    c: 0x9a7ad8,
    icon: 'gloom',
    sight: 1,
  },
  blur: { name: tr('afflict.aff.blur.name'), d: tr('afflict.aff.blur.d'), c: 0xff9ae0, icon: 'haze', sight: 1 },
  slow: { name: tr('afflict.aff.slow.name'), d: tr('afflict.aff.slow.d'), c: 0xc89a5a, icon: 'mire' },
  chill: { name: tr('afflict.aff.chill.name'), d: tr('afflict.aff.chill.d'), c: 0x7fe8ff, icon: 'frost' },
  hush: { name: tr('afflict.aff.hush.name'), d: tr('afflict.aff.hush.d'), c: 0xffd060, icon: 'hush' },
  dizzy: { name: tr('afflict.aff.dizzy.name'), d: tr('afflict.aff.dizzy.d'), c: 0xffa6c8, icon: 'dizzy' },
  root: { name: tr('afflict.aff.root.name'), d: tr('afflict.aff.root.d'), c: 0x7ce04a, icon: 'root' },
  scald: { name: tr('afflict.aff.scald.name'), d: tr('afflict.aff.scald.d'), c: 0xff8a4a, icon: 'ember' },
  bleed: {
    name: tr('afflict.aff.bleed.name'),
    d: tr('afflict.aff.bleed.d'),
    c: 0xff4a5a,
    icon: 'drop',
  },
  marked: { name: tr('afflict.aff.marked.name'), d: tr('afflict.aff.marked.d'), c: 0xff3a50, icon: 'mark' },
};

const S = { warp: 0, dark: 0 };

/** p: the hero it befalls */
export function afflict(p, id, dur = 3, from) {
  const a = AFF[id];
  if (p.planks) return false; // planks do not bleed
  if (p.remote) return G.net.afflict(p, id, dur);
  if (!a || p.dead || p.god === 2 || G.mode !== 'run' || p.affIm?.[id] > 0) return false;
  p.aff ||= {};
  p.affIm ||= {};
  // one sight affliction at a time: the second only tops up the first
  if (a.sight) {
    const o = Object.keys(p.aff).find((k) => AFF[k].sight && k !== id);
    if (o) return false;
  }
  const t = dur * diff().aff * (1 - Math.min(0.6, p.st.tough || 0));
  const q = p.aff[id];
  if (q) {
    q.t = Math.max(q.t, t);
    q.d = Math.max(q.d, q.t);
    return true;
  }
  p.aff[id] = { t, d: t, n: 0 };
  fx.number(
    p.x,
    2.1 + Object.keys(p.aff).length * 0.5,
    p.z,
    0,
    rgb(a.c),
    0.85,
    a.name.toUpperCase().replace(/[^A-Z]/g, ''),
  );
  fx.wave(p.x, p.z, 1.6, rgb(a.c), 0.35);
  audio.play('hex', { v: 0.5, p: 0.8 });
  if (!G.save.seen['aff_' + id]) {
    G.save.seen['aff_' + id] = 1;
    G.ui?.toast(a.name, a.d);
  }
  return true;
}

/** some foes leave more than a wound */
on('playerHurt', (hero, foe) => {
  const aff = foe?.def?.aff;
  if (aff && hero.hp > 0) afflict(hero, aff[0], aff[1], foe);
});

export const has = (id) => !!G.player.aff?.[id];

export function cure(id) {
  const p = G.player;
  if (!p.aff) return;
  for (const k of id ? [id] : Object.keys(p.aff)) {
    if (p.aff[k]) {
      delete p.aff[k];
      p.affIm[k] = 4;
    }
  }
}

/** damage that ignores guard, armour and mercy frames but can never be the killing blow */
export function drain(p, v, c) {
  if (p.god) return;
  v = Math.min(v, p.hp - 1);
  if (v < 0.5) return;
  p.hp -= v;
  if (G.runStats) G.runStats.taken += v;
  if (G.run) G.run.roomHurt = true;
  fx.number(p.x, 2, p.z, v, c, 0.7);
  p.flash = 0.35;
}

export function tickAff(dt) {
  const p = G.player;
  const A = (p.aff ||= {});
  const im = (p.affIm ||= {});
  for (const k in im) if (im[k] > 0) im[k] -= dt;
  for (const k in A) {
    const q = A[k];
    const c = rgb(AFF[k].c);
    q.t -= dt;
    q.n += dt;
    if (k === 'scald' && q.n >= 0.5) {
      q.n = 0;
      drain(p, 2 + (G.run?.realm || 0), c);
    }
    if (k === 'bleed') {
      const v = hypot(p.vx, p.vz);
      if (v < 0.6) {
        q.t -= dt * 1.5;
      } else {
        q.m = (q.m || 0) + v * dt;
        if (q.m > 4) {
          q.m = 0;
          drain(p, 2 + (G.run?.realm || 0), c);
          fx.burst({
            n: 4,
            x: p.x,
            z: p.z,
            y: 0.6,
            c,
            sp: 2,
            up: 2,
            grav: 12,
            kind: 0,
            size: 0.13,
            life: 0.5,
          });
        }
      }
    }
    if (k === 'root') {
      if (p.dashT > 0) {
        q.t = 0;
        fx.burst({ n: 14, x: p.x, z: p.z, y: 0.3, c, sp: 6, up: 4 });
        audio.play('shatter', { v: 0.4, p: 1.3 });
      } else {
        fx.rune(p.x, p.z, 0.95, c, 0.9, 1, -1.5);
      }
    }
    if (k === 'marked') fx.icon(p.x, 2.75, p.z, 0.24, fx.sign('mark'), c, 0.9);
    if (chance(dt * 9)) {
      fx.mote(p.x + rand(-0.4, 0.4), rand(0.4, 1.6), p.z + rand(-0.4, 0.4), c, 0.09, 0.7, 0.8, 0.8);
    }
    if (q.t <= 0) {
      delete A[k];
      im[k] = 4;
    }
  }
  const om = G.run?.omenD?.dark && G.run.state === ROOM_STATE.FIGHT ? G.run.omenD.dark : 0;
  const rd = G.settings.reduced;
  const strayed = G.run?.lamp?.gloom || 0; // out of the light of a Vigil
  S.dark = damp(S.dark, Math.max(A.gloom ? 1 : 0, om, strayed), 4, dt);
  R.gloom = S.dark;
  R.blur = damp(R.blur, A.blur ? (rd ? 0.45 : 1) : 0, 5, dt);
  R.dizzy = damp(R.dizzy, A.dizzy && !rd ? 1 : 0, 4, dt);
}

export function resetAff(p) {
  p.aff = {};
  p.affIm = {};
  S.dark = R.gloom = R.blur = R.dizzy = 0;
}

/** walking heading and speed after afflictions */
export function bend(p, d) {
  const A = p.aff;
  if (!A) return d;
  if (A.root) return [0, 0];
  if (A.dizzy) {
    const a = Math.sin(G.time * 2.3) * 0.62;
    const c = Math.cos(a);
    const s = Math.sin(a);
    d = [d[0] * c - d[1] * s, d[0] * s + d[1] * c];
  }
  const k = (A.slow ? 0.6 : 1) * (A.chill ? 0.75 : 1);
  return k < 1 ? [d[0] * k, d[1] * k] : d;
}

export { C };
