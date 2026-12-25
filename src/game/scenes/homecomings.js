// Back on the isle: after a dawn, after the dark, off the Spire, or because somebody turned round halfway.
import { G } from '../../core/state.js';
import { rgb, rand, chance } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { STATION, SPAWN } from '../../world/isle.js';
import { C } from '../combat/colors.js';
import { neighbours } from './cast.js';
import { MOMENT, scene } from './registry.js';
import {
  D,
  IN,
  Y0,
  all,
  at,
  back,
  drift,
  ease,
  guest,
  hold,
  morning,
  nameCard,
  night,
  onto,
  rising,
  say,
  shot,
  spark,
  speak,
  tell,
  veil,
} from './kit.js';
import { crossed, dusting, falling, flourish, kneeling, liftLamp, lying } from './flourishes.js';
import { tr } from '../../lang/index.js';

const HOT = rgb(0xff6a24);
const COLD = rgb(0x6fa8e0);
const PIER = [35.2, 9.6];
const GRAVES = [2.6, 10.6]; // two of them under the wall of the court

/** from: how the run ended */
const home = (id, from, def) =>
  scene(id, { at: [MOMENT.HOME], ...def, weight: (f) => (f.from === from ? (def.weight?.(f) ?? 1) : 0) });

const about = (x, z) => (D.o = { x, z });
/** the picture opens out of the dark, or out of the light */
const wake = (t = 0.7, c = 'dark') => {
  veil(1, 0, c);
  D.wake = [t, c];
};
/** a frame later, so that the browser has seen the dark */
function* opened() {
  yield* hold(0.08);
  veil(0, ...D.wake);
}

/** neighbours in a half circle behind the hero, glad */
const crowd = (n, r) =>
  neighbours(n).map((id, i, all) => {
    const a = Y0 + Math.PI + (i - (all.length - 1) / 2) * 0.62;
    const x = D.o.x + Math.sin(a) * r;
    const z = D.o.z + Math.cos(a) * r;
    return guest(id, x, z, Math.atan2(D.o.x - x, D.o.z - z));
  });

// ------------------------------------------------------------ with the Sun
/** the Great Lamp takes the flame they bring, and stands as high as the house for a moment */
home('flameBrought', 'won', {
  *play(f, [me]) {
    wake(0.8, 'light');
    about(0, 0);
    me.put(...at(1.2, 6.4), IN);
    me.walk(...at(0.4, 3.1), 2.6);
    me.pose = (r) => liftLamp(r);
    me.lamp = 1.4;
    const folk = crowd(4, 5.2);
    shot(0, 1.6, 0.9, 14, 0.2, 0.3);
    drift({ yaw: Y0 - 0.1, d: 12 }, 3.4);
    yield* opened();
    yield* hold(1.3);
    say('kindle', 1, 0.7);
    say('clapping', 0.8);
    fx.wave(0, 0, 9, C.gold, 1);
    fx.light(0, 4, 0, C.gold, 20, 1, 6);
    folk.forEach((n) => {
      n.hop = true;
      n.cheer = 3;
    });
    yield* hold(1.6, (k) => {
      fx.glow(0, 3 + k, 0, 6 * (1 - k * 0.4), C.gold, 0.8 * (1 - k));
      rising(0, 0, C.gold, 1, 9);
      rising(0, 0, C.ember, 1.2, 7);
    });
    me.pose = null;
    me.face = Y0;
    speak(me, 'home', 2);
    yield* hold(0.7);
    yield* back(me);
  },
});

/** everybody who lives here, and nobody asks them to dance twice */
home('feast', 'won', {
  weight: () => (neighbours(3).length > 1 ? 1.4 : 0.3),
  *play(f, [me]) {
    wake(0.6, 'light');
    about(4.6, 4.6);
    const [x, z] = at(0);
    me.put(x, z, Y0).act('jig');
    const folk = crowd(6, 3);
    for (const n of folk) n.hop = chance(0.75);
    shot(0, 0, 0.2, 13, 0.46, 0.35);
    drift({ yaw: Y0 - 0.25, d: 11.5 }, 3.6);
    yield* opened();
    say('clapping', 0.9);
    tell(tr(`scenes.home.won.${Math.floor(rand(3))}`));
    for (let i = 0; i < 8; i++) {
      say('tread', 0.7, 1 + (i % 2) * 0.15);
      if (i === 4) me.act('whirl');
      yield* hold(0.36, () => {
        if (me.emote?.id === 'whirl') me.yaw = me.face += 0.12;
        const [a, b] = at(rand(-3, 3), rand(-2, 2));
        fx.mote(a, rand(2, 4), b, chance(0.5) ? C.gold : C.ember, 0.09, 1.6, -0.8);
      });
    }
    yield* back(me);
  },
});

