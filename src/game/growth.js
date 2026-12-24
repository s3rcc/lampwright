// Growth inside a run: experience, Sparks, Callings, the Blaze, chamber grades, and Deeds that last.
import { thanked } from './quests.js';
import { G, later } from '../core/state.js';
import { store } from '../core/save.js';
import { fx } from '../render/fx.js';
import { audio } from '../core/audio.js';
import { C, heal } from './combat.js';
import { CALLINGS, STEP, LESSONS } from './heroes.js';
import { RANK, rankOf, diff } from './rules.js';
import { dropGold, dropEmber } from './setpieces.js';
import { rgb, chance, irand, rnd, weighted, shuffle } from '../core/utils.js';
import { tr } from '../lang/index.js';
import { ROOM_STATE, ROOM_TYPE } from '../constants/rooms.js';

const pc = (v) => Math.round(v * 100) + '%';
const n1 = (v) => (Math.round(v * 10) / 10).toString();
// ------------------------------------------------------------ Sparks: small, frequent, rarity decides the size
export const SM = [1, 1.6, 2.4, 3.6];

/** v: common value; path: the kind of Calling that sees it more often */
export const SPARK = {
  might: {
    name: tr('growth.spark.might.name'),
    icon: 'might',
    v: 0.05,
    d: (v) => tr('growth.spark.might.d', { v: pc(v) }),
    st: (s, v) => {
      s.all += v;
    },
  },
  edge: {
    name: tr('growth.spark.edge.name'),
    icon: 'blade',
    v: 0.09,
    path: 'reaver',
    d: (v) => tr('growth.spark.edge.d', { v: pc(v) }),
    st: (s, v) => {
      s.attack += v;
    },
  },
  flourish: {
    name: tr('growth.spark.flourish.name'),
    icon: 'special',
    v: 0.1,
    d: (v) => tr('growth.spark.flourish.d', { v: pc(v) }),
    st: (s, v) => {
      s.special += v;
    },
  },
  ring: {
    name: tr('growth.spark.ring.name'),
    icon: 'cast',
    v: 0.12,
    path: 'star',
    d: (v) => tr('growth.spark.ring.d', { v: pc(v), v2: pc(v / 2) }),

    st: (s, v) => {
      s.cast += v;
      s.castR += v / 2;
    },
  },
  keen: {
    name: tr('growth.spark.keen.name'),
    icon: 'eye',
    v: 0.03,
    path: 'reaver',
    d: (v) => tr('growth.spark.keen.d', { v: pc(v) }),
    st: (s, v) => {
      s.crit += v;
    },
  },
  cruel: {
    name: tr('growth.spark.cruel.name'),
    icon: 'slash',
    v: 0.18,
    path: 'reaver',
    d: (v) => tr('growth.spark.cruel.d', { v: pc(v) }),
    st: (s, v) => {
      s.critDmg += v;
    },
  },
  quick: {
    name: tr('growth.spark.quick.name'),
    icon: 'bolt',
    v: 0.05,
    path: 'reaver',
    d: (v) => tr('growth.spark.quick.d', { v: pc(v) }),
    st: (s, v) => {
      s.atkSpeed += v;
    },
  },
  fleet: {
    name: tr('growth.spark.fleet.name'),
    icon: 'speed',
    v: 0.04,
    d: (v) => tr('growth.spark.fleet.d', { v: pc(v) }),
    st: (s, v) => {
      s.speed += v;
    },
  },
  stout: {
    name: tr('growth.spark.stout.name'),
    icon: 'heart',
    v: 8,
    path: 'keeper',
    d: (v) => tr('growth.spark.stout.d', { v: Math.round(v) }),
    st: (s, v) => {
      s.maxHp += Math.round(v);
    },
  },
  skin: {
    name: tr('growth.spark.skin.name'),
    icon: 'shield',
    v: 0.03,
    path: 'keeper',
    d: (v) => tr('growth.spark.skin.d', { v: pc(v) }),
    st: (s, v) => {
      s.armor += v;
    },
  },
  slip: {
    name: tr('growth.spark.slip.name'),
    icon: 'cloak',
    v: 0.03,
    d: (v) => tr('growth.spark.slip.d', { v: pc(v) }),
    st: (s, v) => {
      s.dodge += v;
    },
  },
  calm: {
    name: tr('growth.spark.calm.name'),
    icon: 'calm',
    v: 0.14,
    path: 'keeper',
    d: (v) => tr('growth.spark.calm.d', { v: pc(v) }),
    st: (s, v) => {
      s.tough = (s.tough || 0) + v;
    },
  },
  deep: {
    name: tr('growth.spark.deep.name'),
    icon: 'vial',
    v: 8,
    path: 'star',
    d: (v) => tr('growth.spark.deep.d', { v: Math.round(v), v2: n1(v / 16) }),

    st: (s, v) => {
      s.maxLumen += Math.round(v);
      s.lumRegen += v / 16;
    },
  },
  omega: {
    name: tr('growth.spark.omega.name'),
    icon: 'omega',
    v: 0.1,
    path: 'star',
    d: (v) => tr('growth.spark.omega.d', { v: pc(v) }),
    st: (s, v) => {
      s.omega += v;
    },
  },
  glare: {
    name: tr('growth.spark.glare.name'),
    icon: 'nova',
    v: 0.12,
    path: 'star',
    d: (v) => tr('growth.spark.glare.d', { v: pc(v) }),
    st: (s, v) => {
      s.novaGain += v;
    },
  },
  reach: {
    name: tr('growth.spark.reach.name'),
    icon: 'reach',
    v: 0.05,
    d: (v) => tr('growth.spark.reach.d', { v: pc(v) }),
    st: (s, v) => {
      s.reach += v;
    },
  },
  purse: {
    name: tr('growth.spark.purse.name'),
    icon: 'magpie',
    v: 0.1,
    d: (v) => tr('growth.spark.purse.d', { v: pc(v) }),

    st: (s, v) => {
      s.gold += v;
      s.magnet = (s.magnet || 0) + v * 14;
    },
  },
  mend: {
    name: tr('growth.spark.mend.name'),
    icon: 'spring',
    v: 12,
    d: (v) => tr('growth.spark.mend.d', { v: Math.round(v) }),
    st: (s) => {
      s.roomHeal += 1;
    },
    now: (v) => heal(v),
  },
};

