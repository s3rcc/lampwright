// A body that acts. It takes the pose of the frame (models/player.js) and the performance that lies over it (clip.js) and
// gives them weight: joints follow one after another and swing past a little, the hips come down until the feet reach the
// floor, hands go where they are meant to, and cloth, hair and the lantern trail behind.
// It writes finished angles into the rig, so nothing else has to know: not the rig, and not a friend's game.
import * as THREE from 'three';
import { angDiff, clamp, lerp, noise1 } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { plain, sample } from './clip.js';
import { Feet, GAIT, rolled } from './feet.js';
import { anglesNear, follow, reachFor } from './limbs.js';

const S = Math.sin;
const K = Math.cos;
const SIDES = [
  ['L', 1],
  ['R', -1],
];
/** how fast each joint follows, and how little it swings past. The further from the hips, the later */
const WEIGHT = {
  hips: [17, 0.92],
  torso: [15, 0.82],
  head: [12.5, 0.74],
  armL: [14.5, 0.8],
  armR: [14.5, 0.8],
  foreL: [13, 0.7],
  foreR: [13, 0.7],
  wL: [13, 0.78],
  wR: [13, 0.78],
  legL: [15, 0.88],
  legR: [15, 0.88],
  shinL: [14, 0.8],
  shinR: [14, 0.8],
};
const HAND = [19, 0.76];
const RUNNING = 2.4; // a run is quicker than all that weight would let it be
const CLOTH = [8.5, 0.34];
const DIP = 0.16; // metres the hips go down in a stride, at most
const ALONG_BACK = -1.35; // the first piece of a scarf that lies on it
const COAT = 0.74; // from the hips to its hem

/** who can lean on their weapon, and which way it points then */
const LEANS = { maren: [0.08, 1, 0.12], bram: [0, -1, 0.12], nerys: [0.1, 1, 0.08], morrow: [0.05, 1, 0.06] };

const V = () => new THREE.Vector3();
const Q = () => new THREE.Quaternion();
const E = new THREE.Euler();
const M = new THREE.Matrix4();
const turnOf = (r, out) => out.setFromEuler(E.set(r[0], r[1], r[2], 'YXZ'));
const spring = (n) => ({ p: new Array(n).fill(0), v: new Array(n).fill(0) });
const [v1, v2, v3, v4] = [V(), V(), V(), V()];
const [q1, q2, q3] = [Q(), Q(), Q()];

/** ankle over the floor in standing, as part of a leg */
const ANKLE = 0.09;
const THIGH = 0.43;
const SHIN = 0.4;

export class Body {
  /** fresh: there was nothing before this frame, so the first pose is taken as it is */
  constructor(r, hid, fresh = false) {
    this.fresh = fresh;
    const o = (n) => r.bones[r.ix[n]].o;
    this.hid = hid;
    this.rig = r;
    // measured against Maren
    this.l = o('hips')[1] / 0.92;
    this.w = o('armL')[0] / 0.25;
    this.t = o('head')[1] / 0.62;
    this.a = -o('foreL')[1] / 0.3;
    this.hip = o('legL')[0] / 0.12;
    this.arm = 0.6 * this.a;
    this.leg = (THIGH + SHIN) * this.l;
    this.floats = !GAIT[hid]; // nothing under the robe
    this.bones = Object.keys(WEIGHT)
      .filter((n) => r.ix[n] !== undefined)
      .map((n) => {
        const b = r.bones[r.ix[n]];
        return { n, b, turn: { p: [...b.r], v: [0, 0, 0] }, at: { p: [...b.pc], v: [0, 0, 0] } };
      });
    this.hands = SIDES.map(() => ({ on: spring(1), at: spring(3), tool: spring(1), live: false }));
    this.keyed = SIDES.map(() => ({ on: spring(1), at: spring(5) }));
    this.held = spring(1); // how much the floor holds the feet
    this.own = SIDES.map(() => null); // where it held them last
    this.cloth = { skB: spring(3), hair: spring(3), lamp: spring(3), sc1: spring(3) };
    this.walk = spring(1);
    this.t0 = hid.length * 3.7; // nobody breathes in time with anybody
    this.feet = null;
    this.was = null;
    this.moved = [0, 0, 0];
    this.gone = 0;
    this.grip = V();
    this.lantern = V(); // where its light is, in the body's own space
    this.lit = spring(1); // 1: the lantern is in the hand
    this.P = { hips: V(), torso: V(), head: V(), lamp: V() };
    this.R = { hips: Q(), torso: Q(), head: Q() };
  }

