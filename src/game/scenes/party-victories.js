// A shared run is won: everybody gets a moment, a word of praise that is true, and one picture together.
import { G } from '../../core/state.js';
import { rgb, rand, chance, pick } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { C } from '../combat/colors.js';
import { TALLY } from '../tally.js';
import { praise } from './facts.js';
import { MOMENT, scene } from './registry.js';
import {
  D,
  IN,
  STEP_UP,
  Y0,
  aboard,
  at,
  drift,
  ease,
  hold,
  lens,
  morning,
  night,
  onto,
  piece,
  rising,
  row,
  say,
  shot,
  speak,
  sun,
  thud,
} from './kit.js';
import * as moves from '../../models/moves.js';
import { flourish } from './flourishes.js';
import { confetti, epilogue, middle, starsRise } from './victories.js';
import { num, tr } from '../../lang/index.js';

const HOT = rgb(0xff7a30);
const OFF_FLOOR = 0.35; // metres: with the first frame of a jump nothing carries them any more
const CLOSEST = 1.5; // seconds for each hero

const together = (id, def) => scene(id, { at: [MOMENT.WON], party: true, ...def });

/** what this player did, and what friends have told about themselves */
const deeds = ({ who }) => {
  const of = who.me ? Object.fromEntries(Object.entries(TALLY).map(([k, f]) => [k, f()])) : who;
  const { dealt, kills, assists, streak, downs } = of;
  return { name: who.name || '', dealt, kills, assists, streak, downs };
};

/** each hero with what they are praised for */
const praised = (heroes) => {
  const list = praise(heroes.map(deeds));
  return heroes.map((d, i) => ({ d, ...list[i] }));
};

const card = ({ d, what, n }) =>
  G.ui.caption(
    d.who.name || d.who.hero.name,
    d.who.name ? tr('scenes.friend', { hero: d.who.hero.name }) : d.who.hero.title,
    tr(`scenes.praise.${what}`, { n: num(n) }),
  );

/** one after another, close, with the praise. The best is last */
function* honours(heroes, T = CLOSEST) {
  const list = praised(heroes).reverse();
  for (const [i, a] of list.entries()) {
    onto(a.d, 0.75, 6.4, 0.06, i % 2 ? 0.28 : -0.28);
    drift({ d: 5.8 }, T);
    card(a);
    a.d.look = lens(a.d);
    for (const d of heroes) if (d !== a.d) d.look = a.d;
    yield* flourish(a.d, T);
  }
  G.ui.hideCaption('who');
}

/** all of them, wide, making whatever noise they like */
function* cheering(heroes, f, T = 2) {
  shot(0, 0, 0.5, 5.5 + heroes.length * 1.3, 0.12, 0.15);
  drift({ d: 7 + heroes.length * 1.3, yaw: Y0 - 0.1, pitch: 0.24 }, T);
  for (const d of heroes) {
    d.look = null;
    d.act(pick(['cheer', 'clap', 'jig', 'wave', 'cheer']), { at: -rand(0.3) });
  }
  epilogue(f);
  say('clapping', 0.9);
  yield* hold(T, confetti);
}

const line = (heroes, gap = 1.8) => {
  const spots = row(heroes.length, gap);
  heroes.forEach((d, i) => d.put(...at(spots[i], i % 2 ? -0.4 : 0.2), Y0));
};

/** side by side, then one by one */
together('honours', {
  *play(f, heroes) {
    middle();
    line(heroes);
    shot(0, 0, 0.4, 10 + heroes.length, 0.1, 0.3);
    drift({ yaw: Y0 }, 1.2);
    yield* hold(1);
    yield* honours(heroes);
    yield* cheering(heroes, f);
  },
});

/** the best of the night first, with their blow and what it left behind */
together('ofTheNight', {
  *play(f, heroes) {
    middle();
    line(heroes);
    const [best, ...rest] = praised(heroes).sort((a, b) => (b.what === 'dealt') - (a.what === 'dealt'));
    for (const q of rest) q.d.veil = 1;
    night(0.9);
    G.ui.headline(tr('scenes.ofTheNight'), best.d.who.name || best.d.who.hero.name);
    say('cloth', 0.8, 0.8);
    onto(best.d, 0.5, 10, 0.02, 0.5);
    drift({ d: 6.4, yaw: Y0 - 0.1 }, 1.6);
    best.d.play(moves.ride);
    best.d.look = lens(best.d);
    const spot = at(0, 2.5);
    D.each = () => fx.lamp(best.d.x + spot[0] - D.o.x, 3.5, best.d.z + spot[1] - D.o.z, C.gold, 9, 1.8);
    yield* hold(1.3, () => rising(best.d.x, best.d.z, best.d.who.col, 1.6, 5));
    G.ui.hideCaption('head');
    card(best);
    fx.boom(...at(0, -4), 3.4, best.d.who.col, 1);
    yield* flourish(best.d, 1.9);
    D.each = null;
    yield* hold(0.4, (k) => {
      night(0.9 * (1 - k));
      for (const q of rest) q.d.veil = 1 - k;
    });
    yield* honours(
      rest.map((q) => q.d),
      1.25,
    );
    yield* cheering(heroes, f, 1.8);
  },
});

