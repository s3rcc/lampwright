import { tr } from '../lang/index.js';
// Inside the Ninefold Spire: the gatehall, three landings between fights, and what surrounds the three boss halls.
// A landing always climbs: you come in low at the front, the gifts are on the way, and the door to the next
// floor is at the top.
const H = Math.PI / 2;
const L = { low: true };

/** half the landings are mirrored across the way you walk, so the same room does not turn up twice in a row */
const flip = (p) => {
  p.m = p.has(0.5) ? [0, 1, 1, 0] : [1, 0, 0, 1];
  p.bare = true;
  p.zone(-40, -40, 40, 40, [0.9, 0.78, 0.8], 0.55);
};

const door = (p, x, z, nx, nz) => {
  p.doorAt = [...p.t(x, z), ...p.t(nx, nz)];
  return p;
};

/** tall wall along a back edge; the camera never looks through these */
const back = (p, x0, z0, x1, z1, yaw) => p.row(['twall', 'twin', 'twall'], x0, z0, x1, z1, yaw);
const rail = (p, x0, z0, x1, z1, yaw) => p.row('tpar', x0, z0, x1, z1, yaw, L);

const piers = (p, l) => {
  for (const [x, z] of l) p.deco('tpier', x, z).solid(x, z, 0.85);
};

const bowls = (p, l) => {
  for (const [x, z] of l) {
    p.deco('firebowl', x, z).solid(x, z, 0.5);
    p.lampsAt.push([...p.t(x, z), 3.4]);
  }
};

const bits = (p, n, l) => {
  for (const [x, z, a = 0, s = 1] of l) p.deco(n, x, z, { yaw: a, s });
};

/** saint: only where there is room for the One-Armed Saint and its keeper */
const spots = (p, gifts, well, who, saint) => {
  p.spots = {
    gifts: gifts.map((q) => p.t(...q)),
    well: p.t(...well),
    who: [...p.t(...who), p.m[0] ? 0.9 : H - 0.9],
    saint: saint && p.t(...saint),
  };
};

const drift = (p) => {
  for (let i = 0; i < 9; i++) {
    const a = p.R(0, 6.28);
    const d = p.R(17, 27);
    p.deco('floatrock', Math.sin(a) * d, Math.cos(a) * d, {
      at: p.R(-6, Math.sin(a) + Math.cos(a) < 0 ? 5 : -3),
      s: p.R(1, 2.2),
      yaw: a * 3,
    });
  }
};

