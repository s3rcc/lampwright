import { pfx } from '../render/pixelfx.js';
import { G, later, every } from '../core/state.js';
import { store } from '../core/save.js';
import { input } from '../core/input.js';
import { audio, music } from '../core/audio.js';
import { fx } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { Arena } from '../world/arena.js';
import { REALMS } from '../world/realms.js';
import { THEMES } from '../world/themes.js';
import { PROPS } from '../models/props.js';
import { FOES } from '../models/foes.js';
import { Rig } from '../render/rig.js';
import '../models/foes2.js';
import { Player } from './player.js';
import { mine } from './heroes.js';
import { STARS, offers, gainBoon, BOONS } from './boons.js';
import { CARDS, RELICS, heat } from './meta.js';
import { C, clearCombat, heal } from './combat.js';
import { DEF, spawnFoe, clearFoes, updateFoes } from './foekit.js';
import './foes.js';
import './foes2.js';
import { plan, diff, DIFF, OMEN } from './rules.js';
import { party } from './party.js';
import { tickSet, clearSet, dropGold } from './setpieces.js';
import { tickGrowth, spend, grade, check, buySpark } from './growth.js';
import { cure } from './afflict.js';
import { summonBoss, BOSSES, MINIS, CALLS, bossInfo, parts } from './bosses.js';
import { playIntro, tickIntro, skipIntro } from './bosses/intro.js';
import { v3 } from './foekit.js';
import { sign, emblem } from '../ui/icons.js';
import { enterHub } from './hub.js';
import { ENTER, checkpoint, found, forget, revive, settle } from './checkpoint.js';
import { floorDown, over } from './rush.js';
import { thanked } from './quests.js';
import { addFolk, clearFolk, tickFolk, react, speak, lineOf, meet } from './folk.js';
import { rgb, rand, irand, pick, chance, shuffle, weighted, hypot, angOf, TAU } from '../core/utils.js';

export const ORDER = ['wood', 'brass', 'abyss'];
export const ROOMS = 8;

export const REWARD = {
  boon: { name: 'Kindling', icon: 'passive', c: 0xffe0a0, d: 'A gift from a fallen star' },
  temper: { name: 'Technique', icon: 'temper', c: 0xff9a5a, d: 'Teach your weapon something new' },
  dust: { name: 'Stardust', icon: 'dust', c: 0xd8b0ff, d: 'Raise a Kindling by one level' },
  heart: { name: 'Heartwick', icon: 'heart', c: 0xff5a6a, d: '+25 max life' },
  vial: { name: 'Lumen Vial', icon: 'vial', c: 0x7fd4ff, d: '+20 max Lumen' },
  gold: { name: 'Glints', icon: 'gold', c: 0xffd060, d: 'Coin for the ferry stall' },
  ash: { name: 'Ash', icon: 'ash', c: 0xc8b8d8, d: 'Kept after death' },
  shard: { name: 'Starshard', icon: 'shard', c: 0x8affe0, d: 'Kept after death' },
};

export const starOf = (r) => STARS[r.star];
export const colOf = (r) => rgb(r.kind === 'boon' ? starOf(r).hex : REWARD[r.kind].c);
export const markOf = (r) => (r.kind === 'boon' ? r.star : REWARD[r.kind].icon);
export const nameOf = (r) => (r.kind === 'boon' ? `Kindling of ${starOf(r).name}` : REWARD[r.kind].name);

// ------------------------------------------------------------ shared scene helpers
export function setArena(opt) {
  G.arena?.dispose();
  clearCombat();
  clearFoes();
  clearFolk();
  clearSet();
  fx.clear();
  pfx.clear();
  every.length = 0;
  G.interactables.length = 0;
  G.interact = null;
  G.bosses = null;
  G.cutscene = 0;
  G.camTarget = G.cine = G.shot = null;
  G.dark = G.darkT = 0;
  G.foeTime = 1;
  G.arena = new Arena(opt);
  return G.arena;
}

/** entrance on the camera side, facing the back wall */
const entrance = (a) => a.entry;

export function place(p, x, z) {
  p.x = x;
  p.z = z;
  p.gy = p.vy = fx.H(x, z);
  p.fv = 0;
  p.vx = p.vz = p.kx = p.kz = 0;
  p.stop();
  p.lantern = p.riteZ = p.wreckZ = p.orbitZ = null;
  p.lift = 0;
  p.dashT = 0;
  p.pull = null;
  p.aim = p.yaw = Math.PI * 1.25;
  R.camera(0.016, true);
}

/** iris out, swap the scene, iris in */
export function transition(f) {
  if (G.swap?.f) return;
  G.swap = { t: 0, f };
  R.fadeT = 1;
  R.fadeRate = 3.4;
  audio.play('door', { v: 0.7 });
}

export function tickSwap(dt) {
  const s = G.swap;
  if (!s) return;
  s.t += dt;
  if (s.f && s.t > 0.36) {
    const f = s.f;
    s.f = null;
    f();
    R.fade = 1;
  } else if (!s.f && s.t > 0.42) {
    R.fadeT = 0;
    R.fadeRate = 2.2;
    G.swap = null;
  }
}

export const addGold = (v) => {
  v = Math.round(v * (1 + G.player.st.gold));
  G.run.gold += v;
  G.runStats.gold += v;
  const p = G.player;
  fx.number(p.x, 2.4, p.z, 0, C.gold, 0.9, '+' + v);
  audio.play('coin', { v: 0.6 });
};

export const addAsh = (v) => {
  v = Math.round(v * (1 + heat(G.save.vows) * 0.1) * diff().ash);
  G.save.ash += v;
  G.runStats.ash += v;
  found('ash', v);
  store();
};

export const addShard = (v) => {
  G.save.shards += v;
  G.runStats.shards += v;
  found('shards', v);
  store();
};

