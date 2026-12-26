// How the nine Lampwrights move. A motion set: hold (the arms at rest), idle, run, dash, cast, nova, dead,
// and how loud the feet are.
// Attack poses live with the moves themselves (game/heroes/*.js) and are laid on top through p.pose.
import { Body } from './acting/body.js';
import { EMOTE_CLIPS } from './emotes.js';
import { PILGRIM } from './pilgrim.js';
import { STYLITE } from './stylite.js';
import { swim } from './swim.js';
import { LONG } from './votives.js';
export { heroDef, heroRig, BODY } from './heroes.js';
const S = Math.sin;
const K = Math.cos;
const A = Math.abs;
const M = Math.max;

/**
 * a run cycle with a character: f steps, a stride, lift knees, bob, lean, sway of the hips, twist of the
 * chest, arm swing
 */
const stride = (o) => (r, p, t, m) => {
  const q = p.sprint;
  const f = o.f * (q ? 1.2 : 1);
  const s = S(t * f);
  const c = K(t * f);
  const a = o.a * (q ? 1.22 : 1) * m;
  r.set('legL', -s * a, 0, o.open || 0.03);
  r.set('legR', s * a, 0, -(o.open || 0.03));
  r.set('shinL', (o.bend || 0.35) + M(0, c) * o.lift * m);
  r.set('shinR', (o.bend || 0.35) + M(0, -c) * o.lift * m);
  r.pos('hips', (o.side || 0) * s * m, A(c) * o.bob - o.bob * 0.7 - (o.low || 0) * m, 0);
  r.set('hips', o.lean * (q ? 2 : 1) * m, s * o.sway, (o.roll || 0) * s * m);
  r.set('torso', o.chest ?? 0.08, -s * o.twist, -(o.roll || 0) * s * m);
  r.set('head', -o.lean * 0.75 * m, s * o.twist * 0.45, 0);
  if (!p.pose) {
    r.add('armR', s * o.arm * m);
    r.add('armL', -s * o.arm * (o.armL ?? 1.2) * m, 0, 0.05);
    r.add('foreL', -(o.fore ?? 0.3));
  }
  r.set('skB', 0.55 * m + s * 0.12, 0, s * 0.08);
  r.set('skF', -0.5 * m * A(s));
  r.set('hair', 0.75 * m + c * 0.14, 0, s * 0.18);
};

/** standing: weight on one leg or two, breathing */
const stand = (o) => (r, p, t) => {
  const b = S(t * o.rate) * o.breath;
  r.set('torso', o.torso[0] + b, o.torso[1], o.torso[2]);
  r.pos('hips', o.hip?.[0] || 0, b - (o.low || 0.02), 0);
  r.set('hips', 0, o.turn || 0, o.hip?.[1] || 0);
  r.set('legL', ...o.legL);
  r.set('legR', ...o.legR);
  r.set('shinL', o.knee[0]);
  r.set('shinR', o.knee[1]);
  r.set('head', -b * 0.6 + (o.head?.[0] || 0), (o.head?.[1] || 0) + S(t * 0.5) * 0.1, o.head?.[2] || 0);
  r.set('hair', S(t * 1.7) * 0.06);
};

/** arms out behind, body thrown forward */
const dive =
  (h, tor, aL, aR, lL, lR, sh = 0.8) =>
  (r) => {
    r.set('hips', h);
    r.set('torso', tor);
    r.set('head', -h * 0.6);
    r.set('armL', aL, 0, 0.3);
    r.set('armR', aR, 0, -0.3);
    r.set('legL', lL);
    r.set('legR', lR);
    r.set('shinR', sh);
  };

const kneel = (r, t) => {
  r.set('hips', 0.9, 0, 0);
  r.set('torso', 0.7);
  r.set('head', 0.5);
  r.set('legL', -1.6);
  r.set('shinL', 2.2);
  r.set('legR', -1.5);
  r.set('shinR', 2.2);
  r.pos('hips', 0, -0.45, 0);
  r.set('armL', -0.5);
  r.set('armR', -0.5);
};