  /** where the feet are in standing: taken once from that pose. stand: sets it on the rig */
  measure(stand) {
    const r = this.rig;
    const kept = r.bones.map((b) => [...b.t, ...b.pt]);
    const was = r.bones.map((b) => [...b.r, ...b.pc]);
    stand(r);
    const home = SIDES.map(([n]) => {
      const t = (b) => r.bones[r.ix[b]].t;
      const at = r.bones[r.ix.hips].pt;
      const leg = r.bones[r.ix['leg' + n]];
      v1.set(0, -SHIN * this.l, 0).applyQuaternion(turnOf(t('shin' + n), q2));
      v1.y -= THIGH * this.l;
      v1.applyQuaternion(turnOf(leg.t, q2))
        .add(v2.set(...leg.o))
        .applyQuaternion(turnOf(t('hips'), q1));
      return [v1.x + at[0], v1.z + at[2], clamp(leg.t[1] + t('hips')[1], -0.5, 0.5)];
    });
    // and where the hand is that leans on a weapon
    const [arm, fore] = [r.bones[r.ix.armR], r.bones[r.ix.foreR]];
    for (const n of ['hips', 'torso', 'head']) {
      const b = r.bones[r.ix[n]];
      b.r = [...b.t];
      b.pc = [...b.pt];
    }
    this.trunk(r);
    this.grip
      .set(0, -0.3 * this.a, 0)
      .applyQuaternion(turnOf(fore.t, q2))
      .add(v2.set(...fore.o));
    this.grip.applyQuaternion(turnOf(arm.t, q2)).add(v2.set(...arm.o));
    this.grip.applyQuaternion(this.R.torso).add(this.P.torso);
    r.bones.forEach((b, i) => {
      b.r = was[i].slice(0, 3);
      b.pc = was[i].slice(3);
      b.t = kept[i].slice(0, 3);
      b.pt = kept[i].slice(3);
    });
    this.feet = new Feet(home, GAIT[this.hid] || GAIT.maren);
  }

  /**
   * p: whose body it is (x, z, yaw, hero.size). clip and t: what they perform, and since when. o.aloft: nothing under the
   * feet. o.deck: they stand on something that moves. o.down: they lie where they fell. o.going: on the way somewhere
   */
  frame(r, p, clip, t, dt, o = {}) {
    if (dt <= 0) return;
    this.gone += dt;
    const wish = clip ? sample(clip, t) : {};
    const crisp = plain(wish.crisp)?.[0] ?? (o.run ? RUNNING : 1);
    const root = { x: p.x, z: p.z, yaw: p.yaw, scale: p.hero?.size || 1 };
    root.leg = this.leg * root.scale;
    this.speed(root, p, dt);
    this.wishes(r, wish, p, o);
    this.settle(crisp, dt);
    const stand = !o.aloft && !o.down && !this.floats;
    follow(this.walk, [stand && o.going ? 1 : 0], 9, 1, dt);
    if (stand) this.feet.tick({ ...root, vx: this.vx, vz: this.vz, going: o.going }, dt);
    else this.feet.set = false;
    this.stroll(r);
    const soles = this.soles(wish, root, stand, o, dt);
    this.sink(r, soles);
    this.trunk(r);
    soles.forEach((f, i) => this.legTo(r, i, f, wish));
    this.reachOut(r, wish, p, root, crisp, dt);
    this.trail(r, root, wish, dt);
    this.carry(r, wish, dt);
    for (const b of r.bones) {
      for (let i = 0; i < 3; i++) {
        b.t[i] = b.r[i];
        b.pt[i] = b.pc[i];
      }
    }
  }

