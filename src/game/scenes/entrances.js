// How a run begins, and how one realm is left for the next. Alone: the way in, then the hero's own flourish.
import { rgb, rand, chance, lerp } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { C } from '../combat/colors.js';
import { MOMENT, scene } from './registry.js';
import {
  D,
  IN,
  Y0,
  aboard,
  all,
  at,
  back,
  clearing,
  dayAgain,
  drift,
  ease,
  hold,
  mist,
  nameCard,
  night,
  onto,
  piece,
  rising,
  say,
  shot,
  spark,
  speak,
  thud,
  veil,
} from './kit.js';
import { crossed, falling, flourish, kneeling, landed, liftLamp } from './flourishes.js';

const { START, REALM, RESUME } = MOMENT;
const HOT = rgb(0xff7a30);
const DEEP = rgb(0x3fa0ff);

/** who they are: close, then the gesture, then into the room */
function* reveal(me, { turn = -0.35, T = 1.7 } = {}) {
  me.face = Y0 + turn * 0.4;
  onto(me, 0.75, 7.4, 0.1, turn);
  drift({ d: 6.4, yaw: Y0 + turn * 0.35 }, T + 0.4);
  nameCard(me);
  if (chance(0.7)) speak(me, 'start', 3);
  yield* flourish(me, T);
}

function* intoTheRoom(me) {
  me.face = IN;
  yield* hold(0.12);
  yield* back(me);
}

const alone = (id, def) => scene(id, { at: [START, REALM], ...def });

// ------------------------------------------------------------ the ways in
/** out of the dark overhead, one knee and one fist */
alone('plunge', {
  *play(f, [me]) {
    clearing(3);
    me.put(...at(0), Y0);
    me.h = 26;
    me.pose = (r) => falling(r, me.animT);
    shot(0, 0, 0.2, 12, 0.1, 0.4);
    drift({ pitch: 0.22, yaw: Y0 + 0.2 }, 1.2);
    say('coat', 1, 0.8);
    yield* hold(0.95, (k) => {
      me.h = 26 * (1 - k * k);
      rising(...at(0), C.gold, 0.4, 9);
    });
    me.h = 0;
    thud(me.x, me.z, C.gold, 1.3);
    me.poseRate = 50;
    me.pose = (r) => landed(r);
    yield* hold(0.75);
    me.poseRate = 9;
    me.pose = null;
    yield* hold(0.2);
    yield* reveal(me);
    yield* intoTheRoom(me);
  },
});

/** let down on a chain, a lamp in the crown of the lift */
alone('lift', {
  weight: (f) => (f.realm === 'brass' || f.spire ? 2 : 1),
  *play(f, [me]) {
    clearing(4.4);
    const lift = piece('lift', ...at(0), 9);
    lift.yaw = Y0;
    me.put(...at(0), Y0);
    me.pose = (r) => crossed(r);
    onto(me, 1.5, 11, -0.06, -0.5);
    say('gear', 0.45, 0.7);
    yield* hold(2.1, (k) => {
      lift.h = 9 * (1 - ease(k));
      lift.swing = Math.sin(k * 9) * 0.03 * (1 - k);
      aboard(lift, [me]);
    });
    thud(me.x, me.z, HOT, 0.8);
    yield* reveal(me);
    me.face = IN;
    yield* hold(0.1);
    yield* back(me);
  },
});

/** through a wall of lit mist, one hand in it */
alone('mist', {
  weight: (f) => (f.realm === 'wood' ? 2 : 1),
  *play(f, [me]) {
    clearing(3);
    const [x, z] = at(0, 0.6);
    me.put(...at(0, -3.4), Y0);
    me.veil = 1;
    shot(0, -2, 0.5, 11, 0.14, 0.25);
    drift({ d: 8, yaw: Y0 + 0.05 }, 2.4);
    say('coat', 0.5, 0.8);
    yield* hold(0.7, () => mist(0, -2.4, 5));
    me.walk(x, z, 1.9);
    me.pose = (r) => {
      r.set('armL', -1.3, 0, 0.15);
      r.set('foreL', -0.2);
    };
    yield* hold(1.9, (k) => {
      me.veil = Math.max(0, 1 - k * 2.2);
      mist(0, -2.4, 5, 1 - k * 0.7);
    });
    me.pose = null;
    yield* reveal(me);
    yield* intoTheRoom(me);
  },
});

/** in the dark by one candle: it catches, and they get up */
alone('vigil', {
  *play(f, [me]) {
    clearing(3.6);
    const [x, z] = at(0.9, 0.7);
    const candle = piece('candle', x, z);
    candle.lit = 0;
    me.put(...at(0), Y0 + 0.5);
    me.lamp = 0;
    me.pose = (r) => {
      kneeling(r);
      r.set('armL', -1.1, 0, 0.1);
      r.set('foreL', -0.3);
    };
    night(1);
    shot(0.4, 0.3, 0.1, 6, 0.16, -0.2);
    drift({ d: 7 }, 2);
    yield* hold(0.8);
    spark(x, 0.6, z, C.gold, 8);
    say('kindle', 1);
    const flame = (k) => {
      fx.glow(x, 0.62, z, 0.8 * k, C.gold, 0.95);
      fx.lamp(x, 1, z, C.gold, 6 * k, 1.3);
    };
    yield* hold(0.9, (k) => {
      flame(Math.min(1, k * 3));
      me.lamp = k;
    });
    me.poseRate = 7;
    me.pose = null;
    D.each = () => flame(1);
    yield* all(dayAgain(1.1), reveal(me));
    yield* intoTheRoom(me);
  },
});