export const LANDINGS = {
  /** the way in: a nave between eight stone watchers, with the choir raised at the far end */
  gatehall(p) {
    flip(p);
    p.floor(0, 0, 14, 7.6, 1).floor(9, 0, 7, 9, 1);
    p.slab(-20, -14, -6.4, 14, 1.4, [['x+', 0]], 0, 4.8);
    door(p, -13.4, 0, -1, 0);
    back(p, -13.7, -7.2, -13.7, 7.2, H);
    back(p, -13.4, -7.3, 2, -7.3, 0);
    for (let i = 0; i < 3; i++) {
      p.deco('tgarg', -1.2 + i * 4.6, -5.8, { yaw: 0.3 }).solid(-1.2 + i * 4.6, -5.8, 0.7);
      p.deco('tgarg', 0.4 + i * 4.6, 6.4, { yaw: Math.PI - 0.4, s: 0.7 }).solid(0.4 + i * 4.6, 6.4, 0.5, undefined, L);
    }
    piers(p, [
      [-7.6, -5.9],
      [3.9, -6.2],
    ]);
    bowls(p, [
      [-7.2, 3.6],
      [-7.2, -3.6],
      [12.6, -7.2],
    ]);
    rail(p, -12.8, 7.2, -7.2, 7.2, 0);
    p.deco('track', -10.4, -6.6, { s: 1.0 })
      .solid(-10.4, -6.5, 1.2, 0.4)
      .deco('tchains', 1.2, -6.4)
      .deco('tchains', 11.0, -7.6);
    bits(p, 'skulls', [
      [13.8, 6.6, 1],
      [-12.6, 5.9, 2, 1.2],
      [6, -6.4, 0.4],
    ]);
    bits(p, 'candles', [
      [-8.4, -6.4],
      [8.8, -7.4],
      [-12.4, -4.2],
    ]);
    for (const x of [-9, 5]) p.deco('lavafall', x, 7.7);
    spots(
      p,
      [
        [-0.8, -2.8],
        [2.6, 0],
        [-0.8, 2.8],
      ],
      [9.4, 4.6],
      [6.2, -4.2],
    );
    drift(p);
  },

  /** a hall with a gallery over it and a lava cut through the floor */
  loft(p) {
    flip(p);
    p.floor(0, 0, 11.4, 10.4, 1);
    p.slab(-18, -18, 18, -3.2, 1.4, [
      ['z+', -5.6],
      ['z+', 8.8],
    ]);
    p.slab(-18, -18, -3.2, -3.2, 2.6, [['x+', -7.2]], 1.4);
    door(p, -7.6, -10.0, 0, -1);
    p.hole(3.2, 3.6, 4.0, 1.5, 1);
    back(p, -11.2, -10.2, 11.0, -10.2, 0);
    back(p, -11.2, -9.8, -11.2, 3.4, H);
    rail(p, -10.8, -3.6, -7.6, -3.6, 0);
    rail(p, -3.6, -3.4, 6.8, -3.4, 0);
    piers(p, [
      [-3.9, -9.3],
      [3.2, -9.3],
      [10.2, -9.3],
    ]);
    bowls(p, [
      [-10.2, -9.2],
      [-3.7, -4.1],
      [-10.0, 9.2],
      [10.4, 9.4],
    ]);
    p.deco('track', -10.3, 0.6, { yaw: H })
      .solid(-10.3, 0.6, 0.4, 1.2)
      .deco('tgarg', -10.0, 6.6, { yaw: H - 0.3 })
      .solid(-10.0, 6.6, 0.7)
      .deco('tchains', 6.6, -9.5)
      .deco('cage', 7.8, 8.8, { yaw: 2.6 })
      .solid(7.8, 8.8, 0.4);
    bits(p, 'skulls', [
      [-1.6, 9.4, 1],
      [9.6, -4.4, 2],
      [-9.7, 3.6, 0.4],
    ]);
    bits(p, 'candles', [
      [-0.4, -9.4],
      [0.4, -9.6],
      [-9.4, -9.4],
    ]);
    for (const x of [-4, 3]) p.deco('lavafall', x, 10.5);
    spots(
      p,
      [
        [0.6, -6.6],
        [3.8, -6.6],
        [7.0, -6.6],
      ],
      [-6.6, 5.6],
      [-2.6, 1.0],
      [-2.6, 6.2],
    );
    drift(p);
  },

  /** three broken platforms and the bridges between them */
  stair(p) {
    flip(p);
    p.floor(8.6, 8.4, 5.6, 5.4, 1)
      .floor(-5.0, 8.0, 5.8, 5.2, 1)
      .floor(2.4, 8.4, 4, 2.2, 1)
      .floor(-5.4, -6.0, 6.6, 6.0, 1)
      .floor(-5, 1.6, 2.6, 4, 1)
      .floor(8.6, -6.4, 5.2, 4.6, 1)
      .floor(2, -6.4, 4, 2.2, 1);
    p.slab(-18, 0.8, 0.8, 20, 1.4, [['x+', 8.8]]);
    p.slab(-18, -18, 1.6, 0, 2.6, [['z+', -4.8]], 1.4);
    p.slab(3.2, -18, 20, 0, 1.4);
    p.terr.push({ x0: -18, z0: 0, x1: 0.8, z1: 0.8, h: 1.4 });
    p.stairs.push({ ...p.box(1.6, -8, 4.0, -4.8), h0: 1.4, h1: 2.6, dx: p.t(-1, 0)[0], dz: p.t(-1, 0)[1] });
    p.terr.push({ ...p.box(1.6, -18, 3.2, 0), h: 1.4 });
    door(p, -5.4, -11.8, 0, -1);
    back(p, -11.8, -11.9, 0.6, -11.9, 0);
    back(p, -11.8, -11.6, -11.8, -0.4, H);
    back(p, 4.2, -10.8, 13.4, -10.8, 0);
    back(p, -10.6, 3.4, -10.6, 12.6, H);
    piers(p, [
      [0.2, -11.0],
      [-10.8, -11.0],
    ]);
    bowls(p, [
      [-9.4, -10.6],
      [-1.6, -10.6],
      [13.0, -2.6],
      [13.4, 13.0],
      [-9.4, 12.4],
    ]);
    rail(p, 4.6, -2.4, 13.0, -2.4, 0);
    rail(p, -9.6, 12.7, 0, 12.7, 0);
    p.deco('tgarg', -10.4, -4.2, { yaw: H - 0.3 })
      .solid(-10.4, -4.2, 0.7)
      .deco('tgarg', 12.8, -9.6, { yaw: 0.3 })
      .solid(12.8, -9.6, 0.7)
      .deco('cage', 13.4, 4.2, { yaw: 3 })
      .solid(13.4, 4.2, 0.4)
      .deco('tchains', 6.4, -10.1)
      .deco('track', -9.9, 8, { yaw: H })
      .solid(-9.9, 8, 0.4, 1.2);
    bits(p, 'skulls', [
      [4.4, 12.4, 1],
      [-9.6, 4.4, 0.6],
      [5.4, -9.8, 0],
    ]);
    bits(p, 'candles', [
      [-3.4, -11.0],
      [-7.6, -11.0],
      [9.4, -10.0],
    ]);
    for (const [x, z] of [
      [9, 13.9],
      [-5, 13.3],
    ]) {
      p.deco('lavafall', x, z);
    }
    spots(
      p,
      [
        [6.8, -7.6],
        [9.4, -5.2],
        [11.8, -7.2],
      ],
      [-6.4, 8.8],
      [-7.8, -4.0],
      [-4.2, -6.2],
    );
    drift(p);
  },

  /** a ring round an open shaft, with the furnace light coming up through it */
  eye(p) {
    flip(p);
    p.floor(0, 0, 12.6, 12.2).floor(0, -7, 8, 5.6, 1);
    p.hole(0, 2.2, 4.2, 3.6);
    p.slab(-20, -20, 20, -4, 1.4, [
      ['z+', -7.2],
      ['z+', 7.2],
    ]);
    p.slab(-4, -20, 4, -7.2, 2.6, [['z+', 0]], 1.4, 4);
    door(p, 0, -12.2, 0, -1);
    back(p, -8.4, -12.5, 8.4, -12.5, 0);
    piers(p, [
      [-4.9, -11.3],
      [4.9, -11.3],
    ]);
    bowls(p, [
      [-3.4, -8.0],
      [3.4, -8.0],
      [-10.4, -5.4],
      [10.4, -5.4],
    ]);
    p.deco('tgarg', -8.6, -8.9, { yaw: 0.6 })
      .solid(-8.6, -8.9, 0.7)
      .deco('tgarg', 8.6, -8.9, { yaw: -0.1 })
      .solid(8.6, -8.9, 0.7)
      .deco('tchains', -7, -11.6)
      .deco('tchains', 7, -11.6)
      .deco('cage', -9.6, 7.0, { yaw: 1 })
      .solid(-9.6, 7.0, 0.4)
      .deco('cage', 9.6, 6.6, { yaw: 3 })
      .solid(9.6, 6.6, 0.4);
    bits(p, 'skulls', [
      [-10.8, -1.4, 0.7],
      [11, 1.6, 2],
      [2.4, 11, 1],
    ]);
    bits(p, 'candles', [
      [-2.6, -11.5],
      [2.6, -11.5],
      [6.4, -10.8],
    ]);
    for (const [x, z, a] of [
      [3.6, 11.9, 0.3],
      [-8.2, 9.4, -0.6],
      [11.4, 5.4, 1.1],
    ]) {
      p.deco('lavafall', x, z, { yaw: a });
    }
    spots(
      p,
      [
        [-8.4, 1.6],
        [0, 9.0],
        [8.4, 1.6],
      ],
      [-6.2, 6.6],
      [5.8, 6.6],
    );
    p.shaft = p.t(0, 2.2);
    drift(p);
  },
};

