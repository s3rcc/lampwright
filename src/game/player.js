import { thanksStats } from './quests.js';
import * as THREE from 'three';
import { G } from '../core/state.js';
import { emit } from '../core/events.js';
import { input } from '../core/input.js';
import { fx } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { U } from '../render/materials.js';
import { audio, music } from '../core/audio.js';
import { heroRig, motionOf, posePlayer } from '../models/player.js';
import { HEROES, mine, aspectOf, novaOf } from './heroes.js';
import { BOONS, STARS, boonValue } from './boons.js';
import { CARDS, RELICS } from './meta.js';
import { applyGrowth } from './growth.js';
import { DOOMS } from './saint/dooms.js';
import { bend, resetAff, tickAff } from './afflict.js';
import { assisted, LOOK, SPREAD } from './combat/aiming.js';
import { CHARGES, full, refilled, regained, spent } from './combat/charges.js';
import { C } from './combat/colors.js';
import { nearest } from './combat/space.js';
import { status } from './combat/status.js';
import { hitCircle, heal } from './combat/blows.js';
import { showCallBack } from './combat/feedback.js';
import { struggle } from './foes/seize.js';
import { drawn, soak, stow, swap, tickSpare, useSpare } from './spare/hand.js';
import { updateEmote, stopEmote } from './emotes.js';
import { rnd, rgb, clamp, damp, hypot, angOf, angDiff, lerp, rand, TAU } from '../core/utils.js';
import { tr } from '../lang/index.js';

export const S0 = () => ({
  all: 0,
  attack: 0,
  special: 0,
  cast: 0,
  dash: 0,
  nova: 0,
  thrall: 0,
  omega: 0,
  omCost: 0,
  crit: 0.03,
  crit_attack: 0,
  crit_special: 0,
  crit_cast: 0,
  critDmg: 0,
  markCrit: 0,
  chillCrit: 0,
  freezeCrit: 0,
  hexCrit: 0,
  dotCrit: 0,
  arcCrit: 0,
  vsBurn: 0,
  vsChill: 0,
  vsHex: 0,
  vsDazzle: 0,
  vsFull: 0,
  vsArmor: 0,
  afterDash: 0,
  highHp: 0,
  far: 0,
  near: 0,
  backstab: 0,
  kb: 0,
  reach: 0,
  armor: 0,
  dodge: 0,
  frail: 0,
  speed: 0,
  atkSpeed: 0,
  maxHp: 0,
  maxLumen: 0,
  lumRegen: 0,
  lumHit: 0,
  novaGain: 0,
  castR: 0,
  castDur: 0,
  castRate: 0,
  castVuln: 0,
  castFollow: 0,
  burnPow: 0,
  burnRate: 0,
  burnWeak: 0,
  burnCap: 0,
  chillDur: 0,
  freezeDur: 0,
  freezeEarly: 0,
  shatter: 0,
  hexPow: 0,
  hexR: 0,
  hexStack: 0,
  hexFast: 0,
  arcN: 0,
  arcPow: 0,
  arcChill: 0,
  surgePow: 0,
  surgeR: 0,
  steam: 0,
  undertow: 0,
  pyre: 0,
  wallSlam: 0,
  killHeal: 0,
  roomHeal: 0,
  roomBarrier: 0,
  fullStart: 0,
  luck: 0,
  gold: 0,
  dashes: 0,
  rerolls: 0,
  trMax: 0,
});

const v3 = new THREE.Vector3();

/** a button down for longer than this is held, not tapped. s */
const HOLD = 0.18;

/** what everybody has in store who calls nobody */
const NO_CALLS = { n: 0, cd: 1 };

/** the ring at your feet is the same for every hero, and nothing else on the floor has this colour */
const MARK = [1, 0.4, 0.075];

export class Player {
  constructor(hero) {
    this.r = this.ownR = 0.45;
    this.x = this.z = 0;
    this.vx = this.vz = 0;
    this.yaw = this.aim = Math.PI * 1.25;
    this.boons = [];
    this.steps = [];
    this.path = null;
    this.tmp = new Set();
    this.bonusHp = 0;
    this.bonusLumen = 0;
    this.nova = 0;
    this.wicks = 0;
    this.baseWicks = 0;
    this.spare = null; // what is in the second hand (spare/hand.js)
    this.reset();
    this.setHero(hero || G.save.hero);
    this.recalc();
    this.hp = this.maxHp;
    this.lumen = this.maxLumen;
  }

