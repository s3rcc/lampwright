// Where the feet of somebody stand. A foot that carries weight stays on its spot of the floor; to come along it is
// lifted, swung and set down again. Walking, turning on the spot and shifting about are all made of the same step.
import { angDiff, clamp, hypot, lerp } from '../../core/utils.js';

const S = Math.sin;
const K = Math.cos;

/** how each Lampwright walks: wide (metres to each side), stride, how they rise, roll and lean, how the arms swing */
export const GAIT = {
  maren: { wide: 0.1, long: 1, rise: 1, roll: 0.05, lean: 0.05, arms: 0.42, twist: 0.13 },
  // on the balls of the feet, low, and never quite upright
  sorrel: { wide: 0.08, long: 1.12, rise: 0.4, roll: 0.03, lean: 0.24, arms: 0.2, twist: 0.1, low: 0.09, sneak: 1 },
  // every step is put down like something heavy
  bram: { wide: 0.17, long: 0.92, rise: 1.1, roll: 0.11, lean: 0.09, arms: 0.3, twist: 0.1, low: 0.02 },
  ilse: { wide: 0.07, long: 1.14, rise: 0.9, roll: 0.04, lean: 0.02, arms: 0.36, twist: 0.12 },
  // chest first, elbows out, a spring in the knees
  tove: { wide: 0.15, long: 0.88, rise: 1.5, roll: 0.07, lean: 0.1, arms: 0.6, twist: 0.2 },
  // the deck might move
  nerys: { wide: 0.16, long: 0.95, rise: 0.8, roll: 0.13, lean: 0.04, arms: 0.4, twist: 0.08 },
  // no candle may go out
  morrow: { wide: 0.07, long: 0.86, rise: 0.35, roll: 0.02, lean: 0.03, arms: 0.16, twist: 0.05 },
};

const STAND = 0.2; // metres a foot may be away from its place before it is set again
const TWIST = 0.6; // and how far it may be turned
const UNEASY = 0.08; // metres that are put right after a moment
const FIDGET = 0.7; // that moment

/** what part of a stride a foot is on the floor. v: metres a second */
export const grounded = (v) => clamp(0.64 - 0.05 * v, 0.38, 0.62);

/** metres that two steps cover. leg: how long theirs is */
export const strideOf = (v, leg, long = 1) => 1.12 * long * Math.sqrt(Math.max(0.3, v) * leg);

/** how far the ankle rises and moves forward when a foot is rolled on to its toes (pitch above 0) or its heel */
export function rolled(pitch, ankle) {
  const reach = pitch > 0 ? 0.12 : -0.06;
  const c = K(pitch);
  const s = S(pitch);
  return [ankle * c + reach * s, reach * (1 - c) + ankle * s];
}

const glide = (k) => k * k * k * (k * (6 * k - 15) + 10);

class Foot {
  constructor(side) {
    this.side = side; // 1 left, -1 right
    this.x = this.z = this.yaw = 0;
    this.up = 0; // the sole above the floor
    this.pitch = 0;
    this.go = null; // the step under way
  }

  /** T: seconds. lift: metres. to: where to, asked again every frame. land: how the foot meets the floor */
  step(T, lift, to, land = 0) {
    this.go = { t: 0, T, lift, to, land, x: this.x, z: this.z, yaw: this.yaw, pitch: this.pitch };
  }

  tick(dt) {
    const g = this.go;
    if (!g) return false;
    g.t += dt;
    const k = Math.min(1, g.t / g.T);
    const e = glide(k);
    const [x, z, yaw] = g.to(Math.max(0, g.T - g.t));
    this.x = lerp(g.x, x, e);
    this.z = lerp(g.z, z, e);
    this.yaw = g.yaw + angDiff(g.yaw, yaw) * e;
    this.up = g.lift * S(Math.PI * k ** 0.8);
    // it hangs from the toes at first, and comes down heel first
    this.pitch =
      lerp(g.pitch, g.land, clamp(k * 1.25, 0, 1) ** 1.5) + S(Math.PI * Math.min(1, k * 1.6)) * 0.25 * (1 - k);
    if (k < 1) return false;
    this.go = null;
    this.up = 0;
    return true;
  }
}

export class Feet {
  /** home: for left and right [metres to the left, metres ahead, turned] in standing */
  constructor(home, gait) {
    this.home = home;
    this.gait = gait;
    this.both = [new Foot(1), new Foot(-1)];
    this.phase = 0;
    this.walk = 0; // 0 standing, 1 walking
    this.calm = 0; // seconds since the last step
    this.set = false;
    this.beat = 0; // counts feet that came down
  }

  /** where foot i belongs when somebody stands at o */
  spot(i, o = this.at) {
    const [left, ahead, turn] = this.home[i];
    const s = S(o.yaw);
    const c = K(o.yaw);
    return [o.x + (left * c + ahead * s) * o.scale, o.z + (-left * s + ahead * c) * o.scale, o.yaw + turn];
  }

