// The first thing anybody sees of the isle: what happened to the Sun, who went after it, and who is left.
import { G } from '../../core/state.js';
import { rand, chance } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { SPAWN, STATION } from '../../world/isle.js';
import { C } from '../combat/colors.js';
import { MOMENT, scene } from './registry.js';
import { D, Y0, back, drift, ease, hold, lens, nameCard, night, onto, say, shot, spark, speak, veil } from './kit.js';
import * as moves from '../../models/moves.js';
import { flourish } from './flourishes.js';
import { tr } from '../../lang/index.js';

const VERSE = 3.3; // seconds to read one

scene('drowned', {
  at: [MOMENT.PROLOGUE],
  *play(f, [me]) {
    const about = (x, z) => (D.o = { x, z });
    /** one picture with one verse, out of the dark and into it */
    const page = function* (i, k = 1) {
      G.ui.verse(tr(`scenes.prologue.${i}`));
      veil(0, 0.6);
      night(k);
      yield* hold(VERSE - 0.5);
      veil(1, 0.45);
      yield* hold(0.5);
    };
    veil(1, 0);
    night(1);
    me.veil = 1;
    // the sea, and an empty pier
    about(32, 9.6);
    shot(0, 0, 0.6, 22, 0.16, -0.4);
    drift({ yaw: Y0 - 0.15, d: 19 }, VERSE);
    say('lap', 0.9, 0.8);
    yield* hold(0.1);
    yield* page(0);
    // the graves
    about(-9.4, 17.6);
    shot(0, 0, 0.2, 12, 0.24, 0.4);
    drift({ yaw: Y0 + 0.15 }, VERSE);
    yield* page(1);
    // the way down
    about(STATION.gate[1], STATION.gate[2]);
    shot(0, 0, 1.2, 13, 0.08, 0.9);
    drift({ d: 8.5, yaw: Y0 + 0.7 }, VERSE);
    say('hinge', 0.7, 0.8);
    yield* page(2, 0.8);
    // and somebody in front of the only fire there is
    about(...SPAWN);
    me.veil = 0;
    me.put(SPAWN[0] - 0.1, SPAWN[1] - 0.1, Y0 - 0.5);
    me.lamp = 0;
    me.play(moves.kneel, { at: 2 });
    onto(me, 0.3, 7, 0.14, 0.2);
    drift({ d: 6, yaw: Y0 }, 3);
    G.ui.verse(tr('scenes.prologue.3'));
    veil(0, 0.8);
    yield* hold(2.4, (k) => {
      night(1 - k * 0.3);
      if (chance(0.2)) fx.mote(me.x + rand(-1, 1), 0.3, me.z + rand(-1, 1), C.gold, 0.06, 1.6, 1);
    });
    G.ui.hideCaption('verse');
    say('kindle', 1);
    spark(me.x, 0.9, me.z, C.gold, 18);
    me.play(moves.arise);
    yield* hold(1, (k) => {
      me.lamp = ease(k);
      night(0.7 * (1 - k));
    });
    me.face = Y0;
    me.look = lens(me);
    nameCard(me);
    speak(me, 'start', 3);
    yield* flourish(me, 2);
    yield* back(me);
  },
});
