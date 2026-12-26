// The human figure in the middle of the Orrery: one flat shape in one colour, with its arms and legs in two places at once.
// It stands in a field of 100 by 100 with the navel in the middle.

const at = (v) => v.toFixed(2);

/** a smooth closed line through these points */
const round = (l) => {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(l.at(-1), l[0]);
  return `M${start.map(at).join(' ')}${l.map((p, i) => `Q${[...p, ...mid(p, l[(i + 1) % l.length])].map(at).join(' ')}`).join('')}Z`;
};

/** l: [x, y, half its width there] from the body outwards; it is turned by deg around its first point */
const limb = (l, deg = 0) => {
  const a = (deg / 180) * Math.PI;
  const [ox, oy] = l[0];
  const turned = l.map(([x, y, w]) => [
    ox + (x - ox) * Math.cos(a) - (y - oy) * Math.sin(a),
    oy + (x - ox) * Math.sin(a) + (y - oy) * Math.cos(a),
    w,
  ]);
  const sides = turned.map(([x, y, w], i) => {
    const p = turned[Math.max(i - 1, 0)];
    const n = turned[Math.min(i + 1, turned.length - 1)];
    const long = Math.hypot(n[0] - p[0], n[1] - p[1]);
    const nx = (-(n[1] - p[1]) / long) * w;
    const ny = ((n[0] - p[0]) / long) * w;
    return [
      [x + nx, y + ny],
      [x - nx, y - ny],
    ];
  });
  return round([...sides.map((s) => s[0]), ...sides.map((s) => s[1]).reverse()]);
};

const ARM = [
  [5, 31, 3],
  [9, 30.6, 3.3],
  [14, 30.4, 2.7],
  [18, 30.4, 2.3],
  [21.5, 30.3, 1.8],
  [25, 30.1, 2.1],
  [29, 30, 1.6],
  [32.4, 29.9, 1.05],
  [34.4, 29.9, 1.7],
  [36, 29.9, 1.3],
  [38, 29.9, 0.5],
];
const LEG = [
  [3.4, 50, 4],
  [4.3, 56, 4.4],
  [4.2, 62, 3.6],
  [3.8, 68, 2.5],
  [3.8, 71, 2.4],
  [4.2, 76, 2.8],
  [3.9, 81, 1.9],
  [3.6, 86, 1.25],
  [3.9, 88.5, 1.5],
  [5.8, 90.2, 1.2],
  [8, 90.6, 0.5],
];
/** the right half of the trunk, from the neck to between the legs */
const TRUNK = [
  [0, 23.5],
  [2.1, 23.5],
  [2.1, 26.8],
  [4.6, 28],
  [9, 28.6],
  [9.4, 33],
  [8.2, 38],
  [6.7, 43],
  [6.3, 46.5],
  [7.6, 51],
  [7.6, 55],
  [3.6, 57],
  [0, 55.8],
];
const HEAD = [
  [0, 13.8],
  [3.2, 14.2],
  [4.9, 17],
  [4.5, 20.6],
  [3.2, 23.4],
  [1.8, 24.9],
  [0, 25],
];

const half = (l) => round([...l, ...l.toReversed().map(([x, y]) => [-x, y])]);
const both = (d) => `<path d="${d}"/><path transform="scale(-1 1)" d="${d}"/>`;

export const FIGURE = `<g class="figure" transform="translate(50 0)"><path d="${half(HEAD)}"/><path d="${half(TRUNK)}"/>${both(limb(ARM))}${both(limb(ARM, -23))}${both(limb(LEG))}${both(limb(LEG, -27))}</g>`;
