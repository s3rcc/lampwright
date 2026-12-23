// Effects seen from the side. 'along' runs from one point of the world to another, 'stand' stands on its spot and
// faces the camera, 'wall' stands across the way the hero looks.
import * as Q from './kit.mjs';
const { S, K, TAU, tone, clamp, smooth, rand, noise2, out3, rng } = Q;

/** a stab: the point is there at once, the tail catches up and comes apart into lines */
const lance = (o) => ({
  at: 'along',
  ref: 120,
  size: [150, 52],
  origin: [8, 26],
  d: 0.26,
  n: 8,
  draw(p, t) {
    const k = t / 0.26;
    const L = 120;
    const head = L * out3((t + 0.03) / 0.06);
    const tail = L * smooth(0.2, 0.95, k) * 0.96;
    const W = (o.w || 8) * (1 - smooth(0.25, 1, k));
    p.shade(0, -26, L + 4, 26, (x, y, q) => {
      if (x < tail || x > head) return;
      const u = x / L;
      const w = W * Math.min(1, u * 3.2 + 0.12) * Math.min(1, (1 - u) * 5 + 0.05);
      const wob = o.wave ? S(u * 11) * o.wave * (1 - u) : 0;
      const v = Math.abs(y - wob) / w;
      if (v > 1) return;
      if (k > 0.3 && noise2(x * 0.06, y * 0.9 + 5) < (k - 0.3) * 1.5) return;
      q.c = tone(v < 0.28 ? 7 : v < 0.52 ? 6 : v < 0.76 ? 4 : 2);
    });
    // lines of air on both sides
    for (let i = 0; i < 9; i++) {
      const s = i % 2 ? 1 : -1;
      const y = s * (5 + rand(i, 1) * 13);
      const x = 12 + rand(i, 2) * 60 + 90 * out3(k * 0.9);
      const l = (12 + rand(i, 3) * 22) * (1 - k);
      if (x < L) p.line(x - l, y, Math.min(L, x), y * (1 - (x / L) * 0.35), tone(k < 0.4 ? 6 : 4));
    }
    if (o.volt)
      for (let i = 0; i < 3; i++)
        if (rand(i, Math.floor(t * 30)) > k)
          Q.zig(
            p,
            rng(i, Math.floor(t * 30)),
            14 + i * 12,
            0,
            L * (0.7 + i * 0.12),
            (rand(i, 7, Math.floor(t * 30)) - 0.5) * 26,
            { jag: 0.18, i: 7 },
          );
    if (o.drops)
      for (let i = 0; i < 12; i++) {
        const x = 34 + rand(i, 11) * 84;
        const u = t / 0.26;
        Q.blob(
          p,
          x + 12 * u,
          (rand(i, 12) - 0.5) * 8 + (rand(i, 13) - 0.4) * 30 * u + 14 * u * u,
          (0.8 + rand(i, 14) * 2.2) * (1 - u * 0.8),
          5,
        );
      }
    // the point
    const g = t < 0.03 ? 0.5 : 1 - smooth(0.12, 0.7, k);
    if (g > 0.05) Q.glint(p, Math.min(L, head), 0, (o.star || 15) * g);
    if (t > 0.03 && k < 0.65) {
      const r = 4 + 11 * out3((k - 0.1) / 0.5);
      for (let a = 0; a < TAU; a += 0.09)
        if (noise2(a * 2, 4) > k * 0.8) p.px(L - 2 + K(a) * r * 0.4, S(a) * r, tone(k < 0.35 ? 7 : 5));
    }
  },
});

const LINKS = (p, chain) => {
  for (let i = 0; i < 24; i++) {
    const x = i * 9;
    if (chain) {
      if (i % 2) {
        p.rect(x, -1, 10, 3, tone(0));
        p.line(x, 0, x + 9, 0, tone(5));
      } else {
        p.ellipse(x + 4.5, 0.5, 6.4, 3.9, tone(0));
        p.ellipse(x + 4.5, 0.5, 5.4, 2.9, tone(4));
        p.line(x + 1.5, -1.5, x + 7, -1.5, tone(6));
        p.rect(x + 2, 0, 5, 1, tone(0));
      }
    } else {
      for (let q = 0; q < 9; q++) {
        const f = ((x + q) % 6) / 6;
        p.px(x + q, -2, tone(1));
        p.px(x + q, -1, tone(f < 0.5 ? 6 : 3));
        p.px(x + q, 0, tone(f > 0.2 && f < 0.7 ? 5 : 2));
        p.px(x + q, 1, tone(1));
      }
    }
  }
};

/** tongues trailing behind something quick, pointing left */
const tongues = (p, x0, len, w, f, i = 5) => {
  p.shade(x0 - len, -w - 3, x0, w + 3, (x, y, o) => {
    const u = (x0 - x) / len;
    const e = w * (1 - u) ** 0.8 * (0.75 + 0.5 * noise2(u * 5 - f * 1.7, y * 0.35 + 2));
    const v = Math.abs(y) / e;
    if (v > 1) return;
    if (noise2(x * 0.11 + f * 1.3, y * 0.5) < u * 0.75 - 0.1) return;
    o.c = tone((v < 0.35 ? i + 1 : v < 0.7 ? i - 1 : i - 3) - u * 2.2);
  });
};