  /** both down at once, where they belong */
  place(o) {
    this.both.forEach((f, i) => {
      [f.x, f.z, f.yaw] = this.spot(i, o);
      f.up = f.pitch = 0;
      f.go = null;
    });
    this.set = true;
    this.calm = 0;
  }

  /** o: x, z, yaw, scale and leg (metres) of whoever they carry; vx, vz: how fast; going: on the way somewhere */
  tick(o, dt) {
    this.at = o; // a foot in the air aims from where they are now, not from where they were when it was lifted
    if (!this.set || this.both.some((f) => hypot(f.x - o.x, f.z - o.z) > 1.6 * o.scale)) this.place(o);
    const v = hypot(o.vx, o.vz);
    if (o.going && v > 0.15) this.stride(o, v, dt);
    else this.shift(o, dt);
    for (const f of this.both) if (f.tick(dt)) this.beat++;
  }

  stride(o, v, dt) {
    const { long, wide, sneak } = this.gait;
    const on = grounded(v);
    const S2 = strideOf(v, o.leg, long);
    if (!this.walking) {
      // the foot that is further behind goes first
      const s = S(o.yaw);
      const c = K(o.yaw);
      const ahead = this.both.map((f) => (f.x - o.x) * s + (f.z - o.z) * c);
      // the other one is under them, in the middle of its time on the floor
      this.phase = (on / 2 + (ahead[0] < ahead[1] ? 0.5 : 0)) % 1;
      this.walking = true;
    }
    this.phase = (this.phase + (v * dt) / S2) % 1;
    this.v = v;
    this.on = on;
    this.len = S2;
    this.both.forEach((f, i) => {
      const at = (this.phase + i * 0.5) % 1;
      if (at >= on) {
        if (f.go || f.swung) return;
        f.swung = true;
        const half = (S2 * on) / 2;
        f.step(
          Math.max(0.08, ((1 - at) * S2) / v),
          (0.07 + 0.02 * v + (sneak ? 0.05 : 0)) * o.scale,
          (left) => {
            const { at: q } = this;
            const w = wide * f.side * q.scale;
            const pace = hypot(q.vx, q.vz) || 1;
            const [dx, dz] = [q.vx / pace, q.vz / pace];
            const far = pace * left + half;
            return [q.x + dx * far + dz * w, q.z + dz * far - dx * w, q.yaw + 0.1 * f.side];
          },
          sneak ? 0.15 : -0.32,
        );
        return;
      }
      f.swung = false;
      if (f.go) return;
      const s = at / on;
      f.pitch = s < 0.18 ? (sneak ? 0.15 : -0.32) * (1 - s / 0.18) : 0.85 * clamp((s - 0.55) / 0.45, 0, 1) ** 1.6;
    });
    this.calm = 0;
  }

  /** standing: one foot after the other, whenever one is too far from where it belongs */
  shift(o, dt) {
    if (this.walking) {
      this.walking = false;
      for (const f of this.both) {
        f.swung = false;
        // whatever is in the air comes down at home
        if (f.go) f.step(Math.max(0.16, f.go.T - f.go.t), Math.max(0.03, f.up), () => this.spot(f.side > 0 ? 0 : 1));
      }
    }
    this.calm += dt;
    for (const f of this.both) if (!f.go) f.pitch *= Math.exp(-14 * dt);
    if (this.both.some((f) => f.go)) return;
    const off = this.both.map((f, i) => {
      const [x, z, yaw] = this.spot(i, o);
      const far = hypot(f.x - x, f.z - z) / o.scale;
      const turn = Math.abs(angDiff(f.yaw, yaw));
      return far > STAND || turn > TWIST || (this.calm > FIDGET && far > UNEASY) ? far + turn * 0.3 : 0;
    });
    const i = off[0] > off[1] ? 0 : 1;
    if (!off[i]) return;
    this.calm = 0;
    this.both[i].step(0.24 + Math.min(0.1, off[i] * 0.2), (0.06 + off[i] * 0.06) * o.scale, () => this.spot(i));
  }

  /** what the rest of the body does about it. All of it is 0 in standing */
  sway() {
    const { rise, roll, twist, arms, lean, low = 0 } = this.gait;
    const on = this.on || 0.6;
    const v = this.v || 0;
    const T = Math.PI * 2;
    const far = K(T * this.phase); // 1: the left foot has just come down in front
    const over = K(T * (this.phase - on / 2)); // 1: all the weight on the left foot
    const late = K(T * (this.phase - 0.07));
    const half = ((this.len || 1) * on) / 2;
    return {
      side: 0.035 * over + roll * 0.25 * over,
      up: -low - rise * 0.32 * half * half * (0.5 + 0.5 * K(2 * T * this.phase)),
      lean: lean + 0.035 * v,
      yaw: -twist * far,
      roll: (roll + 0.03) * over,
      chest: twist * 1.9 * late,
      arm: arms * (0.55 + 0.22 * v) * late,
      fore: 0.5 + 0.5 * late,
    };
  }
}
