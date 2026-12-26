// Bodies that act: limbs reach what they are meant to, performances run without a jerk, and feet do not slide.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { clip, plain, sample } from '../../src/models/acting/clip.js';
import { Feet, GAIT, grounded, strideOf } from '../../src/models/acting/feet.js';
import { anglesNear, follow, reachFor } from '../../src/models/acting/limbs.js';
import { EMOTE_CLIPS } from '../../src/models/emotes.js';
import * as moves from '../../src/models/moves.js';
import { SIGNATURES } from '../../src/models/signatures.js';
import { EMOTES } from '../../src/game/emotes.js';
import { HEROES } from '../../src/game/heroes.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);

describe('a limb', () => {
  it('ends where it is told to, and bends to the side it is told to', () => {
    for (const [goal, pole, bends] of [
      [v(0.1, -0.5, 0.2), v(0, 0, 1), 1],
      [v(0.3, 0.2, 0.3), v(1, -1, 0), -1],
      [v(-0.2, -0.3, -0.4), v(0, 0.2, 1), 1],
    ]) {
      const q = new THREE.Quaternion();
      const flex = reachFor(q, goal, 0.43, 0.4, pole, bends);
      const joint = v(0, -0.43, 0).applyQuaternion(q);
      const end = v(0, -0.4, 0)
        .applyAxisAngle(v(1, 0, 0), flex)
        .applyQuaternion(q)
        .add(joint);
      expect(end.distanceTo(goal)).toBeLessThan(0.001);
      const out = joint.clone().addScaledVector(goal, -joint.dot(goal) / goal.lengthSq());
      expect(out.dot(pole)).toBeGreaterThan(0);
    }
  });

  it('is not pulled further than it is long', () => {
    const q = new THREE.Quaternion();
    expect(Math.abs(reachFor(q, v(0, -3, 0), 0.4, 0.4, v(0, 0, 1), 1))).toBeLessThan(0.3);
  });

  it('writes a turn down so that nothing spins from one frame to the next', () => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 3.1, 0, 'YXZ'));
    const [x, y, z] = anglesNear(q, [0.2, -3.15, 0]);
    expect([x, y, z].map((a) => +a.toFixed(3))).toEqual([0.2, -3.183, 0]);
  });

  it('comes to rest where it was sent, however long the frames are', () => {
    for (const dt of [1 / 144, 1 / 60, 1 / 12]) {
      const s = { p: [0], v: [0] };
      for (let t = 0; t < 2; t += dt) follow(s, [1], 15, 0.8, dt);
      expect(s.p[0]).toBeCloseTo(1, 2);
    }
  });
});

describe('a performance', () => {
  it('goes through its keys and leaves the rest to the body', () => {
    const c = clip({
      0: { chest: [0, 0, 0], handL: null },
      1: { chest: [1, 0, 0] },
      2: { handL: ['chest', 0.2, 0, 0] },
    });
    expect(plain(sample(c, 1).chest)).toEqual([1, 0, 0]);
    expect(plain(sample(c, 0).handL)).toBe(null);
    expect(sample(c, 1).handL.map((l) => l.w)).toEqual([0.5, 0.5]);
    expect(plain(sample(c, 9).handL)).toEqual([0.2, 0, 0]);
    expect(sample(c, 0).head).toBeUndefined();
  });

  const all = Object.entries({ ...EMOTE_CLIPS, ...SIGNATURES, ...moves }).filter(([, c]) => c.tracks);

  it.each(all.filter(([, c]) => c.loop !== undefined))('%s goes round without a jerk', (_, c) => {
    const [a, b] = [sample(c, c.time - 0.0005), sample(c, c.time + 0.0005)];
    for (const part in a) {
      const [p, q] = [plain(a[part]), plain(b[part])];
      if (p && q) p.forEach((x, i) => expect(Math.abs(x - q[i]), part).toBeLessThan(0.02));
    }
  });

  it.each(all)('%s says numbers only', (_, c) => {
    for (let t = 0; t <= c.time; t += 0.05) {
      for (const lines of Object.values(sample(c, t))) {
        for (const { v: at, w } of lines) expect([...at, w].every(Number.isFinite)).toBe(true);
      }
    }
  });

  it('is as long as the emote it belongs to, and goes on where that goes on', () => {
    for (const [id, { time }] of Object.entries(EMOTES)) {
      const c = EMOTE_CLIPS[id];
      expect(c.loop !== undefined || c.time <= time + 0.05, id).toBe(true);
      if (!time) expect(c.loop, id).toBeDefined();
    }
  });

  it('there is a signature for every hero', () => {
    expect(Object.keys(SIGNATURES).sort()).toEqual(Object.keys(HEROES).sort());
  });
});

describe('feet', () => {
  const HOME = [
    [0.12, 0, 0.1],
    [-0.12, 0, -0.1],
  ];
  const LEG = 0.83;
  /** walks for some seconds. see: called every frame with the feet and the body */
  const walk = (hid, speed, seconds, see) => {
    const feet = new Feet(HOME, GAIT[hid]);
    const o = { x: 0, z: 0, yaw: 0, scale: 1, leg: LEG, vx: 0, vz: speed, going: true };
    for (let t = 0; t < seconds; t += 1 / 60) {
      o.z += speed / 60;
      feet.tick({ ...o }, 1 / 60);
      see(feet, o, t);
    }
    return { feet, o };
  };

  it.each(Object.keys(GAIT))('of %s carry the weight without sliding, and are never left behind', (hid) => {
    for (const speed of [1.2, 2.4, 4.5]) {
      let was = null;
      walk(hid, speed, 3, (feet, o) => {
        const now = feet.both.map((f) => ({ z: f.z, down: !f.go }));
        if (was) now.forEach((f, i) => f.down && was[i].down && expect(f.z).toBe(was[i].z));
        expect(now.some((f) => f.down) || speed > 2).toBe(true);
        for (const f of now) expect(Math.abs(f.z - o.z)).toBeLessThan(strideOf(speed, LEG, GAIT[hid].long) * 0.5);
        was = now;
      });
    }
  });

  it('are longer on the floor the slower the walk', () => {
    expect(grounded(1)).toBeGreaterThan(0.5);
    expect(grounded(5)).toBeLessThan(0.5);
  });

  it('come home when the walk is over, and go round with somebody who turns on the spot', () => {
    const { feet, o } = walk('maren', 2, 1, () => {});
    const stand = { ...o, vx: 0, vz: 0, going: false };
    const far = () => feet.both.map((f, i) => Math.hypot(f.x - feet.spot(i)[0], f.z - feet.spot(i)[1]));
    for (let i = 0; i < 180; i++) feet.tick({ ...stand }, 1 / 60);
    expect(Math.max(...far())).toBeLessThan(0.1);
    for (let i = 0; i < 180; i++) feet.tick({ ...stand, yaw: Math.PI * Math.min(1, i / 40) }, 1 / 60);
    expect(Math.max(...far())).toBeLessThan(0.1);
    expect(feet.both.every((f) => !f.go && f.up === 0)).toBe(true);
  });
});