  reset() {
    this.kx = this.kz = 0;
    this.act = null;
    this.pose = null;
    this.combo = 0;
    this.comboT = 0;
    this.inv = 0;
    this.flash = 0;
    this.dashT = 0;
    this.dashCd = 0;
    this.dashN = 0;
    this.sprint = false;
    this.animT = 0;
    this.moveAmt = 0;
    this.speedNow = 0;
    this.spin = 0;
    this.free = 0;
    this.guard = false;
    this.castCd = 0;
    this.lantern = null;
    this.charge = null;
    this.undecided = false; // a move has begun, and may yet turn out to be a hold
    this.dead = false;
    this.captor = null;
    this.emote = this.emoji = null; // emotes.js
    this.rage = 0;
    this.stillT = 0;
    this.barrier = 0;
    this.dashHot = 0;
    this.hop = 0;
    this.y = 0;
    this.orbitZ = null;
    this.step = 0;
    this.locked = 0;
    this.pull = null;
    this.slowT = 0;
    this.rushT = 0;
    this.zenT = 0;
    this.tr = this.trT = 0;
    this.sure = this.shroud = this.ward = this.unfall = this.swift = this.hot = this.melt = 0;
    this.trAdd = this.addB = this.critB = this.haste = 0;
    this.lift = 0;
    this.leap = 0; // a jump that is part of a move
    this.veil = 0; // how far a move has made them fade
    this.twirl = 0;
    this.riteZ = this.wreckZ = this.line = this.hauled = null;
    this.marked = null; // the foe their thralls go for first
    this.look = 0; // how far the move under way looks for a foe
    this.aimed = null; // the foe it is aimed at
    this.swapT = 0; // until the second hand can be changed again
    resetAff(this);
  }

  setHero(id) {
    const h = (this.hero = HEROES[id] || HEROES.maren);
    this.hid = h.id;
    this.aspect = aspectOf(h.id);
    this.moves = this.aspect.moves;
    this.novaDef = novaOf(h.id);
    this.col = rgb(this.aspect.c);
    this.tmp.clear();
    this.steps = [];
    this.path = null;
    this.tr = 0;
    this.trMax = h.trait.max;
    this.charges = full(this.chargesOf());
    this.calls = full(this.callsOf());
    this.rig?.free();
    this.rig = heroRig(h.id, this.aspect);
    this.spare = null;
    this.r = this.ownR;
    this.combo = 0;
  }

  /** how many Specials the weapon in hand holds, and how soon one is back */
  chargesOf() {
    return this.moves.charges || CHARGES;
  }

  /** what holding the Attack button keeps in store, for a hero whose Attack calls somebody (summon in heroes/<id>.js) */
  callsOf() {
    const { n, cd } = this.moves.summon || NO_CALLS;
    return { n, cd: cd / (1 + (this.st?.f_spade || 0)) };
  }

  /** one of those is back before its time */
  callBack() {
    this.calls = regained(this.calls, this.callsOf());
  }

  /** how they get out of the way: what is worn has a way of its own */
  dashOf() {
    return drawn(this)?.dash || this.hero.dash;
  }

  /** true if something they wear has taken the blow instead */
  soak(dmg, dot) {
    return soak(this, dmg, dot);
  }

  /** a new chamber: barrier back up, and whatever the gauge should start with */
  arrive() {
    const s = this.st;
    this.barT = 0;
    this.barrier = s.roomBarrier;
    if (s.f_start) {
      this.tr = this.trMax;
    } else if (s.f_begin) {
      this.tr = Math.max(this.tr, s.f_begin);
    }
  }

