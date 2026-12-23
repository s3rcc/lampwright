// Growth inside a run: experience, Sparks, the three Paths, the Blaze, chamber grades, and Deeds that last.
import { thanked } from './quests.js';
import { G, later } from '../core/state.js';
import { store } from '../core/save.js';
import { fx } from '../render/fx.js';
import { audio } from '../core/audio.js';
import { C, damageEnemy, eachIn, heal, hitCircle, hazard, nearest, alive } from './combat.js';
import { RANK, rankOf, diff } from './rules.js';
import { dropGold, dropEmber } from './setpieces.js';
import { rgb, rand, chance, irand, rnd, weighted, hypot } from '../core/utils.js';

const pc = (v) => Math.round(v * 100) + '%', n1 = (v) => (Math.round(v * 10) / 10).toString();
// ------------------------------------------------------------ Sparks: small, frequent, rarity decides the size
export const SM = [1, 1.6, 2.4, 3.6];
/** v: common value; path: the Path that sees it more often */
export const SPARK = {
  might: { name: 'Hot Hands', icon: 'might', v: 0.05, d: (v) => `<b>+${pc(v)}</b> damage from everything.`, st: (s, v) => { s.all += v; } },
  edge: { name: 'Whetted', icon: 'blade', v: 0.09, path: 'reaver', d: (v) => `Attack deals <b>+${pc(v)}</b> damage.`, st: (s, v) => { s.attack += v; } },
  flourish: { name: 'Practised Wrist', icon: 'special', v: 0.1, d: (v) => `Special deals <b>+${pc(v)}</b> damage.`, st: (s, v) => { s.special += v; } },
  ring: { name: 'Wider Glass', icon: 'cast', v: 0.12, path: 'star', d: (v) => `Cast deals <b>+${pc(v)}</b> damage and reaches ${pc(v / 2)} further.`, st: (s, v) => { s.cast += v; s.castR += v / 2; } },
  keen: { name: 'Keen Eye', icon: 'eye', v: 0.03, path: 'reaver', d: (v) => `<b>+${pc(v)}</b> critical chance.`, st: (s, v) => { s.crit += v; } },
  cruel: { name: 'Deep Cut', icon: 'slash', v: 0.18, path: 'reaver', d: (v) => `Critical hits deal <b>+${pc(v)}</b> more.`, st: (s, v) => { s.critDmg += v; } },
  quick: { name: 'Quick Fuse', icon: 'bolt', v: 0.05, path: 'reaver', d: (v) => `<b>+${pc(v)}</b> attack speed.`, st: (s, v) => { s.atkSpeed += v; } },
  fleet: { name: 'Light Feet', icon: 'speed', v: 0.04, d: (v) => `Move <b>${pc(v)}</b> faster.`, st: (s, v) => { s.speed += v; } },
  stout: { name: 'Thick Wax', icon: 'heart', v: 8, path: 'keeper', d: (v) => `<b>+${Math.round(v)}</b> max life.`, st: (s, v) => { s.maxHp += Math.round(v); } },
  skin: { name: 'Tin Coat', icon: 'shield', v: 0.03, path: 'keeper', d: (v) => `Take <b>${pc(v)}</b> less damage.`, st: (s, v) => { s.armor += v; } },
  slip: { name: 'Slippery', icon: 'cloak', v: 0.03, d: (v) => `<b>${pc(v)}</b> chance to dodge.`, st: (s, v) => { s.dodge += v; } },
  calm: { name: 'Clear Head', icon: 'calm', v: 0.14, path: 'keeper', d: (v) => `Afflictions end <b>${pc(v)}</b> sooner.`, st: (s, v) => { s.tough = (s.tough || 0) + v; } },
  deep: { name: 'Deep Reservoir', icon: 'vial', v: 8, path: 'star', d: (v) => `<b>+${Math.round(v)}</b> max Lumen and +${n1(v / 16)} each second.`, st: (s, v) => { s.maxLumen += Math.round(v); s.lumRegen += v / 16; } },
  omega: { name: 'Last Word', icon: 'omega', v: 0.1, path: 'star', d: (v) => `Ω moves deal <b>+${pc(v)}</b> damage.`, st: (s, v) => { s.omega += v; } },
  glare: { name: 'Glare', icon: 'nova', v: 0.12, path: 'star', d: (v) => `Nova charges <b>${pc(v)}</b> faster.`, st: (s, v) => { s.novaGain += v; } },
  reach: { name: 'Long Arm', icon: 'reach', v: 0.05, d: (v) => `Swings reach <b>${pc(v)}</b> further.`, st: (s, v) => { s.reach += v; } },
  purse: { name: 'Magpie Eye', icon: 'magpie', v: 0.1, d: (v) => `<b>+${pc(v)}</b> Glints, and coins fly to you from further away.`, st: (s, v) => { s.gold += v; s.magnet = (s.magnet || 0) + v * 14; } },
  mend: { name: 'Fresh Oil', icon: 'spring', v: 12, d: (v) => `Restore <b>${Math.round(v)}</b> life now, and 1 after each chamber.`, st: (s) => { s.roomHeal += 1; }, now: (v) => heal(v) },
};
export const sparkVal = (k) => SPARK[k.id].v * SM[k.rar];
export const sparkText = (k) => SPARK[k.id].d(sparkVal(k));