// ------------------------------------------------------------ run lifecycle
/** a fresh hero with nothing but their own weapon and what the house has taught them */
export function newRun(level) {
  if (DIFF[level]) G.save.difficulty = level;
  const s = G.save;
  const v = s.vows;
  s.runs++;
  forget();
  store();
  G.mode = 'run';
  G.hubFight = false;
  const old = G.player;
  old?.rig.free();
  const p = (G.player = new Player(s.hero));
  mine(s.hero).runs++;
  p.wicks = p.baseWicks = s.equipped.includes('wick') ? 1 : 0;
  G.runStats = {
    dmg: 0,
    kills: 0,
    taken: 0,
    gold: 0,
    ash: 0,
    shards: 0,
    time: 0,
    rooms: 0,
    lvl: 1,
    streak: 0,
    multi: 0,
    flawless: 0,
  };
  G.run = {
    diff: DIFF[s.difficulty] ? s.difficulty : 'med',
    lvl: 1,
    xp: 0,
    owed: [], // levels whose choice is still to be made
    due: null, // the gift this place owes, until it stands on its dais
    taking: null, // the gift being chosen from right now
    carry: [], // gifts left behind when the others went on; they are opened after the next fight
    streak: 0,
    streakT: 0,
    realm: 0,
    room: 0,
    gold: s.equipped.reduce((a, c) => a + (CARDS[c].gold || 0), 0) + (thanked('wherry') ? 60 : 0),
    hpScale: 1,
    foeDmg: 1,
    haste: (v.haste || 0) * 0.12,
    dmgScale: 0,
    healScale: 1 - (v.thirst || 0) * 0.25,
    roomHurt: false,
    rerolls: p.st.rerolls,
    vowBoss: !!v.boss,
    tempers: 0,
    used: [],
    themes: ORDER.map((k) => {
      const l = shuffle(Object.keys(THEMES[k]));
      if (l[1] === s.lastHall?.[k]) [l[1], l[2]] = [l[2], l[1]];
      return l;
    }),
    first: s.relic && RELICS[s.relic]?.star,
  };
  if (p.st.fullStart) p.lumen = p.maxLumen;
  return G.run;
}

export function startRun(level) {
  if (!G.net.start('run', level)) return;
  newRun(level);
  transition(() =>
    enterRoom({ type: 'combat', reward: { kind: 'boon', star: G.run.first || pick(Object.keys(STARS)) } }),
  );
}

export function enterRoom(d) {
  checkpoint('room', d);
  const r = G.run;
  const s = G.save;
  const v = s.vows;
  const p = G.player;
  if (d.type === 'realm') {
    r.realm++;
    r.room = 1;
    G.track('realm', { id: ORDER[r.realm] });
  } else {
    r.room++;
  }
  const realm = ORDER[r.realm];
  const L = REALMS[realm];
  const n = r.room;
  const next = n === ROOMS ? 1 : n === 3 ? 2 : n === 6 || n === 7 ? 1 : 2 + (chance(0.55) ? 1 : 0);
  r.type = n === ROOMS ? 'boss' : d.type === 'realm' ? 'combat' : d.type;
  r.reward = d.reward;
  r.depth = r.realm * ROOMS + n;
  r.roomHurt = false;
  r.wm = 0;
  r.fightT = 0;
  r.omen = d.omen || null;
  r.omenD = OMEN[d.omen] || null;
  const D = diff();
  const om = r.omenD;
  r.haste = (v.haste || 0) * 0.12 + D.haste + (om?.haste || 0);
  if (om?.bonus && d.reward) d.reward.bonus = (d.reward.bonus || 0) + om.bonus;
  r.cleared = false;
  r.hpScale = [1, 1.75, 2.75][r.realm] * (1 + n * 0.055) * (1 + (v.life || 0) * 0.15) * D.hp;
  r.foeDmg = [1, 1.35, 1.7][r.realm] * (1 + (v.pain || 0) * 0.2) * D.dmg * (om?.dmg || 1);
  s.bestDepth = Math.max(s.bestDepth, r.depth);
  const boss = r.type === 'boss';
  const quiet = r.type === 'shop' || r.type === 'event';
  const theme = r.themes[r.realm][n > 4 ? 1 : 0];
  const a = setArena({
    realm,
    theme,
    kind: boss ? 'boss' : quiet ? 'quiet' : r.type === 'mini' ? 'mini' : 'combat',
    seed: irand(1, 1e9),
    doors: next,
    level: r.depth,
    not: r.pat,
    pattern: d.pattern,
  });
  r.pat = a.pattern;
  const e = entrance(a);
  place(p, e.x, e.z);
  cure();
  p.arrive();
  mine(p.hid).best = Math.max(mine(p.hid).best, r.depth);
  music.set(L.song);
  music.target = quiet ? 0.15 : 0.35;
  audio.duckTo(1);
  G.maxAtk = Math.max(2, 3 + r.realm + D.atk) + party().atk;
  r.wave = 0;
  r.waves = quiet ? 0 : 1;
  r.t = 0;
  r.pend = 0;
  r.state = 'enter';
  r.next = null;
  G.runStats.rooms++;
  const T = THEMES[realm][theme];
  if (n === 1) {
    G.ui.realmCard(L.name, `${T.name}: ${T.sub || L.sub}`);
  } else if (n === 5) {
    G.ui.realmCard(T.name, T.sub);
  } else {
    G.ui.roomTag(
      boss
        ? ''
        : om
          ? `Omen: ${om.name}`
          : r.type === 'mini'
            ? 'Something large is breathing'
            : r.type === 'elite'
              ? 'Crowned foes'
              : '',
    );
  }
  buildDoors();
  if (boss) a.doorsVisible(false);
  store();
  if (r.type === 'combat' || r.type === 'elite') {
    planWaves();
  } else if (r.type === 'shop') {
    buildShop();
  } else if (r.type === 'event') {
    buildEvent();
  }
  if (!quiet) {
    warmFoes(
      boss
        ? [...parts(BOSSES[theme]), ...(CALLS[BOSSES[theme]] || [])]
        : r.type === 'mini'
          ? [MINIS[realm]]
          : r.plan.flat().map((q) => q.id),
    );
  }
}

/** build and upload the models this chamber will need while the iris is still shut, so no wave starts with a hitch */
export function warmFoes(ids) {
  const p = G.player;
  const l = [...new Set(ids)].map((id) => {
    const d = DEF[id];
    const k = d?.model || id;
    if (!FOES[k]) return null;
    const q = Rig.get(k, FOES[k]);
    q.x = p.x;
    q.z = p.z;
    q.base = p.gy || 0;
    q.update(0.001);
    return q;
  });
  later(0.06, () => {
    for (const q of l) q?.free();
  });
}

function planWaves() {
  const r = G.run;
  r.plan = plan({
    realm: ORDER[r.realm],
    theme: G.arena.opt.theme,
    room: r.room,
    depth: r.depth,
    type: r.type,
    vows: G.save.vows,
    diff: r.diff,
    heads: G.net.heads,
    omen: r.omenD,
  });
  r.waves = r.plan.length;
}

