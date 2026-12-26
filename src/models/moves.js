// What the heroes do in the scenes at both ends of a run (src/game/scenes), as key poses (acting/clip.js). None of it is
// about one hero: whoever has a staff leans on it, whoever has not lets the arm hang.
import { clip, together } from './acting/clip.js';
import { LEGS, SEAT } from './emotes.js';

const S = Math.sin;
const TAU = Math.PI * 2;
const HIP = ['hips', 0.24, 0.1, 0.05];
const AKIMBO = [1, -0.1, -0.55];
const STAFF = ['staff', 0, 0, 0];

/** upright, everything left to the body */
const UP = { hips: [0, 0, 0], lean: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0] };
const FREE = { handL: null, handR: null, footL: null, footR: null };

/** the same keys, t seconds later */
const later = (t, keys) => Object.fromEntries(Object.entries(keys).map(([k, v]) => [+k + t, v]));

/** something that goes round: n keys over T seconds, f(angle) says what each is. The last is the first again */
const round = (T, n, f) => Object.fromEntries(Array.from({ length: n + 1 }, (_, i) => [(i / n) * T, f((i / n) * TAU)]));

// ------------------------------------------------------------ on one knee
const KNEE = {
  hips: [0, -0.45, -0.02],
  lean: [0.1, 0, 0],
  chest: [0.26, 0, 0],
  footL: [0.13, 0, 0.34, 0, 0.12],
  footR: [0.1, 0, -0.5, 1.2, 0],
  kneeR: [0, -1, 0.35],
};
const ON_KNEE = ['knee', 0, 0.07, 0.02];

const DOWN = {
  0: { ...UP, ...FREE },
  0.18: { hips: [0.03, -0.06, 0], chest: [0.14, 0, 0], head: [0.22, 0, 0], footR: [0.11, 0.05, -0.22, 0.5, 0] },
  0.4: { hips: [0.02, -0.24, -0.04], footR: [0.1, 0, -0.5, 1.1, 0], footL: [0.12, 0, 0.12, 0, 0.1] },
  0.66: { ...KNEE, hips: [0, -0.48, -0.02], chest: [0.38, 0, 0] },
  0.9: { ...KNEE },
};

/** one knee down, the back first, and they stay there. The head hangs */
export const kneel = clip({
  ...DOWN,
  0.75: { handL: ON_KNEE, head: [0.45, 0, 0] },
  0.95: { head: [0.4, 0, 0], handR: ['staff', 0, -0.16, 0.06] },
});

const RISE = {
  // the weight goes forward over the foot before anything goes up
  0: { ...KNEE, head: [0.1, 0, 0], handL: ON_KNEE },
  0.2: { hips: [0.03, -0.47, 0.07], lean: [0.24, 0, 0], chest: [0.36, 0, 0], head: [-0.1, 0, 0], handL: ON_KNEE },
  0.48: { hips: [0.05, -0.2, 0.13], lean: [0.2, 0, 0], footR: [0.1, 0.03, -0.42, 1.2, 0], handL: ON_KNEE },
  0.62: { footR: [0.12, 0.08, -0.12, 0.6, 0], footL: [0.13, 0, 0.3, 0, 0.12] },
  0.78: { hips: [0, 0.015, 0.04], lean: [0.02, 0, 0], chest: [-0.09, 0, 0], head: [-0.08, 0, 0], footR: null },
  0.95: { footL: null, handL: null, handR: null },
  1.05: { ...UP },
};
/** a hand on the knee, and up */
export const arise = clip(RISE);

/** kneeling, one hand out to the spot; at `take` it brings what was there to their own lantern */
export const kindleOwn = (take) =>
  clip({
    0: { ...KNEE, head: [0.3, 0, 0], handL: ON_KNEE },
    0.5: { chest: [0.34, 0.16, 0], head: [0.22, 0.1, 0], handL: ['spot', 0, 0.16, 0] },
    [take - 0.1]: { ...KNEE, chest: [0.36, 0.18, 0], head: [0.24, 0.1, 0], handL: ['spot', 0, 0.14, 0] },
    [take + 0.35]: { chest: [0.3, 0.12, 0], head: [0.42, 0.45, 0], handL: ['lamp', 0, 0.14, 0.1] },
    [take + 0.7]: { ...KNEE, chest: [0.24, 0.1, 0], head: [0.36, 0.4, 0], handL: ['lamp', 0, 0.12, 0.08] },
  });