/** the lift does not wait, and somebody is always last */
together('lastAboard', {
  *play(f, heroes) {
    middle();
    const [x, z] = at(0);
    const lift = piece('lift', x, z, 0);
    lift.yaw = Y0;
    const spots = row(heroes.length, 0.95);
    const late = heroes[heroes.length - 1];
    heroes.forEach((d, i) => {
      d.put(...at(4.5 + i * 1.2, 4 - i * 0.6), IN);
      d.walk(...at(spots[i], i > 1 ? -0.6 : 0.6), d === late ? 5.4 : 8);
    });
    shot(0.8, 1, 0.8, 13, 0.12, -0.25);
    drift({ yaw: Y0 }, 2.2);
    say('gear', 0.5, 0.7);
    fx.boom(...at(-5, -4), 3, C.ember, 1);
    const on = () => heroes.filter((d) => !d.way && d !== late);
    yield* hold(1.35, () => {
      for (const d of on()) {
        d.face = Y0;
        d.h = STEP_UP;
        d.deck = true;
      }
    });
    fx.boom(...at(5, -5), 3, C.gold, 1);
    say('coat', 0.9);
    const from = { x: late.x, z: late.z };
    late.halt().play(moves.leap);
    const [lx, lz] = at(spots[heroes.length - 1], heroes.length > 2 ? -0.6 : 0.6);
    // the jump, and a hand that is already there
    const mate = heroes[heroes.length - 2];
    mate.look = late;
    mate.play(moves.lendHand);
    yield* hold(0.65, (k) => {
      lift.h = k * 1.2;
      aboard(
        lift,
        heroes.filter((d) => d !== late),
      );
      mate.spot = { x: late.x, z: late.z, y: late.h + 1.5 };
      for (const d of heroes) if (d !== late) d.face = d === mate ? Math.atan2(late.x - d.x, late.z - d.z) : Y0;
      late.x = from.x + (lx - from.x) * k;
      late.z = from.z + (lz - from.z) * k;
      late.h = OFF_FLOOR * Math.min(1, k * 8) + Math.sin(k * Math.PI * 0.75) * 1.6;
    });
    late.spot = mate;
    late.play(moves.caught);
    late.face = mate.face = Y0;
    mate.look = null;
    thud(x, z, HOT, 0.4);
    onto(heroes[0], 1, 9 + heroes.length, -0.1, 0.1);
    drift({ d: 12 + heroes.length }, 2.4);
    heroes.forEach((d, i) => d !== late && d !== mate && d.play(moves.ride, { at: i }));
    speak(late, 'won', 2);
    yield* hold(1.7, (k) => {
      lift.h = 1.2 + k * k * 6;
      aboard(lift, heroes);
      fx.shaft(x, 0, z, 2, 16, C.gold, 0.35);
    });
    for (const d of heroes) {
      d.rest();
      d.h = 0;
      d.deck = false;
    }
    lift.h = 0;
    line(heroes);
    lift.x = 99;
    yield* honours(heroes, 1.35);
    yield* cheering(heroes, f, 1.6);
  },
});

/** many hands on one small Sun */
together('manyHands', {
  weight: (f) => (f.spire ? 0 : 1),
  *play(f, heroes) {
    middle();
    line(heroes, 1.35);
    const [x, z] = at(0, 1);
    shot(0, 0.5, 0.3, 8 + heroes.length, 0.12, -0.3);
    drift({ yaw: Y0 + 0.1, d: 9 + heroes.length }, 3.6);
    say('settle', 0.5);
    heroes.forEach((d, i) => {
      d.lamp = 0.3;
      d.look = d.spot = { x, z, y: 0 };
      d.play(moves.wonder, { at: -0.2 - i * 0.15 });
    });
    yield* hold(1.5, (k) => {
      night(Math.min(1, k * 3));
      for (const d of heroes) d.spot.y = ease(k) * 1.2;
      sun(x, ease(k) * 1.2, z, 0.3 + k * 0.15, k);
    });
    say('coat', 0.8, 0.9);
    heroes.forEach((d, i) => {
      d.lamp = 1;
      d.play(moves.uphold, { at: -i * 0.08 });
    });
    yield* hold(1.9, (k) => {
      morning(ease(k));
      for (const d of heroes) d.spot.y = 1.2 + ease(k) * 2.4;
      sun(x, 1.2 + ease(k) * 2.4, z, 0.45 + k * 0.6);
      starsRise({ x, z }, k);
      confetti();
    });
    for (const d of heroes) d.rest();
    yield* honours(heroes, 1.35);
    yield* cheering(heroes, f, 1.6);
  },
});

/** nobody planned it: they all dance, badly */
together('crewJig', {
  weight: () => 0.8,
  *play(f, heroes) {
    middle();
    line(heroes, 1.9);
    shot(0, 0, 0.4, 9 + heroes.length, 0.12, 0.2);
    drift({ yaw: Y0 - 0.15 }, 3);
    yield* hold(0.7);
    for (const d of heroes) {
      d.act(pick(['jig', 'whirl', 'sway', 'cheer']));
      say('tread', 0.8, 1.1);
      yield* hold(0.28, confetti);
    }
    if (chance(0.7)) speak(heroes[0], 'won', 2);
    yield* hold(1.3, confetti);
    for (const d of heroes) {
      d.rest();
      d.face = Y0;
    }
    yield* honours(heroes);
    yield* cheering(heroes, f, 1.6);
  },
});
