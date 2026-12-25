// The last boss of a descent or a climb is down. Alone: what the hero does with it.
import { rgb, rand, chance, TAU } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { STARS } from '../boons.js';
import { C } from '../combat/colors.js';
import { MOMENT, scene } from './registry.js';
import {
  D,
  IN,
  Y0,
  all,
  aboard,
  at,
  drift,
  ease,
  hold,
  morning,
  nameCard,
  night,
  onto,
  piece,
  rising,
  say,
  shot,
  spark,
  speak,
  sun,
  tell,
  thud,
  veil,
} from './kit.js';
import { crossed, dusting, flourish, kneeling, landed, liftLamp } from './flourishes.js';
import { tr } from '../../lang/index.js';

const HOT = rgb(0xff7a30);
const COLD = rgb(0x9ab8ff);
const below = (f) => (f.spire ? 0 : 1);
const above = (f) => (f.spire ? 1 : 0);

const alone = (id, def) => scene(id, { at: [MOMENT.WON], ...def });
/** the middle of the hall, whatever lies about there */
export const middle = () => (D.o = { x: 1.2, z: 1.2 });

/** the line under the last picture: what was special about this run, or anything at all */
export function epilogue(f) {
  const what = f.restless ? 'restless' : f.diff === 'hell' ? 'hell' : f.unhurt ? 'unhurt' : f.close ? 'close' : null;
  if (what && chance(0.7)) tell(tr(`scenes.end.${what}`));
  else tell(tr(`scenes.end.${f.spire ? 'spire' : 'dawn'}.${Math.floor(rand(4))}`));
}

/** gold leaf in the air */
const confetti = () => {
  for (let i = 0; i < 2; i++) {
    const [x, z] = at(rand(-4, 4), rand(-3, 3));
    fx.mote(x, rand(2, 5), z, chance(0.5) ? C.gold : C.ember, rand(0.06, 0.12), 2, -0.9);
  }
};

// ------------------------------------------------------------ below: the Sun is found
/** the Sun is no bigger than a fist. It comes up out of the floor, into their hands, and over their head */
function* takeTheSun(me, f, T = 1) {
  middle();
  const [x, z] = at(0, 1.1);
  me.put(...at(0), Y0);
  me.lamp = 0.3;
  me.pose = (r) => kneeling(r, 0.95);
  shot(0, 0.6, 0.1, 6.4, 0.14, -0.35);
  drift({ d: 7.4, yaw: Y0 - 0.1 }, 2.4 * T);
  say('settle', 0.5);
  let y = -0.4;
  yield* hold(1.9 * T, (k) => {
    night(Math.min(1, k * 4));
    y = -0.4 + ease(k) * 1.7;
    sun(x, y, z, 0.28 + k * 0.16, k);
  });
  me.poseRate = 6;
  me.pose = (r) => {
    liftLamp(r);
    r.set('armR', -2.95, 0, -0.12);
  };
  say('coat', 0.8, 0.9);
  onto(me, 1, 9, 0.02, -0.1);
  drift({ d: 14, pitch: 0.3, yaw: Y0 + 0.25 }, 2.6 * T);
  epilogue(f);
  yield* hold(2.3 * T, (k) => {
    const up = ease(Math.min(1, k * 2.4));
    morning(up);
    sun(x + (me.x - x) * up, 1.3 + up * 1.5, z + (me.z - z) * up, 0.44 + up * 0.3);
    if (k > 0.35) confetti();
    rising(me.x, me.z, C.gold, 2.4, 6);
  });
}

alone('sunrise', {
  weight: below,
  *play(f, [me]) {
    yield* takeTheSun(me, f);
    veil(0.85, 0.7, 'light');
    yield* hold(0.7, () => sun(me.x, 2.8, me.z, 0.8));
  },
});