/** down beside somebody, with the lantern in the hand held over the spot */
export const lendLight = clip({
  ...DOWN,
  0.3: { lamp: 0, handL: ['lamp', 0, 0.12, 0.06] },
  0.4: { lamp: 1 },
  0.95: { handL: ['spot', 0.05, 0.62, -0.1], chest: [0.42, 0.1, 0], head: [0.4, 0, 0] },
  1.5: { handL: ['spot', 0.05, 0.56, -0.05], chest: [0.46, 0.1, 0], head: [0.34, 0, 0.1] },
});

// ------------------------------------------------------------ on the back
const LIE = {
  hips: [0, -0.79, -0.1],
  lean: [-1.5, 0, 0],
  chest: [0.08, 0, 0],
  head: [0.1, 0.4, 0],
  footL: [0.16, 0, 0.4, 0, 0.2],
  footR: [0.2, 0, 0.7, -1.1, 0.35],
  kneeL: [0.15, 1, 0.1],
  kneeR: [0.4, 1, 0.1],
  handL: ['floor', 0.66, 0.05, -0.42],
  handR: ['floor', 0.6, 0.05, -0.28],
  toolR: [0.5, 0.03, -0.8],
  toolL: [0.5, 0.03, -0.8],
  skirt: -0.3,
};

/** flat out. They breathe, and that is all */
export const lie = clip({ 0: LIE });

/** thrown on their back: the legs come down last */
export const sprawl = clip({
  0: { ...LIE, hips: [0, -0.6, 0], footL: [0.2, 0.55, 0.4, 0, 0.3], footR: [0.24, 0.62, 0.45, 0, 0.3], crisp: 2.4 },
  0.1: {
    ...LIE,
    hips: [0, -0.8, 0],
    chest: [-0.05, 0, 0],
    footL: [0.2, 0.42, 0.55, 0, 0.3],
    footR: [0.24, 0.5, 0.6, 0, 0.3],
  },
  0.22: { hips: [0, -0.72, 0.02], head: [0.3, 0, 0] },
  0.36: { ...LIE, crisp: 1.4 },
  0.7: { head: [0.05, -0.35, 0] },
  1.1: { ...LIE, crisp: 1 },
});

/** the head first, an elbow, round on to a knee; up; and a look at where this is */
export const wake = clip(
  together(
    {
      0: LIE,
      0.2: { head: [0.42, 0.2, 0], handL: ['floor', 0.56, 0.05, -0.4] },
      0.42: { handL: ['floor', 0.36, 0.05, -0.42], chest: [0.36, 0, 0] },
      0.7: { hips: [0.04, -0.77, -0.12], lean: [-0.66, 0.1, 0.1], chest: [0.42, 0.1, 0], head: [0.34, 0, 0] },
      0.72: {
        handL: ['floor', 0.3, 0.05, -0.46],
        handR: ['floor', 0.45, 0.14, 0.1],
        skirt: 0,
        footR: [0.2, 0, 0.6, -0.6, 0.35],
      },
      0.92: {
        hips: [0.05, -0.62, -0.02],
        lean: [-0.15, 0.1, 0.1],
        footR: [0.24, 0.1, 0.05, 0.3, 0.2],
        handL: ['floor', 0.3, 0.06, -0.3],
      },
      1.0: { toolR: null, toolL: null, kneeL: [0.1, 0.5, 1], kneeR: [0.3, 0.1, 1] },
      1.15: { hips: [0.02, -0.5, 0], lean: [0.16, 0, 0], chest: [0.44, 0, 0], head: [0.3, 0, 0], handR: null },
    },
    later(1.3, RISE),
    { 2.3: { head: [0, 0.4, 0] }, 2.6: { head: [0, -0.35, 0] }, 2.95: { head: [0, 0, 0] } },
  ),
);