  recalc() {
    const s = (this.st = S0());
    const old = this.maxHp || 0;
    const oldL = this.maxLumen || 0;
    for (const k of [
      'onHit',
      'onCrit',
      'onKill',
      'onDash',
      'onHurt',
      'onTick',
      'onFreeze',
      'onArc',
      'onCastTick',
      'onOmega',
      'onDashing',
    ]) {
      this[k] = [];
    }
    const h = this.hero;
    const B = h.base;
    const L = mine(h.id).learned;
    s.armor = B.armor || 0;
    B.st?.(s);
    s.trMax = h.trait.max;
    this.aspect.st(s);
    for (const b of h.mastery) for (const n of b.nodes) if (L.includes(n.id)) n.st(s);
    h.tech(this, s);
    this.trMax = s.trMax;
    this.tr = Math.min(this.tr, this.trMax);
    const t = h.trait;
    if (t.hit) this.onHit.push((e, d, src, o, back, crit) => t.hit(this, e, d, src, o, back, crit));
    if (t.kill) this.onKill.push((e, src) => t.kill(this, e, src));
    if (t.hurt) this.onHurt.push((e, d) => t.hurt(this, e, d));
    if (t.tick) this.onTick.push(t.tick);
    if (t.omega) this.onOmega.push(t.omega);
    for (const c of G.save.equipped) CARDS[c]?.st?.(s);
    if (G.save.relic) RELICS[G.save.relic]?.st?.(s);
    thanksStats(s);
    this.slotCol = {};
    this.hasArc = false;
    for (const b of this.boons) {
      const d = BOONS[b.id];
      const f = d.on(boonValue(b));
      f.st?.(s);
      if (f.hit) this.onHit.push(f.hit);
      if (f.crit) this.onCrit.push(f.crit);
      if (f.kill) this.onKill.push(f.kill);
      if (f.dash) this.onDash.push(f.dash);
      if (f.hurt) this.onHurt.push(f.hurt);
      if (f.tick) this.onTick.push(f.tick);
      if (f.freeze) this.onFreeze.push(f.freeze);
      if (f.arc) this.onArc.push(f.arc);
      if (f.castTick) this.onCastTick.push(f.castTick);
      if (d.slot && STARS[d.star]) this.slotCol[d.slot] = STARS[d.star].col;
      if (['st_a', 'st_s', 'st_d', 'st_c', 'st_5'].includes(b.id)) this.hasArc = true;
    }
    this.addB = 0;
    applyGrowth(this, s);
    for (const { id } of G.run?.dooms || []) DOOMS[id].st(s);
    this.trMax = s.trMax;
    this.tr = Math.min(this.tr, this.trMax);
    if (s.killHeal) {
      this.onKill.push(() => {
        this.khT = (this.khT || 0) + s.killHeal;
        if (this.khT >= 1) {
          heal(this.khT, true);
          this.khT = 0;
        }
      });
    }
    this.maxHp = Math.max(20, B.life + s.maxHp + this.bonusHp);
    this.maxLumen = B.lumen + s.maxLumen + this.bonusLumen;
    this.aspd = this.aspd0 = Math.max(0.6, 1 + s.atkSpeed);
    if (old && this.maxHp > old) this.hp += this.maxHp - old;
    if (oldL && this.maxLumen > oldL) this.lumen += this.maxLumen - oldL;
    this.hp = Math.min(this.hp || 0, this.maxHp);
    this.lumen = Math.min(this.lumen || 0, this.maxLumen);
  }

  gainLumen(v) {
    this.lumen = clamp(this.lumen + v, 0, this.maxLumen);
  }

  gainNova(v) {
    if (G.mode !== 'run') return;
    const b = this.nova;
    this.nova = Math.min(100, this.nova + v);
    if (b < 100 && this.nova >= 100) {
      audio.play('ready', { v: 0.8 });
      fx.wave(this.x, this.z, 2.5, C.gold, 0.5);
    }
  }

  nearMiss() {}

  chillHit(e, n) {
    status.chill(e, n);
  }

  aimPoint(max) {
    let dx, dz;
    if (input.pad) {
      const e = nearest(this.x, this.z, max);
      if (e) return { x: e.x, z: e.z };
      dx = Math.sin(this.aim) * max * 0.6;
      dz = Math.cos(this.aim) * max * 0.6;
    } else {
      const m = R.pickGround(input.sx, input.sy, 0);
      dx = m.x - this.x;
      dz = m.z - this.z;
    }
    const l = hypot(dx, dz) || 1;
    const k = Math.min(1, max / l);
    const o = { x: this.x + dx * k, z: this.z + dz * k };
    G.arena.collide(o, 0.6);
    return o;
  }

  lunge(v) {
    this.kx += Math.sin(this.yaw) * v * (v > 0 && this.moveAmt < 0.1 ? 0.75 : 1);
    this.kz += Math.cos(this.yaw) * v * (v > 0 && this.moveAmt < 0.1 ? 0.75 : 1);
  }

  ghost(x, z) {
    const c = this.col;
    for (let i = 0; i < 8; i++) {
      fx.burst({
        n: 1,
        x: lerp(x, this.x, i / 8),
        z: lerp(z, this.z, i / 8),
        y: rand(0.4, 1.6),
        c,
        sp: 0.4,
        up: 0.4,
        grav: 0,
        kind: 0,
        size: 0.35,
        life: 0.35,
        a: 0.6,
      });
    }
  }

