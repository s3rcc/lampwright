// How a hero acts out each emote (EMOTES in src/game/emotes.js), as key poses (acting/clip.js says what a key can say).
// The hands are empty, and one performance fits all eight bodies. The camera looks steeply down: what is held out in
// front seems to hang, so hands go up or to the side.
import { beats, clip, together } from './acting/clip.js';

const bare = { bare: true };
const S = Math.sin;
const HIP = ['hips', 0.24, 0.1, 0.05];
const AKIMBO = [1, -0.1, -0.55];

/** they see somebody, shift their weight, and the arm goes up with the elbow first */
const wave = clip(
  together(
    {
      0: { hips: [0, -0.02, 0], lean: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], handR: null, handL: null },
      0.16: { hips: [-0.03, -0.05, 0], chest: [0.08, 0.1, -0.05], elbowR: [1, -0.6, -0.4] },
      0.3: { handR: ['chest', 0.4, 0.3, 0.26], handL: HIP, elbowL: AKIMBO, head: [-0.05, 0, 0.05] },
      0.5: { hips: [0.07, -0.02, 0], lean: [0, 0, 0.09], chest: [-0.05, 0.06, 0.13], elbowR: [1, -0.25, -0.1] },
      0.58: { handR: ['chest', 0.44, 1.02, 0.12], head: [-0.06, 0, 0.14], crisp: 1.7 },
    },
    // each one a little smaller than the last, and the head goes with them
    beats(0.76, 0.17, 7, (i) => {
      const far = 0.21 * (1 - i * 0.09) * (i % 2 ? -1 : 1);
      return {
        handR: ['chest', 0.46 + far, 1.0 - Math.abs(far) * 0.35, 0.13],
        chest: [-0.04, 0.05, 0.13 + far * 0.2],
        head: [-0.06, 0, 0.14 + (i % 2 ? 0.05 : -0.02)],
      };
    }),
    {
      1.95: { handR: ['chest', 0.47, 0.98, 0.13], crisp: 1.2, handL: HIP },
      2.1: { hips: [0.05, -0.04, 0], lean: [0, 0, 0.05], chest: [0.04, 0, 0.04], head: [0.05, 0, 0.04] },
      2.2: { handR: ['chest', 0.52, 0.45, 0.24], handL: HIP },
      2.4: { handR: null, handL: null, hips: [0, -0.02, 0], lean: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0] },
    },
  ),
  bare,
);

/** a foot back, one arm out, the other across: down with a flourish, and up again from the hips, the head last */
const bow = clip(
  {
    0: {
      hips: [0, -0.01, 0],
      lean: [0, 0, 0],
      chest: [0, 0, 0],
      head: [0, 0, 0],
      handL: null,
      handR: null,
      footR: null,
    },
    0.22: { chest: [-0.12, 0, 0], head: [-0.1, 0, 0], hips: [0.04, 0.0, 0], handR: ['chest', 0.62, 0.72, 0.18] },
    0.3: { footR: [0.14, 0.05, -0.1, 0.3, 0.3], handL: ['chest', 0.42, 0.25, 0.1] },
    0.45: { footR: [0.15, 0, -0.32, 0.35, 0.45] },
    0.5: { handR: ['chest', 0.2, 0.5, 0.42], handL: ['chest', 0.6, 0.4, -0.12], elbowR: [1, -0.4, 0.1] },
    0.72: { hips: [0.02, -0.13, -0.14], lean: [0.42, 0, 0], chest: [0.5, -0.1, 0.03], head: [0.1, 0, 0] },
    0.8: { handR: ['chest', -0.06, 0.2, 0.24], handL: ['chest', 0.68, 0.62, -0.22] },
    0.95: { hips: [0.02, -0.16, -0.16], lean: [0.5, 0, 0], chest: [0.66, -0.12, 0.04], head: [0.42, 0, 0.05] },
    1.35: { hips: [0.02, -0.15, -0.16], lean: [0.48, 0, 0], chest: [0.62, -0.1, 0.04], head: [0.46, 0.04, 0.04] },
    1.4: {
      handR: ['chest', -0.05, 0.21, 0.23],
      handL: ['chest', 0.66, 0.6, -0.24],
      footR: [0.15, 0, -0.32, 0.35, 0.45],
    },
    1.65: { hips: [0.01, -0.05, -0.05], lean: [0.12, 0, 0], chest: [0.34, 0, 0], head: [0.3, 0, 0] },
    1.8: { handR: ['chest', 0.34, 0.4, 0.4], handL: null, footR: [0.13, 0.05, -0.14, 0.2, 0.3] },
    1.95: { hips: [0, 0, 0], lean: [0, 0, 0], chest: [-0.05, 0, 0], head: [0.02, 0, 0], footR: null },
    2.2: { handR: null, chest: [0, 0, 0], head: [-0.04, 0, 0], hips: [0, -0.01, 0] },
  },
  bare,
);