/** an iron gauntlet, clenched, knuckles to the right: four fingers over each other, the thumb across them */
const fist = (p, x, k = 1, hot = 0) => {
  const box = (x0, y0, x1, y1, r, i) => {
    p.shade(x + x0 * k - 1, y0 * k - 1, x + x1 * k + 1, y1 * k + 1, (X, Y, o) => {
      const u = (X - x) / k;
      const v = Y / k;
      const dx = Math.max(x0 + r - u, u - (x1 - r), 0);
      const dy = Math.max(y0 + r - v, v - (y1 - r), 0);
      const d = r - Math.hypot(dx, dy);
      if (d < 0) return;
      if (d < 1.2) return void (o.c = tone(0));
      const l = (v - y0) / (y1 - y0);
      o.c = tone(clamp(i + hot + (l < 0.3 ? 2 : l > 0.72 ? -1.6 : 0) + (u > x1 - 3.4 ? 1 : 0), 1, 7));
    });
  };
  box(-29, -11, -15, 11, 3, 3); // the cuff
  box(-19, -13.5, -13, 13.5, 2, 5);
  box(-15, -15, 9, 14, 6, 4); // the back of the hand
  for (let i = 0; i < 4; i++) box(3, -16.5 + i * 7.6, 18 - (i === 3 ? 3 : i === 0 ? 1.5 : 0), -7.5 + i * 7.6, 3.6, 4);
  box(-7, 3, 11, 11.5, 4, 5); // the thumb
  for (const y of [-6, 6]) p.rect(x - 24 * k, y * k, 2, 2, tone(6));
};

/** lines of air behind something heavy */
const air = (p, x, w, l, f, i = 6) => {
  for (let j = 0; j < 9; j++) {
    const y = ((j / 8) * 2 - 1) * w;
    const L = l * (0.35 + 0.65 * rand(j, f)) * (1 - Math.abs(y / w) * 0.45);
    p.line(x - L, y, x, y, tone(j % 3 ? i - 2 : i));
    if (j % 2) p.line(x - L * 0.6, y + 1, x, y + 1, tone(i - 3));
  }
};

/** a shaft with a head to the right */
const shaft = (p, L, i = 4) => {
  p.rect(-L, -2, L, 4, tone(0));
  p.rect(-L, -1, L, 2, tone(i));
  p.line(-L, -1, 0, -1, tone(i + 1.4));
};

/** the front of a standing wave: how high it is at x */
const swell = (x, h) => (33 + 1.6 * S(x * 0.11 + h) + 1.2 * S(x * 0.31 - h * 2)) * (1 - (Math.abs(x) / 59) ** 6);

const shieldEdge = (y) =>
  y < 26 ? 16 - (y < 3 ? (3 - y) * 1.2 : 0) : 16 * Math.sqrt(Math.max(0, 1 - ((y - 26) / 21) ** 1.9));

/** one tall shield of light. y from the top, 0 to 46 */
const shield = (p, t, broken = 0) => {
  const sweep = ((t / 0.6) % 1) * 90 - 20;
  p.shade(-19, -48, 19, 0, (X, Y, o) => {
    const y = 47 + Y;
    const w = shieldEdge(y);
    let x = X;
    if (broken) {
      const cell = Math.floor((X + 20) / 8) * 7 + Math.floor(y / 9);
      if (rand(cell, 5) < broken * 1.25) return;
    }
    const d = w - Math.abs(x);
    if (d < -1.4) return;
    if (d < 0) return void (o.c = tone(0));
    if (d < 1.6 || y < 2) return void (o.c = tone(5));
    if (d < 3.6 || y < 4) return void (o.c = tone(3));
    if (d < 4.8) return void (o.c = tone(1));
    // the sign: a lamp with rays
    const cx = Math.abs(x);
    const cy = Math.abs(y - 20);
    if (cx + cy < 5.4) return void (o.c = tone(cx + cy < 2.6 ? 7 : 6));
    if (cx + cy < 7) return void (o.c = tone(2));
    if ((cx < 1 && cy < 15) || (cy < 1 && cx < 10)) return void (o.c = tone(5));
    const g = Math.abs(x * 0.7 + y - sweep) < 4;
    if (g) return void (o.c = tone(5));
    // see-through: every other pixel, so what stands behind stays readable
    if ((Math.floor(X) + Math.floor(Y)) & 1) o.c = tone(y < 20 ? 3 : 2);
  });
};