  /** look: how far aim assist looks for a foe while it lasts */
  start(gen, kind, look) {
    this.act = gen;
    this.actKind = kind;
    this.free = 0;
    this.undecided = false;
    this.look = look;
    this.aimed = null;
    this.keepAim();
  }

  stop() {
    this.act = null;
    this.actKind = null;
    this.charge = null;
    this.stand();
    stopEmote(this);
  }

  /** out of whatever a move had made of the body */
  stand() {
    this.pose = null;
    this.spin = 0;
    this.guard = false;
    this.free = 0;
    this.leap = this.veil = 0;
    this.undecided = false;
  }

  /**
   * A button is down: tap or hold? The move begins at once, and its wind-up is the time to find out, so a tap loses
   * nothing by it. A hold leaves the wind-up for the charge without a blow. Who lets go of that too early gets the move.
   * @param {{kind: string, move: () => Generator, cost: number, time: number, fire: Generator, stance: Function, call?: boolean}} o
   *   cost, time, fire, stance: of the Ω. call: it is paid with a call in store instead of Lumen, and is no Ω to a hush
   * @returns {Generator<void, boolean>} true if it became the Ω
   */
  *tapOrHold({ kind, move, cost, time, fire, stance, call }) {
    let go = move();
    if (call ? this.calls.left > 0 : G.settings.holdOmega && !this.aff.hush && this.lumen >= cost) {
      this.undecided = true;
      while (input.held[kind]) {
        if (input.heldFor(kind) >= HOLD) {
          this.stand();
          this.pose = stance;
          if (yield* this.omega(kind, cost, time, fire, call)) return true;
          this.stand();
          go = move();
          break;
        }
        go.next();
        yield;
      }
      this.undecided = false;
    }
    yield* go;
    return false;
  }

  *omega(kind, cost, time, fire, call) {
    // channel, then release
    this.charge = { kind, t: 0, d: time, c: this.slotCol[kind] || this.col };
    let snd = false;
    const c = this.charge.c;
    while (this.charge.t < time) {
      if (!input.held[kind]) {
        this.charge = null;
        return false;
      }
      this.charge.t += G.dt * this.aspd;
      this.yaw = this.aim;
      const k = clamp(this.charge.t / time, 0, 1);
      if (!snd) {
        snd = true;
        audio.play('charge', { v: 0.5, p: 0.7 / time });
      }
      fx.rune(this.x, this.z, 1.5, c, 0.4 + k * 0.7, 1, 2 + k * 5);
      fx.circ(this.x, this.z, 1.5, c, 0.35, k);
      fx.lamp(this.x, 1.6, this.z, c, 5, k * 2);
      if (rnd() < 0.5) {
        const a = rand(TAU);
        const r = 1.8;
        fx.burst({
          n: 1,
          x: this.x + Math.sin(a) * r,
          z: this.z + Math.cos(a) * r,
          y: 1,
          ang: a + Math.PI,
          spread: 0,
          sp: 5,
          up: 0,
          grav: 0,
          drag: 0,
          life: 0.32,
          c,
          kind: 0,
          size: 0.09,
        });
      }
      this.pose ||= null;
      yield;
    }
    // pre-impact hold: the glow drops out for a beat so the release reads as a snap
    this.charge = null;
    this.lumen -= cost;
    this.lastCost = cost;
    if (call && !this.moves.summon.free?.(this)) this.calls = spent(this.calls, this.callsOf());
    let h = 0;
    while (h < 0.05) {
      h += G.dt;
      this.yaw = this.aim;
      fx.ring(this.x, this.z, 1.5 * (1 - h * 12), c, 0.8, 0.1);
      yield;
    }
    audio.play('ready', { v: 0.45, p: 1.3 });
    fx.wave(this.x, this.z, 2.4, c, 0.25, 0.2, 1.6);
    fx.light(this.x, 1.6, this.z, c, 7, 0.22, 4);
    this.rig.squash(1.12);
    fx.punch(1.4);
    for (const f of this.onOmega) f(this);
    yield* fire;
    return true;
  }

  cost(b) {
    return Math.max(3, Math.round(b * (1 + this.st.omCost)));
  }

  *attackSeq() {
    const w = this.moves;
    const n = this.combo % w.combo;
    this.combo = n + 1;
    this.comboT = 0.75;
    this.assist(this.look);
    const call = !!w.summon;
    const omega = yield* this.tapOrHold({
      kind: 'attack',
      call,
      move: () => w.attack(this, n),
      cost: call ? 0 : this.cost(w.sk.omA[1]),
      time: w.sk.omA[2],
      fire: w.omAttack(this),
      stance: (r) => {
        r.add('torso', 0.1, -0.5, 0);
        r.add('armR', -0.5);
        r.add('armL', -0.5);
      },
    });
    if (omega) {
      this.combo = 0;
      // whoever keeps the button down calls the next one, and then strikes
      if (call && input.held.attack) input.pressed.attack = 0.1;
      return;
    }
    this.used('attack');
    if (input.held.attack) input.pressed.attack = 0.1;
  }