/** down first, or nobody could jump. The arms pull the body up, the knees take it back. t: when they push off */
const leap = (t, high, side) => ({
  [t - 0.2]: { hips: [0, -0.05, 0], footL: [0.12, 0, 0, 0], footR: [0.12, 0, 0, 0] },
  [t - 0.08]: {
    hips: [0, -0.22, -0.04],
    lean: [0.2, 0, 0],
    chest: [0.28, 0, 0],
    head: [0.12, 0, 0],
    handL: ['chest', 0.42, 0.08, -0.16],
    handR: ['chest', 0.42, 0.08, -0.16],
    footL: [0.12, 0, 0, 0],
    footR: [0.12, 0, 0, 0],
  },
  [t + 0.03]: { hips: [0, 0.03, 0], lean: [-0.02, 0, 0], footL: [0.12, 0.01, 0, 0.75], footR: [0.12, 0.01, 0, 0.75] },
  [t + 0.12]: { chest: [-0.16, side * 0.15, side * 0.06], handL: ['chest', 0.4, 0.95, 0.1] },
  [t + 0.15]: { handR: ['chest', 0.4, 1.0, 0.1] },
  [t + 0.2]: {
    hips: [0, high, 0],
    lean: [-0.08, 0, side * 0.05],
    head: [-0.25, 0, 0],
    footL: [0.15, high * (side > 0 ? 1.25 : 0.95), -0.08, 0.6],
    footR: [0.15, high * (side > 0 ? 0.95 : 1.25), -0.08, 0.6],
    handL: ['chest', 0.34, 1.08, 0.06],
    handR: ['chest', 0.34, 1.12, 0.06],
  },
  [t + 0.37]: { hips: [0, 0.02, 0], footL: [0.15, 0.01, 0, 0.3], footR: [0.15, 0.01, 0, 0.3] },
  [t + 0.47]: { hips: [0, -0.17, -0.03], lean: [0.12, 0, 0], chest: [0.16, 0, 0], head: [0.02, 0, 0] },
  [t + 0.48]: {
    footL: [0.15, 0, 0, 0],
    footR: [0.15, 0, 0, 0],
    handL: ['chest', 0.52, 0.8, 0.2],
    handR: ['chest', 0.52, 0.82, 0.2],
  },
});