  speed(root, p, dt) {
    const w = this.was || { ...root, h: p.h || 0 };
    const vx = (root.x - w.x) / dt;
    const vz = (root.z - w.z) / dt;
    const far = Math.abs(vx) + Math.abs(vz) > 30; // put somewhere else
    this.vx = far ? 0 : vx;
    this.vz = far ? 0 : vz;
    this.vy = clamp(((p.h || 0) - w.h) / dt, -12, 12);
    this.turn = clamp(angDiff(w.yaw, root.yaw) / dt, -12, 12);
    this.was = { ...root, h: p.h || 0 };
  }

  /** what the performance says about hips, chest and head goes over the pose, and a little life over both */
  wishes(r, wish, p, o) {
    const over = (n, part, k = 1) => {
      const l = wish[part];
      if (!l) return;
      const b = r.bones[r.ix[n]];
      const to = part === 'hips' ? b.pt : b.t;
      for (let c = 0; c < 3; c++) {
        let v = 0;
        for (const q of l) v += q.w * (q.space ? q.v[c] * k : to[c]);
        to[c] = v;
      }
    };
    over('hips', 'hips', this.l);
    over('hips', 'lean');
    over('torso', 'chest');
    over('head', 'head');
    const t = this.gone + this.t0;
    const k = o.down ? 0.3 : 1;
    const breath = S(t * 1.75) * 0.02 * k;
    r.add('torso', breath, noise1(t * 0.45, 3) * 0.035 * k, noise1(t * 0.38, 7) * 0.02 * k);
    r.add(
      'head',
      -breath * 0.7 + noise1(t * 0.5, 11) * 0.035 * k,
      noise1(t * 0.4, 17) * 0.07 * k,
      noise1(t * 0.3, 23) * 0.03 * k,
    );
    const hips = r.bones[r.ix.hips].pt;
    hips[0] += noise1(t * 0.32, 31) * 0.012 * k;
    // the eyes arrive first, then the shoulders, then the feet
    const look = this.gaze(p);
    if (!look || o.down) return;
    r.add('head', look[1] * 0.7, look[0] * 0.62, 0);
    r.add('torso', look[1] * 0.2, look[0] * 0.3, 0);
  }

  /** [to the left, down] from straight ahead to where they look: at a point, or to where they are about to turn */
  gaze(p) {
    const l = p.look;
    let yaw = angDiff(p.yaw, p.face ?? p.yaw) * 0.6;
    let down = 0;
    if (l) {
      const [dx, dz] = [l.x - p.x, l.z - p.z];
      yaw = angDiff(p.yaw, Math.atan2(dx, dz));
      if (Math.abs(yaw) > 2.4) yaw = 0;
      down = -Math.atan2((l.y ?? 1.4 + (l.h || 0)) - 1.45 - (p.h || 0), Math.hypot(dx, dz));
    }
    return [clamp(yaw, -1.25, 1.25), clamp(down, -0.9, 0.7)];
  }

  settle(crisp, dt) {
    for (const { n, b, turn, at } of this.bones) {
      if (this.fresh) {
        turn.p = [...b.t];
        at.p = [...b.pt];
      }
      const [w, z] = WEIGHT[n];
      const q = Math.min(60, w * crisp);
      follow(turn, b.t, q, z, dt);
      follow(at, b.pt, q, 0.95, dt);
      for (let i = 0; i < 3; i++) {
        b.r[i] = turn.p[i];
        b.pc[i] = at.p[i];
      }
    }
    this.fresh = false;
  }

  /** the rest of the body goes along with the feet */
  stroll(r) {
    const k = this.walk.p[0];
    if (k < 0.01) return;
    const g = this.feet.sway();
    const add = (n, x, y, z) => {
      const b = r.bones[r.ix[n]].r;
      b[0] += x * k;
      b[1] += y * k;
      b[2] += z * k;
    };
    const hips = r.bones[r.ix.hips].pc;
    hips[0] += g.side * k * this.l;
    hips[1] += g.up * k;
    add('hips', g.lean, g.yaw, g.roll);
    add('torso', g.lean * 0.3, g.chest, -g.roll * 1.3);
    add('head', -g.lean * 1.1, -(g.chest + g.yaw) * 0.85, g.roll * 0.4);
    add('armL', g.arm, 0, 0);
    add('foreL', -0.12 - 0.35 * (1 - g.fore), 0, 0);
    add('armR', -g.arm * 0.5, 0, 0);
    add('foreR', -0.2 * g.fore, 0, 0);
  }