  /** a move has landed: some traits count them */
  used(k) {
    this.hero.trait.used?.(this, k);
  }

  *specialSeq() {
    const w = this.moves;
    this.assist(this.look);
    const omega = yield* this.tapOrHold({
      kind: 'special',
      move: () => w.special(this),
      cost: this.cost(w.sk.omS[1]),
      time: w.sk.omS[2],
      fire: w.omSpecial(this),
      stance: (r) => {
        r.add('torso', 0.1, 0.5, 0);
        r.add('armR', -0.7);
        r.add('armL', -0.7);
      },
    });
    if (omega) return;
    this.used('special');
    if (input.held.special) input.pressed.special = 0.1;
  }

  *castSeq() {
    const h = this.hero;
    const me = this;
    const cool = (k) => {
      this.castCd = this.castMax = h.castCd * k * (1 - (this.st.castHaste || 0));
    };
    this.yaw = this.aim;
    this.pose = motionOf(this).cast;
    this.poseRate = 30;
    let k = 0;
    while (k < 0.1) {
      k += G.dt;
      yield;
    }
    const c = this.cost(h.sk.omC[1]);
    if (input.held.cast && this.lumen >= c) {
      if (
        yield* this.omega(
          'cast',
          c,
          h.sk.omC[2],
          (function* () {
            h.cast(me, true);
            me.used('cast');
            let q = 0;
            while (q < 0.2) {
              q += G.dt;
              yield;
            }
          })(),
        )
      ) {
        cool(1.25);
        return;
      }
    }
    h.cast(this, false);
    this.used('cast');
    cool(1);
    k = 0;
    while (k < 0.14) {
      k += G.dt;
      yield;
    }
  }

  assist(range) {
    if (!G.settings.aimAssist && !input.pad) return;
    const spread = input.touch ? SPREAD.touch : input.pad ? SPREAD.pad : SPREAD.mouse;
    const found = assisted(this, G.enemies, { range, spread, held: this.aimed });
    this.aimed = found && found.foe;
    if (found) this.aim = found.aim;
  }

  /** one thumb cannot walk one way and aim another: on touch a move stays on its foe wherever the hero walks */
  keepAim() {
    if (input.touch && this.act && hypot(input.aimX, input.aimY) <= 0.3) this.assist(this.look);
  }

  /** every hero leaves in their own way: D = { t, v, inv, cd, n charges, start, during, end } */
  dash() {
    const m = hypot(input.mx, input.my);
    const D = this.dashOf();
    let a = this.aim;
    if (m > 0.2) {
      const [wx, wz] = this.inputDir();
      a = angOf(wx, wz);
    }
    this.stop();
    this.dashA = a;
    this.yaw = a;
    this.dashT = D.t;
    this.inv = Math.max(this.inv, D.inv);
    this.dashN++;
    this.dashCd = D.cd * (this.aff?.chill ? 1.9 : 1);
    this.dashHot = 1.1;
    this.dashWin = D.t + (D.window || 0.06);
    audio.play('dash', { v: 0.6 });
    this.rig.squash(1.15);
    fx.punch(1.1);
    input.rumble(60, 0.15, 0.3);
    this.kx = this.kz = 0;
    this.pull = null;
    if (!D.blink) {
      fx.burst({
        n: 10,
        x: this.x,
        z: this.z,
        y: 0.3,
        ang: a + Math.PI,
        spread: 0.6,
        sp: 5,
        up: 2,
        c: C.gold,
        life: 0.4,
      });
    }
    fx.burst({
      n: 4,
      x: this.x,
      z: this.z,
      y: 0.2,
      sp: 2,
      up: 1,
      c: [0.2, 0.2, 0.25],
      kind: 2,
      size: 0.45,
      life: 0.5,
      a: 0.4,
    });
    D.start?.(this);
    for (const f of this.onDash) f(this);
  }

  inputDir() {
    const k = Math.SQRT1_2;
    const x = input.mx;
    const y = input.my;
    return [(x - y) * k, (-x - y) * k];
  }