/** only half of it: they sit, and have not got all their wits back */
export const sitUp = clip({
  0: LIE,
  0.2: { head: [0.42, 0.2, 0] },
  0.5: { chest: [0.42, 0, 0], handL: ['floor', 0.36, 0.05, -0.46] },
  0.72: { hips: [0, -0.77, -0.12], lean: [-0.35, 0.1, 0], chest: [0.34, 0, 0], head: [0.36, 0, 0], skirt: 0 },
  0.85: { handL: ['head', 0.08, 0.2, 0.08], handR: ['floor', 0.4, 0.05, -0.36], footL: [0.18, 0, 0.42, 0, 0.3] },
  1.0: { head: [0.3, 0.3, 0.1] },
  1.14: { head: [0.3, -0.34, 0] },
  1.28: { head: [0.28, 0.26, 0.08] },
  1.45: { head: [0.1, 0, 0], handL: ['head', 0.1, 0.18, 0.1], lean: [-0.3, 0.1, 0] },
});

// ------------------------------------------------------------ in the air
/** arms and legs look for something to hold on to */
export const fall = clip(
  round(0.9, 8, (a) => ({
    lean: [0.34, S(a) * 0.1, S(a + 1) * 0.08],
    chest: [-0.16, S(a + 1) * 0.12, 0],
    head: [0.36, 0, 0],
    handL: ['arm', 0.72 + S(a) * 0.12, 0.42 + S(a + 1.6) * 0.3, 0.1 + S(a) * 0.3],
    handR: ['arm', 0.72 + S(a + 2) * 0.12, 0.42 + S(a + 3.6) * 0.3, 0.1 - S(a) * 0.3],
    footL: [0.2, 0.34 + S(a) * 0.1, 0.18 + S(a + 1.5) * 0.18, 0.7, 0.1],
    footR: [0.2, 0.2 - S(a) * 0.1, -0.2 - S(a + 1.5) * 0.18, 0.9, 0.1],
    hips: [0, 0, 0],
  })),
  { loop: 0 },
);

/** through water: nothing hurries, and the hands float over the head */
export const sink = clip(
  round(3.4, 8, (a) => ({
    lean: [-0.1 + S(a) * 0.06, 0, S(a + 1) * 0.07],
    chest: [-0.12 + S(a + 0.8) * 0.06, S(a) * 0.1, 0],
    head: [-0.12, S(a + 2) * 0.12, S(a) * 0.08],
    handL: ['arm', 0.62 + S(a) * 0.1, 0.5 + S(a + 1.2) * 0.16, 0.24],
    handR: ['arm', 0.62 + S(a + 1) * 0.1, 0.42 + S(a + 2.4) * 0.16, 0.2],
    footL: [0.13, 0.12 + S(a) * 0.05, 0.1 + S(a + 1) * 0.06, 0.8, 0],
    footR: [0.13, 0.24 + S(a + 2) * 0.05, -0.16 - S(a) * 0.07, 1.1, 0],
    hips: [0, 0, 0],
    skirt: 0.3,
    crisp: 0.5,
  })),
  { loop: 0 },
);

/** off one foot, a hand ahead */
export const leap = clip({
  0: { ...UP, crisp: 1.8, lean: [0.2, 0, 0] },
  0.12: { lean: [0.26, -0.1, 0], chest: [-0.1, 0.25, 0], head: [-0.15, 0, 0] },
  0.16: { handR: ['chest', 0.3, 0.86, 0.36], handL: ['chest', 0.62, 0.36, -0.26] },
  0.2: { footL: [0.1, 0.42, 0.4, 0.1, 0], footR: [0.1, 0.34, -0.5, 1.1, 0] },
  0.5: { lean: [0.1, 0, 0], footL: [0.1, 0.24, 0.42, -0.1, 0], footR: [0.1, 0.4, -0.36, 1, 0] },
});

/** head over heels, knees to the chest */
export const tumble = clip(
  round(0.4, 4, (a) => ({
    hips: [0, 0, 0],
    lean: [0.2, 0, 0],
    chest: [0.75, S(a) * 0.12, 0],
    head: [0.5, 0, 0],
    handL: ['arm', 0.6 + S(a) * 0.15, 0.1 + S(a + 1) * 0.25, 0.4],
    handR: ['arm', 0.6 - S(a) * 0.15, 0.1 + S(a + 2) * 0.25, 0.4],
    footL: [0.16, 0.5 + S(a) * 0.08, 0.34, 0.4, 0.1],
    footR: [0.16, 0.42 - S(a) * 0.08, 0.2, 0.5, 0.1],
    crisp: 2,
  })),
  { loop: 0 },
);

