// What goes on burning where it stands.
import { tone, smoke, noise2, weave, clamp, smooth, rand, LUX, S, K, TAU } from './kit.mjs';
import { form, bar, top, ball } from './form.mjs';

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
  // a written page, turning over as it falls
  page: {
    solid: 1,
    at: 'stand',
    ref: 16,
    size: [48, 48],
    d: 0.9,
    n: 10,
    loop: 1,
    draw(p, t) {
      const a = (t / 0.9) * TAU;
      const lean = 0.35 + S(a) * 0.3;
      const [c, s] = [K(lean), S(lean)];
      const face = K(a); // which side we see, and how much of it
      const wide = Math.max(1.6, Math.abs(face) * 11.5);
      const light = 0.5 + 0.5 * K(a - 0.7);
      p.shade(-22, -22, 22, 22, (x, y, o) => {
        const v = -x * s + y * c;
        const bend = S(v * 0.16 + a) * 2.2; // paper is never flat
        const u = x * c + y * s - bend;
        if (Math.abs(u) > wide || Math.abs(v) > 15 + S(u * 0.9) * 0.7) return;
        const q = (u / wide) * 11.5;
        let g = 112 + light * 118 - (u > 0 ? u * 1.6 : 0) - Math.abs(bend) * 5;
        const row = Math.floor((v + 14) / 3.4);
        const ink = (v + 14) % 3.4 < 1.5 && Math.abs(q) < 8.5 - rand(row, 4) * 5 && row > 0 && row < 8;
        if (ink && wide > 4 && noise2(q * 0.9 + row * 9, row * 3, 2) > 0.36) g *= 0.3;
        if (Math.abs(u) > wide - 1) g *= 0.8;
        o.c = smoke(Math.round(clamp(g / 255) * 255));
      });
    },
  },
  // one of the crew: comes up out of the deck to the waist, holds, cuts, goes down again
  sailor: {
    solid: 1,
    at: 'stand',
    ref: 40,
    size: [100, 104],
    origin: [50, 92],
    d: 1,
    n: 14,
    draw(p, t) {
      const up = smooth(0, 0.26, t) * (1 - smooth(0.86, 1, t));
      const y0 = 72 * (1 - up);
      const cut = smooth(0.7, 0.77, t);
      const sway = S(t * 11) * 0.9 * (1 - cut);
      const lean = -3 + cut * 9 + sway;
      const neck = [lean, -46 + y0 + cut * 4];
      const head = [neck[0] * 1.35, neck[1] - 9];
      // the arm with the cutlass goes from over the shoulder down to the front
      const w = 2.5 - cut * 2.35 + (cut ? 0 : S(t * 9) * 0.06);
      const el = [neck[0] + 9 + K(w) * 11, neck[1] + 5 - S(w) * 12];
      const ha = [el[0] + K(w - 0.35) * 12, el[1] - S(w - 0.35) * 12];
      const tip = [ha[0] + K(w - 0.75 + cut * 0.3) * 30, ha[1] - S(w - 0.75 + cut * 0.3) * 30];
      const off = [neck[0] - 17 - cut * 5, neck[1] + 20 - cut * 3];
      form(
        p,
        -50,
        -92,
        50,
        2,
        (x, y) =>
          top(
            // coat, open at the front and torn where the water takes it
            y < -2 + noise2(x * 0.3, 4) * 5 ? bar(x, y, 0, 4 + y0, neck[0], neck[1] + 7, 12.5, 9.5) : null,
            bar(x, y, neck[0] - 9, neck[1] + 5, neck[0] + 9, neck[1] + 5, 4.8, 4.8, 1),
            bar(x, y, neck[0] - 9, neck[1] + 5, off[0], off[1], 4, 2.8, 2),
            bar(x, y, off[0], off[1], off[0] + 5, off[1] + 13, 2.6, 1.8, 2),
            bar(x, y, neck[0] + 9, neck[1] + 5, el[0], el[1], 4, 3, 3),
            bar(x, y, el[0], el[1], ha[0], ha[1], 2.8, 2.2, 4),
            bar(x, y, ha[0], ha[1], tip[0], tip[1], 1.9, 0.8, 5),
            ((z) => z && z + 3)(ball(x - head[0], (y - head[1]) * 0.86, 7)),
            bar(x, y, head[0] - 9, head[1] - 4, head[0] + 9, head[1] - 5, 2.2, 1.6, 8),
            bar(x, y, head[0] - 4, head[1] - 8, head[0] + 4, head[1] - 8, 4.4, 4, 6),
          ),
        {
          plain: 1,
          bump: 0.45,
          scale: 0.36,
          gloss: 0.2,
          rim: 1,
          skin: (x, y) => {
            const eye = Math.hypot(x - head[0] - 2.6, y - head[1] - 0.5) < 1.7 || Math.hypot(x - head[0] + 2.8, y - head[1] - 0.5) < 1.6; // prettier-ignore
            if (eye) return 0.1;
            const coat = x > neck[0] - 14 && x < neck[0] + 14 && y > neck[1] + 3;
            return (coat ? 0.36 : 0.92) - 0.3 * noise2(x * 0.3, y * 0.16, 3) - clamp((y + 24) / 26) * 0.2;
          },
          glow: (x, y) => clamp((y + 16) / 18) * 1.6,
        },
      );
      if (up > 0.6) p.glow(head[0] + 2.6, head[1] + 0.5, 6, LUX, 0.4);
      p.glow(0, 0, 32, LUX, 0.34 * up);
      // the water he stands in
      for (let i = 0; i < 26; i++) {
        const a = rand(i, 6) * TAU;
        const u = (t * 2.2 + rand(i, 7)) % 1;
        const r = 12 + u * 14;
        p.px(K(a) * r, S(a) * r * 0.34, tone((5 - u * 4) * up));
      }
    },
  },
  // somebody made of ink, running the way you ran
  shade: {
    at: 'stand',
    ref: 40,
    size: [96, 100],
    origin: [48, 90],
    d: 0.48,
    n: 8,
    loop: 1,
    draw(p, t) {
      const f = t / 0.48;
      const a = f * TAU;
      const bob = Math.abs(S(a)) * 3;
      const hip = [-2, -28 - bob];
      const neck = [7, -54 - bob];
      const legs = [0, Math.PI].map((o) => {
        const w = S(a + o) * 0.95;
        const knee = [hip[0] + S(w + 0.35) * 14, hip[1] + K(w + 0.35) * 14];
        const b = w - 0.35 - Math.max(0, K(a + o)) * 0.9;
        return [knee, [knee[0] + S(b) * 14, knee[1] + K(b) * 14]];
      });
      p.shade(-46, -88, 46, 2, (x, y, o) => {
        let d = Math.hypot(x - neck[0] - 3, (y - neck[1] + 7) * 0.92) - 7.5;
        const seg = (q, r, w, v) => {
          const [dx, dy] = [r[0] - q[0], r[1] - q[1]];
          const u = clamp(((x - q[0]) * dx + (y - q[1]) * dy) / (dx * dx + dy * dy));
          d = Math.min(d, Math.hypot(x - q[0] - dx * u, y - q[1] - dy * u) - (w + (v - w) * u));
        };
        seg(hip, neck, 6.5, 8);
        for (const [k, h] of legs) {
          seg(hip, k, 5, 3.6);
          seg(k, h, 3.4, 2);
        }
        seg([neck[0], neck[1] + 5], [neck[0] + 15, neck[1] + 13 + S(a) * 4], 3.4, 2.2);
        // a long blade held low behind, and a cloak that comes apart into drops
        seg([neck[0] + 15, neck[1] + 13 + S(a) * 4], [neck[0] + 31, neck[1] + 2 + S(a) * 5], 1.7, 0.5);
        const back = neck[0] - x;
        if (back > 0 && back < 38) {
          const mid = neck[1] + 6 + back * 0.55 + S(back * 0.2 - a) * 3.4;
          d = Math.min(d, Math.abs(y - mid) - (8 - back * 0.16));
        }
        const rag = (noise2(x * 0.22 + f * 9, y * 0.22, 4) - 0.5) * (2.4 + clamp(back / 16) * 9);
        d += rag;
        if (d > 0 || (d > -1.4 && weave(x, y) > 0.55)) return;
        const eye = Math.hypot(x - neck[0] - 7, y - neck[1] + 7) < 1.8;
        const rim = clamp(1 + d / 3.2);
        o.c = tone(eye ? 6.9 : 0.55 + rim * 2.9 + noise2(x * 0.18, y * 0.18 - f * 3, 6) * 0.9);
      });
      for (let i = 0; i < 9; i++) {
        const u = (f + rand(i, 3)) % 1;
        const x = -24 - u * 20 + rand(i, 4) * 12;
        p.px(x, neck[1] + 20 + rand(i, 5) * 20 + u * u * 22, tone(3.4 - u * 2));
      }
      p.glow(neck[0] + 7, neck[1] - 7, 9, LUX, 0.5);
      p.glow(0, 0, 26, LUX, 0.2);
    },
  },
  // ink, wet: it swallows the light, only its edge and a fold or two shine
  ink: {
    solid: 1,
    at: 'lay',
    ref: 40,
    size: [92, 92],
    d: 1,
    n: 8,
    loop: 1,
    draw(p, t) {
      const h = t * TAU;
      p.shade(-46, -46, 46, 46, (x, y, o) => {
        const a = Math.atan2(y, x);
        const r = Math.hypot(x, y);
        const R = 37 + (noise2(K(a) * 2.6 + 9 + K(h) * 0.12, S(a) * 2.6 + 9 + S(h) * 0.12, 3) - 0.5) * 15;
        const d = R - r;
        if (d < 0) return;
        const n = noise2(x * 0.075 + K(h) * 0.3 + 30, y * 0.075 + S(h) * 0.3 + 30, 5);
        const m = noise2((x - 2) * 0.075 + K(h) * 0.3 + 30, (y - 2.4) * 0.075 + S(h) * 0.3 + 30, 5);
        const shore = d < 2.6 ? (-x - y) / Math.max(1, r * 1.42) : -1;
        if (shore > 0.15) o.c = tone(2.2 + shore * 2.6);
        else if (n - m > 0.115 + weave(x, y) * 0.03 && d > 5) o.c = tone(3 + (n - m) * 9);
        else o.c = tone(0.35 + n * 0.75 + (d < 4 ? 0.5 : 0));
      });
    },
  },
  // an open grave seen from above: a dark hole, cut edges, and the earth that came out of it
  hole: {
    solid: 1,
    at: 'lay',
    ref: 40,
    size: [108, 108],
    d: 1,
    n: 1,
    draw(p) {
      p.shade(-54, -54, 54, 54, (x, y, o) => {
        const wob = (noise2(x * 0.12 + 20, y * 0.12 + 20, 4) - 0.5) * 7;
        const box = Math.max(Math.abs(x) - 33, Math.abs(y) - 19);
        const d = box + wob; // below 0: in the hole
        const fine = noise2(x * 0.34 + 60, y * 0.34 + 60, 2);
        const lump = noise2(x * 0.17 + 5, y * 0.17 + 5, 8);
        if (d < 0) {
          // the far wall is lit, the bottom is not
          const wall = clamp(1 + d / 9) * clamp((x * 0.5 + y + 12) / 26);
          const roots = Math.abs(noise2(x * 0.3, y * 0.09, 6) - 0.5) < 0.04 ? 30 : 0;
          o.c = smoke(Math.round(5 + wall * (62 + fine * 44) + (wall > 0.25 ? roots : 0)));
          return;
        }
        const heap = 8 + lump * 11 - d;
        if (heap < 0 || (heap < 5 && fine < 0.5)) return;
        const back = noise2((x - 2) * 0.17 + 5, (y - 2.5) * 0.17 + 5, 8);
        const lit = clamp(0.42 + (lump - back) * 4.2 + (fine - 0.5) * 0.5 - (d < 2 ? 0.22 : 0));
        o.c = smoke(Math.round(22 + lit * 112));
      });
    },
  },
  // a little toad in the air, all legs. It turns over as it goes
  toad: {
    solid: 1,
    at: 'stand',
    ref: 20,
    size: [58, 58],
    d: 0.6,
    n: 8,
    loop: 1,
    draw(p, t) {
      const w = (t / 0.6) * TAU;
      const [c, s] = [K(w), S(w)];
      const kick = 0.75 + S(w * 2) * 0.2;
      const leg = (u, v, side, long) => {
        const knee = [u - long * 0.45 * kick, side * (v + 7)];
        const foot = [u - long * kick, side * (v + 2)];
        return (x, y) =>
          top(bar(x, y, u, side * v, ...knee, 3.4, 2.4), bar(x, y, ...knee, ...foot, 2.3, 1.5), bar(x, y, ...foot, foot[0] - 4, foot[1] + side * 3, 1.5, 0.8)); // prettier-ignore
      };
      const legs = [leg(-6, 6, 1, 16), leg(-6, 6, -1, 16), leg(6, 7, 1, 7), leg(6, 7, -1, 7)];
      const own = (x, y) => [x * c + y * s, -x * s + y * c];
      form(
        p,
        -28,
        -28,
        28,
        28,
        (x, y) => {
          const [u, v] = own(x, y);
          return top(
            ((z) => z && z + 1)(ball(u * 0.82, v, 10.5)),
            ((z) => z && z * 1.2 + 2)(ball(u - 8, v * 0.9, 7)),
            ((z) => z && z + 9)(ball(u - 9.5, v - 5, 3)),
            ((z) => z && z + 9)(ball(u - 9.5, v + 5, 3)),
            ...legs.map((f) => f(u, v)),
          );
        },
        {
          bump: 0.55,
          scale: 0.42,
          gloss: 0.7,
          rim: 1.1,
          skin: (x, y) => {
            const [u, v] = own(x, y);
            if (Math.hypot(u - 10.4, Math.abs(v) - 5) < 1.5) return 0.05;
            return 0.42 + 0.4 * noise2(u * 0.34 + 20, v * 0.34 + 9, 4);
          },
          glow: (x, y) => {
            const [u, v] = own(x, y);
            const d = Math.hypot(u - 9.5, Math.abs(v) - 5);
            return d < 3 && d > 1.5 ? 2.6 : 0;
          },
        },
      );
    },
  },
  // a gear on its edge, on the run
  cog: {
    solid: 1,
    at: 'stand',
    ref: 24,
    size: [62, 62],
    d: 0.5,
    n: 6,
    loop: 1,
    draw(p, t) {
      const TEETH = 10;
      const w = ((t / 0.5) * TAU * 2) / TEETH; // two teeth further it looks the same again
      form(
        p,
        -30,
        -30,
        30,
        30,
        (x, y) => {
          const X = x / 0.84;
          const r = Math.hypot(X, y);
          const a = Math.atan2(y, X) - w;
          const tooth = K(a * TEETH) > -0.1 ? 26.5 : 21;
          if (r > tooth) return x > 0 && Math.hypot((x - 3.5) / 0.84, y + 0.5) < tooth ? -4 : null; // how thick it is
          if (r < 4) return 9;
          const spoke = Math.abs(S((a * 5) / 2)) * r < 4.4;
          if (r > 8.5 && r < 15.5 && !spoke) return null;
          return r > 19 ? 5 : r > 15.5 || r < 8.5 ? 7 : 4;
        },
        {
          bump: 0.35,
          scale: 0.4,
          gloss: 0.9,
          rim: 1.4,
          skin: (x, y) => 0.42 + 0.34 * noise2(x * 0.2 + 7, y * 0.2, 4),
          glow: (x, y) => {
            const r = Math.hypot(x / 0.84, y);
            return r > 20 ? clamp((r - 20) / 6) * 1.7 : 0;
          },
        },
      );
      p.glow(0, 0, 30, LUX, 0.2);
    },
  },
  // a lamp out of a chandelier, still lit, with its chain behind it
  lantern: {
    solid: 1,
    at: 'stand',
    ref: 22,
    size: [54, 96],
    origin: [27, 76],
    d: 0.4,
    n: 4,
    loop: 1,
    draw(p, t) {
      const flick = S((t / 0.4) * TAU) * 1.5;
      form(
        p,
        -26,
        -74,
        26,
        18,
        (x, y) =>
          top(
            // chain
            y < -22 && y > -72 && Math.abs(Math.hypot((x - S(y * 0.12 + (t / 0.4) * TAU) * 1.4) * 1.3, ((y + 400) % 8) - 4) - 3) < 1.3 ? 3 : null, // prettier-ignore
            y > -23 && y < -13 && Math.abs(x) < (y + 23) * 1.15 + 2 ? Math.sqrt(Math.max(0, ((y + 23) * 1.15 + 2) ** 2 - x * x)) : null, // prettier-ignore
            ((z) => z && z)(ball(x, y + 1, 12.5)),
            Math.abs(Math.abs(x) - 11.5) < 1.5 && y > -13 && y < 11 ? 9 : null,
            y > 10 && y < 15 && Math.abs(x) < 13 - (y - 10) ? 9 : null,
          ),
        {
          bump: 0.2,
          gloss: 0.7,
          rim: 1.1,
          skin: (x, y) => (Math.hypot(x, y + 1) < 11 ? 0.9 : 0.45),
          glow: (x, y) => {
            const d = Math.hypot(x, y + 1);
            return d < 11 ? 4.6 - (d / 11) * 2.6 + (y < 0 ? flick * 0.15 : 0) : 0;
          },
        },
      );
      p.glow(0, -1, 26 + flick, LUX, 0.6);
    },
  },
};