/** on the end of the pier, to see whether it comes up */
home('pierEnd', 'won', {
  *play(f, [me]) {
    wake(0.9);
    about(...PIER);
    me.put(PIER[0], PIER[1], Y0 - 0.9).act('sit');
    me.emote.t = 2;
    guest('wherry', PIER[0] - 2.6, PIER[1] - 0.4, Y0 - 0.5);
    night(0.7);
    shot(-0.6, 0, 0.4, 9, 0.12, 0.5);
    drift({ d: 14, pitch: 0.2, yaw: Y0 + 0.2 }, 4.2);
    yield* opened();
    say('lap', 0.8);
    tell(tr(`scenes.home.won.${Math.floor(rand(3))}`));
    yield* hold(3.7, (k) => {
      if (k < 0.25) night(0.7 * (1 - k * 4));
      else morning(ease((k - 0.25) / 0.75));
      if (chance(0.3)) fx.mote(PIER[0] + rand(-5, 5), 0.2, PIER[1] + rand(1, 5), C.gold, 0.06, 2, 0.5);
    });
    yield* back(me);
  },
});

/** the first dawn there has been: the whole isle sees it, and the story is told to its end */
home('firstMorning', 'won', {
  must: (f) => !!f.first,
  *play(f, [me]) {
    wake(1.6, 'light');
    about(...PIER);
    me.put(PIER[0], PIER[1], Y0 - 0.5);
    me.lamp = 0.4;
    const verse = (i) => G.ui.verse(tr(`scenes.firstMorning.${i}`));
    night(1);
    shot(-1, 0, 1, 16, 0.12, -0.3);
    drift({ d: 12, yaw: Y0 }, 4);
    yield* opened();
    say('lap', 0.8, 0.9);
    verse(0);
    yield* hold(3.4, (k) => night(1 - k * 0.6));
    // light over the harbour, the garden, the court
    about(0, 0);
    shot(0, 0, 1, 46, 0.42, 0.25);
    drift({ yaw: Y0 - 0.1, d: 54 }, 7.2);
    verse(1);
    yield* hold(3.6, (k) => (k < 0.3 ? night(0.4 * (1 - k / 0.3)) : morning(ease((k - 0.3) / 0.7) * 0.7)));
    verse(2);
    yield* hold(3.4, (k) => morning(0.7 + k * 0.3));
    about(3.4, 3.4);
    me.put(...at(0, 1), Y0);
    me.lamp = 1.2;
    const folk = crowd(6, 3.4);
    shot(0, 0, 0.3, 13, 0.42, -0.25);
    drift({ yaw: Y0 + 0.1, d: 10.5 }, 6.4);
    verse(3);
    say('clapping', 0.9);
    yield* hold(3.2, (k) => {
      morning(1);
      if (k > 0.3) for (const n of folk) n.hop = true;
    });
    G.ui.hideCaption('verse');
    nameCard(me);
    yield* all(
      flourish(me, 2.2),
      hold(2.2, () => morning(1)),
    );
    G.ui.hideCaption('who');
    G.ui.headline(tr('scenes.theEnd'), tr('scenes.theEndSub'));
    me.act('wave');
    yield* hold(3);
    veil(1, 0.7);
    yield* hold(0.75);
    veil(0, 0.6);
    yield* back(me);
  },
});

// ------------------------------------------------------------ without it
/** on their back in front of the Great Lamp, as always */
home('wokenByLamp', 'lost', {
  *play(f, [me]) {
    wake(1);
    about(...SPAWN);
    me.put(...at(0, -0.3), Y0 - 0.9);
    me.pose = (r) => lying(r);
    me.lamp = 0.1;
    shot(0, 0.4, -0.1, 7, 0.5, -0.3);
    drift({ pitch: 0.38, d: 6.4 }, 2.6);
    yield* opened();
    if (chance(0.6)) tell(tr(`scenes.home.lost.${Math.floor(rand(4))}`));
    yield* hold(1.1);
    say('kindle', 0.9, 1.1);
    spark(me.x, 0.6, me.z, C.gold, 8);
    me.poseRate = 6;
    me.pose = (r) => kneeling(r, 0.9);
    me.lamp = 1;
    yield* hold(0.7);
    me.pose = null;
    me.face = Y0;
    yield* hold(0.6);
    if (chance(0.6)) speak(me, 'home', 2);
    yield* back(me);
  },
});