const THREE = {
  hips: [0.02, -0.52, -0.02],
  lean: [0.36, 0, 0],
  footL: [0.3, 0, 0.24, 0, 0.35],
  footR: [0.12, 0, -0.5, 1.15, 0],
  kneeR: [0.2, -1, 0.35],
  handL: ['floor', 0.16, 0.06, 0.46],
  handR: ['chest', 0.62, 0.42, -0.22],
  toolR: [0.75, 0.35, -0.55],
};
/** out of the sky: the legs take it, then the back, a fist on the floor. The eyes come up before the rest does */
export const land = clip({
  0: { ...THREE, hips: [0, -0.2, 0], chest: [0.1, 0, 0], head: [0.2, 0, 0], crisp: 4 },
  0.07: { ...THREE, hips: [0.02, -0.6, -0.02], chest: [0.62, 0, 0], head: [0.5, 0, 0], crisp: 3.4 },
  0.24: { ...THREE, chest: [0.5, 0, 0], head: [0.42, 0, 0], crisp: 1.2 },
  0.44: { ...THREE, chest: [0.46, 0, 0], head: [0.36, 0, 0] },
  0.68: { ...THREE, chest: [0.38, 0, 0], head: [-0.42, 0, 0] },
});

// ------------------------------------------------------------ worn out
/** a hand on the ribs, and every step is thought about */
export const weary = clip(
  round(1.3, 6, (a) => ({
    hips: [-0.03, -0.07 + S(a) * 0.015, 0],
    lean: [0.14, 0, 0.05],
    chest: [0.36 + S(a) * 0.06, 0.1, 0.1],
    head: [0.3 - S(a) * 0.08, -0.1, 0.06],
    handL: ['chest', -0.02, 0.18, 0.2],
    elbowL: [1, -0.4, 0],
    crisp: 0.75,
  })),
  { loop: 0 },
);

/** the legs give way; a hand just catches it */
export const buckle = clip({
  0: { hips: [-0.03, -0.07, 0], chest: [0.36, 0.1, 0.1], head: [0.3, -0.1, 0.06], lean: [0.14, 0, 0.05], crisp: 0.9 },
  0.2: { hips: [-0.07, -0.2, 0.04], footR: [0.12, 0.02, -0.3, 0.9, 0], footL: [0.18, 0, 0.12, 0, 0.2] },
  0.42: {
    ...THREE,
    handR: ['staff', 0, -0.2, 0.05],
    toolR: null,
    chest: [0.6, 0, 0.08],
    head: [0.5, 0, 0.1],
    crisp: 1.5,
  },
  0.7: {
    ...THREE,
    handR: ['staff', 0, -0.2, 0.05],
    toolR: null,
    chest: [0.66, 0, 0.06],
    head: [0.62, 0, 0.12],
    crisp: 0.8,
  },
  1.1: { hips: [0.02, -0.55, -0.02], chest: [0.72, 0, 0.06], head: [0.7, 0, 0.12] },
});

/** from the floor: a hand to the lantern, as long as there is strength in it */
export const lastReach = clip({
  0: { handL: null, head: [0.1, 0.1, 0], crisp: 0.5 },
  0.5: { handL: ['lamp', 0, 0.3, 0.14] },
  0.95: { handL: ['lamp', 0, 0.08, 0.1], head: [0.24, 0.3, 0] },
  1.3: { handL: ['lamp', 0.01, 0.11, 0.1] },
  1.6: { handL: ['lamp', 0, 0.07, 0.1], head: [0.2, 0.26, 0] },
  2.3: { handL: ['lamp', 0.2, 0.0, 0.12], head: [0, 0.1, 0.1] },
});

/** from the floor: a hand to whoever lies next to them. p.spot is where that is */
export const reachOver = clip({
  0: { handL: null, head: [0.05, 0, 0], crisp: 0.5 },
  0.6: { handL: ['spot', 0, 0.4, 0] },
  1.3: { handL: ['spot', 0, 0.14, 0], head: [0.15, 0.4, 0] },
  2: { handL: ['spot', 0, 0.1, 0], head: [0.05, 0.45, 0] },
});