  lethal() {
    if (this.wicks > 0) {
      this.wicks--;
      this.hp = Math.round(this.maxHp * 0.5);
      this.inv = 2.5;
      audio.play('nova');
      audio.play('boon', { v: 0.8 });
      fx.boom(this.x, this.z, 7, C.gold, 1.5);
      fx.wave(this.x, this.z, 11, C.gold, 0.8, 0.2, 1.5);
      G.slow = 0.2;
      G.slowT = 0.9;
      fx.climax(this.x, this.z, 1);
      hitCircle(this.x, this.z, 7, 80, 'nova', { heavy: true, kb: 16 });
      G.ui?.toast(tr('player.secondWick'), tr('player.theLanternCatchesAgain'));
      return;
    }
    this.hp = 0;
    this.dead = true;
    this.stop();
    stow(this);
    this.deadT = 0;
    audio.play('death');
    if (!G.net.on) music.set('fall');
    G.slow = 0.15;
    G.slowT = 1.2;
    fx.shake(1);
    fx.burst({ n: 40, x: this.x, z: this.z, y: 1, c: C.gold, sp: 6, up: 6, life: 1.6, grav: 2 });
    emit('playerDied');
  }

  update(dt) {
    const s = this.st;
    this.animT += dt;
    for (const k of [
      'inv',
      'dashCd',
      'dashHot',
      'castCd',
      'rage',
      'stillT',
      'locked',
      'hop',
      'slowT',
      'rushT',
      'zenT',
      'sure',
      'shroud',
      'ward',
      'unfall',
      'swift',
      'dashWin',
      'twirl',
    ]) {
      if (this[k] > 0) this[k] -= dt;
    }
    this.flash = Math.max(0, this.flash - dt * 6);
    this.aspd = this.aspd0 * (1 + this.haste + (this.swift > 0 ? 0.25 : 0));
    G.foeTime = this.stillT > 0 ? 0.15 : 1;
    if (!this.dead) tickAff(dt);
    if (this.zenT > 0) {
      this.lumen = this.maxLumen;
      fx.rune(this.x, this.z, 1.5, C.gold, 0.7, 1, 3);
    }
    if (this.dead) {
      this.deadT += dt;
      this.pose = null;
      this.moveAmt = 0;
      this.syncRig(dt);
      return;
    }
    this.charges = refilled(this.charges, this.chargesOf(), dt);
    const { left } = this.calls;
    this.calls = refilled(this.calls, this.callsOf(), dt);
    if (this.calls.left > left) showCallBack(this);
    if (this.captor) struggle(this, dt);
    // aim
    if (input.pad) {
      if (hypot(input.aimX, input.aimY) > 0.3) {
        const k = Math.SQRT1_2;
        this.aim = angOf((input.aimX - input.aimY) * k, (-input.aimX - input.aimY) * k);
      } else if (hypot(input.mx, input.my) > 0.3) {
        const d = this.inputDir();
        this.aim = angOf(d[0], d[1]);
      }
      this.keepAim();
    } else {
      const m = R.pickGround(input.sx, input.sy, 0.9);
      const dx = m.x - this.x;
      const dz = m.z - this.z;
      if (hypot(dx, dz) > 0.35) this.aim = angOf(dx, dz);
    }
    const canAct = this.locked <= 0 && !G.cutscene && !G.paused;
    const fight = G.mode === 'run' || G.hubFight;
    const hush = !!this.aff.hush;
    let mv = canAct ? bend(this, this.inputDir()) : [0, 0];
    const ml = hypot(mv[0], mv[1]);
    if (canAct) {
      if (this.dashCd <= 0) this.dashN = 0;
      if (input.take('swap')) swap(this);
      if (
        input.pressed.dash > 0 &&
        this.dashT <= 0 &&
        this.dashN < this.dashOf().n + s.dashes &&
        (this.dashN === 0 || this.dashCd < this.dashOf().cd * 0.7) &&
        this.actKind !== 'nova'
      ) {
        input.take('dash');
        this.dash();
      }
      if (!this.act && this.dashT <= 0.04 && fight) {
        if (hush && (input.pressed.nova > 0 || input.pressed.cast > 0)) {
          input.take('nova');
          input.take('cast');
          audio.play('uiNo', { v: 0.6 });
          fx.number(this.x, 2.5, this.z, 0, C.gold, 0.8, tr('player.hushed'));
        }
        if (!hush && this.nova >= 100 && input.take('nova')) {
          this.nova = 0;
          if (s.zenith) this.zenT = s.zenith;
          this.inv = Math.max(this.inv, 0.6);
          this.start(this.novaDef.run(this), 'nova', LOOK.nova);
          this.yaw = this.aim;
          this.pose = motionOf(this).nova;
          G.ui?.novaFlash(this.novaDef.name);
        } else if (useSpare(this)) {
          this.dashWin = 0;
        } else if (input.take('attack')) {
          if (this.dashWin > 0) {
            const me = this;
            this.start(
              (function* () {
                me.yaw = me.aim;
                me.assist(me.look);
                me.yaw = me.aim;
                me.poseRate = 44;
                yield* me.moves.dashAttack(me);
                if (input.held.attack) input.pressed.attack = 0.1;
              })(),
              'attack',
              LOOK.dashAttack,
            );
            this.dashWin = 0;
          } else {
            this.start(this.attackSeq(), 'attack', this.moves.range + 1.6);
          }
        } else if (this.charges.left > 0 && input.take('special')) {
          this.charges = spent(this.charges, this.chargesOf());
          this.start(this.specialSeq(), 'special', LOOK.special);
        } else if (this.castCd <= 0 && input.take('cast')) {
          this.start(this.castSeq(), 'cast', LOOK.cast);
        }
      }
    }
    if (this.act) {
      const r = this.act.next();
      if (r.done) this.stop();
    }
    tickSpare(this, dt);
    if (this.comboT > 0) {
      if (!this.act) this.comboT -= dt;
    } else {
      this.combo = 0;
    }
    // movement
    const sprintOk = input.held.dash && ml > 0.2 && !this.act && this.dashT <= 0;
    this.sprint = sprintOk;
    let sp =
      this.hero.base.speed *
      (drawn(this)?.speed || 1) *
      (1 + s.speed) *
      (this.sprint ? 1.42 : 1) *
      (this.slowT > 0 ? 0.55 : 1) *
      (this.rushT > 0 ? 1.25 : 1);
    if (this.act) sp *= this.charge ? 0.42 : this.free || 0.12;
    if (this.dashT > 0) {
      const D = this.dashOf();
      this.dashT -= dt;
      const v = D.v * (1 + s.speed * 0.5);
      D.during?.(this, dt);
      for (const f of this.onDashing) f(this, dt);
      this.vx = Math.sin(this.dashA) * v;
      this.vz = Math.cos(this.dashA) * v;
      if (!D.blink && rnd() < 0.9) {
        fx.burst({
          n: 1,
          x: this.x,
          z: this.z,
          y: rand(0.4, 1.5),
          c: this.slotCol.dash || C.gold,
          sp: 0.3,
          up: 0.2,
          grav: 0,
          kind: 0,
          size: 0.38,
          life: 0.28,
          a: 0.55,
        });
      }
      if (this.dashT <= 0) {
        this.vx *= 0.25;
        this.vz *= 0.25;
        D.end?.(this);
      }
    } else {
      this.vx = damp(this.vx, mv[0] * sp, 16, dt);
      this.vz = damp(this.vz, mv[1] * sp, 16, dt);
    }
    if (this.pull) {
      const q = this.pull;
      q.t -= dt;
      const a = angOf(q.e.x - this.x, q.e.z - this.z);
      this.kx = Math.sin(a) * q.v;
      this.kz = Math.cos(a) * q.v;
      if (q.t <= 0 || hypot(q.e.x - this.x, q.e.z - this.z) < 1.8) this.pull = null;
    }
    const px = this.x;
    const pz = this.z;
    this.x += (this.vx + this.kx) * dt;
    this.z += (this.vz + this.kz) * dt;
    const kf = Math.exp(-9 * dt);
    this.kx *= kf;
    this.kz *= kf;
    const A = G.arena;
    A.collide(this, this.r);
    for (const e of G.enemies) {
      if (!e.dead && !e.ghost && this.dashT <= 0 && this.inv < 0.3 && e !== this.captor) {
        const dx = this.x - e.x;
        const dz = this.z - e.z;
        const d = hypot(dx, dz);
        const m = this.r + e.r * 0.85;
        if (d < m && d > 0.01) {
          this.x += (dx / d) * (m - d) * 0.6;
          this.z += (dz / d) * (m - d) * 0.6;
        }
      }
    }
    A.collide(this, this.r);
    const drop = A.settle(this, dt);
    if (drop > 0.9) {
      this.rig.squash(0.8);
      audio.play('step', { v: 0.9, p: 0.7 });
      fx.burst({
        n: 8,
        x: this.x,
        z: this.z,
        y: 0.1,
        sp: 3.5,
        up: 1,
        c: [0.2, 0.18, 0.2],
        kind: 2,
        size: 0.4,
        life: 0.45,
        a: 0.4,
      });
    }
    this.speedNow = damp(this.speedNow, hypot(this.x - px, this.z - pz) / Math.max(dt, 1e-3), 10, dt);
    this.moveAmt = damp(
      this.moveAmt,
      this.dashT > 0 ? 1 : clamp(hypot(this.vx, this.vz) / (this.hero.base.speed * 0.87), 0, 1),
      14,
      dt,
    );
    if (!this.act && this.dashT <= 0 && ml > 0.1) {
      this.yaw += clamp(angDiff(this.yaw, angOf(mv[0], mv[1])), -18 * dt, 18 * dt);
    }
    if (this.emote) updateEmote(this, dt, ml > 0.1);
    if (this.moveAmt > 0.5 && this.dashT <= 0) {
      this.step -= dt * (this.sprint ? 1.35 : 1);
      if (this.step <= 0) {
        const F = motionOf(this).step || { t: 0.27, v: 0.5, p: 1 };
        this.step = F.t;
        if (F.v) audio.play(F.snd || 'step', { v: F.v, p: F.p });
        if (this.sprint) {
          fx.burst({
            n: 2,
            x: this.x,
            z: this.z,
            y: 0.1,
            sp: 1.5,
            up: 1,
            c: [0.15, 0.15, 0.18],
            kind: 2,
            size: 0.3,
            life: 0.4,
            a: 0.35,
          });
        }
      }
    }
    this.gainLumen(dt * (this.hero.base.regen + s.lumRegen) * (this.act ? 0.4 : 1));
    for (const f of this.onTick) f(this, dt);
    if (this.lantern && !this.lantern.hk && this.onCastTick.length) {
      const z = this.lantern;
      const t = z.tick;
      z.hk = 1;
      z.tick = (q) => {
        t(q);
        for (const f of this.onCastTick) f(q);
      };
    }
    this.syncRig(dt);
  }

