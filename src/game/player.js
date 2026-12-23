import { thanksStats } from './quests.js';
import * as THREE from 'three';
import { G } from '../core/state.js';
import { input } from '../core/input.js';
import { fx } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { U } from '../render/materials.js';
import { Rig } from '../render/rig.js';
import { audio, music } from '../core/audio.js';
import { playerDef, posePlayer } from '../models/player.js';
import { WEAPONS, NOVAS, castLantern } from './weapons.js';
import { BOONS, STARS, boonValue } from './boons.js';
import { CARDS, RELICS } from './meta.js';
import { applyGrowth } from './growth.js';
import { bend, resetAff, tickAff } from './afflict.js';
import { C, nearest, status, hitCircle, heal } from './combat.js';
import { rnd, rgb, clamp, damp, hypot, angOf, angDiff, lerp, rand, TAU } from '../core/utils.js';

const S0 = () => ({ all: 0, attack: 0, special: 0, cast: 0, dash: 0, nova: 0, omega: 0, omCost: 0, crit: 0.03, crit_attack: 0, crit_special: 0, crit_cast: 0, critDmg: 0, markCrit: 0, chillCrit: 0, freezeCrit: 0, hexCrit: 0, dotCrit: 0, arcCrit: 0, vsBurn: 0, vsChill: 0, vsHex: 0, vsDazzle: 0, vsFull: 0, vsArmor: 0, afterDash: 0, highHp: 0, far: 0, near: 0, backstab: 0, kb: 0, reach: 0, armor: 0, dodge: 0, speed: 0, atkSpeed: 0, maxHp: 0, maxLumen: 0, lumRegen: 0, lumHit: 0, novaGain: 0, castR: 0, castDur: 0, castRate: 0, castVuln: 0, castFollow: 0, burnPow: 0, burnRate: 0, burnWeak: 0, burnCap: 0, chillDur: 0, freezeDur: 0, freezeEarly: 0, shatter: 0, hexPow: 0, hexR: 0, hexStack: 0, hexFast: 0, arcN: 0, arcPow: 0, arcChill: 0, surgePow: 0, surgeR: 0, steam: 0, undertow: 0, pyre: 0, wallSlam: 0, killHeal: 0, roomHeal: 0, roomBarrier: 0, fullStart: 0, luck: 0, gold: 0, dashes: 0, rerolls: 0 });
const v3 = new THREE.Vector3();