const cheer = clip(
  together(
    {
      0: {
        hips: [0, 0, 0],
        chest: [0, 0, 0],
        head: [0, 0, 0],
        handL: null,
        handR: null,
        crisp: 1.5,
        footL: null,
        footR: null,
      },
    },
    leap(0.3, 0.3, 1),
    leap(1.02, 0.36, -1),
    {
      // and one fist for luck
      1.68: {
        hips: [-0.03, -0.08, 0],
        chest: [0.16, -0.25, 0],
        handR: ['chest', 0.34, 0.3, 0.26],
        handL: HIP,
        elbowL: AKIMBO,
        crisp: 2,
      },
      1.84: {
        hips: [0.05, 0.0, 0],
        chest: [-0.14, 0.3, 0.12],
        head: [-0.24, 0, 0.1],
        handR: ['chest', 0.26, 1.14, 0.14],
      },
      2.05: { chest: [-0.08, 0.22, 0.09], handR: ['chest', 0.3, 1.02, 0.16], handL: HIP },
      2.2: { handR: ['chest', 0.28, 1.08, 0.15], head: [-0.2, 0, 0.08], hips: [0.04, -0.02, 0] },
      2.5: {
        hips: [0, -0.02, 0],
        chest: [0, 0, 0],
        head: [0, 0, 0],
        handR: null,
        handL: null,
        lean: [0, 0, 0],
        footL: [0.12, 0, 0, 0],
        footR: [0.12, 0, 0, 0],
      },
    },
  ),
  bare,
);

/** one hand strikes, the other one is struck; the whole back is in it */
const clap = clip(
  together(
    {
      0: { hips: [0, -0.02, 0], chest: [0, 0, 0], head: [0, 0, 0], handL: null, handR: null, crisp: 2.4 },
      0.2: {
        handL: ['chest', 0.2, 0.46, 0.36],
        handR: ['chest', 0.34, 0.54, 0.34],
        elbowL: [1, -0.5, 0],
        elbowR: [1, -0.4, 0],
      },
    },
    beats(0.28, 0.14, 21, (i) => {
      const open = i % 2;
      const way = S((i * Math.PI) / 8);
      return {
        handL: ['chest', open ? 0.17 : 0.035, 0.5 + way * 0.02, 0.4],
        handR: ['chest', open ? 0.3 : 0.07, (open ? 0.62 : 0.52) + way * 0.02, 0.4],
        hips: [way * 0.045, open ? -0.01 : -0.045, 0],
        lean: [0, 0, way * 0.05],
        chest: [open ? -0.03 : 0.06, way * 0.1, -way * 0.04],
        head: [open ? -0.1 : 0.04, way * 0.08, way * 0.07],
      };
    }),
  ),
  { ...bare, loop: 0.84 },
);

/** in with the breath, over with it, a hand on the belly and one on the knee; it comes in fits, and will not stop */
const laugh = clip(
  together(
    {
      0: { hips: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], lean: [0, 0, 0], handL: null, handR: null, crisp: 1.2 },
      0.24: { hips: [0, 0, -0.03], chest: [-0.24, 0, 0], head: [-0.36, 0, 0.06], handL: ['chest', 0.1, 0.16, 0.22] },
      0.3: { crisp: 1.8, handR: ['chest', 0.4, 0.3, 0.22] },
    },
    beats(0.34, 0.1, 13, (i) => {
      const out = i % 2 ? 0.055 : -0.03;
      const down = Math.min(1, i / 5);
      return {
        hips: [0.02, -0.03 - down * 0.1 - out * 0.4, -down * 0.1],
        lean: [down * 0.3, 0, 0.03],
        chest: [-0.2 + down * 0.72 + out, 0.05, out * 0.3],
        head: [-0.3 + down * 0.5 - out * 1.6, 0, 0.05 + out * 0.5],
        handL: ['chest', 0.06, 0.15 + out * 0.2, 0.22],
        ...(i > 3 ? { handR: ['knee', 0.02, 0.07 + (i === 6 || i === 8 ? 0.16 : 0), 0.05] } : {}),
      };
    }),
    beats(1.7, 0.11, 9, (i) => {
      const out = (i % 2 ? 0.045 : -0.025) * (1 - i * 0.06);
      const up = Math.min(1, i / 3);
      return {
        hips: [-0.02, -0.12 + up * 0.09 - out * 0.4, -0.1 + up * 0.1],
        lean: [0.3 - up * 0.32, 0, -0.03],
        chest: [0.5 - up * 0.72 + out, -0.08, out * 0.3],
        head: [0.15 - up * 0.52 - out * 1.5, 0, -0.08],
        handL: ['chest', 0.08, 0.18 + out * 0.2, 0.22],
        handR: i > 1 ? ['chest', 0.14, 0.2 + out * 0.2, 0.22] : ['knee', 0.04, 0.1, 0.05],
      };
    }),
    {
      // the tear is wiped away
      2.75: {
        chest: [0.08, 0, 0],
        head: [0.1, -0.1, -0.1],
        hips: [0, -0.03, 0],
        lean: [0, 0, 0],
        handR: ['head', 0.09, 0.16, 0.2],
        handL: ['chest', 0.1, 0.16, 0.22],
      },
      3: { chest: [0, 0, 0], head: [0, 0, 0], handR: ['head', 0.17, 0.12, 0.2], handL: null },
    },
  ),
  bare,
);

