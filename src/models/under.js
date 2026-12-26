// What stands in the Undercroft (world/under.js): caverns, catacombs, cells. Things that stand against a wall look along
// +z, away from it, and are flat. Everything is small in faces, for one map holds a few hundred of them.
import { TAU } from '../core/utils.js';
import { Geo } from '../render/geo.js';
import { addProp } from './props.js';

const ROCK = { c: 0x4e565f, c2: 0x181b22 };
const STONE = { c: 0x635e54, c2: 0x262422 };
const DARK = { c: 0x4a4740, c2: 0x1c1a1a };
const BONE = { c: 0xb3a88e, c2: 0x5e5142 };
const IRON = { c: 0x5a5e6a, c2: 0x20222a };
const RUST = { c: 0x8a5238, c2: 0x2e1c1a };
const WOOD = { c: 0x6a4632, c2: 0x2a1a18 };
const FIRE = { c: 0xffd070, c2: 0xff8a30, glow: 1.6 };
const MOSS = { c: 0x4fb8a4, c2: 0x1c5a58, glow: 0.42 };
const HOLE = { c: 0x0b0a10, c2: 0x0b0a10 };
const LAID = [Math.PI / 2, 0, 0];

const memo = new Map();
const M = (id, make) =>
  addProp(id, () => {
    if (!memo.has(id)) {
      const g = new Geo();
      make(g);
      memo.set(id, g.build());
    }
    return memo.get(id);
  });

/** a skull that looks along +z: a ball, a jaw and two holes */
function skull(g, x, y, z, s = 1, yaw = 0) {
  const [S, K] = [Math.sin(yaw), Math.cos(yaw)];
  g.ico(0.17 * s, { ...BONE, p: [x, y, z], s: [0.9, 0.95, 1.05] }, 0);
  g.box(0.16 * s, 0.1 * s, 0.12 * s, {
    ...BONE,
    p: [x + S * 0.08 * s, y - 0.14 * s, z + K * 0.08 * s],
    r: [0, yaw, 0],
  });
  for (const e of [-1, 1]) {
    const [side, on] = [e * 0.065 * s, 0.15 * s];
    g.box(0.06 * s, 0.065 * s, 0.05 * s, {
      ...HOLE,
      p: [x + K * side + S * on, y, z - S * side + K * on],
      r: [0, yaw, 0],
    });
  }
}

const bone = (g, x, z, yaw, l = 0.5) =>
  g.cyl(0.035, 0.045, l, { ...BONE, p: [x, 0.05, z], r: [Math.PI / 2, yaw, 0] }, 5);

const flame = (g, x, y, z, s = 1) => {
  g.cone(0.13 * s, 0.42 * s, { ...FIRE, p: [x, y + 0.2 * s, z] }, 5);
  g.cone(0.08 * s, 0.26 * s, { ...FIRE, p: [x + 0.08 * s, y + 0.1 * s, z + 0.04 * s], r: [0, 0, -0.3] }, 4);
};

/** a stone that tapers to a point, a little askew */
const spike = (g, x, z, r, h, lean = 0, o = ROCK) =>
  g.cone(r, h, { ...o, p: [x, h / 2 - 0.08, z], r: [lean, x * 3, lean * 0.7] }, 6);

/** links that hang down from here */
function chain(g, x, y, z, n) {
  for (let i = 0; i < n; i++)
    g.tor(0.07, 0.02, { ...IRON, p: [x, y - i * 0.13, z], r: [0, i % 2 ? 1.57 : 0, 0], s: [0.75, 1.15, 1] }, TAU, 5);
}

// ------------------------------------------------------------ everywhere
/** hangs at 2.3 m */
M('torch', (g) => {
  g.box(0.22, 0.5, 0.08, { ...IRON, p: [0, 1.75, 0.04] });
  g.cyl(0.05, 0.07, 0.75, { ...WOOD, p: [0, 1.85, 0.26], r: [0.55, 0, 0] }, 5);
  g.cyl(0.17, 0.09, 0.2, { ...IRON, p: [0, 2.14, 0.45] }, 6);
  flame(g, 0, 2.18, 0.45, 1.35);
});

M('pebbles', (g) => {
  for (const [x, z, r] of [
    [0, 0, 0.26],
    [0.4, 0.14, 0.15],
    [-0.28, 0.3, 0.12],
    [0.12, -0.36, 0.17],
  ]) {
    g.ico(r, { ...ROCK, p: [x, r * 0.4, z], r: [x, z * 5, 0], s: [1.2, 0.75, 1] }, 0);
  }
});