// ------------------------------------------------------------ standing about
/** on the way down or up: the weight on one leg, then on the other, a look over the side */
export const ride = clip(
  together(
    {
      0: { hips: [0.07, -0.02, 0], lean: [0.02, 0, 0.05], chest: [-0.02, 0.06, -0.06], head: [0.1, -0.25, 0] },
      1.0: { hips: [0.075, -0.03, 0], lean: [0.02, 0, 0.06], chest: [0.02, 0.1, -0.06], head: [0.18, -0.4, 0.05] },
      1.5: { head: [-0.05, 0.1, 0] },
      1.9: { hips: [0, -0.05, 0], lean: [0.02, 0, 0] },
      2.3: { hips: [-0.06, -0.02, 0], lean: [0.02, 0, -0.05], chest: [-0.04, -0.06, 0.05], head: [-0.1, 0.12, -0.04] },
      3.6: { hips: [-0.065, -0.03, 0], lean: [0.02, 0, -0.05], chest: [0, -0.04, 0.05], head: [0.05, -0.1, -0.04] },
      4.4: { hips: [0.07, -0.02, 0], lean: [0.02, 0, 0.05], chest: [-0.02, 0.06, -0.06], head: [0.1, -0.25, 0] },
    },
    { 0: { handR: STAFF, handL: HIP, elbowL: AKIMBO }, 4.4: { handR: STAFF, handL: HIP } },
  ),
  { loop: 0 },
);

/** a breath through the nose, a look up, a shake of the head, and a boot that has not got all day */
export const unimpressed = clip(
  together(
    {
      0: { ...UP, handR: STAFF, handL: null, footR: null },
      0.24: { hips: [0.07, -0.02, 0], lean: [0, 0, 0.06], chest: [0.05, 0, -0.06], handL: HIP, elbowL: AKIMBO },
      0.42: { chest: [-0.14, 0.1, -0.06], head: [-0.42, 0.3, 0.1] },
      0.85: { chest: [-0.12, 0.1, -0.06], head: [-0.4, 0.2, 0.12] },
      1.05: { chest: [0.1, 0, -0.06], head: [0.14, -0.2, 0.05] },
      1.2: { head: [0.1, 0.2, 0.05] },
      1.36: { head: [0.06, -0.1, 0.05] },
      1.55: { head: [0, 0, 0.08], hips: [0.075, -0.03, 0], handL: HIP, handR: STAFF },
    },
    Object.fromEntries(
      [0.5, 0.72, 0.94, 1.16, 1.38].flatMap((t) => [
        [t, { footR: [0.17, 0, 0.14, 0, 0.3] }],
        [t + 0.11, { footR: [0.17, 0, 0.14, -0.4, 0.3] }],
      ]),
    ),
  ),
);

/** head back, a hand over the eyes: how far does that go? */
export const lookUp = clip({
  0: { ...UP, handL: null },
  0.3: { hips: [0, -0.02, -0.05], chest: [-0.12, 0, 0], head: [-0.4, 0, 0] },
  0.45: { handL: ['chest', 0.3, 0.6, 0.3] },
  0.7: { hips: [0, 0, -0.07], lean: [-0.08, 0, 0], chest: [-0.2, 0, 0.03], head: [-0.55, 0.05, 0] },
  0.75: { handL: ['head', 0.05, 0.2, 0.24], elbowL: [1, 0, 0.2] },
  1.6: {
    hips: [0, 0, -0.08],
    lean: [-0.1, 0, 0],
    chest: [-0.22, 0, 0.03],
    head: [-0.62, 0.05, 0],
    handL: ['head', 0.05, 0.2, 0.24],
  },
});

/** the light in the air is for them, both arms open a little */
export const wonder = clip({
  0: { ...UP, handL: null, handR: null },
  0.5: { chest: [-0.06, 0, 0], head: [-0.28, 0.1, 0] },
  0.9: { handL: ['chest', 0.5, 0.36, 0.24], hips: [0, 0, -0.03] },
  1.4: { chest: [-0.16, 0, 0], head: [-0.5, -0.1, 0], handL: ['chest', 0.56, 0.5, 0.26], elbowL: [0.8, -0.8, -0.2] },
  2.4: { chest: [-0.2, 0, 0], head: [-0.62, 0.1, 0], handL: ['chest', 0.58, 0.56, 0.24] },
});

