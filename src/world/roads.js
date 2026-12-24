// Two Roads: a chamber for two heroes or more. From the entrance a high road and a low road lead round a chasm to one
// court, with a bridge between them half way. Each road has a lamp at its corner and is shut off from the court until
// both lamps burn (game/run/two-roads.js). Seen from the camera the entrance is at the bottom and the court at the top.

const OUT = 16; // half the width of the whole square
const IN = 8.6; // and of the chasm inside it
const MID = (OUT + IN) / 2; // the middle of a road
const HIGH = 2.6;
const BRIDGE = 2.3; // half its width

/** @param {object} p the plan in mapgen.js */
export function twoRoads(p) {
  // the high road leads away to the right or to the left
  if (p.has(0.5)) p.m = [0, 1, 1, 0];
  p.floor(0, 0, OUT, OUT, 1).floor(12, 12, 7, 7).floor(-14, -14, 10.5, 10.5);
  const half = (IN - BRIDGE) / 2;
  for (const s of [-1, 1]) p.hole(0, s * (BRIDGE + half), IN, half, 1);
  // up from the bridge, round the corner, and down into the court
  p.slab(
    0.8,
    -OUT - 4,
    OUT + 4,
    -8,
    HIGH,
    [
      ['z+', MID],
      ['x-', -MID],
    ],
    0,
    4.8,
  );
  // the high road is open to every shot, the low one is full of corners
  p.wall(8.4, -MID - 1, p.R(2.2, 2.8), true);
  p.wall(2, MID + p.R(-1.4, 1.4), p.R(2.4, 3.2), true)
    .pillar(-4.5, MID + p.R(-1.5, 1.5))
    .wall(-MID + p.R(-1.2, 1.2), 6, p.R(2.4, 3.2))
    .wall(-19, -10, p.R(2.4, 3.2), true)
    .wall(-10, -19, p.R(2.4, 3.2));
  p.center(-14, -14);

  const area = (x0, z0, x1, z1) => p.box(x0, z0, x1, z1);
  const gate = (x, z, hx, hz) => {
    const [X, Z] = p.t(x, z);
    const [a, b] = p.t2(hx, hz);
    return { x: X, z: Z, hx: a, hz: b };
  };
  const at = (x, z) => {
    const [X, Z] = p.t(x, z);
    return { x: X, z: Z };
  };
  p.roads = [
    {
      name: 'high',
      areas: [area(IN, -OUT - 4, OUT + 4, -3.2), area(2.4, -OUT - 4, IN, -8)],
      lamp: at(13.4, -13.4),
      gate: gate(1.6, -MID - 0.4, 0.4, 4.6),
    },
    {
      name: 'low',
      areas: [area(-OUT - 4, -3.2, -IN, OUT + 4), area(-IN, IN, -2.4, OUT + 4)],
      lamp: at(-13.4, 13.4),
      gate: gate(-MID - 0.4, -4, 4.6, 0.4),
    },
  ];
  p.court = area(-26, -26, -4.8, -4.8);
  // nothing may stand on the bridge, round the lamps or in the gates
  for (const x of [-6, -2, 2, 6]) p.kept.push([...p.t(x, 0), BRIDGE]);
  for (const { lamp, gate: g } of p.roads) p.kept.push([lamp.x, lamp.z, 2.4], [g.x, g.z, 2]);
}
