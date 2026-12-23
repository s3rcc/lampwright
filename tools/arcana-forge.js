// The Kindling cards: a legendary beast for each power, in the colours and the country of each star.
// The beast tells which button changes, the colours tell whose gift it is.  npm run bake:arcana writes
// src/assets/arcana.
// Only the bake loads this file, so none of it ships with the game.
import { SKY, MOTIF, leaf, at } from './ui-forge.js';
import { Tracing } from './plates.js';
import { drawIcon } from '../src/ui/icons.js';
import { rng, TAU } from '../src/core/utils.js';
const W = 600;
const H = 800;
const INK = '#0d0612';
const GOLD = '#ffc95e';

const poly = (x, p) => {
  x.beginPath();
  p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
};

/** hide, its shade, strong colour, its shade, two mane colours */
const COAT = {
  ember: ['#ffe2b4', '#ee9a4e', '#d23a18', '#7e1512', '#ff8a2c', '#ffd36a'],
  tide: ['#d4f4fa', '#74b9dc', '#1c78c4', '#0e3a78', '#3fb0ff', '#a8ecff'],
  storm: ['#fff4c4', '#d8b252', '#6a4cae', '#35245f', '#ffd83c', '#fff3a0'],
  frost: ['#f6fcff', '#a6cbe2', '#3a86bc', '#174a78', '#7fdcf8', '#dff8ff'],
  moth: ['#f2e2ff', '#b48ade', '#7436bc', '#371464', '#b868ff', '#e6bcff'],
  thorn: ['#f0eccb', '#aab06c', '#3a8a3c', '#154420', '#86d84c', '#d8f58c'],
  dawn: ['#fff3ea', '#f3b4ba', '#d6517a', '#7c2448', '#ff9fc4', '#ffdca0'],
};

/** the beast of each power; "boon" and "omen" are the two passive cards */
export const POSES = ['attack', 'special', 'cast', 'dash', 'lumen', 'boon', 'omen', 'leg'];

/** what stands in front of the beast, along the bottom edge */
const FRONT = {
  ember: (o, x, c) => {
    for (const [n, s, m, y] of [
      [7, 2.3, c[1], 772],
      [8, 1.7, c[2], 796],
      [8, 0.95, c[3], 806],
    ]) {
      for (let i = 0; i < n; i++) {
        at(
          x,
          ((i + 0.5) * W) / n,
          y + ((i * 7) % 3) * 9,
          0,
          (q) => {
            q.beginPath();
            q.moveTo(0, -46);
            q.bezierCurveTo(4, -20, 22, -10, 18, 10);
            q.bezierCurveTo(16, 26, -16, 26, -18, 10);
            q.bezierCurveTo(-20, -4, -6, -10, -6, -24);
            q.bezierCurveTo(-2, -20, 2, -32, 0, -46);
            o(m);
          },
          s,
          s,
        );
      }
    }
  },

  tide: (o, x, c) => {
    for (let r = 0; r < 3; r++) {
      for (let i = -1; i < 7; i++) {
        for (let k = 0; k < 3; k++) {
          x.beginPath();
          x.arc(i * 104 + (r % 2) * 52 + 30, 752 + r * 34, 60 - k * 18, Math.PI, TAU);
          x.closePath();
          o([c[1], c[2], c[3]][k], 3.6);
        }
      }
    }
  },

  storm: (o, x) => {
    for (const [a, b, s, m] of [
      [70, 780, 2.1, '#6a5fa2'],
      [520, 780, 2.1, '#6a5fa2'],
      [300, 806, 2.3, '#9c92cc'],
      [150, 822, 1.9, '#8479b8'],
      [450, 822, 1.9, '#8479b8'],
    ]) {
      at(
        x,
        a,
        b,
        0,
        (q) => {
          q.beginPath();
          q.arc(-30, 0, 18, Math.PI * 0.5, Math.PI * 1.4);
          q.arc(-8, -14, 21, Math.PI * 1.1, Math.PI * 1.8);
          q.arc(20, -8, 17, Math.PI * 1.3, Math.PI * 1.95);
          q.arc(38, 4, 14, Math.PI * 1.4, Math.PI * 0.5);
          q.closePath();
          o(m, 1.9);
        },
        s,
        s,
      );
    }
  },

  frost: (o, x, c) => {
    for (let i = 0; i < 13; i++) {
      const a = i * 50;
      const h = 60 + ((i * 53) % 70);
      const t = ((i % 3) - 1) * 16;
      poly(x, [
        [a - 26, 812],
        [a + t, 800 - h],
        [a + 26, 812],
      ]);
      o(i % 2 ? '#8fd4ee' : '#5fa0c8');
      poly(x, [
        [a + 2, 812],
        [a + t, 800 - h],
        [a + 26, 812],
      ]);
      o(c[3] + '66', 0);
    }
  },

  moth: (o, x, c) => {
    x.beginPath();
    x.moveTo(-10, 820);
    x.lineTo(-10, 752);
    x.quadraticCurveTo(300, 716, 610, 756);
    x.lineTo(610, 820);
    x.closePath();
    o('#2c1258');
    for (let i = 0; i < 22; i++) {
      const a = 8 + i * 28;
      const h = 60 + ((i * 37) % 62);
      x.beginPath();
      x.moveTo(a - 8, 812);
      x.quadraticCurveTo(a, 800 - h, a + ((i % 3) - 1) * 22, 770 - h);
      x.quadraticCurveTo(a + 10, 800 - h, a + 10, 812);
      x.closePath();
      o(i % 2 ? c[1] : '#6a38a8', 3);
    }
  },

  thorn: (o, x, c) => {
    x.lineCap = 'round';
    for (const [m, w] of [
      [INK, 30],
      ['#3a7a34', 19],
    ]) {
      x.strokeStyle = m;
      x.lineWidth = w;
      x.beginPath();
      x.moveTo(-10, 740);
      x.bezierCurveTo(140, 830, 210, 720, 320, 772);
      x.bezierCurveTo(430, 822, 500, 720, 610, 760);
      x.stroke();
    }
    for (let i = 0; i < 9; i++) {
      at(x, 30 + i * 68, 762 + (i % 2) * 14, (i - 4) * 0.3, (q) => {
        q.beginPath();
        q.moveTo(0, 0);
        q.bezierCurveTo(-26, -20, -20, -52, 0, -72);
        q.bezierCurveTo(20, -52, 26, -20, 0, 0);
        o(c[2], 3.6);
      });
    }
    for (const [a, b, r] of [
      [300, 772, 44],
      [92, 780, 34],
      [508, 778, 34],
    ]) {
      for (const [f, m] of [
        [1, '#a81e3a'],
        [0.68, '#d8405a'],
        [0.36, '#ff8a94'],
      ]) {
        x.beginPath();
        x.arc(a, b, r * f, 0, TAU);
        o(m, 4);
      }
    }
  },

  dawn: (o, x, c) => {
    for (const [a, y, w, m] of [
      [-30, 716, 200, c[3]],
      [430, 706, 210, c[3]],
      [-20, 746, 270, c[2]],
      [340, 742, 290, c[2]],
      [120, 774, 360, c[3]],
    ]) {
      x.beginPath();
      x.roundRect(a, y, w, 34, 17);
      o(m, 4);
    }
    x.beginPath();
    x.rect(-10, 794, 620, 20);
    o('#b44c70');
  },
};