const PERCH = [
  'bombard',
  'scalder',
  'sootpriest',
  'priest',
  'harpooner',
  'frostlancer',
  'eelcaster',
  'moth',
  'mireling',
];

function spawnWave() {
  const r = G.run;
  const g = r.plan[r.wave++];
  g.forEach((o, i) => {
    r.pend++;
    later(i * 0.09, () => {
      r.pend--;
      const q = G.arena.randomPoint(1.1, G.player, 4.5);
      const h = PERCH.includes(o.id) && chance(0.6) ? G.arena.randomPoint(1, G.player, 5, 'high') : q;
      spawnFoe(o.id, h.x, h.z, { elite: o.elite });
    });
  });
}

export function updateRun(dt) {
  const r = G.run;
  const p = G.player;
  if (!r) return;
  if ((!p.dead || G.net.on) && r.state !== 'won') G.runStats.time += dt;
  r.t += dt;
  if (r.state === 'fight' && !G.cutscene) r.fightT += dt;
  tickGrowth(dt);
  if (G.net.guest) {
    // the host's room decides what happens; a quiet room has nothing to decide
    if (
      r.state === 'enter' &&
      r.t > 0.75 &&
      !G.swap &&
      (r.type === 'shop' || r.type === 'event' || r.type === 'rest')
    ) {
      r.state = 'quiet';
      openDoors();
    }
    G.dark += ((G.darkT || 0) - G.dark) * Math.min(1, dt * 1.5);
    return;
  }
  if (r.state === 'enter' && r.t > 0.75 && !G.swap && G.net.ready()) {
    if (r.type === 'combat' || r.type === 'elite') {
      r.state = 'fight';
      music.target = r.type === 'elite' || r.waves < 2 ? 1 : 0.8;
      audio.play('battle', { v: 0.8 });
      spawnWave();
      if (G.save.runs === 1 && r.depth === 1) G.ui.hint('intro');
    } else if (r.type === 'mini') {
      r.state = 'fight';
      music.target = 1;
      const f = spawnFoe(MINIS[ORDER[r.realm]], 0, -2);
      G.bosses = [f];
      G.ui.bossCard(f.def.name, 'Guardian of the way');
      audio.play('roar', { v: 0.7 });
    } else if (r.type === 'boss') {
      bossIntro();
    } else {
      r.state = 'quiet';
      openDoors();
    }
  }
  if (r.state === 'fight' && r.t > 0.9) {
    const live = G.enemies.reduce((a, e) => a + (e.dead ? 0 : 1), 0);
    if (r.type === 'mini' && G.bosses[0].dead && live) {
      for (const e of G.enemies) {
        if (!e.dead && e.minion) {
          e.hp = 0;
          e.dead = true;
          e.deadT = 0;
        }
      }
    }
    if (r.type === 'boss') {
      if (G.bosses.every((b) => b.dead)) bossDown();
    } else if (r.type !== 'mini' && r.wave < r.waves && !r.pend && live <= (r.wave ? 1 : 0)) {
      spawnWave();
      audio.play('wave', { v: 0.75 });
      if (r.wave >= r.waves) music.target = 1;
    } else if (!live && !r.pend && r.wave >= (r.type === 'mini' ? 0 : r.waves)) {
      clearRoom();
    }
  }
  G.dark += ((G.darkT || 0) - G.dark) * Math.min(1, dt * 1.5);
}

export function clearRoom() {
  const r = G.run;
  const p = G.player;
  r.state = 'clear';
  r.cleared = true;
  for (const q of G.proj) if (q.own) q.life = 0;
  G.haz.length = 0;
  G.zones = G.zones.filter((z) => !z.own);
  G.slow = 0.3;
  G.slowT = 0.45;
  audio.play('clear', { v: 0.7 });
  music.target = 0.25;
  G.bosses = null;
  p.nova = Math.min(100, p.nova + 4);
  if (p.st.roomHeal) heal(p.st.roomHeal);
  addAsh(1 + r.realm);
  cure();
  grade();
  if (r.type === 'mini') {
    addShard(1);
    addAsh(8 + r.realm * 4);
  }
  const q = (r.due = r.reward);
  later(r.owed.length || r.carry.length ? 1 : 0.65, () =>
    spend(() => {
      const c = safeSpot();
      pedestal(c.x, c.z, q, () => {
        openDoors();
      });
    }),
  );
}

/** somewhere open, near the middle of the room but close to the hero */
const safeSpot = () => {
  const a = G.arena;
  const p = G.player;
  let b = null;
  let bs = 1e9;
  for (const k of a.cells) {
    const x = a.X(k);
    const z = a.Z(k);
    const d = hypot(x - p.x, z - p.z);
    const s = hypot(x - a.cx, z - a.cz) * 0.6 + d;
    if (d > 2.4 && s < bs && a.free(x, z, 1.7) && !a.vents.some((v) => hypot(v.x - x, v.z - z) < 2.6)) {
      bs = s;
      b = { x, z };
    }
  }
  return b || a.randomPoint(1.2);
};

// ------------------------------------------------------------ rewards
export function pedestal(x, z, rw, then, o = {}) {
  if (G.run.due === rw) G.run.due = null;
  const c = colOf(rw);
  const ic = markOf(rw);
  G.arena.prop('dais', x, z);
  audio.play('boon', { v: 0.45 });
  if (rw.kind === 'boon') G.ui.near(starOf(rw).id);
  fx.wave(x, z, 3, c, 0.6);
  fx.light(x, 1.5, z, c, 8, 0.5, 4);
  const it = {
    x,
    z,
    r: 2.2,
    label: nameOf(rw),
    sub: rw.kind === 'boon' ? starOf(rw).title : REWARD[rw.kind].d,
    c,
    born: G.time,
    mark: ic,
    own: 1,
    gift: rw,
    set: o.set, // gifts of one set: only one of them may be taken
  };
  it.draw = () => {
    const k = Math.min(1, (G.time - it.born) * 2.5);
    const y = 1.65 + Math.sin(G.time * 2.2) * 0.12;
    const near = G.interact === it;
    fx.rune(x, z, 2.1 * k, c, near ? 1.1 : 0.8, 1, 0.7);
    fx.pool(x, z, 3.6, c, 0.5);
    fx.beam(x, 0.3, z, x, 6 * k, z, 0.8, c, 0.1);
    fx.glow(x, y, z, 1.4 * k, c, 0.4);
    emblem(x, y, z, (near ? 1.0 : 0.86) * k, ic, c);
    fx.lamp(x, 1.8, z, c, 7, 1.5);
    if (chance(0.25)) fx.mote(x + rand(-0.8, 0.8), 0.2, z + rand(-0.8, 0.8), c, 0.06, 1.2, 1.6);
  };
  it.act = () => {
    drop(it);
    fx.burst({ n: 22, x, z, y: 1.3, c, sp: 6, up: 5, life: 0.7 });
    fx.wave(x, z, 2.6, c, 0.35);
    fx.shake(0.15);
    give(
      rw,
      () => {
        G.player.recalc();
        then?.();
      },
      o,
    );
  };
  G.interactables.push(it);
  return it;
}