/** over the shoulder: the head, then the shoulders, and the hips no further than they must */
export const lookBack = clip({
  0: { ...UP },
  0.14: { hips: [0.04, -0.03, 0], head: [0.06, 0.3, 0] },
  0.34: { chest: [0, 0.4, 0], head: [-0.04, 0.95, 0] },
  0.5: { lean: [0, 0.28, 0.04], chest: [0, 0.55, 0.04], head: [-0.06, 1, 0.05], hips: [0.06, -0.03, 0] },
  1.05: { lean: [0, 0.3, 0.04], chest: [0.02, 0.56, 0.04], head: [0, 0.98, 0.05], hips: [0.06, -0.04, 0] },
  1.3: { chest: [0.06, 0.1, 0], head: [0.14, 0.2, 0], lean: [0, 0, 0] },
  1.5: { ...UP },
});

/** both sides, quickly: is anybody looking? */
export const lookAbout = clip({
  0: { ...UP },
  0.16: { hips: [0, -0.05, 0], chest: [0.08, 0, 0], head: [0.04, 0, 0] },
  0.3: { chest: [0.08, 0.25, 0], head: [0.02, 0.85, 0.05] },
  0.5: { chest: [0.08, 0.28, 0], head: [0, 0.9, 0.05] },
  0.7: { chest: [0.08, -0.26, 0], head: [0.02, -0.85, -0.05] },
  0.92: { chest: [0.08, -0.28, 0], head: [0, -0.9, -0.05] },
  1.12: { ...UP },
});

/** not today. A hand waves it all away */
export const shrugOff = clip({
  0: { chest: [0, 0, 0], head: [0, 0, 0], handL: null },
  0.25: { chest: [0.16, 0, 0], head: [0.26, 0.3, 0] },
  0.45: { head: [0.28, -0.34, 0] },
  0.65: { head: [0.26, 0.28, 0], handL: ['chest', 0.3, 0.56, 0.34] },
  0.85: { head: [0.2, -0.2, 0], handL: ['chest', 0.4, 0.7, 0.3], crisp: 1.6 },
  1.0: { handL: ['chest', 0.75, 0.36, 0.12], chest: [0.1, -0.12, 0] },
  1.25: { head: [0.06, 0, 0], handL: null },
  1.45: { chest: [0, 0, 0], head: [0, 0, 0], crisp: 1 },
});

/** a grave with one's own name on it. The head goes to one side, and then from side to side */
export const readStone = clip({
  0: { hips: [0.05, -0.02, 0], lean: [0.04, 0, 0.04], chest: [0.16, 0, -0.03], head: [0.42, 0.12, 0], handR: STAFF },
  0.7: { hips: [0.05, -0.04, 0.02], lean: [0.1, 0, 0.04], chest: [0.24, 0, -0.03], head: [0.44, 0.1, 0.22] },
  1.3: { hips: [0.05, -0.04, 0.02], chest: [0.24, 0, -0.03], head: [0.44, 0.1, 0.2] },
  1.5: { chest: [0.1, 0, 0], head: [0.24, 0.32, 0.05] },
  1.72: { head: [0.22, -0.3, 0] },
  1.94: { head: [0.2, 0.24, 0] },
  2.2: { ...UP, handR: null },
});

/** from the shoulder, from the coat, and a roll of the shoulders to see that all of it is still there */
export const dust = clip({
  0: { ...UP, handL: null },
  0.2: { chest: [0.14, -0.16, 0], head: [0.36, -0.45, 0], handL: ['chest', 0.1, 0.5, 0.3] },
  0.32: { handL: ['chest', -0.18, 0.62, 0.16], crisp: 1.7 },
  0.44: { handL: ['chest', -0.3, 0.44, 0.24] },
  0.55: { handL: ['chest', -0.17, 0.6, 0.18] },
  0.67: { handL: ['chest', -0.3, 0.4, 0.25] },
  0.82: { chest: [0.32, 0.1, 0.05], head: [0.42, 0.35, 0], hips: [0, -0.04, -0.03], handL: ['hips', 0.12, 0.1, 0.24] },
  0.94: { handL: ['hips', 0.18, -0.16, 0.22] },
  1.05: { handL: ['hips', 0.12, 0.08, 0.26] },
  1.17: { handL: ['hips', 0.2, -0.16, 0.2], crisp: 1.2 },
  1.36: { chest: [-0.1, 0, 0.06], head: [0, 0, -0.1], handL: null, hips: [0, 0.01, 0] },
  1.6: { ...UP },
});

