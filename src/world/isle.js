// The Lamphouse isle, laid out by hand. x and z grow towards the camera, so high ground and tall things stand
// at the back (-x, -z) and the front stays low.
//
//                 Observatory 3.8
//        Library 2.6         Smithy 2.6
//                 Lamp Court 1.4  -- Yard 1.4
//   Spire 0-2.6 ==bridge== Garden 0   Harbour 0 -- pier
//
// Two loops: court - smithy - observatory - library - court, and court - garden - quay - harbour - yard -
// court. Every room can be seen from the one above it.
import { hypot, clamp } from '../core/utils.js';
import { tr } from '../lang/index.js';

const Q = Math.PI / 4;
const H = Math.PI / 2;

/** where the stations stand: [prop, x, z, yaw, scale, solid radius] and where you stand to use them */
export const STATION = {
  gate: ['gate', -5.3, -5.3, Q, 1.05, 0],
  armoury: ['rack', 7.4, -18.3, 0, 1.15, 1.1],
  cards: ['orrery', -15.2, -15.2, Q, 1.35, 1.5],
  vows: ['altar', -8.6, 17.4, H, 1.15, 1.2],
  novas: ['brazier', 19.4, -13.6, 0, 1.15, 1],
  ledger: ['bookwall', -18.6, 0.6, H, 0.95, 0],
  errands: ['board', 5.9, -5.9, 0, 1, 0.6],
  spire: [null, -42.3, 10.7, Q, 1, 0],
  vigil: ['hlamp', 32.6, 8.9, Q, 1.15, 0.55],
  voyage: ['bellpost', 28.2, 11.6, Q, 1, 0.4],
};

/** where people live: [x, z, yaw] */
export const HOME = {
  hobb: [1.6, -15.2, 0.6],
  quill: [-15.8, 3.4, 0.9],
  selka: [-11.4, -16.6, 0.9],
  pip: [22.8, -12.6, 0.4],
  elder: [-6.2, 20.6, 0.9],
  wherry: [24.4, 6.8, 0.7],
  tamsin: [15.6, -11.6, 0.8],
  fen: [1.6, 20.4, 0.4],
  cresset: [-35.6, 19.6, 0.9],
};

export const DUMMY = [
  [20.8, -7.6],
  [23.4, -8.8],
  [22.4, -5.6],
];

export const SPAWN = [2.4, 2.6];
export const TOWER = [-47, 6];
export const LAMPC = [0, 0];

/**
 * named places: shown as you walk in, and offered on the map. [x0, z0, x1, z1], where a traveller arrives,
 * camera zoom
 */
export const PLACE = {
  court: {
    name: tr('isle.place.court.name'),
    sub: tr('isle.place.court.sub'),
    b: [-8, -8, 8, 8],
    at: SPAWN,
    icon: 'gate',
  },
  smithy: {
    name: tr('isle.place.smithy.name'),
    sub: tr('isle.place.smithy.sub'),
    b: [-8, -21, 12, -8],
    at: [4.6, -11.4],
    icon: 'armoury',
  },
  observatory: {
    name: tr('isle.place.observatory.name'),
    sub: tr('isle.place.observatory.sub'),
    b: [-22, -22, -8, -8],
    at: [-11, -11],
    icon: 'orrery',
  },
  library: {
    name: tr('isle.place.library.name'),
    sub: tr('isle.place.library.sub'),
    b: [-21, -8, -8, 13],
    at: [-11.4, 2],
    icon: 'ledger',
  },
  yard: {
    name: tr('isle.place.yard.name'),
    sub: tr('isle.place.yard.sub'),
    b: [12, -17, 27, -3],
    at: [17.6, -6.4],
    icon: 'brazier',
  },
  garden: {
    name: tr('isle.place.garden.name'),
    sub: tr('isle.place.garden.sub'),
    b: [-12, 8, 5, 25],
    at: [-2.4, 14],
    icon: 'vow',
  },
  harbour: {
    name: tr('isle.place.harbour.name'),
    sub: tr('isle.place.harbour.sub'),
    b: [8, 0, 38, 18],
    at: [16, 9],
    icon: 'shop',
  },
  spire: {
    name: tr('isle.place.spire.name'),
    sub: tr('isle.place.spire.sub'),
    b: [-50, 3, -26, 31],
    at: [-31.6, 22.4],
    icon: 'boss',
    hot: 1,
  },
};