// ------------------------------------------------------------ Paths: who Maren becomes on this descent
const slow = (e, t) => { if (!e.boss) e.stun = Math.max(e.stun, t); };
/** steps[0] is the Path itself (Wick 3); 1-4 are offered at Wick 6 and 9; cap comes at Wick 12 */
export const PATHS = {
  keeper: { name: 'The Keeper', icon: 'cast', c: 0xffc65a, line: 'Hold the light. Let them break on it.', steps: {
    k0: { icon: 'shield', name: 'Keeper\'s Oath', d: 'Block <b>1</b> hit in each chamber. <b>+20</b> max life. When something hurts you, a ring of light strikes back for <b>45</b>.', st: (s) => { s.roomBarrier += 1; s.maxHp += 20; }, hurt: () => { const p = G.player; fx.wave(p.x, p.z, 4.2, C.gold, 0.35); later(0.02, () => hitCircle(p.x, p.z, 4, 45, 'thorns', { c: C.gold, kb: 12 })); } },
    k1: { icon: 'hearth', name: 'Banked Fire', d: 'Below 40% life, take <b>35%</b> less damage.', st: (s) => { s.lowGuard = 0.35; } },
    k2: { icon: 'cast', name: 'Long Burning', d: 'Standing inside your Cast restores <b>2</b> life with each pulse.', castTick: (z) => { const p = G.player; if (hypot(p.x - z.x, p.z - z.z) < z.r) heal(2); } },
    k3: { icon: 'bell', name: 'Returned Blow', d: 'When your barrier breaks, foes nearby take <b>120</b> damage and are stunned for 1.6 s.', st: (s) => { s.barrierBlast = 120; } },
    k4: { icon: 'toughness', name: 'Stone Lamp', d: 'Take <b>12%</b> less damage. Every <b>10</b> kills restore 5 life.', st: (s) => { s.armor += 0.12; s.killHeal += 0.5; } },
    kc: { cap: 1, icon: 'wick', name: 'Undying Flame', d: 'Gain a <b>Second Wick</b> now. <b>+30</b> max life. Your barrier returns every 20 seconds.', gain: (p) => { p.wicks++; }, st: (s) => { s.maxHp += 30; }, tick: (p, dt) => { if (p.barrier > 0) p.barT = 0; else if (G.run?.state === 'fight' && (p.barT = (p.barT || 0) + dt) > 20) { p.barT = 0; p.barrier = 1; audio.play('ready', { v: 0.5 }); } } } } },
  reaver: { name: 'The Reaver', icon: 'attack', c: 0xff5a4a, line: 'Never stop. Stopping is how the others died.', steps: {
    r0: { icon: 'teeth', name: 'Reaver\'s Hunger', d: 'Your Blaze lasts <b>60%</b> longer, and each kill in it adds <b>1%</b> damage, up to 30%.', st: (s) => { s.blazeHold = 0.6; s.blazeDmg = 0.01; } },
    r1: { icon: 'dash', name: 'Red Harvest', d: 'A kill readies your Dash and makes you <b>25%</b> faster for 2 s.', kill: () => { const p = G.player; p.dashCd = 0; p.dashN = 0; p.rushT = 2; } },
    r2: { icon: 'skull', name: 'Headsman', d: 'Foes below 35% life take <b>+50%</b> damage.', st: (s) => { s.vsLow = 0.5; } },
    r3: { icon: 'slash', name: 'Echo Strike', d: 'Every <b>5th</b> hit lands again for 70% of its damage.', hit: (e, d) => { const p = G.player; p.echoN = (p.echoN || 0) + 1; if (p.echoN >= 5) { p.echoN = 0; later(0.11, () => { if (alive(e)) { damageEnemy(e, d * 0.7, 'burst', { c: C.enemy2 }); fx.px('crit', e.x, 0.6, e.z, C.enemy2, 0.034); } }); } } },
    r4: { icon: 'eye', name: 'Twin Hunger', d: '<b>+10%</b> critical chance. Critical hits deal <b>+30%</b> more.', st: (s) => { s.crit += 0.1; s.critDmg += 0.3; } },
    rc: { cap: 1, icon: 'ember', name: 'Wildfire', d: 'Every foe you kill explodes for <b>60</b> damage, plus 2 for each kill in your Blaze.', kill: (e) => { const x = e.x, z = e.z, v = 60 + 2 * Math.min(50, G.run?.streak || 0); later(0.09, () => { fx.boom(x, z, 2.7, C.ember, 0.6); audio.play('boom', { x, z, v: 0.45, p: 1.2 }); hitCircle(x, z, 2.7, v, 'burst', { c: C.ember }); }); } } } },
  star: { name: 'The Stargazer', icon: 'nova', c: 0x8ab4ff, line: 'Seven stars fell. You remember how it is done.', steps: {
    s0: { icon: 'orrery', name: 'Stargazer\'s Chart', d: 'Ω moves cost <b>25%</b> less. Nova charges <b>30%</b> faster. <b>+15</b> max Lumen.', st: (s) => { s.omCost -= 0.25; s.novaGain += 0.3; s.maxLumen += 15; } },
    s1: { icon: 'meteors', name: 'Falling Stars', d: 'Each Ω move calls <b>3</b> stars onto nearby foes for <b>55</b> damage each.', omega: (p) => { const seen = new Set(); for (let i = 0; i < 3; i++) { const e = nearest(p.x, p.z, 13, seen) || nearest(p.x, p.z, 13); if (!e) break; seen.add(e); hazard({ x: e.x, z: e.z, r: 1.7, own: 0, delay: 0.42 + i * 0.13, dmg: 55, src: 'burst', c: C.gold, follow: (o) => { if (alive(e) && o.t < 0.25) { o.x = e.x; o.z = e.z; } }, draw: (o, k) => { fx.streak(o.x + (1 - k) * 4, 0.4 + (1 - k) * 11, o.z - (1 - k) * 2, 0.5, 1.5, -0.25, 0.36, C.gold, 1.6); } }); } } },
    s2: { icon: 'lumen', name: 'Open Sky', d: 'Critical hits restore <b>3</b> Lumen. <b>+6%</b> critical chance.', st: (s) => { s.crit += 0.06; }, crit: () => G.player.gainLumen(3) },
    s3: { icon: 'lantern', name: 'Second Lamp', d: 'Cast is ready <b>45%</b> sooner and its ring is <b>25%</b> wider.', st: (s) => { s.castHaste = 0.45; s.castR += 0.25; } },
    s4: { icon: 'reach', name: 'Far Light', d: 'Foes far from you take <b>+25%</b> damage. <b>+2</b> Lumen each second.', st: (s) => { s.far += 0.25; s.lumRegen += 2; } },
    sc: { cap: 1, icon: 'eclipse', name: 'Zenith', d: 'For <b>7 s</b> after a Nova, Lumen never runs out and you deal <b>+40%</b> damage.', st: (s) => { s.zenith = 7; } } } },
};
export const STEP = {}; for (const k in PATHS) for (const q in PATHS[k].steps) STEP[q] = { ...PATHS[k].steps[q], id: q, path: k };
const MILE = { 3: 'path', 6: 'step', 9: 'step', 12: 'cap', 15: 'step' };