/** growth.js opens gifts too, and cannot import this file */
G.give = (rw, then) => give(rw, then);

export const drop = (it) => {
  const i = G.interactables.indexOf(it);
  if (i >= 0) G.interactables.splice(i, 1);
  if (G.interact === it) G.interact = null;
};

/** whatever is still waiting to be taken here goes along to the next place. May be asked twice: nothing counts double */
export function keepGifts() {
  const r = G.run;
  if (!r) return;
  const sets = new Set();
  const left = [r.taking, r.due];
  for (const it of G.interactables) {
    if (it.gift && !sets.has(it.set)) left.push(it.gift);
    if (it.set) sets.add(it.set);
    it.gift = null;
  }
  r.carry.push(...left.filter(Boolean));
  r.taking = r.due = null;
}

export function give(rw, done, o = {}) {
  const p = G.player;
  const r = G.run;
  r.taking = rw;
  const then = () => {
    r.taking = null;
    done();
  };
  if (rw.bonus && rw.kind !== 'boon') dropGold(p.x, p.z, 60);
  switch (rw.kind) {
    case 'boon': {
      const s = rw.star;
      G.track('star', { id: s });
      const bonus = (rw.bonus || 0) + (o.bonus || 0);
      const n = 3 - (G.save.vows.choice ? 1 : 0);
      let l = offers(s, n, bonus);
      if (!l.length) {
        heal(20);
        then();
        break;
      }
      flare(l);
      audio.play('boon');
      G.ui.boons(
        s,
        l,
        (b) => {
          gainBoon(b);
          fx.px('spark', p.x, 0.1, p.z, STARS[s].col, 0.05, undefined, p);
          fx.wave(p.x, p.z, 4, STARS[s].col, 0.5);
          fx.boom(p.x, p.z, 1.2, STARS[s].col, 0.3);
          then();
        },
        () => (r.rerolls > 0 ? (r.rerolls--, flare(offers(s, n, bonus))) : null),
      );
      break;
    }
    case 'temper': {
      const l = p.hero.techs.filter((t) => !p.tmp.has(t.id));
      if (!l.length) {
        addGold(100);
        then();
        break;
      }
      audio.play('temper');
      G.ui.temper(p.hero, shuffle(l.slice()).slice(0, 3), (t) => {
        p.tmp.add(t.id);
        r.tempers++;
        G.track('temper');
        p.recalc();
        audio.play('block', { v: 0.7 });
        then();
      });
      break;
    }
    case 'dust': {
      const l = p.boons.filter((b) => !BOONS[b.id].leg && !BOONS[b.id].duo);
      if (!l.length) {
        addGold(60);
        then();
        break;
      }
      G.ui.dust(shuffle(l.slice()).slice(0, 3), (b) => {
        b.lvl++;
        p.recalc();
        audio.play('boon', { v: 0.7, p: 1.2 });
        then();
      });
      break;
    }
    case 'heart':
      p.bonusHp += 25;
      p.recalc();
      audio.play('heal');
      fx.number(p.x, 2.5, p.z, 0, C.heal, 1.1, '+25');
      G.ui.toast('Heartwick', 'Max life rises by 25.');
      then();
      break;
    case 'vial':
      p.bonusLumen += 20;
      p.recalc();
      audio.play('heal', { p: 1.3 });
      G.ui.toast('Lumen Vial', 'Max Lumen rises by 20.');
      then();
      break;
    case 'gold':
      addGold(rw.v || irand(70, 95) + r.realm * 15);
      then();
      break;
    case 'ash': {
      const v = irand(14, 20) + r.realm * 6;
      addAsh(v);
      audio.play('pickup');
      G.ui.toast('Ash', `+${v}. It stays with you after death.`);
      then();
      break;
    }
    case 'shard':
      addShard(1);
      audio.play('pickup', { p: 1.3 });
      G.ui.toast('Starshard', '+1. It stays with you after death.');
      then();
      break;
  }
}

/** now and then a star is generous: a card burns up one rarity as it is shown */
const flare = (l) => {
  for (const b of l) {
    if (b.rar < 3 && !BOONS[b.id].duo && !BOONS[b.id].leg && chance(0.09)) {
      b.flare = b.rar;
      b.rar++;
      break;
    }
  }
  return l;
};

function rollReward(taken) {
  const r = G.run;
  const p = G.player;
  const w = {
    boon: 5,
    temper: r.tempers < 3 && r.room > 0 ? 1.5 : 0,
    dust: p.boons.length > 1 ? 1.5 : 0,
    heart: 1.3,
    vial: 1,
    gold: 1.4,
    ash: 0.9,
    shard: 0.45,
  };
  const k = weighted(
    Object.keys(w).filter((q) => w[q] && (q === 'boon' || !taken.some((t) => t.kind === q))),
    (q) => w[q],
  );
  if (k !== 'boon') return { kind: k };
  const own = [...new Set(p.boons.map((b) => BOONS[b.id].star))];
  const pool = Object.keys(STARS).filter((s) => !taken.some((t) => t.star === s));
  return {
    kind: 'boon',
    star: weighted(pool, (s) => (own.includes(s) ? (own.length > 3 ? 4 : 2) : own.length > 3 ? 0.7 : 1.4)),
  };
}

