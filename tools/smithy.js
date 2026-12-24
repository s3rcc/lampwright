// The smithy in which a hero learns a Technique (src/ui/screens/growth.js), drawn like the scenes on the cards: flat colour and ink.
// 700 x 410. The page lays three cards over the hearth, the title on the hood and the weapon on the anvil, so these places are fixed:
// the hood ends at 15 %, the hearthstone begins at 78 % and the face of the anvil is at 83.4 % (src/ui/growth.css).
const TAU = Math.PI * 2;
const INK = '#14060a';
const C = {
  wall: '#7f1a1b',
  stone: '#76727a',
  pale: '#b3a68f',
  red: '#b32d1c',
  orange: '#d9651f',
  gold: '#dc9a2e',
  straw: '#f0c65c',
  paper: '#f2e2b8',
  wood: '#96592b',
  tan: '#cf9f62',
  water: '#2d629c',
};

export const SMITHY = [700, 410];

/** x: the sheet; at, H2: turning and the dice of the forge */
export function smithy(x, at, H2) {
  const [W, H] = SMITHY;
  const o = (m, w = 2) => {
    x.fillStyle = m;
    x.fill();
    x.strokeStyle = INK;
    x.lineWidth = w;
    x.lineJoin = 'round';
    x.stroke();
  };
  const shape = (l, m, w) => {
    x.beginPath();
    l.forEach((q, i) => (i ? (q.length > 2 ? x.quadraticCurveTo(...q) : x.lineTo(...q)) : x.moveTo(...q)));
    x.closePath();
    o(m, w);
  };
  const box = (a, b, w, h, m, l) => {
    x.beginPath();
    x.rect(a, b, w, h);
    o(m, l);
  };
  const round = (a, b, r, m, l, ry = r) => {
    x.beginPath();
    x.ellipse(a, b, r, ry, 0, 0, TAU);
    o(m, l);
  };
  const line = (l, w = 1.6, m = INK) => {
    x.beginPath();
    l.forEach((q, i) => (i ? (q.length > 2 ? x.quadraticCurveTo(...q) : x.lineTo(...q)) : x.moveTo(...q)));
    x.strokeStyle = m;
    x.lineWidth = w;
    x.lineCap = x.lineJoin = 'round';
    x.stroke();
  };
  const spark = (a, b, s) =>
    at(x, a, b, 0.2, () => {
      x.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? s * 0.4 : s * 1.6;
        x.lineTo(Math.cos((i * TAU) / 8) * r, Math.sin((i * TAU) / 8) * r);
      }
      x.closePath();
      o(C.paper, 1);
    });
  const flame = (a, b, sx, sy, m, w) =>
    at(
      x,
      a,
      b,
      0,
      () => {
        x.beginPath();
        x.moveTo(0, -34);
        x.bezierCurveTo(4, -16, 17, -8, 14, 8);
        x.bezierCurveTo(13, 18, -13, 18, -14, 8);
        x.bezierCurveTo(-16, -4, -5, -8, -5, -18);
        x.bezierCurveTo(-2, -14, 2, -24, 0, -34);
        o(m, w / Math.min(Math.abs(sx), sy));
      },
      sx,
      sy,
    );
  const chain = (a, b, n) => {
    for (let i = 0; i < n; i++) {
      x.beginPath();
      x.ellipse(a, b + i * 11.5, i % 2 ? 2.4 : 4.8, 7.6, 0, 0, TAU);
      if (!(i % 2)) x.ellipse(a, b + i * 11.5, 2, 4.4, 0, 0, TAU, true);
      o(C.pale, 1.3);
    }
  };

  // ---- the wall, lit by the fire
  const g = x.createRadialGradient(350, 240, 60, 350, 240, 440);
  g.addColorStop(0, '#b8401c');
  g.addColorStop(0.55, '#64120f');
  g.addColorStop(1, '#2c0c0e');
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  // ---- the floor: broad flags that run towards the hearth
  shape(
    [
      [-5, 330],
      [705, 330],
      [705, 415],
      [-5, 415],
    ],
    C.wood,
    2.4,
  );
  line(
    [
      [-5, 362],
      [705, 362],
    ],
    1.8,
  );
  for (let i = -5; i <= 5; i++) {
    line(
      [
        [350 + i * 70, 331],
        [350 + i * 80, 361],
      ],
      1.6,
    );
    line(
      [
        [350 + (i + 0.5) * 84, 363],
        [350 + (i + 0.5) * 108, 412],
      ],
      1.8,
    );
  }

  // ---- the hearth
  const mouth = () => {
    x.beginPath();
    x.moveTo(118, 324);
    x.lineTo(118, 190);
    x.bezierCurveTo(118, 118, 220, 98, 350, 98);
    x.bezierCurveTo(480, 98, 582, 118, 582, 190);
    x.lineTo(582, 324);
    x.closePath();
  };
  // its stones: one arc of broad wedges, a keystone in the middle
  const inner = [];
  const curve = (p, n) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      inner.push(
        [0, 1].map((k) => u ** 3 * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t ** 3 * p[3][k]),
      );
    }
  };
  curve(
    [
      [118, 324],
      [118, 290],
      [118, 230],
      [118, 190],
    ],
    40,
  );
  curve(
    [
      [118, 190],
      [118, 118],
      [220, 98],
      [350, 98],
    ],
    90,
  );
  curve(
    [
      [350, 98],
      [480, 98],
      [582, 118],
      [582, 190],
    ],
    90,
  );
  curve(
    [
      [582, 190],
      [582, 230],
      [582, 290],
      [582, 324],
    ],
    40,
  );
  const way = [0];
  for (let i = 1; i < inner.length; i++)
    way.push(way[i - 1] + Math.hypot(inner[i][0] - inner[i - 1][0], inner[i][1] - inner[i - 1][1]));
  const spot = (d, out) => {
    const i = Math.max(
      1,
      Math.min(
        inner.length - 2,
        way.findIndex((v) => v >= d),
      ),
    );
    const [a, b] = [inner[i - 1], inner[i + 1]];
    const m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [inner[i][0] + ((b[1] - a[1]) / m) * out, inner[i][1] - ((b[0] - a[0]) / m) * out];
  };
  const N = 21;
  const all = way.at(-1);
  for (let i = 0; i < N; i++) {
    const [a, b] = [(i / N) * all, ((i + 1) / N) * all];
    const key = i === (N - 1) / 2;
    const t = key ? 34 : 25 + H2(i, 2, 5) * 5;
    shape(
      [spot(a, 0), spot((a + b) / 2, 0), spot(b, 0), spot(b, t), spot((a + b) / 2, t + 1.5), spot(a, t)],
      key ? C.pale : C.stone,
      2.2,
    );
  }
  mouth();
  o(INK, 3);
  x.save();
  mouth();
  x.clip();
  // three rows, no two flames alike: tall ones between low ones, some leaning the other way
  const row = (n, from, step, y, sx, sy, more, m, w, seed) => {
    for (let i = 0; i < n; i++) {
      const tall = i % 2 ? 1 : 0.35;
      const k = H2(i, 3, seed) > 0.45 ? 1 : -1;
      flame(
        from + i * step + (H2(i, 1, seed) - 0.5) * 16,
        y,
        k * sx * (0.85 + H2(i, 6, seed) * 0.35),
        sy + more * tall * (0.6 + 0.4 * H2(i, 4, seed)),
        m,
        w,
      );
    }
  };
  row(9, 126, 56, 268, 2.7, 2.7, 2.1, C.red, 2.2, 3);
  row(11, 106, 49, 288, 2, 2.2, 1.7, C.orange, 2.2, 9);
  row(11, 112, 47.6, 298, 1.2, 1.2, 1.1, C.straw, 1.8, 6);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 17; i++) {
      x.beginPath();
      x.arc(112 + i * 30 + r * 15, 318 + r * 14, 15 + H2(i, r, 8) * 5, Math.PI, TAU);
      x.closePath();
      o([C.red, C.wall, C.orange][Math.floor(H2(i, r, 4) * 3)], 2);
    }
  }
  x.restore();
  // the hearthstone
  shape(
    [
      [84, 320],
      [616, 320],
      [628, 338],
      [72, 338],
    ],
    C.pale,
    2.4,
  );
  for (const a of [176, 268, 352, 440, 530])
    line(
      [
        [a, 321],
        [a + (a - 350) * 0.03, 337],
      ],
      1.6,
    );

  // ---- the hood: the title stands on it, so it is plain black
  shape(
    [
      [214, -5],
      [486, -5],
      [536, 58],
      [164, 58],
    ],
    INK,
    2,
  );
  line(
    [
      [222, 2],
      [176, 53],
    ],
    2,
    C.stone,
  );
  line(
    [
      [478, 2],
      [524, 53],
    ],
    1.2,
    C.stone,
  );
  shape(
    [
      [150, 57],
      [550, 57],
      [558, 72],
      [142, 72],
    ],
    C.gold,
    2.4,
  );
  for (let i = 0; i < 13; i++) round(164 + i * 31, 64.6, 2.7, C.paper, 1.2);

  // ---- left: tools on a rail, and the tub in which hot iron is quenched
  box(6, 92, 78, 6, C.stone, 1.8);
  for (const a of [20, 45, 70])
    line(
      [
        [a, 98],
        [a, 107],
      ],
      2.4,
    );
  // tongs
  for (const k of [-1, 1])
    at(
      x,
      20,
      112,
      0,
      () =>
        shape(
          [
            [-1, 0],
            [4, 26, 1.5, 48],
            [6, 60, 1, 69],
            [-2, 67],
            [2, 58, -3, 48],
            [-1, 26, -5, 0],
          ],
          C.pale,
          1.5,
        ),
      k,
      1,
    );
  round(20, 158, 3, C.gold, 1.3);
  // a hammer, head up
  box(42.6, 117, 5, 60, C.tan, 1.6);
  shape(
    [
      [33, 107],
      [55, 107],
      [58, 113],
      [55, 120],
      [33, 120],
    ],
    C.stone,
    1.8,
  );
  // a horseshoe
  x.beginPath();
  x.arc(70, 121, 12, Math.PI * 0.72, Math.PI * 2.28);
  x.arc(70, 121, 6.6, Math.PI * 2.24, Math.PI * 0.76, true);
  x.closePath();
  o(C.pale, 1.6);
  // a blade in the tub
  at(x, 52, 268, 0.2, () => {
    box(-5, -24, 10, 40, C.pale, 1.8);
    line(
      [
        [0, -22],
        [0, 14],
      ],
      1.2,
    );
    box(-14, -31, 28, 7, C.gold, 1.8);
    box(-3, -52, 6, 21, C.wood, 1.6);
    round(0, -55, 5, C.red, 1.6);
  });
  shape(
    [
      [4, 278],
      [84, 278],
      [90, 322, 80, 372],
      [44, 380, 8, 372],
      [-2, 322, 4, 278],
    ],
    C.tan,
    2.4,
  );
  for (const [a, b] of [
    [22, 25],
    [44, 44],
    [64, 62],
  ])
    line(
      [
        [a, 284],
        [a - 2, 326, b, 373],
      ],
      1.6,
    );
  shape(
    [
      [1, 298],
      [44, 307, 87, 298],
      [88, 308],
      [44, 317, 0, 308],
    ],
    C.stone,
    1.8,
  );
  shape(
    [
      [2, 344],
      [44, 353, 86, 344],
      [85, 354],
      [44, 363, 3, 354],
    ],
    C.stone,
    1.8,
  );
  round(44, 278, 40, C.wood, 2.2, 9);
  round(44, 279, 34, C.water, 1.6, 6.4);
  line(
    [
      [24, 279],
      [34, 276, 44, 279],
      [54, 282, 64, 278],
    ],
    1.4,
    C.paper,
  );

  // ---- right: a lantern on a chain, and the bellows with its nose in the fire
  chain(656, -2, 7);
  shape(
    [
      [640, 88],
      [656, 74],
      [672, 88],
    ],
    C.gold,
    2,
  );
  box(642, 88, 28, 38, C.straw, 2);
  flame(656, 113, 0.62, 0.72, C.orange, 1.3);
  for (const a of [650.5, 661.5])
    line(
      [
        [a, 88],
        [a, 126],
      ],
      1.4,
    );
  shape(
    [
      [637, 126],
      [675, 126],
      [670, 134],
      [642, 134],
    ],
    C.gold,
    2,
  );
  chain(688, -8, 5);
  // its frame
  shape(
    [
      [622, 330],
      [632, 330],
      [628, 376],
      [617, 376],
    ],
    C.wood,
    2,
  );
  shape(
    [
      [680, 330],
      [690, 330],
      [696, 376],
      [685, 376],
    ],
    C.wood,
    2,
  );
  box(612, 322, 92, 11, C.tan, 2);
  // leather in folds between two boards
  shape(
    [
      [606, 300],
      [640, 246, 706, 238],
      [706, 318],
      [640, 318, 606, 306],
    ],
    C.red,
    2.2,
  );
  for (const q of [0.25, 0.5, 0.75])
    line(
      [
        [610, 302],
        [645, 252 + q * 62, 706, 240 + q * 74],
      ],
      1.7,
    );
  shape(
    [
      [604, 298],
      [636, 238, 706, 226],
      [706, 240],
      [642, 250, 608, 303],
    ],
    C.tan,
    2.2,
  );
  shape(
    [
      [604, 306],
      [640, 316, 706, 312],
      [706, 324],
      [640, 326, 603, 312],
    ],
    C.tan,
    2.2,
  );
  shape(
    [
      [566, 299],
      [604, 296],
      [612, 305],
      [604, 313],
      [566, 307],
    ],
    C.gold,
    2,
  );

  // ---- the anvil on its stump
  shape(
    [
      [284, 384],
      [416, 384],
      [424, 415],
      [276, 415],
    ],
    C.tan,
    2.4,
  );
  for (const a of [300, 322, 346, 372, 396])
    line(
      [
        [a, 389],
        [a + (a - 350) * 0.06, 412],
      ],
      1.5,
    );
  shape(
    [
      [279, 394],
      [421, 394],
      [423, 402],
      [277, 402],
    ],
    C.gold,
    1.8,
  );
  shape(
    [
      [222, 342],
      [492, 342],
      [492, 356],
      [468, 362, 418, 364],
      [400, 368, 400, 374],
      [404, 380, 424, 384],
      [424, 390],
      [276, 390],
      [276, 384],
      [296, 380, 300, 374],
      [300, 368, 280, 364],
      [226, 362, 186, 346],
      [202, 342, 222, 342],
    ],
    C.stone,
    2.6,
  );
  box(224, 338, 268, 7, C.pale, 2.2);

  for (const [a, b, s] of [
    [98, 236, 3.4],
    [66, 214, 2.4],
    [604, 186, 3.2],
    [626, 210, 2.2],
    [100, 150, 2],
    [606, 142, 2.4],
    [28, 236, 2],
    [684, 196, 2.4],
    [148, 360, 2.8],
    [556, 366, 2.8],
    [518, 352, 2],
  ])
    spark(a, b, s * 1.35);
}