/** a look at the floor, a hand to it, down; one leg out and one knee up. Turned to the side, or the legs could not be
 *  seen. Then they sit there, breathe and look about, and now and then a foot moves */
export const SEAT = { hips: [0, -0.735, -0.12], lean: [-0.16, 0.9, 0] };
export const LEGS = { footL: [0.62, 0, 0.38, -0.45, 0.85], footR: [-0.22, 0, 0.26, 0, -0.8] };
const sit = clip(
  {
    0: {
      hips: [0, 0, 0],
      lean: [0, 0, 0],
      chest: [0, 0, 0],
      head: [0, 0, 0],
      handL: null,
      handR: null,
      footL: null,
      footR: null,
    },
    0.25: { hips: [0, -0.1, -0.06], lean: [0.2, 0.3, 0], chest: [0.35, 0.3, 0], head: [0.35, 0.5, 0] },
    0.3: { footL: [0.16, 0, 0.12, 0, 0.3], footR: [0.05, 0, 0.05, 0, -0.2], handL: ['chest', 0.5, 0.1, -0.05] },
    0.6: { hips: [0, -0.46, -0.16], lean: [0.1, 0.7, 0], chest: [0.42, 0.1, -0.06], head: [0.1, 0.2, 0] },
    0.62: { handL: ['floor', 0.02, 0.1, -0.5], handR: ['chest', 0.4, 0.3, 0.4], footR: [-0.16, 0, 0.22, 0, -0.6] },
    0.84: { hips: [0, -0.75, -0.13], lean: [-0.05, 0.88, 0], chest: [0.16, -0.05, 0], head: [0.12, -0.3, 0] },
    0.95: { ...SEAT, footL: [0.4, 0.06, 0.28, -0.2, 0.7], skirt: 0.1 },
    1.2: { chest: [-0.2, -0.05, 0], head: [-0.1, -0.5, 0.05], ...LEGS },
    1.3: { handR: ['knee', 0.0, 0.07, 0.03], handL: ['floor', 0.02, 0.05, -0.5] },
    1.6: { ...SEAT, chest: [-0.12, -0.08, 0], head: [0, -0.55, 0.04], ...LEGS, handR: ['knee', 0.0, 0.07, 0.04] },
    3: { chest: [-0.08, -0.12, 0.02], head: [-0.06, -0.2, 0.03] },
    3.5: { footL: [0.62, 0, 0.38, -0.45, 0.85] },
    3.75: { footL: [0.61, 0, 0.375, -0.2, 0.7] },
    4: { footL: [0.62, 0, 0.38, -0.5, 0.95] },
    4.6: { chest: [-0.15, -0.02, -0.02], head: [-0.22, -0.75, -0.04], footL: [0.62, 0, 0.38, -0.45, 0.85] },
    6.4: { chest: [-0.07, -0.1, 0.02], head: [0.14, -0.6, 0.1], handR: ['knee', 0.01, 0.075, 0.02] },
    8: {
      ...SEAT,
      chest: [-0.12, -0.08, 0],
      head: [0, -0.55, 0.04],
      ...LEGS,
      handR: ['knee', 0.0, 0.07, 0.04],
      handL: ['floor', 0.02, 0.05, -0.5],
    },
  },
  { ...bare, loop: 1.6 },
);