  syncRig(dt) {
    const r = this.rig;
    posePlayer(r, this, dt);
    r.scale = this.hero.size;
    this.y = this.hop > 0 ? Math.sin((this.hop / 0.28) * Math.PI) * 0.9 : 0;
    this.y += this.lift + this.leap + (this.float || 0);
    r.x = this.x;
    r.y = this.y;
    r.base = this.vy || 0;
    r.z = this.z;
    r.yaw = this.yaw + this.spin + (this.twirl > 0 ? (this.twirl / 0.26) * TAU : 0);
    r.u.uDiss.value = this.dashOf().blink && this.dashT > 0 ? 0.85 : this.veil;
    r.u.uGlow.value = 1 + (this.sure > 0 || this.hot > 0 ? 0.9 + Math.sin(G.time * 18) * 0.3 : 0);
    r.u.uFlash.value = Math.max(this.flash, this.inv > 0.4 && !this.dead && Math.sin(G.real * 40) > 0.3 ? 0.35 : 0);
    r.u.uFlashCol.value.setRGB(...(this.flash > 0.1 ? C.enemy : C.white));
    if (!r.visible) return; // a scene is on, with somebody standing in
    r.update(dt);
    U.uHero.value.set(this.x, 1 + r.base, this.z);
    const f = 0.9 + 0.1 * Math.sin(G.time * 9) * Math.sin(G.time * 5.3);
    r.at('lamp', v3, 0, -0.2, 0);
    fx.glow(v3.x, v3.y - fx.H(v3.x, v3.z), v3.z, 0.5 * f, C.gold, 0.9);
    fx.ambient(this.x, this.z, 3.6 * f, C.gold, 0.2);
    fx.lamp(
      this.x,
      1.9,
      this.z,
      C.gold,
      G.dark > 0.3 ? 9 : 6.5,
      (this.dead ? Math.max(0, 1 - this.deadT) : 1) * (G.dark > 0.3 ? 1.5 : 0.75) * f,
    );
    if (this.barrier > 0) fx.ring(this.x, this.z, 1, C.frost, 0.8, 0.12);
    if (this.rage > 0) fx.rune(this.x, this.z, 1.3, C.frost, 0.6, 1, 2);
    if (this.sure > 0) fx.rune(this.x, this.z, 1.2, this.col, 0.8, 1, 5);
    if (this.unfall > 0) fx.ring(this.x, this.z, 1.3, C.enemy2, 0.9, 0.2);
    if (!G.cutscene && !this.dead && G.mode !== 'title') fx.mark(this.x, this.z, 1.5, this.aim, MARK, 0.72);
  }
}