export const MOTION = {
  maren: {
    hold(r) {
      r.set('armR', -0.55, 0, 0.25);
      r.set('foreR', -0.75);
      r.set('wR', -0.55, 0.35, 0);
    },

    idle(r, p, t) {
      stand({
        rate: 2.4,
        breath: 0.02,
        torso: [0.05, 0, 0],
        legL: [-0.12, 0.2, 0.08],
        legR: [0.1, -0.25, -0.08],
        knee: [0.14, 0.12],
      })(r, p, t);
      r.set('armL', 0.1, 0, 0.18);
      r.set('foreL', -0.3);
    },

    run: stride({ f: 12.5, a: 0.85, lift: 1.15, bob: 0.075, lean: 0.2, sway: 0.16, twist: 0.3, arm: 0.45 }),
    dash: dive(0.7, 0.35, 0.9, 0.7, -0.9, 0.9),

    cast: (r) => {
      r.set('armL', -2.6, 0, 0.2);
      r.set('foreL', -0.2);
      r.set('torso', -0.1, -0.3, 0);
    },

    nova: (r) => {
      r.set('armL', -3, 0, 0.3);
      r.set('armR', -0.3, 0, -0.8);
      r.set('torso', -0.25);
    },

    dead: kneel,
    scarf: [0.9, 0.95],
  },
  /** always half crouched, always looking at the way out */
  sorrel: {
    hold(r, p, t) {
      r.set('armR', -0.25, 0, -0.4);
      r.set('foreR', -1.15);
      r.set('armL', -0.55, 0, 0.25);
      r.set('foreL', -1.3);
      r.set('wR', 0.2, 0.5, S(t * 1.3) > 0.93 ? 3 : 0);
      r.set('wL', 0.4, -0.5, 0);
    },

    idle(r, p, t) {
      stand({
        rate: 3.1,
        breath: 0.016,
        low: 0.13,
        torso: [0.3, 0.35, 0],
        turn: -0.25,
        legL: [-0.75, 0.25, 0.14],
        legR: [0.18, -0.35, -0.16],
        knee: [0.95, 0.62],
        head: [-0.22, S(t * 0.37) * 0.5, 0],
      })(r, p, t);
    },

    run: stride({
      f: 15.5,
      a: 1.0,
      lift: 1.35,
      bob: 0.045,
      lean: 0.52,
      low: 0.1,
      sway: 0.12,
      twist: 0.16,
      arm: 0.12,
      armL: 1,
      fore: 0,
      chest: 0.16,
    }),

    after(r, p, t, m) {
      if (!p.pose && m > 0.1) {
        r.set('armR', 0.85 * m, 0, -0.45);
        r.set('foreR', -0.35);
        r.set('armL', 0.85 * m, 0, 0.45);
        r.set('foreL', -0.35);
        r.set('wR', 1.2, 0, 0);
        r.set('wL', 1.2, 0, 0);
      }
    },

    dash: (r) => {
      r.set('hips', 1.05);
      r.pos('hips', 0, -0.22, 0);
      r.set('torso', 0.3, 0, 0);
      r.set('head', -0.8);
      r.set('armL', 1.1, 0, 0.5);
      r.set('armR', 1.1, 0, -0.5);
      r.set('legL', -1.3);
      r.set('shinL', 1.4);
      r.set('legR', 0.7);
      r.set('shinR', 0.4);
    },

    cast: (r) => {
      r.set('torso', 0.45, 0, 0);
      r.set('armR', -1.0, 0, -1.3);
      r.set('armL', -1.0, 0, 1.3);
      r.set('foreR', -0.4);
      r.set('foreL', -0.4);
      r.set('legL', -0.8);
      r.set('shinL', 1);
      r.pos('hips', 0, -0.14, 0);
    },

    nova: (r) => {
      r.set('torso', 0.5, 0.6, 0);
      r.set('armR', -1.3, 0, 1.0);
      r.set('armL', -1.3, 0, -1.0);
      r.set('foreR', -0.9);
      r.set('foreL', -0.9);
      r.set('head', 0.3);
    },

    dead: (r, t) => {
      r.set('hips', 1.45 * Math.min(1, t * 2.5), 0.3, 0);
      r.pos('hips', 0, -0.68, 0);
      r.set('torso', 0.2, 0.3, 0);
      r.set('head', 0.2, 0.9, 0);
      r.set('armR', -2.2, 0, -0.4);
      r.set('armL', 0.3, 0, 0.6);
      r.set('legL', -0.2, 0, 0.15);
      r.set('legR', -0.7);
      r.set('shinR', 1.3);
    },

    step: { t: 0.22, v: 0.22, p: 1.4 },
    scarf: [1.0, 0.85],
  },
  /** he leans on it when he is not swinging it; the ground knows when he walks */
  bram: {
    hold(r, p, t, m) {
      if (m > 0.1) {
        r.set('armR', 0.35, 0, -0.35);
        r.set('foreR', -0.95);
        r.set('wR', 2.75, -0.15, 0);
      } else {
        r.set('armR', -1.15, 0, -0.12);
        r.set('foreR', -0.75);
        r.set('wR', 3.35, 0, 0);
        r.set('armL', -0.95, 0, -0.1);
        r.set('foreL', -0.95, 0, -0.35);
      }
    },

    idle(r, p, t) {
      stand({
        rate: 1.5,
        breath: 0.03,
        low: 0.03,
        torso: [0.12, 0, 0],
        legL: [-0.1, 0.3, 0.17],
        legR: [-0.04, -0.3, -0.17],
        knee: [0.16, 0.14],
        head: [0.06, 0, 0],
      })(r, p, t);
    },

    run: stride({
      f: 9.4,
      a: 0.66,
      lift: 0.85,
      bob: 0.12,
      lean: 0.16,
      sway: 0.1,
      twist: 0.2,
      roll: 0.09,
      side: 0.05,
      open: 0.1,
      arm: 0.3,
      armL: 1.6,
      fore: 0.6,
      chest: 0.12,
    }),

    dash: (r) => {
      r.set('hips', 0.55, 0.75, 0);
      r.set('torso', 0.35, 0.55, 0);
      r.set('head', -0.3, -0.9, 0);
      r.set('armL', -1.0, 0, 0.5);
      r.set('foreL', -1.7);
      r.set('armR', 0.7, 0, -0.4);
      r.set('wR', 2.2);
      r.set('legL', -1.0);
      r.set('shinL', 0.8);
      r.set('legR', 0.8);
      r.set('shinR', 0.5);
    },

    cast: (r) => {
      r.set('torso', 0.55, -0.2, 0);
      r.set('armL', -2.3, 0, 0.15);
      r.set('foreL', -0.2);
      r.set('armR', 0.3, 0, -0.5);
      r.set('legL', -0.9);
      r.set('shinL', 0.9);
      r.pos('hips', 0, -0.1, 0);
    },

    nova: (r) => {
      r.set('armL', -2.9, 0, 0.2);
      r.set('armR', -2.9, 0, -0.2);
      r.set('torso', -0.3);
      r.set('head', -0.2);
    },

    dead: (r, t) => {
      const k = Math.min(1, t * 1.4);
      r.set('hips', 0.35 * k, 0, 0);
      r.pos('hips', 0, -0.42 * k, 0);
      r.set('torso', 0.65 * k);
      r.set('head', 0.55 * k);
      r.set('legL', -1.5 * k, 0, 0.1);
      r.set('shinL', 1.75 * k);
      r.set('legR', -0.3 * k);
      r.set('shinR', 2.0 * k);
      r.set('armR', -1.0);
      r.set('foreR', -0.3);
      r.set('wR', 0.9);
      r.set('armL', -0.9, 0, -0.2);
      r.set('foreL', -0.5);
    },

    step: { t: 0.33, v: 0.85, p: 0.62 },
  },
  /** stands like someone waiting for the wind to drop */
  ilse: {
    hold(r, p, t, m) {
      r.set('armL', -0.35 - m * 0.35, 0, 0.3);
      r.set('foreL', -0.45);
      r.set('wL', 0.75, 0.5, 0.5);
      if (m < 0.1) {
        r.set('armR', 0.25, 0, -0.16);
        r.set('foreR', -0.25);
      }
    },

    idle(r, p, t) {
      stand({
        rate: 1.9,
        breath: 0.016,
        torso: [-0.03, -0.35, 0],
        turn: 0.2,
        hip: [0.03, 0.05],
        legL: [-0.02, 0.35, 0.05],
        legR: [0.12, -0.4, -0.13],
        knee: [0.03, 0.2],
        head: [-0.05, 0.28 + S(t * 0.31) * 0.3, 0],
      })(r, p, t);
    },

    run: stride({
      f: 11.6,
      a: 1.05,
      lift: 1.5,
      bob: 0.13,
      lean: 0.24,
      sway: 0.1,
      twist: 0.18,
      arm: 0.35,
      armL: 0.35,
      fore: 0.1,
    }),

    dash: (r) => {
      r.set('hips', -0.1, 0.4, 0);
      r.set('torso', 0.25, -0.5, 0);
      r.set('head', 0, 0.3, 0);
      r.set('armL', -1.5, 0, 0.9);
      r.set('armR', 0.9, 0, -0.7);
      r.set('legL', -1.5, 0.2, 0);
      r.set('shinL', 1.9);
      r.set('legR', 0.75);
      r.set('shinR', 1.1);
    },

    cast: (r) => {
      r.set('armR', -2.7, 0, -0.15);
      r.set('foreR', -0.15);
      r.set('torso', -0.15, 0.35, 0);
      r.set('head', -0.2);
    },

    nova: (r) => {
      r.set('armL', -2.9, 0, 0.3);
      r.set('armR', -2.9, 0, -0.3);
      r.set('torso', -0.3);
      r.set('head', -0.3);
    },

    dead: (r, t) => {
      const k = Math.min(1, t * 1.8);
      r.set('hips', -0.25 * k, 0, 0.9 * k);
      r.pos('hips', 0, -0.72 * k, 0);
      r.set('torso', 0.25, 0, 0.35 * k);
      r.set('head', 0.3, 0, 0.3);
      r.set('legL', -0.9 * k);
      r.set('shinL', 1.1 * k);
      r.set('legR', -0.4 * k);
      r.set('shinR', 0.8 * k);
      r.set('armL', -0.8, 0, 0.9);
      r.set('armR', -0.5, 0, 0.2);
    },

    step: { t: 0.29, v: 0.32, p: 1.15 },
    scarf: [1.2, 0.75],
  },
  /** nothing touches the floor. the robe follows a moment later */
  odo: {
    hold(r, p, t) {
      r.set('armR', -0.35, 0, -0.45);
      r.set('foreR', -0.75);
      r.set('armL', -0.35, 0, 0.45);
      r.set('foreL', -0.75);
      r.set('wR', 1.05 + S(t * 2.6) * 0.3, 0, S(t * 1.9) * 0.2);
      r.set('wL', 1.05 - S(t * 2.6) * 0.3, 0, -S(t * 1.9) * 0.2);
    },

    idle(r, p, t) {
      r.pos('hips', S(t * 0.8) * 0.03, 0.1 + S(t * 1.5) * 0.045, 0);
      r.set('hips', 0, 0, S(t * 0.8) * 0.03);
      r.set('torso', 0.06, S(t * 0.6) * 0.08, 0);
      r.set('head', 0.14 + S(t * 1.5) * 0.03, 0, 0.09);
      r.set('skB', 0.05 + S(t * 1.5) * 0.05);
      r.set('hair', S(t * 1.3) * 0.08);
    },

    run(r, p, t, m) {
      const q = p.sprint ? 1.6 : 1;
      const s = S(t * 3.4);
      r.pos('hips', s * 0.05 * m, 0.15 + S(t * 4.2) * 0.04, 0);
      r.set('hips', 0.3 * m * q, 0, s * 0.07 * m);
      r.set('torso', -0.08 * m, s * 0.1, -s * 0.06);
      r.set('head', -0.12 * m, 0, 0.06);
      r.set('skF', 0.18 * m);
      r.set('skB', 0.4 * m + S(t * 5) * 0.08, 0, s * 0.06);
      r.set('hair', 0.7 * m + S(t * 4) * 0.12);
      if (!p.pose) {
        r.set('armR', 0.15 * m - 0.1, 0, -0.6);
        r.set('armL', 0.15 * m - 0.1, 0, 0.6);
        r.set('foreR', -0.35);
        r.set('foreL', -0.35);
        r.set('wR', 1.5 + S(t * 4) * 0.3);
        r.set('wL', 1.5 - S(t * 4) * 0.3);
      }
    },

    dash: (r) => {
      r.pos('hips', 0, 0.22, 0);
      r.set('hips', 0.75, 0, 0);
      r.set('torso', 0.1);
      r.set('head', -0.5);
      r.set('armL', 0.9, 0, 0.7);
      r.set('armR', 0.9, 0, -0.7);
      r.set('skF', 0.4);
      r.set('skB', 0.8);
      r.set('hair', 1.1);
    },

    cast: (r) => {
      r.pos('hips', 0, 0.2, 0);
      r.set('armR', -2.5, 0, -0.35);
      r.set('armL', -2.5, 0, 0.35);
      r.set('torso', -0.22);
      r.set('head', -0.15);
      r.set('wR', 1.5);
      r.set('wL', 1.5);
    },

    nova: (r) => {
      r.pos('hips', 0, 0.35, 0);
      r.set('armR', -1.6, 0, -1.4);
      r.set('armL', -1.6, 0, 1.4);
      r.set('torso', -0.3);
      r.set('head', -0.3);
    },

    dead: (r, t) => {
      const k = Math.min(1, t * 0.9);
      r.pos('hips', 0, -0.5 * k, 0);
      r.sc('hips', 1 - 0.12 * k);
      r.set('torso', 0.8 * k);
      r.set('head', 0.7 * k, 0, 0.3 * k);
      r.set('armR', -0.7, 0, -0.3);
      r.set('armL', -0.7, 0, 0.3);
      r.set('skF', -0.5 * k);
      r.set('skB', 0.6 * k);
    },

    step: { t: 0.4, v: 0 },
    float: 0.05,
  },
  /** cannot stand still: rolls the shoulders, shifts from foot to foot */
  tove: {
    hold(r, p, t) {
      r.set('armR', -0.75, 0, -0.18);
      r.set('foreR', -1.55 + S(t * 4.4) * 0.12);
      r.set('armL', -0.95, 0, 0.18);
      r.set('foreL', -1.4 - S(t * 4.4) * 0.12);
    },

    idle(r, p, t) {
      const s = S(t * 4.4);
      stand({
        rate: 4.4,
        breath: 0.02,
        low: 0.08,
        torso: [0.2, s * 0.1, s * 0.03],
        turn: 0.18,
        hip: [s * 0.045, 0],
        legL: [-0.5, 0.2, 0.16],
        legR: [0.18, -0.3, -0.18],
        knee: [0.62 + s * 0.12, 0.42 - s * 0.12],
        head: [-0.12, 0, -s * 0.03],
      })(r, p, t);
    },

    run: stride({
      f: 14,
      a: 0.8,
      lift: 1.0,
      bob: 0.1,
      lean: 0.34,
      low: 0.05,
      sway: 0.2,
      twist: 0.42,
      open: 0.1,
      arm: 0.75,
      armL: 1,
      fore: 0,
      chest: 0.14,
    }),

    dash: (r) => {
      r.set('hips', 0.95);
      r.set('torso', 0.2);
      r.set('head', -0.7);
      r.set('armL', 0.7, 0, 0.45);
      r.set('foreL', -0.2);
      r.set('armR', -1.6, 0, 0.1);
      r.set('foreR', 0);
      r.set('legL', 0.5);
      r.set('shinL', 0.5);
      r.set('legR', 0.7);
      r.set('shinR', 0.7);
    },

    cast: (r) => {
      r.set('torso', 0.5, 0, 0);
      r.set('armR', -1.7, 0, 0.25);
      r.set('armL', -1.7, 0, -0.25);
      r.set('foreR', -0.3);
      r.set('foreL', -0.3);
      r.set('legL', -0.8);
      r.set('shinL', 0.9);
      r.pos('hips', 0, -0.12, 0);
    },

    nova: (r) => {
      r.set('torso', -0.35);
      r.set('armR', -0.7, 0, -1.3);
      r.set('armL', -0.7, 0, 1.3);
      r.set('foreR', -1.4);
      r.set('foreL', -1.4);
      r.set('head', -0.4);
      r.set('legL', -0.5, 0, 0.25);
      r.set('legR', 0.2, 0, -0.25);
      r.set('shinL', 0.5);
    },

    dead: (r, t) => {
      const k = Math.min(1, t * 2.2);
      r.set('hips', -1.35 * k, 0, 0);
      r.pos('hips', 0, -0.52 * k, 0);
      r.set('torso', 0.25);
      r.set('head', 0.5, 0.3, 0);
      r.set('armR', -0.4, 0, -1.2);
      r.set('armL', -0.4, 0, 1.2);
      r.set('legL', -0.3, 0, 0.2);
      r.set('shinL', 0.8 * k);
      r.set('legR', 0.1, 0, -0.2);
      r.set('shinR', 0.4 * k);
    },

    step: { t: 0.25, v: 0.55, p: 0.88 },
  },
  /** a lifetime on a deck that moves: rolls from the hips, stands on the pole as much as on her feet */
  nerys: {
    hold(r, p, t, m) {
      if (m > 0.1) {
        r.set('armR', 0.3, 0, -0.3);
        r.set('foreR', -0.7);
        r.set('wR', 0.62, -0.12, 0);
        r.set('armL', -0.45, 0, -0.1);
        r.set('foreL', -0.7);
      } else {
        r.set('armR', -1.25, 0, -0.35);
        r.set('foreR', -0.55);
        r.set('wR', 0.26, 0, 0.12);
        r.set('armL', 0.1, 0, 0.55);
        r.set('foreL', -1.5, 0, -0.5);
      }
    },

    idle(r, p, t) {
      const s = S(t * 1.1);
      stand({
        rate: 1.8,
        breath: 0.018,
        torso: [0.04, 0.12, 0.05 + s * 0.03],
        turn: 0.12,
        hip: [0.05 + s * 0.02, -0.07 - s * 0.02],
        legL: [0.02, 0.3, 0.02],
        legR: [-0.22, -0.35, -0.14],
        knee: [0.03, 0.34],
        head: [0.02, 0.15, -0.04 - s * 0.02],
      })(r, p, t);
    },

    run: stride({
      f: 11.4,
      a: 0.88,
      lift: 1.05,
      bob: 0.085,
      lean: 0.24,
      sway: 0.2,
      twist: 0.14,
      roll: 0.07,
      side: 0.03,
      open: 0.06,
      arm: 0.12,
      armL: 3,
      fore: 0.1,
      chest: 0.1,
    }),

    dash: (r) => {
      r.set('hips', 0.6, -0.35, 0);
      r.set('torso', 0.35, 0.3, 0);
      r.set('head', -0.55, 0, 0);
      r.set('armR', 0.75, 0, -0.35);
      r.set('foreR', -0.2);
      r.set('wR', 2.4, 0, 0);
      r.set('armL', -1.5, 0, 0.3);
      r.set('foreL', -0.2);
      r.set('legL', -1.2);
      r.set('shinL', 0.7);
      r.set('legR', 0.85);
      r.set('shinR', 0.35);
    },

    cast: (r) => {
      r.set('hips', 0.35);
      r.pos('hips', 0, -0.2, 0);
      r.set('torso', 0.5, -0.4, 0);
      r.set('head', -0.5, 0.3, 0);
      r.set('armL', -1.5, 0, 0.1);
      r.set('foreL', 0);
      r.set('armR', 0.3, 0, -0.7);
      r.set('legL', -1.3);
      r.set('shinL', 1.3);
      r.set('legR', 0.3);
      r.set('shinR', 0.9);
    },

    nova: (r) => {
      r.set('armR', -2.9, 0, -0.25);
      r.set('foreR', -0.1);
      r.set('wR', 0.2);
      r.set('armL', -2.7, 0, 0.5);
      r.set('torso', -0.3);
      r.set('head', -0.35);
      r.set('legL', -0.3, 0, 0.15);
      r.set('legR', 0.25, 0, -0.15);
    },

    /** down on one knee, still holding the pole up */
    dead: (r, t) => {
      const k = Math.min(1, t * 1.3);
      r.pos('hips', 0, -0.44 * k, 0);
      r.set('hips', 0.12 * k, 0, 0.06 * k);
      r.set('torso', 0.42 * k);
      r.set('head', 0.6 * k);
      r.set('legL', -1.55 * k, 0, 0.1);
      r.set('shinL', 1.6 * k);
      r.set('legR', -0.2 * k);
      r.set('shinR', 1.95 * k);
      r.set('armR', -1.7, 0, -0.2);
      r.set('foreR', -0.5);
      r.set('wR', 0.1);
      r.set('armL', -0.3, 0, 0.2);
      r.set('foreL', -0.4);
    },

    step: { t: 0.28, v: 0.6, p: 0.8 },
  },
  /** walks slowly and evenly, as in front of a procession: nobody behind may fall back, no candle may go out */
  morrow: {
    hold(r, p, t, m) {
      // upright beside them, like a walking stick; carried a little forward on the way
      r.set('armR', -0.95 - m * 0.15, 0, -0.38);
      r.set('foreR', -0.75);
      r.set('wR', 0.2 + m * 0.3, 0, 0.1);
      r.set('armL', -0.35, 0, 0.2);
      r.set('foreL', -1.25, 0, -0.35);
    },

    idle(r, p, t) {
      const s = S(t * 0.9);
      stand({
        rate: 1.5,
        breath: 0.014,
        torso: [0.06, -0.1, s * 0.02],
        turn: -0.1,
        legL: [-0.06, 0.2, 0.05],
        legR: [0.05, -0.22, -0.05],
        knee: [0.08, 0.06],
        head: [0.1, 0.1, s * 0.03],
      })(r, p, t);
      // the hand that keeps the wind off a flame
      r.set('armL', -0.85, 0, 0.1);
      r.set('foreL', -1.2 + s * 0.05, 0, -0.45);
    },

    run: stride({
      f: 10.4,
      a: 0.74,
      lift: 0.8,
      bob: 0.045,
      lean: 0.15,
      sway: 0.1,
      twist: 0.12,
      arm: 0.1,
      armL: 1.6,
      fore: 0.1,
      open: 0.03,
      chest: 0.12,
    }),

    dash: (r) => {
      r.set('hips', 0.55, 0.2, 0);
      r.set('torso', 0.5, -0.3, 0);
      r.set('head', -0.7);
      r.set('armR', 0.9, 0, -0.5);
      r.set('foreR', -0.2);
      r.set('wR', 2, 0, 0);
      r.set('armL', 0.8, 0, 0.7);
      r.set('foreL', -0.3);
      r.set('legL', 0.5);
      r.set('legR', 0.9);
      r.set('shinL', 0.7);
      r.set('shinR', 0.5);
      r.set('skB', 1.1);
    },

    cast: (r) => {
      r.set('hips', 0.2);
      r.set('torso', 0.45, -0.35, 0);
      r.set('head', -0.25, 0.2, 0);
      r.set('armL', -1.7, 0, 0.15);
      r.set('foreL', -0.1);
      r.set('armR', -1.1, 0, -0.5);
      r.set('foreR', -0.5);
      r.set('legL', -0.5);
      r.set('shinL', 0.5);
      r.set('legR', 0.45);
    },

    nova: (r) => {
      r.set('torso', -0.3);
      r.set('head', -0.35);
      r.set('armL', -2.5, 0, 0.8);
      r.set('foreL', -0.2);
      r.set('armR', -2.5, 0, -0.8);
      r.set('foreR', -0.2);
      r.set('wR', 0.3);
    },

    dead: (r, t) => {
      kneel(r, t);
      r.set('head', 0.8);
      r.set('armR', -1.3, 0, 0.1);
      r.set('foreR', -0.6);
      r.set('wR', 0.5);
    },

    step: { t: 0.34, v: 0.55, p: 0.95 },
    scarf: [0.7, 1.1],
  },
  /** she swims. There is no water here, so she brought some: it carries her, and the tail does the rest (swim.js) */
  ligeia: {
    hold(r, p, t, m) {
      // the instrument in the crook of the left arm, the right hand not far from it
      const s = S(t * 1.6) * 0.03;
      if (p.aspect?.id === 'fiddle') {
        r.set('armL', -0.3 - m * 0.2, 0, 0.24);
        r.set('foreL', -1.0 + s);
        r.set('wL', 1.0, 0.25, 0);
        r.set('armR', 0.12 + m * 0.35, 0, -0.32);
        r.set('foreR', -0.4 - m * 0.2);
        r.set('wR', 1.0 + m * 0.5, -0.15, 0);
        return;
      }
      r.set('armL', -0.62 - m * 0.1, 0, 0.12);
      r.set('foreL', -1.15 + s);
      r.set('wL', 1.7 + m * 0.15 - s, 0.12, 0);
      r.set('armR', -0.3 + m * 0.5, 0, -0.28 - m * 0.2);
      r.set('foreR', -0.95 + m * 0.4 + s * 2);
    },

    idle(r, p, t) {
      const s = S(t * 1.1);
      r.pos('hips', s * 0.03, 0.03 + S(t * 2.2) * 0.022, 0);
      r.set('hips', 0, s * 0.05, -s * 0.05);
      r.set('torso', 0.02 + S(t * 1.6) * 0.02, -0.06, s * 0.07);
      r.set('head', 0.05, 0.1 + S(t * 0.5) * 0.12, -s * 0.04 + 0.06);
      r.set('skB', S(t * 1.5) * 0.06);
      r.set('hair', 0.1 + S(t * 1.2) * 0.07, 0, S(t * 0.9) * 0.08);
    },

    run(r, p, t, m) {
      const q = p.sprint ? 1.45 : 1;
      const s = S(t * 7.5);
      // the stroke goes through all of her: hips first, then the chest against them
      r.pos('hips', 0, 0.04 + s * 0.045 * m, 0);
      r.set('hips', (0.34 + s * 0.07) * m * q, 0, S(t * 3.7) * 0.05 * m);
      r.set('torso', (0.04 - S(t * 7.5 - 0.7) * 0.1) * m, S(t * 3.7) * 0.07, 0);
      r.set('head', (-0.34 - s * 0.05) * m * q, 0, 0);
      r.set('hair', 0.85 * m + S(t * 7.5 - 1.4) * 0.16, 0, S(t * 3.7) * 0.12);
      if (!p.pose) {
        r.add('armR', S(t * 7.5 - 0.5) * 0.14 * m);
        r.add('armL', -s * 0.05 * m);
      }
    },

    /** a dolphin: up over the top of it, and down head first */
    dash: (r, p) => {
      const k = Math.min(1, Math.max(0, 1 - p.dashT / 0.32));
      r.set('hips', 0.35 + k * 1.1, 0, 0);
      r.set('torso', -0.25 + k * 0.4);
      r.set('head', -0.55 + k * 0.25);
      r.set('armL', -0.9 - k * 1.1, 0, 0.3);
      r.set('foreL', -0.9);
      r.set('armR', 0.7 - k * 0.3, 0, -0.7);
      r.set('foreR', -0.2);
      r.set('hair', 1.0 - k * 0.4);
    },

    cast: (r) => {
      r.pos('hips', 0, 0.1, 0);
      r.set('hips', -0.1);
      r.set('torso', -0.18, 0.4, 0);
      r.set('head', -0.05, -0.3, 0);
      r.set('armR', -2.3, 0, -0.45);
      r.set('foreR', -0.25);
      r.set('armL', -0.6, 0, 0.35);
      r.set('foreL', -1.1);
      r.set('wL', 1.7);
    },

    nova: (r) => {
      r.pos('hips', 0, 0.28, 0);
      r.set('torso', -0.32);
      r.set('head', -0.4);
      r.set('armR', -2.4, 0, -0.9);
      r.set('foreR', -0.2);
      r.set('armL', -1.9, 0, 0.9);
      r.set('foreL', -0.5);
      r.set('hair', 0.5);
    },

    /** the water runs out from under her, and she lies down where it was */
    dead: (r, t) => {
      const k = Math.min(1, t * 1.15);
      const q = k * k * (3 - 2 * k);
      r.pos('hips', 0, -0.76 * q, 0);
      r.set('hips', 0.95 * q, 0.2 * q, 0);
      r.set('torso', 0.35 * q, 0, 0.15 * q);
      r.set('head', 0.3 * q, 0.5 * q, 0);
      r.set('armR', -1.7 * q, 0, -0.5);
      r.set('foreR', -0.6 * q);
      r.set('armL', -1.4 * q, 0, 0.4);
      r.set('foreL', -0.8 * q);
      r.set('wL', 1.2);
      r.set('hair', -0.3 * q);
    },

    step: { t: 0.42, v: 0.4, p: 1.1, snd: 'lap' },
    scarf: [0.8, 1.2],
  },
};