  /** for each foot: ankle in the body's own space, how it is rolled and turned, and how much of that is meant */
  soles(wish, root, stand, o, dt) {
    const s = S(root.yaw);
    const c = K(root.yaw);
    // the floor takes them quickly, and lets go of them little by little
    if (stand && this.begun) follow(this.held, [1], 34, 1, dt);
    else if (stand) this.held.p[0] = 1;
    else follow(this.held, [0], 14, 1, dt);
    this.begun = true;
    const held = clamp(this.held.p[0], 0, 1);
    return SIDES.map(([n, side], i) => {
      const f = this.feet.both[i];
      const key = this.keyed[i];
      const l = wish['foot' + n];
      let on = 0;
      const at = [0, 0, 0, 0, 0];
      for (const q of l || []) {
        if (!q.space) continue;
        on += q.w;
        q.v.forEach((v, j) => (at[j] += v * q.w));
      }
      if (on > 0.01) {
        const goal = at.map((v) => v / on);
        if (key.on.p[0] < 0.02) {
          key.at.p = [...goal];
          key.at.v.fill(0);
        }
        follow(key.at, goal, 26, 0.95, dt);
      }
      follow(key.on, [on], 16, 1, dt);
      const w = clamp(key.on.p[0], 0, 1);
      const floor = o.deck || !stand ? 0 : clamp(fx.H(f.x, f.z) - fx.H(root.x, root.z), -0.3, 0.3) / root.scale;
      const [up, on2] = rolled(f.pitch, ANKLE * this.l);
      const dx = (f.x - root.x) / root.scale;
      const dz = (f.z - root.z) / root.scale;
      if (stand) {
        this.own[i] = {
          x: dx * c - dz * s,
          y: up + f.up / root.scale + floor,
          z: dx * s + dz * c + on2,
          pitch: f.pitch,
          turn: angDiff(root.yaw, f.yaw),
        };
      }
      const [out, high, ahead, pitch = 0, turn = 0] = key.at.p;
      const [ku, kz] = rolled(pitch, ANKLE * this.l);
      const mine = { x: side * out * this.l, y: high * this.l + ku, z: ahead * this.l + kz, pitch, turn: side * turn };
      const own = this.own[i];
      if (!own || held < 0.01) return { ...mine, w };
      const mix = (k) => lerp(own[k], mine[k], w);
      const all = w + (1 - w) * held;
      return { x: mix('x'), y: mix('y'), z: mix('z'), pitch: mix('pitch'), turn: mix('turn'), w: all };
    });
  }

  /** the hips come down until both feet reach: that is what bends the knees */
  sink(r, soles) {
    const b = r.bones[r.ix.hips];
    turnOf(b.r, q1);
    let low = 0;
    soles.forEach((f, i) => {
      if (f.w < 0.5) return;
      const leg = r.bones[r.ix['leg' + SIDES[i][0]]];
      v1.set(...leg.o).applyQuaternion(q1);
      const dx = v1.x + b.pc[0] - f.x;
      const dz = v1.z + b.pc[2] - f.z;
      const long = this.leg * 0.985;
      const most = f.y + Math.sqrt(Math.max(0.01, long * long - dx * dx - dz * dz));
      low = Math.max(low, (v1.y + b.o[1] + b.pc[1] - most) * f.w);
    });
    // whoever walks is not dragged down by a foot that is late: it comes off the floor
    b.pc[1] -= lerp(low, Math.min(low, DIP * this.l), clamp(this.walk.p[0], 0, 1));
  }

  /** where hips, chest and head are now */
  trunk(r) {
    let [at, turn] = [null, null];
    for (const n of ['hips', 'torso', 'head']) {
      const b = r.bones[r.ix[n]];
      this.P[n].set(b.o[0] + b.pc[0], b.o[1] + b.pc[1], b.o[2] + b.pc[2]);
      turnOf(b.r, this.R[n]);
      if (at) {
        this.P[n].applyQuaternion(turn).add(at);
        this.R[n].premultiply(turn);
      }
      at = this.P[n];
      turn = this.R[n];
    }
    const lamp = r.bones[r.ix.lamp].o;
    this.P.lamp
      .set(lamp[0], lamp[1] - 0.12, lamp[2])
      .applyQuaternion(this.R.hips)
      .add(this.P.hips);
  }

