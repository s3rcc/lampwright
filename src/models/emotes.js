// How a hero acts out each emote (EMOTES in src/game/emotes.js): t is the seconds since it began. The hands are empty,
// and the hips say how long the legs are, so one pose fits all eight bodies. The camera looks steeply down: what is held
// out in front seems to hang, so hands go up or to the side.
const S = Math.sin;
const A = Math.abs;
const TAU = Math.PI * 2;

/** 0 to 1 and back: in for a while, held, out for a while */
const swell = (t, rise, hold, fall) => {
  const k = t < rise ? t / rise : t < rise + hold ? 1 : Math.max(0, 1 - (t - rise - hold) / fall);
  return k * k * (3 - 2 * k);
};

const feet = (r, x = 0.1) => {
  r.set('legL', 0, 0.2, x);
  r.set('legR', 0, -0.2, -x);
};

/** one hand on the hip. s: 1 left, -1 right */
const akimbo = (r, side, s) => {
  r.set('arm' + side, 0.15, 0, 0.85 * s);
  r.set('fore' + side, 0, 0, -1.65 * s);
};

export const POSES = {
  wave(r, t) {
    feet(r);
    r.set('torso', 0, 0, 0.07);
    r.set('head', -0.08, 0, 0.12);
    akimbo(r, 'L', 1);
    r.set('armR', 0, 0, -2.35);
    r.set('foreR', 0, 0, -0.25 + S(t * 11) * 0.5);
  },

  bow(r, t) {
    const k = swell(t, 0.5, 0.9, 0.6);
    r.pos('hips', 0, -0.05 * k, -0.12 * k);
    r.set('hips', 0.35 * k);
    r.set('torso', 0.75 * k);
    r.set('head', 0.35 * k);
    r.set('legL', -0.6 * k, 0.2, 0.06);
    r.set('legR', -0.1 * k, -0.25, -0.08);
    r.set('shinR', 0.25 * k);
    r.set('armL', -0.7 * k, 0, 0.1 - 0.45 * k);
    r.set('foreL', -1.3 * k, 0, -0.5 * k);
    r.set('armR', 0.5 * k, 0, -0.15 - 1.3 * k);
  },

  cheer(r, t) {
    const hop = A(S((t * Math.PI) / 0.42));
    r.pos('hips', 0, hop * 0.3 - 0.05, 0);
    r.set('torso', -0.12);
    r.set('head', -0.25);
    r.set('armL', 0, 0, 2.55 + hop * 0.3);
    r.set('armR', 0, 0, -2.55 - hop * 0.3);
    r.set('foreL', 0, 0, 0.5 - hop * 0.5);
    r.set('foreR', 0, 0, -0.5 + hop * 0.5);
    r.set('legL', -0.75 * hop, 0, 0.2);
    r.set('legR', -0.75 * hop, 0, -0.2);
    r.set('shinL', 1.2 * hop);
    r.set('shinR', 1.2 * hop);
  },

  /** over the head */
  clap(r, t) {
    const open = A(S((t * Math.PI) / 0.28));
    feet(r);
    r.set('torso', 0.05, 0, S(t * 5.6) * 0.05);
    r.set('head', -0.05, 0, S(t * 5.6) * 0.08);
    for (const [side, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      r.set('arm' + side, -0.25, 0, (2.45 - 0.2 * open) * s);
      r.set('fore' + side, 0, 0, (1.25 - 1.05 * open) * s);
    }
  },

  laugh(r, t) {
    const shake = S(t * 24) * 0.05;
    const lean = S(t * 2.3) * 0.32;
    feet(r, 0.14);
    r.pos('hips', 0, shake * 0.3, 0);
    r.set('torso', lean + shake);
    r.set('head', lean * 0.7 - 0.2 - shake * 2);
    r.set('armL', -0.45, 0, 0.5);
    r.set('foreL', -1.1, 0, -0.95);
    r.set('armR', -0.45, 0, -0.5);
    r.set('foreR', -1.1, 0, 0.95);
  },

  /** turned to the side, or the legs could not be seen */
  sit(r, t) {
    const height = r.bones[r.ix.hips].o[1];
    const b = S(t * 1.8) * 0.02;
    r.pos('hips', 0, 0.17 - height, 0);
    r.set('hips', -0.12, 1.05, 0);
    r.set('torso', -0.15 + b);
    r.set('head', 0.05 - b, -0.6 + S(t * 0.6) * 0.3, 0);
    r.set('legL', -1.4, 0.15, 0.08);
    r.set('shinL', 0.05);
    r.set('legR', -2.15, -0.15, -0.05);
    r.set('shinR', 1.55);
    r.set('armL', 0.55, 0, 0.3);
    r.set('armR', -0.9, 0, -0.05);
    r.set('foreR', -0.35);
    r.set('skF', -1.25);
    r.set('skB', 1.1);
  },

  jig(r, t) {
    const s = S((t * Math.PI) / 0.36);
    const left = Math.max(0, s);
    const right = Math.max(0, -s);
    const up = Math.floor(t / 1.44) % 2; // the arms change after four steps
    r.pos('hips', 0, A(s) * 0.09 - 0.05, 0);
    r.set('hips', 0, s * 0.2, 0);
    r.set('torso', 0.05, -s * 0.3, s * 0.06);
    r.set('head', -0.05, s * 0.15, -s * 0.12);
    r.set('legL', -1.25 * left, 0.25, 0.12);
    r.set('shinL', 1.15 * left + 0.15);
    r.set('legR', -1.25 * right, -0.25, -0.12);
    r.set('shinR', 1.15 * right + 0.15);
    r.set('skF', -0.7 * A(s));
    akimbo(r, up ? 'L' : 'R', up ? 1 : -1);
    r.set(up ? 'armR' : 'armL', 0, 0, up ? -2.6 : 2.6);
    r.set(up ? 'foreR' : 'foreL', 0, 0, s * 0.35);
  },

  whirl(r, t) {
    r.pos('hips', 0, A(S(t * 3.2)) * 0.05, 0);
    r.set('torso', -0.05, 0, S(t * 3.2) * 0.08);
    r.set('head', -0.15, 0.35, 0);
    r.set('armL', 0, 0, 1.6 + S(t * 3.2) * 0.2);
    r.set('armR', 0, 0, -1.6 + S(t * 3.2) * 0.2);
    r.set('legR', -0.7, -0.7, -0.15);
    r.set('shinR', 1.5);
    r.set('skF', -0.5);
    r.set('skB', 0.55);
    r.set('hair', 0.5);
  },

  sway(r, t) {
    const s = S((t * TAU) / 1.9);
    r.pos('hips', s * 0.09, -0.04 - A(s) * 0.02, 0);
    r.set('hips', 0, 0, s * 0.13);
    r.set('torso', -0.05, 0, -s * 0.28);
    r.set('head', -0.05, 0, s * 0.12);
    r.set('armL', 0, 0, 2.75 - s * 0.35);
    r.set('armR', 0, 0, -2.75 - s * 0.35);
    r.set('foreL', 0, 0, -s * 0.3);
    r.set('foreR', 0, 0, -s * 0.3);
    r.set('legL', -0.25 * Math.max(0, s), 0.15, 0.1 - s * 0.13);
    r.set('shinL', 0.5 * Math.max(0, s));
    r.set('legR', -0.25 * Math.max(0, -s), -0.15, -0.1 - s * 0.13);
    r.set('shinR', 0.5 * Math.max(0, -s));
  },
};

/** the weapon is put away for it. Not quite to nothing: friends are sent the size in thousandths, and 0 means whole */
export function poseEmote(r, { id, t }) {
  POSES[id](r, t);
  r.sc('wL', 0.01);
  r.sc('wR', 0.01);
}