M('bones', (g) => {
  skull(g, 0, 0.19, 0.05, 1.1, 0.5);
  skull(g, -0.42, 0.17, -0.22, 0.95, -0.9);
  bone(g, 0.35, -0.1, 0.8);
  bone(g, 0.1, 0.38, 2.1, 0.6);
  bone(g, -0.3, 0.22, 0.2, 0.42);
  for (const i of [0, 1, 2])
    g.tor(0.2 - i * 0.02, 0.025, { ...BONE, p: [0.42, 0.06, 0.25 + i * 0.13], r: [0.2, 0, 0] }, Math.PI, 5);
});

/** what somebody hid here and did not come back for: a coffer, what has run out of it, and its owner */
M('hoard', (g) => {
  const GOLD = { c: 0xe0a840, c2: 0x7a5020 };
  g.box(1.3, 0.62, 0.8, { ...WOOD, p: [0, 0.31, -0.2] });
  for (const x of [-0.5, 0.5]) g.box(0.14, 0.68, 0.86, { ...IRON, p: [x, 0.32, -0.2] });
  g.box(1.32, 0.16, 0.82, { ...WOOD, p: [0, 0.98, -0.58], r: [-1.05, 0, 0] });
  g.ico(0.5, { c: 0xffd060, c2: 0xc07820, glow: 0.35, p: [0, 0.56, -0.2], s: [1.1, 0.45, 0.65] }, 0);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    g.cyl(0.1, 0.1, 0.04, { ...GOLD, p: [Math.sin(a) * (0.5 + i * 0.05), 0.03, 0.62 + Math.cos(a) * 0.32], r: [i % 2 ? 0.4 : 0, 0, 0] }, 6); // prettier-ignore
  }
  skull(g, 0.98, 0.42, 0.1, 1.25, 0.3);
  for (const y of [0.12, 0.24]) g.tor(0.2, 0.035, { ...BONE, p: [0.98, y, 0.05], r: [1.35, 0, 0] }, TAU, 6);
  bone(g, 0.8, 0.5, 1.2, 0.6);
});

// ------------------------------------------------------------ the caverns
M('stalagmite', (g) => {
  g.cone(0.86, 3, { ...ROCK, p: [0, 1.4, 0], r: [0.05, 0, -0.04] }, 7);
  g.cone(0.92, 0.9, { ...ROCK, p: [0.05, 0.35, 0.05] }, 7);
  spike(g, 0.6, 0.35, 0.3, 1.3, 0.15);
  spike(g, -0.5, 0.45, 0.26, 0.9, -0.1);
});

M('stalagmites', (g) => {
  spike(g, 0, 0.1, 0.6, 3.6);
  spike(g, 0.85, 0.2, 0.42, 2.3, 0.05);
  spike(g, -0.8, 0.15, 0.46, 2.7, -0.05);
  spike(g, 0.42, 0.62, 0.25, 1.1, 0.1);
  spike(g, -0.36, 0.66, 0.22, 0.8);
  spike(g, 1.4, 0.1, 0.24, 1.2, 0.08);
});

const cap = (g, x, y, z, r) => {
  g.cyl(0.05 + r * 0.12, 0.07 + r * 0.15, y, { c: 0xb8c8bc, c2: 0x4a5a5c, p: [x, y / 2, z] }, 5);
  g.dome(r, { ...MOSS, p: [x, y - 0.03, z], s: [1, 0.62, 1] }, 1.57, 6);
};

M('glowcap', (g) => {
  cap(g, 0, 0.5, 0, 0.3);
  cap(g, 0.34, 0.3, 0.14, 0.19);
  cap(g, -0.2, 0.22, 0.28, 0.14);
});

M('glowcaps', (g) => {
  cap(g, 0, 1.25, 0, 0.62);
  cap(g, 0.62, 0.8, 0.22, 0.4);
  cap(g, -0.55, 0.62, 0.3, 0.33);
  cap(g, 0.22, 0.4, 0.55, 0.22);
});