/** the engines of war, by their id in SPARES */
export const ENGINES = { pilgrim: PILGRIM, stylite: STYLITE };

/** how they stand and walk now: whoever wears an engine moves as it does */
export const motionOf = (p) => (p.spare?.out && ENGINES[p.spare.id]) || MOTION[p.hid];

/** into an engine that closes round them: up, knees to the chest, and out of sight. k: 0 to 1 */
export function climbIn(r, k) {
  r.zero();
  const up = Math.min(1, k * 1.7);
  r.set('torso', 0.25 * up);
  r.set('head', -0.4 * up);
  for (const [n, s] of [
    ['L', 1],
    ['R', -1],
  ]) {
    r.set('arm' + n, -2.7 * up, 0, s * 0.35);
    r.set('fore' + n, -0.3);
    r.set('leg' + n, -1.5 * up, 0, s * 0.1);
    r.set('shin' + n, 1.8 * up);
  }
}

/** the arms, with something in the right hand that is not their own (models/votives.js) */
function carryVotive(r, p, t, m) {
  const swing = S(t * 11) * 0.12 * m;
  if (!LONG.has(p.spare.id)) {
    r.set('armR', -0.5 + swing, 0, -0.1);
    r.set('foreR', -0.95);
    r.set('wR', 1.05, 0.1, 0);
    r.set('armL', -0.75 - swing, 0, -0.35);
    r.set('foreL', -0.75, 0, -0.5);
    return;
  }
  r.set('armR', -0.45 + swing, 0, -0.12);
  r.set('foreR', -0.85);
  r.set('wR', -0.35, 0.3, 0);
  r.set('armL', 0.12 - swing * 2, 0, 0.2);
  r.set('foreL', -0.35);
}

