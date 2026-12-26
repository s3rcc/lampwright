// Who lives down here, what they say, and where they go once you have met them.
// Rules: one voice at a time, one line per meeting, a story that moves on each time, never the same small
// talk twice running.
import { G } from '../core/state.js';
import { on } from '../core/events.js';
import { store } from '../core/save.js';
import { audio } from '../core/audio.js';
import { fx } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { Rig } from '../render/rig.js';
import { FOLK } from '../models/folk.js';
import '../models/folk2.js';
import { HOME, PLACE, nearSpire } from '../world/isle.js';
import { current, doneCount } from './quests.js';
import { emblem } from '../ui/icons.js';
import { rgb, pick, hypot, damp } from '../core/utils.js';
import { tr, within } from '../lang/index.js';

const warm = rgb(0xffc87a);
const hurt = () => G.player.hp < G.player.maxHp * 0.35;

/** h height of the head, r how much room they take in the Lamphouse, by which station */
export const CAST = {
  wherry: {
    name: tr('folk.wherry.name'),
    title: tr('folk.wherry.title'),
    s: 1.22,
    h: 3.6,
    r: 1,
    p: 0.55,
    here: true,
    at: 'harbour',
    does: 'vigil',
    story: [
      tr('folk.wherry.story.0'),
      tr('folk.wherry.story.1'),
      tr('folk.wherry.story.2'),
      tr('folk.wherry.story.3'),
      tr('folk.wherry.story.4'),
      tr('folk.wherry.story.5'),
    ],
    idle: [
      tr('folk.wherry.idle.0'),
      tr('folk.wherry.idle.1'),
      tr('folk.wherry.idle.2'),
      tr('folk.wherry.idle.3'),
      tr('folk.wherry.idle.4'),
    ],
    when: [
      [() => hurt(), [tr('folk.wherry.when.0.1.0'), tr('folk.wherry.when.0.1.1')]],
      [() => G.run?.gold > 320, [tr('folk.wherry.when.1.1.0')]],
      [() => G.run?.gold < 60, [tr('folk.wherry.when.2.1.0')]],
    ],
    buy: [tr('folk.wherry.buy.0'), tr('folk.wherry.buy.1'), tr('folk.wherry.buy.2'), tr('folk.wherry.buy.3')],
    poor: [tr('folk.wherry.poor.0'), tr('folk.wherry.poor.1'), tr('folk.wherry.poor.2')],
    bye: [tr('folk.wherry.bye.0'), tr('folk.wherry.bye.1')],
  },
  hobb: {
    name: tr('folk.hobb.name'),
    title: tr('folk.hobb.title'),
    s: 1.3,
    h: 2.7,
    r: 1.1,
    p: 0.8,
    at: 'smithy',
    does: 'armoury',
    story: [
      tr('folk.hobb.story.0'),
      tr('folk.hobb.story.1'),
      tr('folk.hobb.story.2'),
      tr('folk.hobb.story.3'),
      tr('folk.hobb.story.4'),
    ],
    idle: [tr('folk.hobb.idle.0'), tr('folk.hobb.idle.1'), tr('folk.hobb.idle.2'), tr('folk.hobb.idle.3')],
    bye: [tr('folk.hobb.bye.0')],
  },
  selka: {
    name: tr('folk.selka.name'),
    title: tr('folk.selka.title'),
    s: 1.36,
    h: 2.75,
    r: 0.7,
    p: 1.35,
    at: 'observatory',
    does: 'cards',
    story: [
      tr('folk.selka.story.0'),
      tr('folk.selka.story.1'),
      tr('folk.selka.story.2'),
      tr('folk.selka.story.3'),
      tr('folk.selka.story.4'),
    ],
    idle: [tr('folk.selka.idle.0'), tr('folk.selka.idle.1'), tr('folk.selka.idle.2')],
    bye: [tr('folk.selka.bye.0')],
  },
  pip: {
    name: tr('folk.pip.name'),
    title: tr('folk.pip.title'),
    s: 1.25,
    h: 2.6,
    r: 0.95,
    p: 1.8,
    at: 'yard',
    does: 'novas',
    story: [
      tr('folk.pip.story.0'),
      tr('folk.pip.story.1'),
      tr('folk.pip.story.2'),
      tr('folk.pip.story.3'),
      tr('folk.pip.story.4'),
    ],
    idle: [tr('folk.pip.idle.0'), tr('folk.pip.idle.1'), tr('folk.pip.idle.2'), tr('folk.pip.idle.3')],
    bye: [tr('folk.pip.bye.0')],
  },
  elder: {
    name: tr('folk.elder.name'),
    title: tr('folk.elder.title'),
    s: 1.35,
    h: 2.1,
    r: 0.85,
    p: 0.9,
    at: 'garden',
    does: 'vows',
    story: [
      tr('folk.elder.story.0'),
      tr('folk.elder.story.1'),
      tr('folk.elder.story.2'),
      tr('folk.elder.story.3'),
      tr('folk.elder.story.4'),
    ],
    idle: [tr('folk.elder.idle.0'), tr('folk.elder.idle.1'), tr('folk.elder.idle.2')],
    bye: [tr('folk.elder.bye.0')],
  },
  quill: {
    name: tr('folk.quill.name'),
    title: tr('folk.quill.title'),
    s: 1.36,
    h: 2.35,
    r: 0.7,
    p: 1.15,
    here: true,
    at: 'library',
    does: 'ledger',
    story: [tr('folk.quill.story.0'), tr('folk.quill.story.1'), tr('folk.quill.story.2'), tr('folk.quill.story.3')],
    idle: [tr('folk.quill.idle.0'), tr('folk.quill.idle.1'), tr('folk.quill.idle.2'), tr('folk.quill.idle.3')],
    when: [[() => G.save.wins > 0 && Math.random() < 0.3, [tr('folk.quill.when.0.1.0')]]],
  },
  tamsin: {
    name: tr('folk.tamsin.name'),
    title: tr('folk.tamsin.title'),
    s: 1.32,
    h: 2.85,
    r: 1,
    p: 0.95,
    here: true,
    at: 'yard',
    story: [
      tr('folk.tamsin.story.0'),
      tr('folk.tamsin.story.1'),
      tr('folk.tamsin.story.2'),
      tr('folk.tamsin.story.3'),
      tr('folk.tamsin.story.4'),
    ],
    idle: [
      tr('folk.tamsin.idle.0'),
      tr('folk.tamsin.idle.1'),
      tr('folk.tamsin.idle.2'),
      tr('folk.tamsin.idle.3'),
      tr('folk.tamsin.idle.4'),
    ],
    bye: [tr('folk.tamsin.bye.0')],
  },
  fen: {
    name: tr('folk.fen.name'),
    title: tr('folk.fen.title'),
    s: 1.3,
    h: 2.5,
    r: 0.85,
    p: 0.7,
    here: true,
    at: 'garden',
    story: [
      tr('folk.fen.story.0'),
      tr('folk.fen.story.1'),
      tr('folk.fen.story.2'),
      tr('folk.fen.story.3'),
      tr('folk.fen.story.4'),
    ],
    idle: [tr('folk.fen.idle.0'), tr('folk.fen.idle.1'), tr('folk.fen.idle.2'), tr('folk.fen.idle.3')],
    when: [[() => doneCount() > 5 && Math.random() < 0.3, [tr('folk.fen.when.0.1.0')]]],
    bye: [tr('folk.fen.bye.0')],
  },
  cresset: {
    name: tr('folk.cresset.name'),
    title: tr('folk.cresset.title'),
    s: 1.32,
    h: 3.75,
    r: 0.95,
    p: 0.5,
    here: true,
    at: 'spire',
    does: 'spire',
    story: [
      tr('folk.cresset.story.0'),
      tr('folk.cresset.story.1'),
      tr('folk.cresset.story.2'),
      tr('folk.cresset.story.3'),
      tr('folk.cresset.story.4'),
    ],
    idle: [tr('folk.cresset.idle.0'), tr('folk.cresset.idle.1'), tr('folk.cresset.idle.2'), tr('folk.cresset.idle.3')],
    when: [[() => (G.save.rush?.best?.full || 0) >= 9, [tr('folk.cresset.when.0.1.0')]]],
    bye: [tr('folk.cresset.bye.0')],
  },
};