// ------------------------------------------------------------ doors
function buildDoors() {
  const r = G.run;
  const D = G.arena.doors;
  const n = r.room;
  r.doors = [];
  const taken = [];
  D.forEach((d, i) => {
    let t;
    if (n === ROOMS) {
      t =
        r.realm < 2
          ? {
              type: 'realm',
              reward: { kind: 'boon', star: pick(Object.keys(STARS)) },
              icon: 'gate',
              c: 0xffd060,
              label: REALMS[ORDER[r.realm + 1]].name,
            }
          : null;
    } else if (n === ROOMS - 1) {
      t = {
        type: 'boss',
        reward: { kind: 'boon' },
        icon: 'skull',
        c: 0xff3a50,
        label: G.save.met[bossOf(r)] ? bossInfo(bossOf(r)).name : 'A great shape, waiting',
      };
    } else if (n === ROOMS - 2) {
      t = { type: 'shop', reward: null, icon: 'shop', c: 0x8affc0, label: 'The Ferry Stall' };
    } else if (n === 3) {
      t =
        i % 2
          ? { type: 'event', reward: null, icon: 'event', c: 0xc8b0ff, label: 'A Wanderer' }
          : {
              type: 'mini',
              reward: { ...rollReward([{ kind: 'gold' }, { kind: 'ash' }, { kind: 'vial' }]), bonus: 0.3 },
              label: 'Guardian',
            };
    } else {
      const rw = i === 0 && n % 2 ? { kind: 'boon', star: null } : rollReward(taken);
      if (rw.kind === 'boon' && !rw.star) Object.assign(rw, { star: rollBoonStar(taken) });
      taken.push(rw);
      const el = n >= 4 && chance(0.4 * (1 + (G.save.vows.elite || 0) * 0.3));
      if (el) rw.bonus = 0.25;
      t = { type: el ? 'elite' : 'combat', reward: rw };
      if (r.depth > 1 && !taken.om && chance(0.5)) {
        taken.om = 1;
        t.omen = pick(
          Object.keys(OMEN).filter(
            (k) => k !== r.lastOmen && !(el && k === 'hunt') && !(OMEN[k].bonus && rw.kind !== 'boon'),
          ),
        );
        r.lastOmen = t.omen;
      }
    }
    if (!t) return;
    r.doors.push({ d, t, open: false });
  });
}

export const rollBoonStar = (taken) => {
  let q;
  do q = rollReward(taken);
  while (q.kind !== 'boon');
  return q.star;
};

export function openDoors() {
  const r = G.run;
  if (r.open === r.depth) return;
  r.open = r.depth;
  if (r.type === 'boss') G.arena.doorsVisible(true);
  audio.play('door', { v: 0.5, p: 1.3 });
  for (const q of r.doors) {
    q.open = true;
    const { d, t } = q;
    fx.wave(d.x, d.z, 3, C.gold, 0.5);
    fx.shake(0.12);
    const rw = t.reward;
    G.interactables.push({
      x: d.x - d.nx * 0.6,
      z: d.z - d.nz * 0.6,
      r: 2.3,
      own: 1,
      mark: t.icon || markOf(rw),
      warn: t.type === 'elite' ? 'elite' : t.type === 'mini' ? 'skull' : t.omen ? OMEN[t.omen].icon : '',
      label:
        t.label && !rw?.kind
          ? t.label
          : t.type === 'mini'
            ? `Guardian: ${nameOf(rw)}`
            : t.type === 'realm' || t.type === 'boss'
              ? t.label
              : `${t.type === 'elite' ? 'Crowned foes: ' : ''}${nameOf(rw)}`,
      sub:
        t.sub || t.type === 'mini'
          ? t.sub || 'A stronger foe, a better gift'
          : t.type === 'elite'
            ? rw?.kind === 'boon'
              ? 'Harder fight, better odds of a rare gift'
              : 'Harder fight, and 60 more Glints'
            : t.type === 'event'
              ? 'No fighting here'
              : rw && t.type === 'combat'
                ? rw.kind === 'boon'
                  ? starOf(rw).title
                  : REWARD[rw.kind].d
                : '',
      omen: t.omen && OMEN[t.omen],
      draw: () => {},

      act() {
        if (G.swap) return;
        if (G.net.vote(r.doors.indexOf(q))) return;
        G.player.locked = 1;
        transition(t.go || (() => enterRoom(t)));
      },
    });
  }
}

function drawDoors() {
  if (G.run.type === 'boss' && G.run.state === 'fight') fogGate();
  for (const { d, t, open } of G.run.doors || []) {
    if (!open && G.run.type === 'boss') continue;
    const X = d.x + d.nx * 0.5;
    const Z = d.z + d.nz * 0.5;
    const rw = t.reward;
    const c = t.icon ? rgb(t.c) : colOf(rw);
    const ic = t.icon || markOf(rw);
    const a = open ? 1 : 0.34;
    const y = 3.5 + Math.sin(G.time * 1.7 + d.x) * 0.07;
    if (open) {
      fx.glow(X, 1.4, Z, 2.1, c, 0.5);
      fx.beam(X, 0, Z, X, 6.5, Z, 1.5, c, 0.13);
      fx.pool(d.x - d.nx, d.z - d.nz, 3, c, 0.5);
      if (chance(0.2)) fx.mote(X + rand(-0.8, 0.8), 0.2, Z + rand(-0.8, 0.8), c, 0.07, 1.4, 1.3);
    }
    fx.glow(X, y, Z, 1.15, c, 0.5 * a);
    emblem(X, y, Z, 0.78, ic, c, a);
    if (t.type === 'elite' || t.type === 'mini') {
      emblem(X, y + 1.05, Z, 0.42, t.type === 'mini' ? 'skull' : 'elite', rgb(0xff5a5a), a);
    }
    if (t.omen) {
      const o = OMEN[t.omen];
      const q = rgb(o.c);
      const sx = 0.62 * d.nz * (t.type === 'elite' ? 1 : 0);
      const sz = -0.62 * d.nx * (t.type === 'elite' ? 1 : 0);
      emblem(X + sx, y + 1.05, Z + sz, 0.42, o.icon, q, a);
      if (open) {
        fx.rune(d.x - d.nx * 0.7, d.z - d.nz * 0.7, 1.5, q, 0.8, 1, 0.8);
        if (chance(0.2)) fx.mote(X + rand(-1, 1), 1, Z + rand(-1, 1), q, 0.08, 1.2, 1);
      }
    }
  }
}

// ------------------------------------------------------------ shop and springs
/** Stardust is only worth offering when there is a Kindling to raise */
export const canRaise = () => G.player.boons.some((b) => !BOONS[b.id].leg && !BOONS[b.id].duo);

