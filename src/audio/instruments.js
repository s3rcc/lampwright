// The band. Every instrument is a small physical or formant model, rendered every few semitones so no note is stretched far.
import { SR, TAU, N, rnd, rr, hz, buf, gen, add, env, ad, noise, filt, sat, tone, modal, mat, thump, crack, pluck, room, finish, trim, seed, hash } from './dsp.js';

const body = (b, list) => { const o = b.slice(); for (const [f, q, g] of list) add(b, filt(o.slice(), 'bp', f, q), 0, g); return b; };
/** n players on one note: slow drift, own vibrato, own phase. Raw sawtooth. */
function section(f, sec, n, { vib = 0.0035, rate = 5.3, det = 5, on = 0.25 } = {}) {
  const o = buf(sec); for (let k = 0; k < n; k++) { const d = (rr(-det, det) / 1200) * Math.LN2, r = rate * rr(0.9, 1.1), ph = rr(0, TAU), w = rr(0.1, 0.35), wp = rr(0, TAU), v = vib * rr(0.7, 1.3), late = rr(0, 0.03); tone(sec, (t) => f * (1 + d + v * Math.min(1, t / on) * Math.sin(TAU * r * t + ph) + 0.0009 * Math.sin(TAU * w * t + wp)), 'saw', o, late, 1 / Math.sqrt(n)); } return o;
}
const swell = (a, sec, dip = 0.15) => (t) => { const x = Math.min(1, t / a); return x * x * (3 - 2 * x) * (1 - dip * Math.min(1, Math.max(0, t - a) / 1.2)) * Math.min(1, (sec - t) / 0.4); };
const VOW = { ah: [[640, 7, 1], [1080, 9, 0.6], [2550, 11, 0.22], [3300, 12, 0.12]], oh: [[440, 7, 1], [800, 9, 0.5], [2500, 11, 0.1], [3200, 12, 0.05]] };