/** called from Player.recalc: everything earned in this run */
export function applyGrowth(p, s) {
  for (const k of p.sparks || []) SPARK[k.id].st(s, sparkVal(k)); for (const id of p.steps || []) { const q = STEP[id]; q.st?.(s); if (q.hurt) p.onHurt.push(q.hurt); if (q.kill) p.onKill.push(q.kill); if (q.hit) p.onHit.push(q.hit); if (q.crit) p.onCrit.push(q.crit); if (q.tick) p.onTick.push(q.tick); if (q.castTick) p.onCastTick.push(q.castTick); if (q.omega) p.onOmega.push(q.omega); }
}
// ------------------------------------------------------------ experience
export const need = (l) => 18 + l * 7;
export function addXp(v) {
  const r = G.run; if (!r) return; r.xp += v * (r.omenD?.xp || 1) * (thanked('quill') ? 1.1 : 1) * (1 + tier(r) * 0.08); while (r.xp >= need(r.lvl)) { r.xp -= need(r.lvl); r.lvl++; r.owed.push(r.lvl); const p = G.player; G.runStats.lvl = r.lvl; audio.play('boon', { v: 0.7, p: 1.25 }); audio.play('ready', { v: 0.5, p: 1.5 }); fx.wave(p.x, p.z, 5, C.gold, 0.55, 0.2, 1.4); fx.px('spark', p.x, 0.1, p.z, C.gold, 0.05, undefined, p); fx.burst({ n: 22, x: p.x, z: p.z, y: 0.3, c: C.gold, sp: 3, up: 8, grav: 2, life: 0.8 }); fx.punch(0.8); G.ui?.levelUp(r.lvl); p.hp = Math.min(p.maxHp, p.hp + 4); }
}
export function rollSparks(n = 3) {
  const p = G.player, keys = Object.keys(SPARK), out = [], L = (p.st.luck || 0) + (G.run?.flaw || 0) * 0.02; while (out.length < n) { const id = weighted(keys.filter((k) => !out.some((o) => o.id === k) && (k !== 'mend' || p.hp < p.maxHp * 0.8)), (k) => (SPARK[k].path && SPARK[k].path === p.path ? 2.4 : 1)); const q = rnd(); out.push({ id, rar: q < 0.02 + L * 0.15 ? 3 : q < 0.11 + L * 0.4 ? 2 : q < 0.38 + L ? 1 : 0 }); } return out;
}
/** opens every choice the hero is owed, one after another */
export function spend(then) {
  const r = G.run, p = G.player, l = r.owed.shift(); if (!l || p.dead) { then(); return; } const next = () => { p.recalc(); check(); later(0.12, () => spend(then)); };
  const m = MILE[l]; if (m === 'path' && !p.path) { G.ui.paths(l, (k) => { p.path = k; learn(Object.keys(PATHS[k].steps)[0]); next(); }); return; }
  if (m && p.path) { const S = Object.keys(PATHS[p.path].steps), list = m === 'cap' ? S.filter((k) => STEP[k].cap) : S.filter((k) => !STEP[k].cap && !p.steps.includes(k)); if (list.length) { G.ui.steps(l, p.path, list, (k) => { learn(k); next(); }); return; } }
  G.ui.sparks(l, () => rollSparks(3), (k) => { takeSpark(k); next(); });
}
function takeSpark(k) { const p = G.player; p.sparks.push(k); p.recalc(); SPARK[k.id].now?.(sparkVal(k)); fx.wave(p.x, p.z, 2.6 + k.rar, C.gold, 0.4); audio.play('pickup', { p: 1 + k.rar * 0.12 }); }
export const buySpark = () => G.ui.sparks(0, () => rollSparks(3), takeSpark);
function learn(id) { const p = G.player, q = STEP[id]; p.steps.push(id); q.gain?.(p); const c = rgb(PATHS[q.path].c); fx.boom(p.x, p.z, 2, c, 0.5); fx.wave(p.x, p.z, 6, c, 0.7, 0.2, 1.4); audio.play('nova', { v: 0.6 }); G.ui.novaFlash(q.name); }