  legTo(r, i, f, wish) {
    const [n, side] = SIDES[i];
    const leg = r.bones[r.ix['leg' + n]];
    const shin = r.bones[r.ix['shin' + n]];
    const foot = r.bones[r.ix['foot' + n]];
    this.knee ||= [V(), V()];
    q1.copy(this.R.hips).invert();
    v1.set(...leg.o)
      .applyQuaternion(this.R.hips)
      .add(this.P.hips);
    const hip = v4.copy(v1);
    v1.set(f.x, f.y, f.z).sub(hip).applyQuaternion(q1);
    const k = plain(wish['knee' + n]);
    if (k) v2.set(side * k[0], k[1], k[2]);
    else v2.set(S(f.turn) * 0.7 + side * 0.06, 0.12, 1);
    v2.applyQuaternion(q1);
    const bend = reachFor(q2, v1, THIGH * this.l, SHIN * this.l, v2, 1);
    turnOf(leg.r, q3).slerp(q2, f.w);
    leg.r = anglesNear(q3, [...leg.r]);
    shin.r = [lerp(shin.r[0], bend, f.w), 0, 0];
    this.knee[i]
      .set(0, -THIGH * this.l, 0)
      .applyQuaternion(q3)
      .applyQuaternion(this.R.hips)
      .add(hip);
    if (!foot) return;
    // the sole, seen from the shin
    q2.copy(this.R.hips).multiply(q3).multiply(turnOf(shin.r, q1)).invert();
    q2.multiply(q1.setFromEuler(E.set(f.pitch, f.turn, 0, 'YXZ')));
    foot.r = anglesNear(q2, [...foot.r]).map((v) => v * f.w);
  }

  /** a hand's place in the body's own space. side: 1 left */
  place(space, [out, up, ahead], i, p, root) {
    const [n, side] = SIDES[i];
    const { P, R, rig } = this;
    const from = (o, turn, x, y, z) => v1.set(x, y, z).applyQuaternion(turn).add(o);
    if (space === 'arm') {
      const sh = rig.bones[rig.ix['arm' + n]].o;
      const a = this.arm;
      return from(P.torso, R.torso, sh[0] + side * out * a, sh[1] + up * a, sh[2] + ahead * a);
    }
    if (space === 'chest') return from(P.torso, R.torso, side * out * this.w, up * this.t, ahead);
    if (space === 'head') return from(P.head, R.head, side * out, up, ahead);
    if (space === 'hips') return from(P.hips, R.hips, side * out * this.hip, up, ahead);
    if (space === 'lamp') return from(P.lamp, R.hips, side * out, up, ahead);
    if (space === 'staff') return v1.copy(this.grip).add(v2.set(side * out, up, ahead));
    if (space === 'knee') return v1.copy(this.knee[i]).add(v2.set(side * out, up, ahead));
    if (space === 'spot' && p.spot) {
      const [dx, dz] = [p.spot.x - root.x, p.spot.z - root.z];
      const [s, c] = [S(root.yaw), K(root.yaw)];
      const y = (p.spot.y || 0) - (p.h || 0);
      return v1
        .set(dx * c - dz * s, y, dx * s + dz * c)
        .divideScalar(root.scale)
        .add(v2.set(side * out, up, ahead));
    }
    return v1.set(side * out * this.l, up * this.l, ahead * this.l); // 'floor', and anything unknown
  }