export const INST = {
  // plucked strings
  lute: { step: 3, rr: 2, db: -19, f: (f) => { const s = Math.min(2.4, 1.4 + 200 / f), o = { bright: 0.8, pos: rr(0.13, 0.2), t60: 1.5 + 240 / f, soft: 0.12 }, b = pluck(f * 0.9988, s, o); add(b, pluck(f * 1.0013, s, o), rr(0.003, 0.007), 0.85); add(b, crack(0.006, 1800), 0, 0.25); return [filt(body(b, [[118, 6, 0.8], [236, 5, 0.7], [430, 4, 0.5], [980, 3, 0.3]]), 'lp', 7200)]; } },
  harp: { step: 3, rr: 1, db: -21, f: (f) => { const s = Math.min(3, 1.8 + 260 / f), b = pluck(f, s, { bright: 0.62, pos: 0.38, t60: 2 + 420 / f, soft: 0.72 }); return [filt(body(b, [[180, 3, 0.5], [340, 3, 0.4]]), 'lp', Math.min(6500, 1800 + f * 5))]; } },
  santur: { step: 3, rr: 2, db: -18, f: (f) => { const s = 2, b = buf(s); for (const [d, at] of [[0.9984, 0], [1, 0.001], [1.0017, 0.002]]) add(b, pluck(f * d, s, { bright: 0.9, pos: 0.11, t60: 1.3 + 260 / f, soft: 0.05 }), at, 0.6); add(b, modal(0.06, mat('wood', 1300, 0.04)), 0, 0.5); return [filt(body(b, [[290, 4, 0.5], [610, 4, 0.4], [1500, 3, 0.25]]), 'lp', 8200)]; } },
  bass: { step: 3, rr: 1, db: -18, f: (f) => { const s = 1.9, b = pluck(f, s, { bright: 0.6, pos: 0.2, t60: 2.4, soft: 0.4 }); add(b, env(tone(s, f), ad(0.006, 1.7)), 0, 0.3); add(b, env(filt(noise(0.03), 'bp', 1400, 1), ad(0.001, 0.03)), 0, 0.3); return [filt(sat(body(b, [[95, 3, 0.4], [190, 3, 0.3]]), 1.6), 'lp', 3600)]; } },
  // bowed strings
  strings: { step: 4, rr: 1, db: -23, f: (f, m) => [0, 1].map(() => { const s = 4.6, b = section(f, s, 4); add(b, filt(noise(s, 'pink'), 'bp', 3200, 0.8), 0, 0.09); filt(b, 'hp', Math.min(180, f * 0.7)); body(b, [[290, 3, 0.35], [470, 3, 0.3], [1050, 2.5, 0.25]]); filt(b, 'lp', 1500 + f * 1.6, 0.6); return env(filt(b, 'lp', 5200), swell(0.32, s)); }) },
  spic: { step: 4, rr: 2, db: -20, f: (f) => { const s = 0.42, b = section(f, s, 4, { vib: 0, det: 7 }); add(b, env(filt(noise(s), 'bp', 2600, 0.8), ad(0.002, 0.06)), 0, 0.9); body(b, [[260, 3, 0.4], [520, 3, 0.4], [1200, 2.5, 0.3]]); filt(b, 'lp', (t) => 900 + (1900 + f * 2.4) * Math.exp(-t * 9)); return [env(b, (t) => Math.min(1, t / 0.007) * Math.exp(-t * 9.5))]; } },
  viol: { step: 3, rr: 1, db: -21, f: (f) => { const s = 3, scoop = rr(0.006, 0.012), b = tone(s, (t) => f * (1 - scoop * Math.exp(-t * 28) + 0.0052 * Math.min(1, Math.max(0, t - 0.18) / 0.35) * Math.sin(TAU * (5.4 + 0.25 * Math.sin(t * 2.1)) * t) + 0.0006 * Math.sin(t * 9.7)), 'saw'); add(b, env(filt(noise(s), 'bp', 3000, 0.7), (t) => 0.5 * Math.exp(-t * 16) + 0.07), 0, 0.7); body(b, [[275, 6, 0.9], [460, 6, 0.8], [700, 5, 0.35], [1150, 4, 0.5], [2600, 3, 0.4]]); filt(b, 'lp', (t) => 1700 + f * 1.8 + 900 * Math.min(1, t * 2), 0.7); return [env(filt(b, 'lp', 5600), swell(0.085, s, 0.12))]; } },
  // wind and brass
  flute: { step: 3, rr: 1, db: -21, f: (f) => {
    const s = 3, A = [0, 1, 0.34, 0.15, 0.05, 0.025].map((a, k) => (f * k < 12000 ? a : 0)), b = buf(s), g = new Float64Array(6); let q = 0, w = 0; for (let i = 0; i < b.length; i++) { if ((i & 15) === 0) { const t = i / SR, v = Math.sin(TAU * 4.9 * t), u = Math.sin(TAU * 4.9 * t - 0.6); w = (TAU * f * (1 - 0.011 * Math.exp(-t * 34) + 0.0042 * Math.min(1, Math.max(0, t - 0.25) / 0.5) * v)) / SR; for (let k = 1; k < 6; k++) g[k] = A[k] * (k > 1 ? Math.min(1, 0.35 + t * 2.2) : 1) * (1 + 0.1 * k * Math.min(1, t) * u); } q += w; const c = 2 * Math.cos(q); let s2 = 0, s1 = Math.sin(q), y = g[1] * s1; for (let k = 2; k < 6; k++) { const n = c * s1 - s2; s2 = s1; s1 = n; y += g[k] * n; } b[i] = y; }
    const z = noise(s); add(b, env(filt(z.slice(), 'bp', f * 2, 5), (t) => 0.34 + 1.5 * Math.exp(-t * 30)), 0, 0.22); add(b, filt(z, 'bp', 3800, 0.8), 0, 0.028); return [env(b, swell(0.055, s, 0.1))];
  } },
  horn: { step: 4, rr: 1, db: -20, f: (f) => [0, 1].map(() => {
    const s = 3.4, b = buf(s), H = Math.min(14, Math.floor(7000 / f)); // brass gets brighter as it gets louder
    for (let p = 0; p < 2; p++) {
      const d = 1 + rr(-0.0022, 0.0022), v = rr(4.4, 5), ph = rr(0, 6), late = Math.round(rr(0, 0.018) * SR), A = [], P = new Float64Array(H + 1).fill(1); for (let k = 0; k <= H; k++) A[k] = k ? Math.pow(k, -0.55) * (k === 1 ? 0.75 : 1) * Math.exp((-f * k) / 1500) : 0;
      let q = rr(0, TAU), w = 0; for (let i = 0; i + late < b.length; i++) { if ((i & 31) === 0) { const t = i / SR, e = Math.min(1, (t + 0.0003) / 0.085) * (0.74 + 0.26 * Math.exp(-t * 2.6)); for (let k = 1; k <= H; k++) P[k] = A[k] * Math.pow(e, 1.1 + k * 0.34); w = (TAU * f * d * (1 - 0.014 * Math.exp(-t * 26) + 0.0022 * Math.min(1, t) * Math.sin(TAU * v * t + ph))) / SR; } q += w; const c = 2 * Math.cos(q); let s2 = 0, s1 = Math.sin(q), y = P[1] * s1; for (let k = 2; k <= H; k++) { const n = c * s1 - s2; s2 = s1; s1 = n; y += P[k] * n; } b[i + late] += y; }
    }
    add(b, env(filt(noise(s), 'bp', 900, 1), ad(0.01, 0.12)), 0, 0.12); return env(sat(b, 0.5), (t) => Math.min(1, (s - t) / 0.35));
  }) },
  // voices
  choir: { step: 4, rr: 1, db: -22, f: (f, m) => [0, 1].map(() => { const s = 4.8, b = section(f, s, 5, { vib: 0.0062, rate: 5.1, det: 11, on: 0.6 }); filt(b, 'lp', 2600); add(b, noise(s, 'pink'), 0, 0.13); const V = VOW[m > 64 ? 'ah' : 'oh'], o = buf(s), k = m > 66 ? 1.13 : 1; for (const [c, q, g] of V) add(o, filt(b.slice(), 'bp', Math.max(c * k, f * (c < 700 ? 1 : 0)), q * 0.55), 0, g); add(o, filt(b.slice(), 'lp', f * 1.4), 0, 0.25); return env(o, swell(0.4, s, 0.08)); }) },
  // tuned metal and glass
  glass: { step: 4, rr: 1, db: -23, f: (f) => { const s = 2.4, b = modal(s, [[f, 1, 2.2], [f * 1.0022, 0.6, 1.9], [f * 2.0, 0.28, 1.2], [f * 4.02, 0.16, 0.6], [f * 6.7, 0.06, 0.2]]); add(b, modal(0.04, mat('wood', 2100, 0.03)), 0, 0.12); return [b]; } },
  toll: { step: 5, rr: 1, db: -19, f: (f) => { const b = modal(4.5, mat('bell', f, 6, 0.55, 0.75, 0.001).flatMap(([a, g, t]) => [[a, g, t], [a * 1.0016, g * 0.5, t * 0.8]])); add(b, crack(0.02, 1500), 0, 0.3); return room(b, { t60: 2.2, mix: 0.3, tail: 0.1 }); } },
};