/** drawing kit bound to one canvas */
const kit = (x) => {
  const k = {
    /** closed path from SVG data */
    p: (d, m, w = 5) => {
      const q = new Path2D(d);
      if (m) {
        x.fillStyle = m;
        x.fill(q);
      }
      if (w) {
        x.lineWidth = w;
        x.strokeStyle = INK;
        x.stroke(q);
      }
    },

    l: (d, m = INK, w = 5) => {
      x.lineWidth = w;
      x.strokeStyle = m;
      x.stroke(new Path2D(d));
    },

    dot: (a, b, r, m, w = 5) => {
      x.beginPath();
      x.arc(a, b, r, 0, TAU);
      x.fillStyle = m;
      x.fill();
      if (w) {
        x.lineWidth = w;
        x.strokeStyle = INK;
        x.stroke();
      }
    },

    M: (f) => {
      f(1);
      x.save();
      x.translate(W, 0);
      x.scale(-1, 1);
      f(-1);
      x.restore();
    },

    glow: (a, b, R, m, o = 1) => {
      const q = x.createRadialGradient(a, b, 2, a, b, R);
      q.addColorStop(0, '#fffbe6');
      q.addColorStop(0.3, m + 'cc');
      q.addColorStop(1, m + '00');
      x.save();
      x.globalAlpha = o;
      x.fillStyle = q;
      x.beginPath();
      x.arc(a, b, R, 0, TAU);
      x.fill();
      x.restore();
    },

    /** a feather or a lock of hair: root, direction (0 = up), length, width, bend */
    f: (a, b, r, l, w, m, bend = 0, ln = 4.5, rib) =>
      at(x, a, b, r, (q) => {
        q.beginPath();
        q.moveTo(-w * 0.3, 0);
        q.bezierCurveTo(-w * 0.75, -l * 0.4, -w * 0.5 + bend * 0.5, -l * 0.8, bend, -l);
        q.bezierCurveTo(w * 0.7 + bend * 0.5, -l * 0.7, w * 0.75, -l * 0.35, w * 0.3, 0);
        q.closePath();
        q.fillStyle = m;
        q.fill();
        if (ln) {
          q.lineWidth = ln;
          q.strokeStyle = INK;
          q.stroke();
        }
        if (rib) {
          q.lineWidth = 2.6;
          q.strokeStyle = rib;
          q.beginPath();
          q.moveTo(0, -l * 0.08);
          q.quadraticCurveTo(0, -l * 0.6, bend * 0.8, -l * 0.84);
          q.stroke();
        }
      }),

    /** a spline through [x, y, half width] points */
    sp: (P, n = 14) => {
      const o = [];
      const g = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
      for (let i = 0; i < P.length - 1; i++) {
        for (let j = 0; j < n; j++) {
          const t = j / n;
          const a = g(i - 1);
          const b = g(i);
          const c = g(i + 1);
          const d = g(i + 2);
          o.push(
            [0, 1, 2].map(
              (v) =>
                0.5 *
                (2 * b[v] +
                  (c[v] - a[v]) * t +
                  (2 * a[v] - 5 * b[v] + 4 * c[v] - d[v]) * t * t +
                  (3 * b[v] - a[v] - 3 * c[v] + d[v]) * t * t * t),
            ),
          );
        }
      }
      o.push(P[P.length - 1]);
      return o.map((q, i) => {
        const a = o[Math.max(0, i - 1)];
        const b = o[Math.min(o.length - 1, i + 1)];
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [q[0], q[1], Math.max(0.5, q[2]), -(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      });
    },

    side: (s, u, v) =>
      s
        .map(([a, b, w, nx, ny]) => [a + nx * w * u, b + ny * w * u])
        .concat(v === undefined ? [] : s.map(([a, b, w, nx, ny]) => [a + nx * w * v, b + ny * w * v]).reverse()),

    /** several shapes under one outline */
    one: (parts, m, w = 6) => {
      const go = (f) => {
        for (const q of parts) {
          x.beginPath();
          if (q.e) {
            x.ellipse(...q.e, 0, TAU);
          } else {
            const s = k.side(k.sp(q), -1, 1);
            const a = q[0];
            const b = q[q.length - 1];
            s.forEach(([u, v], i) => (i ? x.lineTo(u, v) : x.moveTo(u, v)));
            x.closePath();
            x.moveTo(a[0] + a[2], a[1]);
            x.arc(a[0], a[1], a[2], 0, TAU);
            x.moveTo(b[0] + b[2], b[1]);
            x.arc(b[0], b[1], b[2], 0, TAU);
          }
          f();
        }
      };
      x.lineWidth = w * 2;
      x.strokeStyle = INK;
      go(() => x.stroke());
      x.fillStyle = m;
      go(() => x.fill());
    },

    /** scaled body: back colour, banded belly on side u, spikes on the other */
    snake: (P, m, dk, belly, u = 1, spike, sz = 24, every = 5) => {
      const s = k.sp(P);
      if (spike) {
        for (let i = 2; i < s.length - 2; i += every) {
          const [a, b, w, nx, ny] = s[i];
          const z = Math.min(sz, w * 1.1 + 4);
          const tx = ny;
          const ty = -nx;
          poly(x, [
            [a - nx * u * w * 0.8 + tx * z * 0.6, b - ny * u * w * 0.8 + ty * z * 0.6],
            [a - nx * u * (w + z) - tx * z * 0.7, b - ny * u * (w + z) - ty * z * 0.7],
            [a - nx * u * w * 0.8 - tx * z * 0.6, b - ny * u * w * 0.8 - ty * z * 0.6],
          ]);
          x.fillStyle = spike;
          x.fill();
          x.lineWidth = 4.5;
          x.strokeStyle = INK;
          x.stroke();
        }
      }
      poly(x, k.side(s, -1, 1));
      x.lineWidth = 12;
      x.strokeStyle = INK;
      x.stroke();
      x.fillStyle = m;
      x.fill();
      poly(x, k.side(s, -u, -u * 0.45));
      x.fillStyle = dk;
      x.globalAlpha = 0.45;
      x.fill();
      x.globalAlpha = 1;
      poly(x, k.side(s, u * 0.3, u));
      x.fillStyle = belly;
      x.fill();
      x.lineWidth = 3.4;
      x.strokeStyle = INK;
      x.beginPath();
      k.side(s, u * 0.3).forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
      x.stroke();
      for (let i = 3; i < s.length - 2; i += 4) {
        const [a, b, w, nx, ny] = s[i];
        x.beginPath();
        x.moveTo(a + nx * u * w * 0.3, b + ny * u * w * 0.3);
        x.lineTo(a + nx * u * w, b + ny * u * w);
        x.stroke();
      }
      for (let i = 4; i < s.length - 3; i += 7) {
        const [a, b, w, nx, ny] = s[i];
        for (const v of [-0.15, -0.55]) {
          x.beginPath();
          x.arc(
            a + nx * u * w * v,
            b + ny * u * w * v,
            Math.max(3, w * 0.16),
            Math.atan2(nx, -ny) + 0.4,
            Math.atan2(nx, -ny) + 2.7,
          );
          x.lineWidth = 3;
          x.stroke();
        }
      }
    },

    /** a feathered wing spreading up and out to the left from its root */
    wing: (a, b, s, m) => {
      for (const [n, l, w, r0, r1, col, rib] of [
        [8, 300, 46, -1.95, -0.25, m[0], m[1]],
        [7, 205, 42, -1.85, -0.2, m[1], m[2]],
        [6, 118, 36, -1.75, -0.15, m[2], null],
      ]) {
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1);
          k.f(
            a - (1 - t) * 26 * s,
            b + (1 - t) * 34 * s,
            r0 + (r1 - r0) * t,
            l * s * (0.74 + 0.26 * Math.sin(t * Math.PI * 0.8 + 0.6)),
            w * s,
            col,
            -12 * s,
            4.5,
            rib,
          );
        }
      }
    },

    eye: (a, b, s, m, r = 0) => {
      k.glow(a, b, 26 * s, m, 0.85);
      at(
        x,
        a,
        b,
        r,
        (q) => {
          q.beginPath();
          q.moveTo(-13, 2);
          q.quadraticCurveTo(-2, -12, 13, -3);
          q.quadraticCurveTo(2, 8, -13, 2);
          q.closePath();
          q.fillStyle = '#fffdf0';
          q.fill();
          q.lineWidth = 4.5;
          q.strokeStyle = INK;
          q.stroke();
        },
        s,
        s,
      );
    },
  };
  return k;
};