// ------------------------------------------------------------ the Blaze: kills in a row
export const TIER = [{ n: 0, name: '' }, { n: 6, name: 'Kindled' }, { n: 14, name: 'Ablaze' }, { n: 26, name: 'Inferno' }, { n: 45, name: 'Supernova' }];
export const tier = (r) => { let t = 0; for (let i = 1; i < TIER.length; i++) if (r.streak >= TIER[i].n) t = i; return t; };
export const blazeT = () => 5 * (1 + (G.player.st.blazeHold || 0));
export const goldMul = (r) => (1 + tier(r) * 0.2) * diff().gold * (r.omenD?.gold || 1);
G.onFelled = (e, src, ang) => {
  const r = G.run, s = G.save; if (!r || !e.def.rank && !e.boss && !e.mini && !e.def.treasure) return; const k = e.boss || e.mini ? 5 : rankOf(e), R = RANK[Math.min(4, k)]; s.foes ||= {}; if (!s.foes[e.id]) G.track('kind', { id: e.id }); s.foes[e.id] = (s.foes[e.id] || 0) + 1; if (e.elite) { s.crowns = (s.crowns || 0) + 1; G.track('crown'); } G.track('kill', { id: e.id, realm: G.arena.opt.realm }); if (e.mini) G.track('guardian');
  if (e.minion) { addXp(1); return; } const t0 = tier(r); r.streak++; r.streakT = blazeT(); G.runStats.streak = Math.max(G.runStats.streak || 0, r.streak); s.bestStreak = Math.max(s.bestStreak || 0, r.streak); G.track('blaze', { n: r.streak }); const t1 = tier(r); audio.play('blip', { v: 0.3, p: 0.8 + Math.min(20, r.streak) * 0.045 }); if (t1 > t0) { G.ui?.blaze(TIER[t1].name); audio.play('ready', { v: 0.7, p: 0.9 + t1 * 0.12 }); fx.wave(G.player.x, G.player.z, 4 + t1, C.ember, 0.5, 0.2, 1.3); fx.punch(0.7); check(); }
  const base = RANK[e.def.rank || 1], g = k === 5 ? (e.boss ? 60 : 30) : e.def.treasure ? 0 : irand(...base.coin) + (e.elite ? irand(...RANK[4].coin) : 0); dropGold(e.x, e.z, g * goldMul(r)); addXp(k === 5 ? (e.boss ? 45 : 28) : base.xp + (e.elite ? RANK[4].xp : 0)); if (chance(e.elite ? 0.4 : 0.035)) dropEmber(e.x, e.z, 6);
  r.mk = G.time - (r.mkT ?? -9) < 1.25 ? (r.mk || 0) + 1 : 1; r.mkT = G.time; if (r.mk > 2) { G.runStats.multi = Math.max(G.runStats.multi || 0, r.mk); const n = ['', '', '', 'Triple', 'Quadruple', 'Five at once', 'Six at once'][r.mk] || `${r.mk} at once`; G.ui?.callout(n); dropGold(e.x, e.z, r.mk); if (r.mk >= 5) { fx.climax(e.x, e.z, 0.7); check(); } }
};
export function tickGrowth(dt) { const r = G.run; if (!r) return; if (r.streak > 0 && r.state === 'fight' && G.enemies.some((e) => !e.dead && !e.ghost)) { r.streakT -= dt; if (r.streakT <= 0) { r.streak = 0; audio.play('blip', { v: 0.25, p: 0.5 }); } } }
/** being hit costs half the Blaze */
G.onPlayerHurt = () => { const r = G.run; if (r?.streak > 1) { r.streak >>= 1; r.streakT = blazeT(); } };
/** chamber grade */
export function grade() {
  const r = G.run, p = G.player, g = []; if (r.type === 'shop' || r.type === 'event') return; G.track('room', { hurt: r.roomHurt, omen: !!r.omenD, weapon: p.wid, type: r.type }); let v = 0; if (!r.roomHurt) { g.push('Flawless'); v += 10 + r.realm * 5; r.flaw = (r.flaw || 0) + 1; G.runStats.flawless = (G.runStats.flawless || 0) + 1; G.save.flawless = (G.save.flawless || 0) + 1; addXp(8 + r.realm * 4); } if ((r.fightT || 99) < 11 * (r.waves || 1) + (r.type === 'mini' ? 24 : 0) + (r.type === 'boss' ? 80 : 0)) { g.push('Swift'); v += 6 + r.realm * 3; }
  if (g.length) { dropGold(p.x, p.z, v * diff().gold); audio.play('ready', { v: 0.6, p: 1.2 }); } G.ui.grade(g); check();
}