function buildShop() {
  const r = G.run;
  const a = G.arena;
  const D = 1.35 * (1 + r.realm * 0.25);
  const across = (u, v) => ({ x: v + u * 0.707, z: v - u * 0.707 }); // u runs along the screen, v towards the player
  // the ferryman and his boat at the back, three things for sale in front, everything else is a word with him
  const at = across(0, -2.2);
  const W = addFolk('wherry', at.x, at.z, Math.PI / 4, { lift: 0.3, see: 8 });
  a.prop('punt', at.x, at.z, Math.PI / 4);
  for (const u of [-1.6, 1.6]) {
    const q = across(u, -2.2);
    a.obs.push({ x: q.x, z: q.z, r: 0.9, y: a.hAt(q.x, q.z), h: 2 });
  }
  const well = across(7.2, 0.6);
  a.prop('spring', well.x, well.z, 0, 1, 1.6);
  const D1 = (n) => Math.round(n * D);
  const pay = (n) => {
    if (r.gold < n) {
      audio.play('uiNo');
      react(W, 'poor');
      return false;
    }
    r.gold -= n;
    G.track('spend', { v: n });
    audio.play('coin');
    react(W, 'buy');
    return true;
  };
  let shelf = [];
  let restock = 45;
  let spark = 95;
  const sell = (g, i) => {
    const { x, z } = across((i - 1) * 2.9, 2.6);
    const c = colOf(g);
    const ic = markOf(g);
    const name = `${g.bonus ? 'Bright ' : ''}${nameOf(g)}`;
    const it = {
      x,
      z,
      r: 1.6,
      label: name,
      sub: g.bonus ? 'Much better odds of a rare gift' : g.kind === 'boon' ? starOf(g).title : REWARD[g.kind].d,
      own: 1,
      mark: ic,
      top: 0,
      ware: 1,
      cost: D1(g.cost),

      draw() {
        const near = G.interact === it;
        const y = 1.62 + Math.sin(G.time * 2 + i) * 0.05;
        const ok = r.gold >= it.cost;
        it.poor = !ok;
        if (near) fx.rune(x, z, 1.05, c, 0.9, 1, 0.5);
        fx.glow(x, y, z, near ? 1.3 : 0.95, c, ok ? 0.35 : 0.15);
        emblem(x, y, z, near ? 0.84 : 0.72, ic, c, ok ? 1 : 0.55);
      },

      act() {
        if (!pay(it.cost)) return;
        drop(it);
        shelf = shelf.filter((q) => q !== it);
        give(g, () => G.player.recalc());
      },
    };
    G.interactables.push(it);
    return it;
  };
  // always a gift, a way to grow the build, and something plain
  const stock = () => {
    for (const it of shelf) drop(it);
    const star = () => ({ kind: 'boon', star: rollBoonStar([]), cost: 130 });
    shelf = [
      star(),
      pick([
        { ...star(), cost: 190, bonus: 0.4 },
        { kind: 'temper', cost: 170 },
      ]),
      pick([
        { kind: 'heart', cost: 105 },
        { kind: 'vial', cost: 70 },
        ...(canRaise() ? [{ kind: 'dust', cost: 90 }] : []),
      ]),
    ].map(sell);
  };
  stock();
  for (let i = 0; i < 3; i++) {
    const q = across((i - 1) * 2.9, 2.6);
    a.prop('plinth', q.x, q.z, Math.PI / 4, 1, 0.55);
  }
  const trade = () => [
    {
      ic: 'spring',
      name: 'Warm broth',
      d: 'Restore 35% life',
      cost: D1(45),
      off: G.player.hp >= G.player.maxHp,
      act: () => heal(G.player.maxHp * 0.35),
    },
    {
      ic: 'cinder',
      name: 'Bottled Spark',
      d: 'Choose one of three',
      cost: D1(spark),
      shut: 1,

      act: () => {
        spark = Math.round(spark * 1.4);
        buySpark();
      },
    },
    {
      ic: 'dice',
      name: 'New stock',
      d: 'Change what stands on the shelf',
      cost: D1(restock),

      act: () => {
        restock = Math.round(restock * 1.6);
        audio.play('bell', { v: 0.5, p: 1.6 });
        stock();
      },
    },
  ];
  const by = across(0, -0.2);
  G.interactables.push({
    x: by.x,
    z: by.z,
    r: 2.1,
    label: W.c.name,
    sub: 'Talk and trade',
    mark: 'shop',
    own: 1,
    act: () => G.ui.trade(W, lineOf('wherry'), trade, pay),
  });
  spring(well.x, well.z);
}

export function spring(x, z) {
  const c = C.heal;
  const it = {
    x,
    z,
    r: 2.8,
    label: 'Lightwell',
    mark: 'spring',
    own: 1,
    sub: 'Drink once: restore 30% life',

    draw() {
      fx.pool(x, z, 3, c, 0.6);
      fx.glow(x, 0.9, z, 1.3, c, 0.5);
      fx.lamp(x, 1.6, z, c, 6, 1.2);
      if (chance(0.3)) fx.mote(x + rand(-1, 1), 0.7, z + rand(-1, 1), c, 0.07, 1.3, 1.1);
    },

    act() {
      drop(it);
      cure();
      heal(G.player.maxHp * 0.3);
      fx.wave(x, z, 3.5, c, 0.6);
    },
  };
  G.interactables.push(it);
}