/** a boss hall stays flat and open; the menace stands round it */
export function spireHall(p, theme) {
  p.bare = true;
  p.zone(
    -40,
    -40,
    40,
    40,
    theme === 'crown' ? [0.78, 0.66, 0.72] : [0.74, 0.66, 0.7],
    theme === 'furnace' ? 0.5 : 0.32,
  );
  const at = (a, d) => [Math.sin(a) * d, Math.cos(a) * d];
  // the camera side is a = PI/4. Walls close the two back quarters beside the landmark; low things only at the front
  for (const s of [-1, 1]) {
    const A = (o) => Math.PI * 1.25 + s * o;
    for (let i = 0; i < 4; i++) {
      const a = A(0.94 + i * 0.145);
      const [x, z] = at(a, 17.6);
      if (theme !== 'crown') {
        p.deco(i % 2 ? 'twin' : 'twall', x, z, { yaw: a + Math.PI, at: -0.2, s: 1.06 });
      } else {
        p.deco('thorn', x * 1.04, z * 1.04, { yaw: a + Math.PI, at: -0.3, s: 0.9 + (i % 2) * 0.25 });
      }
    }
    for (const o of [0.84, 1.52]) p.deco('tpier', ...at(A(o), 17.4), { at: -0.2, s: 1.15 });
    for (const [o, n] of [
      [1.78, 'tgarg'],
      [2.3, 'firebowl'],
      [2.78, 'firebowl'],
    ]) {
      p.deco(n, ...at(A(o), 17.1), { yaw: A(o) + Math.PI, at: -0.3, s: n === 'tgarg' ? 1.2 : 0.9 });
    }
    for (const o of [2.05, 2.55]) p.deco('lavafall', ...at(A(o), 16.4), { yaw: A(o) });
  }
  for (let i = 0; i < 10; i++) {
    const a = p.R(0, 6.28);
    const d = p.R(23, 32);
    p.deco('floatrock', ...at(a, d), {
      at: p.R(-6, Math.sin(a) + Math.cos(a) < 0 ? 6 : -3),
      s: p.R(1.2, 2.6),
      yaw: a * 3,
    });
  }
}

export const ROOMS = {
  loft: tr('spire.rooms.loft'),
  stair: tr('spire.rooms.stair'),
  eye: tr('spire.rooms.eye'),
  gatehall: tr('spire.rooms.gatehall'),
};
