// The end of the Last Ferry's road: a star in a shell it has grown round itself. The ferry makes fast and its ram works
// on the shell in four turns (TURNS in ferry-sums.js), slower while foes are close. Waves come, and in two of the turns
// the star answers in a way of its own (ANSWER). After every turn the shell bursts outward; after the last the star is
// free, and nothing that came for it is left standing. The host decides; everybody sees it (tickStand).
import { G } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { audio, music } from '../../core/audio.js';
import { TAU, hypot, pick, rand, shuffle } from '../../core/utils.js';
import { afflict } from '../afflict.js';
import { hurtHero } from '../combat/blows.js';
import { hazard } from '../combat/hazards.js';
import { eachHero } from '../combat/space.js';
import { spawnFoe } from '../foes/spawn.js';
import { GOING, awayFromFerry, buildFerry, fighting, hurtHull, leadFerry, tickFerry } from './ferry.js';
import { TURNS, rammed } from './ferry-sums.js';
import { drawStar, showChain, showFree, showTurn } from './star-light.js';
import { layGifts, planOf, sendWaves } from './crossing.js';
import { sink } from './sinking.js';

const BURST = { r: 8.5, wait: 1.7, harm: 20, hull: 26 }; // when a turn is over: from the middle of the shell
const CHAIN = { r: 2.6, wait: 3, every: 7, harm: 12, hull: 34, side: 4.6 };
const STONES = { every: 10, most: 5 };
const SPIRES = { every: 15, far: [8.5, 11.5] };

const GLOOM = 0.62; // how dark the pit is away from the star
const star = () => G.arena.river.star;

export function buildStand(r) {
  r.plan = planOf(r);
  r.waves = 0;
  r.star = { turn: 0, done: 0, answerT: 0, seen: 0 };
  const A = G.arena;
  const at = star();
  A.prop('starshell', at.x, at.z, 0.6, 1, at.r);
  buildFerry(r);
  layGifts(r, A.spots.gifts);
}

// ------------------------------------------------------------ host
/** every frame of the fight; true when the star is free */
export function fightStand(r, live, dt = G.dt) {
  if (leadFerry(r, dt)) {
    sink();
    return false;
  }
  const S = r.star;
  const there = r.ferry.going === GOING.THERE;
  const T = TURNS[S.turn];
  if (there) {
    const next = rammed(S.turn, S.done, r.ferry.foes, dt);
    if (next.turn > S.turn) {
      burst();
      S.answerT = 0;
    }
    Object.assign(S, next);
    if (S.turn >= TURNS.length) return true;
    if (T.answer !== undefined) {
      S.answerT -= dt;
      if (S.answerT <= 0) S.answerT = ANSWER[r.course.answers[T.answer]](G.net.heads);
    }
  }
  const others = G.enemies.filter((e) => !e.dead && !e.def.cost).length;
  sendWaves(r, live - others + r.pend, there && T.waves);
  return false;
}

/** the three answers. Each says after how many seconds it comes again */
const ANSWER = {
  /** stones gather over the shell, and then they fall on the ferry */
  stones(heads) {
    const hanging = G.enemies.filter((e) => e.id === 'starstone' && !e.dead).length;
    const n = Math.min(STONES.most - hanging, 1 + heads);
    const from = rand(TAU);
    for (let i = 0; i < n; i++) {
      const a = from + (i / n) * TAU;
      const d = star().r + 2;
      spawnFoe('starstone', star().x + Math.sin(a) * d, star().z + Math.cos(a) * d, { quick: true });
    }
    return STONES.every;
  },

  /** spires of glass round the basin that burn the ferry until somebody breaks them */
  spires(heads) {
    if (G.enemies.some((e) => e.id === 'starspire' && !e.dead)) return 1;
    const A = G.arena;
    const spots = shuffle(
      A.cells.filter((k) => {
        const d = awayFromFerry({ x: A.X(k), z: A.Z(k) });
        const at = { x: A.X(k), z: A.Z(k) };
        return d > SPIRES.far[0] && d < SPIRES.far[1] && !A.hc[k] && A.free(at.x, at.z, 1) && hypot(at.x - star().x, at.z - star().z) > 5; // prettier-ignore
      }),
    );
    const taken = [];
    for (const k of spots) {
      const at = { x: A.X(k), z: A.Z(k) };
      if (taken.length >= heads || taken.some((q) => hypot(q.x - at.x, q.z - at.z) < 6)) continue;
      taken.push(at);
      spawnFoe('starspire', at.x, at.z);
    }
    return SPIRES.every;
  },

  /** a chain goes after a hero and closes. It should not find them beside the ferry */
  chains(heads) {
    const up = (G.net.heroes || [G.player]).filter((h) => !h.dead);
    for (let i = 0; i < (heads > 2 ? 2 : 1) && up.length; i++) chain(up.splice(up.indexOf(pick(up)), 1)[0]);
    return CHAIN.every;
  },
};

function chain(hero) {
  const from = { ...star() };
  hazard({
    x: hero.x,
    z: hero.z,
    r: CHAIN.r,
    delay: CHAIN.wait,
    follow(o) {
      if (o.t > CHAIN.wait - 0.55 || hero.dead) return;
      o.x = hero.x;
      o.z = hero.z;
    },
    draw: (o, k) => showChain(from, o, k),
    fn(o) {
      showChain(from, o, 1);
      const harm = CHAIN.harm * G.run.foeDmg;
      eachHero((h) => {
        if (h.planks || hypot(h.x - o.x, h.z - o.z) > o.r) return false;
        afflict(h, 'root', 1.4);
        return hurtHero(h, harm, null);
      });
      if (awayFromFerry(o) < CHAIN.side) hurtHull(CHAIN.hull * G.run.foeDmg);
    },
  });
}

function burst() {
  const { x, z } = star();
  hazard({
    x,
    z,
    r: BURST.r,
    delay: BURST.wait,
    dmg: BURST.harm * G.run.foeDmg,
    fn() {
      hurtHull(BURST.hull * G.run.foeDmg);
      audio.play('boom', { x, z, v: 0.9, p: 0.7 });
    },
  });
}

// ------------------------------------------------------------ everybody
export function tickStand(r, dt) {
  tickFerry(r, dt);
  const S = r.star;
  if (!S) return;
  if (fighting() && S.turn !== S.seen) {
    S.seen = S.turn;
    showTurn(star(), S.turn);
  }
  drawStar(star(), S, r);
  // its light reaches as far as the shell has cracks
  G.darkT = r.done ? 0 : GLOOM;
  fx.haven(star().x, star().z, 9 + 2.5 * (S.turn + S.done));
}

/** the star is free */
export function endStand(r) {
  r.star.turn = TURNS.length;
  music.target = 0.6;
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.hp = 0;
    e.dead = true;
    e.deadT = 0;
  }
  showFree(star());
}