const SILK = { c: 0xc8c6c0, c2: 0x5c5a68 };
/** somebody who did not get out, wrapped up and hung from threads that go up into the dark */
M('cocoon', (g) => {
  g.sph(0.5, { ...SILK, p: [0, 1.7, 0.25], s: [0.8, 1.9, 0.8] }, 7);
  for (const y of [1.1, 1.6, 2.1])
    g.tor(0.4, 0.03, { c: 0xf0eee6, c2: 0x8a8890, p: [0, y, 0.25], r: [1.4, 0, 0.15] }, TAU, 8);
  for (const [x, z, h] of [
    [-0.9, 0, 0.3],
    [0.95, 0, 0.5],
    [-0.55, 0.1, 4.2],
    [0.5, 0.1, 4.4],
  ]) {
    g.tube([[x, h, z], [x * 0.4, 1.7, 0.2], [0, 1.9, 0.25]], 0.025, SILK, 4); // prettier-ignore
  }
});

M('cocoonlet', (g) => {
  g.sph(0.36, { ...SILK, p: [0, 0.38, 0], s: [1, 1.15, 1] }, 7);
  g.tor(0.34, 0.03, { c: 0xf0eee6, c2: 0x8a8890, p: [0, 0.4, 0], r: [1.2, 0.4, 0] }, TAU, 8);
  g.sph(0.12, { ...MOSS, p: [0.12, 0.5, 0.26] }, 5);
});

/** cover, 2.4 long: a fall of stones */
M('rubble', (g) => {
  for (const [x, y, z, r] of [
    [-0.85, 0.35, 0, 0.55],
    [-0.1, 0.42, 0.05, 0.66],
    [0.72, 0.36, -0.02, 0.6],
    [0.3, 0.9, 0, 0.38],
    [-0.5, 0.85, 0.02, 0.34],
    [1.1, 0.16, 0.25, 0.26],
  ]) {
    g.ico(r, { ...ROCK, p: [x, y, z], r: [x, x * 2, 0.3], s: [1, 0.85, 0.75] }, 0);
  }
});

// ------------------------------------------------------------ the catacombs
M('tombcolumn', (g) => {
  g.box(1.5, 0.35, 1.5, { ...STONE, p: [0, 0.17, 0] });
  g.box(1.2, 0.25, 1.2, { ...STONE, p: [0, 0.47, 0] });
  g.cyl(0.47, 0.52, 2.5, { ...STONE, p: [0, 1.85, 0], r: [0, 0.39, 0] }, 8);
  g.tor(0.52, 0.07, { ...DARK, p: [0, 0.68, 0], r: LAID }, TAU, 8);
  g.cyl(0.74, 0.5, 0.35, { ...STONE, p: [0, 3.2, 0], r: [0, 0.39, 0] }, 8);
  for (const a of [0, Math.PI / 2]) skull(g, Math.sin(a) * 0.5, 2.1, Math.cos(a) * 0.5, 1.1, a);
});

/** a shelf for the dead: three boards of skulls in a frame */
M('skullshelf', (g) => {
  g.box(2.5, 3, 0.06, { ...HOLE, p: [0, 1.55, 0.02] });
  for (const s of [-1, 1]) g.box(0.24, 3.2, 0.4, { ...STONE, p: [s * 1.22, 1.6, 0.18] });
  for (const y of [0.12, 1.05, 2, 2.95]) g.box(2.3, 0.16, 0.4, { ...STONE, p: [0, y, 0.18] });
  g.ext([[-1.5, 0], [1.5, 0], [0, 0.62]], 0.36, { ...STONE, p: [0, 3.02, 0.02] }); // prettier-ignore
  for (const [row, y] of [0.42, 1.35, 2.3].entries()) {
    for (let i = 0; i < 5; i++) {
      if ((i * 7 + row * 5) % 6 === 4) continue; // one is always missing
      skull(g, -0.84 + i * 0.42, y, 0.2, 1.12, (((i * 3 + row) % 5) - 2) * 0.14);
    }
  }
});

/** the slab before a grave that has been opened from inside */
M('tombdoor', (g) => {
  g.box(1.5, 2.5, 0.06, { ...HOLE, p: [0, 1.25, 0.02] });
  for (const s of [-1, 1]) {
    g.box(0.34, 2.7, 0.4, { ...STONE, p: [s * 0.95, 1.35, 0.16] });
    g.box(0.44, 0.22, 0.5, { ...STONE, p: [s * 0.95, 2.72, 0.18] });
  }
  g.box(2.5, 0.4, 0.44, { ...STONE, p: [0, 3, 0.18] });
  g.box(1.1, 1.9, 0.16, { ...DARK, p: [0.34, 0.92, 0.42], r: [-0.12, 0.25, -0.14] });
  skull(g, 0, 3.02, 0.42, 1.5);
});