/** the Lamplighter's jig: step and hop, a knee up on every one, a heel out on the fourth. The arms change after four */
const STEP = 0.36;
const jig = clip(
  together(
    { 0: { crisp: 2.6, handL: null, handR: null } },
    ...Array.from({ length: 19 }, (_, i) => {
      const t = i * STEP;
      const left = i % 2 === 0; // who carries the weight
      const s = left ? 1 : -1;
      const [down, up] = left ? ['footL', 'footR'] : ['footR', 'footL'];
      const kick = i % 4 === 3;
      const first = Math.floor(i / 4) % 2 === 0;
      const [free, hip] = first ? ['R', 'L'] : ['L', 'R'];
      const keys = {
        [t + 0.02]: {
          [down]: [0.08, 0, 0.02, 0.1, 0.25],
          [up]: [0.12, 0.05, -0.08, 0.7, 0.2],
          hips: [s * 0.05, -0.045, 0],
          lean: [0.02, -s * 0.12, -s * 0.05],
        },
        [t + 0.08]: { hips: [s * 0.055, -0.1, 0], chest: [0.12, s * 0.2, s * 0.06], head: [0.02, -s * 0.1, -s * 0.06] },
        [t + 0.2]: {
          [down]: [0.08, 0.02, 0.02, 0.6, 0.25],
          [up]: kick ? [0.16, 0.2, 0.46, -0.5, 0.1] : [0.1, 0.36, 0.2, 0.75, 0.15],
          hips: [s * 0.04, 0.045, 0],
          lean: [-0.03, -s * 0.18, s * 0.03],
          chest: [-0.03, s * 0.26, -s * 0.04],
          head: [-0.08, -s * 0.12, s * 0.08],
          ['hand' + free]: ['chest', 0.36 - s * 0.05, 1.06, 0.08],
          ['elbow' + free]: [1, 0, -0.2],
          ['hand' + hip]: HIP,
          ['elbow' + hip]: AKIMBO,
        },
        [t + 0.27]: { [down]: [0.08, 0.06, 0.02, 0.6, 0.25] },
      };
      keys[t + 0.02]['hand' + free] = ['chest', 0.42 + s * 0.05, 0.92, 0.12];
      return keys;
    }),
  ),
  { ...bare, time: 16 * STEP + 0.02, loop: 8 * STEP + 0.02 },
);