const BEAST = {
  // Attack: a dragon, mouth open
  attack: (x, k, [b, bs, m, d, c, c2]) => {
    k.M((s) => {
      k.p(
        'M286 520C230 420 190 330 176 170C120 236 62 262 14 268C44 318 52 372 40 436C84 424 116 440 134 486C166 470 196 486 214 530C240 516 262 516 286 540Z',
        s > 0 ? d : d,
      );
      for (const e of [
        'M286 520C230 420 190 330 176 170',
        'M286 524C200 440 110 330 14 268',
        'M286 528C210 480 120 440 40 436',
        'M286 532C236 500 180 480 134 486',
      ]) {
        k.l(e, INK, 15);
        k.l(e, m, 7);
      }
      k.f(178, 178, -0.25, 34, 16, c2, 0);
    });
    k.snake(
      [
        [600, 640, 10],
        [548, 704, 26],
        [440, 716, 52],
        [330, 680, 70],
        [330, 560, 66],
        [402, 470, 54],
        [412, 360, 44],
        [350, 282, 38],
        [296, 268, 34],
      ],
      m,
      d,
      b,
      1,
      c,
      30,
      6,
    );
    k.one(
      [
        [
          [300, 640, 32],
          [220, 668, 26],
          [170, 720, 20],
        ],
        [
          [390, 690, 30],
          [420, 740, 24],
          [410, 790, 20],
        ],
      ],
      m,
      6,
    );
    for (const [a, y] of [
      [150, 722],
      [172, 734],
      [194, 730],
    ]) {
      k.f(a, y, Math.PI + 0.35, 30, 15, b);
    }
    at(
      x,
      286,
      258,
      0.06,
      () => {
        k.glow(-150, 62, 110, c2);
        for (const [r, l, w, cc] of [
          [-1.62, 150, 62, c],
          [-1.38, 112, 44, c],
          [-1.86, 112, 44, c],
          [-1.62, 92, 34, c2],
          [-1.62, 48, 18, '#fffbe6'],
        ]) {
          k.f(-96, 46, r, l, w, cc, 10);
        }
        k.p('M-34 26C-70 56 -110 66 -138 58C-124 86 -84 98 -40 88C-6 82 26 64 40 34Z', d);
        k.p('M-44 34C-74 54 -104 60 -130 58L-40 14Z', '#a81c2c', 4);
        k.p('M20 -36C52 -92 108 -116 172 -108C120 -88 88 -50 70 -8Z', b);
        k.p('M44 -4C92 -34 140 -36 182 -14C132 -8 98 12 70 34Z', b);
        k.p(
          'M54 30C40 -20 4 -58 -40 -52C-66 -48 -84 -34 -104 -28C-136 -24 -168 -12 -172 8C-172 24 -156 30 -136 28C-100 30 -70 24 -44 30C-20 50 20 58 54 30Z',
          m,
          6,
        );
        k.p(
          'M-40 -52C-66 -48 -84 -34 -104 -28C-130 -24 -158 -16 -168 0C-120 -8 -80 -14 -46 -26C-10 -34 20 -18 44 8C28 -30 0 -56 -40 -52Z',
          c,
          4,
        );
        for (const [a, y] of [
          [-150, 28],
          [-126, 28],
          [-100, 28],
          [-76, 26],
        ]) {
          k.p(`M${a} ${y}l7 20l7 -21Z`, '#fffdf0', 3);
        }
        for (const [a, y] of [
          [-118, 66],
          [-92, 68],
        ]) {
          k.p(`M${a} ${y}l4 -18l9 17Z`, '#fffdf0', 3);
        }
        k.dot(-150, 4, 5, INK, 0);
        k.eye(-32, -8, 1.25, c2, 0.3);
        k.l('M-62 -18C-44 -34 -20 -34 0 -20', INK, 7);
      },
      1.12,
      1.12,
    );
  },

  // Special: a phoenix, wings wide
  special: (x, k, [b, bs, m, d, c, c2]) => {
    for (const [r, l] of [
      [2.62, 250],
      [3.66, 250],
      [2.88, 300],
      [3.4, 300],
      [3.14, 330],
    ]) {
      k.f(300, 520, r, l, 46, r === 3.14 ? c : m, 0, 5, c2);
      at(x, 300, 520, r, () => {
        k.dot(0, -l * 0.8, 21, c2, 4.5);
        k.dot(0, -l * 0.8, 12, d, 3);
        k.dot(0, -l * 0.8, 5, '#fffbe6', 0);
      });
    }
    k.M(() => k.wing(258, 440, 1.0, [m, c, c2]));
    k.p(
      'M300 262C250 286 222 360 226 430C230 520 268 580 300 604C332 580 370 520 374 430C378 360 350 286 300 262Z',
      c,
      6,
    );
    for (let r = 0; r < 5; r++) {
      for (let i = 0; i < 5 - (r % 2); i++) {
        k.p(`M${238 + (r % 2) * 14 + i * 26} ${400 + r * 34}c0 26 28 26 28 0Z`, [c2, b, c2, c, m][r], 3.4);
      }
    }
    for (const [r, l, cc] of [
      [0.95, 76, c2],
      [0.6, 92, c],
      [0.22, 100, c2],
      [-0.12, 82, c],
    ]) {
      k.f(306, 214, r, l, 26, cc, 16);
    }
    k.p(
      'M352 300C366 236 340 196 298 196C262 196 240 220 240 248C222 252 200 266 192 290C214 288 236 286 250 282C254 320 270 350 300 366C330 350 346 330 352 300Z',
      b,
      6,
    );
    k.p('M240 248C222 252 200 266 192 290C214 288 236 288 252 280C250 268 246 256 240 248Z', GOLD, 5);
    k.p('M330 214C350 240 352 290 330 338C346 320 366 262 330 214Z', bs, 0);
    k.eye(276, 244, 1.1, c2, 0.15);
    for (const [a, r, cc] of [
      [258, 0.42, c2],
      [342, -0.42, c2],
      [280, 0.2, b],
      [320, -0.2, b],
      [300, 0, c2],
    ]) {
      k.f(a, 344, Math.PI + r, 70, 34, cc, 0, 4.5);
    }
  },

  // Cast: a unicorn, light in its horn
  cast: (x, k, [b, bs, m, d, c, c2]) => {
    for (const [a, y, r, l, w, cc] of [
      [420, 250, 1.35, 170, 54, m],
      [452, 320, 1.55, 180, 60, c],
      [480, 400, 1.75, 170, 60, m],
      [500, 480, 1.95, 180, 62, c],
      [510, 570, 2.15, 180, 62, m],
    ]) {
      k.f(a, y, r, l, w, cc, 44, 5, c2);
    }
    k.p('M396 214C386 178 398 148 418 128C434 158 434 192 420 220Z', bs);
    k.p(
      'M352 206C318 214 292 240 272 280C246 326 206 360 178 392C160 412 158 438 176 452C192 464 214 460 232 446C262 446 296 440 322 428C330 480 306 540 262 604C232 648 214 700 212 830L540 830C540 640 520 450 474 344C450 276 410 208 352 206Z',
      b,
      7,
    );
    k.p(
      'M322 428C330 480 306 540 262 604C232 648 214 700 212 830L300 830C300 700 340 610 372 530C388 486 384 440 370 404C356 418 340 424 322 428Z',
      bs,
      0,
    );
    k.p('M232 446C262 446 296 440 322 428C352 416 368 390 368 358C340 398 290 418 232 422Z', bs, 0);
    k.p('M178 392C160 412 158 438 176 452C190 462 206 460 220 454C206 430 196 408 178 392Z', bs, 0);
    k.p('M342 218C330 180 336 146 352 120C374 146 382 184 372 216Z', b);
    k.p('M350 204C344 180 346 162 354 146C364 164 366 186 362 206Z', c, 3);
    k.glow(196, 54, 120, c2);
    k.glow(196, 54, 60, '#ffffff');
    k.p('M270 262L190 40L306 230C296 250 284 258 270 262Z', GOLD, 6);
    for (const [a, y, e, f] of [
      [260, 234, 294, 212],
      [248, 200, 276, 182],
      [236, 168, 260, 152],
      [224, 136, 243, 124],
      [212, 104, 226, 96],
    ]) {
      k.l(`M${a} ${y}Q${(a + e) / 2 + 3} ${(y + f) / 2 + 9} ${e} ${f}`, INK, 4);
    }
    for (const [a, y, r, l, w, cc, bd] of [
      [372, 212, 2.35, 150, 50, c2, 34],
      [400, 236, 2.2, 170, 52, c, 40],
      [428, 276, 2.3, 170, 54, c2, 40],
      [450, 330, 2.4, 180, 58, c, 44],
      [470, 396, 2.45, 180, 58, c2, 44],
      [486, 470, 2.5, 190, 60, c, 44],
      [500, 550, 2.55, 190, 60, c2, 40],
      [340, 208, 3.7, 112, 40, c, -26],
      [326, 214, 3.95, 84, 32, c2, -16],
    ]) {
      k.f(a, y, r, l, w, cc, bd, 5);
    }
    k.eye(268, 326, 1.35, c, 0.55);
    k.l('M246 306C260 296 280 296 294 308', INK, 6);
    k.dot(182, 414, 6, INK, 0);
    k.l('M178 444C196 440 212 432 224 418', INK, 4.5);
    at(x, 196, 40, 0.3, (q) => {
      q.fillStyle = '#fffdf0';
      for (let i = 0; i < 8; i++) {
        at(q, 0, 0, (i * TAU) / 8, (z) => leaf(z, 0, 0, 0, i % 2 ? -22 : -50, 0.16));
      }
    });
  },

  // Dash: a jackalope in full leap
  dash: (x, k, [b, bs, m, d, c, c2]) => {
    for (const [y, a, l, w, cc] of [
      [300, 520, 190, 24, c],
      [372, 560, 150, 18, c2],
      [452, 590, 160, 24, c],
      [548, 610, 190, 18, c2],
      [610, 560, 130, 14, c],
    ]) {
      k.f(a, y, 1.5, l, w, cc, 0, 4);
    }
    at(
      x,
      300,
      400,
      0.16,
      () => {
        k.one(
          [
            [
              [-170, 72, 17],
              [-120, 60, 23],
              [-60, 30, 32],
            ],
            [
              [120, 60, 40],
              [190, 126, 24],
              [246, 130, 15],
              [282, 156, 13],
            ],
          ],
          bs,
          6,
        );
        k.one(
          [
            [
              [150, -20, 74],
              [60, -48, 70],
              [-40, -30, 60],
              [-100, -62, 46],
            ],
            { e: [150, 14, 84, 76, 0.3] },
            { e: [-150, -108, 62, 48, -0.35] },
            [
              [-70, 10, 34],
              [-150, 30, 23],
              [-216, 22, 16],
              [-238, 30, 15],
            ],
            [
              [140, 60, 46],
              [176, 134, 28],
              [232, 172, 17],
              [284, 176, 14],
            ],
          ],
          b,
          6,
        );
        k.dot(246, -34, 32, '#fffdf4', 6);
        k.p('M96 74C40 66 -20 52 -76 34C-40 64 30 92 96 88Z', bs, 0);
        k.l('M96 -30C70 10 76 60 118 90', bs, 7);
        k.f(-116, -140, 1.0, 180, 50, bs, 24, 6);
        k.f(-126, -146, 0.72, 190, 54, b, 24, 6);
        k.f(-124, -156, 0.74, 140, 26, c, 18, 0);
        const ant = (o) =>
          k.one(
            [
              [
                [-160 + o, -148, 9],
                [-172 + o, -200, 9],
                [-150 + o, -250, 8],
                [-166 + o, -304, 4],
              ],
              [
                [-170 + o, -196, 7],
                [-206 + o, -226, 6],
                [-212 + o, -262, 3],
              ],
              [
                [-152 + o, -246, 6],
                [-122 + o, -274, 5],
                [-118 + o, -300, 3],
              ],
            ],
            GOLD,
            5,
          );
        ant(-34);
        ant(12);
        k.eye(-170, -118, 1.3, c, -0.1);
        k.p('M-214 -104c-10 2 -12 12 -4 16c8 0 12 -8 10 -16Z', m, 4);
        k.l('M-206 -86C-196 -78 -186 -78 -178 -82', INK, 4);
        for (const y of [-92, -82]) k.l(`M-196 ${y}L-250 ${y + (y + 92) * 1.6 + 4}`, INK, 2.6);
      },
      0.94,
      0.94,
    );
  },

  // Lumen: a sea serpent around a drop of light
  lumen: (x, k, [b, bs, m, d, c, c2], icons) => {
    k.snake(
      [
        [610, 830, 40],
        [588, 700, 42],
        [520, 640, 40],
        [452, 690, 38],
        [440, 830, 36],
      ],
      m,
      d,
      b,
      -1,
      c,
      30,
      6,
    );
    k.p('M96 560C60 520 26 512 -4 520C14 548 16 580 4 612C40 610 74 598 100 584Z', c);
    k.snake(
      [
        [60, 830, 26],
        [54, 720, 24],
        [84, 640, 18],
        [96, 566, 8],
      ],
      m,
      d,
      b,
      1,
      c,
      18,
      6,
    );
    k.snake(
      [
        [250, 830, 58],
        [330, 716, 58],
        [420, 610, 54],
        [412, 490, 48],
        [330, 420, 44],
        [306, 330, 40],
        [366, 250, 36],
        [350, 200, 34],
      ],
      m,
      d,
      b,
      -1,
      c,
      34,
      6,
    );
    k.glow(196, 470, 170, c2);
    at(x, 196, 470, 0, (q) => {
      q.shadowColor = '#0008';
      q.shadowBlur = 10;
      q.drawImage(icons.lumen, -80, -80, 160, 160);
    });
    at(
      x,
      330,
      196,
      -0.04,
      () => {
        for (const [r, l, w] of [
          [0.75, 128, 50],
          [1.15, 138, 54],
          [1.6, 122, 50],
        ]) {
          k.f(36, 0, r, l, w, c, 10, 5, d);
        }
        k.p(
          'M56 34C48 -24 4 -62 -48 -54C-84 -48 -110 -28 -142 -14C-170 -4 -172 24 -150 34C-110 46 -70 44 -36 58C0 70 46 66 56 34Z',
          m,
          6,
        );
        k.p(
          'M-150 34C-110 46 -70 44 -36 58C0 70 46 66 56 34C30 44 0 36 -30 26C-70 14 -116 22 -160 18C-160 26 -158 30 -150 34Z',
          b,
          4.5,
        );
        k.p(
          'M-48 -54C-84 -48 -110 -28 -142 -14C-100 -20 -60 -28 -20 -26C6 -24 30 -8 46 8C32 -34 -4 -60 -48 -54Z',
          c,
          4,
        );
        k.f(-30, -46, -0.5, 80, 30, c2, 22);
        k.f(4, -40, -0.1, 90, 32, c, 26);
        k.dot(-142, 4, 5, INK, 0);
        k.eye(-50, -2, 1.3, c2, 0.15);
        for (const [a, e] of [
          [-120, 1],
          [-100, 0],
        ]) {
          k.l(`M${a} 38C${a - 30} 70 ${a - 20} 110 ${a - 60 + e * 10} 130`, INK, 9);
          k.l(`M${a} 38C${a - 30} 70 ${a - 20} 110 ${a - 60 + e * 10} 130`, c2, 4);
        }
      },
      1.1,
      1.1,
    );
  },

  // a passive gift: the nine-tailed fox
  boon: (x, k, [b, bs, m, d, c, c2], icons, id) => {
    for (const i of [-4, 4, -3, 3, -2, 2, -1, 1, 0]) {
      at(x, 300, 650, i * 0.33, () => {
        const l = 500 - Math.abs(i) * 18;
        const w = 62;
        const q = i % 2 ? m : c;
        k.p(
          `M-16 0C${-w - 6} ${-l * 0.4} ${-w - 14} ${-l * 0.74} 8 ${-l}C${w + 4} ${-l * 0.8} ${w + 8} ${-l * 0.4} 16 0Z`,
          q,
          5.5,
        );
        k.p(
          `M-46 ${-l * 0.72}C-38 ${-l * 0.86} -20 ${-l * 0.94} 8 ${-l}C36 ${-l * 0.92} 50 ${-l * 0.82} 54 ${-l * 0.7}L36 ${-l * 0.76}L20 ${-l * 0.68}L2 ${-l * 0.77}L-16 ${-l * 0.68}L-30 ${-l * 0.77}Z`,
          b,
          4.5,
        );
        k.l(`M0 ${-l * 0.16}C-8 ${-l * 0.34} -8 ${-l * 0.5} 2 ${-l * 0.62}`, d, 3.4);
      });
    }
    k.p('M300 420C236 440 204 560 196 830L404 830C396 560 364 440 300 420Z', m, 6);
    k.p(
      'M300 470C262 500 246 560 262 640L278 622L286 668L300 640L314 668L322 622L338 640C354 560 338 500 300 470Z',
      b,
      4.5,
    );
    k.M(() => {
      k.l('M262 660C258 720 256 770 256 830', INK, 5);
    });
    k.M(() => {
      k.p('M236 330C206 280 196 216 206 160C244 186 276 224 290 274Z', m, 6);
      k.p('M238 300C222 262 216 226 220 192C244 214 260 240 268 270Z', d, 0);
    });
    k.p(
      'M300 488C270 480 226 430 206 384C200 330 236 268 300 266C364 268 400 330 394 384C374 430 330 480 300 488Z',
      m,
      6,
    );
    k.M(() => k.p('M300 488C270 480 226 430 206 384C236 380 262 396 278 424C288 440 296 452 300 452Z', b, 4.5));
    k.p('M284 460C284 448 316 448 316 460C316 472 304 480 300 480C296 480 284 472 284 460Z', INK, 0);
    k.M(() => {
      k.eye(256, 370, 1.35, c2, 0.42);
      k.l('M228 344C246 338 264 346 276 360', INK, 6);
    });
    k.glow(300, 312, 40, c2, 0.8);
    at(x, 300, 312, 0, (q) => drawIcon(q, id, '#fffbe6', 0.42));
  },

  // the other passive gift: a stag carrying the star between its antlers
  omen: (x, k, [b, bs, m, d, c, c2], icons, id) => {
    k.glow(300, 170, 190, c2);
    at(x, 300, 172, 0, (q) => q.drawImage(icons[id], -72, -72, 144, 144));
    k.M(() => {
      k.one(
        [
          [
            [272, 316, 15],
            [222, 250, 14],
            [146, 226, 13],
            [98, 160, 11],
            [104, 78, 4],
          ],
          [
            [222, 250, 11],
            [214, 176, 9],
            [232, 112, 4],
          ],
          [
            [160, 230, 11],
            [152, 150, 9],
            [170, 74, 4],
          ],
          [
            [110, 176, 9],
            [62, 150, 7],
            [44, 106, 3],
          ],
          [
            [184, 236, 9],
            [128, 268, 7],
            [92, 264, 3],
          ],
        ],
        b,
        6,
      );
      for (const [a, y, r, cc] of [
        [104, 76, 0.3, c],
        [232, 110, 0.4, c],
        [170, 72, 0, c2],
        [44, 104, -0.5, c2],
        [90, 264, -1.4, c],
        [150, 190, -1.0, c2],
        [212, 200, 0.9, c],
      ]) {
        k.f(a, y, r, 36, 24, cc, 0, 4);
      }
    });
    k.p('M250 440C240 540 180 610 128 830L472 830C420 610 360 540 350 440Z', m, 6);
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 5 + r; i++) {
        const n = 5 + r;
        const X = 300 + (i - (n - 1) / 2) * 34;
        const Y = 500 + r * 46;
        k.f(X, Y, Math.PI + (i - (n - 1) / 2) * -0.09, 74, 38, [b, bs, c, m][r], 0, 4);
      }
    }
    k.M(() => {
      k.p('M250 376C212 372 160 350 130 312C176 296 232 308 262 340Z', m, 6);
      k.p('M240 360C212 356 182 342 162 322C196 318 226 324 248 342Z', bs, 0);
    });
    k.p(
      'M300 566C272 566 256 548 256 520C256 470 234 430 234 380C234 332 262 306 300 304C338 306 366 332 366 380C366 430 344 470 344 520C344 548 328 566 300 566Z',
      m,
      6,
    );
    k.p(
      'M300 566C272 566 256 548 256 520C264 504 280 498 300 498C320 498 336 504 344 520C344 548 328 566 300 566Z',
      b,
      4.5,
    );
    k.p('M300 320C284 350 284 440 290 494L310 494C316 440 316 350 300 320Z', c2, 0);
    k.p('M282 520C282 510 318 510 318 520C318 534 306 540 300 540C294 540 282 534 282 520Z', INK, 0);
    k.l('M300 538L300 552', INK, 4);
    k.M(() => k.eye(258, 412, 1.2, c2, 0.75));
  },

  // a legendary gift: the winged sun lion
  leg: (x, k, [b, bs, m, d, c, c2]) => {
    k.M(() => k.wing(210, 520, 1.02, [b, c2, '#fffdf4']));
    k.p('M300 500C200 520 170 640 160 830L440 830C430 640 400 520 300 500Z', b, 6);
    k.M(() => {
      k.l('M250 700C246 750 246 790 248 830', INK, 5);
    });
    for (let i = 0; i < 7; i++) {
      k.f(300 + (i - 3) * 30, 540, Math.PI - (i - 3) * 0.12, 130 - Math.abs(i - 3) * 14, 46, i % 2 ? c : m, 0, 5);
    }
    for (const [n, l, w, cc, o] of [
      [20, 212, 62, m, 0],
      [18, 176, 58, c, 0.17],
      [16, 140, 52, c2, 0],
    ]) {
      for (let i = 0; i < n; i++) {
        const a = o + (i / n) * TAU;
        k.f(300 + Math.sin(a) * 30, 370 - Math.cos(a) * 30, a, l - 30, w, cc, i % 2 ? 14 : -14, 5);
      }
    }
    k.M(() => {
      k.dot(222, 300, 26, b, 5.5);
      k.dot(222, 300, 13, bs, 0);
    });
    k.p(
      'M300 478C262 480 232 462 226 424C214 392 216 340 238 312C256 292 344 292 362 312C384 340 386 392 374 424C368 462 338 480 300 478Z',
      b,
      6,
    );
    k.M(() => k.p('M300 478C262 480 232 462 226 424C250 432 270 428 284 412C292 428 296 440 300 478Z', '#fffdf4', 4));
    k.p('M284 330C280 360 276 390 270 404L300 430L330 404C324 390 320 360 316 330Z', bs, 0);
    k.p('M272 404C284 396 316 396 328 404C324 424 308 430 300 432C292 430 276 424 272 404Z', d, 4);
    k.l('M300 432L300 446M300 446C290 460 272 460 262 450M300 446C310 460 328 460 338 450', INK, 5);
    k.M(() => {
      k.eye(256, 370, 1.25, c2, 0.3);
      k.l('M234 350C246 338 266 340 278 352', INK, 6.5);
    });
    k.p('M236 306L222 226L262 262L300 196L338 262L378 226L364 306C340 296 260 296 236 306Z', GOLD, 6);
    for (const [a, y, r, cc] of [
      [300, 272, 12, c],
      [262, 280, 8, '#fffbe6'],
      [338, 280, 8, '#fffbe6'],
      [300, 194, 9, c2],
      [222, 224, 8, c2],
      [378, 224, 8, c2],
    ]) {
      k.dot(a, y, r, cc, 4);
    }
  },
};