// ------------------------------------------------------------ wanderer events
const EVENTS = [
  {
    who: 'elder',
    icon: 'cast',
    d: 'Your coat. Your lamp, gone cold. Your face, years from now. They hold out what they have left. “Take one. I am not using them.”',

    c: () => [
      {
        name: 'Take the oil',
        d: '+20 max life and heal 20.',
        icon: 'heart',

        act: () => {
          G.player.bonusHp += 20;
          G.player.recalc();
          heal(20);
        },
      },
      { name: 'Take the coin', d: '+140 Glints.', icon: 'gold', act: () => addGold(140) },
      {
        name: 'Light their lantern',
        d: 'Lose 15 life. Gain 1 Starshard and 20 Ash.',
        icon: 'shard',

        act: () => {
          const p = G.player;
          p.hp = Math.max(1, p.hp - 15);
          addShard(1);
          addAsh(20);
        },
      },
    ],
  },
  {
    who: 'pip',
    icon: 'moth',
    d: '“I know your name and I think it is a silly one. Let me OUT and I will eat something you do not need.”',

    c: () => {
      const p = G.player;
      const l = p.boons.filter((b) => !BOONS[b.id].duo && !BOONS[b.id].leg && b.rar < 3);
      return [
        l.length
          ? {
              name: 'Open the jar',
              d: `Your <b>${BOONS[l[0].id].name}</b> rises one rarity. Lose 10 max life.`,
              icon: 'moth',

              act: () => {
                l[0].rar++;
                p.bonusHp -= 10;
                p.recalc();
              },
            }
          : {
              name: 'Open the jar',
              d: '+20 max Lumen.',
              icon: 'vial',

              act: () => {
                p.bonusLumen += 20;
                p.recalc();
              },
            },
        {
          name: 'Shake the jar',
          d: '+90 Glints fall out. The moth is furious.',
          icon: 'gold',
          act: () => addGold(90),
        },
        { name: 'Leave it be', d: 'Heal 30% life.', icon: 'spring', act: () => heal(p.maxHp * 0.3) },
      ];
    },
  },
  {
    who: 'selka',
    icon: 'nova',
    d: 'Selka hands you the telescope. In it there is a warm afternoon, with you in it. “Easy to keep looking,” they say. “That is the trouble.”',

    c: () => [
      {
        name: 'Keep looking',
        d: 'Lose 25% of your current life. Choose an improved Kindling.',
        icon: 'dawn',

        act: (then) => {
          const p = G.player;
          p.hp = Math.max(1, Math.round(p.hp * 0.75));
          give({ kind: 'boon', star: rollBoonStar([]), bonus: 0.6 }, then);
          return true;
        },
      },
      {
        name: 'Look away',
        d: 'Your Nova fills completely. Heal 15.',
        icon: 'nova',

        act: () => {
          G.player.nova = 100;
          heal(15);
        },
      },
    ],
  },
  {
    who: 'hobb',
    icon: 'temper',
    d: '“Fire is still warm. I have got one good blow left in me before I nod off again. What shall it be?”',

    c: () => [
      {
        name: 'Lay your weapon down',
        d: 'Learn a Technique.',
        icon: 'temper',

        act: (then) => {
          give({ kind: 'temper' }, then);
          return true;
        },
      },
      ...(canRaise()
        ? [
            {
              name: 'Lay your Kindlings down',
              d: 'Raise one Kindling by a level.',
              icon: 'dust',

              act: (then) => {
                give({ kind: 'dust' }, then);
                return true;
              },
            },
          ]
        : []),
      {
        name: 'Sleep by the forge',
        d: 'Heal 40% life.',
        icon: 'spring',
        act: () => heal(G.player.maxHp * 0.4),
      },
    ],
  },
];

function buildEvent() {
  const r = G.run;
  const l = EVENTS.filter((_, i) => !r.used.includes(i));
  const ev = pick(l);
  r.used.push(EVENTS.indexOf(ev));
  const n = addFolk(ev.who, 0, -2.6, Math.PI / 4, { see: 7 });
  const it = {
    x: 1.1,
    z: -1.5,
    r: 2.7,
    label: n.c.name,
    sub: 'Talk',
    mark: 'event',
    own: 1,

    act() {
      meet(ev.who);
      G.ui.event(ev, n, ev.c(), () => {
        drop(it);
        react(n, 'bye');
        audio.play('pickup');
      });
    },
  };
  G.interactables.push(it);
}

// ------------------------------------------------------------ bosses
const TAUNT = {
  hesk: 'A lantern in my wood. Run, little light. I like it better when they run.',
  vesper: 'You are late for the service. Kneel anywhere. The water will find you.',
  groth: 'Something lit itself. On my back. In MY dark.',
  ossuar: 'I have carved every name but one. Hold still. How is it spelled?',
  vharok: 'They fed me coal for a hundred years. You smell of better fires.',
  cinder: 'You are late. — You are early. — You are, in any case, out of time.',
  ormgrath: 'They built a ballroom on my back, and danced until the Sun went out. Dance.',
  ygrith: 'The Mercy went down singing. Two hundred voices. I kept them all.',
  orrhal: 'You climbed all this way down to ask for it back? I drowned it so it would stop leaving.',
};

const LAST = {
  hesk: 'The wood goes quiet',
  vesper: 'The last hymn ends',
  groth: 'The hill lies down',
  ossuar: 'One stone stays blank',
  vharok: 'The furnace goes cold',
  twins: 'The clock stops',
  ormgrath: 'The court is still',
  ygrith: 'The Mercy is let go',
  orrhal: 'The tide lets go',
};

/** the hall's theme decides who is in it, so every run meets three of nine */
export const bossOf = (r) => (r.rush ? r.bossId : BOSSES[r.themes[r.realm][1]]);

function bossIntro() {
  const r = G.run;
  const id = bossOf(r);
  const p = G.player;
  r.state = 'fight';
  r.t = 0;
  G.bosses = summonBoss(id);
  music.set(id);
  music.target = 1;
  p.yaw = p.aim = Math.PI * 1.25;
  if (!r.rush) (G.save.lastHall ||= {})[ORDER[r.realm]] = r.themes[r.realm][1];
  playIntro(id, G.bosses, bossInfo(id), v3.constructor, () => {
    later(1.1, () => G.ui.bark(bossInfo(id).name, TAUNT[id] || TAUNT.cinder));
  });
  if (G.net.on) skipIntro();
  G.save.met[id] = 1;
  store();
}

export function tickCutscene(dt) {
  if (G.cine) {
    tickIntro(dt);
  } else if (G.cutscene > 0) {
    G.cutscene = Math.max(0, G.cutscene - dt);
  }
}

/** a curtain of light across the way you came in */
function fogGate() {
  const c = rgb(G.arena.realm.orn);
  const e = G.arena.entry;
  const q = 1.7;
  for (let i = -3; i <= 3; i++) {
    const x = e.x + q + i * 0.95;
    const z = e.z + q - i * 0.95;
    fx.streak(
      x,
      1.3 + Math.sin(G.time * 1.3 + i) * 0.15,
      z,
      0,
      1.7,
      0,
      0.85,
      c,
      0.16 + Math.sin(G.time * 2 + i * 1.9) * 0.05,
    );
  }
  if (chance(0.3)) {
    const k = rand(-3.4, 3.4);
    fx.mote(e.x + q + k, rand(0.1, 1.6), e.z + q - k, c, 0.08, 1.4, 0.8);
  }
}