/** which Sparks suit which Calling */
const KIND = {
  keeper: 'keeper',
  wall: 'keeper',
  engine: 'keeper',
  cantor: 'star',
  drowned: 'star',
  star: 'star',
  fletcher: 'star',
  reaver: 'reaver',
  reaper: 'reaver',
  shadow: 'reaver',
  stalker: 'reaver',
  magpie: 'reaver',
  whaler: 'reaver',
  tidewife: 'star',
};

export const suits = (id, path) => !!SPARK[id].path && SPARK[id].path === KIND[path];
export const sparkVal = (k) => SPARK[k.id].v * SM[k.rar];
export const sparkText = (k) => SPARK[k.id].d(sparkVal(k));

// ------------
// Callings: who your Lampwright becomes on this descent (heroes/<id>.js). The first step comes with the
// Calling, the last is its cap
const MILE = { 3: 'path', 6: 'step', 9: 'step', 12: 'cap', 15: 'step' };

/** called from Player.recalc: everything earned in this run */
export function applyGrowth(p, s) {
  for (const k of p.sparks || []) SPARK[k.id].st(s, sparkVal(k));
  for (const id of p.steps || []) {
    const q = STEP[id];
    q.st?.(s);
    if (q.hurt) p.onHurt.push(q.hurt);
    if (q.kill) p.onKill.push(q.kill);
    if (q.hit) p.onHit.push(q.hit);
    if (q.crit) p.onCrit.push(q.crit);
    if (q.tick) p.onTick.push(q.tick);
    if (q.castTick) p.onCastTick.push(q.castTick);
    if (q.omega) p.onOmega.push(q.omega);
    if (q.during) p.onDashing.push(q.during);
  }
}

// ------------------------------------------------------------ experience
export const need = (l) => 18 + l * 7;

export function addXp(v) {
  const r = G.run;
  if (!r) return;
  r.xp += v * (r.omenD?.xp || 1) * (thanked('quill') ? 1.1 : 1) * (1 + tier(r) * 0.08);
  while (r.xp >= need(r.lvl)) {
    r.xp -= need(r.lvl);
    r.lvl++;
    r.owed.push(r.lvl);
    const p = G.player;
    G.runStats.lvl = r.lvl;
    audio.play('boon', { v: 0.7, p: 1.25 });
    audio.play('ready', { v: 0.5, p: 1.5 });
    fx.wave(p.x, p.z, 5, C.gold, 0.55, 0.2, 1.4);
    fx.px('spark', p.x, 0.1, p.z, C.gold, 0.05, undefined, p);
    fx.burst({ n: 22, x: p.x, z: p.z, y: 0.3, c: C.gold, sp: 3, up: 8, grav: 2, life: 0.8 });
    fx.punch(0.8);
    G.ui?.levelUp(r.lvl);
    p.hp = Math.min(p.maxHp, p.hp + 4);
  }
}