/** through something one cannot see through: an arm ahead, and then it is swept aside */
export const parting = clip({
  0: { chest: [0.16, -0.2, 0], head: [0.16, 0.25, 0], handL: ['chest', 0.02, 0.66, 0.44], elbowL: [1, -0.3, 0.1] },
  0.9: { chest: [0.14, -0.24, 0], head: [0.14, 0.3, 0], handL: ['chest', -0.02, 0.7, 0.42] },
  1.15: { chest: [0, 0.16, 0], head: [-0.02, 0, 0], handL: ['chest', 0.5, 0.74, 0.34], crisp: 1.4 },
  1.35: { handL: ['chest', 0.78, 0.5, 0.05], chest: [-0.04, 0.2, 0] },
  1.7: { handL: null, chest: [0, 0, 0], head: [0, 0, 0], crisp: 1 },
});

// ------------------------------------------------------------ light
const HIGH = { handL: ['chest', 0.2, 1.16, 0.18], chest: [-0.13, -0.06, 0.05], head: [-0.26, 0.2, 0] };
/** the lantern off the belt, up, and higher: on their toes for a moment */
export const raise = clip(
  {
    0: { ...UP, handL: null, lamp: 0, elbowL: [0.7, -0.7, -0.2] },
    0.2: { hips: [0.03, -0.07, 0], chest: [0.16, 0.14, 0.05], head: [0.26, 0.35, 0], handL: ['lamp', 0, 0.12, 0.05] },
    0.27: { lamp: 0 },
    0.34: { lamp: 1, handL: ['lamp', 0.02, 0.16, 0.08] },
    0.58: { handL: ['chest', 0.32, 0.72, 0.36], hips: [0.02, -0.01, 0] },
    0.78: { ...HIGH, handL: ['chest', 0.18, 1.22, 0.16], hips: [0.02, 0.04, 0.01], chest: [-0.18, -0.08, 0.06] },
    1.05: { ...HIGH, hips: [0.02, 0, 0] },
    2.05: {
      ...HIGH,
      handL: ['chest', 0.22, 1.13, 0.2],
      chest: [-0.1, -0.04, 0.05],
      head: [-0.2, 0.1, 0],
      hips: [0.03, -0.01, 0],
    },
    3.05: { ...HIGH, hips: [0.02, 0, 0] },
  },
  { loop: 1.05 },
);

/** the same, while they walk: high from the first step on */
export const bear = clip({ 0: { ...HIGH, lamp: 1, elbowL: [0.7, -0.7, -0.2] } });

/** both hands under something small and bright that comes up out of the floor (p.spot) */
export const cup = clip({
  0: { ...KNEE, head: [0.4, 0, 0], handL: ON_KNEE },
  0.5: { ...KNEE, chest: [0.3, 0, 0], head: [0.44, 0, 0] },
  0.8: { handL: ['spot', 0.24, 0.1, -0.02], handR: ['spot', 0.26, 0.1, -0.02] },
  1.15: {
    handL: ['spot', 0.15, -0.12, -0.04],
    handR: ['spot', 0.15, -0.12, -0.04],
    chest: [0.24, 0, 0],
    head: [0.24, 0, 0],
  },
  1.9: { ...KNEE, chest: [0.16, 0, 0], head: [0.1, 0, 0] },
});

/** up with it, out of the knees, and over the head (p.spot goes ahead of the hands) */
export const offer = clip(
  {
    0: { ...KNEE, chest: [0.16, 0, 0], head: [0.1, 0, 0] },
    0.22: { hips: [0.03, -0.49, 0.05], lean: [0.2, 0, 0], chest: [0.3, 0, 0], head: [0, 0, 0] },
    0.55: {
      hips: [0.04, -0.18, 0.1],
      lean: [0.14, 0, 0],
      chest: [0.06, 0, 0],
      head: [-0.2, 0, 0],
      footR: [0.1, 0.03, -0.4, 1.1, 0],
    },
    0.72: { footR: [0.12, 0.07, -0.1, 0.5, 0], footL: [0.13, 0, 0.3, 0, 0.12] },
    0.9: { hips: [0, 0.03, 0.05], lean: [-0.02, 0, 0], chest: [-0.2, 0, 0], head: [-0.46, 0, 0], footR: null },
    1.05: { footL: null },
    1.3: { hips: [0, 0, 0], lean: [-0.04, 0, 0], chest: [-0.22, 0, 0.03], head: [-0.5, 0, 0] },
    2.3: { hips: [0.03, -0.015, 0], lean: [-0.04, 0, 0.02], chest: [-0.18, 0, -0.03], head: [-0.44, 0.06, 0] },
    3.3: { hips: [0, 0, 0], lean: [-0.04, 0, 0], chest: [-0.22, 0, 0.03], head: [-0.5, 0, 0] },
  },
  { loop: 1.3 },
);