  reachOut(r, wish, p, root, crisp, dt) {
    const t = this.gone + this.t0;
    SIDES.forEach(([n, side], i) => {
      const h = this.hands[i];
      const l = (wish['hand' + n] || []).filter((q) => q.space && (q.space !== 'staff' || LEANS[this.hid]));
      const on = l.reduce((s, q) => s + q.w, 0);
      follow(h.on, [on], 13, 1, dt);
      const w = clamp(h.on.p[0], 0, 1);
      const arm = r.bones[r.ix['arm' + n]];
      const fore = r.bones[r.ix['fore' + n]];
      const sh = v4.set(arm.o[0] + arm.pc[0], arm.o[1] + arm.pc[1], arm.o[2] + arm.pc[2]);
      sh.applyQuaternion(this.R.torso).add(this.P.torso);
      if (on > 0.01) {
        v3.set(0, 0, 0);
        for (const q of l) v3.addScaledVector(this.place(q.space, q.v, i, p, root), q.w / on);
        const goal = [
          v3.x + noise1(t * 0.6, 41 + i) * 0.012,
          v3.y + noise1(t * 0.5, 47 + i) * 0.014,
          v3.z + noise1(t * 0.55, 53 + i) * 0.012,
        ];
        if (!h.live) {
          // from where the hand is now
          v3.set(0, -0.3 * this.a, 0)
            .applyQuaternion(turnOf(fore.r, q2))
            .add(v2.set(...fore.o));
          v3.applyQuaternion(turnOf(arm.r, q2)).applyQuaternion(this.R.torso).add(sh);
          h.at.p = [v3.x, v3.y, v3.z];
          h.at.v.fill(0);
          h.live = true;
        }
        follow(h.at, goal, Math.min(70, HAND[0] * crisp), HAND[1], dt);
      } else if (w < 0.02) h.live = false;
      if (w > 0.01 && h.live) {
        const inv2 = q1.copy(this.R.torso).invert();
        v1.set(...h.at.p)
          .sub(sh)
          .applyQuaternion(inv2);
        const e = plain(wish['elbow' + n]);
        if (e) v2.set(side * e[0], e[1], e[2]);
        else v2.set(side * 0.55, -0.9, -0.45);
        const bend = reachFor(q2, v1, 0.3 * this.a, 0.3 * this.a, v2, -1);
        turnOf(arm.r, q3).slerp(q2, w);
        arm.r = anglesNear(q3, [...arm.r]);
        turnOf(fore.r, q3).slerp(q2.setFromEuler(E.set(bend, 0, 0, 'YXZ')), w);
        fore.r = anglesNear(q3, [...fore.r]);
      }
      this.wield(r, n, side, wish, dt, h);
    });
  }

  /** the weapon points where the performance says, however the arm got there */
  wield(r, n, side, wish, dt, h) {
    const hand = r.bones[r.ix['w' + n]];
    const l = wish['tool' + n];
    // whoever leans on it does so whatever the rest of them is about
    const leans = n === 'R' && (wish.handR || []).some((q) => q.space === 'staff') && LEANS[this.hid];
    const to = plain(l) || leans;
    follow(h.tool, [to ? (leans ? 1 : l[l.length - 1].w) : 0], 12, 1, dt);
    if (!to || h.tool.p[0] < 0.01) return;
    q2.copy(this.R.torso)
      .multiply(turnOf(r.bones[r.ix['arm' + n]].r, q3))
      .multiply(turnOf(r.bones[r.ix['fore' + n]].r, q3))
      .invert();
    v1.set(side * to[0], to[1], to[2]).normalize();
    v2.set(0, 1, 0);
    if (Math.abs(v1.y) > 0.9) v2.set(0, 0, v1.y > 0 ? -1 : 1);
    v3.crossVectors(v2, v1).normalize();
    v2.crossVectors(v1, v3);
    q2.multiply(q3.setFromRotationMatrix(M.makeBasis(v3, v2, v1)));
    turnOf(hand.r, q3).slerp(q2, clamp(h.tool.p[0], 0, 1));
    hand.r = anglesNear(q3, [...hand.r]);
  }