/** nothing in the hands, and nothing to do with them */
function loose(r) {
  r.set('armL', 0.04, 0, 0.14);
  r.set('armR', 0.04, 0, -0.14);
  r.set('foreL', -0.28);
  r.set('foreR', -0.28);
}

const AFTER = 0.6; // seconds a body still has its weight after an emote
const WATCHED = 9; // metres to whoever watches: the camera

/** full-body pose, every frame */
export function posePlayer(r, p, dt) {
  stance(r, p, dt);
  swim(r, p, dt); // a tail is moved after everything else
}

function stance(r, p, dt) {
  const t = p.animT;
  const m = p.moveAmt;
  const Z = motionOf(p);
  r.zero();
  if (p.dead) {
    Z.dead(r, p.deadT || 0);
    // it lies where they lie, or it would stand up like a flag
    r.set('sc1', -1.3);
    r.set('sc2', -0.1);
    r.set('sc3', 0.1);
    r.rate = 9;
    if (p.acts) act(r, p, dt);
    else p.body = null;
    return;
  }
  if (p.emote && !p.acts) {
    const o = r.bones[r.ix.hips].pt;
    Z.idle(r, p, t);
    r.pos('hips', 0, Math.max(0, o[1]), 0);
    for (const n of ['hips', 'torso', 'head']) r.set(n);
    loose(r);
  } else {
    Z.hold(r, p, t, m);
    if (m > 0.1) {
      Z.run(r, p, t, m);
    } else {
      Z.idle(r, p, t);
    }
    if (p.spare?.out && Z === MOTION[p.hid]) carryVotive(r, p, t, m);
    else Z.after?.(r, p, t, m);
  }
  p.float = Z.float || 0;
  const v = Math.min(1, p.speedNow / 12);
  const w = S(t * 6);
  const w2 = S(t * 6 - 1.1);
  const [hang, lift] = Z.scarf || [0.9, 0.95]; // cloth streams behind
  r.set('sc1', -hang + v * lift + w * 0.09, w2 * 0.15, 0);
  r.set('sc2', -0.32 + v * 0.35 + w2 * 0.16, w * 0.16, 0);
  r.set('sc3', -0.25 + v * 0.28 - w * 0.2, w2 * 0.24, 0);
  if (p.hid === 'odo') {
    r.set('stL', 0.25 * m + w * 0.05, 0, 0.04);
    r.set('stR', 0.25 * m + w2 * 0.05, 0, -0.04);
  }
  r.set('lamp', w * 0.12 * (0.4 + m), 0, w2 * 0.12);
  if (p.pose) p.pose(r, p);
  if (p.dashT > 0) Z.dash(r, p);
  r.rate = p.dashT > 0 ? 40 : p.pose ? p.poseRate || 26 : 16;
  if (p.acts || p.emote) act(r, p, dt);
  else if (p.body) {
    p.body.rest += dt;
    if (m > 0.1 || p.pose || p.dashT > 0 || p.body.rest > AFTER) p.body = null;
    else p.body.frame(r, p, null, 0, dt);
  }
}

/**
 * the body plays what it was given: the clip of an emote, or p.acts, { clip, t } and what Body.frame() wants to know of
 * the ground (scenes/cast.js)
 */
function act(r, p, dt) {
  const { emote, acts } = p;
  if (p.body?.rig !== r) {
    const Z = motionOf(p);
    p.body = new Body(r, p.hid, !!acts);
    p.body.measure((rig) => Z.idle(rig, p, 0));
  }
  p.body.rest = 0;
  const clip = emote ? EMOTE_CLIPS[emote.id] : acts.clip;
  const over = clip && clip.loop === undefined && (emote || acts).t > clip.time;
  if (clip?.bare && !over) {
    // not quite to nothing: friends are sent the size in thousandths, and 0 means whole
    r.sc('wL', 0.01);
    r.sc('wR', 0.01);
  }
  if (emote && !acts) p.look = { x: p.x + WATCHED * Math.SQRT1_2, z: p.z + WATCHED * Math.SQRT1_2, y: 4.5 };
  p.body.frame(r, p, clip, emote ? emote.t : acts.t, dt, acts || undefined);
  if (emote && !acts) p.look = null;
}