export const placeAt = (x, z) => {
  for (const k in PLACE) {
    const b = PLACE[k].b;
    if (x >= b[0] && x < b[2] && z >= b[1] && z < b[3]) return k;
  }
  return null;
};

/** the five house lamps Quill wants lit, the crates Wherry lost, and the beds Fen plants */
export const LAMPS = [
  [6.3, -10.2],
  [-10.2, 9.6],
  [-10.6, -17.6],
  [17.4, -7.4],
  [10.6, 16.0],
];

export const CRATES = [
  [35.0, 7.6],
  [-10.4, 10.6 + 3.4],
  [13.2, -15.2],
];

export const BEDS = [
  [-3.6, 21.6],
  [1.6, 14.2],
  [-6.4, 12.4],
];

export function isle(p) {
  p.ph = [0.4, 1.9];
  const L = { low: true };
  // ---------------------------------------------------------------- ground
  // neighbours overlap by a stride and a half, or the seam between them would pinch the way shut
  p.floor(0, 0, 8.2, 8.2, 1)
    .floor(2, -13.2, 10.3, 7.1, 1)
    .floor(-13.4, 1.2, 7.3, 11.3, 1)
    .floor(-14.6, -14.6, 6.7, 6.7)
    .floor(-12.2, -12.2, 5.8, 5.8, 1);
  p.floor(18, -9.8, 7.8, 6.5, 1)
    .floor(9.6, -5.4, 3.8, 1.9, 1)
    .floor(20, -1.5, 2.7, 4.1, 1)
    .floor(16.2, 9.2, 9.6, 8.2, 1)
    .floor(29.5, 9.6, 7.4, 2.1, 1);
  p.floor(-3.4, 15.3, 8.6, 9.1, 1).floor(-6, 18, 7, 7).floor(7.4, 14.6, 5, 3, 1);
  p.floor(-19.4, 18.4, 9.4, 1.75, 1)
    .floor(-34.4, 21.2, 7.9, 8.8)
    .floor(-34.4, 20.4, 6.6, 7, 1)
    .floor(-40.6, 12.6, 7, 7.4, 1);
  // heights. Slabs run past the footprint wherever they meet the void, so no sliver of low ground is left at their feet
  p.slab(
    -24,
    -24,
    -8,
    -8,
    3.8,
    [
      ['x+', -14.4],
      ['z+', -14.4],
    ],
    2.6,
  );
  p.slab(
    -8,
    -24,
    12,
    -8,
    2.6,
    [
      ['z+', 4.8],
      ['x+', -12.8],
    ],
    1.4,
  );
  p.slab(-24, -8, -8, 12, 2.6, [['x+', 4.8]], 1.4);
  p.terr.push({ x0: -24, z0: 11.2, x1: -12.8, z1: 16, h: 2.6 });
  p.slab(-8, -8, 8, 8, 1.4, [
    ['x+', 4],
    ['z+', -2.4],
  ]);
  p.terr.push({ x0: 7.2, z0: -8, x1: 12, z1: -1.6, h: 1.4 });
  p.slab(12, -24, 32, -3.2, 1.4, [['z+', 20]]);
  p.slab(-56, -2, -34.4, 17.6, 1.4, [
    ['x+', 14.4],
    ['z+', -38.4],
  ]);
  p.slab(
    -56,
    -2,
    -38.4,
    13.6,
    2.6,
    [
      ['x+', 9.6],
      ['z+', -42.4],
    ],
    1.4,
  );
  // ground colours: every place has its own underfoot
  p.zone(-8, -8, 8, 8, [1.1, 0.98, 0.94])
    .zone(-8, -24, 12, -8, [1.12, 0.8, 0.68])
    .zone(-24, -8, -8, 14, [1.04, 0.82, 0.7])
    .zone(-24, -24, -8, -8, [0.62, 0.74, 1.12])
    .zone(12, -24, 32, -3.2, [0.52, 0.36, 0.2], -1)
    .zone(-13, 8, 5, 26, [0.15, 0.27, 0.11], -1)
    .zone(5, 0, 26, 19, [0.72, 0.84, 0.94])
    .zone(26, 6, 40, 13, [1.0, 0.78, 0.62])
    .zone(-29, 15, -12, 21, [0.6, 0.5, 0.56], 0.25)
    .zone(-60, 0, -26, 32, [0.5, 0.36, 0.38], 1);

  // --------------------------- the Lamp Court: a sunken square, walled by the terraces behind it and open to the front
  p.deco('greatlamp', 0, 0).solid(0, 0, 1.75, undefined, { h: 1 });
  p.deco('bearer', -7.0, -1.9, { yaw: Q + 0.2 })
    .solid(-7.0, -1.9, 0.75)
    .deco('bearer', -1.9, -7.0, { yaw: Q - 0.2 })
    .solid(-1.9, -7.0, 0.75)
    .solid(-6.8, -3.6, 0.5)
    .solid(-3.6, -6.8, 0.5);
  p.row('hpar', 7.6, -3.0, 7.6, 2.0, H, L)
    .row('hpar', 7.6, 6.0, 7.6, 7.6, H, L)
    .row('hpar', 7.6, 7.6, -0.4, 7.6, 0, L)
    .row('hpar', -4.4, 7.6, -7.6, 7.6, 0, L);
  for (const [x, z] of [
    [7.6, 2.1],
    [7.6, 5.9],
    [-0.5, 7.6],
    [-4.3, 7.6],
    [7.6, -3.0],
  ]) {
    p.deco('hpost', x, z).solid(x, z, 0.36, undefined, L);
  }
  p.deco('bench', 5.6, 6.6, { yaw: Math.PI })
    .solid(5.6, 6.6, 0.9, 0.3, L)
    .deco('banner', 2.4, -7.6)
    .deco('banner', -7.6, 2.4, { yaw: H })
    .deco('candles', 6.9, -7.3)
    .deco('candles', -4.6, -7.4, { s: 1.2 })
    .deco('candles', -7.4, -4.6, { s: 1.2 })
    .deco('pots', -6.7, 6.9)
    .deco('lampflower', 6.7, 6.8);

  // -------------------------------------------------------- the Smithy: long room, fire in the middle of the back wall
  p.row(['hwall', 'hwin'], -7.6, -19.6, 12, -19.6, 0)
    .row('hroof', -7.6, -19.6, 12, -19.6, 0, { ghost: 1 })
    .deco('forge', 0.6, -18.4)
    .solid(0.6, -18.2, 1.8, 1.1)
    .solid(1.6, -14.0, 0.7);
  p.row('hpar', -7.4, -8.4, 3.0, -8.4, 0, L)
    .row('hpar', 6.6, -8.4, 11.6, -8.4, 0, L)
    .row('hpar', 11.6, -19.2, 11.6, -14.6, H, L)
    .row('hpar', 11.6, -11.0, 11.6, -8.4, H, L);
  for (const [x, z] of [
    [3.0, -8.4],
    [6.6, -8.4],
    [11.6, -14.6],
    [11.6, -11.0],
  ]) {
    p.deco('hpost', x, z).solid(x, z, 0.36, undefined, L);
  }
  p.deco('tub', -2.2, -17.6)
    .solid(-2.2, -17.6, 0.65)
    .deco('ingots', 3.6, -18.4)
    .solid(4.0, -18.4, 0.9)
    .deco('armour', 10.2, -18.4, { yaw: -0.3 })
    .solid(10.2, -18.4, 0.45)
    .deco('armour', -4.2, -18.5, { yaw: 0.2 })
    .solid(-4.2, -18.5, 0.45)
    .deco('spears', -6.3, -18.6)
    .solid(-6.3, -18.6, 0.9, 0.4)
    .deco('barrels', 9.6, -9.6, { yaw: 0.4 })
    .solid(10.0, -9.3, 0.8)
    .deco('crate', -6.6, -9.6)
    .solid(-6.3, -9.5, 0.7)
    .deco('hangl', 4.4, -18.2)
    .deco('hangl', -4.8, -17.4)
    .deco('rug', 7.4, -15.4, { s: 0.8 })
    .deco('candles', 5.6, -18.7);

  // ------------------------------------------- the Library: shelves up the back wall, a reading corner over the garden
  p.row(['hwin', 'hwall'], -19.9, -7.6, -19.9, 12, H).row('hroof', -19.9, -7.6, -19.9, 12, H, { ghost: 1 });
  for (const z of [-4.9, -2.4, 4.6, 7.1]) p.deco('stacks', -19.1, z, { yaw: H }).solid(-19.1, z, 0.5, 1.2);
  p.solid(-18.9, 0.6, 0.6, 1.3);
  p.deco('ladder', -18.1, 6.4, { yaw: H })
    .deco('desk', -14.2, 7.4, { yaw: 0.2 })
    .solid(-14.2, 7.4, 1.0, 0.6, L)
    .deco('desk', -12.4, -3.4, { yaw: 1.3 })
    .solid(-12.4, -3.4, 0.7, 1.0, L)
    .deco('globe', -17.2, 10.0)
    .solid(-17.2, 10.0, 0.6)
    .deco('books', -10.0, -6.6)
    .solid(-9.8, -6.6, 0.6, undefined, L)
    .deco('books', -16.6, -6.2, { yaw: 1 })
    .solid(-16.6, -6.0, 0.6, undefined, L)
    .deco('rug', -14.4, 1.6, { yaw: H, s: 1.1 })
    .deco('bench', -13.0, 10.9, { yaw: Math.PI })
    .solid(-13.0, 10.9, 0.9, 0.3, L)
    .deco('hangl', -18.6, 2.6)
    .deco('hangl', -17.6, -7.0);
  p.row('hpar', -8.4, -7.6, -8.4, 3.0, H, L)
    .row('hpar', -8.4, 6.6, -8.4, 11.6, H, L)
    .row('hpar', -8.4, 11.6, -19.4, 11.6, 0, L);
  for (const [x, z] of [
    [-8.4, 3.0],
    [-8.4, 6.6],
    [-8.4, 11.6],
  ]) {
    p.deco('hpost', x, z).solid(x, z, 0.36, undefined, L);
  }

  // ------------------------------------------------------ the Observatory: no walls, five brass ribs and the whole sky
  for (const a of [2.5, 3.1, 3.93, 4.75, 5.35]) {
    p.deco('rib', -14.4 + Math.sin(a) * 6.5, -14.4 + Math.cos(a) * 6.5, { yaw: a + Math.PI }).solid(
      -14.4 + Math.sin(a) * 6.4,
      -14.4 + Math.cos(a) * 6.4,
      0.6,
    );
  }
  p.deco('scope', -18.2, -11.2, { yaw: 0.5, s: 1.15 })
    .solid(-18.2, -11.2, 1.0)
    .deco('starmap', -11.6, -19.0, { yaw: 0.3 })
    .solid(-11.6, -19.0, 0.8)
    .deco('books', -9.4, -18.0)
    .solid(-9.2, -18.0, 0.6, undefined, L)
    .deco('candles', -17.4, -17.2)
    .deco('desk', -19.0, -15.0, { yaw: H, s: 0.9 })
    .solid(-19.0, -15.0, 0.5, 0.9, L);
  p.row('hpar', -8.4, -19.0, -8.4, -16.2, H, L)
    .row('hpar', -8.4, -12.6, -8.4, -8.4, H, L)
    .row('hpar', -12.6, -8.4, -8.4, -8.4, 0, L)
    .row('hpar', -19.0, -8.4, -16.2, -8.4, 0, L);
  for (const [x, z] of [
    [-8.4, -8.4],
    [-8.4, -16.2],
    [-16.2, -8.4],
  ]) {
    p.deco('hpost', x, z).solid(x, z, 0.36, undefined, L);
  }

  // ---------------------------------------------------------------- the Yard: sand, ropes and straw men
  p.row(['hwall', 'hwall', 'hwin'], 12.6, -15.9, 24.6, -15.9, 0, { tint: 0.95 })
    .deco('target', 14.4, -15.0)
    .solid(14.4, -15.0, 0.6)
    .deco('target', 16.6, -15.1, { yaw: 0.2 })
    .solid(16.6, -15.1, 0.6)
    .deco('spears', 24.6, -14.6, { yaw: -0.5 })
    .solid(24.6, -14.6, 0.8)
    .deco('banner', 12.9, -15.3)
    .deco('banner', 25.0, -10.4, { yaw: -H + 1.2 })
    .deco('barrels', 13.6, -4.6)
    .solid(13.9, -4.4, 0.8, undefined, L)
    .deco('bench', 16.8, -4.3, { yaw: Math.PI })
    .solid(16.8, -4.3, 0.9, 0.3, L);
  for (const [x, z] of [
    [18.6, -9.4],
    [25.0, -10.2],
    [18.6, -4.8],
    [25.0, -4.8],
  ]) {
    p.deco('ropering', x, z).solid(x, z, 0.2, undefined, L);
  }
  p.deco('hpost', 18.1, -3.6)
    .solid(18.1, -3.6, 0.36, undefined, L)
    .deco('hpost', 21.9, -3.6)
    .solid(21.9, -3.6, 0.36, undefined, L);

  // ------------------------------------------------ the Quiet Garden: an old tree, graves, and beds that wait for seed
  p.deco('oldtree', -10.4, 22.6, { s: 1.05 })
    .solid(-10.4, 22.6, 0.8)
    .deco('arbor', -2.4, 12.2, { s: 1.05 })
    .solid(-4.0, 12.2, 0.25)
    .solid(-0.8, 12.2, 0.25);
  for (const [x, z, a] of [
    [-10.7, 15.2, 1.4],
    [-10.9, 19.9, 1.7],
    [3.8, 9.2, 0.1],
    [1.4, 9.0, -0.1],
  ]) {
    p.deco('grave', x, z, { yaw: a }).solid(x, z, 0.4, undefined, L);
  }
  p.deco('bench', -5.2, 23.0, { yaw: Math.PI })
    .solid(-5.2, 23.0, 0.9, 0.3, L)
    .deco('pots', 3.4, 21.0, { yaw: 1 })
    .solid(3.7, 21.2, 0.6, undefined, L)
    .deco('candles', -9.3, 15.6)
    .deco('candles', -9.5, 19.4)
    .deco('lpost', 4.0, 16.8, { yaw: 2.4 })
    .solid(4.0, 16.8, 0.3);
  BEDS.forEach(([x, z], i) => {
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4;
      const d = 0.35 + k * 0.17;
      p.deco('bud', x + Math.sin(a) * d, z + Math.cos(a) * d, { yaw: a, off: 'bed' + i });
      p.deco('lampflower', x + Math.sin(a) * d, z + Math.cos(a) * d, {
        yaw: a,
        s: 0.95 + (k % 3) * 0.18,
        on: 'bed' + i,
      });
    }
  });
  for (const [x, z] of [
    [-11.2, 17.6],
    [-7.6, 9.4],
    [3.9, 12.0],
  ]) {
    p.deco('fern', x, z, { s: 0.9 });
  }

  // ---------------------------------------------------------------- the Harbour: a pier into the dark, and the ferry
  p.deco('ferry', 31.4, 13.6, { at: -1.0 })
    .deco('crane', 23.6, 2.2, { yaw: 0.4 })
    .solid(23.6, 2.2, 0.9)
    .deco('bearer', 17.0, 12.6, { yaw: Math.PI + 0.7, s: 1.15 })
    .solid(17.0, 12.6, 1.0)
    .deco('barrels', 12.4, 12.8, { yaw: 1.2 })
    .solid(12.8, 13.0, 0.9, undefined, L)
    .deco('crate', 20.6, 5.4, { s: 1.15 })
    .solid(21.1, 5.5, 0.9, undefined, L)
    .deco('ingots', 12.0, 6.4, { yaw: 0.8 })
    .solid(12.4, 6.4, 0.9, undefined, L)
    .deco('rug', 24.2, 8.4, { yaw: 0.7, s: 0.7 })
    .deco('nets', 14.6, 1.7, { yaw: 0.1 })
    .solid(14.6, 1.7, 1.2, 0.2)
    .deco('barrels', 18.4, 1.9)
    .solid(18.8, 2.1, 0.9)
    .deco('crate', 21.2, 15.6)
    .solid(21.6, 15.7, 0.8, undefined, L)
    .deco('crate', 11.0, 1.6, { s: 1.2 })
    .solid(11.4, 1.7, 0.9, undefined, L)
    .deco('barrels', 24.0, 15.0, { yaw: 2 })
    .solid(24.0, 14.6, 0.8, undefined, L)
    .deco('lpost', 27.4, 8.0, { yaw: 0 })
    .solid(27.4, 8.0, 0.3)
    .deco('lpost', 35.9, 8.0, { yaw: Math.PI })
    .solid(35.9, 8.0, 0.3)
    .deco('lpost', 9.4, 17.0, { yaw: 0.6 })
    .solid(9.4, 17.0, 0.3);
  for (const x of [28.4, 31.6, 34.8]) p.deco('bollard', x, 11.1).solid(x, 11.1, 0.3, undefined, L);
  p.deco('punt', 17.4, 19.6, { at: -0.9, yaw: 0.2 });

  // ------------------------------------------------------------- the Spire: a cracked spur at the end of a long bridge
  for (let i = 0; i < 6; i++) {
    p.deco('chainpost', -13.6 - i * 2.4 - 2.4, 17.0, { sx: 1 }).deco('chainpost', -13.6 - i * 2.4 - 2.4, 19.8);
  }
  p.deco('ninefold', TOWER[0], TOWER[1], { yaw: Q, at: 2.6 })
    .solid(TOWER[0], TOWER[1], 6.2)
    .solid(-43.4, 9.6, 2.3)
    .solid(-44.4, 11.9, 0.9)
    .solid(-41.1, 8.6, 0.9);
  p.deco('thorn', -27.6, 14.6, { yaw: 0.5, s: 1.0 })
    .solid(-27.6, 14.6, 0.8)
    .deco('thorn', -41.6, 25.4, { yaw: 1.3, s: 1.05 })
    .solid(-41.6, 25.4, 0.8)
    .deco('thorn', -35.0, 5.6, { yaw: 0.2, s: 0.85 })
    .solid(-35.0, 5.6, 0.7)
    .deco('thorn', -47.2, 18.6, { yaw: 1.4, s: 0.85 })
    .solid(-47.0, 18.4, 0.7);
  p.deco('ruin', -30.2, 12.7, { yaw: 0.1, s: 0.85 })
    .solid(-30.2, 12.7, 1.8, 0.5)
    .deco('ruin', -42.6, 21.8, { yaw: H - 0.1, s: 0.85 })
    .solid(-42.6, 21.8, 0.5, 1.8);
  for (const [x, z] of [
    [-33.8, 12.0],
    [-33.8, 16.8],
    [-40.8, 18.2],
    [-36.0, 18.2],
    [-37.7, 7.2],
    [-44.8, 14.3],
  ]) {
    p.deco('firebowl', x, z).solid(x, z, 0.5);
  }
  p.deco('cage', -29.4, 27.6, { yaw: 2.2 })
    .solid(-29.4, 27.6, 0.4)
    .deco('cage', -37.0, 28.6, { yaw: 1.0 })
    .solid(-37.0, 28.6, 0.4);
  for (const [x, z, a] of [
    [-32.6, 10.9, 0.5],
    [-41.2, 23.6, 1],
    [-39.4, 15.2, 0.8],
    [-28.6, 24.4, -1],
    [-36.9, 11.9, 0.7],
  ]) {
    p.deco('skulls', x, z, { yaw: a, s: 1.2 });
  }
  for (const [x, z, a] of [
    [-26.9, 19.6 + 5.2, H],
    [-32.4, 30.0, 0],
    [-37.4, 29.6, 0],
    [-26.4, 22.0, H],
  ]) {
    p.deco('lavafall', x, z, { yaw: a });
  }
  for (const [x, y, z, s] of [
    [-24, -2.4, 8, 1.6],
    [-20.6, -1.4, 25.6, 1.1],
    [-50, 1, 26, 2],
    [-31, -3, 4, 1.4],
    [-54.5, 5, 13, 1.7],
    [-38, 4, -5, 2.1],
    [-13.5, -2.6, 28, 0.9],
    [-24, -3.4, 31, 1.8],
    [-46, -3.5, 32, 1.5],
  ]) {
    p.deco('floatrock', x, z, { at: y, s, yaw: x });
  }
  p.lampsAt = [
    [-6, -1.8],
    [4.8, -9.4],
    [-9.6, 4.8],
    [0.6, -16.6, 5],
    [-17.6, 2.6],
    [-14.4, -9.6],
    [20, -4.6],
    [27.6, 8.4],
    [35.4, 8.6],
    [9.8, 16.4],
    [4.4, 16.2],
    [-10.2, 21.8, 4],
  ];
  p.spawn = SPAWN;
  p.bare = true;
}

/** how much of the way into the Spire's ground somebody is: the camera drops and pulls back so the tower fits */
export const nearSpire = (x, z) => clamp((31 - hypot(x - TOWER[0], z - TOWER[1])) / 9, 0, 1);
