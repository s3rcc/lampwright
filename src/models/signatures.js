// How each Lampwright shows who they are, with their own weapon (scenes/flourishes.js plays them and lights them up).
// All of them have the same bones: they gather it, it breaks out at HIT, it is held as long as a breath, and let go.
import { clip } from './acting/clip.js';

export const HIT = 0.57; // seconds into it. A longer or shorter one is played slower or faster
export const LENGTH = 1.7;

const UP = { hips: [0, 0, 0], lean: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0] };
const BY = { handL: null, handR: null, footL: null, footR: null, toolL: null, toolR: null };
const START = { ...UP, ...BY, crisp: 1.2 };
const END = { ...UP, crisp: 1 };
const HIP = ['hips', 0.24, 0.1, 0.05];
const AKIMBO = [1, -0.1, -0.55];

export const SIGNATURES = {
  /** the lamp on the staff comes from behind the shoulder and goes up like a flag */
  maren: clip({
    0: START,
    0.2: { hips: [-0.06, -0.13, -0.03], lean: [0.04, -0.2, 0], chest: [0.18, -0.4, 0], head: [0.06, 0.45, 0] },
    0.26: { handR: ['chest', 0.52, 0.2, -0.14], toolR: [0.5, 0.6, -0.7], handL: ['chest', 0.32, 0.4, 0.34] },
    0.42: { handR: ['chest', 0.56, 0.62, 0.16], toolR: [0.6, 0.8, 0.2], crisp: 2 },
    0.55: { handR: ['chest', 0.28, 1.16, 0.14], toolR: [0.05, 1, 0.08], handL: ['chest', 0.68, 0.44, -0.12] },
    0.58: { hips: [0.05, 0.03, 0.04], lean: [-0.03, 0.1, 0], chest: [-0.2, 0.24, 0.07], head: [-0.36, 0, 0.05] },
    0.6: { footL: [0.13, 0, 0.08, 0, 0.25], footR: [0.15, 0, -0.12, 0.45, 0.3] },
    0.8: { hips: [0.05, -0.02, 0.03], chest: [-0.13, 0.2, 0.06], head: [-0.24, 0, 0.05], crisp: 1.1 },
    1.12: { handR: ['chest', 0.3, 1.1, 0.16], toolR: [0.08, 1, 0.1], handL: ['chest', 0.64, 0.4, -0.08] },
    1.15: { hips: [0.05, -0.03, 0.02], chest: [-0.1, 0.17, 0.05], head: [-0.14, 0, 0.04] },
    1.4: {
      handR: ['staff', 0.02, 0.06, 0],
      toolR: [0.08, 1, 0.12],
      handL: null,
      hips: [0, -0.05, 0],
      chest: [0.08, 0, 0],
    },
    1.55: { handR: ['staff', 0, 0, 0], footL: null, footR: null },
    1.7: { ...END, handR: null, toolR: null },
  }),

  /** knives crossed, once round, and low */
  sorrel: clip({
    0: START,
    0.2: { hips: [0, -0.22, 0], lean: [0.08, -0.2, 0], chest: [0.34, -0.3, 0], head: [0.06, 0.45, 0] },
    0.24: {
      handL: ['chest', -0.1, 0.42, 0.32],
      handR: ['chest', -0.06, 0.32, 0.36],
      toolL: [-0.7, 0.6, 0.3],
      toolR: [-0.7, 0.4, 0.4],
      footL: [0.08, 0, 0.04, 0.3, 0.1],
      footR: [0.16, 0, -0.1, 0.3, 0.2],
      crisp: 2,
    },
    0.42: {
      hips: [0, 0, 0],
      lean: [0, 0, 0],
      chest: [0, 0.2, 0],
      handL: ['chest', 0.72, 0.52, 0],
      handR: ['chest', 0.72, 0.46, 0],
      toolL: [0.8, 0.1, -0.5],
      toolR: [0.8, 0.1, 0.5],
      footL: [0.04, 0, 0, 0.55, 0],
      footR: [0.14, 0.16, -0.14, 0.9, 0.3],
    },
    0.7: {
      hips: [-0.02, -0.32, 0.05],
      lean: [0.16, 0.3, 0],
      chest: [0.24, 0.2, 0],
      head: [-0.16, -0.45, 0],
      handL: ['chest', 0.16, 0.46, 0.5],
      handR: ['chest', 0.34, 0.98, -0.08],
      toolL: [0, 0.25, 1],
      toolR: [-0.3, 0.3, 1],
      footL: [0.17, 0, 0.42, 0, 0.1],
      footR: [0.2, 0, -0.42, 0.5, 0.5],
      crisp: 1.5,
    },
    1.05: { hips: [-0.02, -0.35, 0.06], chest: [0.27, 0.22, 0], head: [-0.18, -0.46, 0.05], toolL: [0, 0.3, 1] },
    1.14: { toolL: [0.8, 0.8, 0.1], handL: ['chest', 0.2, 0.5, 0.46], handR: ['chest', 0.36, 0.95, -0.1] },
    1.22: { toolL: [0, 0.8, -0.8], footL: [0.17, 0, 0.42, 0, 0.1], footR: [0.2, 0, -0.42, 0.5, 0.5] },
    1.3: { toolL: [-0.8, 0.4, 0.2], toolR: [-0.3, 0.3, 1], hips: [-0.02, -0.3, 0.04] },
    1.44: { footR: [0.14, 0.05, -0.1, 0.4, 0.2] },
    1.7: { ...END, ...BY },
  }),

  /** two hands on the haft, all the way up, and the whole of them behind it */
  bram: clip({
    0: START,
    0.2: { hips: [-0.03, -0.13, -0.04], chest: [0.24, -0.2, 0], head: [0.1, 0.1, 0] },
    0.22: { handR: ['chest', 0.16, 0.22, 0.4], handL: ['chest', 0.04, 0.42, 0.42], toolR: [0.1, -0.8, 0.6] },
    0.26: { footL: [0.2, 0.05, 0.12, 0, 0.2] },
    0.4: { hips: [0, 0.03, -0.07], lean: [-0.12, 0, 0], chest: [-0.34, 0, 0], head: [-0.2, 0, 0] },
    0.42: { handR: ['chest', 0.1, 1.02, 0.14], handL: ['chest', 0.0, 0.86, 0.26], toolR: [0, 0.8, -0.7], crisp: 3 },
    0.44: { footL: [0.2, 0.08, 0.3, 0, 0.2], footR: [0.2, 0, -0.16, 0.2, 0.4] },
    0.52: {
      hips: [0, -0.27, 0.1],
      lean: [0.28, 0, 0],
      chest: [0.52, 0, 0],
      head: [-0.06, 0, 0],
      handR: ['chest', 0.08, 0.26, 0.5],
      handL: ['chest', 0.02, 0.46, 0.46],
      toolR: [0, -1, 0.45],
      footL: [0.2, 0, 0.36, 0, 0.2],
      crisp: 3,
    },
    0.7: { hips: [0, -0.33, 0.1], chest: [0.56, 0, 0], crisp: 1.2 },
    0.95: { hips: [0, -0.28, 0.08], lean: [0.24, 0, 0], chest: [0.42, 0, 0], head: [-0.4, 0, 0] },
    1.14: { handR: ['chest', 0.09, 0.3, 0.48], handL: ['chest', 0.03, 0.5, 0.44], toolR: [0, -1, 0.4] },
    1.16: { footL: [0.2, 0, 0.36, 0, 0.2], footR: [0.2, 0, -0.16, 0.2, 0.4] },
    1.4: {
      hips: [0, -0.02, 0.02],
      lean: [0, 0, 0],
      chest: [-0.06, 0, 0],
      head: [-0.05, 0, 0],
      footL: null,
      footR: null,
    },
    1.7: { ...END, ...BY },
  }),

  /** straight up, the string to the cheek, and they watch where it goes */
  ilse: clip({
    0: START,
    0.2: { hips: [-0.05, -0.08, 0], chest: [0.14, -0.14, 0], head: [0.12, 0, 0], footR: [0.16, 0.04, -0.12, 0.3, 0.4] },
    0.24: {
      handL: ['chest', 0.16, 0.42, 0.42],
      toolL: [0, 0.3, 1],
      handR: ['chest', 0.0, 0.44, 0.38],
      elbowR: [1, 0.1, -0.3],
    },
    0.34: { footR: [0.17, 0, -0.22, 0.25, 0.5], crisp: 1.6 },
    0.48: {
      handL: ['chest', 0.1, 1.14, 0.2],
      toolL: [0, 1, 0.12],
      handR: ['chest', 0.12, 0.74, 0.06],
      elbowR: [1, 0.1, -0.5],
    },
    0.5: { hips: [0, -0.02, -0.05], lean: [-0.08, 0, 0], chest: [-0.24, -0.1, 0], head: [-0.5, 0, 0], crisp: 2.4 },
    0.56: { handR: ['chest', 0.14, 0.72, 0.04] },
    0.66: { handR: ['chest', 0.62, 0.62, -0.2], handL: ['chest', 0.1, 1.1, 0.24], hips: [0, 0.01, -0.03], crisp: 1.2 },
    0.95: { handR: ['chest', 0.66, 0.44, -0.16], chest: [-0.24, -0.08, 0], head: [-0.58, 0, 0] },
    1.12: { handL: ['chest', 0.12, 1.08, 0.24], toolL: [0, 1, 0.16], head: [-0.5, 0, 0], lean: [-0.08, 0, 0] },
    1.3: { handR: null },
    1.36: { handL: ['chest', 0.46, 0.5, 0.26], toolL: [0.3, 0.2, 1], chest: [0.05, 0, 0], head: [-0.05, 0, 0] },
    1.5: { footR: null },
    1.7: { ...END, handL: null, toolL: null },
  }),

  /** twice round with both censers out, and then the peace of whoever has done this for forty years */
  odo: clip({
    0: START,
    0.24: { hips: [0, -0.1, 0], chest: [0.24, -0.3, 0], head: [0.2, 0.1, 0] },
    0.26: {
      handL: ['chest', 0.1, 0.3, 0.36],
      handR: ['chest', 0.14, 0.26, 0.34],
      toolL: [0, -1, 0.3],
      toolR: [0, -1, 0.3],
    },
    0.46: { hips: [0, 0.16, 0], chest: [-0.12, 0.1, 0], head: [-0.14, 0, 0], crisp: 1.7 },
    0.5: {
      handL: ['chest', 0.74, 0.56, 0],
      handR: ['chest', 0.74, 0.56, 0],
      toolL: [1, 0.05, -0.2],
      toolR: [1, 0.05, 0.2],
    },
    0.84: {
      handL: ['chest', 0.72, 0.62, 0.05],
      handR: ['chest', 0.72, 0.62, 0.05],
      toolL: [1, 0.02, -0.2],
      toolR: [1, 0.02, 0.2],
    },
    0.9: { hips: [0, 0.12, 0], chest: [-0.08, 0, 0], crisp: 1.1 },
    1.12: {
      handR: ['chest', 0.34, 0.96, 0.24],
      toolR: [0.05, -1, 0.1],
      handL: ['chest', 0.1, 0.36, 0.34],
      toolL: [0, -1, 0.1],
    },
    1.15: { hips: [0, 0.02, 0], chest: [0.1, 0, 0], head: [0.22, 0, 0.06] },
    1.36: { handR: ['chest', 0.34, 0.9, 0.28], toolR: [0, -1, 0.1], handL: ['chest', 0.1, 0.34, 0.34] },
    1.7: { ...END, ...BY },
  }),

  /** knuckles to knuckles, and then look at this */
  tove: clip({
    0: START,
    0.2: { hips: [0, -0.12, -0.03], chest: [-0.08, 0, 0], head: [0.04, 0, 0], footL: [0.2, 0.04, 0.04, 0, 0.2] },
    0.24: {
      handL: ['chest', 0.66, 0.5, 0.04],
      handR: ['chest', 0.66, 0.5, 0.04],
      toolL: [0.1, 0.1, 1],
      toolR: [0.1, 0.1, 1],
    },
    0.36: { footL: [0.22, 0, 0.08, 0, 0.3], footR: [0.22, 0, -0.06, 0, 0.3], crisp: 3 },
    0.53: {
      handL: ['chest', 0.27, 0.42, 0.44],
      handR: ['chest', 0.27, 0.42, 0.44],
      toolL: [-1, 0, 0.35],
      toolR: [-1, 0, 0.35],
    },
    0.55: { hips: [0, -0.19, 0.03], lean: [0.12, 0, 0], chest: [0.3, 0, 0], head: [0.05, 0, 0], crisp: 1.6 },
    0.7: { handL: ['chest', 0.48, 0.5, 0.3], handR: ['chest', 0.48, 0.5, 0.3] },
    0.86: {
      handL: ['chest', 0.62, 0.92, 0.0],
      handR: ['chest', 0.62, 0.92, 0.0],
      toolL: [-0.15, 1, 0],
      toolR: [-0.15, 1, 0],
    },
    0.9: { hips: [0, -0.03, 0], lean: [-0.04, 0, 0], chest: [-0.22, 0, 0], head: [-0.26, 0, 0.08], crisp: 1.2 },
    1.04: { hips: [0, -0.09, 0], elbowL: [1, -0.4, 0], elbowR: [1, -0.4, 0] },
    1.2: {
      hips: [0, -0.04, 0],
      handL: ['chest', 0.6, 0.86, 0.02],
      handR: ['chest', 0.6, 0.86, 0.02],
      head: [-0.2, 0, -0.08],
    },
    1.3: { footL: [0.22, 0, 0.08, 0, 0.3], footR: [0.22, 0, -0.06, 0, 0.3] },
    1.7: { ...END, ...BY },
  }),

  /** round over the head like a wheel in a storm, and down beside the boot */
  nerys: clip({
    0: START,
    0.16: {
      hips: [-0.05, -0.1, 0],
      chest: [0.1, -0.35, 0],
      head: [0, 0.3, 0],
      handR: ['chest', 0.5, 0.5, -0.06],
      toolR: [0.8, 0.5, -0.4],
    },
    0.26: { handR: ['chest', 0.16, 1.06, 0.12], toolR: [0.9, 0.35, 0.3], crisp: 2.6, handL: ['chest', 0.6, 0.5, 0.1] },
    0.32: { toolR: [0, 0.35, 1], chest: [-0.1, 0, 0], hips: [0, 0.01, 0] },
    0.38: { toolR: [-1, 0.35, 0] },
    0.43: { toolR: [0, 0.35, -1], footL: [0.18, 0.06, 0.1, 0, 0.3] },
    0.48: { handR: ['chest', 0.4, 0.96, 0.16], toolR: [1, 0.6, 0] },
    0.56: {
      handR: ['chest', 0.52, 0.5, 0.22],
      toolR: [0.06, 1, 0],
      footL: [0.2, 0, 0.24, 0, 0.35],
      footR: [0.18, 0, -0.1, 0, 0.35],
    },
    0.6: {
      hips: [0.02, -0.16, 0.02],
      lean: [0, 0, 0.03],
      chest: [0.1, 0.14, 0],
      head: [-0.05, 0, 0],
      handL: HIP,
      elbowL: AKIMBO,
    },
    0.8: { hips: [0.06, -0.08, 0.02], chest: [-0.1, 0.16, 0.06], head: [-0.14, 0, 0.08], crisp: 1.1 },
    1.25: { hips: [0.07, -0.09, 0.02], chest: [-0.07, 0.14, 0.06], head: [-0.1, 0, 0.1], handL: HIP },
    1.28: {
      handR: ['chest', 0.53, 0.5, 0.2],
      toolR: [0.08, 1, 0.02],
      footL: [0.2, 0, 0.24, 0, 0.35],
      footR: [0.18, 0, -0.1, 0, 0.35],
    },
    1.7: { ...END, ...BY },
  }),

  /** a knock on the floor, and an open hand: come up. Nothing about it is quick */
  morrow: clip({
    0: START,
    0.3: { hips: [0, -0.04, 0], chest: [0.2, 0.05, 0], head: [0.36, 0, 0], handR: ['staff', 0, 0.13, 0] },
    0.36: { handL: ['chest', 0.16, 0.12, 0.38], elbowL: [0.8, -0.8, 0], crisp: 2 },
    0.54: { handR: ['staff', 0, -0.02, 0], hips: [0, -0.07, 0], crisp: 1.2 },
    0.7: { handL: ['chest', 0.2, 0.18, 0.42], chest: [0.16, 0.05, 0], head: [0.3, 0, 0], crisp: 0.8 },
    1.1: { handL: ['chest', 0.34, 0.92, 0.34], hips: [0, 0.01, 0], chest: [-0.12, 0.05, 0.03], head: [-0.24, 0.1, 0] },
    1.35: {
      handL: ['chest', 0.4, 0.98, 0.28],
      handR: ['staff', 0, 0, 0],
      chest: [-0.12, 0.05, 0.03],
      head: [-0.22, 0.08, 0],
    },
    1.7: { ...END, ...BY },
  }),

  /** the instrument to the heart, one stroke over all of it, and the last note let go with an open hand */
  ligeia: clip({
    0: START,
    0.2: { hips: [-0.04, -0.12, -0.04], lean: [0.06, -0.12, 0], chest: [0.26, -0.24, 0.06], head: [0.24, 0.12, 0.12] },
    0.24: { handL: ['chest', 0.1, 0.2, 0.32], handR: ['chest', -0.12, 0.34, 0.4] },
    0.44: { handR: ['chest', -0.16, 0.42, 0.42], hips: [-0.04, -0.14, -0.06], crisp: 2.4 },
    0.57: {
      hips: [0.04, 0.2, 0.05],
      lean: [-0.08, 0.14, 0],
      chest: [-0.28, 0.34, -0.08],
      head: [-0.42, 0.06, -0.08],
      handL: ['chest', 0.3, 0.34, 0.3],
      handR: ['chest', 0.62, 0.78, 0.2],
      crisp: 1.8,
    },
    0.72: { handR: ['chest', 0.6, 1.02, 0.02], crisp: 1.2 },
    0.95: { hips: [0.04, 0.13, 0.04], chest: [-0.2, 0.28, -0.07], head: [-0.34, 0.1, -0.1] },
    1.16: { handR: ['chest', 0.7, 0.84, 0.12], handL: ['chest', 0.28, 0.3, 0.3], hips: [0.02, 0.1, 0.03] },
    1.42: { hips: [0, -0.05, 0], chest: [0.06, 0.05, 0], head: [0.05, 0, 0], handR: ['chest', 0.4, 0.2, 0.28] },
    1.7: { ...END, ...BY },
  }),
};