// ------------------------------------------------------------ Deeds: long goals, paid once in Ash
export const DEEDS = {
  first: { name: 'First Light', d: 'Quiet your first chamber.', ash: 10, t: (s, r) => !!r?.cleared }, flaw: { name: 'Not a Scratch', d: 'Clear 5 chambers without being hurt.', ash: 25, t: (s) => s.flawless >= 5 }, flaw2: { name: 'Untouched', d: 'Clear 40 chambers without being hurt.', ash: 80, t: (s) => s.flawless >= 40 },
  blaze: { name: 'Ablaze', d: 'Reach a Blaze of 14.', ash: 15, t: (s) => s.bestStreak >= 14 }, nova: { name: 'Supernova', d: 'Reach a Blaze of 45.', ash: 60, t: (s) => s.bestStreak >= 45 }, five: { name: 'Crowd Work', d: 'Fell 5 foes at once.', ash: 20, t: (s, r, q) => q?.multi >= 5 },
  jars: { name: 'Somebody Will Miss Those', d: 'Break 15 jars in one run.', ash: 15, t: (s, r) => r?.jars >= 15 }, boom: { name: 'Mind the Barrels', d: 'Set off 8 volatile casks in one run.', ash: 20, t: (s, r) => r?.booms >= 8 }, crown: { name: 'Kingbreaker', d: 'Fell 20 Crowned foes.', ash: 40, t: (s) => s.crowns >= 20 },
  magpie: { name: 'Finders Keepers', d: 'Catch a Gilt Magpie.', ash: 25, t: (s) => s.foes?.magpie >= 1 }, path: { name: 'Who You Become', d: 'Reach the last step of any Path.', ash: 40, t: () => !!G.player?.steps?.some((k) => STEP[k].cap) }, rich: { name: 'Heavy Pockets', d: 'Hold 400 Glints.', ash: 20, t: (s, r) => r?.gold >= 400 },
  hesk: { name: 'The Wood Goes Quiet', d: 'Defeat a boss of the Sunken Wood.', ash: 30, t: (s) => (s.bossKills.realm_wood || s.bossKills.hesk) >= 1 }, twins: { name: 'The Clock Stops', d: 'Defeat a boss of the Necropolis.', ash: 45, t: (s) => (s.bossKills.realm_brass || s.bossKills.twins) >= 1 }, dawn: { name: 'Dawn', d: 'Bring the Sun home.', ash: 80, t: (s) => s.wins >= 1 },
  stair: { name: 'No Stairs Down', d: 'Clear a floor of the Ninefold Spire.', ash: 20, t: (s) => Math.max(0, ...Object.values(s.rush?.best || {})) >= 1 }, nine: { name: 'Ninefold', d: 'Clear all nine floors in one climb.', ash: 150, t: (s) => s.rush?.clears?.full >= 1 }, roofless: { name: 'There Is No Roof', d: 'Reach floor 15 of the endless climb.', ash: 250, t: (s) => s.rush?.best?.endless >= 15 }, helper: { name: 'Good Neighbour', d: 'Finish 12 errands.', ash: 60, t: (s) => Object.keys(s.quests?.done || {}).length >= 12 },
  hard: { name: 'They Were Waiting', d: 'Bring the Sun home on Hard.', ash: 120, t: (s) => s.clears?.hard >= 1 }, hell: { name: 'Someone Came Back', d: 'Bring the Sun home on Hell.', ash: 250, t: (s) => s.clears?.hell >= 1 }, book: { name: 'The Whole Ledger', d: 'Meet 30 kinds of foe.', ash: 50, t: (s) => Object.keys(s.foes || {}).length >= 30 },
};
export function check() { const s = G.save; s.deeds ||= {}; let i = 0; for (const k in DEEDS) if (!s.deeds[k] && DEEDS[k].t(s, G.run, G.runStats)) { s.deeds[k] = 1; s.ash += DEEDS[k].ash; if (G.runStats) G.runStats.ash += DEEDS[k].ash; const d = DEEDS[k]; later(0.2 + i++ * 0.8, () => { G.ui?.toast(`Deed: ${d.name}`, `${d.d} +${d.ash} Ash`); audio.play('boon', { v: 0.5, p: 1.4 }); }); store(); } }
export { eachIn, slow, rand };