/** people who live nowhere on the isle: they are met where they work, and there alone */
const ABROAD = {
  brian: {
    name: tr('folk.brian.name'),
    title: tr('folk.brian.title'),
    s: 1.45,
    h: 3.3,
    r: 1.15,
    p: 0.62,
    story: [
      tr('folk.brian.story.0'),
      tr('folk.brian.story.1'),
      tr('folk.brian.story.2'),
      tr('folk.brian.story.3'),
      tr('folk.brian.story.4'),
    ],
    idle: [tr('folk.brian.idle.0'), tr('folk.brian.idle.1'), tr('folk.brian.idle.2'), tr('folk.brian.idle.3')],
    poor: [tr('folk.brian.poor.0'), tr('folk.brian.poor.1')],
    none: [tr('folk.brian.none.0'), tr('folk.brian.none.1'), tr('folk.brian.none.2')],
    gold: [tr('folk.brian.gold.0'), tr('folk.brian.gold.1')],
    heart: [tr('folk.brian.heart.0'), tr('folk.brian.heart.1')],
    arms: [tr('folk.brian.arms.0'), tr('folk.brian.arms.1')],
    engine: [tr('folk.brian.engine.0'), tr('folk.brian.engine.1')],
    doom: [tr('folk.brian.doom.0'), tr('folk.brian.doom.1'), tr('folk.brian.doom.2')],
  },
};
const person = (id) => CAST[id] || ABROAD[id];