/** the very first time: slower, and the stars go home as well */
alone('firstDawn', {
  weight: below,
  must: (f) => !!f.first,
  *play(f, [me]) {
    yield* takeTheSun(me, f, 0.95);
    veil(1, 1.4, 'light');
    yield* hold(1.4, (k) => {
      starsRise(me, 0.4 + k * 0.6);
      sun(me.x, 2.8, me.z, 0.8 + k);
    });
  },
});

/** the seven stars, round somebody, on their way up. k: 0 on the floor, 1 out of the picture */
function starsRise(me, k) {
  Object.values(STARS).forEach((s, i, all) => {
    const c = rgb(s.hex);
    const a = (i / all.length) * TAU + k * 3;
    const r = 2.6 - k * 1.1;
    const x = me.x + Math.sin(a) * r;
    const z = me.z + Math.cos(a) * r;
    const y = 0.3 + k * k * 9 + Math.sin(k * 9 + i) * 0.1;
    fx.glow(x, y, z, 1.5, c, 0.6);
    fx.glow(x, y, z, 0.55, C.white, 0.95);
    if (chance(0.5)) fx.mote(x, y - 0.2, z, c, 0.07, 0.9, -0.3);
  });
}

/** seven lights that went out come up round them, and go on up */
alone('sevenHome', {
  weight: below,
  *play(f, [me]) {
    middle();
    me.put(...at(0), Y0);
    me.lamp = 0.5;
    shot(0, 0, 0.4, 9, 0.24, 0.4);
    drift({ yaw: Y0 - 0.2, d: 10 }, 5);
    yield* hold(2.2, (k) => {
      night(Math.min(0.85, k * 2));
      starsRise(me, k * 0.22);
    });
    me.pose = (r) => {
      r.set('head', -0.5);
      r.set('torso', -0.1);
    };
    epilogue(f);
    yield* hold(2.4, (k) => {
      starsRise(me, 0.22 + ease(k) * 0.78);
      morning(k * 0.8);
    });
    me.pose = (r) => liftLamp(r);
    me.lamp = 1.3;
    yield* hold(0.7);
  },
});

// ------------------------------------------------------------ either way
/** the lift comes down for them. They do not look at what is left of the hall */
alone('liftedOut', {
  *play(f, [me]) {
    middle();
    const [x, z] = at(0);
    const lift = piece('lift', x, z, 11);
    lift.yaw = Y0;
    me.put(...at(1.6, 3.6), IN - 0.3);
    shot(0, 0.6, 1, 13, 0.12, 0.3);
    drift({ yaw: Y0 + 0.05 }, 2.8);
    say('gear', 0.5, 0.7);
    yield* hold(1.2, (k) => {
      lift.h = 11 * (1 - ease(k));
      fx.shaft(x, 0, z, 1.6, 12, C.gold, 0.4);
    });
    thud(x, z, HOT, 0.6);
    me.walk(...at(0, 0.7), 4.4);
    while (me.way) yield;
    me.h = 0.22;
    me.face = Y0;
    nameCard(me);
    yield* hold(0.35);
    say('gear', 0.5, 0.9);
    me.pose = (r) => crossed(r);
    onto(me, 1.1, 9, -0.1, 0.05);
    drift({ d: 13, pitch: -0.2 }, 2.6);
    epilogue(f);
    yield* hold(2.4, (k) => {
      lift.h = k * k * 10;
      lift.swing = Math.sin(k * 7) * 0.02;
      aboard(lift, [me]);
      fx.shaft(x, 0, z, 1.8, 16, C.gold, 0.35);
      if (chance(0.3)) rising(x, z, C.ember, 3, 5);
    });
    veil(1, 0.5, f.spire ? 'dark' : 'light');
    yield* hold(0.5, (k) => {
      lift.h = 10 + k * 5;
      aboard(lift, [me]);
    });
  },
});