export function bossDown() {
  const r = G.run;
  const id = bossOf(r);
  const last = !r.rush && r.realm === 2;
  const b = G.bosses[0];
  r.state = 'down';
  r.cleared = true;
  clearCombat();
  for (const e of G.enemies) {
    if (!e.dead) {
      e.dead = true;
      e.deadT = 0;
    }
  }
  G.slow = 0.12;
  G.slowT = 1.5;
  fx.climax(b.x, b.z, 1);
  fx.shake(1);
  audio.play('nova');
  audio.play('death', { v: 0.6 });
  music.stop();
  G.darkT = 0;
  if (!r.rush) {
    const rk = 'realm_' + ORDER[r.realm];
    G.save.bossKills[rk] = (G.save.bossKills[rk] || 0) + 1;
  }
  G.save.bossKills[id] = (G.save.bossKills[id] || 0) + 1;
  for (let i = 0; i < 7; i++) {
    later(i * 0.22, () => {
      fx.boom(b.x + rand(-2, 2), b.z + rand(-2, 2), 2.6, rgb(b.def.soul), 0.8);
      audio.play('boom', { v: 0.5, p: rand(0.8, 1.3) });
    });
  }
  G.track('boss', { id, realm: r.rush ? null : ORDER[r.realm], heat: heat(G.save.vows) });
  if (!r.rush) {
    addShard(2 + r.realm);
    addAsh(30 + r.realm * 20);
  }
  later(1.1, () => {
    G.ui.bossCard('Vanquished', LAST[id]);
    G.bosses = null;
  });
  cure();
  grade();
  if (r.rush) {
    floorDown(b);
  } else if (last) {
    r.done = true;
    later(3.4, () => victory());
  } else {
    const q = (r.due = { kind: 'boon', star: rollBoonStar([]), bonus: 0.6 });
    later(2.6, () =>
      spend(() => {
        heal(G.player.maxHp * 0.45);
        music.set(ORDER[r.realm]);
        music.target = 0.2;
        pedestal(0, 0, q, () => openDoors());
      }),
    );
  }
}

function finish(won) {
  forget();
  const s = G.save;
  const st = G.runStats;
  const r = G.run;
  st.won = won;
  st.realm = REALMS[ORDER[r.realm]].name;
  st.room = r.room;
  st.diff = r.diff;
  s.clears ||= {};
  s.reach ||= {};
  s.reach[r.diff] = Math.max(s.reach[r.diff] || 0, r.depth);
  if (won) {
    mine(G.player.hid).wins++;
    G.track('win');
    s.wins++;
    s.clears[r.diff] = (s.clears[r.diff] || 0) + 1;
    s.times ||= {};
    if (!s.times[r.diff] || st.time < s.times[r.diff]) s.times[r.diff] = st.time;
    if (!s.bestTime || st.time < s.bestTime) {
      s.bestTime = st.time;
      st.best = true;
    }
  }
  check();
  store();
  G.onRunEnd?.(st);
  return st;
}

function victory() {
  const r = G.run;
  r.state = 'won';
  G.cutscene = 0;
  G.player.inv = 99;
  fx.wave(0, 0, 20, C.gold, 1.5, 0.2, 2);
  audio.play('nova');
  music.set('dawn');
  music.target = 0.8;
  R.satT = 1.15;
  const v = later;
  for (let i = 0; i < 12; i++) {
    v(i * 0.16, () => {
      fx.light(0, 5, 0, C.gold, 20, 1.2, 5);
      fx.burst({ n: 30, x: rand(-6, 6), z: rand(-6, 6), y: 0.2, c: C.gold, sp: 3, up: 9, grav: -1, life: 2 });
    });
  }
  v(2.2, () =>
    G.ui.summary(finish(true), () => {
      R.satT = 1;
      transition(() => enterHub());
    }),
  );
}

G.onDeath = () => {
  if (G.net.down()) return;
  endRun();
};

/** the light is out for good: count the run and go home */
export function endRun() {
  forget();
  store();
  if (G.run?.rush) {
    R.satT = 0.15;
    later(0.7, () => over(false));
    return;
  }
  const st = finish(false);
  R.satT = 0.15;
  later(0.7, () =>
    G.ui.summary(st, () => {
      R.satT = 1;
      transition(() => enterHub());
    }),
  );
}
ENTER.room = enterRoom;

/** back into a run that was left */
export function resumeRun() {
  if (G.swap?.f || G.net.on) return false;
  const go = revive();
  if (go) transition(go);
  return !!go;
}

/** out to the title; the run waits at the start of this chamber */
export function leaveRun() {
  settle();
  R.satT = 1;
  transition(() => enterHub(true));
}

export function quitRun() {
  const up = G.run?.rush;
  G.net.quit();
  forget();
  store();
  R.satT = 1;
  transition(() => enterHub(up ? 'spire' : 0));
}

// ------------------------------------------------------------ the Lamphouse
FOES.dummy = { bones: { body: [null, 0, 0, 0] }, outline: 0.035, geo: () => PROPS.dummy() };
DEF.dummy = {
  name: 'Straw Sparring Partner',
  hp: 9999,
  dmg: 0,
  sp: 0,
  fixed: true,
  mass: 9,
  r: 0.5,
  h: 1.8,
  cost: 0,
  soul: 0xffc070,
  pose: (r, e) => {
    r.set('body', e.stagger > 0 ? -0.25 : e.flash * -0.4, 0, Math.sin(e.t * 1.2) * 0.02);
  },

  tick: (e) => {
    if (G.time - (e.lastHit || 0) > 1.5) e.hp = e.maxHp;
    e.hp = Math.max(e.hp, 500);
  },
};
export { enterHub };

// ------------------------------------------------------------ interactables and frame hook
export function updateWorld(dt) {
  const p = G.player;
  let b = null;
  let bd = 1e9;
  if (!G.swap && !p.dead && !G.cutscene && G.mode !== 'title') {
    for (const it of G.interactables) {
      const d = hypot(it.x - p.x, it.z - p.z);
      if (d < it.r && d < bd) {
        bd = d;
        b = it;
      }
    }
  }
  G.interact = b;
  for (const it of G.interactables) it.draw?.(dt);
  tickFolk(dt);
  if (G.mode !== 'run') {
    G.tickHub?.(dt);
  } else {
    drawDoors();
    if (dt > 0) tickSet(dt);
  }
  if (b && !G.paused && input.take('interact')) b.act();
}

export { updateFoes, TAU, dropGold };