// drums and metal: name -> take(i)
const drum = (sec, f, { t60 = 0.7, bend = 0.35, slap = 0.5, tilt = 0.9, lp = 5000, drive = 1.3 } = {}) => { const b = thump(sec, f * (1 + bend * 2.2), f, 0.022, t60); add(b, modal(sec, mat('skin', f * 1.02, t60 * 0.7, tilt, 0.9, 0.012)), 0, 0.5); add(b, env(filt(noise(sec), 'bp', f * 7, 0.7), ad(0.001, 0.09)), 0, slap); add(b, crack(0.008, 1600), 0, slap * 0.8); return filt(sat(b, drive), 'lp', lp); };
export const PERC = {
  taiko: { n: 3, db: -15, f: () => room(drum(1.5, rr(62, 65), { t60: 0.95, bend: 0.5, slap: 0.95, lp: 5200, drive: 1.9 }), { t60: 1.1, mix: 0.2, tail: 0.2 }) },
  taikoH: { n: 3, db: -17, f: () => [drum(0.8, rr(108, 114), { t60: 0.55, bend: 0.35, slap: 0.65, lp: 4800, drive: 1.6 })] },
  dum: { n: 3, db: -17, f: () => [drum(0.7, rr(84, 87), { t60: 0.42, bend: 0.25, slap: 0.4, lp: 3600 })] },
  tek: { n: 4, db: -20, f: () => { const b = modal(0.18, mat('skin', rr(330, 350), 0.11, 0.35, 0.5, 0.02)); add(b, env(filt(noise(0.12), 'bp', 2900, 0.9), ad(0.0008, 0.06)), 0, 1.1); return [filt(b, 'hp', 220)]; } },
  kick: { n: 2, db: -15, f: () => { const b = thump(0.4, 155, 46, 0.026, 0.33); add(b, env(filt(noise(0.05), 'lp', 1500), ad(0.0006, 0.03)), 0, 0.6); return [sat(b, 2)]; } },
  snare: { n: 3, db: -18, f: () => { const b = modal(0.3, mat('skin', rr(176, 184), 0.16, 0.8, 0.8, 0.02)); add(b, env(filt(filt(noise(0.3), 'hp', 900), 'lp', 7500), ad(0.001, 0.2)), 0, 0.9); return [sat(b, 1.4)]; } },
  shaker: { n: 4, db: -27, f: () => [env(filt(filt(noise(0.12), 'bp', 6200, 0.9), 'hp', 3000), (t) => Math.pow(Math.sin(Math.PI * Math.min(1, t / 0.1)), 1.4))] },
  tamb: { n: 3, db: -25, f: () => { const b = buf(0.3); for (let k = 0; k < 7; k++) add(b, modal(0.25, mat('plate', rr(4200, 6400), 0.16, 0.2, 0.3)), rr(0, 0.022), 0.3); add(b, env(filt(noise(0.1), 'hp', 6000), ad(0.001, 0.07)), 0, 0.4); return [b]; } },
  anvil: { n: 3, db: -20, f: () => { const b = modal(1.1, mat('bar', rr(872, 884), 0.9, 0.35, 0.5, 0.002).concat(mat('plate', 1467, 0.5, 0.5, 0.6))); add(b, crack(0.006, 2500), 0, 0.8); add(b, thump(0.12, 260, 130, 0.01, 0.09), 0, 0.5); return [filt(b, 'lp', 9500)]; } },
  clank: { n: 4, db: -24, f: () => { const b = modal(0.3, mat('plate', rr(380, 560), 0.2, 0.3, 0.6, 0.02)); add(b, crack(0.005, 2000), 0, 0.6); return [b]; } },
  stick: { n: 3, db: -24, f: () => [modal(0.12, mat('wood', rr(880, 960), 0.07, 0.6, 0.5, 0.01))] },
  hat: { n: 3, db: -28, f: () => [env(filt(filt(noise(0.09), 'hp', 6500), 'lp', 11500), ad(0.0008, 0.06))] },
  swellC: { n: 1, db: -21, f: () => [0, 1].map(() => { const s = 2.4, b = filt(filt(noise(s), 'hp', 2400), 'lp', (t) => 3500 + 6500 * Math.min(1, t / 1.7)); add(b, modal(s, mat('plate', 512, 2, 0.05, 0.1, 0.03)), 0, 0.05); return env(b, (t) => (t < 1.75 ? Math.pow(t / 1.75, 2.6) : Math.exp(-(t - 1.75) * 5.5))); }) },
  crash: { n: 1, db: -19, f: () => [0, 1].map(() => { const s = 2.6, b = filt(noise(s), 'hp', 2200); filt(b, 'lp', (t) => 5000 + 7000 * Math.exp(-t * 2.4)); for (let k = 0; k < 16; k++) add(b, modal(s, [[rr(420, 5200), 1, rr(0.8, 2.2)]]), 0, 0.05); return env(b, ad(0.002, 2.3)); }) },
  gong: { n: 1, db: -17, f: () => { const b = buf(5); for (let k = 0; k < 26; k++) { const f = 78 * Math.pow(rr(1, 9), 1.15); add(b, env(modal(5, [[f, 1, rr(2.5, 6) * Math.pow(f / 78, -0.4)]]), (t) => Math.min(1, t * (3 + 500 / f) + 0.15)), 0, Math.pow(f / 78, -0.55)); } add(b, thump(0.9, 110, 52, 0.05, 0.8), 0, 1.6); return room(b, { t60: 2, mix: 0.25, tail: 0.1 }); } },
};

