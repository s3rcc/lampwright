// The light is out. Short, all of them: the player has just lost, and wants to see how, not for how long.
// They begin where the hero lies, in the pose of their own fall.
import { G } from '../../core/state.js';
import { rgb, rand, chance, hypot, angOf } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import * as moves from '../../models/moves.js';
import { HEROES } from '../heroes.js';
import { C } from '../combat/colors.js';
import { MOMENT, scene } from './registry.js';
import { join } from './play.js';
import { D, Y0, drift, ease, hold, night, onto, rising, say, spark, tell, veil } from './kit.js';
import { tr } from '../../lang/index.js';

const TIDE = rgb(0x2f7fd0);
const alone = (id, def) => scene(id, { at: [MOMENT.LOST], ...def });
const together = (id, def) => scene(id, { at: [MOMENT.LOST], party: true, ...def });

/** where they fell, as they fell */
const down = (heroes) => {
  for (const d of heroes) {
    d.dead = true;
    d.deadT = d.who.me ? G.player.deadT : 2;
    d.lamp = d.who.me ? 0.5 : 0.25;
  }
};

/** how near it was, or else the line of this scene */
const words = (f, id) => {
  const near = !f.spire && f.realm === 'abyss' && f.boss;
  tell(
    near
      ? tr('scenes.end.near')
      : f.room < 2 && !f.spire && f.realm === 'wood'
        ? tr('scenes.end.early')
        : tr(`scenes.lost.${id}`),
  );
};

/** the lamp gutters, catches once more, and does not again */
alone('gutter', {
  *play(f, [me]) {
    down([me]);
    me.play(moves.lastReach, { at: -0.3 });
    onto(me, 0, 8, 0.32, -0.2);
    drift({ d: 5.6, pitch: 0.2 }, 3);
    words(f, 'gutter');
    yield* hold(2.2, (k) => {
      night(k);
      me.lamp = Math.max(0, (1 - k) * (0.5 + Math.sin(k * 40) * 0.3) + (k > 0.7 && k < 0.78 ? 0.7 : 0));
    });
    me.lamp = 0;
    say('snuff', 1);
    fx.burst({
      n: 6,
      x: me.x,
      z: me.z,
      y: 0.7,
      c: [0.4, 0.4, 0.45],
      kind: 2,
      sp: 0.4,
      up: 1.6,
      grav: -0.4,
      size: 0.5,
      life: 1.4,
      a: 0.5,
    });
    yield* hold(0.5);
    veil(1, 0.5);
    yield* hold(0.5);
  },
});

/** the floor is water, and has been all the time */
alone('undertow', {
  weight: (f) => (f.realm === 'abyss' ? 2 : 1),
  *play(f, [me]) {
    down([me]);
    onto(me, 0.2, 9, 0.3, 0.25);
    D.eye = null; // it stays above while they go under
    drift({ pitch: 0.5, d: 8 }, 3);
    say('lap', 1, 0.8);
    words(f, 'undertow');
    yield* hold(2.8, (k) => {
      night(k * 0.8);
      fx.pool(me.x, me.z, 1 + k * 4, TIDE, 0.9);
      fx.ring(me.x, me.z, 1 + ((k * 4) % 1) * 3, TIDE, 0.5 * (1 - ((k * 4) % 1)), 0.08);
      me.h = -ease(k) * 2.1;
      me.lamp = 0.5 * (1 - k);
      if (chance(0.5)) fx.mote(me.x + rand(-0.6, 0.6), 0.1, me.z + rand(-0.6, 0.6), TIDE, 0.07, 1, 1.4);
    });
    veil(1, 0.5);
    yield* hold(0.5);
  },
});

/** from high above, and what is left of them goes up past it */
alone('starfall', {
  *play(f, [me]) {
    down([me]);
    onto(me, 0, 7, 1.1, 0);
    drift({ d: 17, pitch: 1.35, yaw: Y0 + 0.5 }, 3.4);
    say('cloth', 0.6, 0.8);
    words(f, 'starfall');
    yield* hold(2.9, (k) => {
      night(k * 0.85);
      me.veil = Math.max(0, ease(k) * 1.1 - 0.1);
      me.lamp = 0.5 * (1 - k);
      rising(me.x, me.z, chance(0.5) ? C.gold : C.white, 0.7, 5);
      rising(me.x, me.z, C.gold, 0.4, 8);
    });
    veil(1, 0.4);
    yield* hold(0.4);
  },
});

/** somebody comes with a light. There has always been somebody */
alone('relit', {
  weight: () => 1.3,
  *play(f, [me]) {
    down([me]);
    me.lamp = 0.08;
    const others = Object.values(HEROES).filter((h) => h.id !== me.hid);
    const hero = others[Math.floor(rand(others.length))];
    // from a side where there is floor to come over
    const room = (b) => G.arena.sdf(me.x + Math.sin(b) * 5, me.z + Math.cos(b) * 5);
    const a = [1.3, -1.3, 2.2, -2.2].map((b) => Y0 + b).reduce((b, c) => (room(c) < room(b) - 1 ? c : b));
    const [x, z] = [me.x + Math.sin(a) * 1.35, me.z + Math.cos(a) * 1.35];
    const who = { hid: hero.id, hero, aspect: hero.aspects[0], col: C.gold, name: '' };
    const d = join({ ...who, x: me.x + Math.sin(a) * 5.6, z: me.z + Math.cos(a) * 5.6, yaw: a + Math.PI });
    d.veil = 0.6;
    d.rig.u.uTint.value.setRGB(0.5, 0.5, 0.62);
    d.walk(x, z, 3.3);
    d.look = { x: me.x, z: me.z, y: 0.3 };
    d.spot = { x: me.x, z: me.z, y: 0.2 };
    onto(me, 0.4, 9, 0.18, -0.15);
    drift({ d: 7 }, 3);
    words(f, 'relit');
    yield* hold(1.5, (k) => {
      night(Math.min(0.9, k * 2));
      d.veil = 0.6 * (1 - k);
    });
    d.play(moves.lendLight);
    say('settle', 0.6);
    yield* hold(1);
    say('kindle', 1);
    spark(me.x, 0.6, me.z, C.gold, 12);
    yield* hold(0.7, (k) => {
      me.lamp = 0.08 + k * 1.2;
      night(0.9 - k * 0.4);
    });
    veil(1, 0.4);
    yield* hold(0.4);
  },
});