export function rollSparks(n = 3) {
  const p = G.player;
  const keys = Object.keys(SPARK);
  const out = [];
  const L = (p.st.luck || 0) + (G.run?.flaw || 0) * 0.02;
  while (out.length < n) {
    const id = weighted(
      keys.filter((k) => !out.some((o) => o.id === k) && (k !== 'mend' || p.hp < p.maxHp * 0.8)),
      (k) => (SPARK[k].path && SPARK[k].path === KIND[p.path] ? 2.4 : 1),
    );
    const q = rnd();
    out.push({ id, rar: q < 0.02 + L * 0.15 ? 3 : q < 0.11 + L * 0.4 ? 2 : q < 0.38 + L ? 1 : 0 });
  }
  return out;
}

/** opens every choice the hero is owed, one after another */
export function spend(then) {
  const r = G.run;
  const p = G.player;
  // first what was left behind when the others went on
  if (r.carry.length && !p.dead) {
    G.give(r.carry.shift(), () => {
      p.recalc();
      later(0.12, () => spend(then));
    });
    return;
  }
  const l = r.owed[0];
  if (!l || p.dead) {
    then();
    return;
  }
  const next = () => {
    r.owed.shift();
    p.recalc();
    check();
    later(0.12, () => spend(then));
  };
  const m = MILE[l];
  if (m === 'path' && !p.path) {
    G.ui.paths(l, p.hero, (k) => {
      p.path = k;
      learn(Object.keys(CALLINGS[k].steps)[0]);
      next();
    });
    return;
  }
  if (m && p.path) {
    const list = offer(p, m);
    if (list.length) {
      G.ui.steps(l, p.path, list, (k) => {
        learn(k);
        next();
      });
      return;
    }
  }
  G.ui.sparks(
    l,
    () => rollSparks(3),
    (k) => {
      takeSpark(k);
      next();
    },
  );
}

/** a milestone offers two steps of your own Calling and one lesson from somebody else's; the cap comes alone */
function offer(p, m) {
  const S = Object.keys(CALLINGS[p.path].steps);
  const free = (k) => !p.steps.includes(k);
  if (m === 'cap') return S.filter((k) => STEP[k].cap && free(k));
  const own = shuffle(S.filter((k) => !STEP[k].cap && free(k)));
  const other = shuffle(LESSONS.filter((k) => free(k) && !S.includes(k)));
  const l = own.slice(0, 2);
  while (l.length < 3 && other.length) l.push(other.pop());
  return l;
}

function takeSpark(k) {
  const p = G.player;
  p.sparks.push(k);
  p.recalc();
  SPARK[k.id].now?.(sparkVal(k));
  fx.wave(p.x, p.z, 2.6 + k.rar, C.gold, 0.4);
}

export const buySpark = () => G.ui.sparks(0, () => rollSparks(3), takeSpark);

function learn(id) {
  const p = G.player;
  const q = STEP[id];
  p.steps.push(id);
  q.gain?.(p);
  const c = rgb(CALLINGS[q.path].c);
  fx.boom(p.x, p.z, 2, c, 0.5);
  fx.wave(p.x, p.z, 6, c, 0.7, 0.2, 1.4);
  G.ui.novaFlash(q.name);
}

// ------------------------------------------------------------ the Blaze: kills in a row
export const TIER = [
  { n: 0, name: '' },
  { n: 6, name: tr('growth.tier.1.name') },
  { n: 14, name: tr('growth.tier.2.name') },
  { n: 26, name: tr('growth.tier.3.name') },
  { n: 45, name: tr('growth.tier.4.name') },
];

export const tier = (r) => {
  let t = 0;
  for (let i = 1; i < TIER.length; i++) if (r.streak >= TIER[i].n) t = i;
  return t;
};