/** embers find each other, and are somebody */
alone('embers', {
  *play(f, [me]) {
    clearing(3);
    me.put(...at(0), Y0);
    me.veil = 1;
    me.lamp = 0;
    shot(0, 0, 0.5, 9, 0.12, -0.3);
    drift({ d: 7.4, yaw: Y0 }, 2.2);
    say('kindle', 0.9, 0.7);
    yield* hold(1.9, (k) => {
      const c = chance(0.4) ? C.gold : C.ember;
      for (let i = 0; i < 2; i++) {
        const a = rand(6.28);
        const r = 3.4 * (1 - k) + 0.3;
        fx.glow(me.x + Math.sin(a) * r, rand(0.2, 2), me.z + Math.cos(a) * r, rand(0.2, 0.5), c, 0.9);
      }
      rising(me.x, me.z, c, 1.6 * (1 - k) + 0.3, 2.5);
      me.veil = 1 - ease(Math.max(0, k * 1.5 - 0.5));
      me.glow = 1 + (1 - k) * 2;
    });
    me.glow = me.lamp = 1;
    spark(me.x, 1.2, me.z, C.gold, 20);
    yield* reveal(me, { turn: 0.35 });
    yield* intoTheRoom(me);
  },
});

/** boots, a lantern, and only then a face */
alone('stride', {
  *play(f, [me]) {
    clearing(3);
    const [x, z] = at(0.4, 1.2);
    me.put(...at(-3.6, -2.4), Y0 + 0.6);
    me.walk(x, z, 2.4);
    onto(me, -0.15, 4.4, 0.15, 0.2);
    yield* hold(1.1);
    drift({ d: 6.2, pitch: 0.12, yaw: Y0 - 0.15 }, 1.2);
    yield* hold(1.1, (k) => (D.eye.up = lerp(-0.15, 0.7, ease(k))));
    while (me.way) yield;
    yield* reveal(me, { turn: -0.2 });
    yield* intoTheRoom(me);
  },
});

/** sinks through cold water, slowly, to the floor of the last realm */
alone('sinking', {
  weight: (f) => (f.realm === 'abyss' ? 4 : 0),
  *play(f, [me]) {
    clearing(3);
    me.put(...at(0), Y0 - 0.5);
    me.h = 7;
    me.pose = (r) => {
      falling(r, me.animT * 0.12);
      r.set('armL', -0.3, 0, 1.4 + Math.sin(me.animT * 1.6) * 0.2);
      r.set('armR', -0.3, 0, -1.4 - Math.sin(me.animT * 1.4) * 0.2);
    };
    onto(me, 0.8, 10, 0, 0.6);
    drift({ yaw: Y0 - 0.1, pitch: 0.1 }, 2.7);
    say('lap', 0.9, 0.8);
    yield* hold(2.6, (k) => {
      me.h = 7 * (1 - ease(k));
      me.face = Y0 - 0.5 + k * 0.5;
      fx.mote(me.x + rand(-1, 1), me.h + rand(0, 2), me.z + rand(-1, 1), DEEP, rand(0.05, 0.11), 1.6, 2.6);
      fx.lamp(me.x, me.h + 4, me.z, DEEP, 9, 1);
    });
    me.h = 0;
    fx.wave(me.x, me.z, 5, DEEP, 1.2);
    me.pose = null;
    yield* reveal(me);
    yield* intoTheRoom(me);
  },
});

/** the door at the foot of the Spire falls shut, and it was the only light */
scene('shut', {
  at: [START],
  weight: (f) => (f.spire ? 3 : 0),
  *play(f, [me]) {
    clearing(3);
    me.put(...at(0, 0.8), IN);
    shot(0, -0.6, 0.6, 12, 0.2, 0.15);
    drift({ d: 8.5 }, 1.7);
    const [x, z] = at(0, 3.2);
    yield* hold(0.9, (k) => {
      fx.lamp(x, 2, z, HOT, 13 * (1 - k * 0.5), 3 * (1 - k));
      night(k);
    });
    say('hinge', 1, 0.85);
    fx.shake(0.2);
    night(1);
    me.lamp = 0.25;
    yield* hold(0.5);
    me.face = Y0;
    onto(me, 0.8, 6, 0.08, 0.1);
    me.pose = (r) => liftLamp(r);
    yield* hold(0.9, (k) => {
      me.lamp = 0.25 + k;
      night(1 - k);
    });
    me.pose = null;
    me.lamp = 1;
    yield* reveal(me);
    yield* intoTheRoom(me);
  },
});

/** a run that was put aside: they were sitting here all the time */
scene('waited', {
  at: [RESUME],
  *play(f, [me]) {
    clearing(2.4);
    me.put(...at(0), Y0 + 0.3).act('sit');
    me.emote.t = 2;
    veil(1, 0);
    onto(me, 0.2, 7, 0.2, -0.25);
    drift({ d: 6.2 }, 2);
    yield* hold(0.1);
    veil(0, 0.7);
    yield* hold(1.1, () => rising(me.x, me.z, C.gold, 1, 1.5));
    nameCard(me);
    me.emote = null;
    yield* hold(0.4);
    yield* intoTheRoom(me);
  },
});