/** one of the hooded dead, with both hands on a sword */
M('hooded', (g) => {
  g.box(1.3, 0.5, 1, { ...STONE, p: [0, 0.25, 0.3] });
  g.cyl(0.36, 0.56, 1.9, { ...STONE, p: [0, 1.42, 0.3] }, 7);
  g.cap(0.3, 0.55, { ...STONE, p: [0, 2.2, 0.3], r: [0, 0, 1.57] }, 7);
  g.cone(0.36, 0.85, { ...STONE, p: [0, 2.92, 0.26], r: [0.18, 0, 0] }, 7);
  g.sph(0.2, { ...HOLE, p: [0, 2.7, 0.43], s: [0.85, 1.1, 0.7] }, 6);
  for (const s of [-1, 1]) g.cyl(0.1, 0.13, 0.75, { ...STONE, p: [s * 0.26, 1.95, 0.6], r: [0.9, 0, s * 0.55] }, 5);
  g.box(0.1, 1.5, 0.05, { ...IRON, p: [0, 1.15, 0.83] });
  g.box(0.5, 0.08, 0.1, { ...IRON, p: [0, 1.88, 0.83] });
});

/** cover, 2.4 long: a stone coffin with its owner on the lid */
M('sarcophagus', (g) => {
  g.box(2.3, 0.18, 0.95, { ...STONE, p: [0, 0.09, 0] });
  g.box(2.1, 0.6, 0.76, { ...DARK, p: [0, 0.48, 0] });
  g.box(2.3, 0.16, 0.92, { ...STONE, p: [0, 0.86, 0] });
  for (const x of [-0.75, 0, 0.75]) g.box(0.12, 0.6, 0.84, { ...STONE, p: [x, 0.48, 0] });
  g.cap(0.2, 1.15, { ...STONE, p: [0.14, 0.98, 0], r: [0, 0, 1.57], s: [0.7, 1, 1] }, 6);
  g.ico(0.18, { ...STONE, p: [-0.76, 1.05, 0] }, 0);
});

// ------------------------------------------------------------ the cells
const rails = (g, n, h, w, o) => {
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i / (n - 1)) * w;
    g.cyl(0.045, 0.045, h - (i % 3 === 1 ? 0.12 : 0), { ...o, p: [x, h / 2, 0] }, 4);
    g.cone(0.08, 0.22, { ...o, p: [x, h + 0.06 - (i % 3 === 1 ? 0.12 : 0), 0] }, 4);
  }
};

/** cover, 2.4 long, that one can see through */
M('bars', (g) => {
  rails(g, 8, 2.3, 2.2, IRON);
  for (const y of [0.3, 1.9]) g.box(2.4, 0.1, 0.12, { ...RUST, p: [0, y, 0] });
  for (const s of [-1, 1]) g.box(0.16, 2.5, 0.16, { ...IRON, p: [s * 1.14, 1.25, 0] });
});

/** cover, 2.4 long: whatever they could drag before the door */
M('barricade', (g) => {
  g.box(2.4, 0.16, 0.7, { ...WOOD, p: [0, 0.82, 0], r: [0, 0, 0.05] });
  for (const [x, a] of [
    [-0.85, 0.5],
    [-0.3, -0.45],
    [0.4, 0.5],
    [0.95, -0.4],
  ]) {
    g.box(0.14, 1.5, 0.14, { ...WOOD, p: [x, 0.62, 0.1], r: [a, 0, a * 0.4] });
  }
  g.box(2.1, 0.13, 0.1, { ...RUST, p: [0, 0.42, 0.3], r: [0, 0.06, -0.08] });
});

M('guardpost', (g) => {
  g.box(1.3, 0.4, 1.3, { ...ROCK, p: [0, 0.2, 0] });
  g.box(1, 2.9, 1, { ...ROCK, p: [0, 1.75, 0] });
  for (const y of [0.9, 2.6]) g.box(1.08, 0.18, 1.08, { ...RUST, p: [0, y, 0] });
  g.box(1.25, 0.25, 1.25, { ...ROCK, p: [0, 3.25, 0] });
  g.tor(0.22, 0.045, { ...IRON, p: [0, 1.75, 0.56] }, TAU, 8);
  g.tor(0.22, 0.045, { ...IRON, p: [0.56, 1.75, 0], r: [0, 1.57, 0] }, TAU, 8);
});