/** the one who did it, seen from the floor */
alone('conquered', {
  weight: (f) => (f.boss ? 2.5 : 0),
  *play(f, [me]) {
    down([me]);
    const boss = G.bosses?.find((e) => !e.dead);
    const top = boss?.def.h || 4;
    const a = angOf(boss.x - me.x, boss.z - me.z);
    const far = hypot(boss.x - me.x, boss.z - me.z);
    onto(me, 0.1, 6.4, 0.16, 0);
    me.play(moves.lastReach, { at: 0.2, speed: 1.6 });
    yield* hold(0.9);
    me.lamp = 0;
    say('snuff', 0.9);
    const look = { x: me.x + Math.sin(a) * far * 0.8, z: me.z + Math.cos(a) * far * 0.8, h: 0 };
    onto(look, top * 0.45, 9 + top * 2.6, 0.06, -0.12);
    drift({ d: 8 + top * 2.3 }, 2.4);
    words(f, 'conquered');
    yield* hold(1.9, (k) => night(k * 0.6));
    veil(1, 0.5);
    yield* hold(0.5);
  },
});

/** one light after another up the stair */
alone('darkStair', {
  weight: (f) => (f.spire ? 3 : 0),
  *play(f, [me]) {
    down([me]);
    me.play(moves.lastReach, { at: -0.6 });
    onto(me, 0.4, 11, 0.5, 0.2);
    drift({ d: 7 }, 3);
    words(f, 'darkStair');
    for (let i = 0; i < 4; i++) {
      night((i + 1) / 4);
      me.lamp = 0.5 * (1 - (i + 1) / 4);
      say('snuff', 0.9, 1 - i * 0.08);
      yield* hold(0.55);
    }
    veil(1, 0.4);
    yield* hold(0.5);
  },
});

// ------------------------------------------------------------ together
/** from one to the next: everybody is down, and the last lamp is the one that was hoped for longest */
together('allDown', {
  *play(f, heroes) {
    down(heroes);
    tell(tr('scenes.lost.allDown'));
    const T = 2.6 / heroes.length;
    for (const [i, d] of heroes.toReversed().entries()) {
      d.play(moves.lastReach, { at: 0.1, speed: 1.4 });
      onto(d, 0.1, 6.6, 0.3, i % 2 ? 0.25 : -0.25);
      drift({ d: 6 }, T);
      yield* hold(T, (k) => {
        night(((i + k) / heroes.length) * 0.8);
        d.lamp = 0.5 * (1 - k) * (0.7 + Math.sin(k * 30) * 0.3);
      });
      d.lamp = 0;
      say('snuff', 0.9);
    }
    veil(1, 0.6);
    yield* hold(0.6);
  },
});

/** all of them from above, and all their light on its way up */
together('goneUp', {
  *play(f, heroes) {
    down(heroes);
    const x = heroes.reduce((s, d) => s + d.x, 0) / heroes.length;
    const z = heroes.reduce((s, d) => s + d.z, 0) / heroes.length;
    onto({ x, z, h: 0 }, 0, 14, 1, 0);
    drift({ d: 24, pitch: 1.3, yaw: Y0 + 0.4 }, 3.6);
    say('cloth', 0.6, 0.8);
    tell(tr('scenes.lost.goneUp'));
    yield* hold(3, (k) => {
      night(k * 0.85);
      for (const d of heroes) {
        d.veil = Math.max(0, ease(k) * 1.1 - 0.1);
        d.lamp = 0.4 * (1 - k);
        rising(d.x, d.z, d.who.col, 0.6, 6);
      }
    });
    veil(1, 0.5);
    yield* hold(0.5);
  },
});

/** nobody gets up, but a hand goes to the next one's sleeve */
together('sideBySide', {
  *play(f, heroes) {
    down(heroes);
    const [me] = heroes;
    // in the picture they lie closer than they fell
    heroes
      .slice(1)
      .forEach((d, i) =>
        d.put(me.x + 1.3 * (i % 2 ? -1 : 1) * (1 + (i >> 1)), me.z - 1.1 * (i % 2 ? -1 : 1), me.yaw + 0.6 * (i + 1)),
      );
    // each to the next one, and the last back to the one before
    heroes.forEach((d, i) => {
      const next = heroes[i + 1] || heroes[i - 1];
      d.spot = { x: d.x + (next.x - d.x) * 0.55, z: d.z + (next.z - d.z) * 0.55, y: 0.05 };
      d.play(moves.reachOver, { at: -0.3 - i * 0.25 });
    });
    onto(me, 0.1, 10, 0.42, -0.4);
    drift({ yaw: Y0 + 0.2, d: 8 }, 3.2);
    tell(tr('scenes.lost.sideBySide'));
    yield* hold(2.6, (k) => {
      night(k * 0.7);
      for (const d of heroes) d.lamp = 0.45 * (1 - k * 0.8);
    });
    say('cloth', 0.9, 0.9);
    D.each = () => fx.pool(me.x, me.z, 3, C.gold, 0.5);
    yield* hold(0.4);
    veil(1, 0.6);
    yield* hold(0.6);
  },
});