for (const id in CAST) CAST[id].home = [...HOME[id], within(PLACE[CAST[id].at].name)];
export const castName = (id) => CAST[id]?.name;

on('errandDone', (errand) => {
  G.ui?.toast(
    tr('quests.track.errandDone', { name: errand.name }),
    tr('quests.track.goAndSee', { castName: castName(errand.who) || 'them' }),
  );
  audio.play('clear', { v: 0.4, p: 1.3 });
});
const said = (id) => ((G.save.folk ||= {})[id] ||= { n: 0, met: 0 });
const last = {};

const other = (id, l) => {
  const o = l.filter((t) => t !== last[id]);
  return (last[id] = pick(o.length ? o : l));
};

/** the next thing this person has to say: what they notice about you, then their story, then small talk */
export function lineOf(id) {
  const c = person(id);
  const m = said(id);
  if (m.n) for (const [f, l] of c.when || []) if (f() && !l.includes(last[id])) return other(id, l);
  if (m.n < c.story.length && !(G.mode === 'hub' && m.told === G.save.runs)) {
    if (G.mode === 'hub') m.told = G.save.runs;
    const t = c.story[m.n++];
    store();
    return t;
  }
  return other(id, c.idle);
}

export const known = (id) => CAST[id].here || said(id).met > 0;

export const meet = (id) => {
  const m = said(id);
  const first = !m.met;
  m.met++;
  store();
  return first;
};

/** say it out loud, above their head */
export function speak(n, t) {
  if (!n || !t) return;
  n.talk = Math.min(2.2, 0.5 + t.length * 0.032);
  G.ui.say(n, t);
  const p = n.c.p;
  for (let i = 0; i < Math.min(5, 1 + ((t.length / 16) | 0)); i++) {
    setTimeout(() => audio.play('ui', { v: 0.16, p: p * (0.9 + Math.random() * 0.25), x: n.x, z: n.z }), i * 85);
  }
}

export const react = (n, k) => {
  if (!n) return;
  if (k === 'poor' || k === 'none' || k === 'doom') {
    n.shake = 0.5;
  } else {
    n.nod = 0.7;
  }
  if (n.c[k]) speak(n, other(n.id, n.c[k]));
};

G.folk = [];

export function addFolk(id, x, z, yaw, o = {}) {
  const c = person(id);
  const a = G.arena;
  const rig = Rig.get('folk_' + id, FOLK[id]);
  const n = {
    id,
    c,
    x,
    z,
    yaw,
    h: c.h,
    rig,
    t: Math.random() * 6,
    near: 0,
    look: 0,
    nod: 0,
    shake: 0,
    talk: 0,
    cheer: 0,
    ...o,
  };
  a.obs.push({ x, z, r: c.r, y: a.hAt(x, z), h: 3 });
  if (!o.batch) a.nav();
  rig.scale = c.s;
  rig.u.uGlow.value = 0.45;
  rig.x = x;
  rig.z = z;
  rig.yaw = yaw;
  rig.base = a.hAt(x, z) + (o.lift || 0);
  rig.zero();
  FOLK[id].pose(rig, n);
  for (const b of rig.names) rig.snap(b);
  rig.update(0.001);
  G.folk.push(n);
  return n;
}

export function clearFolk() {
  if (G.folk.length) R.zoomT = 1;
  for (const n of G.folk) n.rig.free();
  G.folk.length = 0;
  G.ui?.hush?.();
}