/** the tide brings them back to the pier, and Wherry has a hook */
home('ashore', 'lost', {
  *play(f, [me]) {
    wake(0.9);
    about(...PIER);
    const [x, z] = at(0, 0);
    me.put(x, z, Y0 + 0.7);
    me.pose = (r) => lying(r);
    me.lamp = 0.15;
    const wherry = guest('wherry', ...at(-2.2, -0.4), 0);
    wherry.yaw = Math.atan2(x - wherry.x, z - wherry.z);
    shot(-0.6, 0, 0.2, 9.5, 0.3, 0.2);
    drift({ yaw: Y0 - 0.05, d: 8.5 }, 3);
    yield* opened();
    say('lap', 1);
    fx.wave(x, z, 3.4, COLD, 0.8);
    fx.burst({ n: 18, x, z, y: 0.3, c: COLD, sp: 2.4, up: 4, life: 0.8, size: 0.12 });
    G.ui.subtitle(tr('folk.wherry.name'), tr(`scenes.home.wherry.${Math.floor(rand(3))}`));
    wherry.talk = 1.6;
    yield* hold(1.5);
    wherry.shake = 0.8;
    me.poseRate = 6;
    me.pose = (r) => kneeling(r, 0.95);
    yield* hold(0.6);
    me.pose = (r) => dusting(r, me.animT);
    me.lamp = 1;
    me.face = Y0;
    yield* hold(0.9);
    yield* back(me);
  },
});

/** a grave with their name on it. It has been filled in a good many times */
home('ownGrave', 'lost', {
  weight: (f) => (f.runs > 2 ? 0.8 : 0),
  *play(f, [me]) {
    wake(0.9);
    about(...GRAVES);
    me.put(3.4, 10.9, Math.PI - 0.1);
    me.pose = (r) => r.set('head', 0.35, 0.2, 0);
    shot(-0.4, 0, 0.3, 8.6, 0.24, -0.35);
    drift({ yaw: Y0 - 0.1, d: 7.6 }, 3);
    yield* opened();
    tell(tr(`scenes.home.grave.${Math.floor(rand(3))}`));
    yield* hold(1.3);
    me.pose = (r) => r.set('head', 0.2, Math.sin(me.animT * 7) * 0.35, 0);
    yield* hold(0.9);
    me.pose = null;
    me.face = Y0;
    say('tread', 0.8);
    say('coat', 0.5);
    yield* hold(0.7);
    yield* back(me);
  },
});

/** somebody stands over them, and has an opinion */
home('stoodOver', 'lost', {
  weight: () => (neighbours(9).length > 2 ? 1 : 0),
  *play(f, [me]) {
    wake(0.8);
    about(...SPAWN);
    me.put(...at(0, 0.3), Y0 + 1.2);
    me.pose = (r) => lying(r);
    me.lamp = 0.3;
    const others = neighbours(9).slice(1);
    const id = others[Math.floor(rand(others.length))];
    const n = guest(id, ...at(-1.7, -0.5), 0);
    n.yaw = Math.atan2(me.x - n.x, me.z - n.z);
    shot(-0.6, 0, 0.5, 9, 0.24, 0.25);
    drift({ yaw: Y0, d: 8 }, 3);
    yield* opened();
    n.talk = 1.6;
    G.ui.subtitle(n.c.name, tr(`scenes.home.over.${Math.floor(rand(4))}`));
    yield* hold(1.5);
    n.nod = 0.7;
    me.poseRate = 6;
    me.pose = (r) => kneeling(r, 0.9);
    yield* hold(0.55);
    me.lamp = 1;
    me.pose = null;
    me.face = Y0;
    yield* hold(0.6);
    yield* back(me);
  },
});

// ------------------------------------------------------------ off the Spire
const DOOR = [STATION.spire[1] + 0.9, STATION.spire[2] + 0.9];