export class Player {
  constructor(weapon, form) { this.r = 0.45; this.x = this.z = 0; this.vx = this.vz = 0; this.yaw = this.aim = Math.PI * 1.25; this.boons = []; this.sparks = []; this.steps = []; this.path = null; this.tmp = new Set(); this.bonusHp = 0; this.bonusLumen = 0; this.novaId = 'flare'; this.nova = 0; this.wicks = 0; this.baseWicks = 0; this.reset(); this.setWeapon(weapon, form); this.recalc(); this.hp = this.maxHp; this.lumen = this.maxLumen; }
  reset() { this.kx = this.kz = 0; this.act = null; this.pose = null; this.combo = 0; this.comboT = 0; this.inv = 0; this.flash = 0; this.dashT = 0; this.dashCd = 0; this.dashN = 0; this.sprint = false; this.animT = 0; this.moveAmt = 0; this.speedNow = 0; this.spin = 0; this.free = 0; this.guard = false; this.castCd = 0; this.lantern = null; this.charge = null; this.dead = false; this.rage = 0; this.stillT = 0; this.barrier = 0; this.dashHot = 0; this.hop = 0; this.y = 0; this.orbitZ = null; this.step = 0; this.locked = 0; this.pull = null; this.slowT = 0; this.rushT = 0; this.zenT = 0; resetAff(this); }
  setWeapon(id, form) {
    this.wid = id; this.w = WEAPONS[id]; this.form = this.w.forms.find((f) => f.id === form) || this.w.forms[0]; this.hold = id; this.col = rgb(this.form.c); this.tmp.clear();
    this.rig?.free(); this.rig = Rig.get('maren_' + id + '_' + this.form.id, playerDef(id, this.form.id, this.form.c)); this.combo = 0;
  }
  recalc() {
    const s = (this.st = S0()), old = this.maxHp || 0, oldL = this.maxLumen || 0; for (const k of ['onHit', 'onCrit', 'onKill', 'onDash', 'onHurt', 'onTick', 'onFreeze', 'onArc', 'onCastTick', 'onOmega']) this[k] = [];
    this.form.st(s); for (const c of G.save.equipped) CARDS[c]?.st?.(s); if (G.save.relic) RELICS[G.save.relic]?.st?.(s); thanksStats(s);
    if (this.tmp.has('quickwick')) s.atkSpeed += 0.22; if (this.tmp.has('flurry') || this.tmp.has('swift') || this.tmp.has('jab') || this.tmp.has('quickdraw')) s.atkSpeed += 0.25; if (this.tmp.has('whirl')) s.atkSpeed += 0.22; if (this.tmp.has('reach')) s.reach += 0.25;
    this.slotCol = {}; this.hasArc = false;
    for (const b of this.boons) { const d = BOONS[b.id], f = d.on(boonValue(b)); f.st?.(s); if (f.hit) this.onHit.push(f.hit); if (f.crit) this.onCrit.push(f.crit); if (f.kill) this.onKill.push(f.kill); if (f.dash) this.onDash.push(f.dash); if (f.hurt) this.onHurt.push(f.hurt); if (f.tick) this.onTick.push(f.tick); if (f.freeze) this.onFreeze.push(f.freeze); if (f.arc) this.onArc.push(f.arc); if (f.castTick) this.onCastTick.push(f.castTick); if (d.slot && STARS[d.star]) this.slotCol[d.slot] = STARS[d.star].col; if (['st_a', 'st_s', 'st_d', 'st_c', 'st_5'].includes(b.id)) this.hasArc = true; }
    applyGrowth(this, s);
    if (s.killHeal) this.onKill.push(() => { this.khT = (this.khT || 0) + s.killHeal; if (this.khT >= 1) { heal(this.khT, true); this.khT = 0; } });
    this.maxHp = Math.max(20, 100 + s.maxHp + this.bonusHp); this.maxLumen = 60 + s.maxLumen + this.bonusLumen; this.aspd = Math.max(0.6, 1 + s.atkSpeed);
    if (old && this.maxHp > old) this.hp += this.maxHp - old; if (oldL && this.maxLumen > oldL) this.lumen += this.maxLumen - oldL; this.hp = Math.min(this.hp || 0, this.maxHp); this.lumen = Math.min(this.lumen || 0, this.maxLumen);
  }
  gainLumen(v) { this.lumen = clamp(this.lumen + v, 0, this.maxLumen); }
  gainNova(v) { if (G.mode !== 'run') return; const b = this.nova; this.nova = Math.min(100, this.nova + v); if (b < 100 && this.nova >= 100) { audio.play('ready', { v: 0.8 }); fx.wave(this.x, this.z, 2.5, C.gold, 0.5); } }
  nearMiss() { }
  chillHit(e, n) { status.chill(e, n); }
  aimPoint(max) { let dx, dz; if (input.pad) { const e = nearest(this.x, this.z, max); if (e) return { x: e.x, z: e.z }; dx = Math.sin(this.aim) * max * 0.6; dz = Math.cos(this.aim) * max * 0.6; } else { const m = R.pickGround(input.sx, input.sy, 0); dx = m.x - this.x; dz = m.z - this.z; } const l = hypot(dx, dz) || 1, k = Math.min(1, max / l), o = { x: this.x + dx * k, z: this.z + dz * k }; G.arena.collide(o, 0.6); return o; }
  lunge(v) { this.kx += Math.sin(this.yaw) * v * (v > 0 && this.moveAmt < 0.1 ? 0.75 : 1); this.kz += Math.cos(this.yaw) * v * (v > 0 && this.moveAmt < 0.1 ? 0.75 : 1); }
  ghost(x, z) { const c = this.col; for (let i = 0; i < 8; i++) fx.burst({ n: 1, x: lerp(x, this.x, i / 8), z: lerp(z, this.z, i / 8), y: rand(0.4, 1.6), c, sp: 0.4, up: 0.4, grav: 0, kind: 0, size: 0.35, life: 0.35, a: 0.6 }); }
  start(gen, kind) { this.act = gen; this.actKind = kind; this.free = 0; }
  stop() { this.act = null; this.actKind = null; this.pose = null; this.spin = 0; this.guard = false; this.free = 0; this.charge = null; }
  *omega(kind, cost, time, fire) { // channel, then release
    this.charge = { kind, t: 0, d: time, c: this.slotCol[kind] || this.col }; let snd = false; const c = this.charge.c;
    while (this.charge.t < time) { if (!input.held[kind]) { this.charge = null; return false; } this.charge.t += G.dt * this.aspd; this.yaw = this.aim; const k = clamp(this.charge.t / time, 0, 1); if (!snd) { snd = true; audio.play('charge', { v: 0.5, p: 0.7 / time }); } fx.rune(this.x, this.z, 1.5, c, 0.4 + k * 0.7, 1, 2 + k * 5); fx.circ(this.x, this.z, 1.5, c, 0.35, k); fx.lamp(this.x, 1.6, this.z, c, 5, k * 2); if (rnd() < 0.5) { const a = rand(TAU), r = 1.8; fx.burst({ n: 1, x: this.x + Math.sin(a) * r, z: this.z + Math.cos(a) * r, y: 1, ang: a + Math.PI, spread: 0, sp: 5, up: 0, grav: 0, drag: 0, life: 0.32, c, kind: 0, size: 0.09 }); } this.pose ||= null; yield; }
    // pre-impact hold: the glow drops out for a beat so the release reads as a snap
    this.charge = null; this.lumen -= cost; let h = 0; while (h < 0.05) { h += G.dt; this.yaw = this.aim; fx.ring(this.x, this.z, 1.5 * (1 - h * 12), c, 0.8, 0.1); yield; }
    audio.play('ready', { v: 0.45, p: 1.3 }); fx.wave(this.x, this.z, 2.4, c, 0.25, 0.2, 1.6); fx.light(this.x, 1.6, this.z, c, 7, 0.22, 4); this.rig.squash(1.12); fx.punch(1.4); for (const f of this.onOmega) f(this); yield* fire; return true;
  }
  cost(b) { return Math.max(3, Math.round(b * (1 + this.st.omCost))); }
  *attackSeq() {
    const w = this.w, n = this.combo % w.combo; this.combo = n + 1; this.comboT = 0.75; this.assist(w.range + 1.6); yield* w.attack(this, n);
    const c = this.cost(w.omA[0]); if (!this.aff.hush && input.held.attack && G.settings.holdOmega && this.lumen >= c) { this.pose = (r) => { r.add('torso', 0.1, -0.5, 0); r.add('armR', -0.5); r.add('armL', -0.5); }; if (yield* this.omega('attack', c, w.omA[1], w.omAttack(this))) { this.combo = 0; return; } }
    if (input.held.attack) input.pressed.attack = 0.1;
  }
  *specialSeq() { const w = this.w; this.assist(9); yield* w.special(this); const c = this.cost(w.omS[0]); if (!this.aff.hush && input.held.special && this.lumen >= c && G.settings.holdOmega) { this.pose = (r) => { r.add('torso', 0.1, 0.5, 0); r.add('armR', -0.7); r.add('armL', -0.7); }; if (yield* this.omega('special', c, w.omS[1], w.omSpecial(this))) return; } if (input.held.special) input.pressed.special = 0.1; }
  *castSeq() { this.yaw = this.aim; this.pose = (r) => { r.set('armL', -2.6, 0, 0.2); r.set('foreL', -0.2); r.set('torso', -0.1, -0.3, 0); }; let k = 0; while (k < 0.1) { k += G.dt; yield; } const c = this.cost(25); if (input.held.cast && this.lumen >= c) { const me = this; const r = yield* this.omega('cast', c, 0.6, (function* () { castLantern(me, true); let q = 0; while (q < 0.2) { q += G.dt; yield; } })()); if (r) { this.castCd = 3 * (1 - (this.st.castHaste || 0)); return; } } castLantern(this, false); this.castCd = 2.4 * (1 - (this.st.castHaste || 0)); k = 0; while (k < 0.14) { k += G.dt; yield; } }
  assist(range) { if (!G.settings.aimAssist && !input.pad) return; let b = null, bs = 1e9; for (const e of G.enemies) { if (e.dead || e.ghost) continue; for (const q of e.limbs?.length ? [e, ...e.limbs] : [e]) { const d = hypot(q.x - this.x, q.z - this.z); if (d > range + q.r) continue; const a = Math.abs(angDiff(this.aim, angOf(q.x - this.x, q.z - this.z))), lim = input.touch ? 3.2 : input.pad ? 1.0 : 0.42; if (a < lim && a * 4 + d * 0.3 < bs) { bs = a * 4 + d * 0.3; b = q; } } } if (b) this.aim = angOf(b.x - this.x, b.z - this.z); }
  dash() {
    const m = hypot(input.mx, input.my); let a = this.aim; if (m > 0.2) { const [wx, wz] = this.inputDir(); a = angOf(wx, wz); } this.stop(); this.dashA = a; this.yaw = a; this.dashT = 0.19; this.inv = Math.max(this.inv, 0.27); this.dashN++; this.dashCd = this.aff?.chill ? 0.8 : 0.42; this.dashHot = 1.1; audio.play('dash', { v: 0.6 }); this.rig.squash(1.15); fx.punch(1.1); input.rumble(60, 0.15, 0.3); this.kx = this.kz = 0; this.pull = null;
    fx.burst({ n: 10, x: this.x, z: this.z, y: 0.3, ang: a + Math.PI, spread: 0.6, sp: 5, up: 2, c: C.gold, life: 0.4 }); fx.burst({ n: 4, x: this.x, z: this.z, y: 0.2, sp: 2, up: 1, c: [0.2, 0.2, 0.25], kind: 2, size: 0.45, life: 0.5, a: 0.4 }); for (const f of this.onDash) f(this);
  }
  inputDir() { const k = Math.SQRT1_2, x = input.mx, y = input.my; return [(x - y) * k, (-x - y) * k]; }
  lethal() {
    if (this.wicks > 0) { this.wicks--; this.hp = Math.round(this.maxHp * 0.5); this.inv = 2.5; audio.play('nova'); audio.play('boon', { v: 0.8 }); fx.boom(this.x, this.z, 7, C.gold, 1.5); fx.wave(this.x, this.z, 11, C.gold, 0.8, 0.2, 1.5); G.slow = 0.2; G.slowT = 0.9; fx.climax(this.x, this.z, 1); hitCircle(this.x, this.z, 7, 80, 'nova', { heavy: true, kb: 16 }); G.ui?.toast('Second Wick', 'The lantern catches again.'); return; }
    this.hp = 0; this.dead = true; this.stop(); this.deadT = 0; audio.play('death'); music.set('fall'); G.slow = 0.15; G.slowT = 1.2; fx.shake(1); fx.burst({ n: 40, x: this.x, z: this.z, y: 1, c: C.gold, sp: 6, up: 6, life: 1.6, grav: 2 }); G.onDeath?.();
  }
  update(dt) {
    const s = this.st; this.animT += dt; for (const k of ['inv', 'dashCd', 'dashHot', 'castCd', 'rage', 'stillT', 'locked', 'hop', 'slowT', 'rushT', 'zenT']) if (this[k] > 0) this[k] -= dt; this.flash = Math.max(0, this.flash - dt * 6); G.foeTime = this.stillT > 0 ? 0.15 : 1; if (!this.dead) tickAff(dt); if (this.zenT > 0) { this.lumen = this.maxLumen; fx.rune(this.x, this.z, 1.5, C.gold, 0.7, 1, 3); }
    if (this.dead) { this.deadT += dt; this.pose = (r) => { r.set('hips', 0.9, 0, 0); r.set('torso', 0.7); r.set('head', 0.5); r.set('legL', -1.6); r.set('shinL', 2.2); r.set('legR', -1.5); r.set('shinR', 2.2); r.pos('hips', 0, -0.45, 0); r.set('armL', -0.5); r.set('armR', -0.5); }; this.moveAmt = 0; this.syncRig(dt); return; }
    // aim
    if (input.pad) { if (hypot(input.aimX, input.aimY) > 0.3) { const k = Math.SQRT1_2; this.aim = angOf((input.aimX - input.aimY) * k, (-input.aimX - input.aimY) * k); } else if (hypot(input.mx, input.my) > 0.3) { const d = this.inputDir(); this.aim = angOf(d[0], d[1]); } } else { const m = R.pickGround(input.sx, input.sy, 0.9), dx = m.x - this.x, dz = m.z - this.z; if (hypot(dx, dz) > 0.35) this.aim = angOf(dx, dz); }
    const canAct = this.locked <= 0 && !G.cutscene && !G.paused, fight = G.mode === 'run' || G.hubFight;
    const hush = !!this.aff.hush; let mv = canAct ? bend(this, this.inputDir()) : [0, 0]; const ml = hypot(mv[0], mv[1]);
    if (canAct) {
      if (this.dashCd <= 0) this.dashN = 0;
      if (input.pressed.dash > 0 && this.dashT <= 0 && (this.dashN < 1 + s.dashes) && (this.dashN === 0 || this.dashCd < 0.3) && this.actKind !== 'nova') { input.take('dash'); this.dash(); }
      if (!this.act && this.dashT <= 0.04 && fight) {
        if (hush && (input.pressed.nova > 0 || input.pressed.cast > 0)) { input.take('nova'); input.take('cast'); audio.play('uiNo', { v: 0.6 }); fx.number(this.x, 2.5, this.z, 0, C.gold, 0.8, 'HUSHED'); }
        if (!hush && this.nova >= 100 && input.take('nova')) { this.nova = 0; if (s.zenith) this.zenT = s.zenith; this.inv = Math.max(this.inv, 0.6); this.yaw = this.aim; this.start(NOVAS[this.novaId].run(this), 'nova'); this.pose = (r) => { r.set('armL', -3, 0, 0.3); r.set('armR', -0.3, 0, -0.8); r.set('torso', -0.25); }; G.ui?.novaFlash(NOVAS[this.novaId].name); }
        else if (input.take('attack')) { if (this.dashHot > 0.86) { const me = this, w = this.w; this.start((function* () { me.yaw = me.aim; me.assist(4); me.yaw = me.aim; me.lunge(5); me.pose = (r) => { r.set('torso', 0.5, 0.5, 0); r.set('armR', -1.6, 0, 0); r.set('foreR', 0); r.set('wR', 1.5); r.set('armL', -0.9); }; me.poseRate = 44; const c = me.slotCol.attack || me.col; fx.slash({ x: me.x, z: me.z, ang: me.yaw, arc: 2.2, r0: 0.4, r1: 3.1, c, follow: me, d: 0.2 }); audio.play('swing1', { v: 0.6, p: 1.15 }); const a = me.yaw; hitCircle(me.x + Math.sin(a) * 1.8, me.z + Math.cos(a) * 1.8, 1.9, w.dash, 'attack', { pc: 1, kb: 7 }); let k = 0; while (k < 0.17) { k += G.dt * me.aspd; yield; } if (input.held.attack) input.pressed.attack = 0.1; })(), 'attack'); this.dashHot = 0.8; } else this.start(this.attackSeq(), 'attack'); }
        else if (input.take('special')) this.start(this.specialSeq(), 'special');
        else if (this.castCd <= 0 && input.take('cast')) this.start(this.castSeq(), 'cast');
      }
    }
    if (this.act) { const r = this.act.next(); if (r.done) this.stop(); }
    if (this.comboT > 0) { if (!this.act) this.comboT -= dt; } else this.combo = 0;
    // movement
    const sprintOk = input.held.dash && ml > 0.2 && !this.act && this.dashT <= 0; this.sprint = sprintOk; let sp = 6.9 * (1 + s.speed) * (this.sprint ? 1.42 : 1) * (this.slowT > 0 ? 0.55 : 1) * (this.rushT > 0 ? 1.25 : 1); if (this.act) sp *= this.charge ? 0.42 : this.free || 0.12;
    if (this.dashT > 0) { this.dashT -= dt; const v = 27 * (1 + s.speed * 0.5); this.vx = Math.sin(this.dashA) * v; this.vz = Math.cos(this.dashA) * v; if (rnd() < 0.9) fx.burst({ n: 1, x: this.x, z: this.z, y: rand(0.4, 1.5), c: this.slotCol.dash || C.gold, sp: 0.3, up: 0.2, grav: 0, kind: 0, size: 0.38, life: 0.28, a: 0.55 }); if (this.dashT <= 0) { this.vx *= 0.25; this.vz *= 0.25; } }
    else { this.vx = damp(this.vx, mv[0] * sp, 16, dt); this.vz = damp(this.vz, mv[1] * sp, 16, dt); }
    if (this.pull) { const q = this.pull; q.t -= dt; const a = angOf(q.e.x - this.x, q.e.z - this.z); this.kx = Math.sin(a) * q.v; this.kz = Math.cos(a) * q.v; if (q.t <= 0 || hypot(q.e.x - this.x, q.e.z - this.z) < 1.8) this.pull = null; }
    const px = this.x, pz = this.z; this.x += (this.vx + this.kx) * dt; this.z += (this.vz + this.kz) * dt; const kf = Math.exp(-9 * dt); this.kx *= kf; this.kz *= kf;
    const A = G.arena; A.collide(this, this.r); for (const e of G.enemies) if (!e.dead && !e.ghost && this.dashT <= 0 && this.inv < 0.3) { const dx = this.x - e.x, dz = this.z - e.z, d = hypot(dx, dz), m = this.r + e.r * 0.85; if (d < m && d > 0.01) { this.x += (dx / d) * (m - d) * 0.6; this.z += (dz / d) * (m - d) * 0.6; } } A.collide(this, this.r); const drop = A.settle(this, dt); if (drop > 0.9) { this.rig.squash(0.8); audio.play('step', { v: 0.9, p: 0.7 }); fx.burst({ n: 8, x: this.x, z: this.z, y: 0.1, sp: 3.5, up: 1, c: [0.2, 0.18, 0.2], kind: 2, size: 0.4, life: 0.45, a: 0.4 }); }
    this.speedNow = damp(this.speedNow, hypot(this.x - px, this.z - pz) / Math.max(dt, 1e-3), 10, dt); this.moveAmt = damp(this.moveAmt, this.dashT > 0 ? 1 : clamp(hypot(this.vx, this.vz) / 6, 0, 1), 14, dt);
    if (!this.act && this.dashT <= 0 && ml > 0.1) this.yaw += clamp(angDiff(this.yaw, angOf(mv[0], mv[1])), -18 * dt, 18 * dt);
    if (this.moveAmt > 0.5 && this.dashT <= 0) { this.step -= dt * (this.sprint ? 1.35 : 1); if (this.step <= 0) { this.step = 0.27; audio.play('step', { v: 0.5 }); if (this.sprint) fx.burst({ n: 2, x: this.x, z: this.z, y: 0.1, sp: 1.5, up: 1, c: [0.15, 0.15, 0.18], kind: 2, size: 0.3, life: 0.4, a: 0.35 }); } }
    this.gainLumen(dt * (4 + s.lumRegen) * (this.act ? 0.4 : 1)); for (const f of this.onTick) f(this, dt);
    if (this.lantern && !this.lantern.hk && this.onCastTick.length) { const z = this.lantern, t = z.tick; z.hk = 1; z.tick = (q) => { t(q); for (const f of this.onCastTick) f(q); }; }
    this.syncRig(dt);
  }
  syncRig(dt) {
    const r = this.rig; posePlayer(r, this, dt); if (this.dashT > 0) { r.set('hips', 0.7); r.set('torso', 0.35); r.set('armL', 0.9, 0, 0.3); r.set('armR', 0.7, 0, -0.3); r.set('legL', -0.9); r.set('legR', 0.9); r.set('shinR', 0.8); r.rate = 40; }
    this.y = this.hop > 0 ? Math.sin((this.hop / 0.28) * Math.PI) * 0.9 : 0; r.x = this.x; r.y = this.y; r.base = this.vy || 0; r.z = this.z; r.yaw = this.yaw + this.spin; r.u.uFlash.value = Math.max(this.flash, this.inv > 0.4 && !this.dead && Math.sin(G.real * 40) > 0.3 ? 0.35 : 0); r.u.uFlashCol.value.setRGB(...(this.flash > 0.1 ? C.enemy : C.white)); r.update(dt); U.uHero.value.set(this.x, 1 + r.base, this.z);
    const f = 0.9 + 0.1 * Math.sin(G.time * 9) * Math.sin(G.time * 5.3); r.at('lamp', v3, 0, -0.2, 0); fx.glow(v3.x, v3.y - fx.H(v3.x, v3.z), v3.z, 0.5 * f, C.gold, 0.9); fx.pool(this.x, this.z, 3.6 * f, C.gold, 0.2); fx.lamp(this.x, 1.9, this.z, C.gold, G.dark > 0.3 ? 9 : 6.5, (this.dead ? Math.max(0, 1 - this.deadT) : 1) * (G.dark > 0.3 ? 1.5 : 0.75) * f);
    if (this.barrier > 0) fx.ring(this.x, this.z, 1, C.frost, 0.8, 0.12); if (this.rage > 0) fx.rune(this.x, this.z, 1.3, C.frost, 0.6, 1, 2);
    if (!input.pad && !G.cutscene && G.mode !== 'title') fx.streak(this.x + Math.sin(this.aim) * 1.45, 0.08, this.z + Math.cos(this.aim) * 1.45, Math.sin(this.aim) * 0.32, 0, Math.cos(this.aim) * 0.32, 0.13, this.col, 0.55, 8);
  }
}
