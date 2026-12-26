// How a shared run begins. Everybody sees the same scene, with everybody in it; the host's fight cuts it short.
import { G } from '../../core/state.js';
import { rgb, chance } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { C } from '../combat/colors.js';
import { MOMENT, scene } from './registry.js';
import {
  D,
  IN,
  Y0,
  aboard,
  after,
  all,
  around,
  at,
  back,
  clearing,
  drift,
  ease,
  hold,
  lens,
  mist,
  nameCard,
  onto,
  piece,
  row,
  say,
  shot,
  spark,
  speak,
  thud,
} from './kit.js';
import * as moves from '../../models/moves.js';
import { flourish } from './flourishes.js';

const HOT = rgb(0xff7a30);
const EACH = 1.15; // seconds one hero has the picture to themselves
const together = (id, play, weight) => scene(id, { at: [MOMENT.START, MOMENT.REALM], party: true, weight, play });

/** everybody in turn, from the left of the picture to the right: a name, a gesture */
function* faces(heroes, T = EACH) {
  const order = [...heroes].sort((a, b) => a.x - a.z - (b.x - b.z));
  for (const [i, d] of order.entries()) {
    onto(d, 0.75, 6.6, 0.08, i % 2 ? 0.3 : -0.3);
    drift({ d: 6 }, T);
    nameCard(d);
    d.look = lens(d);
    // the others look on
    for (const o of heroes) if (o !== d) o.look = d;
    yield* flourish(d, T);
  }
  if (chance(0.8)) speak(order[0], 'start', 3);
}

/** the whole crew in one picture, then into the room */
function* leave(heroes) {
  G.ui.hideCaption('who');
  shot(0, 0, 0.5, 8 + heroes.length * 1.4, 0.16, 0);
  drift({ d: 9 + heroes.length * 1.4 }, 1);
  heroes.forEach((d, i) => {
    d.look = null;
    d.play(moves.raise, { at: -0.09 * i });
  });
  say('cloth', 0.9);
  yield* hold(0.7);
  for (const d of heroes) spark(d.x, 2.3, d.z, C.gold, 6);
  yield* hold(0.4);
  for (const [i, d] of heroes.entries()) {
    d.rest();
    d.walk(d.x - 3 - i * 0.2, d.z - 3, 3 + (i % 2) * 0.5);
    yield* hold(0.07);
  }
  yield* hold(0.25);
  const [me, ...crew] = heroes;
  const spots = row(crew.length + 1).slice(1);
  D.o = { x: me.who.x, z: me.who.z };
  crew.forEach((d, i) => d.put(...at(spots[i], 0.4), IN));
  yield* back(me);
}

/** four on one lift, on one chain */
together('crewLift', function* (f, heroes) {
  clearing(4.6);
  const lift = piece('lift', ...at(0), 10);
  lift.yaw = Y0;
  const spots = row(heroes.length, 0.95);
  heroes.forEach((d, i) => {
    d.put(...at(spots[i], i > 1 ? -0.7 : 0.5), Y0);
    d.play(moves.ride, { at: i * 1.3 });
  });
  onto(heroes[0], 1.6, 13, -0.08, -0.5);
  drift({ yaw: Y0 - 0.1 }, 2.4);
  say('gear', 0.5, 0.6);
  yield* hold(2.3, (k) => {
    lift.h = 10 * (1 - ease(k));
    lift.swing = Math.sin(k * 10) * 0.025 * (1 - k);
    aboard(lift, heroes);
  });
  thud(...at(0), HOT, 1.2);
  yield* faces(heroes);
  yield* leave(heroes);
});

/** out of the dark overhead, one after another */
together('crewPlunge', function* (f, heroes) {
  clearing(heroes.length * 1.8);
  const spots = row(heroes.length, 1.9);
  shot(0, 0, 0.3, 11 + heroes.length, 0.14, 0.35);
  drift({ yaw: Y0 }, 1 + heroes.length * 0.35);
  heroes.forEach((d, i) => {
    d.put(...at(spots[i], i % 2 ? -0.5 : 0.3), Y0);
    d.h = 28;
    d.play(moves.fall, { at: i * 0.23 });
  });
  const drop = function* (d, i) {
    yield* hold(0.7, (k) => (d.h = 28 * (1 - k * k)));
    d.h = 0;
    thud(d.x, d.z, d.who.col, 0.9 + i * 0.1);
    d.play(moves.land);
    yield* hold(0.75 + i * 0.05);
    d.play(moves.arise, { speed: 1.1 });
  };
  yield* all(...heroes.map((d, i) => after(i * 0.35, drop(d, i))));
  yield* hold(0.65);
  yield* faces(heroes);
  yield* leave(heroes);
});

/** abreast out of the mist, in no hurry at all */
together('crewMist', function* (f, heroes) {
  clearing(heroes.length * 1.7);
  const spots = row(heroes.length, 1.7);
  heroes.forEach((d, i) => {
    d.put(...at(spots[i], -4.4 - (i % 2) * 0.5), Y0);
    d.walk(...at(spots[i], 0.2 - (i % 2) * 0.5), 1.7);
    if (i % 2 === 0) d.play(moves.parting, { at: -0.5 - i * 0.15 });
    d.veil = 1;
  });
  shot(0, -1, 0.2, 9 + heroes.length * 1.2, 0.05, 0.2);
  drift({ d: 8 + heroes.length * 1.2, yaw: Y0 - 0.1 }, 2.8);
  say('coat', 0.5, 0.8);
  yield* hold(2.7, (k) => {
    for (const d of heroes) d.veil = Math.max(0, 1 - k * 2.4);
    mist(0, -3, 3 + heroes.length * 1.6, 1 - k * 0.6);
  });
  yield* faces(heroes);
  yield* leave(heroes);
});

/** round one candle: every lamp is lit from the same flame */
together('crewOath', function* (f, heroes) {
  clearing(5);
  const [x, z] = at(0);
  piece('candle', x, z).lit = 0;
  const spots = around(heroes.length, 1.7, Y0 + (heroes.length > 2 ? Math.PI / heroes.length : Math.PI / 2));
  heroes.forEach((d, i) => {
    d.put(x + spots[i][0], z + spots[i][1], Math.atan2(-spots[i][0], -spots[i][1]));
    d.lamp = 0;
    d.look = { x, z, y: 0.7 };
  });
  shot(0, 0, 0.4, 11, 0.5, -0.5);
  drift({ d: 9, yaw: Y0 + 0.2, pitch: 0.34 }, 2.6);
  D.each = () => {
    fx.glow(x, 0.62, z, 0.8, C.gold, 0.95);
    fx.lamp(x, 1.2, z, C.gold, 7, 1.5);
  };
  yield* hold(0.6);
  for (const d of heroes) {
    d.play(moves.raise);
    yield* hold(0.35);
    d.lamp = 1;
    spark(d.x, 1.2, d.z, d.who.col, 10);
    say('kindle', 0.8);
  }
  yield* hold(1.1);
  for (const d of heroes) {
    d.rest();
    d.look = null;
    d.face = Y0;
  }
  yield* hold(0.45);
  yield* faces(heroes);
  D.each = null;
  yield* leave(heroes);
});