/** on the ball of one foot: the eyes stay with whoever is watching as long as the neck allows (Body.gaze) */
const ROUND = (Math.PI * 2) / 6.5; // seconds for one turn, as fast as EMOTES says
const whirl = clip(
  {
    0: {
      hips: [0, 0, 0],
      lean: [0, 0, 0],
      chest: [0, 0, 0],
      handL: null,
      handR: null,
      footL: null,
      footR: null,
      crisp: 1.4,
    },
    0.16: {
      hips: [0, -0.16, 0],
      chest: [0.12, -0.45, 0],
      handL: ['chest', 0.05, 0.4, 0.42],
      handR: ['chest', 0.62, 0.45, 0.02],
    },
    0.3: { footL: [0.02, 0, 0, 0.35, 0.1], footR: [0.2, 0.05, -0.1, 0.6, 0.2] },
    0.5: { hips: [0, 0.035, 0], lean: [-0.03, 0, 0.03], chest: [-0.08, 0.15, 0.03] },
    0.55: {
      handL: ['chest', 0.7, 0.66, 0.02],
      handR: ['chest', 0.7, 0.6, 0.02],
      footL: [0.0, 0, 0, 0.5, 0],
      footR: [0.1, 0.3, 0.06, 0.8, 0.9],
    },
    0.8: {
      handL: ['chest', 0.66, 0.66, 0.05],
      handR: ['chest', 0.66, 0.6, 0.05],
      hips: [0, 0.04, 0],
      footL: [0.0, 0, 0, 0.5, 0],
      footR: [0.1, 0.3, 0.06, 0.8, 0.9],
      chest: [-0.08, 0.15, 0.03],
      lean: [-0.03, 0, 0.03],
    },
    [0.8 + ROUND / 2]: {
      handL: ['chest', 0.2, 1.12, 0.1],
      handR: ['chest', 0.2, 1.12, 0.1],
      hips: [0, 0.055, 0],
      footL: [0.0, 0, 0, 0.62, 0],
      footR: [0.06, 0.4, 0.06, 0.9, 1.1],
      chest: [-0.1, 0.05, -0.03],
    },
    [0.8 + ROUND]: {
      handL: ['chest', 0.6, 0.88, 0.06],
      handR: ['chest', 0.6, 0.84, 0.06],
      hips: [0, 0.02, 0],
      chest: [-0.05, 0.1, 0.05],
    },
    [0.8 + ROUND * 1.5]: {
      handL: ['chest', 0.7, 0.5, 0.06],
      handR: ['chest', 0.7, 0.72, 0.0],
      hips: [0, 0.045, 0],
      footL: [0.0, 0, 0, 0.5, 0],
      footR: [0.22, 0.24, -0.16, 0.9, 0.7],
    },
    [0.8 + ROUND * 2]: {
      handL: ['chest', 0.66, 0.66, 0.05],
      handR: ['chest', 0.66, 0.6, 0.05],
      hips: [0, 0.04, 0],
      footL: [0.0, 0, 0, 0.5, 0],
      footR: [0.1, 0.3, 0.06, 0.8, 0.9],
      chest: [-0.08, 0.15, 0.03],
      lean: [-0.03, 0, 0.03],
    },
  },
  { ...bare, loop: 0.8 },
);

/** eyes shut, all the weight from one foot to the other; it goes up through the back and out at the hands */
const SLOW = 1.9;
const over = (t, s) => ({
  [t]: {
    hips: [s * 0.14, -0.06, 0],
    lean: [0, s * 0.14, s * 0.17],
    ['foot' + (s > 0 ? 'R' : 'L')]: [0.17, 0, 0.03, 0.55, 0.3],
    ['foot' + (s > 0 ? 'L' : 'R')]: [0.13, 0, 0, 0, 0.15],
  },
  [t + SLOW / 4]: { hips: [0, -0.12, 0], lean: [0.02, 0, 0] },
  [t + 0.16]: { chest: [-0.04, -s * 0.18, -s * 0.33] },
  [t + 0.26]: { head: [0.06, s * 0.1, s * 0.2] },
  [t + 0.24]: {
    ['hand' + (s > 0 ? 'L' : 'R')]: ['chest', 0.34, 0.92, 0.12],
    ['hand' + (s > 0 ? 'R' : 'L')]: ['chest', 0.5, 0.78, 0.14],
  },
});
const sway = clip(
  together(
    {
      0: {
        hips: [0, 0, 0],
        lean: [0, 0, 0],
        chest: [0, 0, 0],
        head: [0, 0, 0],
        handL: null,
        handR: null,
        footL: null,
        footR: null,
      },
    },
    ...[0, 1, 2, 3, 4, 5].map((i) => over(0.45 + (i * SLOW) / 2, i % 2 ? -1 : 1)),
    Object.fromEntries(
      [0, 1, 2, 3, 4].map((i) => {
        const s = i % 2 ? -1 : 1;
        return [
          0.45 + ((i + 0.5) * SLOW) / 2 + 0.24,
          { handL: ['chest', 0.4 - s * 0.12, 1.02, 0.1], handR: ['chest', 0.4 + s * 0.12, 1.02, 0.1] },
        ];
      }),
    ),
  ),
  { ...bare, time: 0.45 + 2 * SLOW, loop: 0.45 + SLOW },
);

export const EMOTE_CLIPS = { wave, bow, cheer, clap, laugh, sit, jig, whirl, sway };
