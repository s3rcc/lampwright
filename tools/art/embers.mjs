// What goes on burning where it stands.
import { tone, smoke, noise2, weave, clamp, rand, LUX, S, K, TAU } from './kit.mjs';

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
  // iron poured on the floor. The moment is how far it has cooled: white hot at 0, grey at 1
  plate: {
    at: 'lay',
    ref: 40,
    size: [100, 100],
    d: 1,
    n: 9,
    glow: 0.5,
    draw(p, t) {
      const cool = clamp(t / 0.88);
      p.shade(-48, -48, 48, 48, (x, y, o) => {
        const a = Math.atan2(y, x);
        const r = Math.hypot(x, y);
        const rim = 40 + (noise2(K(a) * 2.2 + 9, S(a) * 2.2 + 9, 3) - 0.5) * 11;
        const q = r / rim;
        if (q > 1) return;
        const skin = noise2(x * 0.11 + 40, y * 0.11 + 40, 7);
        const fine = noise2(x * 0.32 + 80, y * 0.32 + 80, 2);
        // it cools from the edge, and last of all in the cracks of its skin
        const crack = 1 - clamp(Math.abs(skin - 0.5) * 11);
        const heat = 1.25 - cool * 1.5 - q ** 3 * 0.35 * cool * 2 + crack * 0.55 * (1 - cool) + (fine - 0.5) * 0.4;
        if (heat > 0.3 + weave(x, y) * 0.25) {
          o.c = tone(2 + clamp(heat) * 4.4);
          return;
        }
        // a raised lip, lit from the upper left, and dents
        const lip = clamp((q - 0.82) / 0.18);
        const side = (-x - y) / Math.max(1, r * 1.42);
        let v = 0.42 + (fine - 0.5) * 0.24 + (skin - 0.5) * 0.3 + lip * side * 0.34;
        if (q > 0.76 && q < 0.83) v -= 0.16;
        if (q > 0.95) v -= 0.2;
        const g = Math.round(30 + clamp(v) * 112);
        o.c = smoke(g);
      });
      if (cool < 0.8) p.glow(0, 0, 44, LUX, 0.34 * (1 - cool));
    },
  },
};