export const grid = (name, m) => { const s = INST[name].step; return Math.round(m / s) * s; };
export function note(name, m, take = 0) { seed(hash(name + m + '/' + take)); const I = INST[name]; return finish(trim(I.f(hz(m), m)), I.db, 0.03); }
export function hitOf(name, take = 0) { seed(hash('p' + name + take)); const P = PERC[name]; return finish(trim(P.f(take)), P.db, 0.02); }
/** a stereo hall for the convolver: early reflections, then a tail whose highs die first */
export function hall(t60 = 2.4, pre = 0.018, dark = 1) {
  seed(77); return [0, 1].map((c) => { const L = t60 * 1.05, b = buf(L); for (let k = 0; k < 14; k++) { const t = pre + Math.pow(rnd(), 1.4) * 0.075; b[Math.floor(t * SR)] += (rnd() > 0.5 ? 1 : -1) * 0.55 * Math.exp(-t * 14); } for (const [lo, hi, d, g] of [[60, 350, 1.0, 1], [350, 1600, 0.92, 0.8], [1600, 4500, 0.6, 0.62], [4500, 9000, 0.32, 0.4]]) add(b, env(filt(filt(noise(L), 'hp', lo), 'lp', hi / (hi > 2000 ? dark : 1)), (t) => (t < pre ? 0 : Math.min(1, (t - pre) / 0.05) * Math.exp((-6.9 * t) / (t60 * d)))), 0, g * 0.3); return b; });
}