const SIZE = { cast: 0.85, omen: 0.86, dash: 0.9, attack: 0.94 };

export function paint(id, pose, icons) {
  const c4 = SKY[id];
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 960;
  const t = window.PLATES && new Tracing(720, 960, 1.35);
  const x = t ? t.x : c.getContext('2d');
  const r = rng(id.length * 91 + pose.length * 13 + id.charCodeAt(0) * 7);
  x.scale(1.2, 1.2);
  x.lineJoin = x.lineCap = 'round';
  const o = (m, w = 4) => {
    x.fillStyle = m;
    x.fill();
    if (w) {
      x.strokeStyle = INK;
      x.lineWidth = w;
      x.stroke();
    }
  };
  const cy = 336;
  let g = x.createRadialGradient(300, cy, 40, 300, cy, 540);
  g.addColorStop(0, c4[2]);
  g.addColorStop(0.5, c4[1]);
  g.addColorStop(1, c4[0]);
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  x.save();
  x.globalAlpha = 0.24;
  for (let i = 0; i < 32; i++) {
    at(x, 300, cy, (i / 32) * TAU, (q) => {
      q.fillStyle = i % 2 ? c4[3] : c4[0];
      poly(q, [
        [-6, -120],
        [i % 2 ? -30 : -18, -720],
        [i % 2 ? 30 : 18, -720],
        [6, -120],
      ]);
      q.fill();
    });
  }
  x.restore();
  for (let i = 0; i < 18; i++) {
    x.fillStyle = c4[3];
    const a = r() * W;
    const b = 80 + r() * 400;
    at(x, a, b, 0, (q) => {
      for (let j = 0; j < 4; j++) {
        at(q, 0, 0, (j * TAU) / 4, (z) => leaf(z, 0, 2, 0, i % 3 ? -10 : -18, 0.26));
      }
    });
  }
  x.save();
  x.translate(0, 220);
  x.scale(2.5, 2.5);
  MOTIF[id](x, (m, w = 1.8) => o(m, w), c4);
  x.restore();
  // the full moon it stands before, in a gold clock of rays
  for (let i = 0; i < 24; i++) {
    at(x, 300, cy, (i / 24) * TAU, (q) => {
      poly(q, [
        [-11, -214],
        [0, i % 2 ? -236 : -262],
        [11, -214],
      ]);
      q.fillStyle = i % 2 ? GOLD : '#fff0bc';
      q.fill();
      q.lineWidth = 3.6;
      q.strokeStyle = INK;
      q.stroke();
    });
  }
  x.beginPath();
  x.arc(300, cy, 214, 0, TAU);
  o(GOLD, 5);
  x.beginPath();
  x.arc(300, cy, 200, 0, TAU);
  g = x.createRadialGradient(260, cy - 50, 20, 300, cy, 210);
  g.addColorStop(0, c4[3]);
  g.addColorStop(0.55, c4[2]);
  g.addColorStop(1, c4[1]);
  o(g, 4);
  // the frame's arch hides the top corners: horns and antlers stay below it
  const q = SIZE[pose] || 0.95;
  x.save();
  x.translate(300, 830);
  x.scale(q, q);
  x.translate(-300, -830);
  BEAST[pose](x, kit(x), COAT[id], icons, id);
  x.restore();
  FRONT[id](o, x, c4);
  if (t) return t.out();
  const d = document.createElement('canvas');
  d.width = 324;
  d.height = 432;
  const y = d.getContext('2d');
  y.imageSmoothingQuality = 'high';
  y.drawImage(c, 0, 0, 324, 432);
  return d.toDataURL('image/webp', 0.74);
}

export async function bake(only) {
  const icons = {};
  const stars = Object.keys(COAT);
  await Promise.all(
    ['lumen', ...stars].map(async (k) => {
      const m = new Image();
      m.src = `/src/assets/${window.PLATES ? 'print/' : ''}icons/${k}.webp`; // the woodcut pack sets its own icons in
      await m.decode();
      icons[k] = m;
    }),
  );
  const o = {};
  for (const id of stars) {
    for (const p of POSES) {
      if (!only || only.includes(id) || only.includes(p) || only.includes(`${id}-${p}`)) {
        o[`${id}-${p}`] = paint(id, p, icons);
      }
    }
  }
  return o;
}