/** the hall goes up behind them. Nobody who has just done that looks round */
alone('unmoved', {
  *play(f, [me]) {
    middle();
    me.put(...at(-0.4, -3), Y0);
    me.walk(...at(0.6, 5.5), 1.75);
    onto(me, 0.5, 8.5, 0.02, 0.12);
    drift({ d: 7, yaw: Y0 - 0.14 }, 5);
    let next = 0;
    let n = 0;
    epilogue(f);
    yield* hold(3.9, (k) => {
      if (k * 3.9 < next) return;
      next += n === 0 ? 0.7 : 0.42;
      n++;
      const [x, z] = at(rand(-6, 6), -5 - rand(3));
      fx.boom(x, z, rand(2.4, 3.6), chance(0.5) ? C.ember : C.gold, 1);
      fx.shake(0.3);
      say('kindle', 0.6, rand(0.5, 0.65));
    });
    nameCard(me);
    speak(me, 'won', 2);
    me.way = null;
    yield* flourish(me, 1.6);
  },
});

/** nobody is looking, so they dance */
alone('jigged', {
  weight: (f) => (f.close || f.diff === 'hell' ? 2 : 1),
  *play(f, [me]) {
    middle();
    me.put(...at(0), Y0);
    shot(0, 0, 0.3, 9, 0.16, 0.25);
    me.pose = (r) => {
      r.set('head', 0, Math.sin(me.animT * 3) * 0.8, 0);
    };
    yield* hold(1.1);
    me.pose = null;
    me.act(chance(0.5) ? 'jig' : 'cheer');
    drift({ yaw: Y0 - 0.3, d: 8 }, 3.4);
    speak(me, 'won', 2);
    for (let i = 0; i < 9; i++) {
      say('tread', 0.8, 1.1);
      if (i % 3 === 0) spark(...at(rand(-3, 3), -1.5).toSpliced(1, 0, rand(2, 4)), chance(0.5) ? C.gold : C.ember, 16);
      yield* hold(0.36, confetti);
    }
    me.act(null);
    nameCard(me);
    me.pose = (r) => liftLamp(r);
    yield* hold(1, confetti);
  },
});

/** a hair from dying: they go down with it, the lamp all but goes out, and does not */
alone('barely', {
  weight: (f) => (f.close ? 1 : 0),
  must: (f) => f.close && !f.first,
  *play(f, [me]) {
    middle();
    me.put(...at(-1.2, -1), Y0 + 0.2);
    me.walk(...at(0), 1.1);
    onto(me, 0.4, 7, 0.1, -0.2);
    drift({ d: 5.6 }, 3.4);
    me.pose = (r) => {
      r.set('torso', 0.45, 0, 0.12);
      r.set('armL', 0.2, 0, -0.4);
      r.set('foreL', -1.4);
      r.set('head', 0.3);
    };
    yield* hold(1.3, (k) => (me.lamp = 0.6 - k * 0.3));
    me.way = null;
    me.face = Y0;
    me.poseRate = 8;
    me.pose = (r) => landed(r);
    say('settle', 0.8);
    yield* hold(1.2, (k) => {
      me.lamp = Math.max(0.03, 0.3 * (1 - k * 1.6));
      night(k * 0.9);
    });
    say('kindle', 1);
    spark(me.x, 1, me.z, C.gold, 20);
    tell(tr('scenes.end.close'));
    me.lamp = 1.4;
    me.pose = null;
    yield* hold(0.8, (k) => night(0.9 * (1 - k)));
    nameCard(me);
    yield* flourish(me, 1.9);
  },
});

/** not a scratch: a bow, to nobody in particular */
alone('bowed', {
  weight: (f) => (f.unhurt ? 0 : 0.6),
  must: (f) => f.unhurt && !f.first,
  *play(f, [me]) {
    middle();
    me.put(...at(0), Y0);
    shot(0, 0, 0.6, 7, 0.08, -0.3);
    drift({ d: 8.5, yaw: Y0 }, 4.4);
    me.pose = (r) => dusting(r, me.animT);
    yield* hold(1.1);
    me.pose = null;
    me.act('bow');
    nameCard(me);
    epilogue(f);
    say('cloth', 0.7, 0.9);
    yield* hold(2, (k) => {
      if (k > 0.3) confetti();
    });
    me.act(null);
    yield* flourish(me, 1.6);
  },
});