export const blazeT = () => 5 * (1 + (G.player.st.blazeHold || 0));
export const goldMul = (r) => (1 + tier(r) * 0.2) * diff().gold * (r.omenD?.gold || 1);
G.onFelled = (e, src, ang) => {
  const r = G.run;
  const s = G.save;
  if (!r || (!e.def.rank && !e.boss && !e.mini && !e.def.treasure)) return;
  const k = e.boss || e.mini ? 5 : rankOf(e);
  s.foes ||= {};
  if (!s.foes[e.id]) G.track('kind', { id: e.id });
  s.foes[e.id] = (s.foes[e.id] || 0) + 1;
  if (e.elite) {
    s.crowns = (s.crowns || 0) + 1;
    G.track('crown');
  }
  G.track('kill', { id: e.id, realm: G.arena.opt.realm });
  if (e.mini) G.track('guardian');
  if (e.minion) {
    addXp(1);
    return;
  }
  const t0 = tier(r);
  r.streak++;
  r.streakT = blazeT();
  G.runStats.streak = Math.max(G.runStats.streak || 0, r.streak);
  s.bestStreak = Math.max(s.bestStreak || 0, r.streak);
  G.track('blaze', { n: r.streak });
  const t1 = tier(r);
  audio.play('blip', { v: 0.3, p: 0.8 + Math.min(20, r.streak) * 0.045 });
  if (t1 > t0) {
    G.ui?.blaze(TIER[t1].name);
    audio.play('ready', { v: 0.7, p: 0.9 + t1 * 0.12 });
    fx.wave(G.player.x, G.player.z, 4 + t1, C.ember, 0.5, 0.2, 1.3);
    fx.punch(0.7);
    check();
  }
  const base = RANK[e.def.rank || 1];
  const g =
    k === 5 ? (e.boss ? 60 : 30) : e.def.treasure ? 0 : irand(...base.coin) + (e.elite ? irand(...RANK[4].coin) : 0);
  dropGold(e.x, e.z, g * goldMul(r));
  addXp(k === 5 ? (e.boss ? 45 : 28) : base.xp + (e.elite ? RANK[4].xp : 0));
  if (chance(e.elite ? 0.4 : 0.035)) dropEmber(e.x, e.z, 6);
  r.mk = G.time - (r.mkT ?? -9) < 1.25 ? (r.mk || 0) + 1 : 1;
  r.mkT = G.time;
  if (r.mk > 2) {
    G.runStats.multi = Math.max(G.runStats.multi || 0, r.mk);
    const n =
      ['', '', '', tr('growth.triple'), tr('growth.quadruple'), tr('growth.fiveAtOnce'), tr('growth.sixAtOnce')][
        r.mk
      ] || tr('growth.atOnce', { mk: r.mk });
    G.ui?.callout(n);
    dropGold(e.x, e.z, r.mk);
    if (r.mk >= 5) {
      fx.climax(e.x, e.z, 0.7);
      check();
    }
  }
};

export function tickGrowth(dt) {
  const r = G.run;
  if (!r) return;
  if (r.streak > 0 && r.state === ROOM_STATE.FIGHT && G.enemies.some((e) => !e.dead && !e.ghost)) {
    r.streakT -= dt;
    if (r.streakT <= 0) {
      r.streak = 0;
      audio.play('blip', { v: 0.25, p: 0.5 });
    }
  }
}

/** being hit costs half the Blaze */
G.onPlayerHurt = () => {
  const r = G.run;
  if (r?.streak > 1) {
    r.streak >>= 1;
    r.streakT = blazeT();
  }
};

/** chamber grade */
export function grade() {
  const r = G.run;
  const p = G.player;
  const g = [];
  if (r.type === ROOM_TYPE.SHOP || r.type === ROOM_TYPE.EVENT) return;
  G.track('room', { hurt: r.roomHurt, omen: !!r.omenD, hero: p.hid, type: r.type });
  let v = 0;
  if (!r.roomHurt) {
    g.push(tr('growth.grade.flawless'));
    v += 10 + r.realm * 5;
    r.flaw = (r.flaw || 0) + 1;
    G.runStats.flawless = (G.runStats.flawless || 0) + 1;
    G.save.flawless = (G.save.flawless || 0) + 1;
    addXp(8 + r.realm * 4);
  }
  if (
    (r.fightT || 99) <
    11 * (r.waves || 1) + (r.type === ROOM_TYPE.GUARDIAN ? 24 : 0) + (r.type === ROOM_TYPE.BOSS ? 80 : 0)
  ) {
    g.push(tr('growth.grade.swift'));
    v += 6 + r.realm * 3;
  }
  if (g.length) {
    dropGold(p.x, p.z, v * diff().gold);
    audio.play('ready', { v: 0.6, p: 1.2 });
  }
  G.ui.grade(g);
  check();
}

