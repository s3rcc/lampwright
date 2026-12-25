// Off the isle, alone: a few steps, a look back or none, and through. Short, for somebody has just said "go".
import { G } from '../../core/state.js';
import { rgb, rand, chance } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { STATION } from '../../world/isle.js';
import { C } from '../combat/colors.js';
import { neighbours } from './cast.js';
import { MOMENT, scene } from './registry.js';
import { D, IN, Y0, at, drift, guest, hold, onto, rising, say, shot, speak, veil } from './kit.js';
import { crossed, falling, liftLamp } from './flourishes.js';
import { tr } from '../../lang/index.js';

const HOT = rgb(0xff6a24);
/** how far the camera turns at the gate, so that the Great Lamp is not in its way */
const ASIDE = 0.75;
const leave = (id, spire, def) =>
  scene(id, { at: [MOMENT.LEAVE], ...def, weight: (f) => (!!f.spire === spire ? (def.weight?.(f) ?? 1) : 0) });

const about = (k) => {
  const [, x, z] = STATION[k];
  D.o = { x: x + 0.7, z: z + 0.7 };
};

/** into the light, and gone */
function* through(me, c, t = 0.55) {
  const [x, z] = at(0);
  say('coat', 0.8, 0.9);
  fx.wave(x, z, 5, c, 0.6);
  fx.light(x, 2, z, c, 14, 0.7, 5);
  me.walk(x, z, 4.5);
  yield* hold(t, (k) => {
    me.veil = k;
    me.glow = 1 + k * 3;
    rising(x, z, c, 1, 7);
  });
  veil(1, 0.25);
  yield* hold(0.25);
}

leave('lookedBack', false, {
  *play(f, [me]) {
    about('gate');
    me.put(...at(1.2, 4), IN + 0.3);
    me.walk(...at(0.2, 2), 2.4);
    shot(0, 1.6, 0.4, 10, 0.16, ASIDE + 0.15);
    drift({ yaw: Y0 + ASIDE, d: 8 }, 1.8);
    yield* hold(1);
    me.way = null;
    me.pose = (r) => r.set('torso', 0, 0.5, 0) && r.set('head', 0, 0.95, 0);
    speak(me, 'start', 3);
    yield* hold(0.9);
    me.pose = null;
    yield* through(me, C.gold);
  },
});

/** no time for that */
leave('leapt', false, {
  *play(f, [me]) {
    about('gate');
    me.put(...at(5, 3.6), IN + 1);
    me.walk(...at(1, 1.2), 8.5);
    shot(1, 0.8, 0.5, 9, 0.12, ASIDE);
    yield* hold(0.5);
    const [x, z] = at(0);
    const from = { x: me.x, z: me.z };
    me.way = null;
    say('coat', 1);
    me.pose = (r) => {
      falling(r, me.animT);
      r.set('armR', -2.4, 0, -0.3);
    };
    yield* hold(0.42, (k) => {
      me.x = from.x + (x - from.x) * k;
      me.z = from.z + (z - from.z) * k;
      me.h = Math.sin(k * Math.PI * 0.8) * 1.3;
    });
    yield* through(me, C.gold, 0.35);
  },
});

/** whoever is up sees them off */
leave('seenOff', false, {
  weight: () => (neighbours(3).length > 1 ? 1.4 : 0),
  *play(f, [me]) {
    about('gate');
    const all = neighbours(9);
    const first = Math.floor(rand(all.length));
    const folk = [0, 1].map((i) => {
      const side = i ? 3.2 : -3.2;
      return guest(all[(first + i) % all.length], ...at(side, 0.6), Y0 + (i ? -0.7 : 0.7));
    });
    me.put(...at(1.6, 4.2), IN + 0.4);
    me.walk(...at(0, 1.4), 1.8);
    shot(0, 1, 0.6, 12.5, 0.16, ASIDE);
    drift({ d: 11 }, 2);
    folk[0].talk = 1.6;
    folk[1].nod = 0.8;
    G.ui.subtitle(folk[0].c.name, tr(`scenes.leave.folk.${Math.floor(rand(5))}`));
    yield* hold(1.6);
    folk[0].hop = chance(0.4);
    yield* through(me, C.gold);
  },
});

/** the lamp first, then them */
leave('lampFirst', false, {
  *play(f, [me]) {
    about('gate');
    me.put(...at(0, 2.8), IN);
    onto(me, 0.4, 5.4, 0.1, ASIDE);
    drift({ d: 8, yaw: Y0 + ASIDE + 0.15 }, 1.6);
    me.pose = (r) => liftLamp(r, 0.8);
    say('kindle', 0.9);
    yield* hold(1, (k) => (me.lamp = 1 + k * 0.6));
    yield* through(me, C.gold);
  },
});

// ------------------------------------------------------------ up
/** all the way up it, and then all the way down to who is going in */
leave('howHigh', true, {
  weight: () => 1.4,
  *play(f, [me]) {
    about('spire');
    me.put(...at(0.2, 4), IN);
    me.pose = (r) => r.set('head', -0.55);
    shot(0, 0, 15, 44, -0.04, 0.12);
    drift({ y: G.arena.hAt(me.x, me.z) + 0.8, d: 11, pitch: 0.12 }, 1.7);
    yield* hold(1.7);
    me.pose = null;
    if (chance(0.6)) speak(me, 'start', 3);
    me.walk(...at(0), 3.6);
    yield* hold(0.7);
    yield* through(me, HOT);
  },
});

/** it is not going to get any shorter */
leave('unimpressed', true, {
  *play(f, [me]) {
    about('spire');
    me.put(...at(0, 3.4), Y0);
    me.pose = (r) => crossed(r);
    onto(me, 0.7, 6.6, 0.06, -0.3);
    drift({ d: 7.6 }, 2);
    speak(me, 'start', 3);
    yield* hold(1.4);
    me.pose = null;
    me.face = IN;
    yield* hold(0.3);
    yield* through(me, HOT);
  },
});