/** in a scene somebody may stand somewhere else for a moment (scenes/cast.js, Guest) */
const playing = (n) => !!G.cine?.whole && G.cine.props.some((q) => q.id === n.id);

export function tickFolk(dt) {
  const p = G.player;
  const still = G.swap || G.cutscene || G.mode === 'title';
  // lean the camera toward whoever is waiting, and a little closer once you stand together
  if (G.folk.length && !still) {
    const n = G.folk[0];
    const d = hypot(p.x - n.x, p.z - n.z);
    if (G.mode === 'run') {
      G.camTarget ||= { x: n.x, z: n.z, w: 0 };
      G.camTarget.w = damp(G.camTarget.w, d < 11 ? 0.45 : 0.2, 3, dt);
      R.zoomT = d < 4.2 ? 0.8 : 0.96;
    }
  }
  const far = G.mode === 'title' ? 1e9 : 25 + (G.mode === 'hub' ? nearSpire(p.x, p.z) * 12 : 0);
  for (const n of G.folk) {
    if (G.mode !== 'run') {
      const v = hypot(p.x - n.x, p.z - n.z) < far && !playing(n);
      if (v !== n.rig.visible) n.rig.show(v);
      if (!v) continue;
    }
    const dx = p.x - n.x;
    const dz = p.z - n.z;
    const d = hypot(dx, dz);
    n.t += dt;
    n.nod = Math.max(0, n.nod - dt);
    n.shake = Math.max(0, n.shake - dt);
    n.talk = Math.max(0, n.talk - dt);
    n.cheer = Math.max(0, n.cheer - dt);
    if (G.ui.sp?.n === n && d > 9) G.ui.hush();
    n.near = damp(n.near, d < (n.see || 5.5) ? 1 : 0, 5, dt);
    let a = Math.atan2(dx, dz) - n.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    n.look = damp(n.look, a, 6, dt);
    if (!still && !n.hi && d < (n.see || 5.5) * 0.8) {
      n.hi = 1;
      speak(n, n.hail || lineOf(n.id));
    }
    n.rig.rate = 14;
    n.rig.zero();
    FOLK[n.id].pose(n.rig, n);
    n.rig.update(dt);
    fx.pool(n.x, n.z, 2.6, warm, 0.14);
    if (n.home && G.mode === 'hub') errandMark(n, d);
  }
}

/** a gold mark over whoever has something to ask, a brighter one when they owe you thanks */
function errandMark(n, d) {
  if (G.cine?.whole) return;
  const q = current(n.id);
  if (!q || q.state === 'on' || G.ui.sp?.n === n || G.interact?.n === n) return;
  const ok = q.state === 'ready';
  const y = n.h + 0.75 + Math.sin(G.time * 2.4 + n.x) * 0.09;
  fx.glow(n.x, y, n.z, ok ? 1.5 : 1.1, ok ? rgb(0x9be36a) : warm, 0.5);
  emblem(n.x, y, n.z, ok ? 0.72 : 0.6, ok ? 'ready' : 'quest', warm);
}

/** everyone you have met keeps their own corner of the isle, and can be talked to */
export function settleFolk() {
  for (const id in CAST) {
    const c = CAST[id];
    const h = c.home;
    if (!known(id)) continue;
    const n = addFolk(id, h[0], h[1], h[2], {
      see: 4.6,
      batch: 1,
      home: 1,
      work: id === 'hobb',
      hail: id === 'quill' && !G.save.runs ? tr('folk.settleFolk.ahYouLitThe') : '',
    });
    G.interactables.push({
      x: h[0] + Math.sin(h[2]) * 0.9,
      z: h[1] + Math.cos(h[2]) * 0.9,
      r: 2.5,
      n,
      label: c.name,

      get sub() {
        const q = current(id);
        return q?.state === 'ready'
          ? tr('folk.settleFolk.handInTheErrand')
          : q?.state === 'new'
            ? tr('folk.settleFolk.hasAnErrandFor')
            : tr('folk.settleFolk.talk');
      },

      own: 1,

      act: () => {
        meet(id);
        said(id).home = 1;
        G.ui.folk(n);
      },
    });
  }
  G.arena.nav();
}

/** the first night somebody new is home, say so once */
export function newcomer() {
  for (const id in CAST) {
    const m = said(id);
    const c = CAST[id];
    if (!c.here && m.met && !m.home) {
      m.home = 1;
      store();
      return c;
    }
  }
  return null;
}