// ------------------------------------------------------------ Deeds: long goals, paid once in Ash
export const DEEDS = {
  first: { name: tr('growth.deeds.first.name'), d: tr('growth.deeds.first.d'), ash: 10, t: (s, r) => !!r?.cleared },
  flaw: {
    name: tr('growth.deeds.flaw.name'),
    d: tr('growth.deeds.flaw.d'),
    ash: 25,
    t: (s) => s.flawless >= 5,
  },
  flaw2: {
    name: tr('growth.deeds.flaw2.name'),
    d: tr('growth.deeds.flaw2.d'),
    ash: 80,
    t: (s) => s.flawless >= 40,
  },
  blaze: { name: tr('growth.deeds.blaze.name'), d: tr('growth.deeds.blaze.d'), ash: 15, t: (s) => s.bestStreak >= 14 },
  nova: { name: tr('growth.deeds.nova.name'), d: tr('growth.deeds.nova.d'), ash: 60, t: (s) => s.bestStreak >= 45 },
  five: { name: tr('growth.deeds.five.name'), d: tr('growth.deeds.five.d'), ash: 20, t: (s, r, q) => q?.multi >= 5 },
  jars: {
    name: tr('growth.deeds.jars.name'),
    d: tr('growth.deeds.jars.d'),
    ash: 15,
    t: (s, r) => r?.jars >= 15,
  },
  boom: {
    name: tr('growth.deeds.boom.name'),
    d: tr('growth.deeds.boom.d'),
    ash: 20,
    t: (s, r) => r?.booms >= 8,
  },
  crown: { name: tr('growth.deeds.crown.name'), d: tr('growth.deeds.crown.d'), ash: 40, t: (s) => s.crowns >= 20 },
  magpie: {
    name: tr('growth.deeds.magpie.name'),
    d: tr('growth.deeds.magpie.d'),
    ash: 25,
    t: (s) => s.foes?.magpie >= 1,
  },
  path: {
    name: tr('growth.deeds.path.name'),
    d: tr('growth.deeds.path.d'),
    ash: 40,
    t: () => !!G.player?.steps?.some((k) => STEP[k].cap),
  },
  rich: { name: tr('growth.deeds.rich.name'), d: tr('growth.deeds.rich.d'), ash: 20, t: (s, r) => r?.gold >= 400 },
  hesk: {
    name: tr('growth.deeds.hesk.name'),
    d: tr('growth.deeds.hesk.d'),
    ash: 30,
    t: (s) => (s.bossKills.realm_wood || s.bossKills.hesk) >= 1,
  },
  twins: {
    name: tr('growth.deeds.twins.name'),
    d: tr('growth.deeds.twins.d'),
    ash: 45,
    t: (s) => (s.bossKills.realm_brass || s.bossKills.twins) >= 1,
  },
  dawn: { name: tr('growth.deeds.dawn.name'), d: tr('growth.deeds.dawn.d'), ash: 80, t: (s) => s.wins >= 1 },
  stair: {
    name: tr('growth.deeds.stair.name'),
    d: tr('growth.deeds.stair.d'),
    ash: 20,
    t: (s) => Math.max(0, ...Object.values(s.rush?.best || {})) >= 1,
  },
  nine: {
    name: tr('growth.deeds.nine.name'),
    d: tr('growth.deeds.nine.d'),
    ash: 150,
    t: (s) => s.rush?.clears?.full >= 1,
  },
  roofless: {
    name: tr('growth.deeds.roofless.name'),
    d: tr('growth.deeds.roofless.d'),
    ash: 250,
    t: (s) => s.rush?.best?.endless >= 15,
  },
  helper: {
    name: tr('growth.deeds.helper.name'),
    d: tr('growth.deeds.helper.d'),
    ash: 60,
    t: (s) => Object.keys(s.quests?.done || {}).length >= 12,
  },
  hard: {
    name: tr('growth.deeds.hard.name'),
    d: tr('growth.deeds.hard.d'),
    ash: 120,
    t: (s) => s.clears?.hard >= 1,
  },
  hell: {
    name: tr('growth.deeds.hell.name'),
    d: tr('growth.deeds.hell.d'),
    ash: 250,
    t: (s) => s.clears?.hell >= 1,
  },
  book: {
    name: tr('growth.deeds.book.name'),
    d: tr('growth.deeds.book.d'),
    ash: 50,
    t: (s) => Object.keys(s.foes || {}).length >= 30,
  },
};

export function check() {
  const s = G.save;
  s.deeds ||= {};
  let i = 0;
  for (const k in DEEDS) {
    if (!s.deeds[k] && DEEDS[k].t(s, G.run, G.runStats)) {
      s.deeds[k] = 1;
      s.ash += DEEDS[k].ash;
      if (G.runStats) G.runStats.ash += DEEDS[k].ash;
      const d = DEEDS[k];
      later(0.2 + i++ * 0.8, () => {
        G.ui?.toast(tr('growth.check.deed', { name: d.name }), tr('growth.check.ash', { d: d.d, ash: d.ash }));
        audio.play('boon', { v: 0.5, p: 1.4 });
      });
      store();
    }
  }
}
