// What goes on burning where it stands.
import { tone, noise2, weave, clamp, rand, LUX, S, TAU } from './kit.mjs';

const LONG = 0.96; // seconds until it begins again
const RUN = 58; // how far the heat has climbed by then

/** heat that climbs for ever: what is leaving fades into what begins, so the end runs into the start */
const rising = (x, y, f, fine) => {
  const at = (k) => noise2((x + 300) * fine, (y + 400 + k * RUN) * fine * 0.5, 5);
  return at(f) * (1 - f) + at(f - 1) * f;
};

// a hedge on fire: [middle, height, half width, how often it leaps]
const TONGUES = [
  [-33, 30, 8, 2],
  [-20, 56, 10, 1],
  [-6, 76, 12, 2],
  [9, 62, 11, 3],
  [22, 48, 10, 2],
  [34, 27, 7, 1],
];

export const EMBERS = {
  bonfire: {
    at: 'stand',
    ref: 40,
    size: [112, 116],
    origin: [56, 106],
    d: LONG,
    n: 12,
    loop: 1,
    glow: 0.5,
    draw(p, t) {
      const f = t / LONG;
      p.shade(-50, -100, 50, 5, (x, y, o) => {
        const up = -y;
        let v = 0;
        // one bed of heat from end to end, and out of it the tongues
        const bed = 1.05 - Math.abs(x / 44) ** 3 - up / 26;
        if (bed > 0) v = bed;
        for (let i = 0; i < TONGUES.length; i++) {
          const [mid, tall, half, leaps] = TONGUES[i];
          const h = tall * (0.88 + 0.22 * S(f * TAU * leaps + i * 2.1));
          const q = up / h;
          if (q > 1) continue;
          // each leans its own way, more the higher it is
          const lean = (S(f * TAU + i * 1.7 - up * 0.07) * 6 + S(f * TAU * 2 + i - up * 0.13) * 3) * clamp(q);
          const w = half * (1 - q) ** 0.8 * (1 + 0.5 * S(clamp(q * 1.5) * Math.PI));
          const d = Math.abs(x - mid - lean) / Math.max(w, 0.6);
          v = Math.max(v, (1.12 - d ** 1.6) * (1.1 - q * 0.7));
        }
        if (v <= 0) return;
        const n = rising(x, y, f, 0.12) - 0.5;
        const g = rising(x + 40, y, f, 0.3) - 0.5;
        v += (n * 1.9 + g * 0.9) * (0.3 + clamp(up / 45) * 0.8);
        v -= clamp((5 - up - noise2(x * 0.3 + 90, 3) * 6) / 6) * 0.9; // the foot is ragged
        if (v < 0.24 + weave(x, y) * 0.2) return;
        // white only low down, in the middle
        o.c = tone(1.5 + clamp(v * 0.8) * (up < 24 ? 4.6 : 3.7));
      });
      for (let i = 0; i < 11; i++) {
        const u = (f + rand(i, 2)) % 1;
        const x = (rand(i, 3) - 0.5) * 70 + S(u * 7 + i) * 5;
        p.px(x, -18 - u * (50 + rand(i, 4) * 28), tone(6.8 - u * 4.4));
      }
      p.glow(0, -22, 34, LUX, 0.3);
      p.glow(-18, -16, 20, LUX, 0.16);
      p.glow(18, -16, 20, LUX, 0.16);
    },
  },
};
