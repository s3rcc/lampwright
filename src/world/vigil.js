// The ground of a Vigil: one lamp in the middle of an open square, and the dark all round it. Left and right lie two
// terraces the light never reaches, for those who like to shoot from above. It is built again from the same seed for
// every watch of a night (game/run/vigil.js).

const OUT = 15; // half the width of the square
const HIGH = 1.4;
const KEPT = 4.2; // metres round the lamp in which nothing stands in the way

/** @param {object} p the plan in mapgen.js */
export function lampGround(p) {
  p.floor(0, 0, OUT, OUT, 1).floor(-6, -6, 10.5, 10.5);
  for (const s of [-1, 1]) {
    const [near, far] = [8.6, OUT + 3];
    p.slab(s > 0 ? near : -far, s > 0 ? -far : near, s > 0 ? far : -near, s > 0 ? -near : far, HIGH, [
      s > 0 ? ['z+', 11.6] : ['x+', 11.6],
    ]);
    // cover at the edge of a full light, so that nobody has to stand in the open for long
    p.pillar(s * p.R(6.4, 7.4), s * p.R(5, 6.6), p.R(0.9, 1.1));
    p.wall(s * p.R(7.6, 9), s * p.R(-2.5, 1), p.R(2.4, 3.2), true);
    p.wall(s * p.R(-2.5, 1), s * p.R(8.4, 9.8), p.R(2.4, 3.2));
  }
  p.kept.push([0, 0, KEPT]);
  p.spots = {
    lamp: [0, 0],
    // in a row between the entrance and the lamp
    gifts: [-1, 0, 1].map((i) => [2.3 + i * 2, 2.3 - i * 2]),
  };
}