  /** what hangs on them comes along a moment later */
  trail(r, root, wish, dt) {
    const s = S(root.yaw);
    const c = K(root.yaw);
    const [x, y, z] = r.bones[r.ix.hips].pc;
    const own = [x - this.moved[0], y - this.moved[1], z - this.moved[2]].map((v) => clamp(v / dt, -4, 4));
    this.moved = [x, y, z];
    const ahead = clamp(this.vx * s + this.vz * c + own[2], -6, 6);
    const left = clamp(this.vx * c - this.vz * s + own[0], -6, 6);
    const up = clamp(this.vy + own[1], -9, 9);
    const nod = r.bones[r.ix.head].r;
    const shake = clamp((nod[1] - (this.nod ?? nod[1])) / dt, -8, 8);
    this.nod = nod[1];
    // a coat does not go through the floor
    const high = this.P.hips.y;
    const lean = r.bones[r.ix.hips].r[0];
    const spread = high < COAT ? Math.acos(clamp((high - 0.05) / COAT, 0, 1)) : 0;
    const back =
      Math.max(0.06 + ahead * 0.11 - up * 0.14, spread - Math.max(0, lean) * 0.6) + (plain(wish.skirt)?.[0] || 0);
    const swing = (n, goal) => {
      const b = r.bones[r.ix[n]];
      if (!b) return;
      const p = follow(this.cloth[n], goal, CLOTH[0], CLOTH[1], dt);
      b.r = [clamp(p[0], -0.6, 1.7), p[1], p[2]];
    };
    swing('skB', [back, -this.turn * 0.05, -left * 0.09 - this.turn * 0.03]);
    swing('hair', [0.04 + ahead * 0.1 - up * 0.12 - nod[0] * 0.35, 0, -left * 0.08 - (shake + this.turn) * 0.07]);
    swing('lamp', [-ahead * 0.09 - lean * 0.8, 0, -left * 0.12 - this.turn * 0.04]);
    const thigh = Math.max(0, ...SIDES.map(([n]) => -r.bones[r.ix['leg' + n]].r[0]));
    const front = r.bones[r.ix.skF];
    if (front)
      front.r = [
        -Math.min(1.25, Math.max(thigh * 0.86, spread * 0.8)) - Math.max(0, -ahead) * 0.05,
        0,
        this.cloth.skB.p[2] * 0.7,
      ];
    const scarf = r.bones[r.ix.sc1];
    if (scarf) {
      const p = follow(this.cloth.sc1, [ahead * 0.06 - up * 0.09, -this.turn * 0.09, 0], CLOTH[0], CLOTH[1], dt);
      scarf.r = scarf.t.map((v, j) => v + p[j]);
      // whoever bends down has it along their back, or it would stand up like a flag
      const down = clamp(lean + r.bones[r.ix.torso].r[0], 0, 1);
      scarf.r[0] = lerp(scarf.r[0], ALONG_BACK, down);
      for (const n of ['sc2', 'sc3']) r.bones[r.ix[n]].r[0] *= 1 - down;
    }
  }

  /** the lantern is taken off the belt and hangs from the hand. lamp: which hand, 1 left or -1 right */
  carry(r, wish, dt) {
    const k = plain(wish.lamp)?.[0] || 0;
    follow(this.lit, [Math.abs(k)], 16, 1, dt);
    const w = clamp(this.lit.p[0], 0, 1);
    const b = r.bones[r.ix.lamp];
    if (k) this.lampIn = k > 0 ? 'L' : 'R';
    this.lantern.copy(this.P.lamp);
    if (w < 0.01 || !this.lampIn) {
      b.pc = [0, 0, 0];
      return;
    }
    const [arm, fore] = [r.bones[r.ix['arm' + this.lampIn]], r.bones[r.ix['fore' + this.lampIn]]];
    v1.set(0, -0.36 * this.a, 0)
      .applyQuaternion(turnOf(fore.r, q2))
      .add(v2.set(...fore.o));
    v1.applyQuaternion(turnOf(arm.r, q2))
      .add(v2.set(...arm.o))
      .applyQuaternion(this.R.torso)
      .add(this.P.torso);
    this.lantern.lerp(v1, w);
    q1.copy(this.R.hips).invert();
    v1.sub(this.P.hips).applyQuaternion(q1);
    b.pc = [(v1.x - b.o[0]) * w, (v1.y - b.o[1]) * w, (v1.z - b.o[2]) * w];
    // it hangs straight down, and swings
    turnOf(b.r, q3).premultiply(q1);
    const free = turnOf(b.r, q2).slerp(q3, w);
    b.r = anglesNear(free, [...b.r]);
  }
}