/** standing, both hands after something that leaves them and goes up (p.spot) */
export const uphold = clip({
  0: { ...UP, handL: null, handR: null },
  0.25: { hips: [0, -0.08, 0], chest: [0.14, 0, 0], handL: ['spot', 0.3, -0.05, 0], handR: ['spot', 0.3, -0.05, 0] },
  0.7: { hips: [0, 0.03, 0], chest: [-0.16, 0, 0], head: [-0.36, 0, 0], handL: ['spot', 0.26, -0.1, 0] },
  0.8: { handR: ['spot', 0.26, -0.1, 0] },
  1.3: { hips: [0, 0, 0], chest: [-0.2, 0, 0], head: [-0.5, 0, 0] },
});

// ------------------------------------------------------------ with others
/** leaning out as far as one can, for somebody who is only just going to make it (p.spot) */
export const lendHand = clip({
  0: { ...UP, handL: null, handR: STAFF },
  0.2: {
    hips: [0, -0.1, 0.04],
    lean: [0.2, 0, 0],
    chest: [0.24, -0.2, 0],
    handL: ['spot', 0, 0.1, 0],
    elbowL: [1, -0.4, 0],
  },
  0.5: { hips: [0, -0.12, 0.05], lean: [0.24, 0, 0], chest: [0.26, -0.25, 0], handL: ['spot', 0, 0, 0], crisp: 1.5 },
  // and back with the whole weight of them
  0.75: { hips: [0, -0.1, -0.12], lean: [-0.1, 0, 0], chest: [-0.06, 0.1, 0], handL: ['chest', 0.2, 0.5, 0.42] },
  1.1: { ...UP, handL: null, crisp: 1 },
});

/** the one who is only just going to make it */
export const caught = clip({
  0: {
    hips: [0, -0.3, 0.02],
    lean: [0.3, 0, 0],
    chest: [0.3, 0, 0],
    head: [0, 0, 0],
    handL: ['spot', 0, 0.9, 0],
    crisp: 1.8,
  },
  0.16: { hips: [0, -0.36, 0.05], chest: [0.44, 0, 0], head: [0.2, 0, 0] },
  0.5: { hips: [0.02, -0.14, 0], lean: [0.14, 0, 0], chest: [0.3, 0, 0], handL: null, crisp: 1 },
  0.8: { hips: [0, -0.1, 0], chest: [0.42, 0, 0], head: [0.2, 0, 0], handL: ['knee', 0, 0.08, 0] },
  1.3: { hips: [0, -0.11, 0], chest: [0.38, 0, 0], head: [-0.2, 0, 0], handL: ['knee', 0, 0.08, 0] },
  1.7: { ...UP, handL: null },
});

/** up from where the emote `sit` leaves them */
export const standUp = clip({
  0: { ...SEAT, ...LEGS, chest: [-0.12, -0.08, 0], head: [0, -0.55, 0.04], handL: ['floor', 0.02, 0.05, -0.5] },
  0.22: { chest: [0.3, 0, 0], head: [0.1, -0.3, 0], footL: [0.3, 0.05, 0.3, 0, 0.5], footR: [0, 0, 0.16, 0, -0.4] },
  0.42: { hips: [0, -0.68, 0], lean: [0.2, 0.7, 0], chest: [0.44, 0, 0], footL: [0.18, 0, 0.18, 0, 0.3] },
  0.5: { handL: ['floor', 0.05, 0.08, -0.4], handR: null, footR: [0.08, 0, 0.02, 0.2, -0.1] },
  0.72: { hips: [0, -0.32, 0.06], lean: [0.34, 0.35, 0], chest: [0.36, 0, 0], handL: ['knee', 0, 0.08, 0] },
  0.95: {
    hips: [0, 0.01, 0.02],
    lean: [0.04, 0, 0],
    chest: [-0.08, 0, 0],
    head: [-0.05, 0, 0],
    footL: null,
    footR: null,
  },
  1.05: { handL: null },
  1.2: { ...UP },
});