// ------------------------------------------------------------ the roof of the Spire
/** there is a hole in the sky the size of the Sun */
alone('skyHole', {
  weight: (f) => (f.spire && f.length !== 'short' ? 4 : 0),
  *play(f, [me]) {
    middle();
    const [x, z] = at(0);
    me.put(...at(0, 1.6), IN);
    me.walk(x, z, 1.3);
    shot(0, 0, 0.6, 15, 0.42, 0.3);
    drift({ d: 11, pitch: 0.2, yaw: Y0 - 0.1 }, 3);
    const light = (k) => {
      fx.shaft(x, 0, z, 1.9, 16, C.gold, 0.26 * Math.min(1, k));
      fx.pool(x, z, 4, C.gold, 0.7 * k);
      fx.lamp(x, 3, z, C.gold, 14, 2.4 * k);
      if (chance(0.6)) fx.mote(x + rand(-1.6, 1.6), rand(0.2, 6), z + rand(-1.6, 1.6), C.gold, 0.08, 2, 1.3);
    };
    say('cloth', 0.6, 0.8);
    yield* hold(2, (k) => {
      night(Math.min(1, k * 2));
      light(k);
    });
    me.pose = (r) => {
      liftLamp(r);
      r.set('head', -0.6);
    };
    onto(me, 1.4, 8, -0.12, -0.5);
    drift({ d: 12, yaw: Y0 - 0.2, pitch: -0.05 }, 2.6);
    say('coat', 0.8, 0.9);
    epilogue(f);
    yield* hold(2.4, (k) => light(1 + k));
    veil(1, 0.6, 'light');
    yield* hold(0.6, () => light(2));
  },
});

/** the whole way up, one floor of light after another, seen from where they stand */
alone('nineFloors', {
  weight: (f) => above(f) * 2,
  *play(f, [me]) {
    middle();
    const [x, z] = at(0);
    me.put(x, z, Y0);
    me.pose = (r) => crossed(r);
    shot(0, 0, 0.2, 10, 0.1, 0.3);
    drift({ pitch: 0.75, d: 17, yaw: Y0 - 0.2 }, 4.2);
    const n = Math.min(9, f.floor || 3);
    epilogue(f);
    for (let i = 0; i < n; i++) {
      fx.wave(x, z, 3 + i * 1.3, i % 2 ? C.ember : C.gold, 0.9, 0.12, 1.2);
      fx.light(x, 1, z, C.ember, 10, 0.3, 3);
      say('kindle', 0.6, 0.75 + i * 0.05);
      yield* hold(3.6 / n);
    }
    me.pose = null;
    nameCard(me);
    onto(me, 0.7, 7, 0.08, -0.2);
    yield* flourish(me, 1.7);
  },
});

/** three floors, and the door opened by itself */
alone('letOut', {
  weight: (f) => (f.spire && f.length === 'short' ? 3 : 0),
  *play(f, [me]) {
    middle();
    me.put(...at(0), IN);
    const [x, z] = at(0, 4.6);
    shot(0, 0.6, 0.6, 10, 0.16, -0.3);
    yield* hold(0.8);
    say('hinge', 1);
    const light = (k) => {
      fx.shaft(x, 0, z, 1.4, 7, COLD, 1.1 * k);
      fx.pool(x, z, 3.4, COLD, 0.7 * k);
      fx.lamp(x, 2, z, COLD, 11, 1.6 * k);
    };
    yield* hold(0.5, light);
    me.face = Y0;
    drift({ d: 7.6, yaw: Y0 }, 1.6);
    yield* hold(1.1, () => light(1));
    nameCard(me);
    speak(me, 'won', 2);
    yield* all(
      flourish(me, 1.6),
      hold(1.6, () => light(1)),
    );
    me.walk(x, z, 3.2);
    yield* hold(1.1, () => light(1));
    veil(1, 0.4);
    yield* hold(0.4);
  },
});

/** for scenes with several heroes */
export { confetti, starsRise, takeTheSun };