export const SIDE = {
  // ------------------------------------------------------------ along
  lance: lance({ w: 9, star: 17 }),
  jab: lance({ w: 5, star: 13, volt: 1 }),
  fang: lance({ w: 5.5, star: 11, wave: 5, drops: 1 }),
  arc: {
    at: 'along',
    ref: 128,
    size: [140, 48],
    origin: [6, 24],
    d: 0.24,
    n: 7,
    draw(p, t) {
      const f = Math.round(t * 100);
      const k = t / 0.24;
      const q = rng(f, 2);
      const l = Q.zig(p, q, 0, 0, 128, 0, { jag: 0.13, depth: 5, w: k < 0.5 ? 2 : 1, i: k < 0.7 ? 7 : 5 });
      if (k < 0.75)
        for (let i = 0; i < 4; i++) {
          const [x, y] = l[4 + ((q.next() * (l.length - 10)) | 0)];
          Q.zig(p, q, x, y, x + 10 + q.next() * 10, y + (i % 2 ? 1 : -1) * (7 + q.next() * 9), {
            jag: 0.3,
            depth: 3,
            i: 6,
          });
        }
      if (k < 0.5) Q.glint(p, 128, 0, 7);
    },
  },
  rope: {
    at: 'along',
    ref: 100,
    crop: 1,
    size: [216, 8],
    origin: [0, 4],
    d: 1,
    n: 1,
    loop: 1,
    draw: (p) => LINKS(p, 0),
  },
  chain: {
    at: 'along',
    ref: 100,
    crop: 1,
    size: [216, 10],
    origin: [0, 5],
    d: 1,
    n: 1,
    loop: 1,
    draw: (p) => LINKS(p, 1),
  },
  // the hunter's arrow: broad head, feathers, the air closing behind it
  arrow: {
    at: 'along',
    ref: 40,
    size: [112, 26],
    origin: [88, 13],
    d: 0.24,
    n: 4,
    loop: 1,
    draw(p, t) {
      const f = Math.round((t / 0.24) * 4);
      tongues(p, -20, 64, 6, f, 5);
      shaft(p, 40, 4);
      p.poly(
        [
          [17, 0],
          [2, -6.5],
          [5, 0],
          [2, 6.5],
        ],
        tone(0),
      );
      p.poly(
        [
          [15, 0],
          [3, -5],
          [6, 0],
        ],
        tone(7),
      );
      p.poly(
        [
          [15, 0],
          [3, 5],
          [6, 0],
        ],
        tone(4),
      );
      for (const s of [-1, 1])
        p.poly(
          [
            [-26, 0],
            [-34, 6 * s],
            [-42, 6 * s],
            [-36, 0],
          ],
          tone(s < 0 ? 6 : 3),
        );
    },
  },
  // a splinter of ice
  shard: {
    at: 'along',
    ref: 20,
    size: [66, 20],
    origin: [50, 10],
    d: 0.2,
    n: 3,
    loop: 1,
    draw(p, t) {
      const f = Math.round((t / 0.2) * 3);
      tongues(p, -8, 38, 4.5, f, 4);
      p.poly(
        [
          [14, 0],
          [0, -6.4],
          [-15, 0],
          [0, 6.4],
        ],
        tone(0),
      );
      p.poly(
        [
          [12, 0],
          [0, -4.8],
          [-13, 0],
        ],
        tone(6),
      );
      p.poly(
        [
          [12, 0],
          [0, 4.8],
          [-13, 0],
        ],
        tone(3),
      );
      p.line(-12, 0, 11, 0, tone(7));
      p.px(-20 - f * 6, f - 1, tone(7));
      p.px(-28 - f * 3, 2 - f * 2, tone(6));
    },
  },
  // a knife that swims, and drips
  serpent: {
    at: 'along',
    ref: 30,
    size: [78, 26],
    origin: [58, 13],
    d: 0.32,
    n: 4,
    loop: 1,
    draw(p, t) {
      const h = (t / 0.32) * TAU;
      const mid = (x) => S(x * 0.16 + h) * 4 * clamp(-x / 30);
      for (const [g, i] of [
        [1.5, 0],
        [0, 3],
      ])
        for (let x = -48; x < 8; x += 0.5) p.circle(x, mid(x), Math.max(0.6, 3.4 * clamp((x + 52) / 34) + g), tone(i));
      for (let x = -40; x < 4; x += 0.5) p.px(x, mid(x) - 1.4, tone((x + 60) % 7 < 3 ? 6 : 4));
      p.poly(
        [
          [15, 0],
          [0, -6],
          [-5, 0],
          [0, 6],
        ],
        tone(0),
      );
      p.poly(
        [
          [13, 0],
          [1, -4.4],
          [-3, 0],
          [1, 4.4],
        ],
        tone(5),
      );
      p.line(2, -2, 12, 0, tone(7));
      p.px(2, -3, tone(7));
      p.px(-20 - t * 60, 8, tone(5));
      p.px(-34 - t * 40, 7 + t * 8, tone(6));
    },
  },
  // the whaler's iron: a barb on a long shank
  iron: {
    at: 'along',
    ref: 46,
    size: [104, 28],
    origin: [80, 14],
    d: 0.2,
    n: 3,
    loop: 1,
    draw(p, t) {
      const f = Math.round((t / 0.2) * 3);
      tongues(p, -24, 50, 7, f, 5);
      shaft(p, 46, 3);
      for (const s of [-1, 1]) {
        p.poly(
          [
            [20, 0],
            [2, 7.5 * s],
            [-9, 9.5 * s],
            [-1, 2 * s],
          ],
          tone(0),
        );
        p.poly(
          [
            [18, 0],
            [2, 6 * s],
            [-6, 7.8 * s],
            [1, 2 * s],
          ],
          tone(s < 0 ? 7 : 4),
        );
      }
      p.line(-6, 0, 18, 0, tone(5));
      p.rect(-12, -3, 5, 6, tone(1));
      p.rect(-11, -2, 3, 4, tone(6));
    },
  },
  // a fist as big as a door, for as long as it takes to land
  blow: {
    at: 'along',
    ref: 70,
    size: [160, 112],
    origin: [40, 56],
    d: 0.32,
    n: 9,
    draw(p, t) {
      const k = t / 0.32;
      const x = 14 + 52 * out3((t + 0.02) / 0.07);
      if (k < 0.55) {
        air(p, x - 30, 13, 30 * (1 - k), Math.floor(t * 30));
        fist(p, x, 1.12, t < 0.05 ? 1.6 : 0);
      } else
        for (let i = 0; i < 26; i++) {
          const u = (k - 0.55) / 0.45;
          const a = rand(i, 1) * TAU;
          const d = 6 + rand(i, 2) * 10 + u * 22;
          Q.blob(p, x + K(a) * d + u * 6, S(a) * d, (1 + rand(i, 3) * 4.2) * (1 - u), 4);
        }
      if (t > 0.03) {
        const u = clamp((t - 0.03) / 0.24);
        for (let i = 0; i < 15; i++) {
          const a = (i / 14 - 0.5) * 2.7;
          const d0 = 20 + 24 * out3(u);
          const L = (15 + rand(i, 4) * 12) * (1 - u);
          const c = K(a) * 0.62;
          p.line(x + c * d0, S(a) * d0, x + c * (d0 + L), S(a) * (d0 + L), tone(u < 0.4 ? 7 : 5));
        }
        if (u < 0.8)
          p.shade(x - 4, -40, x + 34, 40, (X, Y, o) => {
            const r = Math.hypot((X - x) / 0.52, Y);
            const R = 18 + 22 * out3(u);
            const w = 7 * (1 - u) + 0.8;
            if (X < x + 1 || r > R || r < R - w) return;
            if (noise2(Y * 0.2, 3) < u * 0.7) return;
            o.c = tone(r > R - w * 0.4 ? 7 : 5);
          });
      }
    },
  },
  // the same fist on its way to somebody else
  fist: {
    at: 'along',
    ref: 40,
    size: [92, 48],
    origin: [66, 24],
    d: 0.24,
    n: 4,
    loop: 1,
    draw(p, t) {
      const f = Math.round((t / 0.24) * 4);
      tongues(p, -10, 54, 15, f, 6);
      fist(p, 4, 1);
      for (let i = 0; i < 5; i++) p.px(-22 - ((i * 13 + f * 9) % 40), (rand(i, f) - 0.5) * 30, tone(6));
    },
  },

  // ------------------------------------------------------------ standing
  // the moon, coming down
  moon: {
    at: 'stand',
    ref: 17,
    size: [52, 104],
    origin: [26, 82],
    d: 0.32,
    n: 4,
    loop: 1,
    draw(p, t) {
      const f = Math.round((t / 0.32) * 4);
      p.shade(-19, -80, 19, 0, (x, y, o) => {
        const u = -y / 80;
        const e = 17 * (1 - u) ** 0.7 * (0.8 + 0.4 * noise2(x * 0.3, y * 0.06 + f * 1.9));
        if (Math.abs(x) > e) return;
        if (noise2(x * 0.45, y * 0.09 + f * 2.3) < u * 0.95) return;
        o.c = tone((Math.abs(x) < e * 0.4 ? 5 : 3) - u * 2);
      });
      p.circle(0, 0, 18.4, tone(0));
      p.shade(-17, -17, 17, 17, (x, y, o) => {
        const r = Math.hypot(x, y);
        if (r > 17) return;
        const d = Math.hypot(x + 6, y - 5);
        const pit = [
          [-6, 3, 4],
          [4, 8, 3],
          [3, -5, 3.5],
          [-9, -6, 2.4],
          [9, 1, 2],
        ].some(([a, b, c]) => Math.hypot(x - a, y - b) < c);
        o.c = tone((d < 11 ? 7 : d < 17 ? 6 : d < 21 ? 4 : 2.4) - (pit ? 1.6 : 0));
        if (r > 15.6 && y > 2) o.c = tone(7);
      });
    },
  },
  // the same moon, not falling
  orb: {
    at: 'stand',
    ref: 17,
    size: [40, 40],
    origin: [20, 20],
    d: 0.32,
    n: 1,
    loop: 1,
    draw(p) {
      p.circle(0, 0, 18.4, tone(0));
      p.shade(-17, -17, 17, 17, (x, y, o) => {
        const r = Math.hypot(x, y);
        if (r > 17) return;
        const d = Math.hypot(x + 6, y - 5);
        const pit = [
          [-6, 3, 4],
          [4, 8, 3],
          [3, -5, 3.5],
          [-9, -6, 2.4],
          [9, 1, 2],
        ].some(([a, b, c]) => Math.hypot(x - a, y - b) < c);
        o.c = tone((d < 11 ? 7 : d < 17 ? 6 : d < 21 ? 4 : 2.4) - (pit ? 1.6 : 0));
        if (r > 15.6 && y > 2) o.c = tone(7);
      });
    },
  },
  // moonlight standing on the floor
  pillar: {
    at: 'stand',
    ref: 32,
    size: [76, 190],
    origin: [38, 178],
    d: 0.6,
    n: 7,
    loop: 1,
    draw(p, t) {
      const h = t / 0.6;
      p.shade(-34, -178, 34, 11, (x, y, o) => {
        const u = -y / 178;
        const W = 30 + 2 * S(y * 0.05 + h * TAU);
        const v = Math.abs(x) / W;
        const foot = y > 0 ? Math.hypot(x / W, y / 10) : 0;
        if (v > 1 || foot > 1) return;
        const X = Math.floor(x);
        const Y = Math.floor(y);
        const n = noise2(X * 0.42 + 9, 3);
        const run = (((Y * 0.012 + n * 5 + h) % 1) + 1) % 1; // threads of light sliding down
        const fade = u > 0.55 ? (u - 0.55) / 0.45 : 0;
        if (((X & 1) + (Y & 1) * 2 + ((X >> 1) & 1)) / 4 < fade) return;
        if (v > 0.93) return void (o.c = tone(6));
        if (n > 0.6 && run < 0.42) return void (o.c = tone(run < 0.08 ? 7 : v < 0.5 ? 6 : 5));
        if (v < 0.2 && run < 0.7) return void (o.c = tone(7));
        if (v < 0.34) return void ((X + Y) & 1 && (o.c = tone(6)));
        if (v < 0.62) return void ((X + Y) & 1 && (o.c = tone(4)));
        if ((X & 1) === 0 && (Y & 1) === 0) o.c = tone(4);
      });
      for (let i = 0; i < 9; i++) {
        const u = (h + rand(i, 1)) % 1;
        const x = (rand(i, 2) - 0.5) * 58;
        Q.glint(p, x, -6 - u * 110, 4 * S(u * Math.PI));
      }
    },
  },
  // lightning that has not decided yet
  ball: {
    at: 'stand',
    ref: 17,
    size: [64, 64],
    d: 0.4,
    n: 7,
    loop: 1,
    draw(p, t) {
      const f = Math.round((t / 0.4) * 7);
      const q = rng(f, 8);
      for (let i = 0; i < 5; i++) {
        const a = ((i + rand(i, f)) / 5) * TAU;
        const r = 21 + rand(i, f, 2) * 9;
        Q.zig(p, q, K(a) * 12, S(a) * 12, K(a + 0.4) * r, S(a + 0.4) * r, { jag: 0.34, depth: 3, i: 7 });
      }
      p.circle(0, 0, 17.6, tone(0));
      p.shade(-17, -17, 17, 17, (x, y, o) => {
        const r = Math.hypot(x, y);
        if (r > 16.4) return;
        const n = noise2(x * 0.16 + K(f * 0.9) * 2, y * 0.16 + S(f * 0.9) * 2);
        const v = Math.abs(n - 0.5);
        o.c = tone(r > 15 ? 6 : v < 0.035 ? 7 : v < 0.09 ? 5 : r < 6 ? 5 : r < 11 ? 3 : 2);
      });
      p.circle(-4, -5, 3.2, tone(7));
      p.circle(0, 0, 3.6 + (f % 2), tone(7));
    },
  },
  // a mast with weather round its head
  mast: {
    at: 'stand',
    ref: 34,
    size: [80, 110],
    origin: [40, 100],
    d: 0.4,
    n: 6,
    loop: 1,
    draw(p, t) {
      const f = Math.round((t / 0.4) * 6);
      const q = rng(f, 4);
      p.poly(
        [
          [-13, 3],
          [-5, -9],
          [5, -9],
          [13, 3],
        ],
        tone(0),
      );
      p.poly(
        [
          [-11, 2],
          [-4, -8],
          [4, -8],
          [11, 2],
        ],
        tone(2),
      );
      p.poly(
        [
          [-11, 2],
          [-4, -8],
          [-1, -8],
          [-3, 2],
        ],
        tone(4),
      );
      p.rect(-3.5, -66, 7, 60, tone(0));
      p.rect(-2.5, -66, 5, 60, tone(2));
      p.rect(-2.5, -66, 2, 60, tone(4));
      for (let i = 0; i < 6; i++) {
        const y = -18 - i * 8;
        const w = 10.5 - i * 0.7;
        p.ellipse(0, y, w + 1, 3.6, tone(0));
        p.ellipse(0, y, w, 2.6, tone((f + i) % 6 === 0 ? 7 : 3));
        p.line(-w + 2, y - 1, w - 5, y - 1, tone((f + i) % 6 === 0 ? 7 : 5));
      }
      p.circle(0, -74, 10.6, tone(0));
      p.circle(0, -74, 9.4, tone(3));
      p.circle(-1.5, -76, 6.8, tone(5));
      p.circle(-3, -77.5, 3, tone(7));
      for (let i = 0; i < 4; i++) {
        const a = -Math.PI * rand(i, f) + 0.2;
        const r = 20 + rand(i, f, 3) * 14;
        Q.zig(p, q, K(a) * 9, -74 + S(a) * 9, K(a) * r, -74 + S(a) * r * 0.7, { jag: 0.34, depth: 3, i: 7 });
      }
      const y = -20 - rand(f, 3) * 30;
      Q.zig(p, q, -9, y, 9, y - 14, { jag: 0.4, depth: 3, i: 7 });
    },
  },
  // one breath of smoke: swells, lifts, comes apart
  puff: {
    at: 'stand',
    ref: 24,
    size: [76, 74],
    origin: [38, 58],
    d: 0.95,
    n: 12,
    draw(p, t) {
      const k = t / 0.95;
      const l = [];
      for (let i = 0; i < 9; i++) {
        const a = rand(i, 1) * TAU;
        const d = (8 + rand(i, 2) * 10) * (0.45 + out3(k * 1.5) * 0.9);
        const r = (9 + rand(i, 3) * 7) * Math.min(1, k * 7 + 0.25) * (1 - smooth(0.35 + rand(i, 4) * 0.3, 1, k));
        l.push([K(a) * d * 1.25, -11 + S(a) * d * 0.6 - k * (10 + rand(i, 5) * 16), r]);
      }
      Q.fume(p, l, 4, 5 + k * 2, 0.4);
    },
  },
  // the bell from the tower that is not there any more
  bell: {
    at: 'stand',
    ref: 28,
    size: [70, 74],
    origin: [35, 70],
    d: 1,
    n: 1,
    loop: 1,
    draw(p) {
      p.ring(0, -61, 7, 3.4, tone(0));
      p.ring(0, -61, 6, 1.6, tone(5));
      const w = (y) =>
        y < 8 ? 9 + 5 * Math.sqrt(y / 8) : y < 38 ? 14 + ((y - 8) / 30) ** 1.8 * 7 : 21 + ((y - 38) / 14) ** 1.5 * 8;
      p.shade(-32, -57, 32, 2, (x, Y, o) => {
        const y = Y + 55;
        if (y < -1.5 || y > 53) return;
        const W = w(clamp(y, 0, 52));
        const v = x / W;
        const d = W - Math.abs(x);
        if (d < -1.4) return;
        if (d < 0 || y < 0 || y > 52) return void (o.c = tone(0));
        const band = (y > 9 && y < 12) || (y > 34 && y < 37) || y > 47;
        const l = v < -0.75 ? 3 : v < -0.5 ? 5 : v < -0.25 ? 6 : v < 0.1 ? 4 : v < 0.45 ? 3 : v < 0.8 ? 2 : 1;
        o.c = tone(band ? l + 1.4 : l);
        if ((y > 12 && y < 13.2) || (y > 37 && y < 38.2) || (y > 46 && y < 47)) o.c = tone(0);
        // a wave cut into the waist
        if (Math.abs(y - 24 - 3 * S(x * 0.5)) < 1) o.c = tone(l - 1.8);
      });
    },
  },
  icicle: {
    at: 'stand',
    ref: 6,
    size: [22, 96],
    origin: [11, 90],
    d: 0.16,
    n: 2,
    loop: 1,
    draw(p, t) {
      const f = t > 0.07 ? 1 : 0;
      for (const [x, y, l] of [
        [-4, -84, 20],
        [3, -78, 30],
        [0, -88, 34],
      ])
        for (let i = 0; i < l; i++) if ((i + f * 3) % 7 < 5) p.px(x, y + i + f * 2, tone(i > l * 0.6 ? 5 : 3));
      p.poly(
        [
          [0, 3],
          [-6.4, -30],
          [0, -44],
          [6.4, -30],
        ],
        tone(0),
      );
      p.poly(
        [
          [0, 1],
          [-5, -30],
          [0, -42],
        ],
        tone(6),
      );
      p.poly(
        [
          [0, 1],
          [5, -30],
          [0, -42],
        ],
        tone(3),
      );
      p.line(0, -1, 0, -40, tone(7));
    },
  },
  // the sea, coming up through the floor
  gush: {
    at: 'stand',
    ref: 30,
    size: [120, 124],
    origin: [60, 108],
    d: 0.72,
    n: 14,
    draw(p, t) {
      const k = t / 0.72;
      const H = 88 * out3(t / 0.16) * (1 - smooth(0.34, 0.95, k));
      const W = 17 * Math.min(1, t / 0.05) * (1 - k * 0.45);
      if (H > 3)
        p.shade(-34, -H - 8, 34, 6, (x, y, o) => {
          const u = clamp(-y / H);
          const e =
            W * (0.72 + 0.5 * u ** 3 + 0.55 * (1 - u) ** 5) + (noise2(y * 0.16 + t * 34, x > 0 ? 1 : 7) - 0.5) * 6;
          if (Math.abs(x) > e || -y > H + (noise2(x * 0.3, t * 9) - 0.5) * 12) return;
          const v = Math.abs(x) / e;
          const n = noise2(x * 0.35, y * 0.05 + t * 9);
          o.c = tone(v > 0.86 ? 6 : u > 0.86 ? 7 : n > 0.66 ? 7 : n > 0.52 ? 5 : n > 0.34 ? 4 : 2);
        });
      // the crown falling over, and drops that come down again
      const cap = [];
      for (let i = 0; i < 12; i++) {
        const a = (rand(i, 21) - 0.5) * 2;
        const u = clamp(t / 0.5 + rand(i, 22) * 0.3);
        cap.push([
          a * (14 + 20 * u),
          -H + 4 - rand(i, 23) * 10 + 34 * u * u * Math.abs(a),
          (5 + rand(i, 24) * 7) * (H > 6 ? 1 - k * 0.8 : 0),
        ]);
      }
      if (k < 0.8) Q.fume(p, cap, 5.6, t * 6, 0.8);
      for (let i = 0; i < 34; i++) {
        const u = t - rand(i, 1) * 0.12;
        if (u < 0) continue;
        const x = (rand(i, 2) - 0.5) * 150 * u + (rand(i, 3) - 0.5) * 20;
        const y = -(130 + rand(i, 4) * 220) * u + 420 * u * u - 6;
        if (y < 4) Q.blob(p, x, y, 0.9 + rand(i, 5) * 2.2, 5);
      }
      for (const [r, q] of [
        [48, 0],
        [34, 0.07],
      ]) {
        const u = clamp((t - q) / 0.5);
        if (u > 0 && u < 1)
          for (let a = 0; a < TAU; a += 0.02)
            if (noise2(a * 4, r) > u * 0.8) {
              p.px(K(a) * r * out3(u), 2 + S(a) * r * 0.24 * out3(u), tone(u < 0.5 ? 7 : 5));
              p.px(K(a) * r * out3(u), 3 + S(a) * r * 0.24 * out3(u), tone(3));
            }
      }
    },
  },
  // stones and dust thrown up by something heavy
  rubble: {
    at: 'stand',
    ref: 40,
    size: [128, 104],
    origin: [64, 90],
    d: 0.7,
    n: 13,
    draw(p, t) {
      const k = t / 0.7;
      const l = [];
      for (let i = 0; i < 15; i++) {
        const a = (i / 14 - 0.5) * 2;
        const d = 46 * out3(t / 0.4);
        l.push([
          a * d,
          -3 - (1 - a * a) * 24 * out3(t / 0.3) * (0.6 + rand(i, 2) * 0.6),
          (8 + rand(i, 1) * 9) * Math.min(1, t / 0.07) * (1 - smooth(0.3, 0.95, k)),
        ]);
      }
      Q.fume(p, l, 3.4, k * 2, 0.8);
      if (t < 0.16)
        for (let i = 0; i < 11; i++) {
          const a = -Math.PI * ((i + 0.5) / 11);
          const L = (30 + rand(i, 3) * 42) * out3((t + 0.03) / 0.1);
          p.poly(
            [
              [K(a - 0.13) * 6, S(a - 0.13) * 6],
              [K(a) * L, S(a) * L],
              [K(a + 0.13) * 6, S(a + 0.13) * 6],
            ],
            tone(t < 0.06 ? 7 : 5),
          );
        }
      for (let i = 0; i < 17; i++) {
        const x = (rand(i, 4) - 0.5) * 200 * t;
        const y = -(120 + rand(i, 5) * 200) * t + 440 * t * t - 4;
        const r = 1.6 + rand(i, 6) * 3.4;
        if (y > 2 || k > 0.92) continue;
        const h = t * 9 + i;
        const c = (q, s) => [x + K(h + q) * s, y + S(h + q) * s];
        p.poly([c(0, r + 1.4), c(1.6, r * 0.8 + 1.4), c(3.1, r + 1.4), c(4.6, r * 0.7 + 1.4)], tone(0));
        p.poly([c(0, r), c(1.6, r * 0.8), c(3.1, r), c(4.6, r * 0.7)], tone(3));
        p.poly([c(3.1, r), c(4.6, r * 0.7), c(0, r)], tone(5));
      }
    },
  },
  // the moment of a heavy hit
  star: {
    at: 'stand',
    ref: 30,
    size: [84, 84],
    d: 0.26,
    n: 7,
    draw(p, t) {
      const k = t / 0.26;
      const g = out3((t + 0.03) / 0.07);
      const N = 8;
      const W = 7 * (1 - smooth(0.2, 1, k));
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU + 0.2;
        const L = (i % 2 ? 24 : 38) * g;
        const r0 = 26 * smooth(0.25, 1, k);
        if (r0 > L) continue;
        const c = (d, q) => [K(a) * d - S(a) * q, S(a) * d + K(a) * q];
        p.poly([c(r0, -W * 0.5 - 1), c(L + 1.5, 0), c(r0, W * 0.5 + 1)], tone(2));
        p.poly([c(r0, -W * 0.5), c(L, 0), c(r0, W * 0.5)], tone(k < 0.45 ? 7 : 5));
      }
      if (k < 0.45) {
        p.circle(0, 0, 13 * (1 - k), tone(5));
        p.circle(0, 0, 10 * (1 - k), tone(7));
      }
      for (let i = 0; i < 12; i++) {
        const a = rand(i, 1) * TAU;
        const d = 14 + 27 * out3(k * 1.3) * (0.5 + rand(i, 2) * 0.5);
        p.line(K(a) * d, S(a) * d, K(a) * (d + 5 * (1 - k)), S(a) * (d + 5 * (1 - k)), tone(k < 0.5 ? 6 : 4));
      }
    },
  },
  // brambles bursting out of the ground, holding, withering
  thorns: {
    at: 'stand',
    ref: 40,
    size: [112, 88],
    origin: [56, 78],
    d: 0.95,
    n: 14,
    draw(p, t) {
      const k = t / 0.95;
      const g = out3(t / 0.14) * (1 - smooth(0.66, 1, k));
      const stalks = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 5 - 0.5) * 2;
        stalks.push({
          x: a * 18,
          dx: a * 30 + (rand(i, 1) - 0.5) * 12,
          h: 40 + rand(i, 2) * 26 - Math.abs(a) * 16,
          c: (rand(i, 3) - 0.5) * 46,
        });
      }
      for (const [j, s] of stalks.entries()) {
        const at = (u) => [s.x + s.dx * u + S(u * 3) * s.c * 0.4, -s.h * (u * 1.5 - u * u * 0.5)];
        const end = clamp(g);
        for (const [grow, i] of [
          [1.6, 0],
          [0, 3],
        ])
          for (let u = 0; u < end; u += 0.012) p.circle(...at(u), Math.max(0.5, 4.6 * (1 - u * 0.8)) + grow, tone(i));
        for (let u = 0; u < end; u += 0.014) {
          const [x, y] = at(u);
          p.px(x - 1.2, y - 0.6, tone(5));
        }
        for (let q = 1; q < 5; q++) {
          const u = q / 5;
          if (u > end) continue;
          const [x, y] = at(u);
          const d = (q + j) % 2 ? 1 : -1;
          const L = 11 * (1 - u * 0.5);
          p.poly(
            [
              [x, y - 2.4],
              [x + d * L, y - L * 0.55],
              [x, y + 2.4],
            ],
            tone(0),
          );
          p.poly(
            [
              [x, y - 1.6],
              [x + d * (L - 1.4), y - L * 0.5],
              [x, y + 1.6],
            ],
            tone(5),
          );
        }
      }
      for (let i = 0; i < 16; i++) {
        const x = (rand(i, 5) - 0.5) * 170 * t;
        const y = -(60 + rand(i, 6) * 130) * t + 330 * t * t - 2;
        if (y < 3) Q.blob(p, x, y, 1 + rand(i, 7) * 1.8, 3);
      }
    },
  },

  // ------------------------------------------------------------ across
  gate: { at: 'wall', ref: 17, size: [42, 52], origin: [21, 49], d: 0.6, n: 5, loop: 1, draw: (p, t) => shield(p, t) },
  gatebreak: {
    at: 'wall',
    ref: 17,
    size: [70, 72],
    origin: [35, 60],
    d: 0.34,
    n: 8,
    draw(p, t) {
      const k = t / 0.34;
      if (k < 0.5) shield(p, 0.1, k * 1.7);
      for (let i = 0; i < 18; i++) {
        const x = (rand(i, 1) - 0.5) * 28;
        const y = -6 - rand(i, 2) * 38;
        const X = x * (1 + k * 1.2);
        const Y = y - 12 * k + 40 * k * k;
        const r = (2 + rand(i, 3) * 3.4) * (1 - k);
        const h = i + k * 6;
        p.poly(
          [0, 2.2, 4.1].map((q) => [X + K(h + q) * r, Y + S(h + q) * r]),
          tone(k < 0.35 ? 7 : i % 2 ? 5 : 4),
        );
      }
    },
  },
  crest: {
    at: 'wall',
    ref: 52,
    size: [140, 72],
    origin: [70, 60],
    d: 0.5,
    n: 8,
    loop: 1,
    draw(p, t) {
      const h = (t / 0.5) * TAU;
      p.shade(-58, -44, 58, 6, (x, Y, o) => {
        const H = swell(x, h);
        const y = -Y;
        if (H < 3 || y > H + 1.4 || y < -3) return;
        if (y > H) return void (o.c = tone(0));
        const u = y / H;
        // the lip hangs over: scallops of foam with a shadow under them
        const lip = 7 + 2.4 * S(x * 0.62 + h) + 1.8 * S(x * 0.27 - h * 2);
        const d = H - y;
        if (d < lip) o.c = tone(d < 2 ? 7 : d > lip - 1.4 ? 5 : (Math.floor(x * 0.5 + d) & 3) === 0 ? 6 : 7);
        else if (d < lip + 2.4) o.c = tone(2);
        else {
          const n = noise2(x * 0.32 + 4, y * 0.045 - (t / 0.5) * 0.0 + S(h) * 0.12);
          o.c = tone(n > 0.74 ? 6 : n > 0.6 ? 5 : u > 0.62 ? 3 : u > 0.3 ? 4 : 3);
        }
      });
      const foot = [];
      for (let i = 0; i < 17; i++) {
        const x = -52 + i * 6.5;
        foot.push([x, 1.5 + S(h + i * 1.7), (3.6 + S(h * 2 + i) * 1.1) * (1 - (Math.abs(x) / 60) ** 4)]);
      }
      Q.bank(p, foot, 6);
      for (let i = 0; i < 9; i++) {
        const u = (t / 0.5 + rand(i, 1)) % 1;
        const x = (rand(i, 2) - 0.5) * 96;
        Q.blob(p, x, -swell(x, h) - 9 * S(u * Math.PI), 1.7 * (1 - u) + 0.4, 6);
      }
    },
  },
};