/** the door gives them back like something it did not like the taste of */
home('spatOut', 'spill', {
  weight: () => 2,
  *play(f, [me]) {
    wake(0.4);
    about(...DOOR);
    me.put(...at(0), Y0);
    me.veil = 1;
    shot(0, 2.6, 0.6, 12, 0.18, 0.3);
    drift({ yaw: Y0, d: 10.5 }, 3);
    yield* opened();
    yield* hold(0.45, () => fx.lamp(...DOOR.toSpliced(1, 0, 2), HOT, 10, 2));
    say('hinge', 0.9, 1.2);
    say('coat', 0.9);
    const [x, z] = at(0.3, 4.1);
    const [ax, az] = at(0);
    me.veil = 0;
    me.poseRate = 30;
    me.pose = (r) => falling(r, me.animT);
    yield* hold(0.6, (k) => {
      me.x = ax + (x - ax) * k;
      me.z = az + (z - az) * k;
      me.h = Math.sin(k * Math.PI) * 1.5;
      me.pitch = -k * 6.28;
    });
    me.h = me.pitch = 0;
    me.pose = (r) => lying(r);
    onto(me, 0.3, 6.2, 0.3, 0.2);
    drift({ d: 6.8, yaw: Y0, pitch: 0.2 }, 2.4);
    say('settle', 1);
    fx.shake(0.4);
    fx.burst({ n: 12, x, z, y: 0.2, c: [0.35, 0.3, 0.3], kind: 2, sp: 3, up: 1, size: 0.5, life: 0.9, a: 0.5 });
    tell(tr(`scenes.home.spill.${Math.floor(rand(3))}`));
    yield* hold(1);
    me.poseRate = 7;
    me.pose = (r) => kneeling(r, 0.9);
    yield* hold(0.45);
    me.pose = (r) => dusting(r, me.animT);
    yield* hold(0.8);
    yield* back(me);
  },
});

/** set down on the step, almost gently; Cresset has kept the fire in */
home('doorstep', 'spill', {
  *play(f, [me]) {
    wake(0.8);
    about(...DOOR);
    me.put(...at(0.2, 2.6), Y0 - 0.4).act('sit');
    me.emote.t = 2;
    me.lamp = 0.3;
    const c = guest('cresset', ...at(-1.9, 2.2), Y0 + 0.7);
    shot(-0.6, 2.4, 0.4, 8.6, 0.18, -0.3);
    drift({ yaw: Y0 - 0.22, d: 9.4 }, 3);
    yield* opened();
    G.ui.subtitle(c.c.name, tr(`scenes.home.cresset.${Math.floor(rand(3))}`));
    c.talk = 1.5;
    yield* hold(2);
    me.act(null);
    me.lamp = 1;
    yield* hold(0.5);
    yield* back(me);
  },
});

/** out by the front door, on their own feet, and one look back up */
home('walkedOut', 'roof', {
  *play(f, [me]) {
    wake(0.7);
    about(...DOOR);
    me.put(...at(0), Y0);
    me.walk(...at(0, 3.6), 1.9);
    me.veil = 1;
    guest('cresset', ...at(-2.6, 2.6), Y0 + 0.9);
    shot(0, 1, 4, 30, 0.06, 0.2);
    drift({ y: G.arena.hAt(...DOOR) + 1, d: 11, yaw: Y0 - 0.05, pitch: 0.14 }, 2);
    yield* opened();
    yield* hold(1.7, (k) => (me.veil = Math.max(0, 1 - k * 3)));
    me.way = null;
    me.face = IN;
    onto(me, 1, 7.4, 0, -0.1);
    drift({ d: 6.4 }, 2.8);
    tell(tr(`scenes.home.roof.${Math.floor(rand(3))}`));
    me.pose = (r) => {
      crossed(r);
      r.set('head', -0.5);
    };
    yield* hold(1.2);
    me.pose = null;
    me.face = Y0;
    if (chance(0.5)) speak(me, 'home', 2);
    yield* flourish(me, 1.4);
    yield* back(me);
  },
});

// ------------------------------------------------------------ not today
/** out of the gate again, shaking their head */
home('turnedBack', 'quit', {
  *play(f, [me]) {
    wake(0.4);
    about(STATION.gate[1] + 1, STATION.gate[2] + 1);
    me.put(...at(0), Y0);
    me.walk(...at(0.4, 4), 2.2);
    shot(0.4, 1.6, 0.6, 11, 0.16, 0.85); // from the side, past the Great Lamp
    drift({ yaw: Y0 + 0.7, d: 9 }, 2);
    yield* opened();
    if (chance(0.7)) tell(tr(`scenes.home.quit.${Math.floor(rand(3))}`));
    me.pose = (r) => r.add('head', 0.25, Math.sin(me.animT * 6) * 0.35, 0);
    yield* hold(1.5);
    me.way = null;
    yield* back(me);
  },
});