/** irons on a wall, and what is left of the one who wore them */
M('shackles', (g) => {
  for (const s of [-1, 1]) {
    g.cyl(0.14, 0.14, 0.08, { ...RUST, p: [s * 0.62, 2.5, 0.05], r: LAID }, 6);
    chain(g, s * 0.62, 2.4, 0.12, 5);
    g.tor(0.11, 0.03, { ...IRON, p: [s * 0.62, 1.7, 0.14] }, TAU, 6);
    g.cyl(0.04, 0.05, 0.75, { ...BONE, p: [s * 0.42, 1.55, 0.16], r: [0, 0, s * -0.85] }, 5);
  }
  g.cyl(0.05, 0.06, 0.85, { ...BONE, p: [0, 1, 0.16] }, 5);
  for (const y of [0.9, 1.07, 1.24]) g.tor(0.2, 0.03, { ...BONE, p: [0, y, 0.16], r: [1.3, 0, 0] }, TAU, 6);
  skull(g, 0.06, 1.62, 0.24, 1.15, 0.25);
  bone(g, 0.25, 0.4, 0.4, 0.6);
});

/** a cage on a post that leans out of the wall */
M('gibbet', (g) => {
  g.box(0.24, 3.6, 0.24, { ...WOOD, p: [-0.75, 1.8, 0.1] });
  g.box(1.5, 0.2, 0.2, { ...WOOD, p: [-0.1, 3.45, 0.2], r: [0, -0.25, 0] });
  chain(g, 0.35, 3.3, 0.4, 5);
  for (const y of [1.05, 1.75, 2.45]) g.tor(0.42, 0.04, { ...RUST, p: [0.35, y, 0.4], r: LAID }, TAU, 8);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    g.cyl(0.03, 0.03, 1.4, { ...IRON, p: [0.35 + Math.sin(a) * 0.42, 1.75, 0.4 + Math.cos(a) * 0.42] }, 4);
  }
  g.cone(0.46, 0.3, { ...RUST, p: [0.35, 2.6, 0.4] }, 8);
  g.cyl(0.42, 0.36, 0.06, { ...RUST, p: [0.35, 1.03, 0.4] }, 8);
  skull(g, 0.36, 1.28, 0.42, 1.1, 0.4);
});

M('stretcher', (g) => {
  for (const s of [-1, 1]) g.box(0.16, 2.4, 0.16, { ...WOOD, p: [s * 0.85, 1.15, 0.45], r: [-0.3, 0, 0] });
  for (const y of [0.45, 1.25, 2.05]) g.box(1.8, 0.14, 0.12, { ...WOOD, p: [0, y, 0.72 - y * 0.27], r: [-0.3, 0, 0] });
  g.cyl(0.11, 0.11, 2.1, { ...RUST, p: [0, 2.3, 0.12], r: [0, 0, 1.57] }, 6);
  chain(g, -0.4, 2.2, 0.26, 4);
  chain(g, 0.45, 2.2, 0.26, 6);
});

M('chainheap', (g) => {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1;
    g.tor(0.13, 0.035, { ...IRON, p: [Math.sin(a) * 0.24, 0.06, Math.cos(a) * 0.24], r: [1.3, a, 0.2] }, TAU, 5);
  }
  g.ico(0.2, { ...IRON, p: [0.45, 0.18, 0.1] }, 0);
});

M('firepan', (g) => {
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU;
    g.cyl(0.04, 0.05, 0.95, { ...IRON, p: [Math.sin(a) * 0.24, 0.45, Math.cos(a) * 0.24], r: [Math.cos(a) * -0.25, 0, Math.sin(a) * 0.25] }, 4); // prettier-ignore
  }
  g.cyl(0.46, 0.26, 0.32, { ...RUST, p: [0, 1, 0] }, 8);
  g.cyl(0.4, 0.4, 0.06, { ...FIRE, p: [0, 1.15, 0] }, 8);
  flame(g, 0, 1.14, 0, 1.5);
  flame(g, 0.18, 1.12, 0.1, 0.9);
});
